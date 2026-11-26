/* All English copy for the comparison feature lives here. */
(function (root) {
  root.ImpactComparisonStrings = {
    loading: "Loading comparison data…", error: "Comparison data could not be loaded. The calculator remains available.",
    invalid: "Enter valid calculator inputs to compare alternatives.",
    impact: "Your impact", hardware: "Same computation, other hardware", recommendations: "Our recommendations",
    region: "What if you changed region?", gross: "{kg} kg CO₂eq before offsets", net: "After offsets: {kg} kg CO₂eq",
    basis: "Comparisons use full CSV precision. The original calculator rounds intermediate values, so its displayed result may differ slightly.",
    equivalenceLabels: { car: "km by an average gasoline car", phone: "smartphone charges" },
    equivalenceNote: "Illustrative US averages, with different system boundaries; not lifecycle comparisons.",
    source: "EPA reference ({year})", placeholder: "Reference awaiting verification",
    assumptions: "Estimate at equal amount of computation, based on peak FP32 performance and TDP, per GPU. Real results depend on your workload.",
    limits: "TDP is an upper bound, not measured power. Memory is only a proxy for task fit. Datacenter PUE is excluded.",
    unavailable: "This hardware has no reliable GPU performance or memory data for comparison. Your impact and region estimates remain available.",
    noCandidates: "No other GPU in the data meets the memory and provider filters.",
    availability: "Availability not checked. All GPUs with enough memory are considered.",
    offered: "Alternatives are listed in this provider’s instance data. Comparisons are per GPU; instance GPU counts are unknown.",
    mapping: "Ambiguous offering: {alias} is represented by {gpu}, using median TDP with an alphabetical tie-break. This is a proxy, not a verified instance configuration.",
    hardwareTitle: "With a {gpu}, you would emit {percent}% less for the same training.",
    efficient: "You already picked one of the most efficient options.",
    zero: "At zero grid emissions, all eligible options have zero operational emissions.",
    powerInsight: "The {gpu} uses more power but finishes sooner, reducing emissions for the same work.",
    user: "Your choice", best: "Best alternative", alternative: "Alternative",
    barValue: "{kg} kg CO₂eq · {hours} h", tooltip: "{name}: {kg} kg CO₂eq, {hours} h, {energy} kWh; {watts} W; {intensity} g CO₂eq/kWh.",
    lowest: "Lowest emissions", fastest: "Fastest", compromise: "Best compromise",
    cardSaving: "{percent}% less · {kg} kg saved", cardIncrease: "{percent}% more · {kg} kg extra",
    same: "Same emissions as your choice", compromiseNote: "Best compromise minimises emissions × duration; cost is not included.",
    regionTitle: "Moving to {region} would reduce emissions by {percent}%.",
    cleanRegion: "You already selected a region with the lowest grid emissions for this provider.",
    currentRegion: "Current: {region}", bestRegion: "Lowest grid emissions: {region}",
    offsets: "Offsets do not change the real carbon intensity of the grid.",
    regionAssumption: "Same hardware and duration; only the region changes. Gross emissions are compared; PUE is excluded.",
    summary: "{kg} kg CO₂eq before offsets. {insight}"
  };
  if (typeof module !== "undefined") module.exports = root.ImpactComparisonStrings;
})(typeof window !== "undefined" ? window : globalThis);
