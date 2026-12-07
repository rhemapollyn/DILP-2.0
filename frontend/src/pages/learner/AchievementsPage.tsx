import {
  Award,
  BookOpen,
  Flame,
  Lock,
  Rocket,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Trophy,
} from "lucide-react";

import { useState } from "react";

import { ProgressBar } from "../../components/common";
import { BadgeDetail } from "../../components/gamification/BadgeDetail";
import { useLearner } from "../../state/LearnerProvider";
import type { AchievementProgress } from "../../state/LearnerProvider";
import type { Achievement } from "../../types/learner";

const icons = {
  flame: Flame,
  star: Star,
  trophy: Trophy,
  target: Target,
  rocket: Rocket,
  shield: ShieldCheck,
  book: BookOpen,
  sparkles: Sparkles,
};

export default function AchievementsPage() {
  const { achievementProgress, snapshot } = useLearner();
  const [openBadge, setOpenBadge] = useState<AchievementProgress | null>(null);
  const unlocked = achievementProgress.filter((item) => item.unlocked);
  const xpFromBadges = unlocked.reduce((total, item) => total + item.xp, 0);

  return (
    <div className="achievements">
      <div className="page-head">
        <div className="page-head__main">
          <p className="eyebrow">Achievements</p>
          <h1>Milestones you have earned</h1>
          <p className="page-lede">
            Badges are awarded automatically when you cross a threshold — lessons, practice,
            assessments, Boss Levels, projects, streaks or XP. No clicking to claim.
          </p>
        </div>
        <div className="page-head__actions">
          <span className="chip chip--gold">
            <Award size={11} /> {unlocked.length}/{achievementProgress.length} unlocked
          </span>
          <span className="chip">{xpFromBadges} badge XP</span>
        </div>
      </div>

      <section className="achievement-hero">
        <div className="achievement-hero__seal">
          <Award size={30} />
        </div>
        <div>
          <h2>
            {unlocked.length} of {achievementProgress.length} badges
          </h2>
          <p>
            {unlocked.length === achievementProgress.length
              ? "Every badge earned. That is the whole set."
              : `Next up: ${
                  achievementProgress.find((item) => !item.unlocked)?.name ?? "nothing"
                } — ${achievementProgress.find((item) => !item.unlocked)?.description.toLowerCase() ?? ""}`}
          </p>
          <ProgressBar
            value={unlocked.length}
            max={achievementProgress.length}
            label="Badges unlocked"
            tone="gold"
          />
        </div>
        <div className="achievement-hero__stat">
          <strong>{snapshot.streak}</strong>
          <span>day streak</span>
        </div>
      </section>

      <div className="badge-grid">
        {achievementProgress.map((item) => {
          const Icon = icons[item.icon as Achievement["icon"]];
          return (
            <button
              key={item.id}
              type="button"
              className={`badge-card ${item.unlocked ? "is-unlocked" : "is-locked"}`}
              onClick={() => setOpenBadge(item)}
              aria-label={`${item.name}. ${item.unlocked ? "Earned. Open to celebrate and share." : `Locked. ${item.progress}% complete. Open to see what is needed.`}`}
            >
              <span className="badge-card__seal">
                <Icon size={24} />
                {!item.unlocked && (
                  <span className="badge-card__lock">
                    <Lock size={11} />
                  </span>
                )}
              </span>
              <h3>{item.name}</h3>
              <p>{item.description}</p>
              {item.unlocked ? (
                <span className="chip chip--mint">Earned · +{item.xp} XP</span>
              ) : (
                <>
                  <ProgressBar value={item.progress} label={`${item.name} progress`} size="sm" />
                  <span className="badge-card__hint">{item.progress}% there · tap for detail</span>
                </>
              )}
            </button>
          );
        })}
      </div>

      <BadgeDetail achievement={openBadge} onClose={() => setOpenBadge(null)} />
    </div>
  );
}
