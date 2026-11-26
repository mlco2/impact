/* Pure comparison functions: no DOM, requests or changes to calculator state. */
(function (root) {
  const emissions = typeof module !== "undefined" ? require("./emissions.js") : root.ImpactEmissions;
  const saving = (baseline, alternative) => ({
    kg: baseline.gross - alternative.gross,
    percent: baseline.gross > 0 ? (1 - alternative.gross / baseline.gross) * 100 : 0
  });
  function estimate(gpu, hours, intensity, offset) {
    return { gpu, hours, ...emissions.calculateEmissions(gpu.tdp_watts, hours, intensity / 1000, offset, false) };
  }
  function sameWork(user, candidate, hours, intensity, offset = 0) {
    return estimate(candidate, hours * user.tflops / candidate.tflops, intensity, offset);
  }
  function compare(input, data) {
    const region = data.regions.records.find((r) => r.provider === input.provider && r.calculator_region === input.region);
    const custom = Number.isFinite(input.customImpact);
    const intensity = custom ? input.customImpact * 1000 : region && region.impact_g_per_kwh;
    const offset = custom ? (input.customOffset || 0) : region && region.offset_percent;
    if (!Number.isFinite(input.hours) || input.hours <= 0 || !Number.isFinite(intensity) || intensity < 0 || !Number.isFinite(input.watts) || input.watts <= 0) return null;
    const gpu = data.gpus.records.find((g) => g.name === input.gpu);
    const baseline = estimate({ ...(gpu || {}), name: input.gpu, tdp_watts: input.watts }, input.hours, intensity, offset);
    const offered = data.instances.records.filter((i) => i.provider === input.provider);
    const names = new Set(offered.map((i) => i.gpu));
    // The selected variant is always the reference, even if the instance alias
    // resolves to another variant. Alternative bars only use mapped offerings.
    const candidates = gpu ? data.gpus.records.filter((g) =>
      g.name !== gpu.name && g.memory_gb >= gpu.memory_gb && (!offered.length || names.has(g.name))
    ).map((g) => sameWork(gpu, g, input.hours, intensity, offset)) : [];
    const all = [baseline, ...candidates];
    const ordered = all.slice().sort((a, b) => a.gross - b.gross || a.hours - b.hours || a.gpu.name.localeCompare(b.gpu.name));
    const best = candidates.slice().sort((a, b) => a.gross - b.gross || a.hours - b.hours)[0];
    const bars = ordered.slice(0, 10);
    if (!bars.includes(baseline)) bars[9] = baseline;
    bars.sort((a, b) => a.gross - b.gross || a.hours - b.hours);
    const recommendations = candidates.length ? [
      all.slice().sort((a, b) => a.gross - b.gross || a.hours - b.hours)[0],
      all.slice().sort((a, b) => a.hours - b.hours || a.gross - b.gross)[0],
      all.slice().sort((a, b) => a.gross * a.hours - b.gross * b.hours || a.hours - b.hours)[0]
    ] : [];
    const providerRegions = data.regions.records.filter((r) => r.provider === input.provider);
    const cleanest = !custom && region && providerRegions.slice().sort((a, b) => a.impact_g_per_kwh - b.impact_g_per_kwh)[0];
    const regionAlternative = cleanest ? estimate(baseline.gpu, input.hours, cleanest.impact_g_per_kwh, cleanest.offset_percent) : null;
    return { baseline, candidates, bars, best, recommendations, region, cleanest, regionAlternative,
      availabilityChecked: offered.length > 0, mappings: offered.filter((i) => i.ambiguous),
      morePowerful: candidates.find((c) => c.gpu.tdp_watts > input.watts && c.hours < input.hours && c.gross < baseline.gross),
      hasComparableGPU: Boolean(gpu), intensity };
  }
  root.ImpactComparisonCalculation = { compare, sameWork, saving };
  if (typeof module !== "undefined") module.exports = root.ImpactComparisonCalculation;
})(typeof window !== "undefined" ? window : globalThis);
