import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Coins, Sparkles, X } from "lucide-react";

import { Modal } from "../common/Modal";
import { Button } from "../common/Button";
import { useLearner } from "../../state/LearnerProvider";

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const COIN_COUNT = 10;

/**
 * The live coin balance. It animates the count up whenever the confirmed
 * balance changes, and is the flight target for the coin animation
 * (`data-coin-balance` is read by CoinRewardLayer).
 */
export function CoinBalance({ compact = false }: { compact?: boolean }) {
  const { snapshot, rewardEvent, setWalletOpen } = useLearner();
  const target = snapshot.coins ?? 0;
  const [display, setDisplay] = useState(target);
  const displayRef = useRef(target);

  useEffect(() => {
    const from = displayRef.current;
    const delta = target - from;
    if (delta === 0) return;
    const started = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / 700);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(from + delta * eased);
      displayRef.current = value;
      setDisplay(value);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return (
    <button
      type="button"
      className={`coin-pill ${rewardEvent ? "is-glowing" : ""} ${compact ? "is-compact" : ""}`}
      data-coin-balance
      onClick={() => setWalletOpen(true)}
      aria-label={`${target} DILP coins. Open your coin wallet.`}
    >
      <span className="coin-pill__disc" aria-hidden="true">
        <Coins size={16} />
      </span>
      <strong>{display}</strong>
      {!compact && <span className="coin-pill__label">coins</span>}
    </button>
  );
}

interface Flight {
  id: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  delay: number;
  spread: number;
}

/**
 * Listens for a reward the provider has already committed to the ledger, then
 * flies golden coins from the action to the real coin balance element. The
 * animation is purely a confirmation: the balance has already been written.
 */
export function CoinRewardLayer() {
  const { rewardEvent, clearRewardEvent } = useLearner();
  const [flights, setFlights] = useState<Flight[]>([]);
  const [landed, setLanded] = useState(false);

  useEffect(() => {
    if (!rewardEvent) return;
    const node = document.querySelector("[data-coin-balance]");
    const rect = node?.getBoundingClientRect();
    const toX = rect ? rect.left + rect.width / 2 : window.innerWidth - 56;
    const toY = rect ? rect.top + rect.height / 2 : 40;
    const fromX = window.innerWidth / 2;
    const fromY = Math.min(window.innerHeight - 120, window.innerHeight * 0.62);

    setLanded(false);
    setFlights(
      Array.from({ length: COIN_COUNT }, (_, index) => ({
        id: `${rewardEvent.id}-${index}`,
        fromX,
        fromY,
        toX,
        toY,
        delay: index * 0.045,
        spread: (index % 2 === 0 ? 1 : -1) * (36 + (index % 5) * 26),
      })),
    );

    const land = window.setTimeout(() => {
      setLanded(true);
      setFlights([]);
    }, 900);
    const done = window.setTimeout(clearRewardEvent, 1900);

    return () => {
      window.clearTimeout(land);
      window.clearTimeout(done);
    };
  }, [rewardEvent, clearRewardEvent]);

  return (
    <>
      <div className="coin-flight-layer" aria-hidden="true">
        {flights.map((flight) => (
          <motion.span
            key={flight.id}
            className="coin-flight"
            style={{ left: flight.fromX, top: flight.fromY }}
            initial={{ opacity: 0, scale: 0.4, x: 0, y: 0, rotate: 0 }}
            animate={{
              opacity: [0, 1, 1, 1],
              scale: [0.4, 1.15, 1, 0.75],
              x: [0, flight.spread, (flight.toX - flight.fromX) * 0.55, flight.toX - flight.fromX],
              y: [
                0,
                -70 - Math.abs(flight.spread) * 0.4,
                (flight.toY - flight.fromY) * 0.5 - 40,
                flight.toY - flight.fromY,
              ],
              rotate: [0, 140, 320, 620],
            }}
            transition={{ duration: 0.85, delay: flight.delay, ease: [0.32, 0.9, 0.4, 1] }}
          >
            <Coins size={20} />
          </motion.span>
        ))}
        {landed && rewardEvent && (
          <motion.span
            className="coin-flight-glow"
            style={{ left: rewardEvent.origin?.x ?? window.innerWidth - 56, top: 22 }}
            initial={{ opacity: 0.9, scale: 0.4 }}
            animate={{ opacity: 0, scale: 2.6 }}
            transition={{ duration: 0.7 }}
          />
        )}
      </div>

      <AnimatePresence>
        {rewardEvent && (
          <motion.div
            key={rewardEvent.id}
            className="coin-reward-card"
            initial={{ opacity: 0, y: 26, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.97 }}
            transition={{ duration: 0.24 }}
            role="status"
            aria-live="polite"
          >
            <span className="coin-reward-card__burst" aria-hidden="true" />
            <span className="coin-reward-card__icon" aria-hidden="true">
              <Sparkles size={18} />
            </span>
            <div className="coin-reward-card__copy">
              <strong>+{rewardEvent.amount} COINS</strong>
              <span>{rewardEvent.reason}</span>
            </div>
            <span className="coin-reward-card__balance">
              {rewardEvent.balance.toLocaleString("en-GB")}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function CoinWalletModal() {
  const { walletOpen, setWalletOpen, coinLedger, snapshot } = useLearner();
  const rows = [...coinLedger].reverse();

  return (
    <Modal open={walletOpen} onClose={() => setWalletOpen(false)} eyebrow="Wallet" title="DILP coin history">
      <div className="wallet">
        <div className="wallet__head">
          <span className="wallet__balance">
            <Coins size={22} aria-hidden="true" />
            <strong>{(snapshot.coins ?? 0).toLocaleString("en-GB")}</strong>
            <em>coins</em>
          </span>
          <span className="wallet__meta">
            {rows.length} transaction{rows.length === 1 ? "" : "s"} · XP is tracked separately
          </span>
        </div>

        {rows.length === 0 ? (
          <p className="wallet__empty">
            No coins yet. Finishing a lesson credits your wallet the moment the server confirms it.
          </p>
        ) : (
          <ul className="wallet__list">
            {rows.map((row) => (
              <li key={row.id} className={row.amount > 0 ? "wallet__row" : "wallet__row is-negative"}>
                <span className="wallet__ic" aria-hidden="true">
                  <Coins size={15} />
                </span>
                <span className="wallet__copy">
                  <strong>{row.reason}</strong>
                  <em>
                    {dayFormat.format(new Date(row.at))} · {row.activity.replace("-", " ")}
                  </em>
                </span>
                <span className="wallet__amount">
                  {row.amount > 0 ? "+" : "−"}
                  {Math.abs(row.amount)}
                  <em>{row.balanceAfter}</em>
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className="wallet__foot">
          <Button variant="secondary" icon={<X size={14} />} onClick={() => setWalletOpen(false)}>
            Close
          </Button>
          <p>
            Each activity appears once. Refreshing the page or repeating a submission cannot credit
            the same reward key twice.
          </p>
        </div>
      </div>
    </Modal>
  );
}
