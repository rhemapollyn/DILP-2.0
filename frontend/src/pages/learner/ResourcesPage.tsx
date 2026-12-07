import { ArrowUpRight, BookMarked, ExternalLink } from "lucide-react";

import { trackResources } from "../../data/resources";
import { useLearner } from "../../state/LearnerProvider";

export default function ResourcesPage() {
  const { track, trackId } = useLearner();
  const resources = trackResources[trackId];

  return (
    <div className="resources-page">
      <div className="page-head">
        <div className="page-head__main">
          <p className="eyebrow">Resources</p>
          <h1>{track.name} reference shelf</h1>
          <p className="page-lede">
            The documentation and practice sites your lessons link to. Read them alongside the
            lesson, not instead of it — every activity still has to be completed here.
          </p>
        </div>
        <div className="page-head__actions">
          <span className="chip chip--blue">
            <BookMarked size={11} /> {resources.length} sources
          </span>
        </div>
      </div>

      <div className="resource-grid">
        {resources.map((resource) => (
          <a
            key={resource.url}
            className="resource-card"
            href={resource.url}
            target="_blank"
            rel="noreferrer noopener"
          >
            <strong>
              {resource.label} <ArrowUpRight size={13} aria-hidden="true" />
            </strong>
            <span>{resource.note}</span>
            <em>
              Open source <ExternalLink size={11} aria-hidden="true" />
            </em>
          </a>
        ))}
      </div>

      <section className="panel panel--tip">
        <h2>How to use these</h2>
        <p className="side-copy">
          Bookmark the source you keep returning to, then bring the problem back to your workspace.
          Submissions are judged on the work you produce, not on the reading you did.
        </p>
      </section>
    </div>
  );
}
