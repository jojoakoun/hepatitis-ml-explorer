import { useState } from "react";
import evidence from "../evidence/what-if-ranges.json";
import "../styles/what-if-prediction.css";

const ranges = evidence.ranges;
const names = Object.keys(ranges);

const localMode = import.meta.env.DEV &&
  ["localhost", "127.0.0.1", "[::1]"].includes(
    window.location.hostname
  );

const percent = value => `${(value * 100).toFixed(2)}%`;

/** Validate a numerical value against observed dataset bounds. */
function validValue(name, value) {
  const bounds = ranges[name];

  return value !== "" &&
    value != null &&
    Number.isFinite(Number(value)) &&
    Number(value) >= bounds.min &&
    Number(value) <= bounds.max;
}

async function post(path, payload) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`API error: HTTP ${response.status}`);
  }

  return response.json();
}

/** Score the exact submitted record using the saved model. */
async function calculate(record) {
  const row = { ...record };

  for (const name of names) {
    if (!validValue(name, row[name])) {
      throw new Error(`Outside dataset range: ${name}`);
    }

    row[name] = Number(row[name]);
  }

  const data = await post("/api/lab/what-if", {
    rows: [row],
  });

  const prediction = data.predictions?.[0];
  const score = prediction?.score;
  const threshold = data.operating_threshold;
  const flag = prediction?.flag_for_review;

  if (
    data.clinical_use_allowed !== false ||
    !Number.isFinite(score) ||
    !Number.isFinite(threshold) ||
    score < 0 || score > 1 ||
    threshold < 0 || threshold > 1 ||
    flag !== Number(score >= threshold)
  ) {
    throw new Error("Invalid prediction response.");
  }

  return { score, threshold, flag, input: row };
}

export function WhatIfPredictionLab() {
  const [scenario, setScenario] = useState("A");
  const [reference, setReference] = useState(null);
  const [record, setRecord] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const valid = record &&
    names.every(name => validValue(name, record[name]));

  const changed = reference && record &&
    names.filter(name =>
      String(record[name]) !==
      String(reference.input[name])
    ).length;

  async function loadExample() {
    setBusy(true);
    setError("");
    setRecord(null);
    setReference(null);
    setResult(null);

    try {
      const data = await post("/api/studio/explain-score", {
        scenario,
      });

      const input = { ...data.synthetic_input };

      if (Object.keys(input).length !== 19) {
        throw new Error("Expected 19 original features.");
      }

      for (const name of names) {
        input[name] = validValue(name, input[name])
          ? Number(input[name])
          : ranges[name].median;
      }

      const baseline = await calculate(input);

      setReference(baseline);
      setRecord({ ...baseline.input });
      setResult(baseline);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  function update(name, value) {
    setRecord(current => ({
      ...current,
      [name]: value,
    }));

    setResult(null);
    setError("");
  }

  async function run(next) {
    setBusy(true);
    setError("");
    setResult(null);

    try {
      setResult(await calculate(next));
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  function testClass(target) {
    const next = {
      ...reference.input,
      ...evidence.verified_examples[scenario][target],
    };

    setRecord(next);
    run(next);
  }

  /** Restore the original input and its verified score. */
  function reset() {
    if (!reference) return;

    setRecord({ ...reference.input });
    setResult(reference);
    setError("");
  }

  return (
    <section className="panel what-if-lab">
      <p className="eyebrow">Interactive model inference</p>
      <h2>Change the inputs. Observe the prediction.</h2>

      <p>
        Modify five numerical features while holding the
        remaining fourteen features constant.
      </p>

      {!localMode ? (
        <div className="what-if-note">
          Editable inputs are available in the local educational
          sandbox. Use the controlled prediction examples online.
        </div>
      ) : (
        <>
          <div className="what-if-toolbar">
            <label>
              Reference scenario
              <select value={scenario} disabled={busy}
                onChange={event => {
                  setScenario(event.target.value);
                  setReference(null);
                  setRecord(null);
                  setResult(null);
                  setError("");
                }}>
                <option value="A">Fictional record A</option>
                <option value="B">Fictional record B</option>
                <option value="C">Fictional record C</option>
              </select>
            </label>

            <button type="button" disabled={busy}
              className="primary-action"
              onClick={loadExample}>
              Load example
            </button>
          </div>

          {record && reference && (
            <>
              <div className="what-if-fields">
                {names.map(name => {
                  const bounds = ranges[name];
                  const value = record[name];
                  const validField = validValue(name, value);

                  return (
                    <div key={name} className="what-if-field">
                      <label htmlFor={`what-if-${name}`}>
                        {bounds.label}
                      </label>

                      <input id={`what-if-${name}`}
                        type="number"
                        min={bounds.min}
                        max={bounds.max}
                        step="any"
                        value={value}
                        disabled={busy}
                        aria-invalid={!validField}
                        onChange={event =>
                          update(name, event.target.value)
                        } />

                      <input type="range"
                        aria-label={`${bounds.label} slider`}
                        min={bounds.min}
                        max={bounds.max}
                        step={["albumin", "bilirubin"].includes(name)
                          ? 0.1 : 1}
                        value={validField ? value : bounds.median}
                        disabled={busy}
                        onChange={event =>
                          update(name, event.target.value)
                        } />

                      <div className="what-if-limits">
                        <span>Min: {bounds.min}</span>
                        <span>Max: {bounds.max}</span>
                      </div>

                      <small>
                        Reference: {reference.input[name]}
                      </small>

                      {!validField && (
                        <small role="alert">
                          Value outside the observed range.
                        </small>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="what-if-note">
                <strong>{changed} of 5 features modified</strong>
                <p>
                  Reference score: {percent(reference.score)}
                </p>
                {!result && !busy && (
                  <p>Inputs changed. Run prediction to update the result.</p>
                )}
              </div>

              <div className="what-if-toolbar">
                <button type="button" className="primary-action"
                  disabled={!valid || busy}
                  onClick={() => run(record)}>
                  {busy ? "Calculating..." : "Run prediction"}
                </button>

                <button type="button" disabled={busy}
                  onClick={() => testClass("live")}>
                  Test LIVE
                </button>

                <button type="button" disabled={busy}
                  onClick={() => testClass("die")}>
                  Test DIE
                </button>

                <button type="button" disabled={busy}
                  onClick={reset}>
                  Reset values
                </button>
              </div>

              <small>
                Test buttons use verified synthetic boundary
                combinations, not real patient records.
              </small>
            </>
          )}

          {error && <p role="alert">{error}</p>}

          {result && (
            <div className="what-if-result" aria-live="polite">
              <p>Predicted dataset class</p>

              <strong className="what-if-class">
                {result.flag ? "DIE (1)" : "LIVE (0)"}
              </strong>

              <div className="what-if-metrics">
                <div>
                  <small>Model score</small>
                  <strong>{percent(result.score)}</strong>
                </div>

                <div>
                  <small>Decision threshold</small>
                  <strong>{percent(result.threshold)}</strong>
                </div>

                <div>
                  <small>Change from reference</small>
                  <strong>
                    {((result.score - reference.score) * 100)
                      .toFixed(4)} pp
                  </strong>
                </div>
              </div>

              <div className="what-if-meter"
                role="img"
                aria-label={`Score ${percent(result.score)}, threshold ${percent(result.threshold)}`}>
                <div style={{ width: percent(result.score) }} />
                <span style={{ left: percent(result.threshold) }} />
              </div>

              <p>Raw model score: {result.score.toFixed(8)}</p>
            </div>
          )}

          {result && (
            <details className="what-if-note">
              <summary>Inspect the exact 19 submitted features</summary>
              <table>
                <tbody>
                  {Object.entries(result.input).map(([name, value]) => (
                    <tr key={name}>
                      <th>{name.replaceAll("_", " ")}</th>
                      <td>{String(value ?? "Missing")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          )}
        </>
      )}

      <small>
        Fictional inputs only. Dataset bounds are not clinical
        reference ranges. Predictions are not medical diagnoses
        or validated survival forecasts.
      </small>
    </section>
  );
}
