/* Glue only: calculator events in, escaped Python HTML / matplotlib SVG out. */
(function () {
  const area = document.getElementById("viz-area");
  if (!area) return;
  const status = document.getElementById("viz-status");
  const output = document.getElementById("viz-output");
  const announcement = document.getElementById("viz-announcement");
  const workerURL = new URL("viz-worker.js", document.currentScript.src);
  const strings = fetch(new URL("../viz/strings.json", document.currentScript.src)).then((response) => {
    if (!response.ok) throw new Error("Visualisation copy unavailable");
    return response.json();
  });
  strings.catch(() => {});
  let worker, requestId = 0, first = true, started = 0, svgId = 0;

  function escapedHTML(markup) {
    const documentFragment = new DOMParser().parseFromString(markup, "text/html");
    const allowed = new Set(["DIV", "ARTICLE", "H4", "STRONG", "P", "SPAN", "I", "A"]);
    documentFragment.body.querySelectorAll("*").forEach((node) => {
      if (!allowed.has(node.tagName)) { node.remove(); return; }
      Array.from(node.attributes).forEach((attribute) => {
        if (!["class", "aria-hidden", "href"].includes(attribute.name)) node.removeAttribute(attribute.name);
      });
      if (node.hasAttribute("href") && !/^https?:\/\//.test(node.getAttribute("href"))) node.removeAttribute("href");
    });
    const fragment = document.createDocumentFragment();
    Array.from(documentFragment.body.childNodes).forEach((node) => fragment.append(document.importNode(node, true)));
    return fragment;
  }
  function matplotlibSVG(markup) {
    const svgDocument = new DOMParser().parseFromString(markup, "image/svg+xml");
    const svg = svgDocument.documentElement;
    if (svg.localName !== "svg" || svgDocument.querySelector("parsererror")) throw new Error("Invalid SVG");
    // Namespace element IDs only; chart geometry and labels come from matplotlib.
    const prefix = "viz-svg-" + (++svgId) + "-";
    const ids = new Map(Array.from(svg.querySelectorAll("[id]")).map((node) => [node.id, prefix + node.id]));
    svg.querySelectorAll("script, foreignObject, iframe, image, a").forEach((node) => node.remove());
    [svg, ...svg.querySelectorAll("*")].forEach((node) => {
      Array.from(node.attributes).forEach((attribute) => {
        if (/^on/i.test(attribute.name) || (/href$/.test(attribute.name) && !attribute.value.startsWith("#"))) node.removeAttributeNode(attribute);
        else if (attribute.name === "id" && ids.has(attribute.value)) node.setAttribute("id", ids.get(attribute.value));
        else if (attribute.value.startsWith("#") && ids.has(attribute.value.slice(1))) attribute.value = "#" + ids.get(attribute.value.slice(1));
        else if (attribute.value.includes("url(#")) attribute.value = attribute.value.replace(/url\(#([^)]+)\)/g, (match, id) => ids.has(id) ? "url(#" + ids.get(id) + ")" : match);
      });
    });
    return document.importNode(svg, true);
  }
  function render(result) {
    const fragment = document.createDocumentFragment();
    result.blocks.forEach((block) => {
      const section = document.createElement("section");
      section.className = "viz-block card";
      section.dataset.block = block.id;
      const heading = document.createElement("h3");
      heading.textContent = block.heading;
      section.append(heading);
      if (block.title) {
        const title = document.createElement("p");
        title.className = "viz-insight";
        title.textContent = block.title;
        section.append(title);
      }
      if (block.html) section.append(escapedHTML(block.html));
      if (block.svg) {
        const figure = document.createElement("div");
        figure.className = "viz-chart";
        figure.append(matplotlibSVG(block.svg));
        if (block.tradeoff) {
          const details = document.createElement("details");
          const summary = document.createElement("summary");
          summary.textContent = block.tradeoff;
          details.append(summary, figure);
          section.append(details);
        } else section.append(figure);
      }
      if (block.note) {
        const note = document.createElement("p");
        note.className = "viz-note";
        note.textContent = block.note;
        section.append(note);
      }
      const assumptions = document.createElement("details");
      const summary = document.createElement("summary");
      summary.textContent = result.assumptionsLabel;
      assumptions.append(summary);
      block.assumptions.forEach((text) => {
        const p = document.createElement("p");
        p.textContent = text;
        assumptions.append(p);
      });
      section.append(assumptions);
      fragment.append(section);
    });
    output.replaceChildren(fragment);
    announcement.textContent = result.summary;
  }
  function connectWorker(copy) {
    if (worker) return;
    worker = new Worker(workerURL);
    worker.onmessage = ({ data }) => {
      if (data.id !== requestId) return;
      area.removeAttribute("aria-busy");
      if (data.type === "error") { area.vizError = data.debug; status.textContent = copy.error; return; }
      try {
        render(data.result);
        status.hidden = true;
        // Measurements for tests/report only, not product-facing copy.
        area.dataset.requestId = String(data.id);
        area.dataset.elapsedMs = String(performance.now() - started);
        area.vizStats = data.stats;
        if (first) {
          first = false;
          area.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
        }
      } catch (_) { status.textContent = copy.error; }
    };
    worker.onerror = (event) => {
      event.preventDefault();
      status.textContent = copy.error;
      area.vizError = event.message;
      area.removeAttribute("aria-busy");
      worker.terminate();
      worker = undefined;
    };
  }
  document.addEventListener("mlco2:calculated", async ({ detail }) => {
    const id = ++requestId;
    started = performance.now();
    area.hidden = false;
    status.hidden = false;
    area.setAttribute("aria-busy", "true");
    output.replaceChildren();
    area.vizError = undefined;
    let copy;
    try {
      copy = await strings;
      if (id !== requestId) return;
      status.textContent = copy.loading;
      connectWorker(copy);
      worker.postMessage({ type: "render", id, inputs: detail });
    } catch (_) {
      if (copy) status.textContent = copy.error;
      area.removeAttribute("aria-busy");
    }
  });
})();
