import { Link } from "react-router-dom";
import { ArrowRight, CalendarClock, Check, Clock, Flag, Users } from "lucide-react";

import { ProgressBar } from "../../components/common";
import { getProjects } from "../../data/projects";
import { useLearner } from "../../state/LearnerProvider";

export default function ProjectsPage() {
  const { trackId, track, projectProgress } = useLearner();
  const projects = getProjects(trackId);

  const withProgress = projects.map((project) => {
    const progress = projectProgress(project.id);
    const done = project.milestones.filter((milestone) => progress.milestones[milestone.id]).length;
    return {
      project,
      progress,
      done,
      percent: Math.round((done / project.milestones.length) * 100),
    };
  });

  const active = withProgress.filter(
    ({ progress }) => progress.status === "in-progress" || progress.status === "submitted" || progress.status === "passed",
  );
  const available = withProgress.filter(({ progress }) => progress.status === "not-started");

  return (
    <div className="projects">
      <div className="page-head">
        <div className="page-head__main">
          <p className="eyebrow">Project Centre</p>
          <h1>Build something real</h1>
          <p className="page-lede">
            Projects run alongside the weekly lessons. The workspace, deliverables and team tools
            adapt to the {track.name} track — you always submit in the format your work actually
            takes.
          </p>
        </div>
        <div className="page-head__actions">
          <span className="chip chip--blue">
            <Flag size={11} /> {active.length} active
          </span>
          <span className="chip">{projects.length} projects</span>
        </div>
      </div>

      <section className="project-highlight">
        <div>
          <span className="chip chip--navy">Graduation project</span>
          <h2>{projects[2].title}</h2>
          <p>{projects[2].summary} Opens in Month 3, managed here in the Project Centre.</p>
        </div>
        <Link className="btn btn--gold btn--sm" to={`/projects/${projects[2].id}`}>
          View brief <ArrowRight size={14} />
        </Link>
      </section>

      <h2 className="section-title">In progress</h2>
      {active.length === 0 && <div className="empty-state">Nothing started yet — pick a project below.</div>}
      <div className="project-grid">
        {active.map(({ project, progress, done, percent }) => (
          <article key={project.id} className="project-card">
            <div className="project-card__top">
              <span className={`chip ${progress.status === "submitted" ? "chip--mint" : "chip--blue"}`}>
                {progress.status === "submitted" ? "Submitted" : `${percent}% complete`}
              </span>
              <span className="chip">
                {project.kind === "team" ? <Users size={11} /> : null}
                {project.kind === "team" ? "Team" : "Solo"}
              </span>
            </div>
            <h3>{project.title}</h3>
            <p>{project.summary}</p>
            <ProgressBar value={percent} label={`${project.title} milestones`} size="sm" tone={percent === 100 ? "mint" : "blue"} />
            <div className="project-card__meta">
              <span>
                <Check size={13} /> {done}/{project.milestones.length} milestones
              </span>
              <span>
                <CalendarClock size={13} /> Due {project.due}
              </span>
            </div>
            <Link className="btn btn--sm btn--block" to={`/projects/${project.id}`}>
              Open project <ArrowRight size={14} />
            </Link>
          </article>
        ))}
      </div>

      <h2 className="section-title">Available</h2>
      <div className="project-grid">
        {available.map(({ project, done }) => (
          <article key={project.id} className="project-card">
            <div className="project-card__top">
              <span className="chip">Not started</span>
              <span className="chip">
                {project.kind === "team" ? <Users size={11} /> : null}
                {project.kind === "team" ? "Team" : "Solo"}
              </span>
            </div>
            <h3>{project.title}</h3>
            <p>{project.summary}</p>
            <div className="project-card__meta">
              <span>
                <Clock size={13} /> Due {project.due}
              </span>
              <span>+{project.xp} XP</span>
            </div>
            <Link className="btn btn--soft btn--sm btn--block" to={`/projects/${project.id}`}>
              View brief {done > 0 ? `(${done} done)` : null} <ArrowRight size={14} />
            </Link>
          </article>
        ))}
        {available.length === 0 && <div className="empty-state">You have started every project.</div>}
      </div>

      <section className="panel projects-note">
        <h2>How project work is assessed</h2>
        <p>
          Each project has milestones you tick as you go, a workspace suited to your track, and a
          submission your facilitator reviews against the requirements. Team projects need one
          collective submission plus a note on who did what.
        </p>
      </section>
    </div>
  );
}
