# Hepatitis ML Studio

**From data to evidence.**

An interactive machine learning research application exploring
historical hepatitis outcome classification under limited
review capacity.



## Project Overview

Hepatitis ML Studio connects the scientific machine learning
workflow with an interactive web application.

The project moves beyond model accuracy by examining business
requirements, baseline performance, probability calibration,
classification costs, uncertainty and release decisions.

Developed for Machine Learning Algorithms I (AIDA 1143)
at Red Deer Polytechnic.

## Research Question

Can machine learning help identify historical hepatitis cases associated with death while respecting limited review capacity?

The objective is to evaluate classification performance against
explicit operational constraints and measurable success criteria.

## Research Workflow

| Phase | Objective |
|---|---|
| Problem Formulation | Define the objective, capacity, costs and success criteria. |
| Data Preparation | Examine data quality and prepare reproducible model inputs. |
| Model Training | Compare baselines, candidate algorithms and tuned configurations. |
| Evaluation | Examine independent test results, calibration and decision costs. |
| Deployment | Verify the saved model and demonstrate its decision process. |

## Dataset

The study uses the historical Hepatitis dataset.

| Dataset characteristic | Value |
|---|---:|
| Historical observations | 155 |
| Original input features | 19 |
| LIVE outcomes | 123 |
| DIE outcomes | 32 |
| Training records | 93 |
| Validation records | 31 |
| Test records | 31 |

Preprocessing includes numerical clipping, median imputation,
standard scaling, categorical imputation and one-hot encoding.

Fitted preprocessing parameters are learned from training data
to reduce data leakage.

## Model Comparison

Five candidate algorithms were evaluated using
five-fold training cross-validation:

- Logistic Regression
- K-Nearest Neighbors
- Random Forest
- Decision Tree
- Support Vector Machine (RBF)

Logistic Regression achieved the highest recorded tuned mean F1.

| Cross-validation result | Mean F1 |
|---|---:|
| Best no-skill baseline | 0.3542 |
| Selected Logistic Regression model | 0.6305 |
| Absolute improvement | 0.2763 |

F1 balances precision and recall. These results represent
cross-validation performance, not independent test performance.

## Independent Test Results

| Metric | Result |
|---|---:|
| F1 score | 0.7143 |
| Recall | 0.8333 |
| Precision | 0.6250 |
| ROC-AUC | 0.9000 |
| Review rate | 25.81% |
| Operating threshold | 0.553825 |

The operating threshold was selected using validation evidence
before the final test evaluation.

### Confusion Matrix

| Actual outcome | Not flagged | Flagged |
|---|---:|---:|
| LIVE | 22 | 3 |
| DIE | 1 | 5 |

## Probability Calibration

Good classification performance does not necessarily guarantee
reliable predicted probabilities.

| Validation Brier score | Result |
|---|---:|
| Constant probability baseline | 0.15655 |
| Logistic Regression | 0.17698 |

Lower Brier loss is better. The selected model performed worse
than the constant reference on this probability metric.

This limitation is retained in the evaluation and release cards.

## Business Value

The study considers review capacity and the relative costs of
classification errors.

The application includes an interactive Canadian dollar example
using the original illustrative cost ratio of 10:1.

These dollar amounts are hypothetical and do not represent
measured medical costs.

## Release Decision

**GO WITH CONDITIONS**

The recorded test results satisfied the four specified
release criteria.

The original evaluation model and the refitted deployment model
are distinguished throughout the application.

The refitted model has not received a separate independent test
evaluation. Clinical use is not authorized.

## Interactive Features

- Business constraints and cost simulation
- Dataset partition and preprocessing visualization
- Animated cross-validation
- Combined model performance comparisons
- Logistic Regression learning experiments
- Interactive threshold analysis
- Probability calibration explorer
- Independent test evidence playback
- GO / NO-GO decision simulator
- Evaluation and Deployment Cards
- Live score calculation using example input records

Historical experiment replays display recorded aggregate evidence.
Independent training laboratories execute separate calculations
without modifying the official saved model.

## Architecture

```mermaid
flowchart LR
    A[Research notebook] --> B[Verified model package]
    A --> C[Aggregate research evidence]
    B --> D[FastAPI backend]
    C --> E[React research workspace]
    D --> E
    E --> F[Interactive scientific presentation]
```

## Technology Stack

| Layer | Technologies |
|---|---|
| Data processing | Python, Pandas, NumPy |
| Machine learning | Scikit-learn |
| Model serving | FastAPI, Uvicorn, Joblib |
| Frontend | React, JavaScript, Vite |
| Visualization | Recharts, SVG |
| Verification | Python unittest |
| Development | Git, Makefile |

## Project Structure

```text
hepatitis-ml-explorer/
├── backend/
├── frontend/
│   ├── public/
│   └── src/
├── scripts/
├── tests/
├── requirements.txt
├── Makefile
└── README.md
```

## Local Development

### Prerequisites

- Python 3.14, as used in the local development environment
- Node.js 22
- npm
- Git and Make
- The original authorized model package and local reference data

The public repository contains application source code and
aggregate research evidence.

Private model artifacts and reference records are intentionally
excluded. A complete local run requires the original model package
in the expected `artifacts/` directory and the private reference
files used by the verification scripts.

### Setup

```bash
make setup
make assets
```

### Verify

```bash
make check
make build
```

### Run

```bash
make dev
```

| Service | Local address |
|---|---|
| Research workspace | http://127.0.0.1:5173 |
| Backend | http://127.0.0.1:8000 |
| API documentation | http://127.0.0.1:8000/docs |

## My Learning Journey

This project helped me understand that machine learning is more
than selecting an algorithm and obtaining a performance score.

I learned to:

- Translate business requirements into measurable objectives.
- Prepare data through reproducible preprocessing workflows.
- Compare learning algorithms against simple baselines.
- Use cross-validation and independent test evaluation.
- Interpret classification metrics and probability calibration.
- Connect model performance with operational constraints.
- Verify model artifacts and implement an interactive application.
- Communicate scientific findings through clear visual evidence.

My key takeaway is that a good model requires more than a good
score. It requires a well-defined problem, reliable evidence
and transparent decisions.

## Author

**Joël Akoun**

Artificial Intelligence and Data Analytics

Red Deer Polytechnic

[LinkedIn](https://www.linkedin.com/in/joelakoun/)

## Acknowledgments

Developed as part of AIDA 1143, Machine Learning Algorithms I.

Editorial photographs are sourced from Pexels. See the image
credits in `frontend/public/images/`.

[Pexels License](https://www.pexels.com/license/)

The photographs illustrate the research context and do not
represent the original study participants.

## Architecture and Local Assets

See [Project Architecture](docs/architecture.md).

Editorial photographs are installed locally with `make assets`.
The personal author portrait can be placed at
`frontend/public/images/author.jpeg`.

Photographs, private model artifacts and original records
are intentionally excluded from version control.
