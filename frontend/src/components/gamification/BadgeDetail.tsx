import { useEffect, useMemo, useState } from "react";
import {
  Award,
  BookOpen,
  Check,
  Flame,
  Lock,
  Rocket,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Trophy,
} from "lucide-react";

import { Modal } from "../common/Modal";
import { Button } from "../common/Button";
import { ProgressBar } from "../common/ProgressBar";
import { Confetti } from "../mascot/Confetti";
import { Mascot } from "../mascot/Mascot";
import { ShareStudio } from "./ShareStudio";
import { coinsFor } from "../../data/rewards";
import { useLearner } from "../../state/LearnerProvider";
import { useAuth } from "../../state/auth";
import type { AchievementProgress } from "../../state/LearnerProvider";
import type { Achievement, ActivityLogEntry } from "../../types/learner";

const icons = {
  flame: Flame,
  star: Star,
  trophy: Trophy,
  target: Target,
  rocket: Rocket,
  shield: ShieldCheck,
  book: BookOpen,
  sparkles: Sparkles,
} as const;

const ruleLabel: Record<Achievement["rule"]["kind"], string> = {
  lessons: "lessons completed",
  activities: "practice submissions",
  xp: "XP banked",
  streak: "day streak",
  assessments: "assessments passed",
  bosses: "Boss Levels cleared",
  projects: "projects submitted",
};

function earnedOn(log: ActivityLogEntry[], achievement: AchievementProgress): string | null {
  const rule = achievement.rule;
  const pickNth = (predicate: (entry: ActivityLogEntry) => boolean, count: number) => {
    const matches = log.filter(predicate);
    if (matches.length < count) return null;
    return matches[count - 1]?.at ?? null;
  };

  if (rule.kind === "lessons") return pickNth((entry) => entry.kind === "lesson", rule.value);
  if (rule.kind === "activities") return pickNth((entry) => entry.kind === "practice", rule.value);
  if (rule.kind === "assessments") return pickNth((entry) => entry.kind === "assessment" && entry.xp > 0, rule.value);
  if (rule.kind === "bosses") return pickNth((entry) => entry.kind === "boss", rule.value);
  if (rule.kind === "projects") return pickNth((entry) => entry.kind === "project", rule.value);
  if (rule.kind === "streak") return log[log.length - 1]?.at ?? null;

  let running = 0;
  for (const entry of log) {
    running += entry.xp;
    if (running >= rule.value) return entry.at;
  }
  return null;
}

function currentValue(achievement: AchievementProgress): number {
  const total = achievement.rule.value;
  return Math.min(total, Math.round((achievement.progress / 100) * total));
}

export function BadgeDetail({
  achievement,
  onClose,
}: {
  achievement: AchievementProgress | null;
  onClose: () => void;
}) {
  const { activityLog, trackId, track, snapshot } = useLearner();
  const { account } = useAuth();
  const [celebrating, setCelebrating] = useState(false);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    if (!achievement?.unlocked) {
      setCelebrating(false);
      return;
    }
    setCelebrating(true);
    const timer = window.setTimeout(() => setCelebrating(false), 2200);
    return () => window.clearTimeout(timer);
  }, [achievement?.id, achievement?.unlocked]);

  const dateLabel = useMemo(() => {
    if (!achievement) return "";
    if (!achievement.unlocked) return "";
    const iso = earnedOn(activityLog, achievement);
    const date = iso ? new Date(iso) : new Date();
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }, [achievement, activityLog]);

  if (!achievement) return null;

  const Icon = icons[achievement.icon] ?? Award;
  const coinReward = coinsFor(trackId, "achievement");
  const remaining = Math.max(0, achievement.rule.value - currentValue(achievement));

  if (sharing) {
    return (
      <Modal open onClose={() => setSharing(false)} eyebrow="Share" title={achievement.name}>
        <ShareStudio
          payload={{
            title: achievement.name,
            kicker: "Achievement unlocked",
            description: achievement.description,
            learnerName: snapshot.name,
            trackName: track.name,
            dateLabel,
            photo: account?.photo,
            xp: achievement.xp,
            coins: coinReward,
            facts: achievement.unlocked ? ["Verified by DILP"] : [],
            path: `/achievements?badge=${achievement.id}`,
            slug: achievement.id,
          }}
        />
      </Modal>
    );
  }

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow={achievement.unlocked ? "Achievement unlocked" : "Achievement locked"}
      title={achievement.name}
    >
      <div className="dd">
        <Confetti show={celebrating} count={28} />
        <div className={`badge-detail__hero ${achievement.unlocked ? "" : "is-locked"}`}>
          {achievement.unlocked && <span className="badge-fire" aria-hidden="true" />}
          <span className="badge-detail__seal">
            <Icon size={28} />
          </span>
          <div>
            <h3>{achievement.name}</h3>
            <p>{achievement.description}</p>
          </div>
        </div>

        <dl className="badge-detail__meta">
          <div>
            <dt>Status</dt>
            <dd>
              {achievement.unlocked ? (
                <>
                  <Check size={13} /> Earned
                </>
              ) : (
                <>
                  <Lock size={12} /> In progress
                </>
              )}
            </dd>
          </div>
          <div>
            <dt>{achievement.unlocked ? "Earned on" : "Progress"}</dt>
            <dd>{achievement.unlocked ? dateLabel : `${achievement.progress}%`}</dd>
          </div>
          <div>
            <dt>Badge XP</dt>
            <dd>+{achievement.xp} XP</dd>
          </div>
          <div>
            <dt>Coin reward</dt>
            <dd>{coinReward > 0 ? `+${coinReward} coins` : "Not configured"}</dd>
          </div>
        </dl>

        {achievement.unlocked ? (
          <>
            <div className="badge-detail__how">
              <strong>How it was earned</strong>
              {ruleLabel[achievement.rule.kind]} — {achievement.rule.value} recorded and verified
              from your activity log. Coins for this badge are paid once, keyed to the badge, so it
              cannot be claimed twice.
            </div>
            <div className="lesson-coach">
              <Mascot size="sm" mood="celebrating" say="Badges are proof, not decoration. This one is yours." />
            </div>
            <div className="dd__share-row">
              <Button variant="gold" icon={<Share2 size={15} />} onClick={() => setSharing(true)}>
                Share this achievement
              </Button>
              <Button variant="secondary" onClick={onClose}>
                Close
              </Button>
            </div>
          </>
        ) : (
          <>
            <ProgressBar
              value={achievement.progress}
              label={`${achievement.name} progress`}
              tone="gold"
            />
            <div className="badge-detail__how">
              <strong>What is still needed</strong>
              {remaining} more {ruleLabel[achievement.rule.kind]} ({currentValue(achievement)} of{" "}
              {achievement.rule.value}). The badge unlocks automatically the moment your recorded
              work crosses the threshold — there is nothing to claim. Sharing stays disabled until
              then.
            </div>
            <div className="dd__share-row">
              <Button variant="secondary" onClick={onClose}>
                Keep working
              </Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
