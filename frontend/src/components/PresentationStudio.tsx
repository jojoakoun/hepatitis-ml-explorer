/** Focused presentation scenes and interactive business constraints. */

import {
  Children,
  isValidElement,
  useRef,
  useState,
  type ReactNode
} from "react";

import dataset from "../evidence/dataset-summary.json";

type SceneProps = {
  children?: ReactNode;
  phase?: string;
  title?: string;
  className?: string;
  "data-scene"?: string;
};

const sceneNames: Record<string, string> = {
  DataSnapshot: "Data overview",
  PipelineLab: "Pipeline laboratory",
  BaselineStory: "Baselines",
  CandidateComparison: "Model comparison",
  GradientLab: "Learning animation",
  TrainingStudio: "Training sandbox",
  CalibrationLesson: "Understand calibration",
  ThresholdLesson: "Understand thresholds",
  Explanation: "Scientific interpretation",
  ScoreStudio: "Live score explorer",
  DriftStory: "Monitoring and drift"
};

function componentName(node: ReactNode) {
  if (!isValidElement(node)) return "";

  return typeof node.type === "function"
    ? node.type.name : "";
}

function findHeading(node: ReactNode): string {
  if (!isValidElement<SceneProps>(node)) return "";

  if (node.props["data-scene"]) {
    return node.props["data-scene"];
  }

  if (node.type === "h2" || node.type === "h3") {
    return Children.toArray(node.props.children)
      .filter(value => typeof value === "string")
      .join(" ");
  }

  for (const child of Children.toArray(node.props.children)) {
    const heading = findHeading(child);
    if (heading) return heading;
  }

  return "";
}

function getLabel(node: ReactNode, index: number) {
  const name = componentName(node);

  if (sceneNames[name]) return sceneNames[name];

  if (isValidElement<SceneProps>(node)) {
    if (node.props.className === "metrics") {
      return "Results overview";
    }
  }

  return findHeading(node) || `Scene ${index + 1}`;
}

export function SceneDeck({ children }: {
  children: ReactNode;
}) {
  const nodes = Children.toArray(children);

  const hasHeader =
    isValidElement<SceneProps>(nodes[0]) &&
    Boolean(nodes[0].props.phase);

  const header = hasHeader ? nodes[0] : null;
  const items = hasHeader ? nodes.slice(1) : nodes;

  const scenes: { label: string; content: ReactNode }[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];

    // Keep summary metrics with the associated introduction.
    if (
      isValidElement<SceneProps>(item) &&
      item.props.className === "metrics" &&
      ["DataSnapshot", "Explanation"].includes(
        componentName(items[i + 1])
      )
    ) {
      const next = items[++i];

      scenes.push({
        label: getLabel(next, i),
        content: <>{item}{next}</>
      });
    } else {
      scenes.push({
        label: getLabel(item, i),
        content: item
      });
    }
  }

  const [active, setActive] =
    useState<number | null>(null);

  const [visited, setVisited] = useState<number[]>([]);
  const deck = useRef<HTMLDivElement>(null);

  function navigate(next: number) {
    setActive(next);
    setVisited(previous =>
      previous.includes(next)
        ? previous
        : [...previous, next]
    );
  }

  async function expandScene() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await deck.current?.requestFullscreen();
      }
    } catch {
      window.alert("Use your browser fullscreen command.");
    }
  }

  if (!scenes.length) return <>{header}</>;

  return (
    <div className="scene-deck gallery-deck" ref={deck}>
      {header}

      {active === null ? (
        <>
          <div className="gallery-heading">
            <div>
              <p className="eyebrow">Explore this phase</p>
              <h2>Choose a section</h2>
              <p>
                Open a section to view its results,
                explanations and interactive evidence.
              </p>
            </div>
            <span>{scenes.length} sections</span>
          </div>

          <div className="scene-gallery">
            {scenes.map((scene, i) =>
              <button className="gallery-card"
                key={i}
                onClick={() => navigate(i)}>
                <span className="gallery-number">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <strong>{scene.label}</strong>
                <span className="gallery-link">
                  Explore section →
                </span>
              </button>
            )}
          </div>
        </>
      ) : (

    <div className="gallery-toolbar scene-navigation">
      <div className="scene-navigation-row">
        <button
          className="section-index-button"
          onClick={() => setActive(null)}
          title="Return to all sections"
        >
          <span aria-hidden="true">▦</span> All sections
        </button>

        <div className="scene-navigation-title">
          <small>Section {active + 1} of {scenes.length}</small>
          <strong>{scenes[active].label}</strong>
        </div>

        <div className="scene-navigation-actions">
          <button
            disabled={active === 0}
            onClick={() => navigate(active - 1)}
            title="Previous section"
          >
            ‹ Previous
          </button>

          <button
            className="primary-action"
            disabled={active === scenes.length - 1}
            onClick={() => navigate(active + 1)}
            title="Next section"
          >
            Next ›
          </button>

          <button
            onClick={expandScene}
            title="Toggle section fullscreen"
            aria-label="Toggle section fullscreen"
          >
            ⛶
          </button>
        </div>
      </div>

      <div
        className="scene-navigation-progress"
        role="progressbar"
        aria-label="Section progress"
        aria-valuemin={0}
        aria-valuemax={scenes.length}
        aria-valuenow={active + 1}
      >
        <div style={{
          width: `${(active + 1) / scenes.length * 100}%`
        }} />
      </div>
    </div>

      )}

      <div className="scene-scroll"
        hidden={active === null}>
        {scenes.map((scene, i) =>
          visited.includes(i) &&
          <div className="scene-content"
            key={i}
            hidden={active !== i}>
            {scene.content}
          </div>
        )}
      </div>


    </div>
  );
}

export function EditorialPhoto({
  file, alt, credit, href
}: {
  file: string;
  alt: string;
  credit: string;
  href: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <figure className="editorial-photo">
      {failed
        ? <div className="photo-fallback">
            Scientific research
            <small>Local image unavailable</small>
          </div>
        : <img src={`/images/${file}`} alt={alt}
            onError={() => setFailed(true)} />
      }

      <figcaption>
        Editorial illustration ·{" "}
        <a href={href} target="_blank" rel="noreferrer">
          {credit}
        </a>
      </figcaption>
    </figure>
  );
}

export function ConstraintStudio({
  maximumFlagRate
}: {
  maximumFlagRate: number;
}) {
  const initialCapacity = Math.round(maximumFlagRate * 100);

  const [capacity, setCapacity] = useState(initialCapacity);
  const [recall, setRecall] = useState(75);

  const slots = Math.floor(dataset.records * capacity / 100);
  const required = Math.ceil(dataset.positive * recall / 100);
  const feasible = required <= slots;

  return (
    <section className="constraint-studio">
      <header className="chapter-header">
        <p className="eyebrow">Phase 01 · Problem formulation</p>
        <h1>The challenge of limited review capacity.</h1>
        <p>
          Can we capture the required positive outcomes
          without reviewing more records than our resources allow?
        </p>
      </header>

      <div className="constraint-columns">
        <div className="constraint-card">
          <p className="eyebrow">01 · Operational constraint</p>
          <h2>Review capacity</h2>

          <div className="constraint-value">{capacity}%</div>

          <label>
            Maximum percentage of all records to review
            <input type="range" min="5" max="100" step="1"
              value={capacity}
              onChange={e => setCapacity(Number(e.target.value))}
            />
          </label>

          <div className="seat-grid" role="img"
            aria-label={`${slots} of ${dataset.records} review seats available`}>
            {Array.from({ length: dataset.records }, (_, i) =>
              <span key={i}
                className={`review-seat ${i < slots ? "allocated" : ""}`}>
                <i />
              </span>
            )}
          </div>

          <div className="constraint-count">
            <strong>{slots}</strong>
            <span>of {dataset.records} review seats</span>
          </div>

          <code>
            floor({dataset.records} × {capacity}%) = {slots}
          </code>
        </div>

        <div className="constraint-card">
          <p className="eyebrow">02 · Performance objective</p>
          <h2>Target recall</h2>

          <div className="constraint-value orange">{recall}%</div>

          <label>
            Minimum percentage of actual positives to capture
            <input type="range" min="0" max="100" step="1"
              value={recall}
              onChange={e => setRecall(Number(e.target.value))}
            />
          </label>

          <div className="positive-grid" role="img"
            aria-label={`${required} of ${dataset.positive} positive records required`}>
            {Array.from({ length: dataset.positive }, (_, i) =>
              <span key={i}
                className={`positive-person ${i < required ? "required" : ""}`}>
                <i />
              </span>
            )}
          </div>

          <div className="constraint-count">
            <strong>{required}</strong>
            <span>of {dataset.positive} positives</span>
          </div>

          <code>
            ceil({dataset.positive} × {recall}%) = {required}
          </code>
        </div>
      </div>

      <div className="constraint-result" aria-live="polite">
        <div>
          <p className="eyebrow">03 · Feasibility</p>
          <h2>{feasible
            ? "Mathematically feasible"
            : "Mathematically impossible"}</h2>
          <p>{feasible
            ? `${availableText(slots - required)} remain after meeting the target.`
            : `${required - slots} additional review seats are needed.`}</p>
        </div>

        <div>
          <span>Required precision at full capacity</span>
          <strong>{feasible && slots
            ? `${(required / slots * 100).toFixed(2)}%`
            : "Infeasible"}</strong>
          <code>{required} / {slots}</code>
        </div>

        <button onClick={() => {
          setCapacity(initialCapacity);
          setRecall(75);
        }}>Reset scenario</button>
      </div>

      <p className="caption">
        Academic assumptions: missed positive cost = 10 units;
        review cost = 1 unit. Capacity and recall use different
        denominators. Theoretical feasibility is not measured
        model performance. Seats represent aggregate counts.
      </p>
    </section>
  );
}

function availableText(count: number) {
  return `${count} review seat${count === 1 ? "" : "s"}`;
}
