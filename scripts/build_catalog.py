"""Publish one deterministic, versioned snapshot for calculator and comparisons."""
import hashlib
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]

def build():
    generated = ROOT / "data" / "generated"
    def read(name):
        return json.loads((generated / f"{name}.json").read_text(encoding="utf-8"))
    hardware = read("hardware")["records"]
    excluded = read("excluded_gpus")["records"]
    malformed = {row["name"] for row in excluded if row["raw"]["_field_count"] != row["raw"]["_expected_count"]}
    hardware = [dict(row, id=row["name"], source_date=None) for row in hardware
                if row["name"] not in malformed and row["type"] in ("gpu", "tpu")]
    regions = [dict(row, id=f'{row["provider"]}:{row["region"]}', source_date=None,
                    offset_source=None, offset_source_date=None)
               for row in read("regions")["records"] if row["impact_g_per_kwh"] > 0]
    body = {"schema_version": 1, "published_on": "2026-12-04", "method_version": "exact-1.0",
            "data_status": "historical", "hardware": hardware, "regions": regions,
            "instances": read("instance_gpu_map")["records"],
            "equivalences": read("equivalences")["records"],
            "equivalences_verified_on": json.loads((ROOT / "data" / "equivalences.json").read_text(encoding="utf-8")).get("verified_on"),
            "excluded": [{"name": row["name"], "reasons": row["reasons"]} for row in excluded]}
    digest = hashlib.sha256(json.dumps(body, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:12]
    return json.dumps(dict(body, version=f"snapshot-{digest}"), ensure_ascii=False, indent=2, allow_nan=False) + "\n"

if __name__ == "__main__":
    output = ROOT / "public" / "data" / "catalog.json"
    expected = build()
    if "--check" in sys.argv:
        if not output.exists() or output.read_text(encoding="utf-8") != expected:
            raise SystemExit("Catalogue absent ou périmé : npm run catalog:build")
        print("Catalogue cohérent et à jour avec les données locales.")
    else:
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_text(expected, encoding="utf-8")
        print("Catalogue publié : public/data/catalog.json")
