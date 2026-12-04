import { CandidateChart } from "./CompactScience";
import { SceneDeck, EditorialPhoto } from "../components/PresentationStudio";
/** Narrative model comparisons and educational monitoring examples. */

import { useState } from "react";
import type { Evidence } from "../services/api";
import candidateEvidence from "../evidence/candidate-evidence.json";
import dataset from "../evidence/dataset-summary.json";

const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

const modelDescriptions: Record<string, string> = {
  "Logistic Regression":
    "Learns weighted feature combinations and produces scores.",
  "Decision Tree":
    "Learns a hierarchy of decision rules.",
  "Random Forest":
    "Combines multiple trees to capture nonlinear patterns.",
  "SVM (RBF)":
    "Learns a flexible nonlinear decision boundary.",
  "KNN":
    "Predicts outcomes using nearby training observations."
};

export function DataSnapshot() {
  const missingRate = dataset.missing_values /
    (dataset.records * dataset.features);

  return (
    <section className="panel">
      <p className="eyebrow">Understand the data</p>
      <h2>Why is this dataset challenging?</h2>

      <h3>Class distribution</h3>

      <div className="research-distribution">
        <div style={{
          width: pct(dataset.negative / dataset.records)
        }}>
          LIVE · {dataset.negative}
        </div>
        <div style={{
          width: pct(dataset.positive / dataset.records)
        }}>
          DIE · {dataset.positive}
        </div>
      </div>

      <p>
        Most observations belong to LIVE. Accuracy alone
        can therefore hide poor detection of DIE outcomes.
      </p>

      <h3>Missing feature values</h3>

      <div className="research-track">
        <div className="research-fill warning-fill"
          style={{ width: pct(missingRate) }} />
      </div>

      <p className="learning-formula">
        {dataset.missing_values} / (
        {dataset.records} × {dataset.features})
        {" = "}{pct(missingRate)}
      </p>

      <p>
        Missing values motivate preprocessing before model fitting.
        Imputation parameters must be learned from training data,
        not held-out evaluation records.
      </p>

      <p className="caption">
        Source: aggregate dataset inspection.
      </p>
    </section>
  );
}

export function BaselineStory({ evidence }: {
  evidence: Evidence;
}) {
  const [metric, setMetric] = useState<
    "Mean F1" | "Mean Recall"
  >("Mean F1");

  const rows = evidence.cv_comparison.filter(
    row => row.Type.toLowerCase() === "no-skill baseline"
  );

  const explanations: Record<string, string> = {
    "Majority LIVE": "Predict every observation as LIVE.",
    "Random stratified":
      "Generate random predictions using class proportions.",
    "Always DIE": "Predict every observation as DIE."
  };

  return (
    <section className="panel">
      <p className="eyebrow">01 · Establish a reference</p>
      <h2>What happens without machine learning?</h2>
      <p>
        Before training sophisticated classifiers, we need
        simple comparison strategies. A useful model must
        demonstrate improvement over these reference rules.
      </p>

      <div className="metrics">
        <article className="metric">
          <span>Always LIVE accuracy on full dataset</span>
          <strong>{pct(dataset.negative / dataset.records)}</strong>
        </article>
        <article className="metric">
          <span>Actual positive cases captured</span>
          <strong>0 / {dataset.positive}</strong>
        </article>
      </div>

      <p className="learning-formula">
        Accuracy = {dataset.negative} / {dataset.records}
        {" = "}{pct(dataset.negative / dataset.records)}
      </p>

      <p>
        The majority rule appears accurate, yet misses every
        positive outcome. This is why F1 and recall matter.
      </p>

      <label className="research-label">
        Compare baseline metric
        <select value={metric} onChange={event =>
          setMetric(event.target.value as typeof metric)
        }>
          <option>Mean F1</option>
          <option>Mean Recall</option>
        </select>
      </label>

      {rows.map(row =>
        <div className="research-bar-row" key={row.Strategy}>
          <div className="range-label">
            <strong>{row.Strategy}</strong>
            <strong>{pct(row[metric])}</strong>
          </div>
          <div className="research-track">
            <div className="research-fill baseline-fill"
              style={{ width: pct(row[metric]) }} />
          </div>
          <p className="caption">
            {explanations[row.Strategy] ?? row.Type}
          </p>
        </div>
      )}

      <p>
        Always DIE captures every positive case but flags
        every observation, exceeding the review capacity.
        Machine learning must offer a better trade-off.
      </p>

      <details className="evidence-details">
        <summary>Inspect baseline evidence</summary>
        <pre>{JSON.stringify(rows, null, 2)}</pre>
      </details>

      <p className="caption">
        Source: Step 33, training cross-validation.
        The full-dataset accuracy example is descriptive,
        not a cross-validation result.
      </p>
    </section>
  );
}

export function CandidateComparison({
    evidence, section = "all"
  }: {
    evidence: Evidence;
    section?: "all" | "algorithms" | "charts" | "selection";
  }) {
  const baseline = Math.max(
    ...evidence.cv_comparison
      .filter(row => row.Type.toLowerCase() === "no-skill baseline")
      .map(row => row["Mean F1"])
  );

  const tunedByName = new Map(
    candidateEvidence.tuned.map(row => [row.model, row])
  );

  return (
<section className="panel">
<>
    {(section === "all" || section === "algorithms") && (
    <div data-scene="Candidate algorithms">
      <div className="research-photo"><div className="editorial-copy">
        <p className="eyebrow">02 · Introduce learning</p>
        <h2>Can a trained model outperform simple rules?</h2>
        <p>
          Five algorithms. Shared training folds.
          One primary model-selection metric.
        </p>
      </div>
                <EditorialPhoto
                  file="studio-analysis.jpg"
                  alt="Computer screen displaying data analysis"
                  credit="Nataliya Vaitkevich / Pexels"
                  href="https://www.pexels.com/photo/a-notebook-beside-a-laptop-with-graphs-6120209/"
                />
                </div>

      <div className="candidate-cards">
        {Object.entries(modelDescriptions).map(([name, text]) =>
          <article key={name}>
            <h3>{name}</h3>
            <p>{text}</p>
          </article>
        )}
      </div>

</div>
  )}
{(section === "all" || section === "charts") && (
    <div data-scene="Comparison charts">
      <h2>03 · Compare and tune the candidates</h2>

      <p>
        The initial comparison uses default settings.
        GridSearchCV then evaluates alternative
        hyperparameters using training cross-validation.
      </p>

      <CandidateChart />

</div>
  )}
{(section === "all" || section === "selection") && (
    <div data-scene="Selection evidence">
      <h3>Why Logistic Regression was selected</h3>
      <p>
        F1 measures the balance between finding positive
        outcomes and avoiding unnecessary flags.
        The strongest simple rule always predicts DIE.
        Logistic Regression achieved a higher mean F1.
      </p>

      <div className="metrics">
        <article className="metric">
          <span>Best F1 without machine learning</span>
          <strong>{baseline.toFixed(4)}</strong>
        </article>
        <article className="metric">
          <span>Logistic Regression mean CV F1</span>
          <strong>{
            tunedByName.get("Logistic Regression")!.f1.toFixed(4)
          }</strong>
        </article>
        <article className="metric">
          <span>Absolute improvement in F1</span>
          <strong>{
            ((tunedByName.get("Logistic Regression")!.f1
              - baseline) * 100).toFixed(2)
          } pts</strong>
        </article>
      </div>


      <div className="compact-reading">
        <strong>Interpretation</strong>
        <p>
          The improvement is an absolute difference in F1,
          expressed in percentage points. It is not accuracy.
          Logistic Regression achieved the highest tuned
          mean F1, but other models can lead on other metrics.
        </p>
      </div>

<details className="evidence-details">
        <summary>Inspect full tuned model comparison</summary>
        <p>
          F1 balances precision and recall. Higher is better.
          F1 SD measures variation across folds.
          The train-CV gap helps identify possible overfitting.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Model</th><th>F1</th><th>F1 SD</th>
                <th>Recall</th><th>Precision</th>
                <th>AP</th><th>ROC-AUC</th>
                <th>Train-CV gap</th>
              </tr>
            </thead>
            <tbody>
              {candidateEvidence.tuned.map(row =>
                <tr key={row.model}>
                  <td>{row.model}</td>
                  <td>{row.f1.toFixed(4)}</td>
                  <td>{row.sd.toFixed(4)}</td>
                  <td>{row.recall.toFixed(4)}</td>
                  <td>{row.precision.toFixed(4)}</td>
                  <td>{row.average_precision.toFixed(4)}</td>
                  <td>{row.roc_auc.toFixed(4)}</td>
                  <td>{row.train_cv_gap.toFixed(4)}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </details>

      <details className="evidence-details">
        <summary>Inspect original notebook export</summary>
        <pre>{JSON.stringify(candidateEvidence, null, 2)}</pre>
      </details>

      <p className="caption">
        Source: saved notebook outputs, Steps 35 and 36.
        Training cross-validation only. Not independent
        test performance. Values retain notebook rounding.
      </p>
</div>
  )}
  </>
</section>
  );
}

export function DriftStory({ capacity }: {
  capacity: number;
}) {
  const [mode, setMode] = useState("data");
  const [shift, setShift] = useState(1.5);

  const dataMode = mode === "data";

  function curve(offset: number) {
    return Array.from({ length: 121 }, (_, i) => {
      const x = -5 + i / 12;
      const y = dataMode
        ? Math.exp(-((x - offset) ** 2) / 2)
        : 1 / (1 + Math.exp(-(x - offset)));

      return `${i ? "L" : "M"}${45 + i * 4.25} ${230 - y * 190}`;
    }).join(" ");
  }

  return (
    <section className="panel">
      <p className="eyebrow">Post-deployment monitoring</p>
      <h2>What happens when the world changes?</h2>
      <p>
        A model learned from historical observations may
        become unreliable when inputs or their relationship
        with outcomes changes.
      </p>

      <p className="caption">
        Synthetic learning examples. No actual production
        drift has been measured.
      </p>

      <div className="controls">
        <button aria-pressed={dataMode}
          onClick={() => setMode("data")}>Data drift</button>
        <button aria-pressed={!dataMode}
          onClick={() => setMode("concept")}>Concept drift</button>
      </div>

      <h3>{
        dataMode ? "Changes in P(X)" : "Changes in P(Y | X)"
      }</h3>

      <p>{
        dataMode
          ? "The distribution of incoming features changes."
          : "The relationship between inputs and outcomes changes."
      }</p>

      <label className="range-label">
        Illustrative shift
        <strong>{shift.toFixed(1)}</strong>
        <input type="range" min="0" max="3" step=".1"
          value={shift} onChange={e =>
            setShift(Number(e.target.value))
          } />
      </label>

      <svg className="learning-graph drift-graph"
        viewBox="0 0 600 280" role="img"
        aria-label={dataMode
          ? "Reference and shifted input distributions"
          : "Reference and changed conditional probabilities"}>
        {[0, .25, .5, .75, 1].map(tick =>
          <g key={tick}>
            <line x1="45" x2="555"
              y1={230 - tick * 190}
              y2={230 - tick * 190} stroke="#e2e8f0" />
            <text x="36" y={234 - tick * 190}
              fontSize="11" textAnchor="end">
              {tick.toFixed(2)}
            </text>
          </g>
        )}
        <path d="M45 40 V230 H555"
          fill="none" stroke="#94a3b8" />
        <path d={curve(0)}
          stroke="#24634f" strokeWidth="3" fill="none" />
        <path d={curve(shift)}
          stroke="#a45b35" strokeWidth="3"
          strokeDasharray="7 4" fill="none" />
        <text x="300" y="263" fontSize="13"
          textAnchor="middle">Input feature X</text>
        <text x="12" y="135" fontSize="11"
          textAnchor="middle" transform="rotate(-90 12 135)">
          {dataMode ? "Relative density" : "P(Y = 1 | X)"}
        </text>
      </svg>

      <p className="caption">
        Solid teal: reference. Dashed amber: changed conditions.
      </p>

      <button onClick={() => setShift(0)}>
        Restore reference conditions
      </button>

      <h3>Proposed monitoring plan</h3>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Indicator</th><th>Response</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>Missing or invalid inputs</td>
              <td>Investigate input quality.</td>
            </tr>
            <tr>
              <td>Data drift</td>
              <td>Compare incoming and reference distributions.</td>
            </tr>
            <tr>
              <td>Concept drift</td>
              <td>Investigate using reliable outcome labels.</td>
            </tr>
            <tr>
              <td>Recall below 75%</td>
              <td>Reassess performance when labels are available.</td>
            </tr>
            <tr>
              <td>Flag rate above {pct(capacity)}</td>
              <td>Review the operating policy.</td>
            </tr>
            <tr>
              <td>Calibration deterioration</td>
              <td>Reassess probability reliability.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p>
        Retraining requires investigation and fresh validation.
        A drift signal alone does not authorize automatic
        replacement of the official model.
      </p>

      <div className="notice warning">
        Monitoring is a proposed educational operating plan,
        not a functioning clinical surveillance service.
      </div>
    </section>
  );
}
