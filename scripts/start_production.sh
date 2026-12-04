#!/usr/bin/env bash

set -Eeuo pipefail

cd "$(dirname "$0")/.."

export OPENBLAS_NUM_THREADS=1
export OMP_NUM_THREADS=1
export MKL_NUM_THREADS=1

python scripts/restore_release.py

exec python -m uvicorn backend.production:app \
    --host 0.0.0.0 \
    --port "${PORT:-10000}" \
    --workers 1
