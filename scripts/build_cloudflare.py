"""Build the verified educational Cloudflare release."""

import os
import sys
import json
import hashlib
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

os.chdir(ROOT)
sys.path.insert(0, str(ROOT))

from restore_release import (
    read_bundle,
    restore_files,
    MODEL_FILES,
    EXPECTED_MODEL_HASH,
    IMAGES,
)

from fastapi.testclient import TestClient


def main():
    files = read_bundle("model-bundle.json", MODEL_FILES)

    digest = hashlib.sha256(files["model.joblib"]).hexdigest()
    assert digest == EXPECTED_MODEL_HASH

    restore_files(files, ROOT / "artifacts")

    from backend.main import app

    scenarios = {
        "/api/studio/explain-score": [
            {"scenario": s} for s in ["A", "B", "C"]
        ],
        "/api/studio/train": [
            {"strength": s} for s in ["strong", "standard", "weak"]
        ],
        "/api/lab/pipeline": [
            {"scenario": s} for s in ["clean", "missing", "extreme"]
        ],
        "/api/lab/engineer": [
            {"scenario": s} for s in ["clean", "missing", "extreme"]
        ],
        "/api/lab/gradient": [
            {"learning_rate": r} for r in [0.1, 0.3, 0.7]
        ],
    }

    reference = {"metadata": {}, "scenarios": []}

    with TestClient(app) as client:
        for endpoint in [
            "/api/health",
            "/api/model",
            "/api/schema",
            "/api/evidence",
        ]:
            response = client.get(endpoint)
            response.raise_for_status()
            reference["metadata"][endpoint] = response.json()

        for endpoint, inputs in scenarios.items():
            for payload in inputs:
                response = client.post(endpoint, json=payload)
                response.raise_for_status()

                reference["scenarios"].append({
                    "endpoint": endpoint,
                    "input": payload,
                    "output": response.json(),
                })

                print("PASS:", endpoint, payload)

    output = ROOT / "deployment/cloudflare-reference.json"
    output.parent.mkdir(exist_ok=True)

    output.write_text(
        json.dumps(reference, indent=2, allow_nan=False)
    )

    assert len(reference["scenarios"]) == 15

    subprocess.run(
        ["npm", "--prefix", "frontend", "ci", "--include=dev"],
        check=True,
    )

    subprocess.run(
        ["npm", "--prefix", "frontend", "run", "build"],
        check=True,
    )

    images = read_bundle("image-bundle.json", IMAGES)
    restore_files(images, ROOT / "frontend/dist/images")

    print("REFERENCE_SCENARIOS: 15")
    print("PUBLIC_IMAGES:", len(images))
    print("CLOUDFLARE_RELEASE_BUILD: PASS")


if __name__ == "__main__":
    main()
