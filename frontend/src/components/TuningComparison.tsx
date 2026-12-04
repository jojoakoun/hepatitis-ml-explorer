import { themeColors } from "../styles/theme-colors";
/** Compare recorded model performance before and after tuning. */

import { useState } from "react";
import evidence from "../evidence/candidate-evidence.json";

const metrics = {
  f1: "F1 score",
  recall: "Recall",
  precision: "Precision",
  average_precision: "Average precision",
  roc_auc: "ROC-AUC",
};

type Metric = keyof typeof metrics;

const interpretations: Record<Metric, string> = {
  f1: "Logistic Regression achieves the highest recorded tuned mean F1. Three candidates show no recorded improvement.",
  recall: "SVM gains 40 percentage points. Logistic Regression gains 15 percentage points.",
  precision: "Logistic Regression and SVM trade precision for higher recall.",
  average_precision: "Average precision summarizes performance across the precision-recall curve.",
  roc_auc: "ROC-AUC measures ranking performance across thresholds, not performance at one operating threshold.",
};

const percent = (value: number) =>
  `${(value * 100).toFixed(2)}%`;

const colors = {
  before: themeColors.sand,
  after: themeColors.burgundy,
};

export function TuningComparison({
  visible = 5,
}: {
  visible?: number;
}) {
  const [metric, setMetric] = useState<Metric>("f1");

  const defaults = new Map(
    evidence.default.map(row => [row.model, row])
  );

  return (
    <section style={{ display: "grid", gap: 18 }}>
      <div>
        <h2>Impact of hyperparameter tuning</h2>
        <p>Mean five-fold training cross-validation scores.</p>
      </div>

      <label>
        Compare metrics
        <select
          value={metric}
          onChange={event =>
            setMetric(event.target.value as Metric)
          }
        >
          {Object.entries(metrics).map(([key, label]) =>
            <option key={key} value={key}>{label}</option>
          )}
        </select>
      </label>

      <div style={{
        display: "flex",
        gap: 24,
        flexWrap: "wrap",
      }}>
        {(["before", "after"] as const).map(stage =>
          <span key={stage} style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
          }}>
            <span style={{
              background: colors[stage],
              width: 16,
              height: 16,
              borderRadius: 3,
            }} />
            {stage === "before" ? "Before tuning" : "After tuning"}
          </span>
        )}
      </div>

      {evidence.tuned.slice(0, visible).map(after => {
        const before = defaults.get(after.model);

        if (!before) {
          throw new Error(`Missing candidate: ${after.model}`);
        }

        const change = Math.round(
          (after[metric] - before[metric]) * 10000
        ) / 100;

        return (
          <article key={after.model} style={{
            display: "grid",
            gap: 10,
            paddingBottom: 18,
            borderBottom: "1px solid #e5dcd6",
          }}>
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
            }}>
              <strong>{after.model}</strong>
              <strong style={{
                color: change > 0 ? themeColors.success
                  : change < 0 ? themeColors.danger : themeColors.muted,
              }}>
                {change > 0 ? "+" : ""}
                {change.toFixed(2)} pp
                {change === 0 ? " · No change" : ""}
              </strong>
            </div>

            {(["before", "after"] as const).map(stage => {
              const value = stage === "before"
                ? before[metric] : after[metric];

              return (
                <div key={stage} style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(0, 1fr) 75px",
                  alignItems: "center",
                  gap: 12,
                }}>
                  <div style={{
                    background: themeColors.ivory,
                    height: 24,
                    borderRadius: 4,
                    overflow: "hidden",
                  }}>
                    <div
                      title={`${stage}: ${percent(value)}`}
                      style={{
                        width: percent(value),
                        height: "100%",
                        background: colors[stage],
                        borderRadius: 4,
                      }}
                    />
                  </div>
                  <strong style={{ textAlign: "right" }}>
                    {percent(value)}
                  </strong>
                </div>
              );
            })}
          </article>
        );
      })}

      <p className="caption">pp = percentage points.</p>

      {visible >= 5 && (
        <div className="compact-reading">
          <strong>How to interpret this chart</strong>
          <p>{interpretations[metric]}</p>
          <p className="caption">
            Cross-validation results do not establish
            statistical superiority or independent test performance.
          </p>
        </div>
      )}
    </section>
  );
}
