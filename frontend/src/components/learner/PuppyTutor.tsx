import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Check, RotateCcw, Send, Sparkles, X } from "lucide-react";

import { Mascot } from "../mascot/Mascot";
import {
  askCourseAssistant,
  clearMiss,
  missedIds,
  quickAction,
  recordMiss,
  revisionQuestions,
} from "../../lib/courseAssistant";
import type { AssistantAction, RevisionQuestion } from "../../lib/courseAssistant";
import type { Lesson, TrackMeta } from "../../types/learner";
import { useLearner } from "../../state/LearnerProvider";

interface PuppyTutorProps {
  lesson: Lesson;
  track: TrackMeta;
  moduleTitle?: string;
  weekTheme: string;
  resources: { label: string; url: string; note: string }[];
}

interface ChatMessage {
  role: "learner" | "tutor";
  text: string;
  from?: "course" | "unknown";
  lessonId?: string;
  lessonTitle?: string;
}

const quickQuestions: { action: AssistantAction; label: string }[] = [
  { action: "explain", label: "Explain this lesson" },
  { action: "define", label: "Define this term" },
  { action: "example", label: "Give me an example" },
  { action: "summarise", label: "Summarise this topic" },
  { action: "revision", label: "Revision questions" },
  { action: "test", label: "Test my understanding" },
];

/**
 * Programmed course assistant.
 *
 * It answers from the course that is in this application — lesson objectives,
 * taught explanations, terminology, worked examples and knowledge checks. No
 * external AI service is called, so it works offline and cannot invent course
 * content. Revision mode records the questions the learner gets wrong and can
 * review them again.
 */
export function PuppyTutor({ lesson, track, moduleTitle }: PuppyTutorProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"ask" | "revision">("ask");
  const [input, setInput] = useState("");
  const logRef = useRef<HTMLDivElement>(null);
  const { equipped, toast } = useLearner();
  const outfitClass =
    equipped.outfit === "mascot-outfit"
      ? "ms--scholar"
      : equipped.outfit === "premium-mascot"
        ? "ms--premium"
        : undefined;

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      role: "tutor",
      text: `I am the course assistant for ${track.name}. Everything I say comes from your course material — the lesson “${lesson.title}”${moduleTitle ? ` in ${moduleTitle}` : ""}, its key terms, worked examples and knowledge checks.\n\nI will not invent facts and I will not give you assessment answers. Ask a question, or use one of the buttons.`,
    },
  ]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open, tab]);

  const send = (question: string) => {
    const text = question.trim();
    if (!text) return;
    setInput("");
    setMessages((current) => [...current, { role: "learner", text }]);
    const reply = askCourseAssistant(track.id, text, lesson);
    setMessages((current) => [
      ...current,
      {
        role: "tutor",
        text: reply.text,
        from: reply.fromCourse ? "course" : "unknown",
        lessonId: reply.lessonId,
        lessonTitle: reply.lessonTitle,
      },
    ]);
  };

  const runQuick = (action: AssistantAction) => {
    const reply = quickAction(track.id, action, lesson);
    const label = quickQuestions.find((item) => item.action === action)?.label ?? action;
    setMessages((current) => [
      ...current,
      { role: "learner", text: label },
      {
        role: "tutor",
        text: reply.text,
        from: reply.fromCourse ? "course" : "unknown",
        lessonId: reply.lessonId,
        lessonTitle: reply.lessonTitle,
      },
    ]);
  };

  return (
    <>
      <button
        type="button"
        className="tutor-launch"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        <Mascot size="xs" mood={open ? "curious" : "encouraging"} className={outfitClass} />
        <span className="tutor-launch__copy">
          <strong>Course assistant</strong>
          <em>Tied to “{lesson.title}” · course material only</em>
        </span>
        <Sparkles size={16} aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.aside
            className="tutor-panel"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            aria-label="Course assistant"
          >
            <header className="tutor-panel__head">
              <Mascot size="xs" mood="happy" className={outfitClass} />
              <span>
                <strong>Course assistant</strong>
                <em>
                  {track.name} · week {lesson.weekNumber}
                </em>
              </span>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close course assistant">
                <X size={17} />
              </button>
            </header>

            <div className="tutor-panel__tabs" role="tablist" aria-label="Assistant mode">
              <button
                type="button"
                role="tab"
                aria-selected={tab === "ask"}
                className={tab === "ask" ? "is-active" : ""}
                onClick={() => setTab("ask")}
              >
                Ask
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "revision"}
                className={tab === "revision" ? "is-active" : ""}
                onClick={() => setTab("revision")}
              >
                Revision
              </button>
            </div>

            <div className="tutor-panel__context">
              Source: {lesson.title}
              {moduleTitle ? ` · ${moduleTitle}` : ""}
            </div>

            {tab === "ask" ? (
              <>
                <div className="tutor-panel__log" ref={logRef}>
                  {messages.map((message, index) => (
                    <div
                      key={`${message.role}-${index}`}
                      className={message.role === "learner" ? "tutor-msg is-user" : "tutor-msg"}
                    >
                      <span className="tutor-msg__bubble">{message.text}</span>
                      {message.role === "tutor" && message.from && (
                        <span className={`tutor-msg__tag is-${message.from}`}>
                          {message.from === "course" ? "Course material" : "Not in the course"}
                        </span>
                      )}
                      {message.lessonId && (
                        <a className="tutor-msg__link" href={`/learn/lesson/${message.lessonId}`}>
                          Open {message.lessonTitle}
                        </a>
                      )}
                    </div>
                  ))}
                </div>

                <div className="tutor-panel__suggestions">
                  {quickQuestions.map((item) => (
                    <button key={item.action} type="button" onClick={() => runQuick(item.action)}>
                      {item.label}
                    </button>
                  ))}
                </div>

                <form
                  className="tutor-panel__form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    send(input);
                  }}
                >
                  <input
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder={`Ask about ${lesson.title.toLowerCase()}…`}
                    aria-label="Ask the course assistant"
                  />
                  <button type="submit" disabled={!input.trim()} aria-label="Send question">
                    <Send size={17} />
                  </button>
                </form>
              </>
            ) : (
              <RevisionPanel trackId={track.id} week={lesson.weekNumber} onToast={toast} />
            )}
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}

const numberFormat = new Intl.NumberFormat("en-GB");

function RevisionPanel({
  trackId,
  week,
  onToast,
}: {
  trackId: TrackMeta["id"];
  week: number;
  onToast: (message: string, tone?: "success" | "info") => void;
}) {
  const [weekFilter, setWeekFilter] = useState<number | "all">(week);
  const [onlyMissed, setOnlyMissed] = useState(false);
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [missed, setMissed] = useState<string[]>(() => missedIds(trackId));

  const questions = useMemo<RevisionQuestion[]>(
    () => revisionQuestions(trackId, weekFilter === "all" ? undefined : weekFilter),
    [trackId, weekFilter],
  );
  const visible = onlyMissed ? questions.filter((question) => missed.includes(question.id)) : questions;

  const answer = (question: RevisionQuestion, index: number) => {
    if (checked[question.id]) return;
    setSelected((current) => ({ ...current, [question.id]: index }));
    setChecked((current) => ({ ...current, [question.id]: true }));
    if (index !== question.answer) {
      recordMiss(trackId, question.id);
      setMissed(missedIds(trackId));
      onToast("Not quite — that one is saved for review", "info");
    } else {
      clearMiss(trackId, question.id);
      setMissed(missedIds(trackId));
      onToast("Correct — that mistake is cleared", "success");
    }
  };

  return (
    <div className="tutor-revision">
      <div className="tutor-revision__bar">
        <label>
          <span>Week</span>
          <select
            value={weekFilter === "all" ? "all" : String(weekFilter)}
            onChange={(event) =>
              setWeekFilter(event.target.value === "all" ? "all" : Number(event.target.value))
            }
          >
            <option value="all">All weeks</option>
            {Array.from({ length: 12 }, (_unused, index) => index + 1).map((value) => (
              <option key={value} value={value}>
                Week {value}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className={onlyMissed ? "is-active" : ""}
          onClick={() => setOnlyMissed((value) => !value)}
        >
          <RotateCcw size={12} /> Review mistakes ({numberFormat.format(missed.length)})
        </button>
      </div>

      {visible.length === 0 ? (
        <p className="tutor-revision__empty">
          {onlyMissed
            ? "No saved mistakes for this selection — every question you answered was correct."
            : "No revision questions are stored for this week yet."}
        </p>
      ) : (
        <ol className="tutor-revision__list">
          {visible.map((question) => {
            const isChecked = checked[question.id];
            const picked = selected[question.id];
            return (
              <li key={question.id}>
                <p className="tutor-revision__prompt">{question.prompt}</p>
                <div className="tutor-revision__options">
                  {question.options.map((option, index) => {
                    const state = !isChecked
                      ? ""
                      : index === question.answer
                        ? "is-correct"
                        : picked === index
                          ? "is-wrong"
                          : "";
                    return (
                      <button
                        key={option}
                        type="button"
                        className={state}
                        disabled={isChecked}
                        onClick={() => answer(question, index)}
                      >
                        <span>{String.fromCharCode(65 + index)}</span>
                        {option}
                      </button>
                    );
                  })}
                </div>
                {isChecked && (
                  <p className={picked === question.answer ? "is-correct" : "is-wrong"}>
                    {picked === question.answer ? <Check size={12} /> : null}
                    {question.explanation}
                  </p>
                )}
                <a className="tutor-revision__link" href={`/learn/lesson/${question.lessonId}`}>
                  <BookOpen size={11} /> {question.lessonTitle} · week {question.week}
                </a>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
