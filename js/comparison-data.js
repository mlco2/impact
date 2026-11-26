(function (root) {
  let pending;
  root.ImpactComparisonData = {
    load() {
      if (!pending) {
        pending = Promise.all(["gpus_clean", "regions", "instance_gpu_map", "equivalences"].map(async (name) => {
          const response = await fetch("data/generated/" + name + ".json");
          if (!response.ok) throw new Error("Comparison data unavailable");
          const data = await response.json();
          if (data.schema_version !== 1 || !Array.isArray(data.records)) throw new Error("Unsupported comparison schema");
          return data;
        })).then(([gpus, regions, instances, equivalences]) => ({ gpus, regions, instances, equivalences }));
      }
      return pending;
    }
  };
})(window);
