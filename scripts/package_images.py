"""Package approved local photographs for cloud deployment."""

import base64
import hashlib
import json
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "frontend/public/images"
DESTINATION = Path(__file__).resolve().parents[2] / "render-private"

IMAGES = (
    "hero-overview.jpg",
    "hero-problem.jpg",
    "hero-data.jpg",
    "hero-training.jpg",
    "hero-evaluation.jpg",
    "hero-deployment.jpg",
    "research-lab.jpg",
    "data-science.jpg",
    "studio-research.jpg",
    "studio-analysis.jpg",
    "author.jpeg",
)


def encode_images(directory):
    """Encode allowlisted photographs with checksums."""
    files = {}

    for name in IMAGES:
        content = (directory / name).read_bytes()

        if not content.startswith(b"\xff\xd8\xff"):
            raise ValueError(f"Invalid JPEG: {name}")

        files[name] = {
            "sha256": hashlib.sha256(content).hexdigest(),
            "content_base64": base64.b64encode(content).decode("ascii"),
        }

    return json.dumps(
        {"schema_version": 1, "files": files},
        separators=(",", ":"),
    ).encode()


def main():
    """Fit the image package within the Render secret-file budget."""
    DESTINATION.mkdir(parents=True, exist_ok=True)
    DESTINATION.chmod(0o700)

    model_size = (DESTINATION / "model-bundle.json").stat().st_size
    budget = 900_000 - model_size

    payload = encode_images(SOURCE)

    if len(payload) > budget:
        with tempfile.TemporaryDirectory() as temporary:
            directory = Path(temporary)

            for width, quality in [(1200, 65), (1000, 55), (800, 45)]:
                for name in IMAGES:
                    subprocess.run(
                        [
                            "sips", "-s", "format", "jpeg",
                            "-s", "formatOptions", str(quality),
                            "-Z", str(width),
                            str(SOURCE / name),
                            "--out", str(directory / name),
                        ],
                        check=True,
                        stdout=subprocess.DEVNULL,
                    )

                payload = encode_images(directory)

                if len(payload) <= budget:
                    print(f"IMAGE_MAX_DIMENSION: {width}")
                    break

    if len(payload) > budget:
        raise SystemExit("IMAGE_PACKAGE_SIZE: FAIL")

    target = DESTINATION / "image-bundle.json"
    target.touch(mode=0o600, exist_ok=True)
    target.chmod(0o600)
    target.write_bytes(payload)

    print(f"IMAGE_COUNT: {len(IMAGES)}")
    print(f"IMAGE_PACKAGE_BYTES: {len(payload)}")
    print(f"TOTAL_SECRET_BYTES: {model_size + len(payload)}")
    print("PRIVATE_IMAGE_PACKAGE: PASS")


if __name__ == "__main__":
    main()
