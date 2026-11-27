/* Python and plotting run off the main thread. Only this pinned runtime is external. */
const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/";
let initialization, latestId = 0, runtime;

async function initialize() {
  const started = performance.now();
  const names = { gpus: "gpus_clean", hardware: "hardware", regions: "regions", instances: "instance_gpu_map", equivalences: "equivalences" };
  const modules = ["__init__", "data", "calc", "charts", "api"];
  const local = Promise.all([
    ...Object.entries(names).map(async ([key, name]) => {
      const response = await fetch("../data/generated/" + name + ".json");
      if (!response.ok) throw new Error("Local visualisation data unavailable");
      return [key, await response.json()];
    }),
    ...modules.map(async (name) => {
      const response = await fetch("../viz/" + name + ".py");
      if (!response.ok) throw new Error("Python visualisation code unavailable");
      return [name + ".py", await response.text()];
    }),
    fetch("../viz/strings.json").then(async (response) => {
      if (!response.ok) throw new Error("Visualisation strings unavailable");
      return ["strings", await response.json()];
    })
  ]);
  // Attach rejection handling now while the independent runtime loads.
  local.catch(() => {});
  importScripts(PYODIDE_URL + "pyodide.js");
  runtime = await loadPyodide({ indexURL: PYODIDE_URL });
  // loadPackage resolves matplotlib's required dependencies; no pandas/plotly.
  await runtime.loadPackage(["numpy", "matplotlib"], { messageCallback() {}, errorCallback() {} });
  const entries = await local;
  const bundle = {};
  runtime.FS.mkdirTree("/viz");
  entries.forEach(([key, value]) => {
    if (key.endsWith(".py")) runtime.FS.writeFile("/viz/" + key, value);
    else bundle[key] = value;
  });
  runtime.globals.set("_viz_bundle", JSON.stringify(bundle));
  runtime.runPython("import sys, json\nsys.path.insert(0, '/')\nfrom viz.api import configure, render_all\nconfigure(json.loads(_viz_bundle))");
  runtime.globals.delete("_viz_bundle");
  return { loadMs: performance.now() - started };
}

self.onmessage = async ({ data }) => {
  if (!data || data.type !== "render") return;
  latestId = data.id;
  try {
    if (!initialization) initialization = initialize();
    const loading = await initialization;
    if (data.id !== latestId) return;
    const started = performance.now();
    // User input is JSON data in a Python global; it is never Python source.
    runtime.globals.set("_viz_inputs", JSON.stringify(data.inputs));
    const result = JSON.parse(runtime.runPython("json.dumps(render_all(json.loads(_viz_inputs)), allow_nan=False)"));
    runtime.globals.delete("_viz_inputs");
    self.postMessage({ type: "rendered", id: data.id, result, stats: { ...loading, renderMs: performance.now() - started,
      resources: performance.getEntriesByType("resource").filter((r) => r.name.startsWith(PYODIDE_URL)).map((r) => ({ url: r.name, bytes: r.encodedBodySize, transferBytes: r.transferSize })) } });
  } catch (error) {
    initialization = undefined;  // Allow a subsequent Compute to retry initialization.
    self.postMessage({ type: "error", id: data.id, debug: String(error) });
  }
};
