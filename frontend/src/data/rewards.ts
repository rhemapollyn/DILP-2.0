import type { CoinTransaction, LearnerSnapshot, RewardActivity } from "../types/learner";
import type { TrackId } from "../types/landing";

/**
 * Coin reward configuration.
 *
 * Only activities listed here can pay coins, and only while the rule is
 * enabled. Administrators edit these rules from the admin console; learners
 * never determine the amount.
 */

export interface RewardRule {
  activity: RewardActivity;
  label: string;
  hint: string;
  coins: number;
  enabled: boolean;
  /** One-time rules pay once per learner; repeatable rules need a unique key. */
  repeatable: boolean;
}

export type RewardConfig = Record<TrackId, RewardRule[]>;

const TRACK_IDS: TrackId[] = ["frontend", "backend", "data", "product", "cyber"];

/** v3 retuned the economy (5/10/15/35...) and added module, streak and course rules. */
export const REWARDS_KEY = "dilp.reward.rules.v3";

export function defaultRules(): RewardRule[] {
  return [
    {
      activity: "lesson",
      label: "Lesson completed",
      hint: "Paid once per lesson, after the Try It Yourself task is passed.",
      coins: 5,
      enabled: true,
      repeatable: true,
    },
    {
      activity: "practice",
      label: "Practice exercise",
      hint: "Paid once per validated submission; reopening or re-running pays nothing.",
      coins: 10,
      enabled: true,
      repeatable: true,
    },
    {
      activity: "assessment",
      label: "Weekly assessment passed",
      hint: "Paid on the first pass only; retakes do not pay again.",
      coins: 15,
      enabled: true,
      repeatable: false,
    },
    {
      activity: "module",
      label: "Module completed",
      hint: "Paid once when every lesson inside a module is complete.",
      coins: 35,
      enabled: true,
      repeatable: false,
    },
    {
      activity: "weekly-milestone",
      label: "Weekly milestone",
      hint: "Paid when every lesson in a week is complete.",
      coins: 20,
      enabled: true,
      repeatable: false,
    },
    {
      activity: "streak",
      label: "7-day learning streak",
      hint: "Paid once when the recorded streak reaches seven days.",
      coins: 20,
      enabled: true,
      repeatable: false,
    },
    {
      activity: "course",
      label: "Entire course completed",
      hint: "Paid once when every lesson in the course is complete.",
      coins: 75,
      enabled: true,
      repeatable: false,
    },
    {
      activity: "achievement",
      label: "Badge unlocked",
      hint: "Paid once per badge when its real condition is met.",
      coins: 30,
      enabled: true,
      repeatable: false,
    },
    {
      activity: "boss",
      label: "Boss Level cleared",
      hint: "Paid once per monthly Boss Level.",
      coins: 100,
      enabled: true,
      repeatable: false,
    },
    {
      activity: "project",
      label: "Project approved",
      hint: "Paid once, when a reviewer approves the submitted project.",
      coins: 150,
      enabled: true,
      repeatable: false,
    },
    {
      activity: "graduation",
      label: "Programme graduation",
      hint: "Paid once, when the final project is approved and the certificate is issued.",
      coins: 500,
      enabled: true,
      repeatable: false,
    },
  ];
}

export function readRewardConfig(): RewardConfig {
  const base = Object.fromEntries(TRACK_IDS.map((id) => [id, defaultRules()])) as RewardConfig;
  try {
    const raw = window.localStorage.getItem(REWARDS_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<RewardConfig>;
    for (const id of TRACK_IDS) {
      const stored = parsed?.[id];
      if (!Array.isArray(stored)) continue;
      base[id] = base[id].map((rule) => {
        const match = stored.find((item) => item?.activity === rule.activity);
        return match ? { ...rule, coins: Math.max(0, Number(match.coins) || 0), enabled: Boolean(match.enabled) } : rule;
      });
    }
    return base;
  } catch {
    return base;
  }
}

export function writeRewardConfig(config: RewardConfig): void {
  try {
    window.localStorage.setItem(REWARDS_KEY, JSON.stringify(config));
  } catch {
    /* storage unavailable: the in-memory configuration still applies */
  }
}

export function ruleFor(trackId: TrackId, activity: RewardActivity): RewardRule | undefined {
  return readRewardConfig()[trackId]?.find((rule) => rule.activity === activity);
}

/** The configured payout for an activity, or 0 when it is not configured. */
export function coinsFor(trackId: TrackId, activity: RewardActivity): number {
  const rule = ruleFor(trackId, activity);
  if (!rule || !rule.enabled) return 0;
  return Math.max(0, Math.round(rule.coins));
}

/* ------------------------------------------------------------- the ledger */

let ledgerSequence = 0;

function nextId(): string {
  ledgerSequence += 1;
  return `tx-${Date.now().toString(36)}-${ledgerSequence}`;
}

export function makeTransaction(input: {
  key: string;
  amount: number;
  reason: string;
  activity: RewardActivity;
  refId?: string;
  balanceAfter: number;
  at?: string;
}): CoinTransaction {
  return {
    id: nextId(),
    key: input.key,
    at: input.at ?? new Date().toISOString(),
    amount: input.amount,
    reason: input.reason,
    activity: input.activity,
    refId: input.refId,
    balanceAfter: input.balanceAfter,
  };
}

/**
 * Rebuilds a missing ledger from the recorded activity history so an older
 * snapshot still has a balanced, auditable wallet.
 */
export function ledgerFromSnapshot(snapshot: LearnerSnapshot): CoinTransaction[] {
  const entries = [...(snapshot.activityLog ?? [])]
    .filter((entry) => entry.coins > 0)
    .sort((a, b) => a.at.localeCompare(b.at));

  let balance = 0;
  const rows: CoinTransaction[] = [];
  for (const entry of entries) {
    balance += entry.coins;
    rows.push(
      makeTransaction({
        key: `history:${entry.id}`,
        amount: entry.coins,
        reason: entry.label,
        activity: entry.kind === "practice" ? "practice" : entry.kind === "assessment" ? "assessment" : entry.kind === "boss" ? "boss" : entry.kind === "project" ? "project" : entry.kind === "graduation" ? "graduation" : "lesson",
        balanceAfter: balance,
        at: entry.at,
      }),
    );
  }

  const stored = snapshot.coins ?? 0;
  if (stored > balance) {
    balance += stored - balance;
    rows.unshift(
      makeTransaction({
        key: "opening-balance",
        amount: stored - rows.reduce((sum, row) => sum + row.amount, 0),
        reason: "Opening balance",
        activity: "lesson",
        balanceAfter: balance,
        at: snapshot.joined ? new Date(`${snapshot.joined}T08:00:00`).toISOString() : undefined,
      }),
    );
  }
  return rows;
}

export function ledgerBalance(ledger: CoinTransaction[]): number {
  return ledger.reduce((sum, row) => sum + row.amount, 0);
}

export function earnedCoins(ledger: CoinTransaction[]): number {
  return ledger.filter((row) => row.amount > 0).reduce((sum, row) => sum + row.amount, 0);
}

/**
 * Commits one reward to the ledger if (and only if) its idempotency key has not
 * been paid before and the track rule is enabled. Returns the unchanged
 * snapshot when nothing was paid, so callers can never double-credit.
 */
export function commitReward(
  snapshot: LearnerSnapshot,
  input: { key: string; activity: RewardActivity; reason: string; refId?: string },
): { snapshot: LearnerSnapshot; transaction?: CoinTransaction } {
  const ledger = snapshot.coinLedger ?? [];
  if (ledger.some((row) => row.key === input.key)) return { snapshot };
  const amount = coinsFor(snapshot.trackId, input.activity);
  if (amount <= 0) return { snapshot };
  const balanceAfter = ledgerBalance(ledger) + amount;
  const transaction = makeTransaction({
    key: input.key,
    amount,
    reason: input.reason,
    activity: input.activity,
    refId: input.refId,
    balanceAfter,
  });
  return {
    snapshot: { ...snapshot, coins: balanceAfter, coinLedger: [...ledger, transaction] },
    transaction,
  };
}

/**
 * Commits a purchase. Coins leave the wallet immediately and the idempotency
 * key is unique per purchase, so a repeat purchase is a new, deliberate spend
 * while a replayed receipt can never charge twice.
 */
export function commitSpend(
  snapshot: LearnerSnapshot,
  input: { itemId: string; price: number; reason: string },
): { snapshot: LearnerSnapshot; transaction?: CoinTransaction; error?: string } {
  const ledger = snapshot.coinLedger ?? [];
  const balance = ledgerBalance(ledger);
  if (input.price <= 0) return { snapshot, error: "That item has no price." };
  if (balance < input.price) {
    return {
      snapshot,
      error: `You need ${input.price - balance} more coins for this.`,
    };
  }
  const key = `purchase:${input.itemId}:${Date.now()}`;
  const transaction = makeTransaction({
    key,
    amount: -input.price,
    reason: input.reason,
    activity: "lesson",
    refId: input.itemId,
    balanceAfter: balance - input.price,
  });
  return {
    snapshot: { ...snapshot, coins: balance - input.price, coinLedger: [...ledger, transaction] },
    transaction,
  };
}

/** Ensures every snapshot has a ledger that explains its balance. */
export function normalizeLedger(snapshot: LearnerSnapshot): LearnerSnapshot {
  if (snapshot.coinLedger && snapshot.coinLedger.length > 0) return snapshot;
  const coinLedger = ledgerFromSnapshot(snapshot);
  return { ...snapshot, coinLedger, coins: ledgerBalance(coinLedger) };
}
