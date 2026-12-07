import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Copy,
  Download,
  Info,
  Lightbulb,
  Play,
} from "lucide-react";

import { TrackArtwork } from "../tracks/TrackArtwork";
import { Mascot, mascotLines } from "../mascot/Mascot";
import { useLearner } from "../../state/LearnerProvider";
import type { Lesson, LessonBlock } from "../../types/learner";

function TextBlock({ block }: { block: Extract<LessonBlock, { type: "text" }> }) {
  return (
    <section className="lesson-text">
      {block.heading && <h2>{block.heading}</h2>}
      {block.body.split("\n\n").map((paragraph) => (
        <p key={paragraph.slice(0, 24)}>{paragraph}</p>
      ))}
    </section>
  );
}

function CalloutBlock({ block }: { block: Extract<LessonBlock, { type: "callout" }> }) {
  const Icon = block.tone === "success" ? CheckCircle2 : block.tone === "warning" ? AlertTriangle : Info;
  return (
    <aside className={`lesson-callout lesson-callout--${block.tone}`}>
      <Icon size={19} aria-hidden="true" />
      <div>
        <strong>{block.title}</strong>
        <p>{block.body}</p>
      </div>
    </aside>
  );
}

function CodeBlock({ block }: { block: Extract<LessonBlock, { type: "code" }> }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(block.code);
      setCopied(true);
      timer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <figure className="lesson-code">
      <figcaption>
        <span>{block.filename}</span>
        <button type="button" onClick={copy} className="lesson-code__copy">
          {copied ? <CheckCircle2 size={14} /> : <Copy size={14} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </figcaption>
      <pre>
        <code>{block.code}</code>
      </pre>
      {block.caption && <p className="lesson-code__caption">{block.caption}</p>}
    </figure>
  );
}

function VideoBlock({ block }: { block: Extract<LessonBlock, { type: "video" }> }) {
  const [playing, setPlaying] = useState(false);
  const thumbnail = `https://i.ytimg.com/vi/${block.youtubeId}/hqdefault.jpg`;
  const watchUrl = `https://www.youtube.com/watch?v=${block.youtubeId}`;

  return (
    <figure className="lesson-video">
      <div className="lesson-video__frame">
        {playing ? (
          <iframe
            className="lesson-video__iframe"
            src={`https://www.youtube-nocookie.com/embed/${block.youtubeId}?autoplay=1&rel=0`}
            title={block.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button
            type="button"
            className="lesson-video__thumb"
            onClick={() => setPlaying(true)}
            aria-label={`Play video: ${block.title}`}
          >
            <img src={thumbnail} alt="" loading="lazy" width={480} height={360} />
            <span className="lesson-video__scrim" aria-hidden="true" />
            <span className="lesson-video__play" aria-hidden="true">
              <Play size={22} fill="currentColor" />
            </span>
            <span className="lesson-video__badge">{block.duration}</span>
          </button>
        )}
      </div>
      <figcaption>
        <strong>{block.title}</strong>
        <span>{block.channel}</span>
        {block.description && <p>{block.description}</p>}
        <p>{block.note}</p>
        <a className="lesson-video__reset" href={watchUrl} target="_blank" rel="noreferrer">
          Open on YouTube
        </a>
      </figcaption>
    </figure>
  );
}

function DiagramBlock({ block }: { block: Extract<LessonBlock, { type: "diagram" }> }) {
  return (
    <figure className="lesson-figure">
      <div className="lesson-figure__art">
        <TrackArtwork id={block.trackId} />
      </div>
      <figcaption>
        <strong>{block.title}</strong>
        <span>{block.caption}</span>
      </figcaption>
    </figure>
  );
}

function DownloadBlock({ block, lesson }: { block: Extract<LessonBlock, { type: "download" }>; lesson: Lesson }) {
  const [downloaded, setDownloaded] = useState(false);

  const download = () => {
    const body = [
      `# ${lesson.title}`,
      "",
      `Objective: ${lesson.objective}`,
      "",
      "## Summary",
      ...lesson.blocks
        .filter((item): item is Extract<LessonBlock, { type: "text" }> => item.type === "text")
        .map((item) => `${item.heading ? `### ${item.heading}\n` : ""}${item.body}`),
      "",
      "## Review",
      "Rebuild the example from memory, then compare. Write down one thing you would change.",
    ].join("\n");
    const blob = new Blob([body], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = block.name;
    anchor.click();
    URL.revokeObjectURL(url);
    setDownloaded(true);
  };

  return (
    <div className="lesson-download">
      <span className="lesson-download__ic">
        <Download size={19} />
      </span>
      <div>
        <strong>{block.name}</strong>
        <em>{block.meta}</em>
        <p>{block.note}</p>
      </div>
      <button type="button" className="btn btn--soft btn--sm" onClick={download}>
        {downloaded ? "Downloaded" : "Download"}
      </button>
    </div>
  );
}

function ReflectBlock({ block, lesson }: { block: Extract<LessonBlock, { type: "reflect" }>; lesson: Lesson }) {
  const { reflectionFor, saveReflection } = useLearner();
  const value = reflectionFor(lesson.id);
  const [showModel, setShowModel] = useState(false);
  const enough = value.trim().length >= block.minChars;

  return (
    <section className="lesson-reflect">
      <h2>
        <Lightbulb size={17} aria-hidden="true" /> Apply it
      </h2>
      <p>{block.prompt}</p>
      <textarea
        value={value}
        onChange={(event) => saveReflection(lesson.id, event.target.value)}
        placeholder="Write your answer here — it saves as you type."
        rows={5}
      />
      <div className="lesson-reflect__foot">
        <span className={enough ? "is-enough" : ""}>
          {value.trim().length}/{block.minChars} characters
        </span>
        <button type="button" className="text-link" onClick={() => setShowModel((current) => !current)}>
          {showModel ? "Hide model answer" : "Show model answer"}
        </button>
      </div>
      {showModel && <div className="lesson-reflect__model">{block.model}</div>}
    </section>
  );
}

function QuizBlock({ block }: { block: Extract<LessonBlock, { type: "quiz" }> }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const correct = selected === block.question.answer;

  return (
    <section className="lesson-quiz">
      <p className="lesson-quiz__eyebrow">Knowledge check</p>
      <h2>{block.question.prompt}</h2>
      <div className="lesson-quiz__options" role="radiogroup" aria-label="Answer options">
        {block.question.options.map((option, index) => {
          const state = !checked
            ? selected === index
              ? "is-selected"
              : ""
            : index === block.question.answer
              ? "is-correct"
              : selected === index
                ? "is-wrong"
                : "";
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={selected === index}
              className={`lesson-quiz__option ${state}`}
              onClick={() => {
                setSelected(index);
                setChecked(false);
              }}
            >
              <span className="lesson-quiz__letter">{String.fromCharCode(65 + index)}</span>
              {option}
            </button>
          );
        })}
      </div>
      <div className="lesson-quiz__foot">
        <button
          type="button"
          className="btn btn--sm"
          disabled={selected === null}
          onClick={() => setChecked(true)}
        >
          Check answer
        </button>
        {checked && (
          <p className={correct ? "lesson-quiz__result is-correct" : "lesson-quiz__result"}>
            {correct ? "Correct. " : "Not quite. "}
            {block.question.explanation}
          </p>
        )}
      </div>
      {checked && (
        <div className="lesson-quiz__coach">
          <Mascot size="xs" mood={correct ? "excited" : "thinking"} />
          <span>{correct ? mascotLines.correct[0] : mascotLines.incorrect[0]}</span>
        </div>
      )}
    </section>
  );
}

export function LessonBlocks({ lesson }: { lesson: Lesson }) {
  return (
    <div className="lesson-blocks">
      {lesson.blocks.map((block, index) => {
        const key = `${lesson.id}-block-${index}`;
        if (block.type === "text") return <TextBlock key={key} block={block} />;
        if (block.type === "callout") return <CalloutBlock key={key} block={block} />;
        if (block.type === "code") return <CodeBlock key={key} block={block} />;
        if (block.type === "video") return <VideoBlock key={key} block={block} />;
        if (block.type === "diagram") return <DiagramBlock key={key} block={block} />;
        if (block.type === "download") return <DownloadBlock key={key} block={block} lesson={lesson} />;
        if (block.type === "reflect") return <ReflectBlock key={key} block={block} lesson={lesson} />;
        return <QuizBlock key={key} block={block} />;
      })}
      <p className="lesson-blocks__end">
        That is the end of this lesson. <ArrowRight size={14} aria-hidden="true" /> Mark it complete
        to bank your XP.
      </p>
    </div>
  );
}
