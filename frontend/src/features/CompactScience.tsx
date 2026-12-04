import { themeColors } from "../styles/theme-colors";
import { TuningComparison } from "../components/TuningComparison";
/** Compact, interpretable scientific visualizations. */

import { useEffect, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
} from "recharts";

import candidates from "../evidence/candidate-evidence.json";

const measures = [
  {
    key: "f1",
    label: "F1",
    color: themeColors.burgundy,
    meaning: "Balances precision and recall."
  },
  {
    key: "recall",
    label: "Recall",
    color: themeColors.sandDark,
    meaning: "Share of actual positive cases detected."
  },
  {
    key: "precision",
    label: "Precision",
    color: "#64748b",
    meaning: "Share of flagged cases that are actually positive."
  },
  {
    key: "average_precision",
    label: "Average precision",
    color: themeColors.rosewood,
    meaning: "Summarizes precision-recall ranking performance."
  },
  {
    key: "roc_auc",
    label: "ROC-AUC",
    color: themeColors.shade583143,
    meaning: "Measures how well the model ranks positive cases."
  }
] as const;

export function CandidateChart(
    { visible = 5 }: { visible?: number }
  ) {
    return <TuningComparison visible={visible} />;
  }

export function DatasetFlow({ splits }: {
  splits: { train: number; validation: number; test: number };
}) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(2200);

  const total = splits.train + splits.validation + splits.test;

  const stages = [
    {
      title: "Start with the original data",
      action: "Waiting for data",
      explanation: "The original records contain features and known outcomes."
    },
    {
      title: "Separate the dataset",
      action: "Split before fitting",
      explanation: "Keep training, validation and test records separate."
    },
    {
      title: "Learn from training data",
      action: "fit()",
      explanation: "Learn preprocessing parameters and model coefficients."
    },
    {
      title: "Validate the fitted model",
      action: "predict_proba()",
      explanation: "Calculate validation scores and select the decision threshold."
    },
    {
      title: "Freeze the model and threshold",
      action: "No further optimization",
      explanation: "Complete model selection before opening the test set."
    },
    {
      title: "Evaluate on unseen data",
      action: "predict_proba()",
      explanation: "Compare test predictions with actual outcomes."
    }
  ];

  const groups = [
    {
      label: "Training",
      count: splits.train,
      color: themeColors.burgundy,
      x: 16, width: 360, columns: 16,
      active: 2
    },
    {
      label: "Validation",
      count: splits.validation,
      color: themeColors.rosewood,
      x: 390, width: 170, columns: 8,
      active: 3
    },
    {
      label: "Test",
      count: splits.test,
      color: themeColors.sandDark,
      x: 574, width: 170, columns: 8,
      active: 5
    }
  ];

  const activeGroup = groups.find(
    group => group.active === step
  );

  useEffect(() => {
    if (!playing) return;

    if (step === stages.length - 1) {
      setPlaying(false);
      return;
    }

    const timer = window.setTimeout(
      () => setStep(previous => previous + 1),
      speed
    );

    return () => window.clearTimeout(timer);
  }, [step, playing, speed]);

  function seek(next: number) {
    setPlaying(false);
    setStep(next);
  }

  return (
    <section className="dataset-animation">
      <h2>How does the model learn and generalize?</h2>

      <p>
        Follow the records from the original dataset
        to the final model evaluation.
      </p>

      <div className="dataset-animation-controls">
        <button onClick={() => seek(0)}>Reset</button>

        <button disabled={step === 0}
          onClick={() => seek(step - 1)}>
          Previous
        </button>

        <button className="primary-action"
          onClick={() => {
            if (playing) {
              setPlaying(false);
            } else {
              if (step === 5) setStep(0);
              setPlaying(true);
            }
          }}>
          {playing ? "Pause" : "Play animation"}
        </button>

        <button disabled={step === 5}
          onClick={() => seek(step + 1)}>
          Next
        </button>

        <select value={speed}
          aria-label="Animation speed"
          title="Change the duration of each workflow step."
          onChange={e => setSpeed(Number(e.target.value))}>
          <option value={3500}>Slow</option>
          <option value={2200}>Normal</option>
          <option value={1200}>Fast</option>
        </select>
      </div>

      <svg viewBox="0 0 760 310"
        className="dataset-motion-chart"
        role="img"
        aria-label={stages[step].title}>

        {step === 0 ? <>
          <rect x="16" y="10" width="728" height="155"
            rx="12" fill={themeColors.shadeebe1e5} />
          <text x="380" y="36" textAnchor="middle">
            {total} original records
          </text>
        </> : groups.map(group =>
          <g key={group.label}>
            <rect x={group.x} y="10"
              width={group.width} height="155" rx="12"
              fill={group.color} fillOpacity=".12"
              stroke={step === group.active
                ? group.color : themeColors.shadee5dce0}
              strokeWidth={step === group.active ? 3 : 1}
            />
            <text x={group.x + group.width / 2}
              y="34" textAnchor="middle">
              {group.label} · {group.count}
            </text>
          </g>
        )}

        {Array.from({ length: total }, (_, i) => {
          const groupIndex = i < splits.train ? 0
            : i < splits.train + splits.validation ? 1 : 2;

          const group = groups[groupIndex];

          const offset = groupIndex === 0 ? 0
            : groupIndex === 1 ? splits.train
            : splits.train + splits.validation;

          const index = i - offset;

          const x = step === 0
            ? 50 + i % 31 * 22
            : group.x + 18 +
              index % group.columns * 19;

          const y = step === 0
            ? 60 + Math.floor(i / 31) * 20
            : 57 + Math.floor(index / group.columns) * 17;

          return (
            <g key={i} className="dataset-moving-record"
              style={{
                transform: `translate(${x}px, ${y}px)`
              }}>
              <circle cx="0" cy="0" r="5.5"
                fill={step === 0
                  ? themeColors.rosewood : group.color}
                opacity={
                  activeGroup && group !== activeGroup
                    ? .25 : 1
                }
              />
            </g>
          );
        })}

        {activeGroup && (
          <path
            d={`M${activeGroup.x + activeGroup.width / 2}
                165 V190 H380 V225`}
            className="dataset-flow-line"
            stroke={activeGroup.color}
            strokeWidth="3" fill="none"
          />
        )}

        <rect x="170" y="225" width="420" height="70"
          rx="12" fill={step >= 2 ? themeColors.burgundy : themeColors.rosewood} />

        <text x="380" y="250"
          textAnchor="middle" fill="white">
          {step < 2 ? "Model not trained"
            : step === 2 ? "Learning parameters"
            : step === 4 ? "Frozen model and threshold"
            : step === 5 ? "Final test evaluation"
            : "Fitted model"}
        </text>

        <text x="380" y="275"
          textAnchor="middle" fill="white">
          {stages[step].action}
        </text>
      </svg>

      <div className="compact-reading" aria-live="polite">
        <strong>{stages[step].title}</strong>
        <p>{stages[step].explanation}</p>
      </div>

      <input type="range" min="0" max="5"
        value={step}
        aria-label="Workflow progress"
        onChange={e => seek(Number(e.target.value))}
      />

      <p className="caption">
        Step {step + 1} of 6. This animation illustrates
        the original research workflow. Each dot represents
        one record in the dataset counts, not an identified
        individual. No new model is fitted here.
      </p>

      <details className="evidence-details">
        <summary>Understand fit, transform and predict</summary>
        <p>
          Fit learns parameters from training data.
          Transform applies the learned preprocessing.
          Predict_proba calculates model scores without
          learning new parameters.
        </p>
        <p>
          The final test evaluates the frozen workflow.
          The saved deployment model is refitted separately.
        </p>
      </details>
    </section>
  );
}

export function metricMeaning(label: string): string {
  const name = label.toLowerCase();

  if (name.includes("gap")) {
    return "Difference between the specified performance estimates.";
  }

  if (name.includes("brier")) {
    return "Mean squared probability error. Lower loss is better.";
  }

  if (name.includes("f1")) {
    return "Balances precision and recall. Higher is better.";
  }

  if (name.includes("recall")) {
    return "Share of actual positive cases detected. Higher is better.";
  }

  if (name.includes("precision")) {
    return "Share of flagged cases that are actually positive.";
  }

  if (name.includes("roc-auc")) {
    return "Measures positive-versus-negative ranking ability.";
  }

  if (name.includes("flag rate") || name.includes("review rate")) {
    return "Share of records flagged for review. Respect capacity.";
  }

  if (name.includes("savings")) {
    return "Cost reduction under the illustrative cost assumptions.";
  }

  if (name.includes("total modeled cost")) {
    return "Review and missed-positive costs combined. Lower is better.";
  }

  return "";
}
