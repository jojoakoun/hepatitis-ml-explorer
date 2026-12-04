"""Export verified aggregate release evidence."""

import ast
import hashlib
import html
import json
import math
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
NOTEBOOK = ROOT.parent / "AIDA1143_Lab3_Akoun_A_corrected.ipynb"

raw = NOTEBOOK.read_bytes()
notebook = json.loads(raw)

card = json.loads(
    (ROOT / "artifacts/deploy_card.json").read_text()
)

evidence = json.loads(
    (ROOT / "artifacts/dashboard_evidence.json").read_text()
)

assert card["clinical_use_allowed"] is False
assert evidence["clinical_use_allowed"] is False
assert card["model_sha256"] == evidence["model_sha256"]
assert card["deployment_decision"] == evidence["deployment_decision"]
assert math.isclose(
    card["operating_threshold"],
    evidence["operating_threshold"],
    abs_tol=1e-12,
)

cells = [
    cell for cell in notebook["cells"]
    if cell["cell_type"] == "code"
    and "Step 52: Final Evaluation Card"
    in "".join(cell["source"])
]

assert len(cells) == 1
assert cells[0]["execution_count"] is not None

evaluation = {}

for output in cells[0]["outputs"]:
    table = "".join(output.get("data", {}).get("text/html", []))

    if "F1 CI" not in table or "Refit Agreement" not in table:
        continue

    for row in re.findall(r"<tr\b[^>]*>(.*?)</tr>", table, re.S):
        headers = re.findall(r"<th\b[^>]*>(.*?)</th>", row, re.S)
        values = re.findall(r"<td\b[^>]*>(.*?)</td>", row, re.S)

        if len(headers) == len(values) == 1:
            clean = lambda text: html.unescape(
                re.sub(r"<[^>]+>", "", text)
            ).strip()

            evaluation[clean(headers[0])] = clean(values[0])

f1_ci = ast.literal_eval(evaluation["F1 CI"])
savings_ci = ast.literal_eval(evaluation["Savings CI"])

assert len(f1_ci) == len(savings_ci) == 2
assert 0 <= f1_ci[0] <= f1_ci[1] <= 1

test = evidence["test_scorecard"]

tp, fp, fn, tn = (
    test["TP"], test["FP"], test["FN"], test["TN"]
)

assert math.isclose(
    test["Total Cost"],
    tp + fp + 10 * fn,
)

assert math.isclose(
    test["No-Review Cost"],
    10 * (tp + fn),
)

assert math.isclose(
    test["Savings"],
    test["No-Review Cost"] - test["Total Cost"],
)

fields = [
    "dataset",
    "data_version",
    "model",
    "model_source",
    "model_sha256",
    "deployment_decision",
    "conditions",
    "operating_threshold",
    "maximum_parity_difference",
    "golden_records",
    "demo_rows",
    "rejected_demo_rows",
    "api_endpoints",
    "smoke_test",
    "test_evaluations",
    "clinical_use_allowed",
    "file_count",
]

result = {
    "source": NOTEBOOK.name,
    "source_sha256": hashlib.sha256(raw).hexdigest(),
    "evaluation": {
        "f1_ci": f1_ci,
        "savings_per_record_ci": savings_ci,
        "largest_test_recall_gap": float(
            evaluation["Largest Test Recall Gap"]
        ),
        "test_f1_gap": float(evaluation["Test F1 Gap"]),
        "refit_agreement": float(evaluation["Refit Agreement"]),
        "baseline_brier": float(evaluation["Baseline Brier Score"]),
        "model_brier": float(evaluation["Model Brier Score"]),
        "break_even_probability": float(
            evaluation["Break-Even Probability"]
        ),
    },
    "deployment": {
        name: card[name] for name in fields
    },
}

destination = ROOT / "frontend/src/evidence/release-evidence.json"

destination.write_text(
    json.dumps(result, indent=2, allow_nan=False) + "\n"
)

print(json.dumps(result, indent=2))
print("RELEASE_EVIDENCE_EXPORT: PASS")
