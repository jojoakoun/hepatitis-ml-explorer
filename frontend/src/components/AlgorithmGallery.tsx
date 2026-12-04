/** Illustrate the learning principles of the candidate algorithms. */

import "../styles/algorithm-gallery.css";

const colors = {
  primary: "var(--theme-burgundy, #54283c)",
  secondary: "var(--theme-rosewood, #85546b)",
  accent: "var(--theme-sand, #b68b59)",
};

const families: Record<string, string> = {
  "Logistic Regression": "Probability estimation",
  "Decision Tree": "Rule-based learning",
  "Random Forest": "Ensemble learning",
  "SVM (RBF)": "Boundary-based learning",
  KNN: "Distance-based learning",
};

function Tree({ x = 80, scale = 1 }) {
  return (
    <g transform={`translate(${x - 40 * scale}, 10) scale(${scale})`}>
      <path d="M40 18V32H12V48M40 32H68V48"
        stroke={colors.secondary} strokeWidth="2.5"
        fill="none" />
      <rect x="28" y="4" width="24" height="18" rx="4"
        fill={colors.primary} />
      <rect x="0" y="48" width="24" height="16" rx="4"
        fill={colors.accent} />
      <rect x="56" y="48" width="24" height="16" rx="4"
        fill={colors.secondary} />
    </g>
  );
}

function AlgorithmDiagram({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 160 100" role="img"
      aria-label={`Conceptual illustration of ${name}`}>
      {name === "Logistic Regression" && (
        <>
          <path d="M15 15V84H147" stroke={colors.accent}
            strokeWidth="1.5" fill="none" />
          <path d="M20 78C75 78 78 20 143 20"
            stroke={colors.primary} strokeWidth="4"
            fill="none" strokeLinecap="round" />
          <text x="19" y="12" fontSize="9"
            fill={colors.secondary}>P(y = 1)</text>
        </>
      )}

      {name === "Decision Tree" && <Tree scale={1.2} />}

      {name === "Random Forest" && (
        <>
          {[30, 80, 130].map(x =>
            <g key={x}>
              <Tree x={x} scale={0.52} />
              <path d={`M${x} 49L80 76`}
                stroke={colors.accent} fill="none" />
            </g>
          )}
          <rect x="53" y="76" width="54" height="19"
            rx="4" fill={colors.primary} />
          <text x="80" y="89" textAnchor="middle"
            fill="white" fontSize="10">Combine</text>
        </>
      )}

      {name === "SVM (RBF)" && (
        <>
          <path d="M15 18Q90 8 80 51T143 90"
            fill="none" stroke={colors.primary}
            strokeWidth="2.5" strokeDasharray="5 3" />
          {[[25,40],[45,52],[29,68],[61,72],[49,85]]
            .map(([x,y]) =>
              <circle key={`${x}-${y}`} cx={x} cy={y}
                r="5" fill={colors.secondary} />
            )}
          {[[94,19],[125,23],[109,39],[139,45],[119,60]]
            .map(([x,y]) =>
              <circle key={`${x}-${y}`} cx={x} cy={y}
                r="5" fill={colors.accent} />
            )}
        </>
      )}

      {name === "KNN" && (
        <>
          <circle cx="81" cy="48" r="29"
            fill="#eee2e7" stroke={colors.secondary}
            strokeWidth="2" strokeDasharray="4 3" />
          {[[25,20],[40,80],[64,38],[73,64],[100,40],[128,72]]
            .map(([x,y], index) =>
              <circle key={`${x}-${y}`} cx={x} cy={y}
                r="5" fill={index < 4
                  ? colors.secondary : colors.accent} />
            )}
          <path d="M81 41L88 48L81 55L74 48Z"
            fill={colors.primary} />
        </>
      )}
    </svg>
  );
}

export function AlgorithmGallery({
  descriptions,
}: {
  descriptions: Record<string, string>;
}) {
  return (
    <section className="algorithm-gallery">
      <header className="algorithm-introduction">
        <p className="eyebrow">02 · Introduce learning</p>
        <h2>Five algorithms. Five ways to learn.</h2>
        <p>Can a trained model outperform simple rules?</p>

        <div className="algorithm-statistics">
          {[
            ["5", "Candidate models"],
            ["5", "Shared CV folds"],
            ["F1", "Selection metric"],
          ].map(([value, label]) =>
            <div key={label}>
              <strong>{value}</strong>
              <span>{label}</span>
            </div>
          )}
        </div>
      </header>

      <div className="algorithm-grid">
        {Object.entries(descriptions).map(([name, description]) =>
          <article className="algorithm-card" key={name}>
            <div className="algorithm-illustration">
              <AlgorithmDiagram name={name} />
            </div>
            <div className="algorithm-copy">
              <h3>{name}</h3>
              <span className="algorithm-family">
                {families[name]}
              </span>
              <p>{description}</p>
            </div>
          </article>
        )}
      </div>

      <aside className="algorithm-reading">
        <strong>How do we compare them fairly?</strong>
        <p>
          All five candidates use the same training folds,
          a consistent evaluation protocol and F1 as
          the primary selection metric.
        </p>
      </aside>

      <p className="caption">
        Conceptual illustrations, not measured model outputs.
      </p>
    </section>
  );
}
