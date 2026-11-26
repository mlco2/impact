*This repository is passively maintained: issues will be addressed -- especially if they come with a suggested solution -- but there is no active updates to the data or code. Contributions are welcome.*

# Machine Learning's CO2 Impact

Checkout the [**online GPU emissions calculator**](https://mlco2.github.io/impact)!

[![](https://i.postimg.cc/pTqVSx7N/Capture-d-e-cran-2019-11-07-a-12-41-58.png)](https://mlco2.github.io/impact)

By A. Lacoste, A. Luccioni, V. Schmidt

Read our paper on [**Quantifying Carbon Emissions of Machine Learning**](https://arxiv.org/pdf/1910.09700) (NeurIPS 2019, Climate Change AI Workshop)

Use our **generated latex template** which automatically includes the Calculator's output for you to easily report your procedure's CO2 eq. emissions

[![](https://raw.githubusercontent.com/mlco2/impact/master/img/template.png)](https://mlco2.github.io/impact#publish)

## Contributing

### Setup

1. [Install `yarn`](https://classic.yarnpkg.com/lang/en/docs/install/#mac-stable): Node's package manager
2. [Install `gulp`](https://gulpjs.com/): a build tool
3. Install dependencies: from the root of this repo `$ yarn install`
4. Run the local server: `$ gulp watch`
5. Edit files! Gulp will watch for changes, build the differences and reload the browser

### Content

`html` files are split by section in the `html/` folder, and then built into the `index.html` file.

After editing content, if `gulp watch` was running, you're good ; otherwise, run `gulp build` to apply your changes.
### Data

Anything to say or add? See [`data/`](https://github.com/mlco2/impact/tree/master/data)

### Compare alternatives

The four comparison blocks run entirely in the browser, using local JSON and CSS
bars (no chart dependency). Charts are prepared while hidden and shown on Compute;
afterward they update on every input change. Regenerate the committed data with Python 3, without
additional packages:

```sh
python scripts/build_comparison_data.py
python scripts/build_comparison_data.py --check
npm test
python -m unittest discover -s tests -p '*_test.py'
```

`--check` validates source schemas and fails if generated JSON is missing or stale.
After changing HTML partials, run `gulp html`. Gulp's normal build also includes
the new JavaScript; `css/comparison.css` is a standalone stylesheet.

Generated files in `data/generated/` include schema version 1. They preserve full
CSV carbon intensities and recompute efficiency from performance/TDP. Every GPU
excluded for missing data, unsuitable type or FP32 performance above 200 TFLOPS is
listed with its original row and reasons in `excluded_gpus.json`. Source CSVs are
never changed. Set `PRECISION` in `scripts/build_comparison_data.py` to deliberately
change the comparison basis; also update the FP32 copy and regression tests.

`data/gpu_aliases.json` explicitly maps instance names. The ambiguous Tesla V100
offering uses median TDP among its three variants, then alphabetical tie-break
(Tesla V100-PCIE-16GB). This proxy is flagged in generated data and on screen.
Only alternatives offered by providers present in `instances.csv` are compared;
the chosen GPU remains the reference. Other providers show “availability not
checked”. Comparisons are per GPU; instance counts are unknown.

Equal work assumes runtime inversely proportional to peak FP32 performance and
requires at least the selected GPU's memory. Memory does not guarantee that a
workload fits or achieves peak throughput. TDP is an upper bound, not measured
power; PUE, other system components, manufacturing and cost are excluded. TPUs
and the optional Electricity Maps yearly data are not used in v1. Recommendations
include the current GPU, so an already efficient choice can remain recommended.
All rankings use gross emissions, even for providers with 100% offsets. A custom
grid intensity hides the region block. The original calculator's intermediate
rounding and intensity truncation remain unchanged; comparison values use the
same shared arithmetic with full CSV precision and no intermediate rounding.

The T4/32 GB V100 regression verifies equal-work arithmetic; the UI deliberately
excludes T4 for that selection because it has only 16 GB memory. The A10G source
row has a missing delimiter: its memory/source cannot be reliably recovered, so
it is reported as excluded rather than repaired speculatively.

The single editable equivalence config is `data/equivalences.json`; the builder
copies it to `data/generated/equivalences.json` for the browser. It contains two
verified EPA factors: car distance and smartphone charges.
Factors were checked against the official EPA reference on 26 November 2026
(2024 sources, mostly 2022 reference data). They are illustrative US averages,
with different system boundaries, rather than lifecycle comparisons. All new UI
copy lives in `js/comparison-strings.js`; styles, labels, patterned best-option
bars and focusable tooltips provide responsive and accessible text alternatives.

Browser verification instructions and the implementation's assumptions/exclusions
are recorded in `COMPARISON_REPORT.md`.

## Acknowledgements

Special thanks to

* https://sharingbuttons.io/
* [prism.js](https://prismjs.com/)
* https://unsplash.com/
