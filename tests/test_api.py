"""Verify API behavior and reference prediction parity."""

import json
import unittest
from pathlib import Path

import numpy as np
from fastapi.testclient import TestClient

from backend.main import app


ROOT = Path(__file__).resolve().parents[1]


class APITests(unittest.TestCase):
    """Validate the API against the existing model contract."""

    @classmethod
    def setUpClass(cls):
        """Load local reference records and start the API."""
        source = ROOT.parent / "deployment" / "golden_set.json"

        cls.golden = json.loads(source.read_text())
        cls.client = TestClient(app)
        cls.client.__enter__()

    @classmethod
    def tearDownClass(cls):
        """Release API resources."""
        cls.client.__exit__(None, None, None)

    def test_health(self):
        response = self.client.get("/api/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "healthy")
        self.assertFalse(response.json()["clinical_use_allowed"])

    def test_model(self):
        response = self.client.get("/api/model")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json()["model_name"],
            "Logistic Regression",
        )

    def test_schema(self):
        response = self.client.get("/api/schema")
        self.assertEqual(response.status_code, 200)

        schema = response.json()

        self.assertEqual(len(schema["features"]), 19)
        self.assertEqual(len(schema["numeric_features"]), 6)
        self.assertEqual(len(schema["categorical_features"]), 13)

    def test_evidence(self):
        response = self.client.get("/api/evidence")
        self.assertEqual(response.status_code, 200)

        evidence = response.json()

        self.assertIn("cv_comparison", evidence)
        self.assertIn("validation_brier", evidence)
        self.assertIn("test_scorecard", evidence)
        self.assertFalse(evidence["clinical_use_allowed"])

    def test_prediction_parity(self):
        rows = [record["input"] for record in self.golden]

        response = self.client.post(
            "/api/predict",
            json={"rows": rows},
        )

        self.assertEqual(response.status_code, 200)

        predictions = response.json()["predictions"]

        np.testing.assert_allclose(
            [item["score"] for item in predictions],
            [
                item["expected_score"]
                for item in self.golden
            ],
            atol=1e-12,
            rtol=0,
        )

        np.testing.assert_array_equal(
            [item["flag_for_review"] for item in predictions],
            [
                item["expected_decision"]
                for item in self.golden
            ],
        )

        print("API_REFERENCE_RECORDS:", len(rows))
        print("API_PREDICTION_PARITY: PASS")

    def test_invalid_schema(self):
        row = dict(self.golden[0]["input"])
        row.pop("age")

        response = self.client.post(
            "/api/predict",
            json={"rows": [row]},
        )

        self.assertEqual(response.status_code, 400)

    def test_invalid_payloads(self):
        for payload in [
            {},
            {"rows": []},
            {"rows": "invalid"},
        ]:
            with self.subTest(payload=payload):
                response = self.client.post(
                    "/api/predict",
                    json=payload,
                )

                self.assertEqual(response.status_code, 422)


if __name__ == "__main__":
    unittest.main()
