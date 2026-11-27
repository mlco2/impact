"""One rendering entry point; dynamic HTML text is always escaped in Python."""
from html import escape
from .data import load_bundle
from .calc import compare, saving
from . import charts

_bundle = None


def configure(bundle=None):
    global _bundle
    _bundle = load_bundle(bundle)


def render_all(inputs: dict) -> dict:
    global _bundle
    if _bundle is None:
        configure()
    s = _bundle["strings"]
    model = compare(inputs, _bundle)
    baseline, best = model["baseline"], model["best"]
    def fmt(key, **values):
        return s[key].format(**values)
    def block(identifier, heading, title, **values):
        return {"id": identifier, "heading": heading, "title": title, "note": "", "html": "", "svg": "", "assumptions": [], "numbers": {}, **values}
    common = [s["equal_work"], s["memory"], s["rounding"], fmt("precision", precision=model["precision"])]
    if model["availability_checked"]:
        common.append(s["provider"])
    else:
        common.append(s["availability"])
    for mapping in model["mappings"]:
        common.append(fmt("mapping", alias=mapping["gpu_alias"], gpu=mapping["gpu"]))
    if model["omitted"]:
        common.append(fmt("omitted", names=", ".join(model["omitted"])))
    equivalences = []
    for eq in _bundle["equivalences"]["records"]:
        value = f"{baseline['gross'] / eq['value']:,.1f}" if eq["verified"] and eq["value"] else s["unverified"]
        icon = "fa-car" if eq["id"] == "car" else "fa-mobile-alt"
        equivalences.append(f'<div class="viz-equivalence"><i class="fas {icon}" aria-hidden="true"></i><strong>{escape(value)}</strong><span>{escape(s["equivalence_labels"][eq["id"]])}</span><a href="{escape(eq["source_url"], quote=True)}">{escape(fmt("source", year=eq["year"]))}</a></div>')
    impact = block("impact", s["impact"], fmt("gross", kg=f"{baseline['gross']:.2f}"),
                   html=f'<p class="viz-net">{escape(fmt("net", kg=f"{model["net"]:.2f}"))}</p><div class="viz-equivalences">{"".join(equivalences)}</div>',
                   note=s["equivalence_note"], numbers={"grossKg": baseline["gross"], "netKg": model["net"], "energyKWh": baseline["energy"]}, assumptions=[s["rounding"], s["power"]])
    if not model["anchored"]:
        title = fmt("fallback_title", gpu=best["gpu"]["name"]) if best else s["no_candidates"]
        note = s["fallback_note"]
    elif baseline["gross"] == 0:
        title, note = s["zero"], s["available"] if model["availability_checked"] else s["availability"]
    elif best and best["gross"] < baseline["gross"]:
        title = fmt("hardware_title", gpu=best["gpu"]["name"], percent=f"{saving(baseline, best)['percent']:.0f}")
        if model["more_powerful"]:
            title += " " + fmt("power_insight", gpu=model["more_powerful"]["gpu"]["name"])
        note = s["available"] if model["availability_checked"] else s["availability"]
    else:
        title, note = s["efficient"], s["available"] if model["availability_checked"] else s["availability"]
    hardware = block("hardware", s["hardware"] if model["anchored"] else s["fallback_heading"], title,
                     svg=charts.bars(model["bars"], best, title, s, model["precision"], not model["anchored"]), note=note,
                     assumptions=common, numbers={"anchored": model["anchored"], "precision": model["precision"], "bars": model["bars"]})
    cards = []
    for key, row in zip(("lowest", "fastest", "compromise"), model["recommendations"]):
        if model["anchored"]:
            saved = saving(baseline, row)
            detail = s["same"] if saved["kg"] == 0 else fmt("card_saving" if saved["kg"] > 0 else "card_increase", percent=f"{abs(saved['percent']):.0f}", kg=f"{abs(saved['kg']):.2f}")
            value = fmt("bar_value", kg=f"{row['gross']:.2f}", hours=f"{row['hours']:.1f}")
        else:
            detail = ""
            value = fmt("rate_value", rate=f"{row['gross']:.3f}")
        cards.append(f'<article class="viz-recommendation"><h4>{escape(s[key])}</h4><strong>{escape(row["gpu"]["name"])}</strong><p>{escape(value)}</p><p>{escape(detail)}</p></article>')
    scatter_title = s["scatter_title" if model["anchored"] else "fallback_scatter_title"]
    recommendations = block("recommendations", s["recommendations"], "", html=f'<div class="viz-cards">{"".join(cards)}</div>',
                            svg=charts.scatter(model["rows"], best, scatter_title, s, not model["anchored"]),
                            tradeoff=s["tradeoff"], note=s["compromise_note"], assumptions=common + ([s["fallback_cards_note"]] if not model["anchored"] else []), numbers={"cards": model["recommendations"]})
    blocks = [impact, hardware, recommendations]
    if model["region"]:
        region = model["region"]
        alt = {**baseline, "gross": region["gross"], "user": False}
        saved = saving(baseline, alt)
        title = fmt("region_title", region=region["alternative"]["region_name"], percent=f"{saved['percent']:.0f}") if saved["kg"] > 0 else s["clean_region"]
        blocks.append(block("region", s["region"], title, note=s["offsets"],
                            svg=charts.bars([baseline, alt], alt, title, s, labels=[fmt("current_region", region=region["current"]["region_name"]), fmt("best_region", region=region["alternative"]["region_name"])], region_mode=True),
                            assumptions=[s["region_assumption"], s["rounding"]],
                            numbers={"currentGrossKg": baseline["gross"], "alternativeGrossKg": region["gross"], "savingPercent": saved["percent"]}))
    return {"blocks": blocks, "assumptionsLabel": s["assumptions"], "summary": fmt("summary", kg=f"{baseline['gross']:.2f}")}
