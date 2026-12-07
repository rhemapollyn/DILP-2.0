import { AlertTriangle, BookOpen, CheckCircle2, ListChecks, PlayCircle, Target } from "lucide-react";

import type { TeachGuide } from "../../data/teaching";

/**
 * The taught part of a lesson. It always renders before any practical work:
 * introduction, concept, vocabulary, demonstration, guided practice and the
 * independent brief with success criteria.
 */
export function LessonTeach({ guide }: { guide: TeachGuide }) {
  return (
    <section className="teach" aria-labelledby="teach-heading">
      <header className="teach__head">
        <span className="teach__badge">Learn first</span>
        <h2 id="teach-heading">Before you practise</h2>
        <p>{guide.introduction}</p>
      </header>

      <div className="teach__step">
        <span className="teach__num">1</span>
        <div>
          <h3>
            <BookOpen size={16} aria-hidden="true" /> {guide.concept.heading}
          </h3>
          {guide.concept.paragraphs.map((paragraph) => (
            <p key={paragraph.slice(0, 32)}>{paragraph}</p>
          ))}
        </div>
      </div>

      <div className="teach__step">
        <span className="teach__num">2</span>
        <div>
          <h3>
            <ListChecks size={16} aria-hidden="true" /> Key terms
          </h3>
          <dl className="teach-terms">
            {guide.terms.map((term) => (
              <div key={term.term}>
                <dt>{term.term}</dt>
                <dd>{term.meaning}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="teach__step">
        <span className="teach__num">3</span>
        <div>
          <h3>
            <PlayCircle size={16} aria-hidden="true" /> {guide.demonstration.heading}
          </h3>
          {guide.demonstration.paragraphs.map((paragraph) => (
            <p key={paragraph.slice(0, 32)}>{paragraph}</p>
          ))}

          {guide.demonstration.code && (
            <figure className="teach-code">
              <figcaption>{guide.demonstration.codeHeading ?? "Example"}</figcaption>
              <pre>
                <code>{guide.demonstration.code}</code>
              </pre>
            </figure>
          )}

          {guide.demonstration.codeLines && (
            <ul className="teach-code-lines">
              {guide.demonstration.codeLines.map((line) => (
                <li key={line.line}>
                  <code>{line.line}</code>
                  <span>{line.meaning}</span>
                </li>
              ))}
            </ul>
          )}

          <ol className="teach-steps">
            {guide.demonstration.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      </div>

      <div className="teach__step">
        <span className="teach__num">4</span>
        <div>
          <h3>
            <Target size={16} aria-hidden="true" /> {guide.guided.heading}
          </h3>
          <ol className="teach-steps">
            {guide.guided.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      </div>

      <div className="teach__step">
        <span className="teach__num">5</span>
        <div>
          <h3>
            <CheckCircle2 size={16} aria-hidden="true" /> {guide.independent.heading}
          </h3>
          <ol className="teach-steps">
            {guide.independent.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <div className="teach-success">
            <strong>You have finished when:</strong>
            <ul>
              {guide.independent.success.map((item) => (
                <li key={item}>
                  <CheckCircle2 size={12} aria-hidden="true" /> {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <aside className="teach-mistakes">
        <AlertTriangle size={17} aria-hidden="true" />
        <div>
          <strong>Common mistakes to avoid</strong>
          <ul>
            {guide.mistakes.map((mistake) => (
              <li key={mistake}>{mistake}</li>
            ))}
          </ul>
        </div>
      </aside>
    </section>
  );
}
