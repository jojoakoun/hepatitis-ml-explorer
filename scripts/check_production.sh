#!/usr/bin/env bash

set -Eeuo pipefail

cd "$(dirname "$0")/.."

ROOT="$(pwd)"
PYTHON="$ROOT/.venv-clean/bin/python"
SECRET_DIR="$ROOT/../local-checkpoints/render-private"

TEMP="$(mktemp -d)"
trap 'rm -rf "$TEMP"' EXIT

# Reproduce the public repository without ignored local files.
git archive HEAD | tar -xf - -C "$TEMP"

for file in \
    backend/production.py \
    scripts/package_images.py \
    scripts/restore_release.py \
    scripts/check_production.py \
    scripts/build_production.sh \
    scripts/start_production.sh
do
    cp "$file" "$TEMP/$file"
done

cd "$TEMP"

test ! -d artifacts
test ! -f frontend/public/images/author.jpeg

npm --prefix frontend ci --include=dev
npm --prefix frontend run build

export RELEASE_SECRET_DIR="$SECRET_DIR"
export OPENBLAS_NUM_THREADS=1
export OMP_NUM_THREADS=1

"$PYTHON" scripts/restore_release.py

test ! -f artifacts/golden_set.json
test ! -f artifacts/reference.json

PYTHONPATH="$TEMP" "$PYTHON" scripts/check_production.py

echo "CLEAN_RELEASE: PASS"
