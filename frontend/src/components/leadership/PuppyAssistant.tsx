import { useState } from "react";
import { Send, Sparkles } from "lucide-react";

import { Mascot } from "../mascot/Mascot";
import type { MascotMood } from "../mascot/Mascot";
import type { LeadershipSession } from "../../types/leadership";

interface Turn {
  id: string;
  from: "learner" | "puppy";
  text: string;
}

const prompts = [
  "What is this session about?",
  "Summarise the key points",
  "What should I write in my notes?",
  "What materials are available?",
];

const glossary: Record<string, string> = {
  inflation:
    "Inflation is the rate at which prices rise, so the same money buys less over time. If prices rise 12% a year, ₦100,000 today needs about ₦112,000 next year for the same basket.",
  "compound interest":
    "Compound interest is interest paid on your interest as well as your original amount, so growth accelerates the longer you leave it invested.",
  equity:
    "Equity is ownership. If you hold 10% equity in a business, you own 10% of what it is worth and 10% of any dividend it pays.",
  runway:
    "Runway is how many months a business can keep paying its costs with the cash it currently has. Monthly costs of ₦200,000 against ₦1,200,000 in the bank is six months of runway.",
  pricing:
    "Pricing is the number a customer agrees to pay. A useful starting point is your cost per unit plus the margin you need to stay open, tested against what customers already pay for alternatives.",
};

/**
 * Session assistant. It only answers from material published for the session
 * and says so when it cannot. It has no access to live audio or video.
 */
export function PuppyAssistant({ session }: { session: LeadershipSession }) {
  const [turns, setTurns] = useState<Turn[]>([
    {
      id: "welcome",
      from: "puppy",
      text: `I can help with "${session.title}". I only know what is published for this session — ask me to summarise it, explain a term, or help you structure notes.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [mood, setMood] = useState<MascotMood>("curious");

  const answer = (question: string): string => {
    const q = question.toLowerCase();
    const materials = session.resources.filter((resource) => resource.url);

    if (/summar|key point|recap/.test(q)) {
      if (session.summary) return session.summary;
      return `No published summary yet. From the session description: ${session.description} I can expand once ${session.speaker.name} shares notes or slides.`;
    }

    if (/note|write/.test(q)) {
      return [
        `A starting scaffold for your notes:`,
        `• Topic: ${session.topic}`,
        `• Speaker: ${session.speaker.name} — ${session.speaker.role}`,
        `• What I want to be able to explain afterwards: …`,
        `• One question I still have: …`,
        session.summary ? `• Recorded summary so far: ${session.summary}` : "• Live detail goes here as you listen.",
      ].join("\n");
    }

    if (/material|resource|slide|download|recording/.test(q)) {
      if (materials.length === 0) {
        return "Nothing has been published for download yet. The facilitator's materials appear here once they upload them.";
      }
      return `Published material: ${materials.map((item) => item.label).join("; ")}. You will find the links in the resources list.`;
    }

    if (/speaker|who is/.test(q)) {
      return `${session.speaker.name} — ${session.speaker.role}. ${session.speaker.bio}`;
    }

    if (/when|time|date|start/.test(q)) {
      return `${session.title} runs on ${session.date} from ${session.startTime} to ${session.endTime}. The countdown on this page is calculated from that schedule.`;
    }

    for (const [term, definition] of Object.entries(glossary)) {
      if (q.includes(term)) {
        return `${definition}\n\nThis is general programme material, not something the speaker said today.`;
      }
    }

    if (/example/.test(q)) {
      return "I do not have a worked example published for this session, so I will not invent one. The practice activities in your track have worked examples you can open.";
    }

    if (/live|hear|saying|audio|transcri/.test(q)) {
      return "I cannot hear or transcribe the live meeting — no transcript is connected to DILP. I can only work from the description, summary, slides and notes that are published here.";
    }

    return `I do not have enough published material to answer that. I know the session topic ("${session.topic}"), the speaker and the description — try asking for a summary, the materials, or help with notes.`;
  };

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const reply = answer(trimmed);
    setTurns((current) => [
      ...current,
      { id: `q-${Date.now()}`, from: "learner", text: trimmed },
      { id: `a-${Date.now()}`, from: "puppy", text: reply },
    ]);
    setInput("");
    setMood(reply.startsWith("I do not have") || reply.startsWith("I cannot") ? "thinking" : "happy");
  };

  return (
    <section className="ls-assistant" aria-labelledby="ls-assistant-title">
      <div className="ls-assistant__head">
        <Mascot mood={mood} size="sm" />
        <div>
          <h3 id="ls-assistant-title">Puppy session assistant</h3>
          <p>Grounded in this session's published material only.</p>
        </div>
      </div>

      <div className="ls-assistant__turns" role="log" aria-live="polite">
        {turns.map((turn) => (
          <p key={turn.id} className={`ls-turn ls-turn--${turn.from}`}>
            {turn.text}
          </p>
        ))}
      </div>

      <div className="ls-assistant__prompts">
        {prompts.map((prompt) => (
          <button key={prompt} type="button" onClick={() => send(prompt)}>
            <Sparkles size={12} aria-hidden="true" />
            {prompt}
          </button>
        ))}
      </div>

      <form
        className="ls-assistant__form"
        onSubmit={(event) => {
          event.preventDefault();
          send(input);
        }}
      >
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask about this session…"
          aria-label="Ask the puppy assistant about this session"
        />
        <button type="submit" aria-label="Send question">
          <Send size={16} />
        </button>
      </form>

      <p className="ls-assistant__limit">
        The puppy cannot hear the live meeting and does not have a transcript. If a transcript is
        connected later, answers can use it; until then it works from the published description,
        summary and resources.
      </p>
    </section>
  );
}
