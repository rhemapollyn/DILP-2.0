import { useNavigate } from "react-router-dom";
import { Check, Lock, Star, Trophy } from "lucide-react";

import { useLearner } from "../../state/LearnerProvider";

interface PathNode {
  id: string;
  label: string;
  caption: string;
  x: number;
  y: number;
  kind: "week" | "boss";
  weekNumber?: number;
  month?: number;
}

/**
 * The month's path: its four weeks, then the Boss Level for that month. Boss
 * Levels live inside their month; graduation is deliberately absent because it
 * only exists after Month 3's final project is approved.
 */
export function WeekPath() {
  const navigate = useNavigate();
  const {
    weeks,
    weekState,
    bossResult,
    bossReady,
    bossUnlocked,
    currentMonth,
    currentWeek,
    track,
    toast,
  } = useLearner();

  const monthWeeks = weeks.filter(
    (week) => Math.ceil(week.number / 4) === currentMonth,
  );
  const positions = [
    { x: 120, y: 70 },
    { x: 400, y: 70 },
    { x: 670, y: 70 },
    { x: 670, y: 225 },
    { x: 300, y: 225 },
  ];

  const nodes: PathNode[] = [
    ...monthWeeks.map((week, index) => ({
      id: `w${week.number}`,
      label: `Week ${week.number}`,
      caption: week.theme,
      x: positions[index]?.x ?? 120,
      y: positions[index]?.y ?? 70,
      kind: "week" as const,
      weekNumber: week.number,
    })),
    {
      id: `boss-${currentMonth}`,
      label: `Boss Level ${currentMonth}`,
      caption: track.months[currentMonth - 1]?.name ?? `Month ${currentMonth}`,
      x: 300,
      y: 380,
      kind: "boss" as const,
      month: currentMonth,
    },
  ];

  const edges = nodes.slice(0, -1).map((_node, index) => [index, index + 1] as [number, number]);

  const nodeState = (node: PathNode): "done" | "current" | "locked" => {
    if (node.kind === "week" && node.weekNumber) {
      const state = weekState(node.weekNumber);
      if (state === "done") return "done";
      if (state === "locked") return "locked";
      return "current";
    }
    const month = node.month ?? currentMonth;
    if (bossResult(month)?.passed) return "done";
    if (bossUnlocked(month) && bossReady(month)) return "current";
    return "locked";
  };

  const go = (node: PathNode) => {
    const state = nodeState(node);
    if (state === "locked") {
      toast(
        node.kind === "week"
          ? `Pass the week ${(node.weekNumber ?? 1) - 1} assessment to unlock this week`
          : `Pass the week ${(node.month ?? currentMonth) * 4} assessment to open Boss Level ${node.month ?? currentMonth}`,
        "info",
      );
      return;
    }
    if (node.kind === "week" && node.weekNumber) {
      navigate(`/learn/week/${node.weekNumber}`);
      return;
    }
    navigate(`/boss/${node.month ?? currentMonth}`);
  };

  return (
    <div className="path">
      <div className="path__canvas">
        <svg className="path__lines" viewBox="0 0 800 460" preserveAspectRatio="none" aria-hidden="true">
          {edges.map(([from, to]) => {
            const start = nodes[from];
            const end = nodes[to];
            const active = nodeState(start) === "done";
            return (
              <line
                key={`${start.id}-${end.id}`}
                x1={start.x}
                y1={start.y}
                x2={end.x}
                y2={end.y}
                stroke={active ? "#f0c14b" : "#d7e0ec"}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray="1 16"
              />
            );
          })}
        </svg>

        {nodes.map((node) => {
          const state = nodeState(node);
          return (
            <div
              key={node.id}
              className={`pnode pnode--${node.kind}`}
              style={{ left: `${(node.x / 800) * 100}%`, top: `${(node.y / 460) * 100}%` }}
            >
              {state === "current" && <span className="pnode__start">START</span>}
              <button
                type="button"
                className={`pnode__btn is-${state}`}
                onClick={() => go(node)}
                aria-label={`${node.label} — ${state}`}
              >
                {node.kind === "boss" ? (
                  <Trophy size={26} />
                ) : state === "done" ? (
                  <Check size={28} strokeWidth={3} />
                ) : state === "current" ? (
                  <Star size={26} fill="currentColor" />
                ) : (
                  <Lock size={22} />
                )}
              </button>
              <span className="pnode__label">
                {node.label}
                <em>{node.caption}</em>
              </span>
            </div>
          );
        })}
      </div>
      <p className="path__caption">
        Month {currentMonth}: {track.months[currentMonth - 1]?.name} · week {currentWeek} of 12. The
        Boss Level sits inside the month, after week {currentMonth * 4}.
      </p>
    </div>
  );
}
