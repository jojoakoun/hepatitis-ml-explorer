"""Retrieve editorial photographs without versioning them."""

import json
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "docs" / "editorial-assets.json"
DESTINATION = ROOT / "frontend" / "public" / "images"


def download_photo(filename, photo_id):
    """Download a missing JPEG from the asset manifest."""
    target = DESTINATION / filename

    if target.is_file() and target.stat().st_size > 0:
        print(f"EXISTS: {filename}")
        return

    url = (
        f"https://images.pexels.com/photos/{photo_id}/"
        f"pexels-photo-{photo_id}.jpeg"
        "?auto=compress&cs=tinysrgb&w=1600"
    )

    request = Request(
        url,
        headers={"User-Agent": "HepatitisMLStudio/1.0"},
    )

    with urlopen(request, timeout=30) as response:
        content = response.read()

    if not content.startswith(b"\xff\xd8\xff"):
        raise ValueError(f"Invalid JPEG: {filename}")

    temporary = target.with_suffix(".tmp")
    temporary.write_bytes(content)
    temporary.replace(target)

    print(f"DOWNLOADED: {filename}")


def main():
    """Install the public editorial assets locally."""
    DESTINATION.mkdir(parents=True, exist_ok=True)

    manifest = json.loads(MANIFEST.read_text())

    for filename, photo_id in manifest.items():
        download_photo(filename, photo_id)

    print("EDITORIAL_ASSETS: PASS")


if __name__ == "__main__":
    main()
