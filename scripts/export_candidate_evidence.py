"""Export recorded model comparison results without retraining."""

import hashlib
import html
import json
import math
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
NOTEBOOK = ROOT.parent / "AIDA1143_Lab3_Akoun_A_corrected.ipynb"

MODELS = {
    "Logistic Regression",
    "Decision Tree",
    "Random Forest",
    "SVM (RBF)",
    "KNN",
}

METRICS = [
    "f1",
    "sd",
    "recall",
    "precision",
    "average_precision",
    "roc_auc",
    "train_cv_gap",
]


def extract_report(notebook, marker):
    """Extract a saved DataFrame output from a specific cell."""
    matches = [
        cell for cell in notebook["cells"]
        if cell["cell_type"] == "code"
        and marker in "".join(cell["source"])
    ]

    if len(matches) != 1:
        raise RuntimeError(f"Unexpected cell count: {marker}")

    cell = matches[0]

    if cell["execution_count"] is None:
        raise RuntimeError(f"Unexecuted cell: {marker}")

    tables = [
        "".join(output["data"]["text/html"])
        for output in cell.get("outputs", [])
        if "text/html" in output.get("data", {})
    ]

    if len(tables) != 1:
        raise RuntimeError(f"Unexpected output table: {marker}")

    report = []

    for row in re.findall(
        r"<tr\b[^>]*>(.*?)</tr>", tables[0], re.S
    ):
        values = [
            html.unescape(re.sub(r"<[^>]+>", "", item)).strip()
            for item in re.findall(
                r"<td\b[^>]*>(.*?)</td>", row, re.S
            )
        ]

        if not values:
            continue

        if len(values) != 8:
            raise RuntimeError(f"Unexpected report schema: {marker}")

        numbers = [float(value) for value in values[1:]]

        if not all(math.isfinite(value) for value in numbers):
            raise RuntimeError("Non-finite model metric.")

        report.append({
            "model": values[0],
            **dict(zip(METRICS, numbers)),
        })

    if len(report) != 5:
        raise RuntimeError("Expected five model results.")

    if {row["model"] for row in report} != MODELS:
        raise RuntimeError("Unexpected candidate models.")

    return report


def main():
    """Save aggregate comparison evidence for React."""
    raw = NOTEBOOK.read_bytes()
    notebook = json.loads(raw)

    evidence = {
        "source": NOTEBOOK.name,
        "source_sha256": hashlib.sha256(raw).hexdigest(),
        "protocol": "Five-fold training cross-validation",
        "default": extract_report(
            notebook, "Step 35: Model Comparison Report"
        ),
        "tuned": extract_report(
            notebook, "TUNING_REPORT = pd.DataFrame"
        ),
    }

    destination = ROOT / "frontend/src/evidence/candidate-evidence.json"

    destination.write_text(
        json.dumps(evidence, indent=2) + "\n"
    )

    for stage in ("default", "tuned"):
        print(f"\nSTAGE: {stage}")

        for row in evidence[stage]:
            print(
                row["model"],
                "F1:", row["f1"],
                "Recall:", row["recall"],
                "Precision:", row["precision"],
                "ROC-AUC:", row["roc_auc"],
            )

    print("CANDIDATE_EVIDENCE_EXPORT: PASS")


if __name__ == "__main__":
    main()
