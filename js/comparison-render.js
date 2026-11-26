(function (root) {
  const S = root.ImpactComparisonStrings;
  const C = root.ImpactComparisonCalculation;
  let tooltipId = 0;
  const number = (n, digits = 2) => n.toLocaleString("en", { maximumFractionDigits: digits, minimumFractionDigits: digits });
  const text = (key, values = {}) => S[key].replace(/\{(\w+)\}/g, (_, name) => values[name]);
  function element(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = content;
    return node;
  }
  function note(parent, content) { parent.append(element("p", "comparison-note", content)); }
  function block(parent, title, subtitle) {
    const section = element("section", "comparison-block");
    section.append(element("h3", "", title));
    if (subtitle) section.append(element("p", "comparison-insight", subtitle));
    parent.append(section);
    return section;
  }
  function chart(parent, rows, insight) {
    const list = element("ul", "comparison-bars");
    list.setAttribute("aria-label", insight);
    const maximum = Math.max(...rows.map((r) => r.value.gross), 0);
    rows.forEach((row) => {
      const value = row.value;
      const item = element("li", "comparison-bar comparison-bar-" + row.kind);
      const control = element("button", "comparison-bar-control");
      control.type = "button";
      const tooltipText = text("tooltip", { name: row.label, kg: number(value.gross), hours: number(value.hours, 1), energy: number(value.energy), watts: value.gpu.tdp_watts, intensity: number(value.impact * 1000, 1) });
      control.append(element("span", "comparison-bar-name", row.label));
      const track = element("span", "comparison-bar-track");
      track.setAttribute("aria-hidden", "true");
      const fill = element("span", "comparison-bar-fill");
      fill.style.width = (maximum ? value.gross / maximum * 100 : 0) + "%";
      track.append(fill);
      control.append(track, element("span", "comparison-bar-value", text("barValue", { kg: number(value.gross), hours: number(value.hours, 1) })), element("span", "comparison-bar-badge", S[row.kind]));
      const tooltip = element("span", "comparison-tooltip", tooltipText);
      tooltip.id = "comparison-tooltip-" + (++tooltipId);
      tooltip.setAttribute("role", "tooltip");
      control.setAttribute("aria-describedby", tooltip.id);
      // Focus/hover reveal the tooltip; click also supports touch and keyboard.
      control.addEventListener("click", () => item.classList.toggle("tooltip-open"));
      control.addEventListener("keydown", (event) => { if (event.key === "Escape") item.classList.remove("tooltip-open"); });
      item.append(control, tooltip);
      list.append(item);
    });
    parent.append(list);
    note(parent, S.assumptions);
  }
  function render(container, model, data) {
    container.replaceChildren();
    if (!model) { note(container, S.invalid); return; }
    const { baseline, best } = model;
    const insight = baseline.gross === 0 ? S.zero : best && best.gross < baseline.gross
      ? text("hardwareTitle", { gpu: best.gpu.name, percent: number(C.saving(baseline, best).percent, 0) }) : S.efficient;
    const impact = block(container, S.impact, text("gross", { kg: number(baseline.gross) }));
    note(impact, text("net", { kg: number(baseline.net) }));
    const equivalents = element("div", "comparison-equivalences");
    data.equivalences.records.forEach((eq) => {
      const item = element("div", "comparison-equivalence");
      const icon = element("i", "fas " + (eq.id === "car" ? "fa-car" : "fa-mobile-alt"));
      icon.setAttribute("aria-hidden", "true");
      item.append(icon, element("strong", "", eq.verified && eq.value ? number(baseline.gross / eq.value, 1) : S.placeholder), element("span", "", S.equivalenceLabels[eq.id]));
      const source = element("a", "comparison-note", text("source", { year: eq.year }));
      source.href = eq.source_url;
      item.append(source);
      equivalents.append(item);
    });
    impact.append(equivalents);
    note(impact, S.equivalenceNote);
    note(impact, S.basis);
    note(impact, S.limits);

    const hardware = block(container, S.hardware, model.hasComparableGPU && model.candidates.length ? insight : "");
    if (!model.hasComparableGPU || !model.candidates.length) {
      note(hardware, model.hasComparableGPU ? S.noCandidates : S.unavailable);
      note(hardware, S.assumptions);
    } else {
      chart(hardware, model.bars.map((value) => ({ value, label: value.gpu.name, kind: value === baseline ? "user" : value === best ? "best" : "alternative" })), insight);
      if (model.morePowerful) note(hardware, text("powerInsight", { gpu: model.morePowerful.gpu.name }));
    }
    note(hardware, model.availabilityChecked ? S.offered : S.availability);
    const mappings = new Map(model.mappings.map((m) => [m.gpu_alias, m]));
    mappings.forEach((mapping) => note(hardware, text("mapping", { alias: mapping.gpu_alias, gpu: mapping.gpu })));

    const recommendations = block(container, S.recommendations);
    if (model.recommendations.length) {
      const cards = element("div", "comparison-cards");
      model.recommendations.forEach((value, index) => {
        const card = element("article", "comparison-recommendation");
        const saved = C.saving(baseline, value);
        card.append(element("h4", "", S[["lowest", "fastest", "compromise"][index]]), element("strong", "", value.gpu.name), element("p", "", text("barValue", { kg: number(value.gross), hours: number(value.hours, 1) })), element("p", "", saved.kg === 0 ? S.same : text(saved.kg > 0 ? "cardSaving" : "cardIncrease", { percent: number(Math.abs(saved.percent), 0), kg: number(Math.abs(saved.kg)) })));
        cards.append(card);
      });
      recommendations.append(cards);
      note(recommendations, S.compromiseNote);
    } else note(recommendations, model.hasComparableGPU ? S.noCandidates : S.unavailable);
    note(recommendations, S.assumptions);

    if (model.regionAlternative) {
      const saved = C.saving(baseline, model.regionAlternative);
      const regionInsight = saved.kg > 0 ? text("regionTitle", { region: model.cleanest.region_name, percent: number(saved.percent, 0) }) : S.cleanRegion;
      const region = block(container, S.region, regionInsight);
      chart(region, [
        { label: text("currentRegion", { region: model.region.region_name }), value: baseline, kind: "user" },
        { label: text("bestRegion", { region: model.cleanest.region_name }), value: model.regionAlternative, kind: "best" }
      ], regionInsight);
      note(region, S.regionAssumption);
      note(region, S.offsets);
    }
    // Announce only a short sentence, avoiding the full chart on every keystroke.
    document.getElementById("comparison-announcement").textContent = text("summary", { kg: number(baseline.gross), insight: model.hasComparableGPU ? insight : S.unavailable });
  }
  root.ImpactComparisonRender = { render };
})(window);
