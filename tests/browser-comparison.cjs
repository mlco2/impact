/* Optional end-to-end check: npm install --no-save --package-lock=false playwright lighthouse.
 * Uses installed Chrome, local CSV fixtures, and blocks pre-existing third-party
 * services for a deterministic audit. Neither tool is shipped to the browser.
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const os = require("node:os");
const { chromium } = require("playwright");
const ROOT = path.resolve(__dirname, "..");
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".csv": "text/csv", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const chrome = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";

(async () => {
  const server = http.createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const filename = path.resolve(ROOT, "." + (pathname === "/" ? "/index.html" : pathname));
    if (!filename.startsWith(ROOT + path.sep) || !fs.existsSync(filename) || !fs.statSync(filename).isFile()) { response.writeHead(404); response.end(); return; }
    response.setHeader("Content-Type", MIME[path.extname(filename)] || "application/octet-stream");
    response.end(fs.readFileSync(filename));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = "http://127.0.0.1:" + server.address().port;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "impact-browser-"));
  const context = await chromium.launchPersistentContext(profile, { executablePath: chrome, headless: true, args: ["--remote-debugging-port=9222"], viewport: { width: 1280, height: 900 } });
  await context.addInitScript(() => {
    window.lozad = () => ({ observe() {} });
    window.testLayoutShifts = [];
    new PerformanceObserver((list) => list.getEntries().forEach((entry) => {
      if (!entry.hadRecentInput) window.testLayoutShifts.push({ value: entry.value, ids: (entry.sources || []).map((s) => s.node && s.node.id) });
    })).observe({ type: "layout-shift", buffered: true });
  });
  await context.route("**/*", async (route) => {
    const url = route.request().url();
    if (url.startsWith(base)) return route.continue();
    if (/raw.githubusercontent.com\/mlco2\/impact\/master\/data\/(gpus|impact).csv/.test(url)) return route.fulfill({ contentType: "text/csv", body: fs.readFileSync(path.join(ROOT, "data", url.split("/").pop())) });
    // Preserve all site code, but isolate the audit from existing external services.
    if (route.request().resourceType() === "image") return route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>' });
    return route.fulfill({ contentType: route.request().resourceType() === "stylesheet" ? "text/css" : "text/javascript", body: "" });
  });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
    await page.goto(base + "/#compute");
    await page.locator("#computation-comparisons .comparison-block").first().waitFor({ state: "attached" });
    await page.waitForTimeout(500);
    assert.ok(await page.locator("#comparison-area").isHidden());
    const initialShifts = await page.evaluate(() => window.testLayoutShifts);
    assert.ok(!initialShifts.some((shift) => shift.ids.some((id) => id === "comparison-area" || id === "computation-comparisons")));
    await page.locator("#compute-submit").click();
    await page.locator("#comparison-area").waitFor({ state: "visible" });
    assert.equal(await page.locator("#computation-comparisons .comparison-block").count(), 3);
    await page.locator("#compute-gpu").selectOption("Tesla V100-SXM2-16GB");
    await page.locator("#compute-researcher-mode").check();
    await page.locator("#compute-provider").selectOption("gcp");
    await page.locator("#compute-region").selectOption("us-central1");
    await page.waitForTimeout(200);
    assert.equal(await page.locator("#computation-comparisons .comparison-block").count(), 4);
    assert.match(await page.locator("#computation-comparisons").innerText(), /14\.16 kg CO₂eq before offsets/);
    await page.locator("#compute-submit").click();
    await page.locator("#result-card").waitFor({ state: "visible" });
    assert.equal(await page.locator("#emitted-value").innerText(), "14.25");
    await page.locator("#compute-provider").selectOption("aws");
    await page.locator("#compute-gpu").selectOption("Tesla V100-PCIE-16GB");
    await page.waitForTimeout(200);
    const labels = await page.locator("#computation-comparisons .comparison-block").nth(1).locator(".comparison-bar-name").allTextContents();
    assert.ok(labels.length >= 2 && labels.every((label) => ["Tesla V100-PCIE-16GB", "Tesla K80", "T4"].includes(label)));
    const button = page.locator(".comparison-bar-control").first();
    await button.focus();
    assert.ok(await button.locator("..").locator(".comparison-tooltip").isVisible());
    await page.locator("#compute-provider").selectOption("custom");
    await page.locator("#compute-custom-impact").fill("0.432");
    await page.waitForTimeout(200);
    assert.equal(await page.locator("#computation-comparisons .comparison-block").count(), 3);
    await page.setViewportSize({ width: 360, height: 800 });
    await page.waitForTimeout(200);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 360));
    const screenshot = path.join(os.tmpdir(), "impact-comparison-mobile.png");
    await page.locator("#mainNav").evaluate((node) => { node.style.visibility = "hidden"; });
    await page.locator("#comparison-area").screenshot({ path: screenshot });
    await page.locator("#mainNav").evaluate((node) => { node.style.visibility = ""; });
    assert.deepEqual(errors, []);
    const shifts = await page.evaluate(() => window.testLayoutShifts);
    console.log(JSON.stringify({ browser: "passed", consoleErrors: errors, viewport: 360, initialComparisonLayoutShifts: 0, layoutShifts: shifts, screenshot }, null, 2));

    const { default: lighthouse } = await import("lighthouse");
    // Audit the actual visible result state, including all four new blocks.
    await context.addInitScript(() => {
      if (!location.search.includes("comparison-audit")) return;
      const observer = new MutationObserver(() => {
        if (!document.querySelector("#computation-comparisons .comparison-block")) return;
        observer.disconnect();
        const change = (id, value, checked) => {
          const node = document.getElementById(id);
          if (checked !== undefined) node.checked = checked;
          else node.value = value;
          node.dispatchEvent(new Event("change", { bubbles: true }));
        };
        change("compute-gpu", "Tesla V100-SXM2-16GB");
        change("compute-researcher-mode", null, true);
        change("compute-provider", "gcp");
        change("compute-region", "us-central1");
        document.getElementById("compute-submit").click();
      });
      observer.observe(document, { subtree: true, childList: true });
    });
    const audit = await lighthouse(base + "/?comparison-audit=1#compute", { port: 9222, onlyCategories: ["accessibility"], disableStorageReset: true, output: "json" });
    const score = audit.lhr.categories.accessibility.score * 100;
    const failed = Object.values(audit.lhr.audits).filter((item) => item.score !== null && item.score < 1).map((item) => ({ id: item.id, title: item.title }));
    const report = path.join(os.tmpdir(), "impact-lighthouse.json");
    fs.writeFileSync(report, audit.report);
    console.log(JSON.stringify({ accessibilityScore: score, report, failed }, null, 2));
    assert.ok(score >= 90, "Lighthouse accessibility score must be at least 90");
  } finally {
    await context.close();
    await new Promise((resolve) => server.close(resolve));
    // Leave the browser profile in the system temp directory; no recursive deletion.
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
