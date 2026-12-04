#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

exec .venv-clean/bin/python -u scripts/dev.py
