"""Verify live transformations and independent optimization."""

import math
import unittest

from fastapi.testclient import TestClient

from backend.main import app


class PipelineLabTests(unittest.TestCase):
    """Validate the educational execution interfaces."""

    def test_pipeline(self):
        with TestClient(app) as client:
            for scenario in ("clean", "missing", "extreme"):
                response = client.post(
                    "/api/lab/pipeline",
                    json={"scenario": scenario},
                )

                self.assertEqual(
                    response.status_code, 200, response.text
                )

                data = response.json()

                self.assertTrue(data["verified"])
                self.assertEqual(data["input_count"], 19)
                self.assertEqual(data["output_count"], 32)
                self.assertEqual(len(data["stages"]), 7)

                self.assertIn(
                    "numeric__age",
                    data["transformed_features"],
                )

                self.assertTrue(all(
                    math.isfinite(value)
                    for value in data["transformed_features"].values()
                ))

                print("PIPELINE_TRACE:", scenario, "PASS")

    def test_feature_engineering(self):
        with TestClient(app) as client:
            response = client.post(
                "/api/lab/engineer",
                json={"scenario": "missing"},
            )

            self.assertEqual(response.status_code, 200)
            data = response.json()

            self.assertEqual(data["original_count"], 19)
            self.assertEqual(data["engineered_count"], 21)
            self.assertEqual(
                data["generated"]["protime_missing"], 1
            )
            self.assertAlmostEqual(
                data["generated"]["log_bilirubin"],
                math.log1p(3),
            )
            self.assertFalse(
                data["selected_for_official_model"]
            )

            print("FEATURE_ENGINEERING: PASS")

    def test_verified_score_names(self):
        with TestClient(app) as client:
            response = client.post(
                "/api/studio/explain-score",
                json={"scenario": "A"},
            )

            self.assertEqual(
                response.status_code, 200, response.text
            )

            data = response.json()

            self.assertTrue(data["feature_names_verified"])
            self.assertEqual(len(data["contributions"]), 32)
            self.assertIn(
                "numeric__age",
                [item["name"] for item in data["contributions"]],
            )
            self.assertLessEqual(data["difference"], 1e-10)

            print("NAMED_SCORE_CONTRIBUTIONS: PASS")

    def test_gradient_history(self):
        with TestClient(app) as client:
            for rate in (0.1, 0.3, 0.7):
                response = client.post(
                    "/api/lab/gradient",
                    json={"learning_rate": rate},
                )

                self.assertEqual(response.status_code, 200)
                data = response.json()
                history = data["history"]

                self.assertEqual(len(history), 61)
                self.assertLess(
                    history[-1]["loss"],
                    history[0]["loss"],
                )

                for before, after in zip(history, history[1:]):
                    self.assertAlmostEqual(
                        after["weight"],
                        before["weight"]
                        - rate * before["gradient_weight"],
                    )

                self.assertFalse(
                    data["official_model_modified"]
                )

                print("GRADIENT_HISTORY:", rate, "PASS")


if __name__ == "__main__":
    unittest.main()
