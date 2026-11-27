"""Pure comparisons anchored on the original calculator's supplied numbers."""
import math


def same_work(user, candidate, hours, gross_kg, energy_kwh, precision="FP32"):
    key = "tflops32" if precision == "FP32" else "tflops16"
    ratio = user[key] / candidate[key]
    power_ratio = candidate["tdp_watts"] / user["tdp_watts"]
    return {"gpu": candidate, "hours": hours * ratio, "gross": gross_kg * power_ratio * ratio,
            "energy": energy_kwh * power_ratio * ratio, "user": False}


def saving(baseline, candidate):
    difference = baseline["gross"] - candidate["gross"]
    return {"kg": difference, "percent": difference / baseline["gross"] * 100 if baseline["gross"] else 0}


def region_gross(gross_kg, current_intensity, alternative_intensity):
    if current_intensity == 0:
        return gross_kg  # The minimum is also zero; no percentage division by zero.
    return gross_kg * alternative_intensity / current_intensity


def pareto_front(rows):
    front = []
    for row in sorted(rows, key=lambda r: (r["hours"], r["gross"], r["gpu"]["name"])):
        if not front or row["gross"] < front[-1]["gross"]:
            front.append(row)
    return front


def recommendations(rows):
    if not rows:
        return []
    return [min(rows, key=lambda r: (r["gross"], r["hours"])),
            min(rows, key=lambda r: (r["hours"], r["gross"])),
            min(rows, key=lambda r: (r["gross"] * r["hours"], r["hours"]))]


def compare(inputs, bundle):
    for key in ("hours", "grossKg", "netKg", "energyKWh", "offsetPercent"):
        value = inputs[key]
        if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or value < 0:
            raise ValueError(f"Invalid {key}")
    if inputs["hours"] <= 0:
        raise ValueError("Hours must be positive")
    gpus = bundle["gpus"]["records"]
    user = next((g for g in bundle["hardware"]["records"] if g["name"] == inputs["hardware"]), None)
    current = next((r for r in bundle["regions"]["records"] if r["provider"] == inputs["provider"] and (r["calculator_region"] == inputs["region"] or r["region"] == inputs["region"])), None)
    custom = inputs["customIntensity"] is not None
    intensity = inputs["customIntensity"] * 1000 if custom else current["impact_g_per_kwh"] if current else inputs["grossKg"] / inputs["energyKWh"] * 1000 if inputs["energyKWh"] else 0
    if not math.isfinite(intensity) or intensity < 0:
        raise ValueError("Invalid grid intensity")
    offered = [row for row in bundle["instances"]["records"] if row["provider"] == inputs["provider"]]
    available = {row["gpu"] for row in offered}
    memory = user["memory_gb"] if user else None
    pool = [g for g in gpus if (not offered or g["name"] in available) and (not memory or g["memory_gb"] >= memory)]
    eligible_user = user and user["comparable"]
    precision = "FP32"
    if eligible_user and user["tflops16"] and (not user["tflops32"] or any(not g["tflops32"] and g["tflops16"] for g in pool)):
        precision = "FP16"
    key = "tflops32" if precision == "FP32" else "tflops16"
    anchored = bool(eligible_user and user[key])
    if not anchored:
        precision = "FP32" if any(g["tflops32"] for g in pool) else "FP16"
        key = "tflops32" if precision == "FP32" else "tflops16"
    omitted = [g["name"] for g in pool if not g[key]]
    pool = [g for g in pool if g[key]]
    baseline = {"gpu": user or {"name": inputs["hardware"]}, "hours": inputs["hours"],
                "gross": inputs["grossKg"], "energy": inputs["energyKWh"], "user": True}
    if anchored:
        candidates = [same_work(user, g, inputs["hours"], inputs["grossKg"], inputs["energyKWh"], precision) for g in pool if g["name"] != user["name"]]
        rows = [baseline, *candidates]
    else:
        # One TFLOP-hour = one hour at one TFLOP/s. Report gram units in this fallback.
        candidates = [{"gpu": g, "hours": 1 / g[key], "gross": g["tdp_watts"] / g[key] / 1000 * intensity,
                       "energy": g["tdp_watts"] / g[key] / 1000, "user": False} for g in pool]
        rows = candidates
    ordered = sorted(rows, key=lambda r: (r["gross"], r["hours"], r["gpu"]["name"]))
    bars = ordered[:10]
    if anchored and baseline not in bars:
        bars[-1] = baseline
        bars.sort(key=lambda r: (r["gross"], r["hours"]))
    best = min(candidates, key=lambda r: (r["gross"], r["hours"])) if candidates else None
    region = None
    if not custom and current:
        cleanest = min((r for r in bundle["regions"]["records"] if r["provider"] == inputs["provider"]), key=lambda r: r["impact_g_per_kwh"])
        region = {"current": current, "alternative": cleanest, "gross": region_gross(inputs["grossKg"], current["impact_g_per_kwh"], cleanest["impact_g_per_kwh"])}
    return {"baseline": baseline, "net": inputs["netKg"], "rows": rows, "bars": bars, "best": best,
            "recommendations": recommendations(rows), "precision": precision, "anchored": anchored,
            "region": region, "intensity": intensity, "availability_checked": bool(offered),
            "mappings": list({i["gpu_alias"]: i for i in offered if i["ambiguous"]}.values()), "omitted": omitted,
            "more_powerful": next((r for r in candidates if anchored and r["gpu"]["tdp_watts"] > user["tdp_watts"] and r["hours"] < inputs["hours"] and r["gross"] < inputs["grossKg"]), None)}
