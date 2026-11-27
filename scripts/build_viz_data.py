#!/usr/bin/env python3
"""Build deterministic data for CPython/Pyodide matplotlib visualisations."""
import argparse
import csv
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
OUTPUT = DATA / "generated"
VERSION = 2
MISSING = {"", "nan", "unk", "null"}


def read_csv(path, required):
    with path.open(encoding="utf-8-sig", newline="") as file:
        reader = csv.reader(file)
        headers = [name.strip() for name in next(reader)]
        if not set(required).issubset(headers):
            raise ValueError(f"{path.name}: missing columns {set(required) - set(headers)}")
        rows = []
        for line, fields in enumerate(reader, 2):
            row = {key: value.strip() for key, value in zip(headers, fields)}
            row["_field_count"] = len(fields)
            row["_expected_count"] = len(headers)
            row["_fields"] = fields
            for key in headers:
                row.setdefault(key, "")
            rows.append((line, row))
        return rows


def number(value):
    if value.lower() in MISSING:
        return None
    try:
        result = float(value)
    except ValueError:
        return None
    return result if math.isfinite(result) else None


def envelope(records, **metadata):
    return {"schema_version": VERSION, **metadata, "records": records}


def build():
    gpus, hardware, excluded = [], [], []
    for line, row in read_csv(DATA / "gpus.csv", ["name", "type", "tdp_watts", "TFLOPS32", "TFLOPS16", "memory", "source"]):
        watts, fp32, fp16, memory = (number(row[key]) for key in ("tdp_watts", "TFLOPS32", "TFLOPS16", "memory"))
        reasons = []
        malformed = row["_field_count"] != row["_expected_count"]
        if malformed:
            reasons.append(f"Malformed CSV row: {row['_field_count']} fields, expected {row['_expected_count']}; excluded without speculative repair")
        if row["type"] not in ("gpu", "tpu"):
            reasons.append("CPU excluded from GPU/TPU comparisons")
        if fp32 is not None and fp32 > 200:
            reasons.append("TFLOPS32 exceeds sanity limit of 200")
        fp32 = fp32 if fp32 is not None and 0 < fp32 <= 200 else None
        fp16 = fp16 if fp16 is not None and fp16 > 0 else None
        if fp32 is None and fp16 is None:
            reasons.append("Missing or invalid FP32 and FP16 performance")
        if watts is None or watts <= 0:
            reasons.append("Missing or invalid TDP")
        if memory is None or memory <= 0:
            reasons.append("Missing or invalid memory; task fit cannot be checked")
        if not row["source"]:
            reasons.append("Missing source (possibly a malformed CSV row)")
        record = {"name": row["name"], "type": row["type"], "tdp_watts": watts,
                  "tflops32": fp32, "tflops16": fp16, "memory_gb": memory if not malformed else None,
                  "gflops32_per_watt": fp32 * 1000 / watts if fp32 and watts else None,
                  "gflops16_per_watt": fp16 * 1000 / watts if fp16 and watts else None,
                  "power_kind": "average" if row["type"] == "tpu" else "tdp", "source": row["source"]}
        if malformed or (number(row["TFLOPS32"]) or 0) > 200:
            record["tflops32"] = record["tflops16"] = None
        hardware.append({**record, "comparable": not reasons})
        if reasons:
            excluded.append({"name": row["name"], "line": line, "reasons": reasons, "raw": row})
            continue
        gpus.append(record)
    if len({gpu["name"] for gpu in gpus}) != len(gpus):
        raise ValueError("Duplicate GPU names")
    gpu_by_name = {gpu["name"]: gpu for gpu in gpus}

    regions = []
    for line, row in read_csv(DATA / "impact.csv", ["provider", "region", "regionName", "impact", "offsetRatio", "source"]):
        if row["_field_count"] != row["_expected_count"]:
            raise ValueError(f"impact.csv:{line}: incorrect field count")
        intensity, offset = number(row["impact"]), number(row["offsetRatio"])
        region = row["region"] or row["regionName"]
        if not region or not row["provider"] or intensity is None or intensity < 0 or offset is None or not 0 <= offset <= 100:
            raise ValueError(f"impact.csv:{line}: invalid region/intensity/offset")
        regions.append({"provider": row["provider"], "provider_name": row["providerName"],
                        "region": region, "calculator_region": row["region"],
                        "region_name": row["regionName"] or region,
                        "impact_g_per_kwh": intensity, "offset_percent": offset,
                        "country": row["country"], "state": row["state"], "city": row["city"],
                        "source": row["source"]})
    if len({(r["provider"], r["region"]) for r in regions}) != len(regions):
        raise ValueError("Duplicate provider/region")

    aliases = json.loads((DATA / "gpu_aliases.json").read_text(encoding="utf-8"))["aliases"]
    instances = []
    for line, row in read_csv(DATA / "instances.csv", ["provider", "id", "gpu", "source"]):
        if row["_field_count"] != row["_expected_count"]:
            raise ValueError(f"instances.csv:{line}: incorrect field count")
        if row["gpu"] not in aliases:
            raise ValueError(f"instances.csv:{line}: unmapped GPU {row['gpu']}")
        alias = aliases[row["gpu"]]
        variants = [gpu_by_name[name] for name in alias["variants"]]
        variants.sort(key=lambda gpu: (gpu["tdp_watts"], gpu["name"]))
        chosen = variants[len(variants) // 2]
        instances.append({"provider": row["provider"], "id": row["id"], "gpu_alias": row["gpu"],
                          "gpu": chosen["name"], "ambiguous": len(variants) > 1,
                          "variants": alias["variants"], "strategy": alias["strategy"],
                          "reason": alias.get("reason"), "source": row["source"]})

    # A single editable config; the browser receives its generated copy.
    equivalences = json.loads((DATA / "equivalences.json").read_text(encoding="utf-8"))
    if equivalences.get("schema_version") != 1 or not isinstance(equivalences.get("records"), list):
        raise ValueError("Invalid equivalences schema")
    for eq in equivalences["records"]:
        if not all(key in eq for key in ("id", "value", "unit", "source_url", "year", "verified")):
            raise ValueError("Incomplete equivalence config")
        if eq["verified"] and (not isinstance(eq["value"], (int, float)) or not math.isfinite(eq["value"]) or eq["value"] <= 0):
            raise ValueError("Verified equivalences require positive finite values")
        if not isinstance(eq["year"], int) or not eq["source_url"].startswith("https://"):
            raise ValueError("Equivalences require a year and a source URL")
    return {"gpus_clean.json": envelope(sorted(gpus, key=lambda gpu: gpu["name"]), precisions=["FP32", "FP16"]),
            "hardware.json": envelope(hardware),
            "regions.json": envelope(regions, pue_used=False),
            "instance_gpu_map.json": envelope(instances, per_gpu=True),
            "excluded_gpus.json": envelope(excluded), "equivalences.json": equivalences}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Validate schema and fail if committed JSON is stale; write nothing")
    args = parser.parse_args()
    try:
        outputs = build()
        if not args.check:
            OUTPUT.mkdir(parents=True, exist_ok=True)
        for filename, document in outputs.items():
            content = json.dumps(document, ensure_ascii=False, indent=2, allow_nan=False) + "\n"
            path = OUTPUT / filename
            if args.check:
                if not path.exists() or path.read_text(encoding="utf-8") != content:
                    raise ValueError(f"Missing or stale {path.relative_to(ROOT)}; regenerate comparison data")
            else:
                path.write_text(content, encoding="utf-8", newline="\n")
        print(f"{'Checked' if args.check else 'Generated'} {len(outputs)} visualisation JSON files")
    except (ValueError, KeyError, OSError) as error:
        parser.exit(1, f"Comparison data error: {error}\n")


if __name__ == "__main__":
    main()
