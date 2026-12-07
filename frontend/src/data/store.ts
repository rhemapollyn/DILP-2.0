import type { TrackId } from "../types/landing";

/**
 * DILP Rewards Store catalogue and treasure chest definitions.
 *
 * Prices are tuned against the coin economy: a lesson pays 5 DC, an assessment
 * 15 DC and a module 35 DC, so the cheapest cosmetic is roughly twenty lessons
 * of genuine work and the top cosmetic is a full month. Nothing here is a
 * random paid reward — chests are milestone-only.
 */

export type StoreCategory = "customization" | "learning";

export type CosmeticSlot = "frame" | "theme" | "outfit" | "effect" | "background" | "accessory" | "badge";

export interface StoreItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: StoreCategory;
  /** Cosmetics are permanent; consumables carry a count; entitlements unlock a feature. */
  kind: "cosmetic" | "consumable" | "entitlement";
  preview: string;
  tone: string;
  slot?: CosmeticSlot;
  /** Consumables granted per purchase. */
  grants?: number;
  /** Chests use the same catalogue, but these items are not for sale. */
  chestOnly?: boolean;
}

export const storeItems: StoreItem[] = [
  /* ------------------------------------------------------ customization */
  {
    id: "accessory-headset",
    name: "Study headset",
    description: "Navy headphones drawn on your avatar's head — preview it on the real avatar before you equip it.",
    price: 100,
    category: "customization",
    kind: "cosmetic",
    preview: "🎧",
    tone: "blue",
    slot: "accessory",
  },
  {
    id: "accessory-glasses",
    name: "Focus glasses",
    description: "Round study glasses on your avatar's face, with a soft blue lens tint.",
    price: 120,
    category: "customization",
    kind: "cosmetic",
    preview: "👓",
    tone: "mint",
    slot: "accessory",
  },
  {
    id: "accessory-cap",
    name: "DILP cap",
    description: "A DILP-blue cap that sits on your avatar's head in every avatar view.",
    price: 150,
    category: "customization",
    kind: "cosmetic",
    preview: "🧢",
    tone: "gold",
    slot: "accessory",
  },
  {
    id: "mascot-outfit",
    name: "Mascot outfit — Scholar",
    description: "Dress the puppy tutor in the Cedars scholar gown, worn in every lesson.",
    price: 150,
    category: "customization",
    kind: "cosmetic",
    preview: "🎓",
    tone: "gold",
    slot: "outfit",
  },
  {
    id: "profile-frame",
    name: "Halo profile frame",
    description: "A gold ring with a slow orbit around your profile photograph.",
    price: 200,
    category: "customization",
    kind: "cosmetic",
    preview: "🖼️",
    tone: "gold",
    slot: "frame",
  },
  {
    id: "exclusive-badge",
    name: "Coin Collector badge",
    description: "A store-exclusive badge shown on your profile and achievement card.",
    price: 300,
    category: "customization",
    kind: "cosmetic",
    preview: "🏅",
    tone: "mint",
    slot: "badge",
  },
  {
    id: "animated-effect",
    name: "Animated profile effect",
    description: "Floating sparks above your avatar on the dashboard and profile.",
    price: 350,
    category: "customization",
    kind: "cosmetic",
    preview: "✨",
    tone: "violet",
    slot: "effect",
  },
  {
    id: "achievement-background",
    name: "Achievement background",
    description: "A midnight gradient behind your shared achievement cards.",
    price: 400,
    category: "customization",
    kind: "cosmetic",
    preview: "🌠",
    tone: "blue",
    slot: "background",
  },
  {
    id: "premium-mascot",
    name: "Premium mascot animation",
    description: "The puppy celebrates with a spin and confetti whenever you earn coins.",
    price: 450,
    category: "customization",
    kind: "cosmetic",
    preview: "🐶",
    tone: "peach",
    slot: "outfit",
  },

  /* ----------------------------------------------------------- learning */
  {
    id: "knowledge-chest",
    name: "Knowledge Chest",
    description: "Unlocks a curated resource pack for your track: three vetted sources with notes.",
    price: 120,
    category: "learning",
    kind: "entitlement",
    preview: "📚",
    tone: "blue",
  },
  {
    id: "revision-pack",
    name: "Revision Pack",
    description: "Unlocks a revision set built from the questions in the weeks you have opened.",
    price: 90,
    category: "learning",
    kind: "entitlement",
    preview: "🗂️",
    tone: "mint",
  },
  {
    id: "hint-token",
    name: "Hint Token",
    description: "One authored hint for a practice activity, without revealing the answer.",
    price: 60,
    category: "learning",
    kind: "consumable",
    preview: "💡",
    tone: "gold",
    grants: 1,
  },
  /* --------------------------------------------- chest-only exclusives */
  {
    id: "chest-bronze-pin",
    name: "Bronze learner pin",
    description: "Awarded from the Bronze Chest after five completed lessons.",
    price: 0,
    category: "customization",
    kind: "cosmetic",
    preview: "🥉",
    tone: "peach",
    slot: "badge",
    chestOnly: true,
  },
  {
    id: "chest-silver-lanyard",
    name: "Silver lanyard",
    description: "Awarded from the Silver Chest after ten completed lessons.",
    price: 0,
    category: "customization",
    kind: "cosmetic",
    preview: "🥈",
    tone: "blue",
    slot: "accessory",
    chestOnly: true,
  },
  {
    id: "chest-gold-frame",
    name: "Gold module frame",
    description: "Awarded from the Gold Chest for completing a full module.",
    price: 0,
    category: "customization",
    kind: "cosmetic",
    preview: "🥇",
    tone: "gold",
    slot: "frame",
    chestOnly: true,
  },
  {
    id: "chest-legendary-aura",
    name: "Legendary aura",
    description: "Awarded from the Legendary Chest for completing the whole course.",
    price: 0,
    category: "customization",
    kind: "cosmetic",
    preview: "🏆",
    tone: "violet",
    slot: "effect",
    chestOnly: true,
  },
];

export const itemById = (id: string): StoreItem | undefined =>
  storeItems.find((item) => item.id === id);

export const slotLabel: Record<CosmeticSlot, string> = {
  frame: "Profile frame",
  theme: "Dashboard theme",
  outfit: "Mascot outfit",
  effect: "Profile effect",
  background: "Share background",
  accessory: "Avatar accessory",
  badge: "Profile badge",
};

/* --------------------------------------------------------------- chests */

export type ChestMetric = "lessons" | "modules" | "course";

export interface ChestDefinition {
  id: string;
  name: string;
  description: string;
  metric: ChestMetric;
  target: number;
  coins: number;
  itemId: string;
  tone: string;
  emoji: string;
}

export const chests: ChestDefinition[] = [
  {
    id: "bronze",
    name: "Bronze Chest",
    description: "Opens after five completed lessons.",
    metric: "lessons",
    target: 5,
    coins: 25,
    itemId: "chest-bronze-pin",
    tone: "peach",
    emoji: "🥉",
  },
  {
    id: "silver",
    name: "Silver Chest",
    description: "Opens after ten completed lessons.",
    metric: "lessons",
    target: 10,
    coins: 40,
    itemId: "chest-silver-lanyard",
    tone: "blue",
    emoji: "🥈",
  },
  {
    id: "gold",
    name: "Gold Chest",
    description: "Opens when any module is fully complete.",
    metric: "modules",
    target: 1,
    coins: 60,
    itemId: "chest-gold-frame",
    tone: "gold",
    emoji: "🥇",
  },
  {
    id: "legendary",
    name: "Legendary Chest",
    description: "Opens when every lesson in the course is complete.",
    metric: "course",
    target: 12,
    coins: 120,
    itemId: "chest-legendary-aura",
    tone: "violet",
    emoji: "🏆",
  },
];

/** Resource packs unlocked by the Knowledge Chest, per track. */
export const knowledgePacks: Record<TrackId, { label: string; note: string; url: string }[]> = {
  frontend: [
    { label: "MDN — Learn HTML", note: "The reference every frontend team links to.", url: "https://developer.mozilla.org/en-US/docs/Learn/HTML" },
    { label: "web.dev — Learn CSS", note: "Layout and responsive patterns, with live examples.", url: "https://web.dev/learn/css" },
    { label: "A11Y Project checklist", note: "The accessibility pass before you ship.", url: "https://www.a11yproject.com/checklist/" },
  ],
  backend: [
    { label: "FastAPI documentation", note: "Requests, responses and dependency injection.", url: "https://fastapi.tiangolo.com/" },
    { label: "Real Python — Python basics", note: "Functions, classes and errors in depth.", url: "https://realpython.com/" },
    { label: "MDN — HTTP overview", note: "Status codes and the request lifecycle.", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview" },
  ],
  data: [
    { label: "SQLBolt", note: "Interactive SELECT, JOIN and GROUP BY practice.", url: "https://sqlbolt.com/" },
    { label: "pandas user guide", note: "Cleaning, reshaping and merging frames.", url: "https://pandas.pydata.org/docs/user_guide/" },
    { label: "Data to Viz", note: "Choose a chart that does not mislead.", url: "https://www.data-to-viz.com/" },
  ],
  product: [
    { label: "Nielsen Norman Group — usability", note: "Test plans and findings that hold up.", url: "https://www.nngroup.com/articles/" },
    { label: "Figma learn", note: "Components, auto layout and prototypes.", url: "https://help.figma.com/hc/en-us" },
    { label: "Gov.uk design system", note: "Accessible patterns with research behind them.", url: "https://design-system.service.gov.uk/" },
  ],
  cyber: [
    { label: "OWASP Top 10", note: "The web risks every review starts from.", url: "https://owasp.org/www-project-top-ten/" },
    { label: "MITRE ATT&CK", note: "Attacker techniques mapped to detection.", url: "https://attack.mitre.org/" },
    { label: "CISA incident response", note: "Contain, investigate, recover, review.", url: "https://www.cisa.gov/" },
  ],
};
