/* Real Pyodide browser test; external legacy services are stubbed, Python is not. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const os = require("node:os");
const { chromium } = require("playwright");
const ROOT = path.resolve(__dirname, "..");
const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/";
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".csv": "text/csv", ".py": "text/plain", ".woff2": "font/woff2" };
const chrome = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";

(async () => {
  const server = http.createServer((request, response) => {
    const name = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const file = path.resolve(ROOT, "." + (name === "/" ? "/index.html" : name));
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404); response.end(); return; }
    response.setHeader("Content-Type", MIME[path.extname(file)] || "application/octet-stream");
    response.end(fs.readFileSync(file));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = "http://127.0.0.1:" + server.address().port;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "impact-viz-browser-"));
  const context = await chromium.launchPersistentContext(profile, { executablePath: chrome, headless: true, viewport: { width: 1280, height: 900 } });
  const transfers = [], errors = [], measurements = [];
  context.on("requestfinished", async (request) => {
    if (request.url().startsWith(PYODIDE)) {
      const size = await request.sizes().catch(() => ({}));
      transfers.push({ url: request.url(), bytes: size.responseBodySize || 0 });
    }
  });
  await context.addInitScript(() => {
    window.lozad = () => ({ observe() {} });
    window.calculations = [];
    document.addEventListener("mlco2:calculated", ({ detail }) => window.calculations.push(detail));
    window.vizScrolls = [];
    const scroll = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (options) {
      if (this.id === "viz-area") window.vizScrolls.push(options);
      return scroll.call(this, options);
    };
  });
  await context.route("**/*", async (route) => {
    const url = route.request().url();
    if (url.startsWith(base) || url.startsWith(PYODIDE)) return route.continue();
    if (/raw.githubusercontent.com\/mlco2\/impact\/master\/data\/(gpus|impact).csv/.test(url)) return route.fulfill({ contentType: "text/csv", body: fs.readFileSync(path.join(ROOT, "data", url.split("/").pop())) });
    if (route.request().resourceType() === "image") return route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>' });
    return route.fulfill({ contentType: route.request().resourceType() === "stylesheet" ? "text/css" : "text/javascript", body: "" });
  });
  try {
    const page = await context.newPage();
    await page.emulateMedia({ reducedMotion: "reduce" });
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
    await page.goto(base + "/#compute");
    await page.locator("#compute-gpu option").first().waitFor({ state: "attached" });
    assert.ok(await page.locator("#viz-area").isHidden());
    assert.equal(transfers.length, 0, "Python must load lazily");
    await page.locator("#compute-gpu").selectOption("Tesla V100-SXM2-16GB");
    await page.locator("#compute-researcher-mode").check();
    await page.locator("#compute-provider").selectOption("gcp");
    await page.locator("#compute-region").selectOption("us-central1");
    async function compute(label) {
      const previous = await page.locator("#viz-area").getAttribute("data-request-id");
      await page.locator("#compute-submit").click();
      await page.waitForFunction((previous) => {
        const area = document.getElementById("viz-area");
        return area.dataset.requestId !== previous && area.dataset.requestId || area.vizError;
      }, previous, { timeout: 180000 });
      const result = await page.locator("#viz-area").evaluate((area) => ({ error: area.vizError, elapsedMs: Number(area.dataset.elapsedMs), stats: area.vizStats }));
      assert.ok(!result.error, result.error);
      console.log(JSON.stringify({ label, elapsedMs: result.elapsedMs, pythonRenderMs: result.stats.renderMs }));
      measurements.push({ label, ...result });
      return result;
    }
    // While Python downloads, normal inputs and the original result stay usable.
    const first = compute("cold V100 GCP");
    await page.locator("#viz-status").waitFor({ state: "visible" });
    assert.ok(await page.locator("#compute-hours").isEnabled());
    await page.locator("#compute-hours").fill("101");
    await page.locator("#compute-hours").fill("100");
    await first;
    assert.equal(await page.locator("#viz-output .viz-block").count(), 4);
    assert.equal(await page.locator("#viz-output svg").count(), 3);
    assert.ok(await page.evaluate(() => {
      const ids = Array.from(document.querySelectorAll("#viz-output svg [id]")).map((node) => node.id);
      return ids.length === new Set(ids).size;
    }));
    assert.equal(await page.locator("#viz-output [data-block='impact'] .viz-insight").innerText(), "14.25 kg CO₂eq before offsets");
    const event = await page.evaluate(() => window.calculations.at(-1));
    assert.equal(event.grossKg, 14.25);
    if (process.env.VIZ_PROFILE) {
      const profile = await page.workers()[0].evaluate((inputs) => {
        runtime.globals.set("_benchmark_input", JSON.stringify(inputs));
        return runtime.runPython("import cProfile, pstats, io\n_benchmark = cProfile.Profile()\n_benchmark.enable()\nrender_all(json.loads(_benchmark_input))\n_benchmark.disable()\n_profile_stream = io.StringIO()\npstats.Stats(_benchmark, stream=_profile_stream).sort_stats('cumtime').print_stats(30)\n_profile_stream.getvalue()");
      }, event);
      fs.writeFileSync(path.join(os.tmpdir(), "impact-viz-profile.txt"), profile);
      console.log(profile);
    }
    const user = await page.locator("[data-block='hardware'] svg desc").textContent();
    assert.match(user, /Tesla V100-SXM2-16GB: 14\.25 kg/);
    const before = await page.locator("[data-block='hardware'] svg").getAttribute("aria-label");
    await page.locator("#compute-gpu").selectOption("T4");
    const warm = await compute("warm T4 GCP");
    assert.notEqual(await page.locator("[data-block='hardware'] svg").getAttribute("aria-label"), before);
    assert.ok(warm.elapsedMs < 1000, "Later complete renders should take under one second: " + warm.elapsedMs);
    await page.locator("#compute-provider").selectOption("aws");
    await page.locator("#compute-gpu").selectOption("Tesla V100-PCIE-16GB");
    await compute("warm AWS offerings");
    const aws = await page.locator("[data-block='hardware'] svg desc").textContent();
    assert.match(aws, /T4/);
    assert.ok(!/L40|RTX|TPU/.test(aws));
    await page.locator("#compute-provider").selectOption("gcp");
    await page.locator("#compute-gpu").selectOption("A100 PCIe 40/80GB");
    await compute("warm A100 FP16");
    assert.match(await page.locator("[data-block='hardware'] svg").textContent(), /FP16/);
    assert.ok(await page.locator("[data-block='hardware'] svg text").count() > 10);
    await page.locator("#compute-gpu").selectOption("Tesla P40");
    await compute("warm P40 fallback");
    assert.equal(await page.locator("[data-block='hardware'] h3").innerText(), "Most efficient GPUs in your region");
    assert.equal((await page.locator("#viz-output").innerText()).match(/We have no performance data/g).length, 1);
    await page.locator("#compute-provider").selectOption("custom");
    await page.locator("#compute-custom-impact").fill("0.432");
    await compute("warm custom grid");
    assert.equal(await page.locator("#viz-output .viz-block").count(), 3);
    await page.setViewportSize({ width: 360, height: 800 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 360));
    assert.equal(await page.locator("#viz-output .viz-note").count(), 3);
    await page.locator("[data-block='recommendations'] details").first().locator("summary").focus();
    await page.keyboard.press("Enter");
    assert.ok(await page.locator("[data-block='recommendations'] svg").isVisible());
    await page.locator("#mainNav").evaluate((node) => { node.style.visibility = "hidden"; });
    const screenshot = path.join(os.tmpdir(), "impact-viz-mobile.png");
    await page.locator("#viz-area").screenshot({ path: screenshot });
    await page.locator("#mainNav").evaluate((node) => { node.style.visibility = ""; });
    assert.equal((await page.evaluate(() => window.vizScrolls)).length, 1);
    assert.equal((await page.evaluate(() => window.vizScrolls))[0].behavior, "auto");
    await page.evaluate(() => {
      window.revisions = [];
      new MutationObserver(() => {
        const title = document.querySelector("[data-block='impact'] .viz-insight");
        if (title) window.revisions.push(title.textContent);
      }).observe(document.getElementById("viz-output"), { childList: true });
      document.getElementById("compute-gpu").value = "T4";
      document.getElementById("compute-hours").value = "100";
      document.getElementById("compute-form").requestSubmit();
    });
    await page.waitForTimeout(40);
    await page.evaluate(() => {
      document.getElementById("compute-hours").value = "200";
      document.getElementById("compute-form").requestSubmit();
    });
    await page.waitForFunction(() => document.querySelector("[data-block='impact'] .viz-insight")?.textContent === "6.05 kg CO₂eq before offsets");
    assert.deepEqual(await page.evaluate(() => window.revisions), ["6.05 kg CO₂eq before offsets"]);
    assert.deepEqual(errors, []);
    assert.ok(transfers.every((r) => !/pandas|plotly/.test(r.url)));
    assert.ok(measurements.slice(1).every((m) => m.elapsedMs < 1000));
    const stats = await page.locator("#viz-area").evaluate((area) => area.vizStats);
    const report = { measurements, transferBytes: transfers.reduce((sum, row) => sum + row.bytes, 0), resourceTimingBytes: stats.resources.reduce((sum, row) => sum + row.bytes, 0), transfers, screenshot, errors };
    fs.writeFileSync(path.join(os.tmpdir(), "impact-viz-browser.json"), JSON.stringify(report, null, 2));
    console.log(JSON.stringify({ measurements: measurements.map(({ label, elapsedMs, stats }) => ({ label, elapsedMs, pythonRenderMs: stats.renderMs })), transferBytes: report.transferBytes, resourceTimingBytes: report.resourceTimingBytes, screenshot, errors }, null, 2));
    // A CDN failure must preserve the calculator and show one friendly sentence.
    await context.route(PYODIDE + "pyodide.js", (route) => route.abort());
    const failure = await context.newPage();
    await failure.goto(base + "/#compute");
    await failure.locator("#compute-gpu option").first().waitFor({ state: "attached" });
    await failure.locator("#compute-submit").click();
    await failure.waitForFunction(() => document.getElementById("viz-status").textContent.includes("could not prepare"));
    await failure.locator("#result-card").waitFor({ state: "visible" });
    assert.ok(Number(await failure.locator("#emitted-value").textContent()) >= 0);
    assert.equal(await failure.locator("#viz-output .viz-block").count(), 0);
    await failure.close();
  } finally {
    await context.close();
    await new Promise((resolve) => server.close(resolve));
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
