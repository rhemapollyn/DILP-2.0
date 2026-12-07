import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  Clock,
  Coins,
  Flame,
  GraduationCap,
  Medal,
  Play,
  ShieldCheck,
  Star,
  Trophy,
} from "lucide-react";

import { Button, ProgressBar } from "../../components/common";
import {
  AnimatedAvatar,
  accessoryForItem,
  avatarVariantFor,
} from "../../components/common/AnimatedAvatar";
import { WeekPath } from "../../components/learner/WeekPath";
import {
  DeadlineDetailModal,
  StatDetailModal,
} from "../../components/learner/DashboardDetail";
import type { StatKind } from "../../components/learner/DashboardDetail";
import type { Deadline } from "../../types/learner";
import { deadlinesFor } from "../../data/gamification";
import { leaderboardForTrack } from "../../data/leaderboard";
import { useLearner } from "../../state/LearnerProvider";
import { useAuth } from "../../state/auth";

const numberFormat = new Intl.NumberFormat("en-GB");

export default function DashboardPage() {
  const navigate = useNavigate();
  const { account } = useAuth();
  const {
    snapshot,
    track,
    equipped,
    level,
    currentMonth,
    monthProgress,
    nextLesson,
    questProgress,
    assessmentResult,
    currentWeek,
    trackId,
    achievementProgress,
    bossResult,
    projectProgress,
    graduated,
  } = useLearner();
  const [stat, setStat] = useState<StatKind | null>(null);
  const [deadline, setDeadline] = useState<Deadline | null>(null);

  const firstName = snapshot.name.split(" ")[0];
  const leaderboard = leaderboardForTrack(trackId, "monthly", {
    name: snapshot.name,
    xp: snapshot.xp,
    gender: account?.gender ?? "female",
    achievements: achievementProgress.filter((item) => item.unlocked).length,
    isDemo: account?.plan === "demo",
  }).slice(0, 3);
  const deadlines = deadlinesFor(track.id);
  const monthName = track.months[currentMonth - 1]?.name ?? "Foundation";

  const finalBossCleared = Boolean(bossResult(3)?.passed);
  const continueTo = graduated
    ? "/graduation"
    : nextLesson
      ? `/learn/lesson/${nextLesson.id}`
      : finalBossCleared
        ? "/graduation"
        : currentWeek === 12
          ? "/boss/3"
          : `/assessments/${currentWeek}`;

  const continueLabel = graduated
    ? "View certificate"
    : nextLesson
      ? "Continue Learning"
      : finalBossCleared
        ? "Open graduation"
        : currentWeek === 12
          ? "Open Final Boss Level"
          : "Take assessment";

  return (
    <div className="dash">
      <div className="dash__main">
        <section className="hero-card">
          <span className="hero-card__glyph" aria-hidden="true">
            {"</>"}
          </span>
          <div className="hero-card__avatar">
            <AnimatedAvatar
              variant={avatarVariantFor(account?.avatarModel ?? account?.gender ?? "female")}
              tone={track.tone}
              size="xl"
              mood="happy"
              name={snapshot.name}
              photo={account?.photo}
              accessory={accessoryForItem(equipped.accessory)}
              ring
            />
          </div>

          <div className="hero-card__body">
            <h1>
              Welcome back, <span>{firstName}!</span>
            </h1>
            <p className="hero-card__track">
              {track.name}
              <i aria-hidden="true" />
              Month {currentMonth}: {monthName}
            </p>

            <div className="hero-card__actions">
              <div className="hero-progress">
                <motion.span
                  className="hero-progress__fill"
                  initial={{ width: 0 }}
                  animate={{ width: `${monthProgress}%` }}
                  transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                />
                <span className="hero-progress__text">{monthProgress}% Complete</span>
              </div>
              <Button variant="gold" iconRight={<Play size={16} fill="currentColor" />} onClick={() => navigate(continueTo)}>
                {continueLabel}
              </Button>
            </div>
          </div>
        </section>

        {bossResult(3)?.passed && !graduated && (
          <section className="unlock-card">
            <GraduationCap size={26} aria-hidden="true" />
            <div>
              <strong>
                {snapshot.finalProject?.status === "approved"
                  ? "Final project approved — graduation is ready"
                  : "Boss Level 3 cleared — submit your final project"}
              </strong>
              <p>
                {snapshot.finalProject?.status === "approved"
                  ? "Complete the graduation step to record it and issue your certificate."
                  : "The final project is reviewed against its rubric before graduation unlocks."}
              </p>
            </div>
            <Link className="btn btn--gold" to="/graduation">
              Open graduation <ArrowRight size={15} />
            </Link>
          </section>
        )}

        <section className="panel path-panel" aria-label="This month's learning path">
          <div className="path-panel__head">
            <div>
              <p className="eyebrow">Month {currentMonth}</p>
              <h2>{monthName} path</h2>
            </div>
            <Link className="text-link" to="/learn">
              Learning Centre <ArrowRight size={15} />
            </Link>
          </div>
          <WeekPath />
        </section>
      </div>

      <aside className="dash__rail">
        <section className="rail-card">
          <div className="rail-card__head">
            <h2>Gamified Stats</h2>
            <span className="rail-card__hint">Tap any stat for detail</span>
          </div>
          <div className="stats">
            <button
              type="button"
              className="stat stat--streak"
              onClick={() => setStat("days")}
              aria-label={`Learning days: ${snapshot.streak} day streak. Open activity history.`}
            >
              <Flame size={24} aria-hidden="true" />
              <strong>{snapshot.streak} Days</strong>
              <span>Learning days</span>
            </button>
            <button
              type="button"
              className="stat stat--xp"
              onClick={() => setStat("xp")}
              aria-label={`XP: ${snapshot.xp} total. Open reward history.`}
            >
              <Star size={24} fill="currentColor" aria-hidden="true" />
              <strong>{numberFormat.format(snapshot.xp)} XP</strong>
              <span>XP earned</span>
            </button>
            <button
              type="button"
              className="stat stat--level"
              onClick={() => setStat("xp")}
              aria-label={`Level ${level.level}, ${level.next - snapshot.xp} XP to the next level. Open XP detail.`}
            >
              <ShieldCheck size={24} aria-hidden="true" />
              <strong>Level {level.level}</strong>
              <span>{level.next - snapshot.xp} XP to next</span>
            </button>
            <button
              type="button"
              className="stat stat--coins"
              onClick={() => setStat("coins")}
              aria-label={`${snapshot.coins ?? 0} DILP coins. Open coin history.`}
            >
              <Coins size={24} aria-hidden="true" />
              <strong>{snapshot.coins ?? 0}</strong>
              <span>Coins earned</span>
            </button>
            <button
              type="button"
              className="stat stat--lessons"
              onClick={() => setStat("lessons")}
              aria-label={`${snapshot.completedLessons.length} lessons completed. Open the completion record.`}
            >
              <BookOpen size={24} aria-hidden="true" />
              <strong>{snapshot.completedLessons.length}</strong>
              <span>Lessons done</span>
            </button>
            <button
              type="button"
              className="stat stat--badges"
              onClick={() => setStat("achievements")}
              aria-label={`${achievementProgress.filter((item) => item.unlocked).length} achievements unlocked. Open and share them.`}
            >
              <Medal size={24} aria-hidden="true" />
              <strong>{achievementProgress.filter((item) => item.unlocked).length}</strong>
              <span>Achievements</span>
            </button>
          </div>
          <div className="level-meter">
            <ProgressBar value={level.percent} label={`Level ${level.level} progress`} size="sm" tone="gold" />
            <span>{level.percent}%</span>
          </div>
          <button type="button" className="dash-coins" onClick={() => setStat("coins")}>
            <Coins size={15} aria-hidden="true" />
            <strong>{snapshot.coins ?? 0}</strong> DILP coins earned
            <ArrowRight size={13} aria-hidden="true" />
          </button>
        </section>

        <section className="rail-card">
          <div className="rail-card__head">
            <h2>Daily Quests</h2>
            <Link className="rail-card__link" to="/quests">
              All quests
            </Link>
          </div>
          <ul className="quest-list">
            {questProgress.slice(0, 2).map((quest) => (
              <li key={quest.id} className="quest">
                <div className="quest__head">
                  <span>{quest.label}</span>
                  <em>
                    ({quest.value}/{quest.target})
                  </em>
                </div>
                <ProgressBar
                  value={quest.value}
                  max={quest.target}
                  size="sm"
                  tone={quest.done ? "mint" : "blue"}
                  label={quest.label}
                />
              </li>
            ))}
          </ul>
        </section>

        <section className="rail-card">
          <div className="rail-card__head">
            <h2>Upcoming Deadlines</h2>
            <CalendarDays size={18} aria-hidden="true" className="rail-card__icon" />
          </div>
          <ul className="deadline-list">
            {deadlines.map((item, index) => {
              const completed =
                item.id === "assessment-2"
                  ? Boolean(assessmentResult(2)?.passed)
                  : item.id === "boss-1"
                    ? Boolean(bossResult(1)?.passed)
                    : projectProgress(`${trackId}-squad`).status === "submitted" ||
                      projectProgress(`${trackId}-squad`).status === "passed";
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={completed ? "deadline is-done" : "deadline"}
                    onClick={() => setDeadline(item)}
                    aria-label={`${item.title}. ${completed ? "Completed" : item.when}. Open details.`}
                  >
                    <span className={`deadline__ic deadline__ic--${item.tone}`} aria-hidden="true">
                      {completed ? <Check size={18} /> : index === 0 ? <ShieldCheck size={18} /> : <Clock size={18} />}
                    </span>
                    <span className="deadline__copy">
                      <strong>{item.title}</strong>
                      <em>{completed ? "Completed" : item.when}</em>
                    </span>
                    <ArrowRight size={15} className="deadline__arrow" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rail-card">
          <div className="rail-card__head">
            <h2>Leaderboard Preview</h2>
            <Trophy size={18} aria-hidden="true" className="rail-card__icon" />
          </div>
          <ul className="board-preview">
            {leaderboard.map((entry) => (
              <li key={entry.id} className={entry.isYou ? "board-preview__person is-you" : "board-preview__person"}>
                <span className="board-preview__avatar" aria-hidden="true">
                  <AnimatedAvatar
                    variant={avatarVariantFor(entry.gender ?? "female")}
                    tone={entry.tone}
                    size="sm"
                    photo={entry.isYou ? account?.photo : undefined}
                    accessory={entry.isYou ? accessoryForItem(equipped.accessory) : undefined}
                  />
                  {entry.rank === 1 && (
                    <span className="board-preview__crown">
                      <Trophy size={12} />
                    </span>
                  )}
                </span>
                <strong>{numberFormat.format(entry.xp)} XP</strong>
                <span>{entry.isYou ? `${firstName} (you)` : entry.name.split(" ")[0]}</span>
                <em>#{entry.rank}</em>
              </li>
            ))}
          </ul>
          <Link className="board-preview__link" to="/leaderboards">
            View full leaderboard <ArrowRight size={14} />
          </Link>
        </section>

        <section className="rail-card rail-card--mint">
          <h2>This week</h2>
          <ul className="week-facts">
            <li>
              <Check size={16} aria-hidden="true" />
              {snapshot.completedLessons.length} lessons completed
            </li>
            <li>
              <Check size={16} aria-hidden="true" />
              {snapshot.completedActivities.length} practice submissions
            </li>
            <li>
              <Check size={16} aria-hidden="true" />
              Week {currentWeek} of 12
            </li>
          </ul>
        </section>
      </aside>

      <StatDetailModal kind={stat} onClose={() => setStat(null)} />
      <DeadlineDetailModal
        deadline={deadline}
        onClose={() => setDeadline(null)}
        completed={
          deadline?.id === "assessment-2"
            ? Boolean(assessmentResult(2)?.passed)
            : deadline?.id === "boss-1"
              ? Boolean(bossResult(1)?.passed)
              : deadline
                ? projectProgress(`${trackId}-squad`).status === "submitted" ||
                  projectProgress(`${trackId}-squad`).status === "passed"
                : false
        }
      />
    </div>
  );
}
