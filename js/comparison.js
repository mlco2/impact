(function () {
  const container = document.getElementById("computation-comparisons");
  if (!container) return;
  const strings = window.ImpactComparisonStrings;
  const status = document.getElementById("comparison-loading");
  status.textContent = strings.loading;
  let data, timer, requested = false, failed = false;
  function refresh() {
    if (!data || typeof state === "undefined" || !state || !state.gpus || !document.getElementById("compute-gpu").value) return;
    const values = getValues();
    const hardware = state.gpus[values.gpu];
    window.ImpactComparisonRender.render(container, window.ImpactComparisonCalculation.compare({ ...values, watts: hardware && hardware.watt }, data), data);
    // Prepare charts while hidden, then show completed content on Compute.
    // Subsequent edits remain live; asynchronous chart loading causes no shift.
    if (requested) document.getElementById("comparison-area").hidden = false;
  }
  // Read after the original jQuery handlers update provider/region/mode state.
  function schedule() { clearTimeout(timer); timer = setTimeout(refresh, 100); }
  document.getElementById("compute-form").addEventListener("input", schedule);
  document.getElementById("compute-form").addEventListener("change", schedule);
  document.getElementById("compute-form").addEventListener("submit", () => {
    if (!document.getElementById("compute-form").checkValidity()) return;
    requested = true;
    if (failed) document.getElementById("comparison-area").hidden = false;
    schedule();
  });
  document.getElementById("compute-researcher-mode").addEventListener("change", schedule);
  const options = new MutationObserver(schedule);
  options.observe(document.getElementById("compute-gpu"), { childList: true });
  options.observe(document.getElementById("compute-region"), { childList: true });
  window.ImpactComparisonData.load().then((loaded) => {
    data = loaded;
    status.hidden = true;
    refresh();
  }).catch(() => {
    failed = true;
    status.textContent = strings.error;
    if (requested) document.getElementById("comparison-area").hidden = false;
  });
})();
