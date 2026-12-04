import { themeColors } from "../styles/theme-colors";
/** Interactive visual explanations of recorded model evidence. */

import { useState } from "react";
import type { Evidence } from "../services/api";

const FOREST = themeColors.burgundy;
const COPPER = themeColors.sandDark;
const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

export function CalibrationExplorer({ evidence }: {
  evidence: Evidence;
}) {
  const groups = evidence.calibration
    .filter(row =>
      row.Records > 0 &&
      Number.isFinite(row.Mean_Probability) &&
      Number.isFinite(row.Observed_Rate)
    )
    .sort((a, b) =>
      a.Mean_Probability - b.Mean_Probability
    );

  const [selected, setSelected] = useState(
    Math.max(0, groups.length - 1)
  );

  if (!groups.length) {
    return <p>No calibration groups are available.</p>;
  }

  const group = groups[selected];
  const predicted = group.Mean_Probability;
  const observed = group.Observed_Rate;
  const gap = predicted - observed;

  const x = (v: number) => 65 + v * 500;
  const y = (v: number) => 350 - v * 300;

  function interval(value: number) {
    const index = Math.max(
      0, Math.min(4, Math.ceil(value * 5) - 1)
    );

    return `${index * 20}-${(index + 1) * 20}%`;
  }

  return (
    <section className="scientific-visual">
      <p className="eyebrow">Validation calibration</p>
      <h2>Are the model scores reliable?</h2>
      <p>
        Compare the average predicted score with the actual
        positive rate in each group.
      </p>

      <div className="calibration-layout">
        <div className="visual-chart">
          <svg viewBox="0 0 620 410" role="img"
            aria-label="Validation calibration diagram">
            {[0, .25, .5, .75, 1].map(tick =>
              <g key={tick}>
                <line x1={x(0)} x2={x(1)}
                  y1={y(tick)} y2={y(tick)}
                  stroke={themeColors.softRose} />
                <line x1={x(tick)} x2={x(tick)}
                  y1={y(1)} y2={y(0)}
                  stroke={themeColors.softRose} />
                <text x={x(tick)} y="374"
                  textAnchor="middle">
                  {Math.round(tick * 100)}%
                </text>
                <text x="55" y={y(tick) + 4}
                  textAnchor="end">
                  {Math.round(tick * 100)}%
                </text>
              </g>
            )}

            <path d="M65 50 V350 H565"
              stroke="#94a3b8" fill="none" />

            <line x1={x(0)} x2={x(1)}
              y1={y(0)} y2={y(1)}
              stroke="#94a3b8" strokeWidth="2"
              strokeDasharray="6 5" />

            <polyline
              points={groups.map(row =>
                `${x(row.Mean_Probability)},${y(row.Observed_Rate)}`
              ).join(" ")}
              stroke={FOREST} strokeWidth="3"
              fill="none" />

            <line x1={x(predicted)} x2={x(predicted)}
              y1={y(predicted)} y2={y(observed)}
              stroke={COPPER} strokeWidth="3"
              strokeDasharray="4 4" />

            {groups.map((row, i) =>
              <circle key={i}
                cx={x(row.Mean_Probability)}
                cy={y(row.Observed_Rate)}
                r={5 + Math.sqrt(row.Records) * 2}
                fill={selected === i ? COPPER : themeColors.rosewood}
                opacity={selected === i ? 1 : .5}>
                <title>
                  {interval(row.Mean_Probability)}
                  {": "}{row.Records} records
                </title>
              </circle>
            )}

            <text x="315" y="400" textAnchor="middle">
              Mean predicted score
            </text>
            <text x="15" y="200" textAnchor="middle"
              transform="rotate(-90 15 200)">
              Observed positive rate
            </text>
          </svg>

          <p className="caption">
            Dashed diagonal: perfect calibration.
            Copper: selected group.
            Point size reflects the number of records.
          </p>
        </div>

        <div className="calibration-controls">
          <label>
            Select a score group
            <select value={selected}
              onChange={e =>
                setSelected(Number(e.target.value))
              }>
              {groups.map((row, i) =>
                <option key={i} value={i}>
                  {interval(row.Mean_Probability)}
                  {" · "}{row.Records} records
                </option>
              )}
            </select>
          </label>

          <div className="visual-number">
            <span>Records in this group</span>
            <strong>{group.Records}</strong>
          </div>

          {[
            ["Predicted score", predicted, FOREST],
            ["Observed rate", observed, COPPER]
          ].map(([name, value, color]) =>
            <div className="visual-bar" key={name}>
              <span>{name}</span>
              <strong>{pct(Number(value))}</strong>
              <div className="visual-track">
                <div style={{
                  width: pct(Number(value)),
                  background: String(color)
                }} />
              </div>
            </div>
          )}

          <div className="visual-insight">
            <strong>
              {Math.abs(gap * 100).toFixed(2)} percentage points
            </strong>
            <p>
              {gap > 0
                ? "The model overestimates the observed rate."
                : gap < 0
                  ? "The model underestimates the observed rate."
                  : "The predicted and observed rates match."}
            </p>
          </div>

          <p className="caption">
            Small groups provide limited evidence.
            These groups are score intervals, not age or sex groups.
          </p>
        </div>
      </div>

      <details className="evidence-details">
        <summary>View recorded group values</summary>
        <pre>{JSON.stringify(group, null, 2)}</pre>
      </details>
    </section>
  );
}

export function SigmoidVisual({
  logit, score, threshold
}: {
  logit: number;
  score: number;
  threshold: number;
}) {
  const span = Math.max(6, Math.abs(logit) + 1);

  const x = (v: number) =>
    60 + (v + span) / (span * 2) * 500;

  const y = (v: number) => 280 - v * 240;

  const curve = Array.from({ length: 161 }, (_, i) => {
    const z = -span + i * span / 80;
    const p = 1 / (1 + Math.exp(-z));
    return `${i ? "L" : "M"}${x(z)} ${y(p)}`;
  }).join(" ");

  return (
    <section className="scientific-visual">
      <p className="eyebrow">Actual saved model score</p>
      <h3>How does a weighted sum become a score?</h3>
      <p>
        The model combines transformed inputs with learned
        weights. The sigmoid converts the total into a
        score between zero and one.
      </p>

      <svg className="sigmoid-chart"
        viewBox="0 0 620 330" role="img"
        aria-label="Sigmoid function and actual model score">
        {[0, .25, .5, .75, 1].map(tick =>
          <g key={tick}>
            <line x1="60" x2="560"
              y1={y(tick)} y2={y(tick)}
              stroke={themeColors.softRose} />
            <text x="50" y={y(tick) + 4}
              textAnchor="end">
              {Math.round(tick * 100)}%
            </text>
          </g>
        )}

        <path d="M60 40 V280 H560"
          stroke="#94a3b8" fill="none" />

        <path d={curve} fill="none"
          stroke={FOREST} strokeWidth="3" />

        <line x1="60" x2="560"
          y1={y(threshold)} y2={y(threshold)}
          stroke={COPPER} strokeWidth="2"
          strokeDasharray="6 4" />

        <line x1={x(logit)} x2={x(logit)}
          y1={y(score)} y2={y(0)}
          stroke={COPPER} strokeDasharray="4 4" />

        <circle cx={x(logit)} cy={y(score)} r="8"
          fill={COPPER} stroke="white" strokeWidth="2" />

        {[-span, -span / 2, 0, span / 2, span].map(tick =>
          <text key={tick}
            x={x(tick)} y="302" textAnchor="middle">
            {tick.toFixed(1)}
          </text>
        )}

        <text x="310" y="324" textAnchor="middle">
          Weighted sum (logit)
        </text>
      </svg>

      <div className="visual-summary">
        <div className="visual-number">
          <span>Weighted sum</span>
          <strong>{logit.toFixed(4)}</strong>
        </div>
        <div className="visual-number">
          <span>Calculated score</span>
          <strong>{pct(score)}</strong>
        </div>
        <div className="visual-number">
          <span>Decision threshold</span>
          <strong>{pct(threshold)}</strong>
        </div>
      </div>

      <p className="caption">
        The highlighted point is the actual score returned
        by the saved model for the fictional input.
        The score is not a validated clinical probability.
      </p>
    </section>
  );
}

const paths = [
  "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18 M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10 M12 11v2",
  "M4 6c0-5 16-5 16 0s-16 5-16 0 M4 6v12c0 5 16 5 16 0V6 M4 12c0 5 16 5 16 0",
  "M3 19V5 M3 19h18 M6 15l5-6 4 3 6-8",
  "M4 20V4 M4 20h17 M8 16v-4 M13 16V7 M18 16V4",
  "M12 3 21 8v9l-9 5-9-5V8z M3 8l9 5 9-5 M12 13v9",
  "M12 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8 M4 21v-3c0-6 16-6 16 0v3"
];

export function NavigationIcon({ index }: {
  index: number;
}) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true">
      <path d={paths[index]} />
    </svg>
  );
}
