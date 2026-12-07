import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Facebook,
  Linkedin,
  MessageCircle,
  Share2,
  Twitter,
} from "lucide-react";

import { Button } from "../common/Button";
import { AnimatedAvatar, avatarVariantFor } from "../common/AnimatedAvatar";
import { useLearner } from "../../state/LearnerProvider";

export interface SharePayload {
  /** Big headline on the card, e.g. the badge or certificate title. */
  title: string;
  /** Small label above the title, e.g. "Achievement unlocked". */
  kicker: string;
  description: string;
  learnerName: string;
  trackName: string;
  dateLabel: string;
  photo?: string;
  xp?: number;
  coins?: number;
  /** Extra chips such as "7-day streak" or "Month 2". */
  facts?: string[];
  /** Where a reader can learn more. */
  path: string;
  /** File name stem for the downloaded image. */
  slug: string;
}

/* ---------------------------------------------------------------- palette */

const INK = "#0d2947";
const INK_SOFT = "#4c607a";
const GOLD = "#c9962b";
const GOLD_SOFT = "#f3e2b8";
const CREAM = "#fbf7ee";
const CREAM_DEEP = "#f4ecdc";
const EMERALD = "#0f6b4f";

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines - 1) break;
    } else {
      line = candidate;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  else if (line && lines.length === maxLines) {
    let last = lines[lines.length - 1];
    while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 1) {
      last = last.slice(0, -1);
    }
    lines[lines.length - 1] = `${last}…`;
  }
  return lines;
}

/**
 * Branded share interface. It generates the 1080×1350 card on the device,
 * offers every channel and never publishes anything: each button opens the
 * provider's own composer, and only after the learner ticks the approval box.
 */
export function ShareStudio({ payload }: { payload: SharePayload }) {
  const { equipped } = useLearner();
  const [approved, setApproved] = useState(false);
  const [caption, setCaption] = useState(
    `${payload.title} — ${payload.learnerName} on the ${payload.trackName} track at DILP, Cedars Productivity Centre. ${payload.description}`,
  );
  const [status, setStatus] = useState<string | null>(null);

  const shareUrl = useMemo(() => {
    try {
      return `${window.location.origin}${payload.path}`;
    } catch {
      return payload.path;
    }
  }, [payload.path]);

  const buildCanvas = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    /* paper */
    const paper = ctx.createLinearGradient(0, 0, 1080, 1350);
    paper.addColorStop(0, "#fffdf8");
    paper.addColorStop(0.55, CREAM);
    paper.addColorStop(1, CREAM_DEEP);
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, 1080, 1350);

    /* soft corner wash */
    const wash = ctx.createRadialGradient(960, 1180, 40, 960, 1180, 560);
    wash.addColorStop(0, "rgba(201, 150, 43, 0.18)");
    wash.addColorStop(1, "rgba(201, 150, 43, 0)");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 1080, 1350);

    /* double rule frame */
    ctx.strokeStyle = "rgba(13, 41, 71, 0.18)";
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 36, 1008, 1278);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.strokeRect(52, 52, 976, 1246);

    /* header band */
    ctx.fillStyle = INK;
    ctx.fillRect(52, 52, 976, 128);
    ctx.fillStyle = GOLD;
    ctx.fillRect(52, 180, 976, 5);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 40px Nunito, Segoe UI, sans-serif";
    ctx.fillText("DILP", 96, 116);
    ctx.font = "700 17px Nunito, Segoe UI, sans-serif";
    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    ctx.fillText("Digital Innovation & Leadership Program", 96, 146);

    ctx.textAlign = "right";
    ctx.font = "700 18px Nunito, Segoe UI, sans-serif";
    ctx.fillStyle = "#e9d6a6";
    ctx.fillText("CEDARS PRODUCTIVITY CENTRE", 984, 120);

    /* kicker */
    ctx.textAlign = "center";
    ctx.font = "900 22px Nunito, Segoe UI, sans-serif";
    ctx.fillStyle = EMERALD;
    const kicker = payload.kicker.toUpperCase();
    ctx.fillText(kicker, 540, 292);
    const kickerWidth = ctx.measureText(kicker).width;
    ctx.strokeStyle = "rgba(15, 107, 79, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(540 - kickerWidth / 2 - 52, 285);
    ctx.lineTo(540 - kickerWidth / 2 - 16, 285);
    ctx.moveTo(540 + kickerWidth / 2 + 16, 285);
    ctx.lineTo(540 + kickerWidth / 2 + 52, 285);
    ctx.stroke();

    /* title */
    ctx.fillStyle = INK;
    ctx.font = "900 68px Nunito, Segoe UI, sans-serif";
    const titleLines = wrapLines(ctx, payload.title, 820, 2);
    let y = 386;
    for (const line of titleLines) {
      ctx.fillText(line, 540, y);
      y += 80;
    }

    /* description */
    ctx.fillStyle = INK_SOFT;
    ctx.font = "600 26px Nunito, Segoe UI, sans-serif";
    const descLines = wrapLines(ctx, payload.description, 760, 3);
    y += 18;
    for (const line of descLines) {
      ctx.fillText(line, 540, y);
      y += 40;
    }

    /* medal */
    const medalY = Math.min(760, y + 82);
    ctx.beginPath();
    ctx.arc(540, medalY, 74, 0, Math.PI * 2);
    ctx.fillStyle = "#fffdf6";
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(540, medalY, 60, 0, Math.PI * 2);
    ctx.strokeStyle = GOLD_SOFT;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.font = "900 40px Nunito, Segoe UI, sans-serif";
    ctx.fillText("★", 540, medalY + 14);

    /* learner */
    const learnerY = medalY + 138;
    ctx.fillStyle = INK;
    ctx.font = "900 42px Nunito, Segoe UI, sans-serif";
    ctx.fillText(payload.learnerName, 540, learnerY);
    ctx.font = "700 22px Nunito, Segoe UI, sans-serif";
    ctx.fillStyle = INK_SOFT;
    ctx.fillText(`${payload.trackName}  ·  ${payload.dateLabel}`, 540, learnerY + 38);

    /* divider */
    ctx.strokeStyle = "rgba(13, 41, 71, 0.16)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(250, learnerY + 74);
    ctx.lineTo(830, learnerY + 74);
    ctx.stroke();

    /* facts as pills */
    const facts = [
      payload.xp !== undefined ? `+${payload.xp} XP` : null,
      payload.coins !== undefined ? `+${payload.coins} coins` : null,
      ...(payload.facts ?? []),
    ].filter((fact): fact is string => Boolean(fact));

    if (facts.length) {
      ctx.font = "800 19px Nunito, Segoe UI, sans-serif";
      const pillHeight = 40;
      const gap = 12;
      const widths = facts.map((fact) => ctx.measureText(fact).width + 38);
      const total = widths.reduce((sum, width) => sum + width, 0) + gap * (facts.length - 1);
      let x = 540 - total / 2;
      const pillY = learnerY + 102;
      facts.forEach((fact, index) => {
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "rgba(13, 41, 71, 0.16)";
        ctx.lineWidth = 1.5;
        const radius = pillHeight / 2;
        ctx.beginPath();
        ctx.roundRect(x, pillY, widths[index], pillHeight, radius);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = index === 0 ? EMERALD : INK;
        ctx.textAlign = "left";
        ctx.fillText(fact, x + 19, pillY + 26);
        x += widths[index] + gap;
      });
      ctx.textAlign = "center";
    }

    /* footer */
    ctx.fillStyle = INK;
    ctx.font = "800 20px Nunito, Segoe UI, sans-serif";
    ctx.fillText("Learn. Build. Lead.", 540, 1210);
    ctx.fillStyle = INK_SOFT;
    ctx.font = "600 17px Nunito, Segoe UI, sans-serif";
    ctx.fillText("dilp · cedars productivity centre", 540, 1242);

    return canvas;
  };

  const download = () => {
    const canvas = buildCanvas();
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `dilp-${payload.slug}.png`;
      link.click();
      URL.revokeObjectURL(url);
      setStatus("Card image downloaded.");
    }, "image/png");
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatus("Link copied.");
    } catch {
      setStatus("Copy failed — select the link manually.");
    }
  };

  const nativeShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: payload.title, text: caption, url: shareUrl });
        setStatus("Shared.");
      } else {
        await copyLink();
        setStatus("This device has no native share sheet, so the link was copied instead.");
      }
    } catch {
      setStatus("Sharing was cancelled.");
    }
  };

  const open = (url: string, label: string) => {
    if (!approved) return;
    window.open(url, "_blank", "noopener,noreferrer");
    setStatus(`${label} composer opened — review and publish it yourself.`);
  };

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(caption);
  const facts = [
    payload.xp !== undefined ? `+${payload.xp} XP` : null,
    payload.coins !== undefined ? `+${payload.coins} coins` : null,
    ...(payload.facts ?? []),
  ].filter((fact): fact is string => Boolean(fact));

  return (
    <div className="share-studio">
      <div
        className={`share-studio__card ${equipped.background === "achievement-background" ? "is-midnight" : ""}`}
      >
        <span className="share-studio__brand">
          <strong>DILP</strong>
          <em>Digital Innovation &amp; Leadership Program</em>
          <i>Cedars Productivity Centre</i>
        </span>
        <span className="share-studio__kicker">{payload.kicker}</span>
        <h3 className="share-studio__title">{payload.title}</h3>
        <p className="share-studio__desc">{payload.description}</p>
        <span className="share-studio__seal" aria-hidden="true">
          ★
        </span>
        <div className="share-studio__person">
          <AnimatedAvatar
            variant={avatarVariantFor("female")}
            size="sm"
            photo={payload.photo}
            name={payload.learnerName}
          />
          <span>
            <strong>{payload.learnerName}</strong>
            <em>
              {payload.trackName} · {payload.dateLabel}
            </em>
          </span>
        </div>
        {facts.length > 0 && (
          <div className="share-studio__chips">
            {facts.map((fact) => (
              <span key={fact}>{fact}</span>
            ))}
          </div>
        )}
        <span className="share-studio__foot">Learn. Build. Lead.</span>
      </div>

      <label className="share-studio__caption">
        <span>Caption</span>
        <textarea value={caption} onChange={(event) => setCaption(event.target.value)} rows={3} />
      </label>

      <label className="share-studio__approval">
        <input
          type="checkbox"
          checked={approved}
          onChange={(event) => setApproved(event.target.checked)}
        />
        <span>
          I approve sharing this {payload.kicker.toLowerCase()} publicly. Nothing is posted until I
          publish it on the chosen platform.
        </span>
      </label>

      <div className="share-studio__channels">
        <button type="button" disabled={!approved} onClick={() => open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`, "LinkedIn")}>
          <Linkedin size={14} /> LinkedIn
        </button>
        <button type="button" disabled={!approved} onClick={() => open(`https://wa.me/?text=${encodeURIComponent(`${caption} ${shareUrl}`)}`, "WhatsApp")}>
          <MessageCircle size={14} /> WhatsApp
        </button>
        <button type="button" disabled={!approved} onClick={() => open(`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`, "Facebook")}>
          <Facebook size={14} /> Facebook
        </button>
        <button type="button" disabled={!approved} onClick={() => open(`https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`, "X")}>
          <Twitter size={14} /> X
        </button>
        <button type="button" disabled={!approved} onClick={nativeShare}>
          <Share2 size={14} /> Share…
        </button>
        <button type="button" onClick={download}>
          <Download size={14} /> Image
        </button>
      </div>

      <Button variant="secondary" icon={<Copy size={14} />} onClick={copyLink} block>
        Copy public link
      </Button>

      {status && (
        <p className="share-studio__status" role="status">
          <Check size={14} /> {status}
        </p>
      )}
      <p className="share-studio__note">
        The card is generated on your device. DILP never posts on your behalf, and only verified
        achievements can be shared.
      </p>
    </div>
  );
}
