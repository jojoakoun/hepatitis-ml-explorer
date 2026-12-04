import { themeColors } from "../styles/theme-colors";
import { FocusTabs } from "./ReleaseStudio";
/** Interactive execution traces from the fitted preprocessing pipeline. */

import { useEffect, useState } from "react";

type Scalar = string | number | boolean | null;
type RecordValues = Record<string, Scalar>;

type Stage = {
  title: string;
  branch: string;
  explanation: string;
  before: RecordValues;
  after: RecordValues;
  parameters: Record<string, unknown>;
};

type PipelineResult = {
  input_count: number;
  output_count: number;
  stages: Stage[];
  verified: boolean;
};

type FeatureResult = {
  before: RecordValues;
  after: RecordValues;
  generated: RecordValues;
  original_count: number;
  engineered_count: number;
  decision: string;
};

type Iteration = {
  iteration: number;
  weight: number;
  intercept: number;
  loss: number;
  gradient_weight: number;
  gradient_intercept: number;
};

type GradientResult = {
  learning_rate: number;
  history: Iteration[];
  observations: { x: number; y: number }[];
};

async function execute<T>(
  route: string,
  body: Record<string, string | number>
): Promise<T> {
  const response = await fetch(`/api/lab/${route}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    throw new Error(`Execution failed: HTTP ${response.status}`);
  }

  return response.json();
}

function format(value: Scalar | undefined) {
  if (value === undefined) return "—";
  if (value === null) return "NaN";
  if (typeof value === "number") return Number(value.toFixed(5));
  return String(value);
}

function usePlayer(last: number, delay: number, autoPlay = false) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(
      () => autoPlay && !window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
    );

  useEffect(() => {
    if (!playing) return;

    const timer = window.setInterval(() => {
      setIndex(current => Math.min(current + 1, last));
    }, delay);

    return () => window.clearInterval(timer);
  }, [playing, delay, last]);

  useEffect(() => {
    if (index >= last) setPlaying(false);
  }, [index, last]);

  return { index, setIndex, playing, setPlaying };
}

function Player({
  player, last
}: {
  player: ReturnType<typeof usePlayer>;
  last: number;
}) {
  const { index, setIndex, playing, setPlaying } = player;

  return (
    <div className="lab-player">
      <div className="controls">
        <button onClick={() => {
          setPlaying(false);
          setIndex(0);
        }}>Reset</button>

        <button disabled={index === 0}
          onClick={() => {
            setPlaying(false);
            setIndex(index - 1);
          }}>Previous</button>

        <button className="primary-action"
          onClick={() => {
            if (index === last) setIndex(0);
            setPlaying(!playing);
          }}>
          {playing ? "Pause" : "Play"}
        </button>

        <button disabled={index === last}
          onClick={() => {
            setPlaying(false);
            setIndex(index + 1);
          }}>Next</button>
      </div>

      <input type="range" min="0" max={last}
        step="1" value={index}
        aria-label="Execution progress"
        onChange={e => {
          setPlaying(false);
          setIndex(Number(e.target.value));
        }} />
      <p className="caption">
        Step {index + 1} of {last + 1}
      </p>
    </div>
  );
}

function ValueComparison({
  before, after
}: {
  before: RecordValues;
  after: RecordValues;
}) {
  const names = [...new Set([
    ...Object.keys(before),
    ...Object.keys(after)
  ])];

  return (
    <div className="table-wrap lab-table">
      <table>
        <thead>
          <tr>
            <th>Feature</th><th>Before</th>
            <th>After</th><th>Transformation</th>
          </tr>
        </thead>
        <tbody>
          {names.map(name => {
            const previous = before[name];
            const current = after[name];
            const changed = previous !== current;

            return (
              <tr key={name}>
                <td><code>{name}</code></td>
                <td>{format(previous)}</td>
                <td className={changed ? "lab-changed" : ""}>
                  {format(current)}
                </td>
                <td className="caption">{
                  current === undefined ? "Encoded / replaced"
                    : previous === undefined ? "New column"
                    : changed ? "Transformed" : "Unchanged"
                }</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function PipelinePlayback({
  result
}: {
  result: PipelineResult;
}) {
  const player = usePlayer(result.stages.length - 1, 1800, true);
  const stage = result.stages[player.index];

  return (
    <>
      <div className="metrics">
        <article className="metric">
          <span>Original features</span>
          <strong>{result.input_count}</strong>
        </article>
        <article className="metric">
          <span>Transformed features</span>
          <strong>{result.output_count}</strong>
        </article>
      </div>

      <div className="lab-pipeline">
        {result.stages.map((item, i) =>
          <button key={item.title}
            className={`lab-node ${
              i === player.index ? "lab-active" :
              i < player.index ? "lab-completed" : ""
            }`}
            onClick={() => {
              player.setPlaying(false);
              player.setIndex(i);
            }}>
            <small>{item.branch}</small>
            <strong>{item.title}</strong>
            <span>{
              i === player.index ? "Inspecting" :
              i < player.index ? "Revealed" : "View step"
            }</span>
          </button>
        )}
      </div>

      <Player player={player} last={result.stages.length - 1} />

      <div className="lab-step-reveal" key={stage.title}>
        <p className="eyebrow">{stage.branch} branch</p>
        <h3>{stage.title}</h3>
        <p>{stage.explanation}</p>

        <ValueComparison
          before={stage.before}
          after={stage.after}
        />

        {Object.keys(stage.parameters).length > 0 &&
          <details className="evidence-details">
            <summary>Inspect fitted transformation parameters</summary>
            <pre>{JSON.stringify(stage.parameters, null, 2)}</pre>
          </details>
        }
      </div>

      <p className="caption">
        Real fitted transformations executed by FastAPI.
        Playback reveals the recorded stages; it does not
        refit preprocessing or alter the saved model.
      </p>
    </>
  );
}

export function PipelineLab() {
  const [scenario, setScenario] = useState("missing");
  const [result, setResult] = useState<PipelineResult | null>(null);
  const [engineered, setEngineered] = useState<FeatureResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(engineering: boolean) {
    setBusy(true);
    setError("");

    try {
      if (engineering) {
        setEngineered(await execute<FeatureResult>(
          "engineer", { scenario }
        ));
      } else {
        setResult(null);
        setResult(await execute<PipelineResult>(
          "pipeline", { scenario }
        ));
      }
    } catch (reason) {
      setError(String(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel studio-panel">
      <p className="eyebrow">Live execution laboratory</p>
      <h2>How do we prepare the model inputs?</h2>
      <p>
        Select a fictional input and run the verified fitted
        preprocessing pipeline. Inspect every intermediate
        DataFrame or transformed array.
      </p>

      <div className="studio-toolbar">
        <label>
          Synthetic input scenario
          <select disabled={busy} value={scenario}
            onChange={e => {
              setScenario(e.target.value);
              setResult(null);
              setEngineered(null);
              setError("");
            }}>
            <option value="clean">Complete input</option>
            <option value="missing">Missing values</option>
            <option value="extreme">Extreme numerical value</option>
          </select>
        </label>

        <button className="primary-action" disabled={busy}
          onClick={() => run(false)}>
          {busy ? "Executing..." : "Run preprocessing pipeline"}
        </button>
      </div>

      {!result &&
      <details className="evidence-details compact-pipeline">
        <summary>
          Inspect preprocessing architecture · 19 to 32 features
        </summary>

        <div className="lab-architecture">
          <div className="lab-entry">
            Original input · 19 features
          </div>

          <div className="lab-arrow">↓</div>

          <div className="lab-branches">
            {[
              {
                name: "Numeric branch",
                stages: [
                  ["Clipping", "Limit extreme values using fitted bounds."],
                  ["Median imputation", "Replace missing values with the fitted median."],
                  ["Standard scaling", "Standardize using the training mean and standard deviation."]
                ]
              },
              {
                name: "Categorical branch",
                stages: [
                  ["Mode imputation", "Fill missing categories with the fitted mode."],
                  ["One-hot encoding", "Convert categories to binary columns."]
                ]
              }
            ].map(branch =>
              <div key={branch.name}>
                <strong>{branch.name}</strong>
                {branch.stages.map(([title, description]) =>
                  <details key={title}>
                    <summary>{title}</summary>
                    <p>{description}</p>
                  </details>
                )}
              </div>
            )}
          </div>

          <div className="lab-arrow">↓</div>

          <div className="lab-entry">
            Merge transformed columns · 32 features
          </div>
        </div>
      </details>}

      {error && <p role="alert">{error}</p>}
      {result && <PipelinePlayback result={result} />}

      <div className="lab-engineering">
        <p className="eyebrow">Independent feature experiment</p>
        <h2>Can we create more useful features?</h2>
        <p>
          Execute the original feature-engineering transformer.
          This experiment is separate from the selected model.
        </p>

        <button className="primary-action" disabled={busy}
          onClick={() => run(true)}>
          Generate candidate features
        </button>

        {engineered && <div className="lab-step-reveal">
          <div className="learning-formula">
            Feature count: {engineered.original_count}
            {" → "}{engineered.engineered_count}
          </div>

          <ValueComparison
            before={{}}
            after={engineered.generated}
          />

          <div className="learning-formula">
            protime_missing = 1 if missing, otherwise 0
          </div>

          <div className="learning-formula">
            log_bilirubin = log(1 + bilirubin)
          </div>

          <details className="evidence-details">
            <summary>Inspect complete engineered record</summary>
            <ValueComparison
              before={engineered.before}
              after={engineered.after}
            />
          </details>

          <div className="notice">
            <strong>Recorded feature selection decision</strong>
            <p>{engineered.decision}. Retain original features.</p>
            <p>Source: notebook Steps 31–32.</p>
          </div>
        </div>}
      </div>

      <p className="caption">
        Fictional input records only. Educational use.
      </p>
    </section>
  );
}

function GradientPlayback({
  result
}: {
  result: GradientResult;
}) {
  const player = usePlayer(result.history.length - 1, 130, true);
  const current = result.history[player.index];

  const curve = Array.from({ length: 101 }, (_, i) => {
    const x = -2.5 + i * .05;
    const p = 1 / (1 + Math.exp(
      -(current.weight * x + current.intercept)
    ));

    return `${i ? "L" : "M"}${40 + i * 5.2} ${220 - p * 190}`;
  }).join(" ");

  const maxLoss = Math.max(
    ...result.history.map(row => row.loss)
  );

  const lossPath = result.history
    .slice(0, player.index + 1)
    .map((row, i) =>
      `${i ? "L" : "M"}${
        40 + i * 520 / (result.history.length - 1)
      } ${160 - row.loss / maxLoss * 125}`
    ).join(" ");

  return (
    <>
      <Player player={player} last={result.history.length - 1} />

      <div className="metrics">
        {[
          ["Iteration", current.iteration],
          ["Coefficient", current.weight.toFixed(5)],
          ["Intercept", current.intercept.toFixed(5)],
          ["Log loss", current.loss.toFixed(5)]
        ].map(([label, value]) =>
          <article className="metric" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </article>
        )}
      </div>

      <FocusTabs>
      <div data-scene="Learning curves">
        <div className="learning-curves-grid"><div>
        <h3>How the prediction curve changes</h3>
      <svg className="learning-graph" viewBox="0 0 600 265"
        role="img" aria-label="Current fitted logistic curve">
        {[0, .25, .5, .75, 1].map(tick =>
          <g key={tick}>
            <line x1="40" x2="560"
              y1={220 - tick * 190}
              y2={220 - tick * 190} stroke="#e2e8f0" />
            <text x="30" y={224 - tick * 190}
              textAnchor="end" fontSize="11">{tick}</text>
          </g>
        )}
        <path d="M40 30 V220 H560"
          stroke="#64748b" fill="none" />
        <path d={curve} stroke={themeColors.burgundy}
          strokeWidth="3" fill="none" />

        {result.observations.map((row, i) =>
          <circle key={i}
            cx={40 + (row.x + 2.5) * 104}
            cy={220 - row.y * 190}
            r="6" fill={row.y ? themeColors.sandDark : themeColors.burgundy} />
        )}

        <text x="300" y="250" fontSize="12"
          textAnchor="middle">Synthetic feature X</text>
      </svg>
        <div className="compact-reading">
          <strong>How to interpret this chart</strong>
          <p>
            The curve shows how Logistic Regression
            converts an input value into a predicted
            probability between zero and one.
          </p>
          <p>
            During training, the model adjusts its weights
            to better distinguish the two classes.
            The dots represent actual class labels.
          </p>
          <p className="caption">
            Some observations overlap, so perfect
            separation may not be possible.
          </p>
        </div>


      </div><div>
        <h3>How the training error changes</h3>

      <svg className="learning-graph" viewBox="0 0 600 200"
        role="img" aria-label="Recorded gradient descent loss">
        <path d="M40 20 V160 H560"
          fill="none" stroke="#94a3b8" />
        <path d={lossPath} fill="none" stroke={themeColors.burgundy}
          strokeWidth="3" />
        <circle
          cx={40 + player.index * 520 /
            (result.history.length - 1)}
          cy={160 - current.loss / maxLoss * 125}
          r="6" fill={themeColors.burgundy} />
        <text x="30" y="35" textAnchor="end"
          fontSize="11">{maxLoss.toFixed(2)}</text>
        <text x="30" y="165" textAnchor="end"
          fontSize="11">0</text>
        <text x="300" y="188" textAnchor="middle"
          fontSize="12">Training iterations</text>
      </svg>
        <div className="compact-reading">
          <strong>How to interpret this chart</strong>
          <p>
            Log loss measures how well predicted
            probabilities match actual class labels.
            Lower is better.
          </p>
          <p>
            A decreasing curve shows that training error
            is falling. A flatter curve indicates smaller
            improvements between iterations.
          </p>
          <p className="caption">
            Lower training loss does not guarantee
            better performance on unseen data.
          </p>
        </div>


      </div></div></div><div data-scene="Weight calculation">
        <div className="learning-formula">
        Current weight = {current.weight.toFixed(5)}
        <br />
        Gradient = {current.gradient_weight.toFixed(5)}
        <br />
        Next weight = weight - learning rate × gradient
        <br />
        {current.weight.toFixed(5)} - {result.learning_rate}
        {" × "}({current.gradient_weight.toFixed(5)})
      </div>

      <details className="evidence-details">
        <summary>Inspect actual optimization iteration</summary>
        <pre>{JSON.stringify(current, null, 2)}</pre>
      </details>

      <p className="caption">
        This is a separate, unregularized gradient-descent
        teaching experiment. These are not historical
        iterations from the official Scikit-learn model.
      </p>
      </div></FocusTabs>
    </>
  );
}

export function GradientLab() {
  const [rate, setRate] = useState("0.3");
  const [result, setResult] = useState<GradientResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function train() {
    setBusy(true);
    setError("");
    setResult(null);

    try {
      setResult(await execute<GradientResult>(
        "gradient", { learning_rate: Number(rate) }
      ));
    } catch (reason) {
      setError(String(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel studio-panel">
      <p className="eyebrow">Learning step by step</p>
      <h2>How does the model learn?</h2>
      <p>
        Start with zero coefficients. Calculate predictions,
        measure error and update the weights to reduce loss.
        Explore the actual calculated iterations.
      </p>

      <div className="studio-toolbar">
        <label>
          Learning rate
          <select disabled={busy} value={rate}
            onChange={e => {
              setRate(e.target.value);
              setResult(null);
            }}>
            <option value="0.1">0.1 · Small updates</option>
            <option value="0.3">0.3 · Medium updates</option>
            <option value="0.7">0.7 · Larger updates</option>
          </select>
        </label>

        <button className="primary-action" disabled={busy}
          onClick={train}>
          {busy ? "Calculating..." : "Start training"}
        </button>
      </div>

      {error && <p role="alert">{error}</p>}
      {result && <GradientPlayback result={result} />}
    </section>
  );
}
