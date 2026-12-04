import { themeColors } from "../styles/theme-colors";
import { metricMeaning } from "./CompactScience";
/** Interactive cost analysis and verified release evidence. */

import {
  Children,
  isValidElement,
  useState,
  type ReactNode
} from "react";

import type { Evidence } from "../services/api";
import release from "../evidence/release-evidence.json";

const dollars = (value: number) =>
  new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
    maximumFractionDigits: 0
  }).format(value);

const pct = (value: number) =>
  `${(value * 100).toFixed(2)}%`;

export function FocusTabs({ children }: {
  children: ReactNode;
}) {
  const [active, setActive] = useState(0);
  const items = Children.toArray(children);

  return (
    <div className="focus-tabs">
      <div className="focus-navigation">
        {items.map((item, index) => {
          const label = isValidElement<{
            "data-scene"?: string;
          }>(item)
            ? item.props["data-scene"]
            : undefined;

          return (
            <button key={index}
              aria-pressed={active === index}
              onClick={() => setActive(index)}>
              {label ?? `View ${index + 1}`}
            </button>
          );
        })}
      </div>

      <div className="focus-content">
        {items[active]}
      </div>
    </div>
  );
}

function Stat({ label, value }: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="decision-stat">
      <span>{label}</span>
      <strong>{value}</strong>
      {metricMeaning(label) &&
        <p className="metric-meaning">
          {metricMeaning(label)}
        </p>}
    </div>
  );
}

export function CostAssumptions() {
  return (
    <section className="decision-panel">
      <p className="eyebrow">Phase 01 · Cost assumptions</p>
      <h2>Why do classification errors matter?</h2>
      <p>
        Reviewing a record uses resources.
        Missing a positive case has a higher assumed cost.
      </p>

      <div className="decision-grid">
        <Stat label="Review one record" value="$100" />
        <Stat label="Miss one positive case" value="$1,000" />
      </div>

      <div className="responsive-table"><table className="decision-table">
        <thead>
          <tr><th>Actual outcome</th><th>Not flagged</th>
            <th>Flagged</th></tr>
        </thead>
        <tbody>
          <tr><th>LIVE</th><td>TN · $0</td><td>FP · $100</td></tr>
          <tr><th>DIE</th><td>FN · $1,000</td>
            <td>TP · $100</td></tr>
        </tbody>
      </table></div>

      <details className="evidence-details">
        <summary>
          When does reviewing become worthwhile? (10%)
        </summary>

        <p>
          Break-even probability is the point where
          reviewing and not reviewing have equal expected costs.
        </p>

        <div className="decision-formula">
          $100 / $1,000 = 0.10 = 10%
        </div>

        <p>
          At an assumed 10% probability of a positive outcome,
          the expected cost of not reviewing is $100.
          Reviewing also costs $100.
        </p>

        <p>
          Above 10%, reviewing has a lower expected cost
          under these assumptions. Below 10%, not reviewing
          has a lower expected cost.
        </p>

        <p className="caption">
          This theoretical calculation assumes reliable
          probabilities and does not set the official threshold.
          The model scores are not validated clinical probabilities.
        </p>
      </details>

      <p>
        The assumed review cost is one tenth of the
        missed-positive cost. The actual operating threshold
        is selected separately using validation evidence.
      </p>

      <p className="caption">
        Educational dollar example. One original cost unit
        equals $100 in this illustration. These are not
        measured medical or financial costs.
      </p>
    </section>
  );
}

export function CostStudio({ evidence }: {
  evidence: Evidence;
}) {
  const [review, setReview] = useState(100);
  const [missed, setMissed] = useState(1000);

  const test = evidence.test_scorecard;

  const tp = test.TP;
  const fp = test.FP;
  const fn = test.FN;
  const tn = test.TN;

  const count = tp + fp + fn + tn;
  const flagged = tp + fp;

  const withoutModel = (tp + fn) * missed;
  const withModel = flagged * review + fn * missed;
  const reviewAll = count * review;
  const savings = withoutModel - withModel;

  const maximum = Math.max(
    1, withoutModel, withModel, reviewAll
  );

  return (
    <section className="decision-panel">
      <p className="eyebrow">Phase 04 · Business value</p>
      <h2>Does the model reduce the cost?</h2>

      <div className="decision-grid">
        <div>
          <label className="decision-control">
            Cost of one review
            <strong>{dollars(review)}</strong>
            <input type="range" min="25" max="500" step="25"
              value={review}
              onChange={e => setReview(Number(e.target.value))}
            />
          </label>

          <label className="decision-control">
            Cost of one missed positive
            <strong>{dollars(missed)}</strong>
            <input type="range" min="100" max="3000" step="100"
              value={missed}
              onChange={e => setMissed(Number(e.target.value))}
            />
          </label>

          <button onClick={() => {
            setReview(100);
            setMissed(1000);
          }}>Reset cost assumptions</button>
        </div>

        <div>
          <Stat label="Estimated savings" value={dollars(savings)} />
          <div className="decision-formula">
            {dollars(withoutModel)} - {dollars(withModel)}
            {" = "}{dollars(savings)}
          </div>
          <p>
            {savings > 0
              ? "The model reduces the assumed cost."
              : savings === 0
                ? "Both strategies have the same assumed cost."
                : "The model costs more under these assumptions."}
          </p>
        </div>
      </div>

      <FocusTabs>
        <div data-scene="Compare costs">
          {[
            {
              name: "Review nothing",
              value: withoutModel,
              color: "#94a3b8",
              rate: 0
            },
            {
              name: "Use the model",
              value: withModel,
              color: themeColors.burgundy,
              rate: flagged / count
            },
            {
              name: "Review everything",
              value: reviewAll,
              color: themeColors.sandDark,
              rate: 1
            }
          ].map(row =>
            <div className="decision-bar-row" key={row.name}>
              <div>
                <strong>{row.name}</strong>
                <strong>{dollars(row.value)}</strong>
              </div>
              <div className="decision-track">
                <div style={{
                  width: pct(row.value / maximum),
                  background: row.color
                }} />
              </div>
              <p className="caption">
                Review rate: {pct(row.rate)}.
                {" "}{row.rate <= evidence.maximum_flag_rate
                  ? "Within capacity."
                  : "Exceeds capacity."}
              </p>
            </div>
          )}
        </div>

        <div data-scene="Calculate the cost">
          <div className="responsive-table"><table className="decision-table">
            <thead>
              <tr><th>Outcome</th><th>Count</th>
                <th>Unit cost</th><th>Total cost</th></tr>
            </thead>
            <tbody>
              {[
                ["True negative", tn, 0],
                ["False positive", fp, review],
                ["False negative", fn, missed],
                ["True positive", tp, review]
              ].map(([name, records, cost]) =>
                <tr key={name}>
                  <td>{name}</td><td>{records}</td>
                  <td>{dollars(Number(cost))}</td>
                  <td>{dollars(Number(records) * Number(cost))}</td>
                </tr>
              )}
            </tbody>
          </table></div>

          <div className="decision-formula">
            ({tp} + {fp}) × {dollars(review)}
            {" + "}{fn} × {dollars(missed)}
            {" = "}{dollars(withModel)}
          </div>
        </div>
      </FocusTabs>

      <p className="caption">
        Actual test counts; adjustable fictional costs in CAD.
        The official notebook results remain unchanged.
      </p>
    </section>
  );
}

export function ReleaseGate({ evidence }: {
  evidence: Evidence;
}) {
  const [auc, setAuc] = useState(80);
  const [recall, setRecall] = useState(75);
  const [capacity, setCapacity] = useState(
    evidence.maximum_flag_rate * 100
  );
  const [minimumSavings, setMinimumSavings] = useState(0);

  const test = evidence.test_scorecard;

  const criteria = [
    {
      name: "ROC-AUC",
      value: test["ROC-AUC"].toFixed(4),
      target: `At least ${(auc / 100).toFixed(2)}`,
      passed: test["ROC-AUC"] >= auc / 100
    },
    {
      name: "Recall",
      value: pct(test.Recall),
      target: `At least ${recall}%`,
      passed: test.Recall >= recall / 100
    },
    {
      name: "Review rate",
      value: pct(test["Flag Rate"]),
      target: `At most ${capacity}%`,
      passed: test["Flag Rate"] <= capacity / 100
    },
    {
      name: "Illustrative savings",
      value: dollars(test.Savings * 100),
      target: `More than ${dollars(minimumSavings)}`,
      passed: test.Savings * 100 > minimumSavings
    }
  ];

  const passed = criteria.filter(row => row.passed).length;

  return (
    <section className="decision-panel">
      <p className="eyebrow">Step 51 · Release decision</p>
      <h2>Can we release this model?</h2>

      <div className="decision-grid">
        <div>
          <Stat
            label="Official notebook decision"
            value={evidence.deployment_decision}
          />
          <p>
            Educational use only.
            The original decision remains fixed.
          </p>
        </div>

        <div className="decision-outcome">
          <span>Simulated decision</span>
          <strong className={passed === 4
            ? "decision-pass" : "decision-fail"}>
            {passed === 4
              ? "GO WITH CONDITIONS" : "NO-GO"}
          </strong>
          <p>{passed} of 4 criteria passed.</p>
        </div>
      </div>

      <FocusTabs>
        <div data-scene="Release criteria">
          <div className="responsive-table"><table className="decision-table">
            <thead>
              <tr><th>Criterion</th><th>Target</th>
                <th>Observed</th><th>Result</th></tr>
            </thead>
            <tbody>
              {criteria.map(row =>
                <tr key={row.name}>
                  <td>{row.name}</td>
                  <td>{row.target}</td>
                  <td>{row.value}</td>
                  <td className={row.passed
                    ? "decision-pass" : "decision-fail"}>
                    {row.passed ? "PASS" : "FAIL"}
                  </td>
                </tr>
              )}
            </tbody>
          </table></div>

          <p>
            {passed === 4
              ? "All scenario requirements are satisfied."
              : "At least one scenario requirement failed."}
          </p>
        </div>

        <div data-scene="Change the requirements">
          <div className="decision-grid">
            {[
              {
                label: "Minimum ROC-AUC (%)",
                value: auc, change: setAuc,
                min: 50, max: 100, step: 1
              },
              {
                label: "Minimum recall (%)",
                value: recall, change: setRecall,
                min: 0, max: 100, step: 1
              },
              {
                label: "Maximum review rate (%)",
                value: capacity, change: setCapacity,
                min: 5, max: 100, step: 1
              },
              {
                label: "Minimum savings (CAD)",
                value: minimumSavings, change: setMinimumSavings,
                min: 0, max: 6000, step: 100
              }
            ].map(control =>
              <label className="decision-control" key={control.label}>
                {control.label}
                <strong>{control.value}</strong>
                <input type="range"
                  min={control.min} max={control.max}
                  step={control.step} value={control.value}
                  onChange={e =>
                    control.change(Number(e.target.value))
                  }
                />
              </label>
            )}
          </div>

          <button onClick={() => {
            setAuc(80);
            setRecall(75);
            setCapacity(evidence.maximum_flag_rate * 100);
            setMinimumSavings(0);
          }}>Restore original requirements</button>
        </div>

        <div data-scene="Release conditions">
          <ol className="decision-conditions">
            {evidence.conditions.map(condition =>
              <li key={condition}>{condition}</li>
            )}
          </ol>
        </div>
      </FocusTabs>

      <p className="caption">
        The simulator uses the recorded test results.
        Savings use the original cost ratio at $100 per unit.
        Changing requirements does not authorize a new release.
      </p>
    </section>
  );
}

export function EvaluationCard({ evidence }: {
  evidence: Evidence;
}) {
  const test = evidence.test_scorecard;
  const data = release.evaluation;

  const [low, high] = data.f1_ci;

  return (
    <section className="decision-panel">
      <p className="eyebrow">Step 52 · Final Evaluation Card</p>
      <h2>What did the evaluation establish?</h2>

      <div className="decision-grid decision-three">
        <Stat label="Test F1" value={test.F1.toFixed(4)} />
        <Stat label="Test recall" value={pct(test.Recall)} />
        <Stat label="Test ROC-AUC"
          value={test["ROC-AUC"].toFixed(4)} />
      </div>

      <FocusTabs>
        <div data-scene="Uncertainty">
          <h3>95% confidence interval for test F1</h3>

          <svg className="decision-chart"
            viewBox="0 0 600 125" role="img"
            aria-label={`F1 confidence interval ${low} to ${high}`}>
            <line x1="40" x2="560" y1="52" y2="52"
              stroke="#e2e8f0" strokeWidth="8" />
            <line x1={40 + low * 520} x2={40 + high * 520}
              y1="52" y2="52" stroke={themeColors.rosewood}
              strokeWidth="10" strokeLinecap="round" />
            <circle cx={40 + test.F1 * 520} cy="52" r="9"
              fill={themeColors.burgundy} stroke="white" strokeWidth="2" />
            <text x={40 + low * 520} y="30"
              textAnchor="middle">{low.toFixed(4)}</text>
            <text x={40 + high * 520} y="30"
              textAnchor="middle">{high.toFixed(4)}</text>
            <text x={40 + test.F1 * 520} y="82"
              textAnchor="middle">{test.F1.toFixed(4)}</text>
            {[0, .25, .5, .75, 1].map(tick =>
              <text key={tick} x={40 + tick * 520} y="113"
                textAnchor="middle">{tick.toFixed(2)}</text>
            )}
          </svg>

          <p>
            The interval is wide. The small test sample
            limits confidence in the measured performance.
          </p>

          <Stat label="95% savings interval per record (CAD example)"
            value={data.savings_per_record_ci
              .map(n => dollars(n * 100)).join(" to ")} />
        </div>

        <div data-scene="Limitations">
          <div className="decision-grid">
            <Stat label="Largest comparable test recall gap"
              value={pct(data.largest_test_recall_gap)} />
            <Stat label="Test F1 minus validation F1"
              value={data.test_f1_gap.toFixed(4)} />
            <Stat label="Baseline validation Brier loss"
              value={data.baseline_brier.toFixed(5)} />
            <Stat label="Model validation Brier loss"
              value={data.model_brier.toFixed(5)} />
          </div>

          <p>
            Lower Brier loss is better. The model has worse
            validation calibration than the constant reference.
            Fairness evidence remains limited.
          </p>
        </div>

        <div data-scene="Evaluated vs deployed model">
          <div className="decision-grid">
            <Stat label="Independently evaluated model"
              value={evidence.test_model_source} />
            <Stat label="Saved deployment model"
              value={evidence.deployment_model_source} />
          </div>

          <Stat label="Refit decision agreement"
            value={pct(data.refit_agreement)} />

          <p>
            Agreement measures decision stability after refit.
            It is not an independent test of the refitted model.
            No new test evaluation was performed.
          </p>
        </div>
      </FocusTabs>

      <p className="caption">
        Source: recorded notebook evaluation card, Step 52.
      </p>
    </section>
  );
}

export function DeploymentCard() {
  const card = release.deployment;

  return (
    <section className="decision-panel">
      <p className="eyebrow">Step 58 · Deployment Card</p>
      <h2>Is the saved package reproducible?</h2>

      <div className="decision-grid decision-three">
        <Stat label="Reference records" value={card.golden_records} />
        <Stat label="Maximum score difference"
          value={card.maximum_parity_difference} />
        <Stat label="Smoke test" value={card.smoke_test} />
      </div>

      <FocusTabs>
        <div data-scene="Verification">
          <div className="decision-grid">
            <Stat label="Original package files"
              value={card.file_count} />
            <Stat label="Final test evaluations"
              value={card.test_evaluations} />
            <Stat label="Original demonstration rows"
              value={card.demo_rows} />
            <Stat label="Rejected demonstration rows"
              value={card.rejected_demo_rows} />
          </div>
          <p>
            Score agreement confirms consistent serving.
            It does not mean that predictions are always correct.
          </p>
        </div>

        <div data-scene="Model identity">
          <div className="responsive-table"><table className="decision-table">
            <tbody>
              <tr><th>Dataset</th><td>{card.dataset}</td></tr>
              <tr><th>Model</th><td>{card.model}</td></tr>
              <tr><th>Training source</th>
                <td>{card.model_source}</td></tr>
              <tr><th>Threshold</th>
                <td>{card.operating_threshold.toFixed(6)}</td></tr>
              <tr><th>Data version</th>
                <td>{card.data_version}</td></tr>
            </tbody>
          </table></div>

          <p className="caption">Saved model SHA-256</p>
          <code className="decision-hash">{card.model_sha256}</code>
        </div>

        <div data-scene="Original release evidence">
          <pre className="decision-json">
            {JSON.stringify(card, null, 2)}
          </pre>
        </div>
      </FocusTabs>

      <p className="caption">
        Original notebook package, not a current production
        monitoring report. Clinical use is not authorized.
      </p>
    </section>
  );
}
