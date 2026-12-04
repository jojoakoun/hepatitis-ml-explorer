"""Verify model integrity and reference prediction parity."""

import hashlib
import json
import sys
from pathlib import Path

import numpy as np


APP_ROOT = Path(__file__).resolve().parents[1]
ARTIFACTS = APP_ROOT / "artifacts"
SOURCE = APP_ROOT.parent / "deployment"

sys.path.insert(0, str(ARTIFACTS))

from hepatitis_serving import load_bundle, predict_rows


def main():
    """Validate the transferred educational model."""
    evidence = json.loads(
        (ARTIFACTS / "dashboard_evidence.json").read_text()
    )

    model_path = ARTIFACTS / "model.joblib"
    checksum = hashlib.sha256(
        model_path.read_bytes()
    ).hexdigest()

    if checksum != evidence["model_sha256"]:
        raise ValueError("Model checksum mismatch.")

    print("MODEL_INTEGRITY: PASS")
    print("MODEL_SHA256:", checksum)

    model, config = load_bundle(ARTIFACTS)

    if config["clinical_use_allowed"] is not False:
        raise ValueError("Unexpected clinical authorization.")

    print("MODEL_LOADING: PASS")
    print("MODEL_NAME:", config["model_name"])
    print("FEATURE_COUNT:", len(config["features"]))
    print("FEATURES:", config["features"])
    print("NUMERIC_FEATURES:", config["numeric_features"])
    print("CATEGORICAL_FEATURES:", config["categorical_features"])
    print("THRESHOLD:", config["operating_threshold"])
    print("MODEL_CLASSES:", model.classes_.tolist())

    golden = json.loads(
        (SOURCE / "golden_set.json").read_text()
    )

    if not golden:
        raise ValueError("Empty golden set.")

    rows = [item["input"] for item in golden]
    results = predict_rows(rows, model, config)

    actual_scores = np.array(
        [item["score"] for item in results]
    )
    expected_scores = np.array(
        [item["expected_score"] for item in golden]
    )

    np.testing.assert_allclose(
        actual_scores,
        expected_scores,
        atol=1e-12,
        rtol=0,
    )

    np.testing.assert_array_equal(
        [item["flag_for_review"] for item in results],
        [item["expected_decision"] for item in golden],
    )

    print("REFERENCE_RECORDS:", len(golden))
    print(
        "MAX_SCORE_DIFFERENCE:",
        float(np.max(np.abs(actual_scores - expected_scores))),
    )
    print("PREDICTION_PARITY: PASS")

    invalid_row = dict(rows[0])
    invalid_row.pop(config["features"][0])

    try:
        predict_rows([invalid_row], model, config)
    except ValueError:
        print("INPUT_VALIDATION: PASS")
    else:
        raise AssertionError("Invalid input was accepted.")

    print("DEPLOYMENT_DECISION:", config["deployment_decision"])
    print("CLINICAL_USE_ALLOWED:", config["clinical_use_allowed"])
    print("BLOCK_A: PASS")


if __name__ == "__main__":
    main()
