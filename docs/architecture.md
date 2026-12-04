# Project Architecture

## Design Principles

The project separates model serving, user interfaces,
scientific evidence and development automation.

- Single Responsibility Principle
- Separation of Concerns
- DRY: Don't Repeat Yourself
- KISS: Keep It Simple
- YAGNI: You Aren't Gonna Need It

## Responsibilities

| Directory | Responsibility |
|---|---|
| backend | API endpoints and model execution |
| frontend/src/app | Application composition and navigation |
| frontend/src/components | Shared presentation components |
| frontend/src/features | Research experiments and learning tools |
| frontend/src/services | Backend communication |
| frontend/src/evidence | Aggregate scientific evidence |
| frontend/src/styles | Visual presentation |
| frontend/public/images | Local editorial photography |
| scripts | Verification and automation |
| tests | Automated behavior checks |
| artifacts | Private model package |
| docs | Technical documentation |

## Publication Boundary

Source code, approved aggregate evidence and documentation
may be versioned.

Original records, private model artifacts, personal photographs,
local logs and generated assets remain outside version control.

The model's scientific results must remain unchanged during
application refactoring.
