# Comparison visualisations

Implemented four blocks below the original result: gross impact with two EPA
equivalences, up to ten equal-work GPU bars, three recommendations, and a
same-provider region comparison. They are prepared before display, shown on
Compute, and then updated on every input change. No front-end framework,
charting dependency, tracking or external fonts were added.

## Files added or changed

| Files | Purpose |
| --- | --- |
| `scripts/build_comparison_data.py` | Standard-library CSV cleaning, validation, deterministic generation and `--check` |
| `data/gpu_aliases.json` | Explicit instance-to-GPU aliases |
| `data/equivalences.json` | Single editable equivalence configuration, source URLs, years and verification |
| `data/generated/gpus_clean.json`, `regions.json`, `instance_gpu_map.json`, `excluded_gpus.json`, `equivalences.json` | Versioned browser data; 31 comparable GPUs, 82 regions, 14 instance records, 18 exclusions, 2 equivalences |
| `js/emissions.js` | Shared arithmetic extracted from the calculator, preserving legacy rounding |
| `js/comparison-data.js`, `comparison-calculation.js`, `comparison-render.js`, `comparison-strings.js`, `comparison.js` | Cached loading, pure calculation, accessible rendering, English copy, input integration |
| Corresponding `js/*.min.js`, including `grayscale.min.js` | Gulp-generated JavaScript assets |
| `css/comparison.css` | Responsive bars, three highlight colours, patterns, focus styling and tooltips |
| `html/_compute.html`, `html/_foot.html`, `index.html` | Comparison container, local stylesheet/scripts, generated page |
| `js/grayscale.js` | Calls the extracted arithmetic without changing original outputs |
| `tests/comparison.test.js`, `tests/fixtures/calculator-results.json` | Regressions, filters, caching, recommendations and original output snapshots |
| `tests/build_comparison_data_test.py` | Normalisation, complete row accounting, determinism, median alias |
| `tests/browser-comparison.cjs` | Optional local Chrome/Playwright/Lighthouse verification |
| `README.md`, `package.json`, `gulpfile.babel.js`, `.gitignore` | Regeneration/testing instructions, test commands, HTML task export, Python cache ignore |

The three supplied CSV files and Electricity Maps files were not edited.

## Assumptions and choices

- Equal work is estimated from peak FP32 performance: candidate hours = original
  hours × original TFLOPS / candidate TFLOPS. This is a throughput proxy, not a
  prediction validated for a specific training workload.
- TDP is used as the upper-bound power estimate. It is not a measurement. PUE,
  other system components, embodied emissions, networking, cost and capacity
  constraints are excluded, consistent with the original calculator.
- Only GPUs are compared in v1. Missing/invalid performance or memory prevents
  comparison; every such row is preserved in the exclusion report. GPU memory
  must be at least the user's memory, but this does not guarantee task fit.
- Efficiencies are recalculated from TFLOPS and TDP; supplied GFLOPS/W columns
  are ignored. FP32 values above 200 are excluded, including the supplied H100
  values, without attempting to replace them from external specifications.
- Hardware comparisons hold grid intensity fixed; region comparisons hold
  hardware and hours fixed. All rankings and savings use gross emissions;
  provider offsets affect only the secondary net line.
- The original calculator truncates CSV intensity and rounds energy/intensity/
  emissions. That behaviour remains unchanged. Comparisons use the same shared
  arithmetic with full source precision and no intermediate rounding. For the
  250 W V100/Iowa regression, the original result is **14.25 kg**, while the
  full-precision comparison is **14.16 kg**. The UI explains the difference.
- AWS alternatives use the explicit mapped offerings. The selected GPU always
  remains the reference, even when another variant represents a provider alias.
  No instance selector or GPU count exists in this calculator, so comparisons
  are per GPU. Other providers have no instance entries and display
  “availability not checked”.
- Median TDP ties use alphabetical GPU name order. Ambiguous mappings are
  flagged in both generated data and the UI; they are proxies, not verified
  specifications of each instance.
- Recommendations consider the full eligible candidate list plus the current
  GPU. Lowest emissions minimises gross emissions, fastest minimises hours,
  and compromise minimises emissions × hours. Ties favour shorter duration or
  lower emissions as appropriate. Recommendations can repeat the same GPU.
- A selected GPU without valid comparison data still gets impact and region
  estimates from its original calculator power input; hardware blocks explain
  why alternatives cannot be estimated. Zero-intensity grids produce zero
  operational emissions and no percentage division by zero.
- Region IDs fall back to region names, while `calculator_region` preserves
  the original empty selector value for Scaleway. The lowest-intensity region
  is chosen within the same provider. Custom intensity hides the region block.
- Two equivalences were chosen; a flight equivalence was not needed. They use
  official EPA factors (2024 references, mostly 2022 reference data), verified
  on 26 November 2026: **0.24419887854927225 kg CO₂eq/km** for average gasoline
  car travel, and **0.0124 kg CO₂/charge** for a smartphone. The latter uses US
  electricity and excludes manufacturing. Both are illustrative, with different
  system boundaries. Their source URLs and derivations are in the config.
- The T4 regression from the 32 GB V100 tests arithmetic only: the 16 GB T4 is
  correctly excluded by the UI's memory rule for that selection.
- Charts are built while hidden, then exposed by Compute; this avoids a
  first-render shift caused by asynchronous comparison loading, without leaving
  a large blank chart reservation. Subsequent changes update live.

## All excluded rows

Original rows and complete reasons are in `data/generated/excluded_gpus.json`.

| Row | Reason |
| --- | --- |
| H100 SXM | FP32 above 200 TFLOPS |
| H100 NVL | FP32 above 200 TFLOPS |
| A100 PCIe 40/80GB | Missing FP32 |
| A100 SXM4 80 GB | Missing FP32 |
| A10G | Malformed row with a missing delimiter; invalid memory and missing source. No speculative repair |
| AGX Xavier | Missing memory |
| GTX 750 | FP32 above 200 TFLOPS |
| Tesla P40 | Missing FP32 |
| TPUv2 Chip | TPU excluded in v1 |
| TPUv3 Chip | TPU excluded in v1 |
| Intel Xeon E5-2699 | CPU; missing memory |
| Intel Xeon E5-2630v4 | CPU; missing FP32 and memory |
| Intel Xeon E5-2650 | CPU; missing FP32 and memory |
| Intel Xeon Gold 5220 | CPU; missing FP32 and memory |
| Intel Xeon Gold 6148 | CPU; missing FP32 and memory |
| AMD EPYC 7763 | CPU; missing FP32 and memory |
| AMD EPYC 7282 | CPU; missing FP32 and memory |
| AMD EPYC 7702 | CPU; missing FP32 and memory |

## Ambiguous mappings

`Tesla V100` → `Tesla V100-PCIE-16GB` (300 W), selected from PCIE-16GB (300 W),
SXM2-16GB (250 W), and SXM2-32GB (300 W). This applies to `p3.2xlarge`,
`p3.8xlarge`, `p3.16xlarge`, and `p3dn.24xlarge`. K80 and T4 map exactly after
trimming whitespace. All 14 instance rows are retained.

## Validation and limits

- `python scripts/build_comparison_data.py --check`: passed.
- JavaScript tests: passed, including both numeric regressions and snapshots
  captured from the original `setDetails()` at HEAD before modification.
- Four Python unit tests: passed.
- Chrome browser checks: no console errors; AWS offerings restricted correctly;
  GCP uses gross emissions; custom intensity leaves three blocks; original
  result preserved; focusable tooltips; no horizontal overflow at 360 px.
- First comparison data render: no comparison layout shift. The existing page
  still shifts during its footer-loaded CSS, calculator loader/fade animations
  and original result reveal. Whole-page zero CLS is not achieved; fixing those
  behaviours would extend beyond the new comparison blocks.
- Lighthouse accessibility: at least **91/100** with all four comparison blocks
  visible. Existing page contrast, heading, landmark and original result-link
  issues remain. Audit JSON and a mobile screenshot are saved to system temp
  (`impact-lighthouse.json`, `impact-comparison-mobile.png`).
- Browser checks serve the unmodified source CSVs locally in place of the
  calculator's existing GitHub requests and stub existing external services.
  The new comparison code requests only local JSON. Live third-party service
  availability and their console messages were not audited.
- Electricity Maps yearly averages and TPUs were intentionally skipped in v1.
  **No equivalence constants remain unverified.** No deployment was performed.

To repeat the optional browser audit with installed Chrome:

```sh
npm install --no-save --package-lock=false playwright lighthouse
node tests/browser-comparison.cjs
```

These are temporary testing tools, not production or declared site dependencies.
Set `CHROME_PATH` if Chrome is installed elsewhere. The browser test uses local
port 9222 for Lighthouse's debugging connection.
