import { themeColors } from "../styles/theme-colors";
import { TuningComparison } from "./TuningComparison";
/** Visualize recorded model and threshold comparisons. */

import { useState } from "react";

import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ResponsiveContainer
} from "recharts";

import type { Evidence } from "../services/api";
import candidates from "../evidence/candidate-evidence.json";

const FOREST = themeColors.burgundy;
const COPPER = themeColors.sandDark;
const SAGE = themeColors.rosewood;
const SLATE = "#64748B";

const pct = (value: number) =>
  `${(value * 100).toFixed(1)}%`;

export function ModelMetricComparison() {
    return <TuningComparison />;
  }

type Metric = "F1" | "Recall" | "Precision" | "Flag Rate";

const metricColors: Record<Metric, string> = {
  F1: FOREST,
  Recall: COPPER,
  Precision: SAGE,
  "Flag Rate": SLATE
};

export function ThresholdPerformance({ evidence }: {
  evidence: Evidence;
}) {
  const rows = [...evidence.threshold_report].sort(
    (a, b) => a.Threshold - b.Threshold
  );

  const officialIndex = rows.reduce(
    (best, row, index) =>
      Math.abs(row.Threshold - evidence.operating_threshold)
        < Math.abs(
          rows[best].Threshold - evidence.operating_threshold
        )
        ? index : best,
    0
  );

  const [index, setIndex] = useState(officialIndex);
  const [visible, setVisible] = useState<Metric[]>([
    "F1", "Recall"
  ]);

  const row = rows[index];
  const denominator = 2 * row.TP + row.FP + row.FN;

  const f1 = denominator
    ? 2 * row.TP / denominator
    : 0;

  const withinCapacity =
    row["Flag Rate"] <= evidence.maximum_flag_rate;

  function toggle(metric: Metric) {
    setVisible(previous =>
      previous.includes(metric)
        ? previous.length === 1
          ? previous
          : previous.filter(item => item !== metric)
        : [...previous, metric]
    );
  }

  return (
    <section className="workspace-panel">
      <p className="eyebrow">Validation evidence</p>
      <h2>How does the threshold affect performance?</h2>
      <p>
        Move the threshold to change which records are flagged.
        The model scores remain unchanged.
      </p>

      <div className="workspace-controls">
        {(Object.keys(metricColors) as Metric[]).map(metric =>
          <button key={metric}
            aria-pressed={visible.includes(metric)}
            onClick={() => toggle(metric)}>
            {metric}
          </button>
        )}
      </div>

      <div className="performance-chart">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows}
            margin={{ top: 15, right: 28, bottom: 15, left: 10 }}>
            <CartesianGrid stroke={themeColors.shadee7e1e4}
              strokeDasharray="3 3" />
            <XAxis type="number" dataKey="Threshold"
              domain={[0, 1]}
              tickFormatter={value => Number(value).toFixed(2)}
            />
            <YAxis domain={[0, 1]} tickFormatter={pct} />
            <Tooltip />
            <Legend />
            <ReferenceLine x={row.Threshold}
              stroke={COPPER} strokeDasharray="4 4" />
            {visible.includes("Flag Rate") &&
              <ReferenceLine y={evidence.maximum_flag_rate}
                stroke={SLATE} strokeDasharray="3 3" />}
            {visible.map(metric =>
              <Line key={metric} type="linear"
                dataKey={metric} stroke={metricColors[metric]}
                strokeWidth={3} dot={false}
                activeDot={{ r: 6 }}
                isAnimationActive={false}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="threshold-control">
        <label>
          Selected threshold
          <strong>{row.Threshold.toFixed(6)}</strong>
          <input type="range" min="0" max={rows.length - 1}
            step="1" value={index}
            onChange={e => setIndex(Number(e.target.value))}
          />
        </label>

        <button onClick={() => setIndex(officialIndex)}>
          Restore official threshold
        </button>
      </div>

      <div className="workspace-stat-grid">
        {(Object.keys(metricColors) as Metric[]).map(metric =>
          <article className="workspace-stat" key={metric}>
            <span>{metric}</span>
            <strong>{pct(row[metric])}</strong>
          </article>
        )}
      </div>

      <div className="workspace-takeaway">
        <strong>
          {withinCapacity
            ? "Within review capacity"
            : "Review capacity exceeded"}
        </strong>
        <p>
          Recall: {row.TP} / ({row.TP} + {row.FN})
          {" = "}{pct(row.Recall)}.
        </p>
        <p>
          F1 = 2 × {row.TP} /
          (2 × {row.TP} + {row.FP} + {row.FN})
          {" = "}{f1.toFixed(4)}.
        </p>
      </div>

      <p className="caption">
        Recorded validation results. The slider selects
        evaluated thresholds only. It does not change
        the official model or its operating threshold.
        When the F1 denominator is zero, F1 is set to zero.
      </p>
    </section>
  );
}
