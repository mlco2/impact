import importlib.util
import copy
import json
from pathlib import Path
import xml.etree.ElementTree as ET
import pytest
from viz.api import configure, render_all
from viz.data import load_bundle
from viz.calc import compare, same_work, region_gross, pareto_front

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("builder", ROOT / "scripts/build_viz_data.py")
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)
BUNDLE = load_bundle()


def gpu(name):
    return next(g for g in BUNDLE["hardware"]["records"] if g["name"] == name)


def inputs(name="Tesla V100-SXM2-16GB", **changes):
    return {"hardware": name, "hours": 100, "provider": "gcp", "region": "us-central1", "customIntensity": None,
            "offsetPercent": 100, "energyKWh": 25, "grossKg": 14.25, "netKg": 0, **changes}


def block(result, name):
    return next(b for b in result["blocks"] if b["id"] == name)


def test_full_precision_gross_regression():
    intensity = next(r for r in BUNDLE["regions"]["records"] if r["provider"] == "gcp" and r["region"] == "us-central1")["impact_g_per_kwh"]
    exact = gpu("Tesla V100-SXM2-16GB")["tdp_watts"] / 1000 * 100 * intensity / 1000
    assert round(exact, 2) == 14.16
    result = render_all(inputs(grossKg=exact))
    assert block(result, "impact")["numbers"]["grossKg"] == exact


def test_t4_equal_work_regression_and_memory_rule():
    result = same_work(gpu("Tesla V100-SXM2-32GB"), gpu("T4"), 100, 16.989, 30)
    assert round(result["hours"], 1) == 184.3
    assert round(result["energy"], 1) == 12.9
    assert round((1 - result["energy"] / 30) * 100) == 57
    model = compare(inputs("Tesla V100-SXM2-32GB"), BUNDLE)
    assert all(row["gpu"]["memory_gb"] >= 32 for row in model["rows"])


def test_anchored_user_and_region_values():
    model = compare(inputs(grossKg=1.30, energyKWh=2.3), BUNDLE)
    assert model["baseline"]["gross"] == 1.30
    region = model["region"]
    assert region["gross"] == 1.30 * region["alternative"]["impact_g_per_kwh"] / region["current"]["impact_g_per_kwh"]
    assert region_gross(0, 0, 0) == 0


def test_aws_offerings_and_no_mixed_precision():
    model = compare(inputs("Tesla V100-PCIE-16GB", provider="aws", region="us-east-1"), BUNDLE)
    offered = {i["gpu"] for i in BUNDLE["instances"]["records"] if i["provider"] == "aws"}
    assert all(r["gpu"]["name"] in offered for r in model["bars"])
    assert model["precision"] == "FP32"
    assert all(r["gpu"]["tflops32"] for r in model["rows"])


@pytest.mark.parametrize("name", ["A100 PCIe 40/80GB", "A100 SXM4 80 GB"])
def test_a100_uses_fp16_and_has_real_alternatives(name):
    model = compare(inputs(name), BUNDLE)
    assert model["anchored"] and model["precision"] == "FP16"
    assert len(model["bars"]) > 1
    assert all(r["gpu"]["tflops16"] for r in model["rows"])


@pytest.mark.parametrize("name", ["Tesla P40", "Intel Xeon E5-2699", "H100 SXM"])
def test_missing_performance_has_nonempty_unit_chart(name):
    result = render_all(inputs(name))
    hardware = block(result, "hardware")
    assert not hardware["numbers"]["anchored"]
    assert hardware["numbers"]["bars"]
    assert "TFLOP-hour" in hardware["svg"]
    assert sum("We have no performance data" in b["note"] for b in result["blocks"]) == 1
    assert block(result, "recommendations")["numbers"]["cards"]


@pytest.mark.parametrize("name", ["Tesla V100-SXM2-16GB", "A100 PCIe 40/80GB", "Tesla P40", "Intel Xeon E5-2699"])
def test_render_all_returns_accessible_real_text_svg(name):
    result = render_all(inputs(name))
    assert len(result["blocks"]) == 4
    for item in result["blocks"]:
        if item["svg"]:
            svg = ET.fromstring(item["svg"])
            assert svg.tag.endswith("svg") and svg.attrib["width"] == "100%"
            assert svg.attrib["aria-label"] == svg.find("{http://www.w3.org/2000/svg}title").text
            assert svg.find("{http://www.w3.org/2000/svg}desc") is not None
            assert svg.findall(".//{http://www.w3.org/2000/svg}text")
            assert svg.attrib["tabindex"] == "0"


def test_custom_intensity_and_100_percent_offsets():
    result = render_all(inputs(customIntensity=.432, provider="custom", region=None, grossKg=10.8, netKg=10.8, offsetPercent=0))
    assert len(result["blocks"]) == 3
    model = compare(inputs(), BUNDLE)
    assert model["baseline"]["gross"] == 14.25 and model["net"] == 0
    assert all(r["gross"] > 0 for r in model["rows"])


def test_top_ten_keep_user_and_pareto_front():
    model = compare(inputs("Tesla K80"), BUNDLE)
    assert len(model["bars"]) <= 10
    assert model["baseline"] in model["bars"]
    assert [r["gross"] for r in model["bars"]] == sorted(r["gross"] for r in model["bars"])
    front = pareto_front(model["rows"])
    assert all(a["hours"] <= b["hours"] and a["gross"] > b["gross"] for a, b in zip(front, front[1:]))


def test_dynamic_html_is_escaped_and_svg_has_no_injected_nodes():
    malicious = '<img src=x onerror="alert(1)">'
    bundle = copy.deepcopy(BUNDLE)
    record = {**gpu("T4"), "name": malicious}
    bundle["gpus"]["records"] = [record]
    bundle["hardware"]["records"] = [record]
    bundle["instances"]["records"] = []
    configure(bundle)
    try:
        result = render_all(inputs(malicious))
        assert "&lt;img" in block(result, "recommendations")["html"]
        assert all(malicious not in item["html"] for item in result["blocks"])
        for item in result["blocks"]:
            if item["svg"]:
                assert not any(n.tag.endswith(("script", "img", "foreignObject")) for n in ET.fromstring(item["svg"]).iter())
    finally:
        configure()


def test_cleaning_field_count_nulls_efficiencies_and_accounting():
    output = builder.build()
    excluded = output["excluded_gpus.json"]["records"]
    a10 = next(g for g in excluded if g["name"] == "A10G")
    assert a10["raw"]["_field_count"] == 8 and a10["raw"]["_expected_count"] == 9
    assert any("Malformed CSV row" in reason for reason in a10["reasons"])
    for value in ("", "NaN", "Nan", "unk"):
        assert builder.number(value) is None
    rows = builder.read_csv(builder.DATA / "gpus.csv", ["name"])
    assert len(rows) == len(output["gpus_clean.json"]["records"]) + len(excluded)
    assert len(rows) == len(output["hardware.json"]["records"])
    for g in output["gpus_clean.json"]["records"]:
        for precision in (32, 16):
            if g[f"tflops{precision}"]:
                assert g[f"gflops{precision}_per_watt"] == g[f"tflops{precision}"] * 1000 / g["tdp_watts"]
    assert builder.build() == output
    assert next(g for g in output["instance_gpu_map.json"]["records"] if g["gpu_alias"] == "Tesla V100")["gpu"] == "Tesla V100-PCIE-16GB"


def test_region_fallback_id_and_schema_rejection():
    assert compare(inputs(provider="scaleway", region=""), BUNDLE)["region"]["current"]["region"] == "Paris"
    invalid = {**BUNDLE, "gpus": {"schema_version": 999, "records": []}}
    with pytest.raises(ValueError):
        load_bundle(invalid)
