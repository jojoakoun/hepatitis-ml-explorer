# ==================================================
# Hepatitis ML Studio
# Development and research automation
# ==================================================

.DEFAULT_GOAL := help

SHELL := /bin/bash
PYTHON := .venv-clean/bin/python
FRONTEND := frontend
LOG_DIR := ../local-checkpoints
LOG := $(LOG_DIR)/project.log
HOST := 127.0.0.1
API_PORT := 8000
WEB_PORT := 5173

RUN = set -euo pipefail;

.PHONY: help log-dir setup backend-setup frontend-setup
.PHONY: assets dev stop restart dev-status
.PHONY: backend frontend app docs
.PHONY: verify test check build validate design-check
.PHONY: research-evidence release-evidence
.PHONY: status audit log

# ==================================================
# Help
# ==================================================

help:
	@printf '\nHEPATITIS ML STUDIO\n'
	@printf '===================\n'
	@printf '\nENVIRONMENT\n'
	@printf '  make setup             Install dependencies\n'
	@printf '  make assets            Install editorial images\n'
	@printf '\nDEVELOPMENT\n'
	@printf '  make dev               Start application\n'
	@printf '  make stop              Stop application\n'
	@printf '  make restart           Restart application\n'
	@printf '  make dev-status        Inspect server ports\n'
	@printf '  make backend           Start API only\n'
	@printf '  make frontend          Start frontend only\n'
	@printf '  make app               Open application\n'
	@printf '  make docs              Open API documentation\n'
	@printf '\nQUALITY ASSURANCE\n'
	@printf '  make verify            Verify model integrity\n'
	@printf '  make test              Run automated tests\n'
	@printf '  make check             Verify and test\n'
	@printf '  make build             Build frontend\n'
	@printf '  make validate          Run all checks\n'
	@printf '  make design-check      Audit visual assets\n'
	@printf '\nRESEARCH EVIDENCE\n'
	@printf '  make research-evidence Export candidate metrics\n'
	@printf '  make release-evidence  Export release evidence\n'
	@printf '\nPROJECT MANAGEMENT\n'
	@printf '  make status            Show Git status\n'
	@printf '  make audit             Inspect source structure\n'
	@printf '  make log               Locate project journal\n\n'

log-dir:
	@mkdir -p "$(LOG_DIR)"

# ==================================================
# Environment
# ==================================================

setup:
	@$(MAKE) backend-setup
	@$(MAKE) frontend-setup

backend-setup: log-dir
	@$(RUN) { \
		if [ ! -x "$(PYTHON)" ]; then \
			python3 -m venv .venv-clean; \
		fi; \
		grep -qxF 'include-system-site-packages = false' \
			.venv-clean/pyvenv.cfg; \
		$(PYTHON) -m pip install -r requirements.txt; \
		$(PYTHON) -m pip check; \
	} 2>&1 | tee -a "$(LOG)"

frontend-setup: log-dir
	@$(RUN) npm --prefix "$(FRONTEND)" ci \
		2>&1 | tee -a "$(LOG)"

assets: log-dir
	@$(RUN) $(PYTHON) scripts/fetch_assets.py \
		2>&1 | tee -a "$(LOG)"

# ==================================================
# Development
# ==================================================

dev: log-dir
	@$(RUN) bash scripts/dev.sh \
		2>&1 | tee -a "$(LOG)"

stop: log-dir
	@$(RUN) $(PYTHON) scripts/stop_dev.py \
		2>&1 | tee -a "$(LOG)"

restart:
	@$(MAKE) stop
	@$(MAKE) dev

dev-status:
	@lsof -nP -iTCP:$(API_PORT) \
		-iTCP:$(WEB_PORT) -sTCP:LISTEN || true

backend: log-dir
	@$(RUN) $(PYTHON) -m uvicorn backend.main:app \
		--host $(HOST) --port $(API_PORT) \
		--reload --reload-dir backend \
		2>&1 | tee -a "$(LOG)"

frontend: log-dir
	@$(RUN) npm --prefix "$(FRONTEND)" run dev \
		2>&1 | tee -a "$(LOG)"

app:
	@open "http://$(HOST):$(WEB_PORT)"

docs:
	@open "http://$(HOST):$(API_PORT)/docs"

# ==================================================
# Quality assurance
# ==================================================

verify: log-dir
	@$(RUN) $(PYTHON) scripts/verify_model.py \
		2>&1 | tee -a "$(LOG)"

test: log-dir
	@$(RUN) $(PYTHON) -m unittest discover \
		-s tests -p "test_*.py" -v \
		2>&1 | tee -a "$(LOG)"

check:
	@$(MAKE) verify
	@$(MAKE) test
	@echo "PROJECT_CHECK: PASS" | tee -a "$(LOG)"

build: log-dir
	@$(RUN) npm --prefix "$(FRONTEND)" run build \
		2>&1 | tee -a "$(LOG)"

validate:
	@$(MAKE) check
	@$(MAKE) build
	@echo "PROJECT_VALIDATION: PASS" | tee -a "$(LOG)"

design-check: build
	@ls -lh frontend/public/images/ | tee -a "$(LOG)"

# ==================================================
# Research evidence
# ==================================================

research-evidence: log-dir
	@$(RUN) $(PYTHON) scripts/export_candidate_evidence.py \
		2>&1 | tee -a "$(LOG)"

release-evidence: log-dir
	@$(RUN) $(PYTHON) scripts/export_release_evidence.py \
		2>&1 | tee -a "$(LOG)"

# ==================================================
# Project management
# ==================================================

status:
	@git status --short --branch

audit: log-dir
	@$(RUN) { \
		echo "=== SOURCE STRUCTURE ==="; \
		find backend frontend/src scripts tests docs \
			-type f ! -path '*/__pycache__/*' \
			! -name '*.pyc' | sort; \
		echo "=== GIT STATUS ==="; \
		git status --short --branch; \
	} 2>&1 | tee -a "$(LOG)"

log: log-dir
	@touch "$(LOG)"
	@open -R "$(LOG)"

# ==================================================
# Production release
# ==================================================

.PHONY: production-assets production-check

production-assets: log-dir
	@$(RUN) $(PYTHON) scripts/package_images.py 2>&1 | tee -a "$(LOG)"

production-check: log-dir
	@$(RUN) bash scripts/check_production.sh 2>&1 | tee -a "$(LOG)"
