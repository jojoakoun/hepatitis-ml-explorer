"""Expose the verified educational model through FastAPI."""

import json
import sys
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field


ROOT = Path(__file__).resolve().parents[1]
ARTIFACTS = ROOT / "artifacts"

sys.path.insert(0, str(ARTIFACTS))

from hepatitis_serving import load_bundle, predict_rows


class PredictionRequest(BaseModel):
    """Accept a bounded batch of educational records."""

    rows: list[dict[str, Any]] = Field(
        min_length=1,
        max_length=32,
    )


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load and validate trusted artifacts at startup."""
    model, config = load_bundle(ARTIFACTS)

    evidence = json.loads(
        (ARTIFACTS / "dashboard_evidence.json").read_text()
    )

    if config["model_sha256"] != evidence["model_sha256"]:
        raise RuntimeError("Evidence and model mismatch.")

    if config["clinical_use_allowed"] is not False:
        raise RuntimeError("Invalid deployment authorization.")

    if evidence["clinical_use_allowed"] is not False:
        raise RuntimeError("Invalid evidence authorization.")

    if config["operating_threshold"] != evidence["operating_threshold"]:
        raise RuntimeError("Threshold mismatch.")

    json.dumps(evidence, allow_nan=False)

    app.state.model = model
    app.state.config = config
    app.state.evidence = evidence

    yield


app = FastAPI(
    title="Hepatitis ML Explorer",
    description="Educational machine learning demonstration only.",
    version="0.1.0",
    lifespan=lifespan,
)


@app.exception_handler(RequestValidationError)
async def validation_error(
    request: Request,
    exc: RequestValidationError,
):
    """Reject invalid payloads without returning raw inputs."""
    return JSONResponse(
        status_code=422,
        content={"detail": "Invalid request payload."},
    )


@app.get("/api/health")
def health():
    """Return the model readiness status."""
    return {
        "status": "healthy",
        "model_loaded": True,
        "clinical_use_allowed": False,
    }


@app.get("/api/model")
def model_information():
    """Return deployment model metadata."""
    config = app.state.config

    return {
        "model_name": config["model_name"],
        "model_source": config["model_source"],
        "model_sha256": config["model_sha256"],
        "operating_threshold": config["operating_threshold"],
        "deployment_decision": config["deployment_decision"],
        "clinical_use_allowed": False,
    }


@app.get("/api/schema")
def feature_schema():
    """Describe the input features expected by the model."""
    config = app.state.config

    return {
        "features": config["features"],
        "numeric_features": config["numeric_features"],
        "categorical_features": config["categorical_features"],
        "categorical_values": ["1", "2"],
        "missing_values_allowed": True,
    }


@app.get("/api/evidence")
def scientific_evidence():
    """Return recorded scientific evaluation evidence."""
    return app.state.evidence


@app.post("/api/predict")
def predict(payload: PredictionRequest):
    """Generate educational model scores."""
    try:
        predictions = predict_rows(
            payload.rows,
            app.state.model,
            app.state.config,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail="Invalid feature schema or value.",
        ) from exc

    return {
        "predictions": predictions,
        "operating_threshold": (
            app.state.config["operating_threshold"]
        ),
        "clinical_use_allowed": False,
        "purpose": "Educational demonstration only",
    }


# Isolated educational experiments.
from backend.model_studio import router as studio_router

app.include_router(studio_router)


from backend.pipeline_lab import router as lab_router

app.include_router(lab_router)


@app.post("/api/lab/what-if")
def what_if_prediction(payload: PredictionRequest):
    """Score bounded fictional records in the local sandbox."""
    import json
    import math
    from pathlib import Path

    root = Path(__file__).resolve().parents[1]

    ranges = json.loads(
        (
            root
            / "frontend/src/evidence/what-if-ranges.json"
        ).read_text()
    )["ranges"]

    if len(payload.rows) != 1:
        raise HTTPException(
            status_code=400,
            detail="Expected one fictional record.",
        )

    row = payload.rows[0]

    for name, bounds in ranges.items():
        value = row.get(name)

        if isinstance(value, bool):
            raise HTTPException(
                status_code=400,
                detail=f"Invalid value: {name}",
            )

        try:
            number = float(value)
        except (TypeError, ValueError, OverflowError):
            raise HTTPException(
                status_code=400,
                detail=f"Invalid value: {name}",
            ) from None

        if (
            not math.isfinite(number)
            or not bounds["min"] <= number <= bounds["max"]
        ):
            raise HTTPException(
                status_code=400,
                detail=f"Outside observed dataset range: {name}",
            )

    return predict(payload)
