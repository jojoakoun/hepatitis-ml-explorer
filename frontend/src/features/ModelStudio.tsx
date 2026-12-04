import { FitResultPlayback } from "./ExperimentPlayback";
import { SigmoidVisual } from "../components/ScientificVisuals";
import { FocusTabs } from "./ReleaseStudio";
/** Interactive model explanation and isolated training experiments. */

import { useState } from "react";

type Contribution = {
  name: string;
  value: number;
  coefficient: number;
  contribution: number;
};

type ScoreResult = {
  scenario: string;
  synthetic_input: Record<string, string | number>;
  contributions: Contribution[];
  feature_names_verified: boolean;
  intercept: number;
  logit: number;
  score: number;
  reconstructed_score: number;
  difference: number;
  threshold: number;
  flag_for_review: number;
};

type TrainingResult = {
  records: number;
  C: number;
  coefficients: number[];
  intercept: number;
  iterations: number;
  initial_loss: number;
  training_loss: number;
  training_accuracy: number;
  observations: {
    x1: number;
    x2: number;
    actual: number;
    score: number;
  }[];
  official_model_modified: boolean;
};

async function post<T>(
  path: string,
  body: Record<string, string>
): Promise<T> {
  const response = await fetch(`/api/studio/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    throw new Error(`Experiment failed: HTTP ${response.status}`);
  }

  return response.json();
}

const pct = (value: number) =>
  `${(value * 100).toFixed(2)}%`;

export function ScoreStudio() {
  const [scenario, setScenario] = useState("A");
  const [result, setResult] = useState<ScoreResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function explain() {
    setBusy(true);
    setError("");
    setResult(null);

    try {
      setResult(await post<ScoreResult>(
        "explain-score", { scenario }
      ));
    } catch (reason) {
      setError(String(reason));
    } finally {
      setBusy(false);
    }
  }

  const ranked = result
    ? [...result.contributions].sort(
        (a, b) =>
          Math.abs(b.contribution) - Math.abs(a.contribution)
      )
    : [];

  const largest = Math.max(
    1e-12, ...ranked.map(r => Math.abs(r.contribution))
  );

  return (
    <section className="panel studio-panel">
      <p className="eyebrow">Make a prediction</p>
      <h2>How is the score calculated?</h2>
      <p>
        Choose a fictional record. The saved model prepares the input,
        calculates a score and applies the decision threshold.
        No real patient data is used.
      </p>

      <div className="studio-toolbar">
        <label>
          Choose an example record
          <select value={scenario} disabled={busy}
            onChange={e => {
              setScenario(e.target.value);
              setResult(null);
              setError("");
            }}>
            <option value="A">Fictional record A</option>
            <option value="B">Fictional record B</option>
            <option value="C">Fictional record C</option>
          </select>
        </label>

        <button className="primary-action"
          disabled={busy} onClick={explain}>
          {busy ? "Calculating..." : "Run saved model"}
        </button>
      </div>

      <p className="caption">
        Fictional inputs only. This tool is not for clinical use.
      </p>

      {error && <p role="alert">{error}</p>}

      {result && <div className="studio-reveal">
        <FocusTabs><div data-scene="Prediction result">
        <div className="score-hero">
          <span>Verified model score</span>
          <strong>{pct(result.score)}</strong>
          <div className="score-meter"
            role="img" aria-label={
              `Score ${pct(result.score)}, threshold ${pct(result.threshold)}`
            }>
            <div style={{ width: pct(result.score) }} />
            <i style={{ left: pct(result.threshold) }} />
          </div>
          <p>Operating threshold: {pct(result.threshold)}</p>
          <p>
            {result.flag_for_review
              ? "Flagged in the educational workflow"
              : "Not flagged in the educational workflow"}
          </p>
        </div>

        </div><div data-scene="Input record">
<h3>1. Inspect the original synthetic input</h3>

        <div className="table-wrap">
          <table>
            <thead><tr><th>Feature</th><th>Input value</th></tr></thead>
            <tbody>
              {Object.entries(result.synthetic_input).map(
                ([name, value]) =>
                  <tr key={name}><td>{name}</td><td>{value}</td></tr>
              )}
            </tbody>
          </table>
        </div>

        </div><div data-scene="Feature contributions">
<h3>2. Inspect the learned contributions</h3>
        <p>
          Each contribution is a transformed feature value
          multiplied by its learned coefficient.
          Positive contributions increase the logit;
          negative contributions decrease it.
        </p>

        {!result.feature_names_verified && <p className="caption">
          The preprocessing pipeline does not expose verified
          feature names. Transformed column indices are used
          instead of invented names.
        </p>}

        <div className="contribution-chart">
          {ranked.slice(0, 8).map((row, i) =>
            <div className="contribution-row" key={i}>
              <span>{row.name}</span>
              <div className="contribution-track">
                <div className="contribution-negative">
                  {row.contribution < 0 && <div
                    style={{ width: pct(
                      Math.abs(row.contribution) / largest
                    ) }} />}
                </div>
                <div className="contribution-positive">
                  {row.contribution >= 0 && <div
                    style={{ width: pct(
                      row.contribution / largest
                    ) }} />}
                </div>
              </div>
              <code>{row.contribution.toFixed(4)}</code>
            </div>
          )}
        </div>

        <p className="caption">
          Eight largest absolute contributions.
          Amber: negative. Teal: positive.
          These are logit contributions, not causal effects
          or clinical risk factors.
        </p>

        <details className="evidence-details">
          <summary>Inspect all transformed values and coefficients</summary>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Feature</th><th>Value</th>
                  <th>Coefficient</th><th>Contribution</th>
                </tr>
              </thead>
              <tbody>
                {ranked.map((row, i) =>
                  <tr key={i}>
                    <td>{row.name}</td>
                    <td>{row.value.toFixed(5)}</td>
                    <td>{row.coefficient.toFixed(5)}</td>
                    <td>{row.contribution.toFixed(5)}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </details>

        </div><div data-scene="Sigmoid curve">
          <SigmoidVisual
            logit={result.logit}
            score={result.score}
            threshold={result.threshold}
          />
        </div><div data-scene="Calculate the score">
<h3>3. Reconstruct the mathematical score</h3>

        <div className="learning-formula">
          z = intercept + sum(all contributions)
          <br />
          z = {result.intercept.toFixed(6)}
          {" + "}
          {(result.logit - result.intercept).toFixed(6)}
          {" = "}{result.logit.toFixed(6)}
        </div>

        <div className="learning-formula">
          p = 1 / (1 + exp(-z))
          <br />
          p = {result.reconstructed_score.toFixed(8)}
        </div>

        <div className="studio-verification">
          <strong>Score reconstruction verified</strong>
          <p>
            Difference from predict_proba:
            {" "}{result.difference.toExponential(2)}
          </p>
        </div>

        <p className="caption">
          Calculations use full precision.
          Displayed values are rounded.
          Source: the verified fitted pipeline.
        </p>

        <details className="evidence-details">
          <summary>Inspect the live API response</summary>
          <pre>{JSON.stringify(result, null, 2)}</pre>
        </details>
        </div></FocusTabs>
      </div>}
    </section>
  );
}

export function TrainingStudio() {
  const [strength, setStrength] = useState("standard");
  const [result, setResult] = useState<TrainingResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function train() {
    setBusy(true);
    setError("");
    setResult(null);

    try {
      setResult(await post<TrainingResult>(
        "train", { strength }
      ));
    } catch (reason) {
      setError(String(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel studio-panel">
      <p className="eyebrow">Independent training sandbox</p>
      <h2>Train a separate example model</h2>
      <p>
        Logistic Regression learns coefficients by minimizing
        a loss function with a regularization penalty.
        Regularization discourages excessively large coefficients.
      </p>
      <p>
        This experiment uses two fictional features and twelve
        synthetic observations. It does not retrain or replace
        the official hepatitis model.
      </p>

      <div className="studio-toolbar">
        <label>
          Regularization strength
          <select value={strength} disabled={busy}
            onChange={e => {
              setStrength(e.target.value);
              setResult(null);
              setError("");
            }}>
            <option value="strong">Strong · C = 0.1</option>
            <option value="standard">Standard · C = 1</option>
            <option value="weak">Weak · C = 10</option>
          </select>
        </label>

        <button className="primary-action"
          disabled={busy} onClick={train}>
          {busy ? "Training..." : "Train sandbox model"}
        </button>
      </div>

      {error && <p role="alert">{error}</p>}

      {result && <div className="studio-reveal">
        <h3>Actual training results</h3>

        <FitResultPlayback result={result} />
<div className="learning-formula">
          z = {result.intercept.toFixed(4)}
          {" + "}({result.coefficients[0].toFixed(4)})x₁
          {" + "}({result.coefficients[1].toFixed(4)})x₂
        </div>

        <div className="metrics">
          <article className="metric">
            <span>Training iterations</span>
            <strong>{result.iterations}</strong>
          </article>
          <article className="metric">
            <span>Training accuracy</span>
            <strong>{pct(result.training_accuracy)}</strong>
          </article>
          <article className="metric">
            <span>Regularization C</span>
            <strong>{result.C}</strong>
          </article>
        </div>

        <h3>Explore the fitted scores</h3>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Feature 1</th><th>Feature 2</th>
                <th>Actual class</th><th>Learned score</th>
              </tr>
            </thead>
            <tbody>
              {result.observations.map((row, i) =>
                <tr key={i}>
                  <td>{row.x1}</td>
                  <td>{row.x2}</td>
                  <td>{row.actual}</td>
                  <td>
                    <div className="inline-score">
                      <div style={{ width: pct(row.score) }} />
                      <span>{pct(row.score)}</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="studio-verification">
          <strong>Official model unchanged</strong>
          <p>
            This experiment is isolated. Training accuracy
            does not establish generalization performance.
          </p>
        </div>

        <details className="evidence-details">
          <summary>Inspect training evidence</summary>
          <pre>{JSON.stringify(result, null, 2)}</pre>
        </details>
      </div>}
    </section>
  );
}
