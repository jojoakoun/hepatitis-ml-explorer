import { themeColors } from "../styles/theme-colors";
import { DatasetFlow, metricMeaning } from "../features/CompactScience";
import { CrossValidationPlayback, ValidationPlayback, FinalTestPlayback } from "../features/ExperimentPlayback";
import { CalibrationExplorer } from "../components/ScientificVisuals";
import { ModelMetricComparison, ThresholdPerformance } from "../components/PerformanceCharts";
import { CostAssumptions, CostStudio, ReleaseGate, EvaluationCard, DeploymentCard, FocusTabs } from "../features/ReleaseStudio";
import { SceneDeck, ConstraintStudio, EditorialPhoto } from "../components/PresentationStudio";
import { PipelineLab, GradientLab } from "../features/PipelineLab";
import { DataSnapshot, BaselineStory, CandidateComparison } from "../features/ResearchStory";
import { ScoreStudio, TrainingStudio } from "../features/ModelStudio";
import { useEffect, useState } from "react";
import {
  BarChart, Bar, Cell,
  LineChart, Line,
  XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
  ReferenceLine
} from "recharts";

import { getEvidence, type Evidence } from "../services/api";
import {
  Explanation,
  BusinessMath,
  CalibrationLesson,
  ThresholdLesson
} from "../features/LearningPanels";

import dataset from "../evidence/dataset-summary.json";

const TEAL = themeColors.burgundy;
const AMBER = themeColors.sandDark;
const GRAY = "#94A3B8";

const percent = (value: number) =>
  `${(value * 100).toFixed(2)}%`;

const animate = !window.matchMedia(
  "(prefers-reduced-motion: reduce)"
).matches;

const chapters = [
  "Welcome",
  "01 · The Problem",
  "02 · The Data",
  "03 · The Experiment",
  "04 · The Evidence",
  "05 · The Demonstration"
];

function Metric({ label, value }: {
  label: string;
  value: string | number;
}) {
  return (
    <article className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
      {metricMeaning(label) &&
        <p className="metric-meaning"
          title={metricMeaning(label)}>
          {metricMeaning(label)}
        </p>}
    </article>
  );
}

function SectionHeader({ phase, title, description }: {
  phase: string;
  title: string;
  description: string;
}) {
  return (
    <header className="chapter-header">
      <p className="eyebrow">{phase}</p>
      <h1>{title}</h1>
      <p>{description}</p>
    </header>
  );
}

function BusinessCase({
  evidence
}: { evidence: Evidence }) {
  return (
    <SceneDeck>
      <div data-scene="Business constraints">
        <ConstraintStudio
          maximumFlagRate={evidence.maximum_flag_rate}
        />
      </div>
      <div data-scene="Cost assumptions">
        <CostAssumptions />
      </div>
    </SceneDeck>
  );
}

function DataStory({ evidence }: {
  evidence: Evidence;
}) {
  const [prepared, setPrepared] = useState(false);
  const splits = evidence.split_counts;

  return (
    <SceneDeck>
      <SectionHeader
        phase="Phase 02 · Data Preparation"
        title="Preparing trustworthy inputs."
        description="The model requires consistent input types and a leakage-aware evaluation workflow."
      />

      <div className="metrics">
        <Metric label="Records" value={dataset.records} />
        <Metric label="Features" value={dataset.features} />
        <Metric label="Missing placeholders"
          value={dataset.missing_values} />
      </div>

      <div data-scene="Data overview"><DataSnapshot /></div>

      <div data-scene="Preprocessing and feature engineering"><PipelineLab /></div>

      <section className="panel">
        <Explanation title="Why prepare the data?">
          <p>
            Missing placeholders and inconsistent types
            cannot be passed directly to the classifier.
            We normalize the input representation before
            the fitted preprocessing pipeline handles it.
          </p>
          <p>
            The target is separated from the input
            features so the model cannot use the answer
            as an input.
          </p>
        </Explanation>

        <h2>From raw values to model inputs</h2>
        <div className="controls">
          <button onClick={() => setPrepared(false)}>
            Raw data
          </button>
          <button onClick={() => setPrepared(true)}>
            Prepared input
          </button>
        </div>
        <div className="responsive-table"><table>
          <thead>
            <tr>
              <th>age</th><th>bilirubin</th>
              <th>albumin</th><th>sex</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{prepared ? "42.0" : "42"}</td>
              <td>{prepared ? "NaN" : "?"}</td>
              <td>3.8</td><td>"1"</td>
            </tr>
          </tbody>
        </table></div>
        <p className="caption">
          Synthetic example. Missing values are handled
          by the fitted preprocessing pipeline.
        </p>
      </section>

      <div data-scene="Training, validation and test sets">
<section className="panel">
        <Explanation title="Why split the dataset?">
          <p><strong>Training:</strong> fit the model
            and its preprocessing steps.</p>
          <p><strong>Validation:</strong> examine decision
            thresholds and evaluate selection criteria.</p>
          <p><strong>Test:</strong> evaluate the selected
            workflow on held-out records.</p>
          <p>
            Keeping these roles separate reduces the risk
            of overly optimistic performance estimates.
          </p>
        </Explanation>

        <DatasetFlow splits={splits} />
      </section>
</div>
    </SceneDeck>
  );
}

function Experiment({ evidence }: {
  evidence: Evidence;
}) {
  return (
    <SceneDeck>
      <SectionHeader
        phase="Phase 03 · Model Training and Tuning"
        title="Why do we need machine learning?"
        description="Establish a baseline first, then compare five learning algorithms."
      />
      <div data-scene="Baseline strategies"><BaselineStory evidence={evidence} /></div>
      <div data-scene="Replay cross-validation">
          <CrossValidationPlayback />
        </div>
        <div data-scene="Candidate algorithms">
        <CandidateComparison evidence={evidence} section="algorithms" />
      </div>
      <div data-scene="Comparison charts">
        <CandidateComparison evidence={evidence} section="charts" />
      </div>
      <div data-scene="Selection evidence">
        <CandidateComparison evidence={evidence} section="selection" />
      </div>
      <div data-scene="Additional comparison evidence">
        <details className="evidence-details">
          <summary>Inspect supplementary F1 and recall chart</summary>
          <ModelMetricComparison />
        </details>
        <p className="caption">
          F1 balances precision and recall. Recall measures
          how many actual positives are detected.
        </p>
      </div>
      <div data-scene="Learning step by step"><GradientLab /></div>
      <div data-scene="Training sandbox"><TrainingStudio /></div>
    </SceneDeck>
  );
}

function Evaluation({ evidence }: {
  evidence: Evidence;
}) {
  const thresholds = [...evidence.threshold_report].sort(
    (a, b) => a.Threshold - b.Threshold
  );

  const initial = thresholds.reduce(
    (best, row, i) =>
      Math.abs(row.Threshold - evidence.operating_threshold) <
      Math.abs(thresholds[best].Threshold -
        evidence.operating_threshold) ? i : best,
    0
  );


  const [index, setIndex] = useState(initial);
  const selected = thresholds[index];

  return (
    <SceneDeck>
      <SectionHeader
        phase="Phase 04 · Evaluation"
        title="Examining the scientific evidence."
        description="Performance must be interpreted alongside calibration, review capacity, costs and limitations."
      />

      <div className="metrics">
        <Metric label="Test observations"
          value={evidence.split_counts.test} />
        <Metric label="Test F1"
          value={percent(evidence.test_scorecard.F1)} />
        <Metric label="Test recall"
          value={percent(evidence.test_scorecard.Recall)} />
        <Metric label="Test ROC-AUC"
          value={evidence.test_scorecard["ROC-AUC"].toFixed(3)} />
      </div>

      <Explanation title="Where do the test results come from?">
        <p>
          The test scorecard records the evaluation on
          held-out observations. The calibration and
          threshold explorer below use validation evidence,
          not the test set.
        </p>
        <p>
          Evaluated model: {evidence.test_model_source}.
        </p>
        <p>
          Deployment model: {evidence.deployment_model_source}.
          The recorded test metrics must not be presented
          as a new independent evaluation of the refitted model.
        </p>
        <details className="evidence-details">
          <summary>Inspect the original test scorecard</summary>
          <pre>{JSON.stringify(evidence.test_scorecard, null, 2)}</pre>
        </details>
      </Explanation>

      <div data-scene="Understand calibration"><CalibrationLesson /></div>

      <section className="panel">
        <p className="eyebrow">Actual notebook evidence</p>
        <CalibrationExplorer evidence={evidence} />
<h3>Brier score comparison</h3>
        <p className="metric-meaning">
          Brier score measures the average squared error
          between predicted probabilities and actual outcomes.
          Lower is better. A negative Brier skill score means
          the model is worse than the reference baseline.
        </p>
        <div className="metrics">
          {evidence.validation_brier.map(row =>
            <Metric key={row.Strategy}
              label={row.Strategy}
              value={row["Brier Score"].toFixed(4)} />
          )}
        </div>

        <div className="notice warning">
          Brier skill score: {percent(evidence.brier_skill_score)}.
          Lower Brier loss is better. A negative skill score
          indicates worse performance than the reference.
        </div>
      </section>

      <div data-scene="Understand thresholds"><ThresholdLesson /></div>

      <section className="panel">
        <h2>Validation threshold explorer</h2>
        <p>
          Explore the thresholds already evaluated
          in the notebook. No retraining is performed.
        </p>

        <label className="range-label">
          Selected threshold
          <strong>{selected.Threshold.toFixed(6)}</strong>
        </label>

        <input type="range" min="0"
          max={thresholds.length - 1}
          step="1" value={index}
          aria-label="Validation threshold"
          onChange={event =>
            setIndex(Number(event.target.value))} />

        <div className="metrics">
          <Metric label="Recall"
            value={percent(selected.Recall)} />
          <Metric label="Precision"
            value={percent(selected.Precision)} />
          <Metric label="F1"
            value={percent(selected.F1)} />
          <Metric label="Flag rate"
            value={percent(selected["Flag Rate"])} />
          <Metric label="Total modeled cost"
            value={selected["Total Cost"].toFixed(2)} />
        </div>

        <Explanation title="How are these metrics obtained?">
          <div className="learning-formula">
            Recall = {selected.TP} / (
            {selected.TP} + {selected.FN})
            {" "}= {percent(selected.Recall)}
          </div>
          <div className="learning-formula">
            Precision = {selected.TP} / (
            {selected.TP} + {selected.FP})
            {" "}= {selected.TP + selected.FP
              ? percent(selected.Precision)
              : "Undefined; recorded convention: " +
                percent(selected.Precision)}
          </div>
          <div className="learning-formula">
            Flag rate = ({selected.TP} + {selected.FP}) /
            {" "}{selected.TN + selected.FP +
              selected.FN + selected.TP}
            {" "}= {percent(selected["Flag Rate"])}
          </div>
          <p>
            The review rate is compared with the
            notebook capacity of
            {" "}{percent(evidence.maximum_flag_rate)}.
            All displayed metrics come from the selected
            validation threshold record.
          </p>
        </Explanation>

        <details className="evidence-details">
          <summary>Inspect the selected threshold evidence</summary>
          <pre>{JSON.stringify(selected, null, 2)}</pre>
          <p className="caption">
            Source: GET /api/evidence, threshold_report.
            The total cost follows the notebook assumptions.
          </p>
        </details>

        <h3>Confusion matrix</h3>
        <div className="matrix">
          {[
            ["True negative", selected.TN],
            ["False positive", selected.FP],
            ["False negative", selected.FN],
            ["True positive", selected.TP]
          ].map(([label, count], i) =>
            <div className={
              i === 0 || i === 3 ? "correct" : "incorrect"
            } key={label}>
              <strong>{count}</strong>
              <span>{label}</span>
            </div>
          )}
        </div>

        <div className={
          selected["Flag Rate"] <= evidence.maximum_flag_rate
            ? "notice" : "notice warning"
        }>
          {selected["Flag Rate"] <= evidence.maximum_flag_rate
            ? "Within review capacity"
            : "Review capacity exceeded"}
        </div>

        <button onClick={() => setIndex(initial)}>
          Reset to nearest evaluated operating threshold
        </button>

        <p className="caption">
          Official deployment threshold:
          {" "}{evidence.operating_threshold.toFixed(6)}.
          This explorer does not change the deployed model.
        </p>
      </section>
      <div data-scene="F1 and Recall by threshold">
        <ThresholdPerformance evidence={evidence} />
      </div>
      <div data-scene="Replay validation">
          <ValidationPlayback evidence={evidence} />
        </div>
        <div data-scene="Replay final test">
          <FinalTestPlayback evidence={evidence} />
        </div>
        <div data-scene="Cost analysis">
        <CostStudio evidence={evidence} />
      </div>
      <div data-scene="GO / NO-GO">
        <ReleaseGate evidence={evidence} />
      </div>
      <div data-scene="Evaluation card">
        <EvaluationCard evidence={evidence} />
      </div>
    </SceneDeck>
  );
}

function App() {
  const [chapter, setChapter] = useState(0);
  const [evidence, setEvidence] =
    useState<Evidence | null>(null);
  const [error, setError] = useState("");

  function load() {
    setError("");
    getEvidence().then(setEvidence).catch(
      reason => setError(String(reason))
    );
  }

  useEffect(() => { load(); }, []);

  function navigate(next: number) {
    setChapter(next);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  if (error) {
    return (
      <main className="connection">
        <h1>Backend connection unavailable</h1>
        <p>{error}</p>
        <p>Start the project using make dev.</p>
        <button onClick={load}>Retry connection</button>
      </main>
    );
  }

  if (!evidence) {
    return <main className="connection">
      Loading verified scientific evidence...
    </main>;
  }

  return (
    <div className="layout">
      <aside>
        <div className="brand">
          Hepatitis.<span>ML Studio</span>
        </div>
        <p className="sidebar-caption">AIDA 1143 · LAB 3</p>
        <nav aria-label="Study chapters">
          {chapters.map((label, i) =>
            <button key={label}
              aria-current={chapter === i ? "page" : undefined}
              className={chapter === i ? "active" : ""}
              onClick={() => navigate(i)}>
              {label}
            </button>
          )}
        </nav>
        <p className="sidebar-caption">
          Academic study. Not for clinical use.
        </p>
      </aside>

      <main className="content">
        <div className="topbar">
          <span>Interactive scientific study</span>
          <div className="presentation-actions">
            <span className="connected">● Evidence loaded</span>
            <button onClick={async () => {
              try {
                if (document.fullscreenElement) {
                  await document.exitFullscreen();
                } else {
                  await document.documentElement.requestFullscreen();
                }
              } catch {
                window.alert(
                  "Use your browser fullscreen command."
                );
              }
            }}>Presentation mode</button>
          </div>
        </div>

        <div className="progress">
          <div style={{
            width: `${(chapter + 1) / chapters.length * 100}%`
          }} />
        </div>

        <div className="chapter" key={chapter}>
          {chapter === 0 && <>
            <section className="hero">
<div className="editorial-copy">
              <p className="eyebrow">
                MACHINE LEARNING ALGORITHMS I
              </p>
              <h1>From historical data<br />
                to informed review.</h1>
              <p>
                An interactive investigation of hepatitis
                outcome classification, model evaluation,
                and educational deployment.
              </p>
              <button onClick={() => navigate(1)}>
                Explore the study
              </button>
            </div>
        <EditorialPhoto
          file="research-lab.jpg"
          alt="Laboratory researcher using a microscope"
          credit="Edward Jenner / Pexels"
          href="https://www.pexels.com/photo/close-up-shot-of-a-scientist-using-a-microscope-4032274/"
        />
        </section>
            <div className="metrics">
              <Metric label="Observations"
                value={dataset.records} />
              <Metric label="Input features"
                value={dataset.features} />
              <Metric label="Selected model"
                value={evidence.model} />
            </div>
          </>}
          {chapter === 1 && <BusinessCase evidence={evidence} />}
          {chapter === 2 && <DataStory evidence={evidence} />}
          {chapter === 3 && <Experiment evidence={evidence} />}
          {chapter === 4 && <Evaluation evidence={evidence} />}
          {chapter === 5 && <SceneDeck>
            <SectionHeader
              phase="Phase 05 · Deployment"
              title="From model to application."
              description="The trained pipeline is served through a verified Python backend."
            />
            <div className="metrics">
              <Metric label="Deployment decision"
                value={evidence.deployment_decision} />
              <Metric label="Operating threshold"
                value={evidence.operating_threshold.toFixed(6)} />
            </div>
            <div data-scene="Deployment card">
              <DeploymentCard />
            </div>
            <div data-scene="Make a prediction">
              <ScoreStudio />
            </div>
            <section className="panel">
              <h2>Model provenance</h2>
              <p>Evaluated model: {evidence.test_model_source}</p>
              <p>Deployed model: {evidence.deployment_model_source}</p>
              <h3>Deployment conditions</h3>
              <ul>{evidence.conditions.map(condition =>
                <li key={condition}>{condition}</li>
              )}</ul>
              <p className="caption">
                The Score Explorer reconstructs live scores using synthetic input scenarios.
              </p>
            </section>

          </SceneDeck>}
        </div>

        <footer>
          <button disabled={chapter === 0}
            onClick={() => navigate(chapter - 1)}>
            Previous chapter
          </button>
          <span>{chapter + 1} / {chapters.length}</span>
          <button disabled={chapter === chapters.length - 1}
            onClick={() => navigate(chapter + 1)}>
            Next chapter
          </button>
        </footer>
      </main>
    </div>
  );
}

export default App;

export { BusinessCase, DataStory, Experiment, Evaluation };
