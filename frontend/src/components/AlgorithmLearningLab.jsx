import { useEffect, useState } from "react";
import {
  records, query, logistic, splits, forest,
  neighbors, gini, rate, supports, kernelScore,
} from "../services/algorithm-demo";
import "../styles/algorithm-learning.css";

const names = [
  "Logistic Regression", "Decision Tree",
  "Random Forest", "SVM (RBF)", "KNN",
];

const lessons = [
  [
    "Initialize weights and bias",
    "Calculate prediction errors",
    "Optimize coefficients and reduce log loss",
    "Apply a demonstration threshold of 0.5",
  ],
  [
    "Measure the impurity of the root node",
    "Evaluate candidate feature splits",
    "Select the split with the lowest weighted Gini",
    "Predict using the class distribution of the leaf",
  ],
  [
    "Create bootstrap samples with replacement",
    "Construct simplified decision trees",
    "Average the individual tree scores",
    "Classify using the ensemble score",
  ],
  [
    "Observe the labeled training observations",
    "Introduce illustrative kernel centers",
    "Visualize the RBF decision regions",
    "Classify using the sign of the decision function",
  ],
  [
    "Store the labeled training observations",
    "Introduce a new observation",
    "Calculate distances and select the three nearest neighbors",
    "Predict through uniform neighbor voting",
  ],
];

const colors = {
  live: "#85546b", die: "#b68b59", ink: "#54283c",
};

const px = x => 44 + (x + 3) * 65;
const py = y => 240 - (y + 2.5) * 42;
const fmt = n => n.toFixed(3);
const label = p => p >= 0.5 ? "DIE (1)" : "LIVE (0)";

function Metrics({ values }) {
  return (
    <div className="algorithm-demo-metrics">
      {Object.entries(values).map(([name, value]) => (
        <div key={name}>
          <small>{name}</small>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}

function SplitLine({ tree }) {
  return tree.feature === 0 ? (
    <line x1={px(tree.threshold)} x2={px(tree.threshold)}
      y1="30" y2="240" stroke={colors.ink}
      strokeWidth="3" strokeDasharray="5 4" />
  ) : (
    <line x1="44" x2="434"
      y1={py(tree.threshold)} y2={py(tree.threshold)}
      stroke={colors.ink} strokeWidth="3"
      strokeDasharray="5 4" />
  );
}

function Plot({
  children, rows = records, showQuery = false,
  curve = null,
}) {
  return (
    <svg viewBox="0 0 470 280"
      role="img" aria-label="Synthetic learning visualization">
      <rect x="44" y="30" width="390" height="210"
        fill="#f7f3ef" rx="5" />

      {[-3, -2, -1, 0, 1, 2, 3].map(x => (
        <g key={x}>
          <line x1={px(x)} x2={px(x)}
            y1="30" y2="240" stroke="#e5dcd6" />
          <text x={px(x)} y="256"
            textAnchor="middle" fontSize="11">{x}</text>
        </g>
      ))}

      {children}

      {rows.map(([x, y, c], i) => (
        <circle key={i} cx={px(x)}
          cy={curve ? 240 - c * 210 : py(y)}
          r="6" fill={c ? colors.die : colors.live}
          stroke="white" />
      ))}

      {curve && (
        <polyline fill="none" stroke={colors.ink}
          strokeWidth="3"
          points={Array.from({ length: 101 }, (_, i) => {
            const x = -3 + i * 0.06;
            return `${px(x)},${240 - curve(x) * 210}`;
          }).join(" ")} />
      )}

      {showQuery && (
        <circle cx={px(query[0])}
          cy={curve ? 240 - curve(query[0]) * 210 : py(query[1])}
          r="8" fill={colors.ink} stroke="white"
          strokeWidth="2" />
      )}

      <path d="M44 30V240H434"
        stroke={colors.ink} fill="none" />

      <text x="240" y="275" textAnchor="middle"
        fontSize="11">Feature X1</text>

      <text x="14" y="135" textAnchor="middle"
        transform="rotate(-90 14 135)" fontSize="11">
        {curve ? "Sigmoid score" : "Feature X2"}
      </text>

      {curve && [0, 0.5, 1].map(p => (
        <text key={p} x="38" y={244 - p * 210}
          fontSize="10" textAnchor="end">{p}</text>
      ))}
    </svg>
  );
}

function LogisticAnimation({ step }) {
  const iterations = [0, 1, 15, 80][step];
  const result = logistic(iterations);

  return (
    <>
      <Plot curve={result.predict} showQuery={step === 3}>
        {step === 3 && (
          <line x1="44" x2="434" y1="135" y2="135"
            stroke={colors.die} strokeDasharray="5 4" />
        )}
      </Plot>

      <Metrics values={{
        Iterations: iterations,
        Weight: fmt(result.weight),
        Bias: fmt(result.bias),
        "Log loss": fmt(result.loss),
        ...(step === 3 ? {
          Score: fmt(result.score),
          Prediction: label(result.score),
        } : {}),
      }} />
    </>
  );
}

function TreeAnimation({ step }) {
  const candidates = splits(records);
  const tree = step === 1
    ? candidates[candidates.length - 1]
    : candidates[0];

  return (
    <>
      <Plot showQuery={step === 3}>
        {step >= 1 && <SplitLine tree={tree} />}
      </Plot>

      <Metrics values={{
        "Root Gini": fmt(gini(records)),
        ...(step >= 1 ? {
          "Split threshold": fmt(tree.threshold),
          Feature: `X${tree.feature + 1}`,
          "Weighted Gini": fmt(tree.impurity),
        } : {}),
        ...(step >= 2 ? {
          "Left node": tree.left.length,
          "Right node": tree.right.length,
        } : {}),
        ...(step === 3 ? {
          "Leaf score": fmt(tree.score),
          Prediction: label(tree.score),
        } : {}),
      }} />
    </>
  );
}

function ForestAnimation({ step }) {
  const result = forest();

  return (
    <>
      <div className="algorithm-forest-grid">
        {result.trees.map((tree, i) => (
          <article key={i}>
            <strong>Tree {i + 1}</strong>

            <Plot rows={tree.rows} showQuery={step >= 2}>
              {step >= 1 && <SplitLine tree={tree} />}
            </Plot>

            <small>{tree.rows.length} sampled records</small>

            {step >= 2 && (
              <strong>Score: {fmt(tree.score)}</strong>
            )}
          </article>
        ))}
      </div>

      {step >= 2 && (
        <Metrics values={{
          "Mean ensemble score": fmt(result.score),
          ...(step === 3 ? {
            Prediction: label(result.score),
          } : {}),
        }} />
      )}

      <small>
        Three simplified trees with fixed bootstrap samples.
      </small>
    </>
  );
}

function SVMAnimation({ step }) {
  const score = kernelScore(query);

  return (
    <>
      <Plot showQuery={step === 3}>
        {step >= 2 && Array.from(
          { length: 24 * 16 }, (_, i) => {
            const x = -3 + (i % 24 + 0.5) * 0.25;
            const y = -2.5 +
              (Math.floor(i / 24) + 0.5) * 0.3125;

            return (
              <rect key={i}
                x={px(x) - 8.125}
                y={py(y) - 6.5625}
                width="16.25" height="13.125"
                opacity=".20"
                fill={kernelScore([x, y]) >= 0
                  ? colors.die : colors.live} />
            );
          }
        )}

        {step >= 1 && supports.map(([x, y], i) => (
          <circle key={i} cx={px(x)} cy={py(y)}
            r="13" fill="none" stroke={colors.ink}
            strokeDasharray="4 3" />
        ))}
      </Plot>

      <Metrics values={{
        Gamma: 0.8,
        ...(step === 3 ? {
          "Decision score": fmt(score),
          Prediction: score >= 0 ? "DIE (1)" : "LIVE (0)",
        } : {}),
      }} />

      <small>
        Illustrative RBF function with fixed coefficients.
        This is not a fitted SVM.
      </small>
    </>
  );
}

function KNNAnimation({ step }) {
  const nearest = neighbors(3);
  const score = rate(nearest.map(item => item.row));

  return (
    <>
      <Plot showQuery={step >= 1}>
        {step >= 2 && nearest.map(({ row }, i) => (
          <g key={i}>
            <line x1={px(query[0])} y1={py(query[1])}
              x2={px(row[0])} y2={py(row[1])}
              stroke={colors.ink} strokeWidth="2" />
            <circle cx={px(row[0])} cy={py(row[1])}
              r="12" fill="none" stroke={colors.ink} />
          </g>
        ))}
      </Plot>

      {step >= 2 && (
        <Metrics values={Object.fromEntries(
          nearest.map(({ row, distance }, i) => [
            `Neighbor ${i + 1}: ${row[2] ? "DIE" : "LIVE"}`,
            fmt(distance),
          ])
        )} />
      )}

      {step === 3 && (
        <Metrics values={{
          "Positive votes": `${Math.round(score * 3)} / 3`,
          Prediction: label(score),
        }} />
      )}
    </>
  );
}

const animations = [
  LogisticAnimation, TreeAnimation, ForestAnimation,
  SVMAnimation, KNNAnimation,
];

export function AlgorithmLearningLab() {
  const [model, setModel] = useState(0);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1500);

  const running = playing && step < 3;
  const Animation = animations[model];

  useEffect(() => {
    if (!running) return;

    const timer = setTimeout(
      () => setStep(s => Math.min(3, s + 1)),
      speed
    );

    return () => clearTimeout(timer);
  }, [step, running, speed]);

  function seek(next) {
    setPlaying(false);
    setStep(next);
  }

  return (
    <section className="panel algorithm-learning-lab">
      <p className="eyebrow">Interactive learning laboratory</p>
      <h2>How do algorithms learn?</h2>
      <p>Five mechanisms demonstrated with synthetic data.</p>

      <div className="algorithm-demo-tabs">
        {names.map((name, i) => (
          <button key={name} type="button"
            aria-pressed={model === i}
            className={model === i ? "active" : ""}
            onClick={() => { setModel(i); seek(0); }}>
            {name}
          </button>
        ))}
      </div>

      <div className="algorithm-demo-heading">
        <h3>{names[model]}</h3>
        <span>Step {step + 1} of 4</span>
      </div>

      <Animation step={step} />

      <div className="algorithm-demo-legend">
        <span>● LIVE (0)</span>
        <span>● DIE (1)</span>
      </div>

      <div className="algorithm-demo-explanation">
        <strong>{lessons[model][step]}</strong>
      </div>

      <div className="algorithm-demo-controls">
        <button type="button" onClick={() => seek(0)}>
          Reset
        </button>
        <button type="button" disabled={step === 0}
          onClick={() => seek(step - 1)}>Previous</button>
        <button type="button" className="active"
          onClick={() => {
            if (running) setPlaying(false);
            else {
              if (step === 3) setStep(0);
              setPlaying(true);
            }
          }}>
          {running ? "Pause" : "Play"}
        </button>
        <button type="button" disabled={step === 3}
          onClick={() => seek(step + 1)}>Next</button>

        <select aria-label="Playback speed" value={speed}
          onChange={e => setSpeed(Number(e.target.value))}>
          <option value={2400}>Slow</option>
          <option value={1500}>Normal</option>
          <option value={650}>Fast</option>
        </select>
      </div>

      <small>
        Educational demonstration only. These synthetic
        examples do not reproduce official training results.
      </small>
    </section>
  );
}
