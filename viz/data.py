"""Load validated JSON, without pandas or browser-specific dependencies."""
from pathlib import Path
import json


def load_bundle(bundle=None):
    if bundle is None:
        root = Path(__file__).resolve().parents[1]
        names = {"gpus": "gpus_clean", "hardware": "hardware", "regions": "regions", "instances": "instance_gpu_map", "equivalences": "equivalences"}
        bundle = {key: json.loads((root / "data/generated" / f"{filename}.json").read_text(encoding="utf-8")) for key, filename in names.items()}
        bundle["strings"] = json.loads((root / "viz/strings.json").read_text(encoding="utf-8"))
    for key in ("gpus", "hardware", "regions", "instances", "equivalences"):
        expected = 1 if key == "equivalences" else 2
        if bundle[key].get("schema_version") != expected or not isinstance(bundle[key].get("records"), list):
            raise ValueError(f"Invalid {key} schema")
    return bundle
