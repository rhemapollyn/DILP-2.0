import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Coins,
  Gift,
  GraduationCap,
  Lock,
  Package,
  ShoppingBag,
  Sparkles,
  Wallet,
} from "lucide-react";

import { Button, ProgressBar } from "../../components/common";
import {
  AnimatedAvatar,
  accessoryForItem,
  avatarVariantFor,
} from "../../components/common/AnimatedAvatar";
import { Modal } from "../../components/common/Modal";
import { chests, itemById, knowledgePacks, slotLabel, storeItems } from "../../data/store";
import type { StoreCategory, StoreItem } from "../../data/store";
import { revisionQuestions as courseRevisionQuestions } from "../../lib/courseAssistant";
import { useLearner } from "../../state/LearnerProvider";
import { useAuth } from "../../state/auth";
import type { QuizQuestion } from "../../types/learner";

type Tab = StoreCategory | "inventory" | "chests";

const tabs: { id: Tab; label: string; icon: typeof Gift }[] = [
  { id: "customization", label: "Customisation", icon: Sparkles },
  { id: "learning", label: "Learning boosters", icon: GraduationCap },
  { id: "inventory", label: "My inventory", icon: Package },
  { id: "chests", label: "Treasure chests", icon: Gift },
];

function ItemCard({
  item,
  owned,
  uses,
  equipped,
  onBuy,
  onEquip,
  onPreview,
  previewing,
}: {
  item: StoreItem;
  owned: boolean;
  uses: number;
  equipped: boolean;
  onBuy: () => void;
  onEquip: () => void;
  onPreview?: () => void;
  previewing?: boolean;
}) {
  const affordable = true;
  const tryOn = item.slot === "accessory" && !item.chestOnly;
  return (
    <article className={`store-item tone-${item.tone} ${owned ? "is-owned" : ""}`}>
      <div className="store-item__preview" aria-hidden="true">
        <span>{item.preview}</span>
      </div>
      <div className="store-item__body">
        <div className="store-item__head">
          <h3>{item.name}</h3>
          {owned && (
            <span className="chip chip--mint">
              <Check size={10} /> Owned
            </span>
          )}
        </div>
        <p>{item.description}</p>
        <div className="store-item__foot">
          {item.chestOnly ? (
            <span className="store-item__price">Chest reward only</span>
          ) : (
            <span className="store-item__price">
              <Coins size={14} /> {item.price} DC
              {item.kind === "consumable" && <em>each</em>}
            </span>
          )}

          {item.chestOnly ? (
            <span className="store-item__note">Opens from a milestone chest</span>
          ) : owned && item.kind === "cosmetic" ? (
            <Button variant={equipped ? "gold" : "secondary"} size="sm" onClick={onEquip}>
              {equipped ? "Unequip" : "Equip"}
            </Button>
          ) : owned ? (
            <span className="store-item__note">
              {item.kind === "consumable" ? `${uses} remaining` : "Unlocked"}
            </span>
          ) : (
            <Button
              variant="gold"
              size="sm"
              onClick={onBuy}
              disabled={!affordable}
              icon={<ShoppingBag size={13} />}
            >
              Buy
            </Button>
          )}
        </div>
        {tryOn && (
          <button
            type="button"
            className={`store-item__tryon ${previewing ? "is-active" : ""}`}
            onClick={onPreview}
          >
            {previewing ? "Previewing on your avatar" : "Try it on"}
          </button>
        )}
      </div>
    </article>
  );
}

export default function StorePage() {
  const {
    trackId,
    track,
    snapshot,
    inventory,
    equipped,
    ownedItem,
    itemUses,
    purchaseItem,
    equipItem,
    chestProgress,
    claimChest,
    currentWeek,
  } = useLearner();
  const { account } = useAuth();
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("customization");
  const [packOpen, setPackOpen] = useState(false);
  const [revisionOpen, setRevisionOpen] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, number>>({});
  const [opening, setOpening] = useState<string | null>(null);

  const balance = snapshot.coins ?? 0;
  const previewItem = previewId ? itemById(previewId) : undefined;
  const previewAccessory = accessoryForItem(previewId ?? undefined);
  const previewOwned = previewId ? ownedItem(previewId) : false;
  const customization = storeItems.filter((item) => item.category === "customization" && !item.chestOnly);
  const learning = storeItems.filter((item) => item.category === "learning");
  const chestOnly = storeItems.filter((item) => item.chestOnly);

  const revisionQuestions = useMemo<QuizQuestion[]>(() => {
    // Questions come from the modules actually taught this week.
    return courseRevisionQuestions(trackId, currentWeek)
      .slice(0, 5)
      .map((question) => ({
        id: question.id,
        prompt: question.prompt,
        options: question.options,
        answer: question.answer,
        explanation: question.explanation,
      }));
  }, [trackId, currentWeek]);

  const claim = (chestId: string) => {
    const result = claimChest(chestId);
    if (result.ok) {
      setOpening(chestId);
      window.setTimeout(() => setOpening(null), 1600);
    }
  };

  return (
    <div className="store-page">
      <div className="page-head">
        <div className="page-head__main">
          <p className="eyebrow">DILP Coins</p>
          <h1>Rewards Store</h1>
          <p className="page-lede">
            Coins come from verified work only: a lesson pays 5 DC, a practical 10 DC, an
            assessment 15 DC and a completed module 35 DC. Spend them on cosmetics or on learning
            boosters that unlock real material.
          </p>
        </div>
        <div className="page-head__actions store-balance">
          <Wallet size={18} aria-hidden="true" />
          <div>
            <strong>{balance.toLocaleString("en-GB")} DC</strong>
            <span>wallet balance</span>
          </div>
        </div>
      </div>

      <div className="store-tabs" role="tablist" aria-label="Rewards store sections">
        {tabs.map((entry) => {
          const Icon = entry.icon;
          return (
            <button
              key={entry.id}
              type="button"
              role="tab"
              aria-selected={tab === entry.id}
              className={tab === entry.id ? "store-tab is-active" : "store-tab"}
              onClick={() => setTab(entry.id)}
            >
              <Icon size={15} /> {entry.label}
              {entry.id === "chests" && (
                <em>{chests.filter((chest) => chestProgress(chest.id).ready && !chestProgress(chest.id).opened).length}</em>
              )}
            </button>
          );
        })}
      </div>

      {tab === "customization" && previewAccessory && previewItem && (
        <section className="store-tryon" aria-live="polite">
          <div className="store-tryon__stage">
            <AnimatedAvatar
              variant={avatarVariantFor(account?.avatarModel ?? account?.gender ?? "female")}
              tone={track.tone}
              size="xl"
              mood="happy"
              name={snapshot.name}
              photo={account?.photo}
              accessory={previewAccessory}
              ring
            />
          </div>
          <div className="store-tryon__copy">
            <p className="eyebrow">Try-on preview</p>
            <h2>{previewItem.name}</h2>
            <p>
              This is your avatar wearing the {previewItem.name.toLowerCase()} — exactly how it will
              look on your profile, dashboard and leaderboard. It is only a preview until you buy
              and equip it.
            </p>
            <div className="store-tryon__actions">
              {previewOwned ? (
                <Button
                  variant="gold"
                  size="sm"
                  onClick={() => {
                    equipItem(previewItem.id);
                    setPreviewId(null);
                  }}
                >
                  Equip on my avatar
                </Button>
              ) : (
                <Button variant="gold" size="sm" onClick={() => purchaseItem(previewItem.id)}>
                  Buy for {previewItem.price} DC
                </Button>
              )}
              <Button variant="secondary" size="sm" onClick={() => setPreviewId(null)}>
                Close preview
              </Button>
            </div>
          </div>
        </section>
      )}

      {tab === "customization" && (
        <div className="store-grid">
          {customization.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              owned={ownedItem(item.id)}
              uses={itemUses(item.id)}
              equipped={Boolean(item.slot && equipped[item.slot] === item.id)}
              onBuy={() => purchaseItem(item.id)}
              onEquip={() => equipItem(item.id)}
              onPreview={() => setPreviewId(previewId === item.id ? null : item.id)}
              previewing={previewId === item.id}
            />
          ))}
        </div>
      )}

      {tab === "learning" && (
        <>
          <div className="store-grid">
            {learning.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                owned={ownedItem(item.id)}
                uses={itemUses(item.id)}
                equipped={false}
                onBuy={() => purchaseItem(item.id)}
                onEquip={() => undefined}
              />
            ))}
          </div>

          <section className="panel store-unlocks">
            <div className="panel__head">
              <h2>Your learning boosters</h2>
              <span className="chip">{track.name}</span>
            </div>
            <ul className="store-unlock-list">
              <li>
                <div>
                  <strong>Knowledge Chest</strong>
                  <span>
                    {ownedItem("knowledge-chest")
                      ? "Unlocked — three vetted resources for your track."
                      : "Buy to unlock the curated resource pack."}
                  </span>
                </div>
                {ownedItem("knowledge-chest") ? (
                  <Button variant="gold" size="sm" onClick={() => setPackOpen(true)}>
                    Open pack <ArrowRight size={13} />
                  </Button>
                ) : (
                  <Lock size={16} aria-hidden="true" />
                )}
              </li>
              <li>
                <div>
                  <strong>Revision Pack</strong>
                  <span>
                    {ownedItem("revision-pack")
                      ? "Unlocked — five questions from the weeks you have opened."
                      : "Buy to unlock the revision set."}
                  </span>
                </div>
                {ownedItem("revision-pack") ? (
                  <Button variant="gold" size="sm" onClick={() => setRevisionOpen(true)}>
                    Start revision <ArrowRight size={13} />
                  </Button>
                ) : (
                  <Lock size={16} aria-hidden="true" />
                )}
              </li>
              <li>
                <div>
                  <strong>Hint Tokens</strong>
                  <span>
                    {itemUses("hint-token") > 0
                      ? `${itemUses("hint-token")} token(s) ready. Use one on a practice activity.`
                      : "None left — buy a token, then spend it from a practice activity."}
                  </span>
                </div>
                <Link className="btn btn--soft btn--sm" to="/practice">
                  Practice Centre
                </Link>
              </li>
            </ul>
          </section>
        </>
      )}

      {tab === "inventory" && (
        <div className="store-inventory">
          {inventory.length === 0 ? (
            <section className="panel store-empty">
              <Package size={26} aria-hidden="true" />
              <h2>Nothing purchased yet</h2>
              <p>
                Everything you buy or win stays here across sessions, and cosmetics can be equipped
                from this page.
              </p>
              <Button variant="gold" onClick={() => setTab("customization")}>
                Browse the store
              </Button>
            </section>
          ) : (
            <ul className="store-inventory__list">
              {inventory.map((entry) => {
                const item = itemById(entry.itemId);
                if (!item) return null;
                const isEquipped = Boolean(item.slot && equipped[item.slot] === entry.itemId);
                return (
                  <li key={`${entry.itemId}-${entry.purchasedAt}`}>
                    <span className="store-inventory__preview" aria-hidden="true">
                      {item.preview}
                    </span>
                    <span className="store-inventory__copy">
                      <strong>{item.name}</strong>
                      <em>
                        {item.slot ? slotLabel[item.slot] : item.category === "learning" ? "Learning item" : "Item"} ·
                        acquired {new Date(entry.purchasedAt).toLocaleDateString("en-GB")}
                        {item.kind === "consumable" ? ` · ${entry.uses ?? 0} remaining` : ""}
                      </em>
                    </span>
                    {item.slot ? (
                      <Button
                        variant={isEquipped ? "gold" : "secondary"}
                        size="sm"
                        onClick={() => equipItem(item.id)}
                      >
                        {isEquipped ? "Unequip" : "Equip"}
                      </Button>
                    ) : (
                      <span className={`chip ${(entry.uses ?? 1) > 0 ? "chip--mint" : ""}`}>
                        {(entry.uses ?? 0) > 0 ? "Ready" : "Used"}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {tab === "chests" && (
        <>
          <div className="chest-grid">
            {chests.map((chest) => {
              const progress = chestProgress(chest.id);
              const item = itemById(chest.itemId);
              const isOpening = opening === chest.id;
              return (
                <article
                  key={chest.id}
                  className={`chest-card tone-${chest.tone} ${progress.opened ? "is-opened" : ""} ${isOpening ? "is-opening" : ""}`}
                >
                  <div className="chest-card__lid" aria-hidden="true">
                    <span>{chest.emoji}</span>
                  </div>
                  <h3>{chest.name}</h3>
                  <p>{chest.description}</p>
                  <div className="chest-card__progress">
                    <ProgressBar
                      value={Math.round((progress.earned / progress.target) * 100)}
                      label={`${chest.name} progress`}
                      tone="gold"
                      size="sm"
                    />
                    <span>
                      {progress.earned} / {progress.target}
                    </span>
                  </div>
                  <div className="chest-card__reward">
                    <Coins size={14} /> {chest.coins} DC
                    {item ? ` · ${item.name}` : ""}
                  </div>
                  {progress.opened ? (
                    <span className="chip chip--mint">
                      <Check size={11} /> Opened
                    </span>
                  ) : (
                    <Button
                      variant={progress.ready ? "gold" : "secondary"}
                      size="sm"
                      disabled={!progress.ready}
                      onClick={() => claim(chest.id)}
                    >
                      {progress.ready ? "Open chest" : `Locked · ${progress.target - progress.earned} to go`}
                    </Button>
                  )}
                </article>
              );
            })}
          </div>
          <p className="store-note">
            Chests are milestone rewards only. There are no paid random rewards and no way to buy an
            open: the condition is checked against your completed lessons before anything is
            credited, and each chest pays once.
          </p>
        </>
      )}

      <Modal open={packOpen} onClose={() => setPackOpen(false)} eyebrow="Knowledge Chest" title={`${track.name} resource pack`}>
        <ul className="store-pack">
          {knowledgePacks[trackId].map((resource) => (
            <li key={resource.url}>
              <a href={resource.url} target="_blank" rel="noreferrer">
                <strong>{resource.label}</strong>
                <span>{resource.note}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="store-note">These are read-only links; nothing about them changes your progress.</p>
      </Modal>

      <Modal open={revisionOpen} onClose={() => setRevisionOpen(false)} eyebrow="Revision Pack" title={`Week ${currentWeek} revision set`}>
        <ol className="revision-list">
          {revisionQuestions.map((question, index) => (
            <li key={question.id}>
              <p className="revision-list__prompt">
                <span>{index + 1}</span> {question.prompt}
              </p>
              <ul className="revision-list__options">
                {question.options.map((option, optionIndex) => (
                  <li
                    key={option}
                    className={
                      revealed[question.id] !== undefined && optionIndex === question.answer
                        ? "is-answer"
                        : ""
                    }
                  >
                    {option}
                  </li>
                ))}
              </ul>
              {revealed[question.id] !== undefined ? (
                <p className="revision-list__why">{question.explanation}</p>
              ) : (
                <button
                  type="button"
                  className="revision-list__reveal"
                  onClick={() => setRevealed((current) => ({ ...current, [question.id]: 1 }))}
                >
                  Show answer and reasoning
                </button>
              )}
            </li>
          ))}
        </ol>
      </Modal>

      <p className="store-note">
        {chestOnly.length > 0
          ? "Profile frames, badges and effects won from chests appear in My inventory and can be equipped there."
          : ""}
      </p>
    </div>
  );
}
