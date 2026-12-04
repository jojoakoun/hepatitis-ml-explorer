import LearningReflection from "../features/LearningReflection";
import { NavigationIcon } from "../components/ScientificVisuals";
/** Main research workspace and presentation navigation. */

import { useEffect, useState } from "react";

import {
  BusinessCase,
  DataStory,
  Experiment,
  Evaluation
} from "./App";

import { getEvidence, type Evidence } from "../services/api";
import { SceneDeck } from "../components/PresentationStudio";
import { DeploymentCard } from "../features/ReleaseStudio";
import { ScoreStudio } from "../features/ModelStudio";

import dataset from "../evidence/dataset-summary.json";

const pages = [
  { number: "00", title: "Overview", icon: "⌂" },
  { number: "01", title: "Problem Formulation", icon: "◎" },
  { number: "02", title: "Data Preparation", icon: "▦" },
  { number: "03", title: "Model Training", icon: "↗" },
  { number: "04", title: "Evaluation", icon: "▥" },
  { number: "05", title: "Deployment", icon: "◇" },
  { number: "06", title: "About the Project", icon: "○" }
];

function AuthorPhoto() {
  const [missing, setMissing] = useState(false);

  return missing
    ? <span className="author-avatar">JA</span>
    : <img className="author-avatar"
        src="/images/author.jpeg"
        alt="Joël Akoun"
        onError={() => setMissing(true)} />;
}

function Photo({ file, alt, credit }: {
  file: string;
  alt: string;
  credit: string;
}) {
  const [missing, setMissing] = useState(false);

  return (
    <figure className="workspace-photo">
      {missing
        ? <div className="workspace-photo-fallback">
            Editorial image unavailable
          </div>
        : <img src={`/images/${file}`} alt={alt}
            onError={() => setMissing(true)} />}
      <figcaption>{credit} · Pexels</figcaption>
    </figure>
  );
}


function ChapterHero({ page }: { page: number }) {
  const chapters = [
    ["Every model starts with a question.",
     "Define our objective and decision constraints.",
     "hero-problem.jpg"],
    ["Good models start with good data.",
     "Follow the transformation of the original features.",
     "hero-data.jpg"],
    ["Finding the right model.",
     "Compare algorithms and explore how models learn.",
     "hero-training.jpg"],
    ["Let the evidence decide.",
     "Evaluate performance, reliability and decision costs.",
     "hero-evaluation.jpg"],
    ["From model to implementation.",
     "Explore the verified model and its decisions.",
     "hero-deployment.jpg"]
  ];

  const [title, description, file] = chapters[page - 1];

  return (
    <section className="chapter-hero">
      <div>
        <p className="eyebrow">{pages[page].title}</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <Photo key={file} file={file}
        alt={pages[page].title}
        credit="Research illustration" />
    </section>
  );
}

function Overview({ navigate }: {
  navigate: (page: number) => void;
}) {
  return (
    <div className="overview-page">
      <div className="workspace-hero">
        <div className="workspace-hero-copy">
          <p className="eyebrow">
            Applied machine learning · AIDA 1143
          </p>

          <h1>From data to evidence.</h1>

          <p className="workspace-lead">
            Can machine learning help identify historical
            hepatitis outcomes within limited review capacity?
          </p>

          <button className="workspace-primary"
            onClick={() => navigate(1)}>
            Explore the research →
          </button>

          <p className="caption">
            Applied Machine Learning Research
          </p>
        </div>

        <Photo file="hero-overview.jpg"
          alt="Scientists working in a research laboratory"
          credit="Artem Podrez" />
      </div>

      <div className="workspace-stat-grid">
        {[
          ["Historical records", dataset.records],
          ["Original features", dataset.features],
          ["Candidate models", 5],
          ["Research phases", 5]
        ].map(([label, value]) =>
          <article className="workspace-stat" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </article>
        )}
      </div>

      <section className="workspace-panel">
        <p className="eyebrow">Research workflow</p>
        <h2>Five phases. One research question.</h2>

        <div className="overview-workflow">
          {pages.slice(1, 6).map((page, index) =>
            <button key={page.number}
              onClick={() => navigate(index + 1)}>
              <small>Phase {page.number}</small>
              <strong>{page.title}</strong>
              <span>Explore →</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
}


function AboutProject() {
  return (
    <div className="research-about">
      <section className="research-profile">
        <img
          src="/images/author.jpeg"
          alt="Joël Akoun"
          className="research-portrait"
        />

        <div>
          <p className="eyebrow">Research and development</p>
          <h1>Joël Akoun</h1>
          <h3>Artificial Intelligence &amp; Data Analytics</h3>
          <p>Red Deer Polytechnic · Fall 2026</p>

          <a className="research-linkedin"
            href="https://www.linkedin.com/in/joelakoun/"
            target="_blank"
            rel="noopener noreferrer">
            <svg width="20" height="20"
              viewBox="0 0 24 24" fill="currentColor"
              aria-hidden="true">
              <path d="M3 3h18v18H3z" opacity=".15"/>
              <path d="M5 9h3v10H5z M5 5h3v3H5z
                M10 9h3v1.5c1-2 6-3 6 3V19h-3v-5
                c0-3-3-3-3 0v5h-3z"/>
            </svg>
            Connect on LinkedIn
          </a>
        </div>
      </section>

      <section className="workspace-panel">
        <p className="eyebrow">Project overview</p>
        <h2>From research to implementation.</h2>
        <p>
          I developed Hepatitis ML Studio to explore
          historical hepatitis outcome classification.
          The project connects business requirements,
          data preparation, model development,
          scientific evaluation and implementation.
        </p>

        <div className="research-contributions">
          {[
            ["Data engineering",
             "Reproducible data preparation and preprocessing."],
            ["Machine learning",
             "Baseline comparison, model selection and tuning."],
            ["Scientific evaluation",
             "Independent testing, calibration and decision analysis."],
            ["Software engineering",
             "An interactive React application with FastAPI."]
          ].map(([title, description], index) =>
            <article key={title}>
              <small>0{index + 1}</small>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          )}
        </div>

        <h3>Technology stack</h3>

        <div className="research-technologies">
          {[
            "Python", "Pandas", "NumPy",
            "Scikit-learn", "FastAPI",
            "React", "TypeScript", "Recharts"
          ].map(name => <span key={name}>{name}</span>)}
        </div>

        <details className="evidence-details">
          <summary>Research scope and limitations</summary>
          <p>
            This project evaluates historical classification.
            Clinical use requires independent validation.
            See the Deployment Card for the release conditions.
          </p>
        </details>

        <details className="evidence-details">
          <summary>Photography credits</summary>
          <p>Editorial illustrations sourced from Pexels.</p>
          <a href="https://www.pexels.com/license/"
            target="_blank" rel="noopener noreferrer">
            Photography license
          </a>
        </details>
      </section>
    </div>
  );
}

function Deployment({ evidence }: {
  evidence: Evidence;
}) {
  return (
    <SceneDeck>
      <div data-scene="Deployment Card">
        <DeploymentCard />
      </div>

      <div data-scene="Make a prediction">
        <ScoreStudio />
      </div>

      <section className="workspace-panel"
        data-scene="Model identity">
        <p className="eyebrow">Verified model</p>
        <h2>Which model is running?</h2>

        <table>
          <tbody>
            <tr><th>Model</th><td>{evidence.model}</td></tr>
            <tr><th>Training source</th>
              <td>{evidence.deployment_model_source}</td></tr>
            <tr><th>Operating threshold</th>
              <td>{evidence.operating_threshold.toFixed(6)}</td></tr>
            <tr><th>Release decision</th>
              <td>{evidence.deployment_decision}</td></tr>
            <tr><th>Clinical use</th><td>Not authorized</td></tr>
          </tbody>
        </table>

        <details className="evidence-details">
          <summary>Verify model checksum</summary>
          <code className="decision-hash">
            {evidence.model_sha256}
          </code>
        </details>

        <h3>Release conditions</h3>
        <ol>
          {evidence.conditions.map(condition =>
            <li key={condition}>{condition}</li>
          )}
        </ol>
      </section>


    </SceneDeck>
  );
}

export default function StudioApp() {
  const [page, setPage] = useState(0);
  const [sidebar, setSidebar] = useState(true);
  const [evidence, setEvidence] = useState<Evidence | null>(null);
  const [error, setError] = useState("");
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    let active = true;

    getEvidence()
      .then(data => {
        if (active) setEvidence(data);
      })
      .catch(reason => {
        if (active) setError(String(reason));
      });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    const update = () =>
      setFullscreen(Boolean(document.fullscreenElement));

    document.addEventListener("fullscreenchange", update);

    return () =>
      document.removeEventListener("fullscreenchange", update);
  }, []);

  function navigate(next: number) {
    setPage(next);
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      window.alert("Use the browser fullscreen command.");
    }
  }

  return (
    <div className={`studio-shell ${
      sidebar ? "" : "sidebar-hidden"
    }`}>
      <header className="workspace-topbar" data-presentation-revision="research-final">
        <div className="workspace-topbar-brand">


          <div>
            <strong>Hepatitis ML Studio</strong>
            <span>Machine Learning Algorithms I</span>
          </div>
        </div>

        <div className="workspace-topbar-actions">
          <button className="workspace-fullscreen"
            onClick={toggleFullscreen}>
            {fullscreen ? "Exit fullscreen" : "Presentation mode"}
          </button>


        </div>
      </header>

      <aside className="workspace-sidebar">
        <div className="sidebar-brand">
          <strong>ML Studio</strong>
          <button className="sidebar-collapse"
            aria-label={sidebar ? "Collapse sidebar" : "Expand sidebar"}
            aria-expanded={sidebar}
            onClick={() => setSidebar(value => !value)}>
            {sidebar ? "‹" : "›"}
          </button>
        </div>
        <p className="sidebar-label">Workspace</p>

        <nav aria-label="Project navigation">
          {pages.map((item, index) =>
            <button key={item.number}
              title={item.title}
              aria-label={item.title}
              className={page === index ? "active" : ""}
              aria-current={page === index ? "page" : undefined}
              onClick={() => navigate(index)}>
              <NavigationIcon index={index} />
              <span className="navigation-title">
                {item.title}
              </span>
            </button>
          )}
        </nav>

        <div className="workspace-sidebar-end">
          <span className="sidebar-label">Academic research</span>
          <strong>AIDA 1143</strong>
          <span>Fall 2026</span>
          <span>Applied ML Research</span>
        </div>
      </aside>

      <main className="studio-workspace">
        <div className="workspace-breadcrumb">
          Research workspace / {pages[page].title}
        </div>

        {page === 0 && <Overview navigate={navigate} />}
        {page === 6 && <>
          <AboutProject />
          <LearningReflection />
        </>}

        {page >= 1 && page <= 5 && <>
          <ChapterHero page={page} />
          {!evidence && !error &&
            <p role="status">Loading research evidence...</p>}
          {error &&
            <p role="alert">Unable to load evidence: {error}</p>}

          {evidence && <div key={page}
            className="workspace-chapter">
            {page === 1 && <BusinessCase evidence={evidence} />}
            {page === 2 && <DataStory evidence={evidence} />}
            {page === 3 && <Experiment evidence={evidence} />}
            {page === 4 && <Evaluation evidence={evidence} />}
            {page === 5 && <Deployment evidence={evidence} />}
          </div>}
        </>}

        <footer className="workspace-footer">
          <button disabled={page === 0}
            onClick={() => navigate(page - 1)}>
            ← Previous chapter
          </button>

          <span>{pages[page].title}</span>

          <button disabled={page === pages.length - 1}
            onClick={() => navigate(page + 1)}>
            Next chapter →
          </button>
        </footer>
      </main>
    </div>
  );
}
