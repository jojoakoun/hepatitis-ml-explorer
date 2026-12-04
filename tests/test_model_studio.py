"""Verify score reconstruction and isolated training."""

import hashlib
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from backend.main import app


ROOT = Path(__file__).resolve().parents[1]
MODEL = ROOT / "artifacts/model.joblib"


class ModelStudioTests(unittest.TestCase):
    """Check the interactive model studio."""

    def test_score_reconstruction(self):
        with TestClient(app) as client:
            for scenario in ("A", "B", "C"):
                with self.subTest(scenario=scenario):
                    response = client.post(
                        "/api/studio/explain-score",
                        json={"scenario": scenario},
                    )

                    self.assertEqual(
                        response.status_code, 200, response.text
                    )

                    data = response.json()

                    self.assertLessEqual(
                        data["difference"], 1e-10
                    )

                    self.assertAlmostEqual(
                        data["logit"],
                        data["intercept"] + sum(
                            item["contribution"]
                            for item in data["contributions"]
                        ),
                        places=10,
                    )

                    self.assertEqual(
                        data["flag_for_review"],
                        int(data["score"] >= data["threshold"]),
                    )

                    print(
                        "SCORE_RECONSTRUCTION:",
                        scenario,
                        data["difference"],
                        "PASS",
                    )

    def test_training_isolation(self):
        before = hashlib.sha256(MODEL.read_bytes()).hexdigest()

        with TestClient(app) as client:
            model_before = client.post(
                "/api/studio/explain-score",
                json={"scenario": "A"},
            ).json()

            for strength in ("strong", "standard", "weak"):
                response = client.post(
                    "/api/studio/train",
                    json={"strength": strength},
                )

                self.assertEqual(response.status_code, 200)

                data = response.json()

                self.assertLessEqual(
                    data["training_loss"],
                    data["initial_loss"],
                )

                self.assertFalse(
                    data["official_model_modified"]
                )

                print("SANDBOX_TRAINING:", strength, "PASS")

            model_after = client.post(
                "/api/studio/explain-score",
                json={"scenario": "A"},
            ).json()

        after = hashlib.sha256(MODEL.read_bytes()).hexdigest()

        self.assertEqual(before, after)
        self.assertEqual(
            model_before["score"], model_after["score"]
        )

        print("OFFICIAL_MODEL_ISOLATION: PASS")

    def test_invalid_scenario(self):
        with TestClient(app) as client:
            response = client.post(
                "/api/studio/explain-score",
                json={"scenario": "unknown"},
            )
            self.assertEqual(response.status_code, 422)


if __name__ == "__main__":
    unittest.main()
