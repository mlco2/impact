const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { calculateEmissions } = require("../js/emissions.js");
const source = fs.readFileSync(path.join(__dirname, "../js/grayscale.js"), "utf8").split("(async function ($)")[0];
const snapshots = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures/calculator-results.json")));

function run(input, submit = false) {
  const writes = {}, events = [];
  const jquery = (selector) => {
    const chain = { 0: { reportValidity: () => true } };
    for (const method of ["text", "html", "show", "hide", "stop", "height", "removeClass"]) chain[method] = (value) => {
      writes[selector + ":" + method] = value === undefined ? true : value;
      return chain;
    };
    chain.prop = () => input.provider !== "custom";
    chain.val = () => ({ "#compute-gpu option:selected": input.gpu, "#compute-provider option:selected": input.provider,
      "#compute-region option:selected": input.region, "#compute-custom-impact": input.customImpact, "#compute-hours": input.hours })[selector];
    return chain;
  };
  const context = vm.createContext({ $: jquery, jQuery: jquery, ImpactEmissions: { calculateEmissions }, console: { log() {} },
    setTimeout() {}, clearTimeout() {}, document: { dispatchEvent: (event) => events.push(event) },
    CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options.detail; } } });
  vm.runInContext(source, context);
  context.fixtureValues = input;
  vm.runInContext(`state = { gpus: { "fixture GPU": { watt: 250 } }, providers: { gcp: { __min: { region: "clean" }, current: { impact: 566, offsetRatio: 100, providerName: "Google Cloud Platform" }, clean: { impact: 10, offsetRatio: 100, regionName: "Clean region" } } } }; ${submit ? "submitCompute()" : "setDetails(fixtureValues)"};`, context);
  return JSON.parse(JSON.stringify({ writes, events }));
}
test("original calculator DOM and LaTeX snapshots remain unchanged", () => {
  for (const snapshot of snapshots) assert.deepEqual(run(snapshot.input).writes, snapshot.output);
});
test("compute dispatches exactly the calculator's own result values", () => {
  const result = run(snapshots[0].input, true);
  assert.equal(result.events.length, 1);
  assert.deepEqual(result.events[0], { type: "mlco2:calculated", detail: {
    hardware: "fixture GPU", hours: 100, provider: "gcp", region: "current", customIntensity: null,
    offsetPercent: 100, energyKWh: 25, grossKg: 14.25, netKg: 0
  } });
  assert.equal(result.events[0].detail.grossKg, result.writes["#emitted-value:text"]);
});
