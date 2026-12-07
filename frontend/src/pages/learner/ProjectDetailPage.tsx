import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  Loader2,
  Mail,
  Send,
  Users,
} from "lucide-react";

import { Button, ProgressBar } from "../../components/common";
import { ProjectWorkspace } from "../../components/projects/ProjectWorkspace";
import { getProject } from "../../data/projects";
import { learnerApi } from "../../services/learnerApi";
import { useLearner } from "../../state/LearnerProvider";

export default function ProjectDetailPage() {
  const { projectId } = useParams();
  const {
    trackId,
    track,
    projectProgress,
    startProject,
    reopenProject,
    toggleMilestone,
    submitProject,
    inviteMember,
    acceptMember,
    toast,
  } = useLearner();

  const project = getProject(trackId, projectId ?? "");
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [invite, setInvite] = useState("");

  if (!project) {
    return (
      <div className="panel">
        <h1>Project not found</h1>
        <p className="page-lede">This project is not part of the {track.name} track.</p>
        <Link className="btn btn--soft" to="/projects">
          <ArrowLeft size={16} /> Back to Project Centre
        </Link>
      </div>
    );
  }

  const progress = projectProgress(project.id);
  const done = project.milestones.filter((milestone) => progress.milestones[milestone.id]).length;
  const percent = Math.round((done / project.milestones.length) * 100);
  const submitted = progress.status === "submitted" || progress.status === "passed";
  const team = progress.team ?? project.team ?? [];

  const submit = async () => {
    if (!/^https?:\/\/.+\..+/.test(link.trim())) {
      toast("Add a working link — it should start with https://", "info");
      return;
    }
    setSubmitting(true);
    await learnerApi.submitWork(project.title);
    submitProject(project, link.trim());
    setSubmitting(false);
    setLink("");
    setNote("");
  };

  return (
    <div className="project-detail">
      <div className="crumbs">
        <Link to="/projects">Project Centre</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page">{project.title}</span>
      </div>

      <header className="project-detail__head">
        <div>
          <div className="project-detail__chips">
            <span className="chip chip--blue">{project.kind === "team" ? "Team project" : "Solo project"}</span>
            <span className="chip chip--gold">+{project.xp} XP</span>
            <span className="chip">
              <CalendarClock size={11} /> Due {project.due}
            </span>
            {submitted && (
              <span className="chip chip--mint">
                <Check size={11} /> Submitted
              </span>
            )}
          </div>
          <h1>{project.title}</h1>
          <p>{project.summary}</p>
        </div>
        <div className="project-detail__actions">
          {!submitted && (
            <Button variant="secondary" onClick={() => startProject(project.id)}>
              {progress.status === "not-started" ? "Start project" : "Mark as active"}
            </Button>
          )}
          <a className="btn btn--gold" href="#workspace">
            Open workspace <ArrowRight size={15} />
          </a>
        </div>
      </header>

      <div className="project-layout">
        <div className="project-layout__main">
          <section className="panel">
            <div className="panel__head">
              <h2>The brief</h2>
            </div>
            <p className="project-brief">{project.brief}</p>

            <div className="project-columns">
              <div>
                <h3>Objectives</h3>
                <ul className="bullet-list">
                  {project.objectives.map((objective) => (
                    <li key={objective}>{objective}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3>Requirements</h3>
                <ul className="requirement-list">
                  {project.requirements.map((requirement) => (
                    <li key={requirement}>
                      <CheckCircle2 size={15} aria-hidden="true" />
                      {requirement}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <div id="workspace">
            <ProjectWorkspace project={project} />
          </div>

          <section className="panel submission">
            <div className="panel__head">
              <h2>Submit your work</h2>
              <span className="chip">{project.deliverableLabel}</span>
            </div>
            <p className="side-copy">{project.deliverableHelper}</p>

            {submitted ? (
              <div className="submission__done">
                <CheckCircle2 size={20} aria-hidden="true" />
                <div>
                  <strong>Submitted on {progress.submittedAt}</strong>
                  <p>{progress.link ?? link}</p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    reopenProject(project.id);
                    toast("Submission reopened — resubmit when your link changes", "info");
                  }}
                >
                  Resubmit
                </Button>
              </div>
            ) : (
              <>
                <label className="field">
                  <span>{project.deliverableLabel}</span>
                  <input
                    value={link}
                    onChange={(event) => setLink(event.target.value)}
                    placeholder="https://github.com/your-name/project"
                  />
                </label>
                <label className="field">
                  <span>Note for your facilitator (optional)</span>
                  <textarea
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    rows={3}
                    placeholder="What should they look at first? Anything unfinished?"
                  />
                </label>
                <Button variant="gold" onClick={submit} disabled={submitting}>
                  {submitting ? <Loader2 size={15} className="spin" /> : <Send size={15} />}
                  {submitting ? "Submitting…" : "Submit project"}
                </Button>
              </>
            )}
          </section>
        </div>

        <aside className="project-layout__side">
          <section className="panel">
            <div className="panel__head">
              <h2>Milestones</h2>
              <span className="chip">{percent}%</span>
            </div>
            <ProgressBar value={percent} label="Project milestones" size="sm" tone={percent === 100 ? "mint" : "blue"} />
            <ul className="milestone-list">
              {project.milestones.map((milestone) => {
                const isDone = Boolean(progress.milestones[milestone.id]);
                return (
                  <li key={milestone.id}>
                    <label className={isDone ? "milestone is-done" : "milestone"}>
                      <input
                        type="checkbox"
                        checked={isDone}
                        onChange={() => toggleMilestone(project.id, milestone.id)}
                      />
                      <span className="milestone__box">{isDone && <Check size={12} />}</span>
                      <span className="milestone__copy">
                        <strong>{milestone.title}</strong>
                        <em>{milestone.due}</em>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="panel">
            <div className="panel__head">
              <h2>
                <Users size={16} aria-hidden="true" /> Team
              </h2>
              <span className="chip">{team.length} people</span>
            </div>

            <ul className="team-list">
              {team.map((member) => (
                <li key={member.id}>
                  <span className={`team-list__avatar tone-${member.tone}`} aria-hidden="true">
                    {member.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}
                  </span>
                  <span className="team-list__copy">
                    <strong>{member.name}</strong>
                    <em>
                      {member.role} · {member.contribution}%
                    </em>
                    <span className="team-list__bar">
                      <span style={{ width: `${member.contribution}%` }} />
                    </span>
                  </span>
                  {member.status === "pending" ? (
                    <button
                      type="button"
                      className="chip chip--gold"
                      onClick={() => acceptMember(project.id, member.id)}
                    >
                      Pending
                    </button>
                  ) : (
                    <span className="chip chip--mint">Active</span>
                  )}
                </li>
              ))}
            </ul>

            <form
              className="invite"
              onSubmit={(event) => {
                event.preventDefault();
                if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(invite)) {
                  toast("Enter a valid email address", "info");
                  return;
                }
                inviteMember(project.id, invite.trim());
                setInvite("");
              }}
            >
              <Mail size={15} aria-hidden="true" />
              <input
                value={invite}
                onChange={(event) => setInvite(event.target.value)}
                placeholder="teammate@email.com"
                aria-label="Invite a teammate by email"
              />
              <button type="submit" className="btn btn--sm btn--soft">
                Invite
              </button>
            </form>
            <p className="side-hint">Simulated invites: the teammate appears as pending until accepted.</p>
          </section>

          <section className="panel panel--tip">
            <h2>Feedback</h2>
            <p>
              {submitted
                ? "Submitted. Facilitator feedback usually arrives within two working days."
                : "Feedback appears here once you submit. Tick your milestones as you go — it helps your facilitator see the shape of your work."}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
