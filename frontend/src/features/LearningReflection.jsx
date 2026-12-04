import { themeColors } from "../styles/theme-colors";
/** Personal reflection on the completed research project. */
import release from "../evidence/release-evidence.json";
const learning = [
    {
        title: "Problem Formulation",
        description: "I learned to translate a business problem into " +
            "measurable objectives, constraints and success criteria."
    },
    {
        title: "Data Preparation",
        description: "I learned how missing values, outliers, encoding " +
            "and scaling affect model performance."
    },
    {
        title: "Model Development",
        description: "I learned to compare algorithms against baselines " +
            "and select a model using cross-validation."
    },
    {
        title: "Model Evaluation",
        description: "I learned to interpret F1, recall, precision " +
            "and ROC-AUC on unseen data."
    },
    {
        title: "Probability Calibration",
        description: "I learned that good classification performance " +
            "does not necessarily mean reliable probabilities."
    },
    {
        title: "Decision-Making",
        description: "I learned to connect model performance with " +
            "review capacity, error costs and release requirements."
    },
    {
        title: "Model Implementation",
        description: "I learned to connect a trained Python model " +
            "to a React application through FastAPI."
    },
    {
        title: "Technical Communication",
        description: "I learned to explain technical results through " +
            "clear language, visual evidence and interactive experiments."
    }
];
export default function LearningReflection() {
    return (<section className="learning-reflection">
      <header className="reflection-header">
        <p className="eyebrow">Personal reflection</p>
        <h2>My Learning Journey</h2>
        <p>
          This project taught me that machine learning
          is not just about training a model.
          It is about defining a problem, testing assumptions,
          evaluating evidence and making informed decisions.
        </p>
      </header>

      <div className="reflection-grid">
        {learning.map((item, index) => <article key={item.title}>
            <span className="reflection-number">
              {String(index + 1).padStart(2, "0")}
            </span>
            <h3>{item.title}</h3>
            <p>{item.description}</p>
          </article>)}
      </div>

      <section className="reflection-lessons">
        <p className="eyebrow">
          From experiments to understanding
        </p>

        <h2>Three important lessons.</h2>

        <article>
          <h3>Machine learning must justify its value.</h3>

          <div className="reflection-bar">
            <div>
              <span>Best no-skill baseline F1</span>
              <strong>35.42%</strong>
            </div>
            <div className="reflection-track">
              <div style={{
            width: "35.42%",
            background: themeColors.sandDark
        }}/>
            </div>
          </div>

          <div className="reflection-bar">
            <div>
              <span>Selected model CV F1</span>
              <strong>63.05%</strong>
            </div>
            <div className="reflection-track">
              <div style={{ width: "63.05%" }}/>
            </div>
          </div>

          <p>
            I learned why a baseline is necessary before
            evaluating a more complex model.
          </p>
          <small>
            Recorded mean cross-validation F1.
            Higher is better.
          </small>
        </article>

        <article>
          <h3>Classification and calibration are different.</h3>

          <div className="reflection-metrics">
            <div>
              <span>Baseline Brier score</span>
              <strong>
                {release.evaluation.baseline_brier.toFixed(5)}
              </strong>
            </div>

            <div>
              <span>Model Brier score</span>
              <strong>
                {release.evaluation.model_brier.toFixed(5)}
              </strong>
            </div>
          </div>

          <p>
            I learned that a model can rank observations
            effectively while producing probabilities
            that require further validation.
          </p>

          <small>
            Validation Brier score measures probability error.
            Lower is better.
          </small>
        </article>

        <article>
          <h3>Deployment requires more than performance.</h3>

          <strong className="reflection-decision">
            {release.deployment.deployment_decision}
          </strong>

          <p>
            I learned to evaluate performance against
            operational requirements, costs, uncertainty
            and release conditions.
          </p>
        </article>
      </section>

      <section className="reflection-conclusion">
        <p>My key takeaway</p>
        <h2>A good model is more than a good score.</h2>
        <p>
          A reliable machine learning project requires
          a clear objective, reproducible experiments,
          independent evaluation and transparent decisions.
        </p>
      </section>
    </section>);
}
