import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Download,
  GraduationCap,
  Link2,
  Lock,
  Share2,
  Sparkles,
  X,
} from "lucide-react";

import { Button } from "../../components/common";
import { Modal } from "../../components/common/Modal";
import { Mascot } from "../../components/mascot/Mascot";
import { Confetti } from "../../components/mascot/Confetti";
import { ShareStudio } from "../../components/gamification/ShareStudio";
import { evaluateGraduation, graduationExercises } from "../../data/graduation";
import { downloadCertificatePdf } from "../../lib/certificatePdf";
import { useLearner } from "../../state/LearnerProvider";
import { useAuth } from "../../state/auth";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

export default function GraduationPage() {
  const {
    snapshot,
    track,
    trackId,
    level,
    overallProgress,
    graduation,
    graduated,
    recordGraduation,
    bossResult,
    finalProject,
    submitFinalProject,
    achievementProgress,
    toast,
  } = useLearner();
  const { account } = useAuth();

  const exercise = graduationExercises[trackId];
  const [link, setLink] = useState(finalProject?.link ?? "");
  const [walkthrough, setWalkthrough] = useState(finalProject?.walkthrough ?? "");
  const [attempted, setAttempted] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);

  const isDemo = account?.plan === "demo";
  const boss3 = bossResult(3);
  const approved = finalProject?.status === "approved";

  const evaluation = useMemo(
    () =>
      evaluateGraduation(exercise, `${walkthrough.trim()}\n\nEvidence: ${link.trim()}`),
    [exercise, link, walkthrough],
  );

  const certificateId = useMemo(() => {
    if (graduation) return graduation.certificateId;
    const year = new Date().getFullYear();
    const seed = Array.from(account?.id ?? "learner").reduce(
      (total, character) => total + character.charCodeAt(0),
      0,
    );
    return `DILP-${trackId.slice(0, 3).toUpperCase()}-${year}-${String(seed % 10000).padStart(4, "0")}`;
  }, [graduation, account?.id, trackId]);

  const passedAssessments = Object.values(snapshot.assessments).filter((item) => item.passed).length;
  const clearedBosses = Object.values(snapshot.bosses).filter((item) => item.passed).length;

  const submitProject = () => {
    setAttempted(true);
    const result = submitFinalProject(link, walkthrough);
    if (!result.approved) return;
    setCelebrating(true);
    window.setTimeout(() => setCelebrating(false), 3200);
  };

  const graduate = () => {
    if (!approved) return;
    recordGraduation({
      certificateId,
      score: finalProject?.score ?? evaluation.score,
      evidence: `${walkthrough.trim()}\n\nEvidence: ${link.trim()}`,
      isDemo,
    });
    setCelebrating(true);
    window.setTimeout(() => setCelebrating(false), 5200);
  };

  const download = async () => {
    setDownloading(true);
    try {
      await downloadCertificatePdf({
        learnerName: snapshot.name,
        trackName: track.name,
        completionDate: dateFormat.format(new Date(graduation?.submittedAt ?? Date.now())),
        certificateId,
        isDemo,
      });
      toast("Certificate PDF downloaded");
    } catch {
      toast("The PDF could not be generated in this browser", "info");
    } finally {
      setDownloading(false);
    }
  };

  /* ------------------------------------------------------------- gate */

  if (!boss3?.passed && !graduated) {
    const gates = [1, 2, 3].map((month) => ({
      month,
      passed: Boolean(bossResult(month)?.passed),
      name: track.months[month - 1]?.name ?? `Month ${month}`,
    }));

    return (
      <div className="graduation-locked">
        <span className="graduation-locked__icon">
          <GraduationCap size={34} aria-hidden="true" />
        </span>
        <p className="eyebrow">Graduation · locked</p>
        <h1>Graduation opens after Boss Level 3</h1>
        <p className="page-lede">
          Month 3 ends with four weeks of mastery, Boss Level 3, a final project, a review of that
          project, and only then the graduation celebration and certificate. There is no graduation
          at the end of Month 1 or Month 2.
        </p>

        <div className="graduation-locked__steps">
          {gates.map((gate) => (
            <div
              key={gate.month}
              className={gate.passed ? "graduation-locked__step is-met" : "graduation-locked__step"}
            >
              {gate.passed ? <Check size={16} /> : <X size={16} />}
              <div>
                <strong>
                  Month {gate.month}: {gate.name}
                </strong>
                <span>
                  {gate.passed
                    ? "Boss Level cleared"
                    : gate.month === 1 || gates[gate.month - 2]?.passed
                      ? "Boss Level not cleared yet"
                      : "Locked until the previous month is cleared"}
                </span>
              </div>
            </div>
          ))}
          <div className="graduation-locked__step">
            <Lock size={16} />
            <div>
              <strong>Final project, review and certificate</strong>
              <span>Opens after Boss Level 3</span>
            </div>
          </div>
        </div>

        <div className="shell-modal__actions">
          <Link className="btn btn--gold" to="/boss/3">
            Open the final Boss Level <ArrowRight size={15} />
          </Link>
          <Link className="btn btn--secondary" to="/boss">
            All Boss Levels
          </Link>
        </div>
      </div>
    );
  }

  /* -------------------------------------------------- final project */

  if (!approved) {
    return (
      <div className="graduation">
        <Confetti show={celebrating} count={26} />

        <div className="page-head">
          <div className="page-head__main">
            <p className="eyebrow">Graduation · step 2 of 4</p>
            <h1>Your final project</h1>
            <p className="page-lede">
              Boss Level 3 is cleared. Now submit one complete, defensible piece of work. It is
              reviewed against the published rubric before the graduation ceremony and certificate
              unlock.
            </p>
          </div>
          <div className="page-head__actions">
            <span className="chip chip--mint">
              <Check size={11} /> Boss Level 3 cleared
            </span>
            <span className="chip chip--gold">Final project · in review</span>
          </div>
        </div>

        <div className="graduation-grid">
          <div className="graduation-main">
            <section className="panel graduation-brief">
              <p className="eyebrow">The brief</p>
              <h2>{exercise.title}</h2>
              <p className="graduation-scenario">{exercise.scenario}</p>
              <p>{exercise.brief}</p>

              <div className="graduation-columns">
                <div>
                  <h3>Deliverables</h3>
                  <ul className="requirement-list">
                    {exercise.deliverables.map((item) => (
                      <li key={item}>
                        <Check size={14} aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3>Constraints</h3>
                  <ul className="requirement-list">
                    {exercise.constraints.map((item) => (
                      <li key={item}>
                        <Link2 size={14} aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            <section className="panel graduation-work">
              <div className="panel__head">
                <h2>Submit your final project</h2>
                <span className="chip">
                  {walkthrough.trim().length}/{exercise.minChars} characters
                </span>
              </div>
              <p className="side-copy">
                Link the deployed work or repository, then answer each requirement in its own short
                section. The review checks the rubric below — vague answers will not pass.
              </p>

              <label className="graduation-field">
                <span>Evidence link *</span>
                <input
                  value={link}
                  onChange={(event) => {
                    setLink(event.target.value);
                    setAttempted(false);
                  }}
                  placeholder="https://github.com/you/final-project"
                  inputMode="url"
                />
              </label>

              <textarea
                value={walkthrough}
                onChange={(event) => {
                  setWalkthrough(event.target.value);
                  setAttempted(false);
                }}
                rows={16}
                spellCheck
                placeholder={exercise.starter}
                aria-label="Final project walkthrough"
              />

              <ul className="graduation-checklist">
                {exercise.checkpoints.map((checkpoint) => {
                  const met = evaluation.met.includes(checkpoint.id);
                  return (
                    <li key={checkpoint.id} className={met ? "is-met" : ""}>
                      {met ? <Check size={15} /> : <X size={15} />}
                      <span>
                        <strong>{checkpoint.label}</strong>
                        <em>{checkpoint.hint}</em>
                      </span>
                    </li>
                  );
                })}
              </ul>

              {attempted && !evaluation.passed && (
                <div className="graduation-reasons">
                  <strong>Still outstanding</strong>
                  <ul>
                    {evaluation.reasons.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                </div>
              )}

              {finalProject && finalProject.status === "submitted" && finalProject.review && (
                <div className="graduation-reasons">
                  <strong>Review feedback</strong>
                  <p>{finalProject.review}</p>
                </div>
              )}

              <div className="graduation-submit">
                <Button variant="gold" onClick={submitProject} iconRight={<ArrowRight size={16} />}>
                  Submit for review
                </Button>
                <span>
                  {evaluation.passed
                    ? "All rubric criteria are met — submit to have the project approved."
                    : "Every published criterion must be met before the review can approve it."}
                </span>
              </div>
            </section>
          </div>

          <aside className="graduation-side">
            <section className="panel graduation-coach">
              <Mascot
                size="md"
                mood={attempted && !evaluation.passed ? "thinking" : "curious"}
                say={
                  attempted && !evaluation.passed
                    ? "Read the outstanding list, then fill the gap."
                    : "One complete piece of work, explained properly."
                }
              />
            </section>

            <section className="panel">
              <div className="panel__head">
                <h2>Readiness</h2>
                <Sparkles size={16} aria-hidden="true" />
              </div>
              <ul className="profile-activity">
                <li>
                  <span>Lessons completed</span>
                  <strong>{snapshot.completedLessons.length}</strong>
                </li>
                <li>
                  <span>Assessments passed</span>
                  <strong>{passedAssessments}</strong>
                </li>
                <li>
                  <span>Boss Levels cleared</span>
                  <strong>{clearedBosses}</strong>
                </li>
                <li>
                  <span>Programme progress</span>
                  <strong>{overallProgress}%</strong>
                </li>
              </ul>
            </section>

            <section className="panel panel--tip">
              <h2>How it is reviewed</h2>
              <p className="side-copy">
                The project is checked against the {exercise.checkpoints.length} published
                requirements, the minimum length and a working evidence link. Meeting all of them
                approves the project and unlocks the graduation ceremony; the review is recorded with
                its score on your record.
              </p>
            </section>
          </aside>
        </div>
      </div>
    );
  }

  /* -------------------------------------------------- celebration */

  if (!graduated) {
    return (
      <div className="graduation">
        <Confetti show count={46} />

        <div className="page-head">
          <div className="page-head__main">
            <p className="eyebrow">Graduation · step 3 of 4</p>
            <h1>Your final project is approved</h1>
            <p className="page-lede">
              Every rubric criterion is met and the evidence link is verified. The programme is
              complete. Take the final step to record your graduation and issue the certificate.
            </p>
          </div>
          <div className="page-head__actions">
            <span className="chip chip--mint">
              <Check size={11} /> Project approved · {finalProject?.score ?? 0}%
            </span>
            <span className="chip chip--gold">Level {level.level}</span>
          </div>
        </div>

        <section className="panel graduation-cert graduation-finale">
          <div className="graduation-cert__seal">
            <Mascot mood="congratulating" size="md" say="You did the work. This is yours." />
          </div>
          <p className="eyebrow">Programme complete</p>
          <h2>{snapshot.name}</h2>
          <p className="graduation-cert__track">
            {track.name} · {track.months.map((month) => month.name).join(" → ")}
          </p>

          {finalProject?.review && <p className="graduation-scenario">{finalProject.review}</p>}

          <div className="graduation-result__summary">
            <div>
              <strong>{snapshot.completedLessons.length}</strong>
              <span>lessons completed</span>
            </div>
            <div>
              <strong>
                {passedAssessments}/{Object.keys(snapshot.assessments).length}
              </strong>
              <span>assessments passed</span>
            </div>
            <div>
              <strong>{clearedBosses}/3</strong>
              <span>Boss Levels cleared</span>
            </div>
            <div>
              <strong>
                {achievementProgress.filter((item) => item.unlocked).length}/
                {achievementProgress.length}
              </strong>
              <span>achievements unlocked</span>
            </div>
            <div>
              <strong>{snapshot.coins ?? 0}</strong>
              <span>DILP coins earned</span>
            </div>
          </div>

          <ul className="graduation-badges">
            {achievementProgress
              .filter((item) => item.unlocked)
              .map((item) => (
                <li key={item.id}>
                  <Check size={12} aria-hidden="true" /> {item.name}
                </li>
              ))}
          </ul>

          <div className="graduation-cert__actions">
            <Button variant="gold" onClick={graduate} icon={<GraduationCap size={16} />}>
              Graduate and issue my certificate
            </Button>
            <Link className="btn btn--secondary" to="/dashboard">
              Back to dashboard
            </Link>
          </div>
          <p className="graduation-cert__foot">
            This records +500 XP and the configured graduation coin reward once, then reveals your
            certificate with its unique verification ID.
          </p>
        </section>
      </div>
    );
  }

  /* -------------------------------------------------- certificate */

  return (
    <div className="graduation">
      <Confetti show={celebrating} count={40} />

      <div className="page-head">
        <div className="page-head__main">
          <p className="eyebrow">Graduation · step 4 of 4</p>
          <h1>You have completed the programme</h1>
          <p className="page-lede">
            Final project approved, graduation recorded and certificate issued. This is the end of
            the three-month journey: Foundation → Development → Mastery.
          </p>
        </div>
        <div className="page-head__actions">
          <span className="chip chip--blue">Level {level.level}</span>
          <span className="chip chip--mint">
            <GraduationCap size={11} /> 100% programme
          </span>
        </div>
      </div>

      <div className="graduation-result">
        <section className="panel graduation-cert">
          <div className="graduation-cert__seal">
            <Mascot mood="congratulating" size="md" say="You did the work. This is yours." />
          </div>
          <p className="eyebrow">Certificate of completion</p>
          <h2>{snapshot.name}</h2>
          <p className="graduation-cert__track">{track.name}</p>
          <dl className="graduation-cert__meta">
            <div>
              <dt>Completed</dt>
              <dd>{dateFormat.format(new Date(graduation?.submittedAt ?? Date.now()))}</dd>
            </div>
            <div>
              <dt>Certificate ID</dt>
              <dd>{graduation?.certificateId ?? certificateId}</dd>
            </div>
            <div>
              <dt>Final project score</dt>
              <dd>
                {graduation?.score ?? finalProject?.score ?? 0}% against the published requirements
              </dd>
            </div>
          </dl>

          {(graduation?.isDemo ?? isDemo) && (
            <p className="graduation-cert__demo">
              Demonstration certificate — issued to the DILP demo account. It is not an official
              qualification.
            </p>
          )}

          <div className="graduation-cert__actions">
            <Button
              variant="gold"
              onClick={download}
              disabled={downloading}
              icon={<Download size={16} />}
            >
              {downloading ? "Preparing PDF…" : "Download PDF certificate"}
            </Button>
            <Button variant="secondary" icon={<Share2 size={16} />} onClick={() => setSharing(true)}>
              Share certificate
            </Button>
            <Link className="btn btn--secondary" to="/learn">
              Back to the Learning Centre
            </Link>
          </div>
          <p className="graduation-cert__foot">
            The PDF embeds the DILP and Cedars logos, your name, track, completion date, certificate
            ID, and signature and designation areas.
          </p>
        </section>

        <section className="panel graduation-evidence">
          <div className="panel__head">
            <h2>Approved final project</h2>
            <span className="chip chip--mint">
              <Check size={11} /> Reviewed
            </span>
          </div>
          <p className="side-copy">
            <a href={finalProject?.link} target="_blank" rel="noopener noreferrer">
              {finalProject?.link ?? "Evidence link"}
            </a>
          </p>
          <pre>{graduation?.evidence ?? finalProject?.walkthrough}</pre>
        </section>
      </div>

      <Modal open={sharing} onClose={() => setSharing(false)} eyebrow="Share" title="Your DILP certificate">
        <ShareStudio
          payload={{
            title: "DILP Certificate of Completion",
            kicker: "Programme completed",
            description: `${track.name} · ${track.months.map((month) => month.name).join(" · ")}. Final project reviewed and approved.`,
            learnerName: snapshot.name,
            trackName: track.name,
            dateLabel: dateFormat.format(new Date(graduation?.submittedAt ?? Date.now())),
            photo: account?.photo,
            xp: snapshot.xp,
            facts: [`Certificate ${graduation?.certificateId ?? certificateId}`],
            path: `/verify/${graduation?.certificateId ?? certificateId}`,
            slug: `certificate-${graduation?.certificateId ?? certificateId}`,
          }}
        />
      </Modal>
    </div>
  );
}
