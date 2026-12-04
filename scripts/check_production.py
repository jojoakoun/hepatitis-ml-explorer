"""Verify the public application without private reference records."""

from fastapi.testclient import TestClient

from backend.production import app


def require(condition, label):
    """Stop immediately if an acceptance criterion fails."""
    if not condition:
        raise RuntimeError(f"{label}: FAIL")

    print(f"{label}: PASS")


def main():
    """Check frontend delivery, scientific APIs and isolation."""
    with TestClient(app) as client:
        home = client.get("/")
        require(home.status_code == 200, "FRONTEND")
        require("text/html" in home.headers["content-type"], "HTML")

        health = client.get("/api/health")
        require(health.status_code == 200, "API_HEALTH")
        require(health.json()["model_loaded"] is True, "MODEL_READY")
        require(
            health.json()["clinical_use_allowed"] is False,
            "DEPLOYMENT_SCOPE",
        )

        require(client.get("/api/evidence").status_code == 200, "EVIDENCE")

        experiments = [
            ("/api/studio/explain-score", {"scenario": "A"}),
            ("/api/studio/train", {"strength": "standard"}),
            ("/api/lab/pipeline", {"scenario": "missing"}),
            ("/api/lab/engineer", {"scenario": "missing"}),
            ("/api/lab/gradient", {"learning_rate": 0.3}),
        ]

        for endpoint, payload in experiments:
            result = client.post(endpoint, json=payload)
            require(
                result.status_code == 200,
                f"DEMO {endpoint}",
            )

        require(
            client.post("/api/predict", json={"rows": [{}]}).status_code == 404,
            "ARBITRARY_PREDICTION_BLOCKED",
        )

        require(
            client.post(
                "/api/lab/pipeline",
                json={"scenario": "clean", "rows": [{}]},
            ).status_code == 400,
            "UNEXPECTED_FIELDS_BLOCKED",
        )

        require(
            client.get("/artifacts/model.joblib").status_code == 404,
            "PRIVATE_MODEL_NOT_SERVED",
        )

        require(
            client.get("/model-bundle.json").status_code == 404,
            "PRIVATE_BUNDLE_NOT_SERVED",
        )

        for image in ("hero-overview.jpg", "author.jpeg"):
            response = client.get(f"/images/{image}")
            require(
                response.status_code == 200
                and response.headers["content-type"].startswith("image/"),
                f"IMAGE {image}",
            )

    print("PRODUCTION_SMOKE_TEST: PASS")


if __name__ == "__main__":
    main()
