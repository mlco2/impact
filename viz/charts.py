"""All chart drawing happens here, using matplotlib's SVG backend."""
from io import StringIO
import textwrap
import xml.etree.ElementTree as ET
import numpy as np
import matplotlib

matplotlib.use("svg")
matplotlib.rcParams.update({"svg.fonttype": "none", "svg.hashsalt": "mlco2-v2", "font.family": "DejaVu Sans", "font.size": 11,
                           "text.parse_math": False, "axes.spines.top": False, "axes.spines.right": False})
from matplotlib.figure import Figure
from matplotlib.backends.backend_svg import FigureCanvasSVG
from .calc import pareto_front

BLUE, GREEN, GREY = "#2455a4", "#18735d", "#727a84"
SVG = "http://www.w3.org/2000/svg"
ET.register_namespace("", SVG)
ET.register_namespace("xlink", "http://www.w3.org/1999/xlink")
_bar_templates = {}
_scatter_template = None


def output(figure, title, description):
    stream = StringIO()
    if not isinstance(figure.canvas, FigureCanvasSVG):
        FigureCanvasSVG(figure)
    figure.savefig(stream, format="svg", bbox_inches="tight", metadata={"Date": None})
    root = ET.fromstring(stream.getvalue())
    root.set("width", "100%")
    root.attrib.pop("height", None)
    root.set("role", "img")
    root.set("aria-label", title)
    root.set("tabindex", "0")
    ET.SubElement(root, f"{{{SVG}}}title").text = title
    ET.SubElement(root, f"{{{SVG}}}desc").text = description
    return ET.tostring(root, encoding="unicode")


def ticks(axis, maximum):
    """Three data-derived tick positions keep these small charts easy to read."""
    values = [0, maximum / 2, maximum] if maximum else [0]
    axis.set_ticks(values, labels=[f"{value:g}" for value in values])


def bars(rows, best, title, strings, precision="FP32", unit_mode=False, labels=None, region_mode=False):
    # Reuse matplotlib artists, not rendered SVG. Every calculation sets the
    # current values/labels and saves a fresh tight-bounds SVG via matplotlib.
    if len(rows) not in _bar_templates:
        fig = Figure(figsize=(4.5, max(1.8, len(rows) * .88 + .55)))
        ax = fig.subplots()
        ax.set_ylim(max(len(rows) - .42, .6), -.62)
        ax.set_yticks([])
        ax.spines["left"].set_visible(False)
        ax.tick_params(axis="x", labelsize=9)
        artists = [(ax.barh(index, 0, height=.24, color=GREY, linewidth=.8)[0],
                    ax.text(0, index - .2, "", va="bottom", fontsize=11),
                    ax.text(0, index + .19, "", va="top", fontsize=11)) for index in range(len(rows))]
        if not rows:
            ax.text(.5, .5, strings["no_candidates"], transform=ax.transAxes, ha="center", va="center", wrap=True)
        _bar_templates[len(rows)] = fig, ax, artists
    fig, ax, artists = _bar_templates[len(rows)]
    maximum = max((r["gross"] for r in rows), default=0)
    ax.set_xlim(0, maximum * 1.06 if maximum else 1)
    ticks(ax.xaxis, maximum)
    ax.set_xlabel(strings["emissions_axis"] if region_mode else strings["rate_axis" if unit_mode else "gross_axis"].format(precision=precision), fontsize=9)
    descriptions = []
    for index, row in enumerate(rows):
        own = row.get("user", False)
        is_best = row is best and not own
        colour = BLUE if own else GREEN if is_best else GREY
        rectangle, name_text, value_text = artists[index]
        rectangle.set_width(row["gross"])
        rectangle.set_facecolor(colour)
        rectangle.set_edgecolor("white" if is_best else colour)
        rectangle.set_hatch("///" if is_best else None)
        name = labels[index] if labels else row["gpu"]["name"]
        badge = "" if labels else strings["user"] if own else strings["best"] if is_best else ""
        label = name + (" · " + badge if badge else "")
        name_text.set_text(textwrap.fill(label, 37))
        name_text.set_fontweight("bold" if own or is_best else "normal")
        value = strings["rate_value"].format(rate=f"{row['gross']:.3f}") if unit_mode else strings["bar_value"].format(kg=f"{row['gross']:.2f}", hours=f"{row['hours']:.1f}")
        value_text.set_text(value)
        descriptions.append(name + ": " + value)
    desc = strings["svg_desc"].format(title=title, values="; ".join(descriptions))
    return output(fig, title, desc)


def scatter(rows, best, title, strings, unit_mode=False):
    global _scatter_template
    if _scatter_template is None:
        fig = Figure(figsize=(4.5, 3.7))
        ax = fig.subplots()
        line, = ax.plot([], [], color=GREY, linewidth=1)
        points = {kind: ax.scatter([], [], color=colour, marker=marker, s=42, zorder=3)
                  for kind, colour, marker in (("alternative", GREY, "o"), ("best", GREEN, "D"), ("user", BLUE, "s"))}
        ax.tick_params(labelsize=10)
        _scatter_template = {"fig": fig, "ax": ax, "line": line, "points": points, "legend": None}
    fig, ax, line, points = (_scatter_template[key] for key in ("fig", "ax", "line", "points"))
    front = pareto_front(rows)
    line.set_data([r["hours"] for r in front], [r["gross"] for r in front])
    line.set_visible(bool(front))
    handles, labels = ([line], [strings["pareto"]]) if front else ([], [])
    for kind in ("alternative", "best", "user"):
        selected = [r for r in rows if ("user" if r.get("user") else "best" if r is best else "alternative") == kind]
        points[kind].set_offsets(np.asarray([[r["hours"], r["gross"]] for r in selected], dtype=float).reshape((-1, 2)))
        points[kind].set_visible(bool(selected))
        if selected:
            handles.append(points[kind])
            labels.append(strings[kind])
    ax.set_xlabel(strings["unit_duration_axis" if unit_mode else "duration_axis"], fontsize=10)
    ax.set_ylabel(strings["unit_emissions_axis" if unit_mode else "emissions_axis"], fontsize=10)
    max_hours = max((r["hours"] for r in rows), default=0)
    max_gross = max((r["gross"] for r in rows), default=0)
    ax.set_xlim(0, max_hours * 1.06 if max_hours else 1)
    ax.set_ylim(0, max_gross * 1.06 if max_gross else 1)
    ticks(ax.xaxis, max_hours)
    ticks(ax.yaxis, max_gross)
    signature = tuple(labels)
    if signature != _scatter_template["legend"]:
        if ax.get_legend() is not None:
            ax.get_legend().remove()
        if handles:
            ax.legend(handles, labels, fontsize=8, loc="best")
        _scatter_template["legend"] = signature
    descriptions = [r["gpu"]["name"] + ": " + (strings["rate_value"].format(rate=f"{r['gross']:.3f}") if unit_mode else strings["bar_value"].format(kg=f"{r['gross']:.2f}", hours=f"{r['hours']:.1f}")) for r in rows]
    return output(fig, title, strings["svg_desc"].format(title=title, values="; ".join(descriptions)))
