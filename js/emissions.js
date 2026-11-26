/* Shared calculator arithmetic. Legacy rounding preserves the original result. */
(function (root) {
  function calculateEmissions(watts, hours, impactKgPerKWh, offsetPercent, legacyRounding) {
    const round = legacyRounding ? (n) => Number(Number(n).toFixed(2)) : (n) => n;
    const energy = round((watts * hours) / 1000);
    const impact = impactKgPerKWh;
    const gross = round(energy * impact);
    const offset = round((gross * offsetPercent) / 100);
    return { energy, impact, gross, offset, net: legacyRounding ? gross - offset : gross * (1 - offsetPercent / 100) };
  }
  root.ImpactEmissions = { calculateEmissions };
  if (typeof module !== "undefined") module.exports = root.ImpactEmissions;
})(typeof window !== "undefined" ? window : globalThis);
