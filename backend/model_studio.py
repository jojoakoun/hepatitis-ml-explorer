"""Provide isolated educational model experiments."""

from typing import Literal

import numpy as np
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from scipy.special import expit
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import log_loss

from hepatitis_serving import prepare_rows, predict_rows


router = APIRouter(prefix="/api/studio", tags=["Model Studio"])


class ScoreRequest(BaseModel):
    """Select a predefined synthetic input."""

    scenario: Literal["A", "B", "C"]


class TrainingRequest(BaseModel):
    """Select a bounded regularization experiment."""

    strength: Literal["strong", "standard", "weak"]


def synthetic_record(config, scenario):
    """Build a fictional record matching the model schema."""
    profiles = {
        "A": [35, 0.9, 85, 42, 4.1, 85],
        "B": [52, 1.8, 140, 95, 3.4, 62],
        "C": [63, 3.1, 180, 160, 2.7, 42],
    }

    numeric = [
        "age", "bilirubin", "alk_phosphate",
        "sgot", "albumin", "protime",
    ]

    row = dict(zip(numeric, profiles[scenario]))

    for index, name in enumerate(config["categorical_features"]):
        row[name] = "1" if index % 3 == 0 else "2"

    if set(row) != set(config["features"]):
        raise RuntimeError("Unexpected model feature schema.")

    return row


@router.post("/explain-score")
def explain_score(payload: ScoreRequest, request: Request):
    """Reconstruct a verified score from the fitted pipeline."""
    model = request.app.state.model
    config = request.app.state.config

    row = synthetic_record(config, payload.scenario)
    frame = prepare_rows([row], config)

    try:
        preprocessing = model[:-1]
        estimator = model.steps[-1][1]

        transformed = preprocessing.transform(frame)

        if hasattr(transformed, "toarray"):
            transformed = transformed.toarray()

        values = np.asarray(transformed, dtype=float).reshape(-1)
        coefficients = np.asarray(
            estimator.coef_, dtype=float
        ).reshape(-1)

        intercept = float(estimator.intercept_[0])

        if len(values) != len(coefficients):
            raise ValueError("Coefficient dimension mismatch.")

        from backend.pipeline_lab import trace_preprocessing

        names, _, verified_values = trace_preprocessing(
            model, frame, config
        )

        if not np.allclose(
            values,
            verified_values.reshape(-1),
            atol=1e-12,
            rtol=0,
        ):
            raise ValueError("Feature order verification failed.")

        names_verified = True

        terms = values * coefficients
        logit = intercept + float(terms.sum())
        reconstructed = float(expit(logit))

        actual = predict_rows([row], model, config)[0]

        difference = abs(reconstructed - actual["score"])

        if difference > 1e-10:
            raise ValueError("Score reconstruction mismatch.")

        contributions = [
            {
                "name": str(name),
                "value": float(value),
                "coefficient": float(weight),
                "contribution": float(term),
            }
            for name, value, weight, term in zip(
                names, values, coefficients, terms
            )
        ]

    except (AttributeError, ValueError, TypeError) as exc:
        raise HTTPException(
            status_code=409,
            detail="Model decomposition could not be verified.",
        ) from exc

    return {
        "scenario": payload.scenario,
        "synthetic_input": row,
        "contributions": contributions,
        "feature_names_verified": names_verified,
        "intercept": intercept,
        "logit": logit,
        "score": actual["score"],
        "reconstructed_score": reconstructed,
        "difference": difference,
        "threshold": config["operating_threshold"],
        "flag_for_review": actual["flag_for_review"],
        "clinical_use_allowed": False,
    }


@router.post("/train")
def train_sandbox(payload: TrainingRequest):
    """Fit a new classifier using only synthetic teaching data."""
    settings = {
        "strong": 0.1,
        "standard": 1.0,
        "weak": 10.0,
    }

    X = np.array([
        [-2.0, -1.2], [-1.8, 0.1],
        [-1.3, 0.8], [-0.8, -0.5],
        [-0.5, 1.1], [0.1, -0.9],
        [0.3, 0.2], [0.7, -0.1],
        [1.0, 1.2], [1.4, 0.4],
        [1.7, -0.4], [2.0, 1.3],
    ])

    y = np.array([0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1])

    before = log_loss(
        y, np.full(len(y), 0.5), labels=[0, 1]
    )

    estimator = LogisticRegression(
        C=settings[payload.strength],
        solver="lbfgs",
        max_iter=1000,
        random_state=42,
    )

    estimator.fit(X, y)

    probabilities = estimator.predict_proba(X)[:, 1]

    after = log_loss(y, probabilities, labels=[0, 1])

    return {
        "dataset": "Synthetic educational training data",
        "records": len(y),
        "features": X.shape[1],
        "C": settings[payload.strength],
        "coefficients": estimator.coef_[0].tolist(),
        "intercept": float(estimator.intercept_[0]),
        "iterations": int(estimator.n_iter_[0]),
        "initial_loss": float(before),
        "training_loss": float(after),
        "training_accuracy": float(estimator.score(X, y)),
        "observations": [
            {
                "x1": float(record[0]),
                "x2": float(record[1]),
                "actual": int(target),
                "score": float(probability),
            }
            for record, target, probability in zip(
                X, y, probabilities
            )
        ],
        "official_model_modified": False,
        "clinical_use_allowed": False,
    }
