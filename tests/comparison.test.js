const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { compare, sameWork } = require("../js/comparison-calculation.js");
const { calculateEmissions } = require("../js/emissions.js");
const read = (name) => JSON.parse(fs.readFileSync(path.join(__dirname, "../data/generated/" + name + ".json")));
const data = { gpus: read("gpus_clean"), regions: read("regions"), instances: read("instance_gpu_map"), equivalences: read("equivalences") };
const gpu = (name) => data.gpus.records.find((g) => g.name === name);
const input = (name, extra = {}) => ({ gpu: name, watts: gpu(name).tdp_watts, hours: 100, provider: "gcp", region: "us-central1", customImpact: null, customOffset: null, ...extra });

test("V100 250 W, 100 h, GCP us-central1 emits 14.16 kg gross despite 100% offsets", () => {
  const model = compare(input("Tesla V100-SXM2-16GB"), data);
  assert.equal(model.baseline.gross.toFixed(2), "14.16");
  assert.equal(model.baseline.net, 0);
  assert.ok(model.candidates.every((c) => c.gross > 0 && c.net === 0));
});
test("equal-work T4 regression: 184.3 h, 12.9 kWh, 57% less energy", () => {
  const result = sameWork(gpu("Tesla V100-SXM2-32GB"), gpu("T4"), 100, 566.3);
  assert.equal(result.hours.toFixed(1), "184.3");
  assert.equal(result.energy.toFixed(1), "12.9");
  assert.equal(((1 - result.energy / 30) * 100).toFixed(0), "57");
  assert.ok(!compare(input("Tesla V100-SXM2-32GB"), data).candidates.some((c) => c.gpu.name === "T4"));
});
test("AWS p3 GPU only compares mapped AWS offerings", () => {
  const p3 = data.instances.records.find((i) => i.id === "p3.2xlarge");
  const model = compare(input(p3.gpu, { provider: "aws", region: "us-east-1" }), data);
  const offered = new Set(data.instances.records.filter((i) => i.provider === "aws").map((i) => i.gpu));
  assert.ok(model.candidates.length > 0);
  assert.ok(model.bars.every((c) => offered.has(c.gpu.name)));
  assert.ok(model.availabilityChecked);
  assert.ok(model.mappings.every((m) => m.ambiguous));
});
test("custom carbon intensity hides regions and still compares hardware", () => {
  const model = compare(input("Tesla V100-SXM2-16GB", { provider: "custom", region: null, customImpact: 0.432, customOffset: 0 }), data);
  assert.equal(model.regionAlternative, null);
  assert.equal(model.baseline.gross, 10.8);
  assert.ok(model.candidates.length > 0 && model.recommendations.length === 3);
});
test("Scaleway blank region resolves without losing its name", () => {
  const model = compare(input("T4", { provider: "scaleway", region: "" }), data);
  assert.equal(model.cleanest.region, "Paris");
  assert.equal(model.baseline.gross, 0.735);
});
test("10 bars retain user choice, sorting and memory fit", () => {
  const model = compare(input("Tesla K80"), data);
  assert.equal(model.bars.length, 10);
  assert.ok(model.bars.includes(model.baseline));
  assert.ok(model.bars.every((c, index) => index === 0 || c.gross >= model.bars[index - 1].gross));
  assert.ok(model.candidates.every((c) => c.gpu.memory_gb >= 12));
});
test("zero grid emissions, unsupported hardware and invalid inputs are handled", () => {
  const model = compare(input("T4", { provider: "custom", customImpact: 0 }), data);
  assert.equal(model.baseline.gross, 0);
  assert.ok(model.candidates.every((c) => c.gross === 0));
  const excluded = compare({ ...input("T4"), gpu: "H100 SXM", watts: 700 }, data);
  assert.equal(excluded.hasComparableGPU, false);
  assert.equal(excluded.recommendations.length, 0);
  assert.equal(compare(input("T4", { hours: NaN }), data), null);
});
test("recommendations use all eligible options and minimise their stated objectives", () => {
  const model = compare(input("Tesla V100-SXM2-16GB"), data);
  const all = [model.baseline, ...model.candidates];
  assert.equal(model.recommendations[0].gross, Math.min(...all.map((c) => c.gross)));
  assert.equal(model.recommendations[1].hours, Math.min(...all.map((c) => c.hours)));
  assert.equal(model.recommendations[2].gross * model.recommendations[2].hours, Math.min(...all.map((c) => c.gross * c.hours)));
});
test("GPU exclusions and recomputed efficiency are auditable", () => {
  const excluded = read("excluded_gpus").records;
  for (const name of ["GTX 750", "H100 SXM", "H100 NVL", "A10G", "AGX Xavier"]) assert.ok(excluded.some((g) => g.name === name));
  for (const g of data.gpus.records) assert.equal(g.gflops_per_watt, g.tflops * 1000 / g.tdp_watts);
});
test("local comparison JSON loads once and is shared between callers", async () => {
  const urls = [];
  const context = vm.createContext({ window: {}, fetch: async (url) => {
    urls.push(url);
    return { ok: true, json: async () => ({ schema_version: 1, records: [] }) };
  } });
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../js/comparison-data.js"), "utf8"), context);
  const first = context.window.ImpactComparisonData.load();
  assert.equal(first, context.window.ImpactComparisonData.load());
  await first;
  assert.equal(urls.length, 4);
  assert.ok(urls.every((url) => url.startsWith("data/generated/") && url.endsWith(".json")));
});

// Run the actual setDetails() and capture every text/html write, including
// LaTeX and the original equivalences. Fixtures were captured before this change.
function calculatorSnapshot(source, values) {
  const writes = {};
  const jquery = (selector) => {
    const chain = {};
    ["text", "html", "show", "hide"].forEach((method) => {
      chain[method] = (value) => { writes[selector + ":" + method] = value === undefined ? true : value; return chain; };
    });
    return chain;
  };
  const context = vm.createContext({ $: jquery, jQuery: jquery, ImpactEmissions: { calculateEmissions }, console: { log() {} } });
  vm.runInContext(source.split("(async function ($)")[0], context);
  context.fixtureValues = values;
  vm.runInContext(`state = { gpus: { "fixture GPU": { watt: 250 } }, providers: { gcp: { __min: { region: "clean" }, current: { impact: 566, offsetRatio: 100, providerName: "Google Cloud Platform" }, clean: { impact: 10, offsetRatio: 100, regionName: "Clean region" } } } }; setDetails(fixtureValues);`, context);
  return JSON.parse(JSON.stringify(writes));
}
test("original calculator DOM output snapshot remains unchanged, including rounding and offsets", () => {
  const source = fs.readFileSync(path.join(__dirname, "../js/grayscale.js"), "utf8");
  const snapshots = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures/calculator-results.json")));
  for (const snapshot of snapshots) assert.deepEqual(calculatorSnapshot(source, snapshot.input), snapshot.output);
});

module.exports = { calculatorSnapshot };
