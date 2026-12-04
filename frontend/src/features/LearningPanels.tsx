import { themeColors } from "../styles/theme-colors";
/** Interactive lessons using clearly labeled educational examples. */

import { useState } from "react";

const pct = (value: number) =>
  `${(value * 100).toFixed(2)}%`;

export function Explanation({ title, children }: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="learning-panel">
      <p className="eyebrow">Understanding the concept</p>
      <h3>{title}</h3>
      {children}
    </section>
  );
}

export function BusinessMath({
  records, positives, capacity, recall
}: {
  records: number;
  positives: number;
  capacity: number;
  recall: number;
}) {
  const slots = Math.floor(records * capacity / 100);
  const required = Math.ceil(positives * recall / 100);
  const feasible = required <= slots;

  const steps = [
    {
      title: "Available review capacity",
      formula: `floor(${records} × ${capacity}%)
        = ${slots}`,
      meaning: `We can review at most ${slots} records.`
    },
    {
      title: "Positive records to capture",
      formula: `ceil(${positives} × ${recall}%)
        = ${required}`,
      meaning: `We need to capture at least ${required}
        positive records.`
    },
    {
      title: "Mathematical feasibility",
      formula: `${required} ${feasible ? "≤" : ">"} ${slots}`,
      meaning: feasible
        ? "The target fits within the available capacity."
        : "The target exceeds the available capacity."
    },
    {
      title: "Required precision at full capacity",
      formula: `${required} / ${slots} = ${
        slots ? pct(required / slots) : "Undefined"
      }`,
      meaning: feasible
        ? "This is the minimum precision needed if all slots are used."
        : "The required precision exceeds what is possible."
    }
  ];

  return (
    <div className="learning-steps">
      {steps.map((step, index) =>
        <article className="learning-step" key={step.title}>
          <span className="step-number">{index + 1}</span>
          <h3>{step.title}</h3>
          <code>{step.formula}</code>
          <p>{step.meaning}</p>
        </article>
      )}
      <p className="caption">
        These calculations establish theoretical feasibility,
        not measured classifier performance.
      </p>
    </div>
  );
}

export function CalibrationLesson() {
  const [predicted, setPredicted] = useState(70);
  const [observed, setObserved] = useState(40);

  const x = 44 + predicted * 2.6;
  const y = 230 - observed * 2;

  return (
    <section className="panel">
      <p className="eyebrow">Learn the concept</p>
      <h2>What does calibration mean?</h2>
      <p>
        Calibration compares predicted scores with observed
        outcome frequencies within groups of records.
        Good classification does not necessarily mean
        reliable probability estimates.
      </p>
      <p className="caption">
        Synthetic teaching example, not notebook evidence.
      </p>

      <label className="range-label">
        Mean predicted score
        <strong>{predicted}%</strong>
        <input type="range" min="0" max="100" step="5"
          value={predicted}
          onChange={e => setPredicted(Number(e.target.value))}
        />
      </label>

      <label className="range-label">
        Observed positive rate
        <strong>{observed}%</strong>
        <input type="range" min="0" max="100" step="5"
          value={observed}
          onChange={e => setObserved(Number(e.target.value))}
        />
      </label>

      <svg viewBox="0 0 340 270" className="learning-graph"
        role="img" aria-label={
          `Predicted ${predicted} percent, observed ${observed} percent`
        }>
        {[0, 25, 50, 75, 100].map(tick =>
          <g key={tick}>
            <line x1="44" x2="304"
              y1={230 - tick * 2}
              y2={230 - tick * 2} stroke="#e2e8f0"/>
            <line x1={44 + tick * 2.6}
              x2={44 + tick * 2.6}
              y1="30" y2="230" stroke="#e2e8f0"/>
            <text x="35" y={234 - tick * 2}
              textAnchor="end" fontSize="10">{tick}%</text>
            <text x={44 + tick * 2.6} y="245"
              textAnchor="middle" fontSize="10">{tick}%</text>
          </g>
        )}
        <path d="M44 30 V230 H304"
          fill="none" stroke="#64748b"/>
        <line x1="44" y1="230" x2="304" y2="30"
          stroke="#94a3b8" strokeDasharray="5 4"/>
        <line x1={x} x2={x}
          y1={230 - predicted * 2} y2={y}
          stroke={themeColors.sandDark} strokeDasharray="4 3"/>
        <circle cx={x} cy={y} r="7" fill={themeColors.burgundy}/>
        <text x="174" y="263" fontSize="11"
          textAnchor="middle">Mean predicted score</text>
        <text x="12" y="130" fontSize="11"
          textAnchor="middle"
          transform="rotate(-90 12 130)">
          Observed positive rate
        </text>
      </svg>

      <div className="learning-formula">
        Absolute calibration gap:
        {" "}{Math.abs(predicted - observed)}
        {" "}percentage points
      </div>

      <p aria-live="polite">
        {predicted > observed
          ? "The model overestimates the observed frequency."
          : predicted < observed
            ? "The model underestimates the observed frequency."
            : "Predicted and observed frequencies match."}
      </p>

      <button onClick={() => {
        setPredicted(70);
        setObserved(40);
      }}>Reset learning example</button>
    </section>
  );
}

const examples = [
  { score: .12, actual: 0 },
  { score: .21, actual: 0 },
  { score: .30, actual: 1 },
  { score: .38, actual: 0 },
  { score: .45, actual: 0 },
  { score: .51, actual: 1 },
  { score: .59, actual: 0 },
  { score: .68, actual: 1 },
  { score: .78, actual: 0 },
  { score: .91, actual: 1 }
];

export function ThresholdLesson() {
  const [threshold, setThreshold] = useState(.55);

  const tp = examples.filter(r =>
    r.actual === 1 && r.score >= threshold).length;
  const fp = examples.filter(r =>
    r.actual === 0 && r.score >= threshold).length;
  const fn = 4 - tp;
  const tn = 6 - fp;

  return (
    <section className="panel">
      <p className="eyebrow">Learn the concept</p>
      <h2>How does a threshold change decisions?</h2>
      <p>
        The model scores remain unchanged. Moving the
        threshold changes which observations are flagged.
      </p>
      <p className="caption">
        Ten synthetic records. Not actual model predictions.
      </p>

      <label className="range-label">
        Decision threshold
        <strong>{threshold.toFixed(2)}</strong>
        <input type="range" min="0" max="1" step=".01"
          value={threshold}
          onChange={e => setThreshold(Number(e.target.value))}
        />
      </label>

      <svg viewBox="0 0 340 120" className="learning-graph"
        role="img" aria-label="Synthetic score distribution">
        <rect x={20 + threshold * 300}
          y="10" width={(1 - threshold) * 300}
          height="85" fill={themeColors.sandDark} opacity=".10"/>
        <line x1={20 + threshold * 300}
          x2={20 + threshold * 300}
          y1="10" y2="95" stroke={themeColors.sandDark}
          strokeDasharray="4 3"/>
        {examples.map((row, i) =>
          <circle key={i} cx={20 + row.score * 300}
            cy={row.actual ? 35 : 73}
            r={row.score >= threshold ? 7 : 5}
            fill={row.actual ? themeColors.sandDark : themeColors.burgundy}
            opacity={row.score >= threshold ? 1 : .4}>
            <title>{`Score: ${row.score}, actual: ${row.actual}`}</title>
          </circle>
        )}
        {[0, .25, .5, .75, 1].map(tick =>
          <text key={tick} x={20 + tick * 300} y="112"
            fontSize="10" textAnchor="middle">
            {tick.toFixed(2)}
          </text>
        )}
      </svg>

      <p className="caption">
        Amber: actual positive. Teal: actual negative.
        Larger points: flagged records.
      </p>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Actual class</th>
              <th>Not flagged</th>
              <th>Flagged</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>Negative</td><td>TN: {tn}</td>
              <td>FP: {fp}</td></tr>
            <tr><td>Positive</td><td>FN: {fn}</td>
              <td>TP: {tp}</td></tr>
          </tbody>
        </table>
      </div>

      <div className="learning-steps">
        <div className="learning-step">
          <h3>Recall</h3>
          <code>{tp} / ({tp} + {fn}) = {pct(tp / 4)}</code>
          <p>Fraction of actual positives captured.</p>
        </div>
        <div className="learning-step">
          <h3>Precision</h3>
          <code>
            {tp} / ({tp} + {fp}) = {
              tp + fp ? pct(tp / (tp + fp)) : "Undefined"
            }
          </code>
          <p>Fraction of flagged records that are positive.</p>
        </div>
        <div className="learning-step">
          <h3>Review rate</h3>
          <code>
            ({tp} + {fp}) / 10 = {pct((tp + fp) / 10)}
          </code>
          <p>Fraction of records requiring review.</p>
        </div>
      </div>

      <button onClick={() => setThreshold(.55)}>
        Reset learning example
      </button>
    </section>
  );
}
