import importlib.util
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location("builder", Path(__file__).resolve().parents[1] / "scripts/build_comparison_data.py")
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)


class ComparisonDataTests(unittest.TestCase):
    def test_missing_values(self):
        for value in ["", "NaN", "Nan", "unk"]:
            self.assertIsNone(builder.number(value))

    def test_every_row_is_preserved_or_reported(self):
        output = builder.build()
        rows = builder.read_csv(builder.DATA / "gpus.csv", ["name"])
        self.assertEqual(len(rows), len(output["gpus_clean.json"]["records"]) + len(output["excluded_gpus.json"]["records"]))
        self.assertEqual(len(builder.read_csv(builder.DATA / "instances.csv", ["id"])), len(output["instance_gpu_map.json"]["records"]))

    def test_build_is_deterministic(self):
        self.assertEqual(builder.build(), builder.build())

    def test_v100_median_mapping(self):
        mapping = builder.build()["instance_gpu_map.json"]["records"][0]
        self.assertEqual(mapping["gpu"], "Tesla V100-PCIE-16GB")
        self.assertTrue(mapping["ambiguous"])


if __name__ == "__main__":
    unittest.main()
