import { themeColors } from "../styles/theme-colors";
import { CandidateChart } from "./CompactScience";
/** Animate recorded research evidence without changing the model. */

import { useEffect, useState } from "react";
import type { Evidence } from "../services/api";
import release from "../evidence/release-evidence.json";

const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

function usePlayback(last: number, delay = 1500, auto = false) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(
    () => auto && !window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
  );

  useEffect(() => {
    if (!playing || step >= last) return;

    const timer = window.setTimeout(() => {
      setStep(current => Math.min(last, current + 1));
    }, delay);

    return () => window.clearTimeout(timer);
  }, [step, playing, last, delay]);

  useEffect(() => {
    if (step >= last) setPlaying(false);
  }, [step, last]);

  function seek(index: number) {
    setPlaying(false);
    setStep(Math.min(last, Math.max(0, index)));
  }

  function play() {
    if (step >= last) setStep(0);
    setPlaying(true);
  }

  return { step, playing, seek, play, setPlaying };
}

function PlaybackControls({
  player, last, label = "Play"
}: {
  player: ReturnType<typeof usePlayback>;
  last: number;
  label?: string;
}) {
  return (
    <div className="experiment-player">
      <div className="experiment-actions">
        <button title="Return to the first step"
          onClick={() => player.seek(0)}>
          Reset
        </button>

        <button disabled={player.step === 0}
          title="Inspect the previous step"
          onClick={() => player.seek(player.step - 1)}>
          Previous
        </button>

        <button className="primary-action"
          onClick={() => {
            if (player.playing) {
              player.setPlaying(false);
            } else {
              player.play();
            }
          }}>
          {player.playing ? "Pause" : label}
        </button>

        <button disabled={player.step === last}
          title="Inspect the next step"
          onClick={() => player.seek(player.step + 1)}>
          Next
        </button>
      </div>

      <input type="range"
        min="0" max={last} step="1"
        value={player.step}
        aria-label="Experiment playback progress"
        onChange={e => player.seek(Number(e.target.value))}
      />

      <p className="caption" aria-live="polite">
        Step {player.step + 1} of {last + 1}
      </p>
    </div>
  );
}

function MetricBar({
  label, value, color = themeColors.burgundy
}: {
  label: string;
  value: number;
  color?: string;
}) {
  return (
    <div className="experiment-bar">
      <div>
        <span>{label}</span>
        <strong>{pct(value)}</strong>
      </div>
      <div className="experiment-track">
        <div style={{
          width: pct(value),
          background: color
        }} />
      </div>
    </div>
  );
}

function Reading({ children }: {
  children: React.ReactNode;
}) {
  return (
    <div className="experiment-reading">
      <strong>How to read this</strong>
      <p>{children}</p>
    </div>
  );
}

export function CrossValidationPlayback() {
  const [speed, setSpeed] = useState(850);
  const player = usePlayback(35, speed);
  const sizes = [19, 19, 19, 18, 18];

  const scanning = player.step < 30;
  const fold = Math.min(4, Math.floor(player.step / 6));
  const cell = player.step % 6;
  const visible = Math.min(5, player.step - 29);

  return (
    <section className="workspace-panel">
      <p className="eyebrow">From baseline to learning</p>
      <h2>How do we compare five models fairly?</h2>

      <div className="cv-speed-control">
        <label htmlFor="cv-speed">Animation speed</label>
        <select
          id="cv-speed"
          value={speed}
          title="Control how quickly the animation moves between blocks."
          onChange={event => setSpeed(Number(event.target.value))}
        >
          <option value={1800}>Slow - detailed explanation</option>
          <option value={850}>Normal - presentation</option>
          <option value={350}>Fast - quick overview</option>
        </select>
      </div>

      <PlaybackControls
        player={player}
        last={35}
        label="Play animation"
      />

      {scanning ? <>
        <div className="experiment-folds compact-folds">
          {sizes.map((_, row) =>
            <div key={row} className="experiment-fold">
              <strong>Fold {row + 1}</strong>

              {sizes.map((size, col) =>
                <div key={col}
                  className={
                    row === fold &&
                    (cell === col || cell === 5 && col === row)
                      ? "cv-current"
                      : "fold-fit"
                  }
                  title={row === col
                    ? "Reserved scoring block"
                    : "Part of training data"}>
                  {size}
                </div>
              )}
            </div>
          )}
        </div>

        <Reading>
          {cell === 5
            ? "Evaluate the fitted model on the held-out block."
            : cell === fold
              ? "Reserve this block for evaluation. Do not fit on it."
              : "Inspect a block belonging to the combined training data."}
        </Reading>

        <p>
          Fit on {93 - sizes[fold]} records.
          Evaluate on {sizes[fold]} held-out records.
          Fold {fold + 1} of 5.
        </p>

        <p className="caption">
          Illustrative fold layout. Four blocks are combined
          for one fit per fold. This is not a record-by-record
          training algorithm.
        </p>
      </> : <>
        <CandidateChart visible={visible} />

        {player.step === 35 && (
          <div className="compact-reading">
            <strong>Selected model: Logistic Regression</strong>
            <p>
              It achieved the highest recorded tuned mean F1.
              The next step is validation and threshold selection.
            </p>
          </div>
        )}
      </>}

      <p className="caption">
        Replay of the recorded research procedure and
        notebook results. No new historical model fits.
      </p>
    </section>
  );
}

export function ValidationPlayback({
  evidence
}: {
  evidence: Evidence;
}) {
  const player = usePlayback(3, 2300);

  const rows = evidence.threshold_report;
  const threshold = evidence.operating_threshold;

  const selected = rows.find(
    row => Math.abs(row.Threshold - threshold) < 1e-8
  );

  return (
    <section className="workspace-panel">
      <p className="eyebrow">Before opening the test set</p>
      <h2>Is the selected model ready for testing?</h2>

      <PlaybackControls
        player={player}
        last={3}
        label="Replay validation"
      />

      <div className="experiment-step-strip">
        {[
          "Check scores",
          "Check calibration",
          "Select threshold",
          "Freeze policy"
        ].map((label, index) =>
          <div key={label}
            className={
              index === player.step
                ? "current"
                : index < player.step
                  ? "completed"
                  : ""
            }>
            <small>STEP {index + 1}</small>
            <strong>{label}</strong>
          </div>
        )}
      </div>

      <div className="experiment-reveal"
        key={player.step}>

        {player.step === 0 && <>
          <h3>Use the validation set</h3>

          <div className="experiment-stat-grid">
            <article>
              <span>Validation records</span>
              <strong>{evidence.split_counts.validation}</strong>
            </article>
            <article>
              <span>Evaluated thresholds</span>
              <strong>{rows.length}</strong>
            </article>
          </div>

          <Reading>
            Validation helps select the decision policy.
            It is separate from the final test set.
          </Reading>
        </>}

        {player.step === 1 && <>
          <h3>Check probability reliability</h3>

          {[
            [
              "Constant probability baseline",
              release.evaluation.baseline_brier
            ],
            [
              "Logistic Regression",
              release.evaluation.model_brier
            ]
          ].map(([name, value], index) =>
            <div className="experiment-bar" key={name}>
              <div>
                <span>{name}</span>
                <strong>{Number(value).toFixed(5)}</strong>
              </div>
              <div className="experiment-track">
                <div style={{
                  width: pct(Number(value)),
                  background: index
                    ? themeColors.sandDark
                    : themeColors.rosewood
                }} />
              </div>
            </div>
          )}

          <Reading>
            Lower Brier score is better.
            The recorded model has a higher Brier loss
            than the constant baseline.
            Its probabilities are not validated clinical risks.
          </Reading>
        </>}

        {player.step === 2 && <>
          <h3>Select the operating threshold</h3>

          <div className="experiment-stat-grid">
            <article>
              <span>Selected threshold</span>
              <strong>{threshold.toFixed(6)}</strong>
            </article>
            <article>
              <span>Maximum review rate</span>
              <strong>{pct(evidence.maximum_flag_rate)}</strong>
            </article>
          </div>

          {selected ? <>
            <MetricBar label="Validation F1"
              value={selected.F1} />
            <MetricBar label="Validation recall"
              value={selected.Recall}
              color={themeColors.sandDark} />
            <MetricBar label="Validation review rate"
              value={selected["Flag Rate"]}
              color={themeColors.rosewood} />
          </> : <p>
            The exact selected threshold is not present
            in the exported threshold table.
          </p>}

          <Reading>
            F1 and recall should be high, while the
            review rate must remain within capacity.
            The final threshold comes from validation.
          </Reading>
        </>}

        {player.step === 3 && <>
          <div className="experiment-result">
            <span>Evaluation policy</span>
            <strong>Model and threshold frozen</strong>
            <p>
              Model selection and threshold optimization
              are complete. The original test set can now
              be used for the final independent evaluation.
            </p>
          </div>
        </>}
      </div>

      <p className="caption">
        Recorded validation evidence.
        Playback does not select a new model or threshold.
      </p>
    </section>
  );
}

export function FinalTestPlayback({
  evidence
}: {
  evidence: Evidence;
}) {
  const player = usePlayback(4, 1900);
  const test = evidence.test_scorecard;

  const groups = [
    { label: "TN", count: test.TN, color: themeColors.burgundy },
    { label: "FP", count: test.FP, color: themeColors.sandDark },
    { label: "FN", count: test.FN, color: "#b91c1c" },
    { label: "TP", count: test.TP, color: themeColors.rosewood }
  ];

  const total = groups.reduce(
    (sum, row) => sum + row.count, 0
  );

  const items = groups.flatMap(
    group => Array.from(
      { length: group.count }, () => group
    )
  );

  const steps = [
    "Hold out the test set",
    "Replay the scoring procedure",
    "Reveal classification outcomes",
    "Calculate performance",
    "Review the release decision"
  ];

  const denominator = 2 * test.TP + test.FP + test.FN;

  return (
    <section className="workspace-panel">
      <p className="eyebrow">Independent test evidence</p>
      <h2>Does the model work on unseen data?</h2>

      <PlaybackControls
        player={player}
        last={4}
        label="Replay final test"
      />

      <h3>{steps[player.step]}</h3>

      <div className="experiment-record-grid"
        role="img"
        aria-label={
          `${total} test records, shown as aggregate outcomes`
        }>
        {items.map((item, index) =>
          <span key={index}
            style={{
              background: player.step === 0
                ? themeColors.softRose
                : player.step === 1
                  ? themeColors.rosewood
                  : item.color
            }}
            title={player.step >= 2
              ? item.label
              : "Held-out test observation"}>
            {player.step >= 2 ? item.label : index + 1}
          </span>
        )}
      </div>

      <p className="caption">
        Aggregate visualization, not original record order
        or individual patient information.
      </p>

      {player.step === 0 && (
        <Reading>
          Keep all {total} test records separate from
          model training and threshold selection.
        </Reading>
      )}

      {player.step === 1 && <>
        <div className="experiment-stat-grid">
          <article>
            <span>Previously held-out records</span>
            <strong>{total}</strong>
          </article>
          <article>
            <span>Frozen threshold</span>
            <strong>
              {evidence.operating_threshold.toFixed(6)}
            </strong>
          </article>
        </div>

        <Reading>
          In the notebook, the selected model scored
          the test records exactly once.
          Scores were converted into decisions using
          the frozen threshold.
        </Reading>
      </>}

      {player.step >= 2 && (
        <div className="responsive-table"><table className="experiment-matrix">
          <thead>
            <tr>
              <th>Actual outcome</th>
              <th>Not flagged</th>
              <th>Flagged</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th>LIVE</th>
              <td>TN <strong>{test.TN}</strong></td>
              <td>FP <strong>{test.FP}</strong></td>
            </tr>
            <tr>
              <th>DIE</th>
              <td>FN <strong>{test.FN}</strong></td>
              <td>TP <strong>{test.TP}</strong></td>
            </tr>
          </tbody>
        </table></div>
      )}

      {player.step >= 3 && (
        <div className="experiment-reveal">
          <MetricBar label="Test F1" value={test.F1} />
          <MetricBar label="Test recall"
            value={test.Recall} color={themeColors.sandDark} />
          <MetricBar label="Test precision"
            value={test.Precision} color={themeColors.rosewood} />
          <MetricBar label="Test ROC-AUC"
            value={test["ROC-AUC"]} />

          <Reading>
            Higher is better for these metrics.
            F1 balances precision and recall.
            Recall measures the share of actual
            positive cases captured.
          </Reading>

          <details className="evidence-details">
            <summary>How are these metrics calculated?</summary>

            <p>
              F1 = 2 × {test.TP} / (2 × {test.TP}
              {" + "}{test.FP} + {test.FN})
              {" = "}
              {denominator
                ? (2 * test.TP / denominator).toFixed(4)
                : "0"}
            </p>

            <p>
              Recall = {test.TP} /
              ({test.TP} + {test.FN})
              {" = "}{pct(test.Recall)}
            </p>

            <p>
              Precision = {test.TP} /
              ({test.TP} + {test.FP})
              {" = "}{pct(test.Precision)}
            </p>
          </details>
        </div>
      )}

      {player.step === 4 && (
        <div className="experiment-result">
          <span>Recorded release decision</span>
          <strong>{evidence.deployment_decision}</strong>
          <p>
            Educational use only. Review the Evaluation
            Card and release conditions before deployment.
          </p>
        </div>
      )}

      <p className="caption">
        Source: original notebook Step 49.
        Recorded test performance only.
        No new inference, fitting or threshold tuning.
        The deployed refit model is a separate artifact.
      </p>
    </section>
  );
}

type FitResult = {
  records: number;
  C: number;
  initial_loss: number;
  training_loss: number;
  observations: {
    x1: number;
    x2: number;
    actual: number;
    score: number;
  }[];
};

export function FitResultPlayback({
  result
}: {
  result: FitResult;
}) {
  const player = usePlayback(2, 1600, true);
  const fitted = player.step >= 1;

  const maxLoss = Math.max(
    result.initial_loss, result.training_loss, 1e-12
  );

  return (
    <div className="experiment-fit-result">
      <h3>What changed after training?</h3>

      <PlaybackControls
        player={player}
        last={2}
        label="Replay training result"
      />

      <div className="experiment-stat-grid">
        <article>
          <span>Training records</span>
          <strong>{result.records}</strong>
        </article>
        <article>
          <span>Regularization C</span>
          <strong>{result.C}</strong>
        </article>
      </div>

      <h4>{fitted
        ? "Scores returned by the fitted model"
        : "Untrained reference: score = 0.5"}</h4>

      <div className="experiment-score-grid">
        {result.observations.map((row, index) =>
          <div key={index}
            title={`Actual synthetic class: ${row.actual}`}>
            <span>Record {index + 1}</span>
            <strong>{pct(fitted ? row.score : 0.5)}</strong>
            <div className="experiment-track">
              <div style={{
                width: pct(fitted ? row.score : 0.5),
                background: row.actual
                  ? themeColors.sandDark
                  : themeColors.burgundy
              }} />
            </div>
          </div>
        )}
      </div>

      {player.step === 2 && <>
        <h4>Training loss comparison</h4>

        {[
          ["Before: constant reference", result.initial_loss],
          ["After: fitted model", result.training_loss]
        ].map(([label, value], index) =>
          <div className="experiment-bar" key={label}>
            <div>
              <span>{label}</span>
              <strong>{Number(value).toFixed(5)}</strong>
            </div>
            <div className="experiment-track">
              <div style={{
                width: pct(Number(value) / maxLoss),
                background: index
                  ? themeColors.burgundy
                  : themeColors.rosewood
              }} />
            </div>
          </div>
        )}

        <Reading>
          Lower training log loss is better.
          This comparison shows learning on the
          synthetic training data, not generalization
          performance on unseen data.
        </Reading>
      </>}

      <p className="caption">
        Real fitted sandbox results.
        The before/after animation is a replay,
        not the optimizer's historical iterations.
      </p>
    </div>
  );
}
