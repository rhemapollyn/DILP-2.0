import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Award,
  CalendarDays,
  Download,
  Flame,
  Gift,
  GraduationCap,
  LogOut,
  Mail,
  RotateCcw,
  Star,
  Target,
  Trophy,
  Upload,
  X,
} from "lucide-react";

import { Button, ProgressBar } from "../../components/common";
import { AnimatedAvatar, accessoryForItem, avatarVariantFor } from "../../components/common/AnimatedAvatar";
import { Modal } from "../../components/common/Modal";
import { readProfileImage } from "../../lib/imageUpload";
import { itemById } from "../../data/store";
import { useLearner } from "../../state/LearnerProvider";
import { useAuth } from "../../state/auth";

const numberFormat = new Intl.NumberFormat("en-GB");

export default function ProfilePage() {
  const {
    snapshot,
    track,
    level,
    currentMonth,
    overallProgress,
    achievementProgress,
    equipped,
    resetDemo,
    previewGate,
  } = useLearner();
  const [resetOpen, setResetOpen] = useState(false);
  const navigate = useNavigate();
  const { account, signOut, updateProfile } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [photoError, setPhotoError] = useState("");

  const handlePhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setPhotoError("");
    const result = await readProfileImage(file);
    if (result.error) {
      setPhotoError(result.error);
      return;
    }
    updateProfile({ photo: result.dataUrl });
  };

  const selectedAvatar = account?.avatarModel ?? account?.gender ?? "female";
  const frameClass =
    equipped.frame === "profile-frame"
      ? "is-frame-halo"
      : equipped.frame === "chest-gold-frame"
        ? "is-frame-gold"
        : "";
  const equippedItems = Object.values(equipped)
    .map((id) => itemById(id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const passedAssessments = Object.values(snapshot.assessments).filter((item) => item.passed).length;
  const clearedBosses = Object.values(snapshot.bosses).filter((item) => item.passed).length;
  const submittedProjects = Object.values(snapshot.projects).filter(
    (item) => item.status === "submitted" || item.status === "passed",
  ).length;

  const downloadReport = () => {
    const lines = [
      `# DILP progress report — ${snapshot.name}`,
      "",
      `Track: ${track.name}`,
      `Cohort: ${snapshot.cohort}`,
      `Level: ${level.level} (${snapshot.xp} XP)`,
      `Streak: ${snapshot.streak} days`,
      `Programme progress: ${overallProgress}%`,
      "",
      "## Assessments",
      ...Object.entries(snapshot.assessments).map(
        ([week, result]) => `- Week ${week}: ${result.score}% — ${result.passed ? "passed" : "retry needed"}`,
      ),
      "",
      "## Boss Levels",
      ...Object.entries(snapshot.bosses).map(
        ([month, result]) => `- Level ${month}: ${result.passed ? "cleared" : "not cleared"} (${result.submittedAt})`,
      ),
      "",
      "## Projects",
      ...Object.entries(snapshot.projects).map(
        ([id, progress]) => `- ${id}: ${progress.status}`,
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "dilp-progress-report.md";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="profile-page">
      <div className="page-head">
        <div className="page-head__main">
          <p className="eyebrow">Profile</p>
          <h1>Your learner record</h1>
          <p className="page-lede">
            Everything here comes from your own activity: lessons completed, submissions, scores and
            Boss Levels cleared.
          </p>
        </div>
        <div className="page-head__actions">
          <Button variant="soft" onClick={downloadReport} icon={<Download size={16} />}>
            Progress report
          </Button>
        </div>
      </div>

      <div className="profile-layout">
        <section className="panel profile-card">
          <div className="profile-card__top">
            <span
              className={`profile-card__avatar ${frameClass} ${equipped.effect ? "avatar-effect" : ""}`}
            >
              <AnimatedAvatar
                variant={avatarVariantFor(selectedAvatar)}
                tone={track.tone}
                size="xl"
                mood="happy"
                name={snapshot.name}
                photo={account?.photo}
                accessory={accessoryForItem(equipped.accessory)}
                ring
              />
            </span>
            <div>
              <h2>{snapshot.name}</h2>
              <p className="profile-card__email">
                <Mail size={14} /> {snapshot.email}
              </p>
              <div className="profile-card__chips">
                <span className={`chip chip--blue`}>{track.name}</span>
                <span className="chip">{snapshot.cohort}</span>
                <span className="chip">
                  <CalendarDays size={11} /> Joined {snapshot.joined}
                </span>
                {equipped.badge && itemById(equipped.badge) ? (
                  <span className="chip chip--gold">
                    {itemById(equipped.badge)?.preview} {itemById(equipped.badge)?.name}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="profile-card__level">
            <div>
              <strong>Level {level.level}</strong>
              <span>
                {snapshot.xp} XP · {snapshot.coins ?? 0} coins · {level.next - snapshot.xp} to level{" "}
                {level.level + 1}
              </span>
            </div>
            <ProgressBar value={level.percent} label="Level progress" tone="gold" />
          </div>

          <div className="profile-stats">
            <div>
              <Flame size={18} />
              <strong>{snapshot.streak}</strong>
              <span>day streak</span>
            </div>
            <div>
              <Star size={18} />
              <strong>{numberFormat.format(snapshot.xp)}</strong>
              <span>total XP</span>
            </div>
            <div>
              <Target size={18} />
              <strong>{overallProgress}%</strong>
              <span>programme</span>
            </div>
            <div>
              <Trophy size={18} />
              <strong>{clearedBosses}</strong>
              <span>boss levels</span>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel__head">
            <h2>Profile identity</h2>
          </div>
          <p className="side-copy">
            A photo beats the illustrated avatar, and the avatar beats your initials. This is the
            identity shown on the dashboard, navigation, leaderboards and submissions.
          </p>

          <div className="photo-field">
            {account?.photo ? (
              <img className="photo-field__preview" src={account.photo} alt="Your profile" />
            ) : (
              <AnimatedAvatar
                variant={avatarVariantFor(selectedAvatar)}
                tone={track.tone}
                size="lg"
                mood="happy"
                name={snapshot.name}
              />
            )}
            <div className="photo-field__copy">
              <strong>{account?.photo ? "Uploaded photograph" : "No photograph uploaded"}</strong>
              <span>JPG, PNG or WEBP, up to 2 MB.</span>
              <div className="photo-field__actions">
                <button
                  type="button"
                  className="photo-field__btn"
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload size={12} /> {account?.photo ? "Replace photo" : "Upload photo"}
                </button>
                {account?.photo && (
                  <button
                    type="button"
                    className="photo-field__btn photo-field__btn--danger"
                    onClick={() => {
                      updateProfile({ photo: undefined });
                      if (fileRef.current) fileRef.current.value = "";
                    }}
                  >
                    <X size={12} /> Remove photo
                  </button>
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                hidden
                onChange={handlePhoto}
              />
              {photoError && <span className="photo-field__error">{photoError}</span>}
            </div>
          </div>

          <div className="profile-frame-row">
            {equippedItems.length === 0 ? (
              <span className="chip">No cosmetics equipped yet</span>
            ) : (
              equippedItems.map((item) => (
                <span key={item.id} className="chip">
                  {item.preview} {item.name}
                </span>
              ))
            )}
            <Link className="profile-store-link" to="/store">
              <Gift size={13} /> Rewards Store <ArrowRight size={12} />
            </Link>
          </div>

          <div className="avatar-choice">
            {(["female", "male"] as const).map((variant) => (
              <button
                key={variant}
                type="button"
                className={
                  selectedAvatar === variant ? "avatar-choice__option is-active" : "avatar-choice__option"
                }
                onClick={() => updateProfile({ avatarModel: variant })}
              >
                <AnimatedAvatar variant={avatarVariantFor(variant)} tone={track.tone} size="sm" />
                {variant === "female" ? "Female avatar" : "Male avatar"}
              </button>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="panel__head">
            <h2>Activity</h2>
            <Link className="text-link" to="/achievements">
              All achievements
            </Link>
          </div>
          <ul className="profile-activity">
            <li>
              <span>Lessons completed</span>
              <strong>{snapshot.completedLessons.length}</strong>
            </li>
            <li>
              <span>Practice submissions</span>
              <strong>{snapshot.completedActivities.length}</strong>
            </li>
            <li>
              <span>Assessments passed</span>
              <strong>{passedAssessments}</strong>
            </li>
            <li>
              <span>Projects submitted</span>
              <strong>{submittedProjects}</strong>
            </li>
            <li>
              <span>Badges earned</span>
              <strong>
                {achievementProgress.filter((item) => item.unlocked).length}/{achievementProgress.length}
              </strong>
            </li>
          </ul>

          <div className="profile-badges">
            {achievementProgress.slice(0, 6).map((item) => (
              <span
                key={item.id}
                className={`profile-badges__item ${item.unlocked ? "is-unlocked" : ""}`}
                title={item.description}
              >
                <Award size={17} />
              </span>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="panel__head">
            <h2>Account</h2>
          </div>
          <ul className="account-list">
            <li>
              <div>
                <strong>Coins, store &amp; inventory</strong>
                <span>
                  {(snapshot.coins ?? 0).toLocaleString("en-GB")} DC earned from verified work. Spend
                  coins on cosmetics and learning boosters.
                </span>
              </div>
              <Link className="btn btn--soft btn--sm" to="/store">
                <Gift size={14} /> Store
              </Link>
            </li>
            <li>
              <div>
                <strong>Graduation &amp; certificate</strong>
                <span>
                  Submit the final exercise to complete the programme and download your certificate.
                </span>
              </div>
              <Link className="btn btn--soft btn--sm" to="/graduation">
                <GraduationCap size={14} /> Open
              </Link>
            </li>
            <li>
              <div>
                <strong>Learning track</strong>
                <span>Your track is fixed at enrolment. Only an administrator can reassign it.</span>
              </div>
              <Link className="btn btn--soft btn--sm" to="/my-track">
                Manage
              </Link>
            </li>
            <li>
              <div>
                <strong>{account?.plan === "demo" ? "Demo data" : "Restart this track"}</strong>
                <span>
                  {account?.plan === "demo"
                    ? "Restore Rhema's complete three-month history for this track."
                    : "Clear your progress on this track and start again at week 1."}
                </span>
              </div>
              <Button variant="secondary" size="sm" onClick={() => setResetOpen(true)} icon={<RotateCcw size={14} />}>
                {account?.plan === "demo" ? "Restore" : "Restart"}
              </Button>
            </li>
            <li>
              <div>
                <strong>Preview later content</strong>
                <span>
                  Open the Month {currentMonth} gate to try the Boss Level and next month —
                  demonstration only.
                </span>
              </div>
              <Button variant="secondary" size="sm" onClick={() => previewGate(currentMonth)}>
                Open gate
              </Button>
            </li>
            <li>
              <div>
                <strong>Notifications</strong>
                <span>Quiet mode and email digests live in the top bar settings.</span>
              </div>
              <span className="chip">Top bar</span>
            </li>
            <li>
              <div>
                <strong>Session</strong>
                <span>
                  Signed in as {account?.email ?? snapshot.email}. Signing out returns you to the
                  start page and keeps this account&apos;s progress.
                </span>
              </div>
              <Button
                variant="secondary"
                size="sm"
                icon={<LogOut size={14} />}
                onClick={() => {
                  signOut();
                  navigate("/");
                }}
              >
                Sign out
              </Button>
            </li>
          </ul>
        </section>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        eyebrow={account?.plan === "demo" ? "Demo data" : "Restart track"}
        title={account?.plan === "demo" ? "Restore the prepared history?" : "Start this track again?"}
      >
        <p className="shell-modal__copy">
          {account?.plan === "demo"
            ? `This restores Rhema's complete three-month history on the ${track.name} track: every lesson and weekly assessment, Boss Levels 1 and 2 cleared, and the final Boss build ready to run. The graduation you record afterwards is reset with it.`
            : `This clears your progress on the ${track.name} track and returns you to week 1 with nothing completed. Your other account details stay.`}
        </p>
        <div className="shell-modal__actions">
          <Button
            variant="gold"
            onClick={() => {
              resetDemo();
              setResetOpen(false);
            }}
          >
            {account?.plan === "demo" ? "Restore data" : "Start again"}
          </Button>
          <Button variant="secondary" onClick={() => setResetOpen(false)}>
            Keep my progress
          </Button>
        </div>
      </Modal>
    </div>
  );
}
