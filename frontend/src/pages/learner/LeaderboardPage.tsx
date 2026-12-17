import { useState } from "react";
import { Crown, Flame, Info, Trophy } from "lucide-react";

import { AnimatedAvatar, avatarVariantFor } from "../../components/common/AnimatedAvatar";
import { leaderboardForTrack } from "../../data/leaderboard";
import type { LeaderboardPeriod } from "../../data/leaderboard";
import { useApiResource } from "../../hooks/useApiResource";
import { getLeaderboard } from "../../lib/learnerApi";
import { useLearner } from "../../state/LearnerProvider";
import type { LeaderboardEntry } from "../../types/learner";
import { useAuth } from "../../state/auth";

const numberFormat = new Intl.NumberFormat("en-GB");

const periods: { id: LeaderboardPeriod; label: string; note: string }[] = [
  { id: "weekly", label: "This week", note: "XP earned since Monday" },
  { id: "monthly", label: "This month", note: "XP earned this month" },
  { id: "alltime", label: "All time", note: "Every XP you have banked" },
];

export default function LeaderboardPage() {
  const { snapshot, track, trackId, achievementProgress } = useLearner();
  const { account } = useAuth();
  const [period, setPeriod] = useState<LeaderboardPeriod>("monthly");

  const unlocked = achievementProgress.filter((item) => item.unlocked).length;
  const localBoard = leaderboardForTrack(trackId, period, {
    name: snapshot.name,
    xp: snapshot.xp,
    gender: account?.gender ?? "female",
    achievements: unlocked,
    isDemo: account?.plan === "demo",
  });

  // Real accounts rank against the cohort from the API; the demo stays local.
  const ranking = useApiResource(() => getLeaderboard(50), Boolean(account) && account?.plan !== "demo");
  const liveBoard: LeaderboardEntry[] | null = ranking.data?.length
    ? ranking.data.map((row) => ({
        id: String(row.user_id),
        name: row.full_name,
        xp: row.total_xp,
        track: track.name,
        rank: row.rank,
        isYou: row.is_current_user,
        tone: track.tone,
        level: row.level,
        achievements: row.is_current_user ? unlocked : undefined,
        gender: row.is_current_user ? account?.gender ?? "female" : undefined,
      }))
    : null;

  const board = liveBoard ?? localBoard;
  const periodList = liveBoard ? periods.filter((item) => item.id === "alltime") : periods;

  const top = board.slice(0, 3);
  const you = board.find((entry) => entry.isYou);
  const podium = [top[1], top[0], top[2]].filter(Boolean);
  const activePeriod = liveBoard
    ? { ...periods[2], note: "Live totals from the DILP API" }
    : periods.find((item) => item.id === period) ?? periods[0];

  return (
    <div className="leaderboard">
      <div className="page-head">
        <div className="page-head__main">
          <p className="eyebrow">Leaderboards</p>
          <h1>{track.name} ranking</h1>
          <p className="page-lede">
            {liveBoard
              ? "Rankings come from the DILP API and cover every learner on the platform. XP comes from lessons, practice, assessments, Boss Levels and project submissions."
              : "Only learners on your track appear here. XP comes from lessons, practice, assessments, Boss Levels and project submissions — never from opening a page."}
          </p>
        </div>
        <div className="page-head__actions">
          <span className="chip chip--gold">
            <Trophy size={11} /> You are #{you?.rank ?? "—"}
          </span>
          <span className="chip">
            <Flame size={11} /> {snapshot.streak}-day streak
          </span>
        </div>
      </div>

      <div className="leaderboard-tabs" role="tablist" aria-label="Ranking period">
        {periodList.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={period === item.id}
            className={period === item.id ? "leaderboard-tab is-active" : "leaderboard-tab"}
            onClick={() => setPeriod(item.id)}
          >
            {item.label}
          </button>
        ))}
        <span className="leaderboard-tabs__note">{activePeriod.note}</span>
      </div>

      <section className="podium">
        {podium.map((entry) => (
          <div
            key={entry.id}
            className={`podium__slot podium__slot--${entry.rank} ${entry.isYou ? "is-you" : ""}`}
          >
            <span className="podium__figure">
              <AnimatedAvatar
                variant={avatarVariantFor(entry.gender ?? "female")}
                tone={entry.tone}
                size="lg"
                mood={entry.rank === 1 ? "cheer" : "happy"}
                name={entry.name}
                photo={entry.isYou ? account?.photo : undefined}
              />
              {entry.rank === 1 && (
                <span className="podium__crown">
                  <Crown size={13} />
                </span>
              )}
            </span>
            <strong>{entry.isYou ? "You" : entry.name}</strong>
            <span className="podium__track">
              Level {entry.level}
              {entry.achievements !== undefined ? ` · ${entry.achievements} badges` : null}
            </span>
            <span className="podium__xp">{numberFormat.format(entry.xp)} XP</span>
            <span className="podium__block">{entry.rank}</span>
          </div>
        ))}
      </section>

      <section className="panel board-table">
        <div className="panel__head">
          <h2>Full ranking</h2>
          <span className="chip">
            {track.shortName} · {board.length} learners
          </span>
        </div>
        <table>
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Learner</th>
              <th scope="col">Level</th>
              <th scope="col">Badges</th>
              <th scope="col">XP</th>
            </tr>
          </thead>
          <tbody>
            {board.slice(3).map((entry) => (
              <tr key={entry.id} className={entry.isYou ? "is-you" : ""}>
                <td>
                  <span className={`board-table__rank ${entry.rank <= 3 ? "is-top" : ""}`}>
                    {entry.rank}
                  </span>
                </td>
                <td>
                  <span className="board-table__person">
                    <AnimatedAvatar
                      variant={avatarVariantFor(entry.gender ?? "female")}
                      tone={entry.tone}
                      size="sm"
                      mood={entry.isYou ? "happy" : "idle"}
                      photo={entry.isYou ? account?.photo : undefined}
                    />
                    {entry.isYou ? "You" : entry.name}
                  </span>
                </td>
                <td>{entry.level}</td>
                <td>{entry.achievements ?? "—"}</td>
                <td>
                  <strong>{numberFormat.format(entry.xp)}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="panel leaderboard-note">
        <Info size={18} aria-hidden="true" />
        <p>
          {liveBoard
            ? `Rankings are read from the API, so they cover every learner on the platform. XP rewards effort — assessments, Boss Levels and projects are what certify competence.`
            : `Rankings are within your ${track.name} track only, so you are compared with people working on the same tools and projects. XP rewards effort — assessments, Boss Levels and your graduation project are what certify competence.`}
        </p>
      </section>
    </div>
  );
}
