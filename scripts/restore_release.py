"""Restore approved deployment resources from trusted secret files."""

import base64
import hashlib
import json
import os
from pathlib import Path

from package_images import IMAGES

ROOT = Path(__file__).resolve().parents[1]
SECRETS = Path(os.environ.get("RELEASE_SECRET_DIR", "/etc/secrets"))

MODEL_FILES = {
    "model.joblib",
    "config.json",
    "hepatitis_helpers.py",
    "hepatitis_serving.py",
    "dashboard_evidence.json",
    "deploy_card.json",
}

EXPECTED_MODEL_HASH = (
    "97a115adcd19ef8c48f85e8b70f3b8d03"
    "a264c51b70ba6e00483bccd16016f73"
)


def read_bundle(filename, allowed_files):
    """Decode and verify a fixed collection of files."""
    package = json.loads((SECRETS / filename).read_text())

    if package["schema_version"] != 1:
        raise ValueError("Unsupported package version.")

    if set(package["files"]) != set(allowed_files):
        raise ValueError("Unexpected package contents.")

    decoded = {}

    for name, record in package["files"].items():
        content = base64.b64decode(
            record["content_base64"], validate=True
        )

        if hashlib.sha256(content).hexdigest() != record["sha256"]:
            raise ValueError(f"Checksum mismatch: {name}")

        decoded[name] = content

    return decoded


def restore_files(files, destination):
    """Restore verified resources to their expected directory."""
    destination.mkdir(parents=True, exist_ok=True)

    for name, content in files.items():
        path = destination / name
        temporary = path.with_suffix(path.suffix + ".tmp")
        temporary.write_bytes(content)
        temporary.replace(path)


def main():
    """Restore the model and public visual resources."""
    model_files = read_bundle("model-bundle.json", MODEL_FILES)
    images = read_bundle("image-bundle.json", IMAGES)

    digest = hashlib.sha256(model_files["model.joblib"]).hexdigest()

    if digest != EXPECTED_MODEL_HASH:
        raise ValueError("Unexpected model version.")

    config = json.loads(model_files["config.json"])

    if config["clinical_use_allowed"] is not False:
        raise ValueError("Invalid deployment scope.")

    if config["model_sha256"] != digest:
        raise ValueError("Model metadata mismatch.")

    if not (ROOT / "frontend/dist/index.html").is_file():
        raise RuntimeError("Frontend must be built first.")

    restore_files(model_files, ROOT / "artifacts")
    restore_files(images, ROOT / "frontend/dist/images")

    print("MODEL_RESTORATION: PASS")
    print("IMAGE_RESTORATION: PASS")
    print("RELEASE_RESOURCES: PASS")


if __name__ == "__main__":
    main()
