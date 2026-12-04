#!/usr/bin/env bash

set -Eeuo pipefail

cd "$(dirname "$0")/.."

python -m pip install -r requirements.txt
python -m pip check

npm --prefix frontend ci --include=dev
npm --prefix frontend run build

echo "PRODUCTION_BUILD: PASS"
