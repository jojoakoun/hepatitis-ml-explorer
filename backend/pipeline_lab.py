"""Inspect fitted transformations and isolated learning experiments."""

from typing import Literal

import numpy as np
import pandas as pd
from fastapi import APIRouter, Request
from pydantic import BaseModel, ConfigDict
from scipy.special import expit

from hepatitis_helpers import HepatitisFeatures
from hepatitis_serving import prepare_rows


router = APIRouter(prefix="/api/lab", tags=["Learning Lab"])


class PipelineRequest(BaseModel):
    """Select a predefined fictional input."""

    model_config = ConfigDict(extra="forbid")
    scenario: Literal["clean", "missing", "extreme"]


class GradientRequest(BaseModel):
    """Select a bounded educational learning rate."""

    model_config = ConfigDict(extra="forbid")
    learning_rate: Literal[0.1, 0.3, 0.7]


def synthetic_input(config, scenario):
    """Return a fictional input matching the verified schema."""
    row = {
        "age": 42,
        "bilirubin": 3.0,
        "alk_phosphate": 110,
        "sgot": 75,
        "albumin": 3.8,
        "protime": 80,
    }

    for index, name in enumerate(config["categorical_features"]):
        row[name] = str(1 + index % 2)

    if scenario == "missing":
        row["protime"] = "?"
        row["fatigue"] = "?"

    if scenario == "extreme":
        row["bilirubin"] = 30.0

    return row


def scalar(value):
    """Convert a scalar to a JSON-compatible value."""
    if pd.isna(value):
        return None

    if isinstance(value, np.generic):
        return value.item()

    return value


def snapshot(names, values):
    """Preserve the ordered names and values of one record."""
    values = np.asarray(values).reshape(-1)

    if len(names) != len(values):
        raise ValueError("Feature dimension mismatch.")

    return {
        str(name): scalar(value)
        for name, value in zip(names, values)
    }


def trace_preprocessing(model, frame, config):
    """Execute and verify the actual fitted preprocessing branches."""
    preprocessing = model.named_steps["preprocess"]
    columns = preprocessing.named_steps["columns"]

    numeric_names = list(config["numeric_features"])
    categorical_names = list(config["categorical_features"])

    selectors = {
        name: list(fields)
        for name, transformer, fields in columns.transformers_
        if name in {"numeric", "categorical"}
    }

    if selectors != {
        "numeric": numeric_names,
        "categorical": categorical_names,
    }:
        raise ValueError("Unexpected fitted feature order.")

    numeric = columns.named_transformers_["numeric"]
    categorical = columns.named_transformers_["categorical"]

    stages = []

    def add_stage(title, branch, explanation, before, after,
                  parameters=None):
        stages.append({
            "title": title,
            "branch": branch,
            "explanation": explanation,
            "before": before,
            "after": after,
            "parameters": parameters or {},
        })

    # Numerical branch: clipping, imputation, scaling.
    original_numeric = frame[numeric_names]
    clipper = numeric.named_steps["clipper"]
    clipped = clipper.transform(original_numeric)

    add_stage(
        "IQR Clipping",
        "Numeric",
        "Limit extreme values using previously fitted IQR bounds.",
        snapshot(numeric_names, original_numeric),
        snapshot(numeric_names, clipped),
        {
            name: [float(lower), float(upper)]
            for name, (lower, upper) in clipper.bounds_.items()
        },
    )

    imputer = numeric.named_steps["imputer"]
    imputed = imputer.transform(clipped)

    imputed_names = list(
        imputer.get_feature_names_out(numeric_names)
    )

    add_stage(
        "Median Imputation",
        "Numeric",
        "Replace missing values with fitted training medians.",
        snapshot(numeric_names, clipped),
        snapshot(imputed_names, imputed),
        {
            name: scalar(value)
            for name, value in zip(
                numeric_names, imputer.statistics_
            )
        },
    )

    scaler = numeric.named_steps["scaler"]
    scaled = scaler.transform(imputed)

    scaled_names = list(
        scaler.get_feature_names_out(imputed_names)
    )

    add_stage(
        "Standard Scaling",
        "Numeric",
        "Compute (value - fitted mean) / fitted scale.",
        snapshot(imputed_names, imputed),
        snapshot(scaled_names, scaled),
        {
            name: {
                "mean": float(mean),
                "scale": float(scale),
            }
            for name, mean, scale in zip(
                scaled_names, scaler.mean_, scaler.scale_
            )
        },
    )

    # Categorical branch: imputation and encoding.
    original_categories = frame[categorical_names]
    cat_imputer = categorical.named_steps["imputer"]

    categories = cat_imputer.transform(original_categories)

    cat_names = list(
        cat_imputer.get_feature_names_out(categorical_names)
    )

    add_stage(
        "Most Frequent Imputation",
        "Categorical",
        "Replace missing categories with fitted modes.",
        snapshot(categorical_names, original_categories),
        snapshot(cat_names, categories),
        {
            name: scalar(value)
            for name, value in zip(
                categorical_names,
                cat_imputer.statistics_,
            )
        },
    )

    encoder = categorical.named_steps["encoder"]
    encoded = encoder.transform(categories)

    encoded_names = list(
        encoder.get_feature_names_out(cat_names)
    )

    add_stage(
        "One-Hot Encoding",
        "Categorical",
        "Convert categories to binary indicator columns.",
        snapshot(cat_names, categories),
        snapshot(encoded_names, encoded),
        {
            name: [scalar(value) for value in values]
            for name, values in zip(
                cat_names, encoder.categories_
            )
        },
    )

    # Reconstruct the exact final column order.
    actual = np.asarray(
        preprocessing.transform(frame), dtype=float
    )

    names = [None] * actual.shape[1]
    reconstructed = np.empty_like(actual)

    for branch, output, branch_names in [
        ("numeric", scaled, scaled_names),
        ("categorical", encoded, encoded_names),
    ]:
        target = columns.output_indices_[branch]
        indices = list(range(actual.shape[1]))[target]

        if len(indices) != len(branch_names):
            raise ValueError("Transformed column order mismatch.")

        reconstructed[:, target] = output

        for index, name in zip(indices, branch_names):
            names[index] = f"{branch}__{name}"

    if any(name is None for name in names):
        raise ValueError("Incomplete transformed feature mapping.")

    if not np.allclose(
        reconstructed, actual, atol=1e-12, rtol=0
    ):
        raise ValueError("Preprocessing reconstruction failed.")

    add_stage(
        "Merge Transformed Features",
        "Combined",
        "Combine numerical and encoded categorical outputs "
        "in the exact order expected by the classifier.",
        {},
        snapshot(names, actual),
    )

    return names, stages, actual


@router.post("/pipeline")
def execute_pipeline(payload: PipelineRequest, request: Request):
    """Run the fitted pipeline without changing learned parameters."""
    model = request.app.state.model
    config = request.app.state.config

    raw = synthetic_input(config, payload.scenario)
    frame = prepare_rows([raw], config)

    names, stages, transformed = trace_preprocessing(
        model, frame, config
    )

    stages.insert(0, {
        "title": "Normalize Raw Input",
        "branch": "Input",
        "explanation": (
            "Convert incoming values to the expected DataFrame "
            "types and represent missing values consistently."
        ),
        "before": raw,
        "after": snapshot(config["features"], frame),
        "parameters": {},
    })

    return {
        "scenario": payload.scenario,
        "input_count": len(config["features"]),
        "output_count": len(names),
        "stages": stages,
        "transformed_features": snapshot(names, transformed),
        "verified": True,
        "clinical_use_allowed": False,
    }


@router.post("/engineer")
def engineer_features(payload: PipelineRequest, request: Request):
    """Execute the rejected feature-engineering experiment."""
    config = request.app.state.config
    raw = synthetic_input(config, payload.scenario)
    frame = prepare_rows([raw], config)

    # This transformer learns the schema, not statistics.
    transformer = HepatitisFeatures()
    engineered = transformer.fit_transform(frame)

    generated = ["protime_missing", "log_bilirubin"]

    return {
        "before": snapshot(config["features"], frame),
        "after": snapshot(list(engineered.columns), engineered),
        "generated": snapshot(generated, engineered[generated]),
        "original_count": frame.shape[1],
        "engineered_count": engineered.shape[1],
        "selected_for_official_model": False,
        "decision": "No measurable CV F1 improvement",
        "source": "Notebook Steps 31-32",
        "clinical_use_allowed": False,
    }


@router.post("/gradient")
def train_gradient(payload: GradientRequest):
    """Calculate real gradient-descent iterations on fictional data."""
    x = np.array([-2, -1.5, -0.8, -0.3, 0.4, 0.8, 1.5, 2])
    y = np.array([0, 0, 0, 1, 0, 1, 1, 1])

    w, b = 0.0, 0.0
    history = []

    for iteration in range(61):
        logits = w * x + b
        scores = expit(logits)

        # Numerically stable binary cross-entropy.
        loss = np.mean(
            np.logaddexp(0, logits) - y * logits
        )

        dw = float(np.mean((scores - y) * x))
        db = float(np.mean(scores - y))

        history.append({
            "iteration": iteration,
            "weight": float(w),
            "intercept": float(b),
            "loss": float(loss),
            "gradient_weight": dw,
            "gradient_intercept": db,
        })

        w -= payload.learning_rate * dw
        b -= payload.learning_rate * db

    return {
        "learning_rate": payload.learning_rate,
        "history": history,
        "observations": [
            {"x": float(value), "y": int(target)}
            for value, target in zip(x, y)
        ],
        "official_model_modified": False,
        "clinical_use_allowed": False,
    }
