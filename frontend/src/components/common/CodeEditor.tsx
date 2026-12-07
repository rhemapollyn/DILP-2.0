import { useEffect, useMemo, useRef } from "react";
import type { KeyboardEvent } from "react";

/**
 * A small code editor: line numbers, syntax highlighting, automatic indent and
 * a Tab key that inserts spaces instead of leaving the field.
 *
 * The highlighting is an overlay underneath a transparent textarea, so the
 * caret, selection, undo history and IME input all stay native. Both layers use
 * the same font metrics, so the text lines up exactly.
 */

export type EditorLanguage = "html" | "css" | "js" | "python" | "sql" | "text";

const KEYWORDS: Record<string, string[]> = {
  js: ["const", "let", "var", "function", "return", "if", "else", "for", "while", "class", "new", "await", "async", "import", "from", "export", "try", "catch", "throw", "typeof", "of", "in"],
  python: ["def", "return", "class", "if", "elif", "else", "for", "while", "in", "import", "from", "try", "except", "raise", "with", "as", "pass", "None", "True", "False", "assert", "lambda", "self"],
  sql: ["select", "from", "where", "group", "by", "order", "having", "join", "left", "right", "inner", "on", "as", "and", "or", "not", "limit", "count", "sum", "avg", "round", "case", "when", "then", "else", "end", "distinct"],
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

interface TokenRule {
  pattern: RegExp;
  className: string;
}

const RULES: Record<string, TokenRule[]> = {
  html: [
    { pattern: /<!--[\s\S]*?-->/y, className: "tok-comment" },
    { pattern: /<\/?[a-zA-Z][\w-]*/y, className: "tok-tag" },
    { pattern: /[a-zA-Z-]+(?==)/y, className: "tok-attr" },
    { pattern: /"[^"]*"|'[^']*'/y, className: "tok-string" },
  ],
  css: [
    { pattern: /\/\*[\s\S]*?\*\//y, className: "tok-comment" },
    { pattern: /@[\w-]+/y, className: "tok-tag" },
    { pattern: /"[^"]*"|'[^']*'/y, className: "tok-string" },
    { pattern: /[a-zA-Z-]+(?=\s*:)/y, className: "tok-attr" },
    { pattern: /#[0-9a-fA-F]{3,8}\b/y, className: "tok-number" },
    { pattern: /\b\d+(\.\d+)?(px|rem|em|%|s|ms|vh|vw|fr)?\b/y, className: "tok-number" },
  ],
  js: [
    { pattern: /\/\/[^\n]*/y, className: "tok-comment" },
    { pattern: /\/\*[\s\S]*?\*\//y, className: "tok-comment" },
    { pattern: /`(?:\\.|[^`\\])*`/y, className: "tok-string" },
    { pattern: /"[^"\n]*"|'[^'\n]*'/y, className: "tok-string" },
    { pattern: /\b\d+(\.\d+)?\b/y, className: "tok-number" },
    { pattern: new RegExp(`\\b(${KEYWORDS.js.join("|")})\\b`, "y"), className: "tok-keyword" },
  ],
  python: [
    { pattern: /#[^\n]*/y, className: "tok-comment" },
    { pattern: /"""[\s\S]*?"""|'''[\s\S]*?'''/y, className: "tok-string" },
    { pattern: /"[^"\n]*"|'[^'\n]*'/y, className: "tok-string" },
    { pattern: /\b\d+(\.\d+)?\b/y, className: "tok-number" },
    { pattern: new RegExp(`\\b(${KEYWORDS.python.join("|")})\\b`, "y"), className: "tok-keyword" },
  ],
  sql: [
    { pattern: /--[^\n]*/y, className: "tok-comment" },
    { pattern: /'[^'\n]*'/y, className: "tok-string" },
    { pattern: /\b\d+(\.\d+)?\b/y, className: "tok-number" },
    { pattern: new RegExp(`\\b(${KEYWORDS.sql.join("|")})\\b`, "iy"), className: "tok-keyword" },
  ],
};

function highlight(code: string, language: EditorLanguage): string {
  const rules = RULES[language];
  if (!rules?.length) return escapeHtml(code);
  let out = "";
  let index = 0;
  while (index < code.length) {
    let matched = false;
    for (const rule of rules) {
      rule.pattern.lastIndex = index;
      const match = rule.pattern.exec(code);
      if (match && match.index === index && match[0].length > 0) {
        out += `<span class="${rule.className}">${escapeHtml(match[0])}</span>`;
        index += match[0].length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      out += escapeHtml(code[index]);
      index += 1;
    }
  }
  return out;
}

export interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: EditorLanguage;
  label: string;
  rows?: number;
  minHeight?: number;
}

export function CodeEditor({ value, onChange, language, label, rows = 12, minHeight }: CodeEditorProps) {
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  // Drafts written by older builds can be missing a file, so never trust the
  // incoming value to be a string: an undefined here used to crash the lesson.
  const safeValue = typeof value === "string" ? value : "";

  const lines = useMemo(() => safeValue.split("\n").length, [safeValue]);
  const markup = useMemo(() => `${highlight(safeValue, language)}\n`, [safeValue, language]);

  useEffect(() => {
    const area = areaRef.current;
    if (!area || !preRef.current || !gutterRef.current) return;
    preRef.current.scrollTop = area.scrollTop;
    preRef.current.scrollLeft = area.scrollLeft;
    gutterRef.current.scrollTop = area.scrollTop;
  }, [value]);

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Tab") return;
    event.preventDefault();
    const area = event.currentTarget;
    const { selectionStart, selectionEnd } = area;
    const next = `${safeValue.slice(0, selectionStart)}  ${safeValue.slice(selectionEnd)}`;
    onChange(next);
    window.requestAnimationFrame(() => {
      area.selectionStart = selectionStart + 2;
      area.selectionEnd = selectionStart + 2;
    });
  };

  return (
    <div className="code-editor">
      <div className="code-editor__bar">
        <span className="code-editor__dot" aria-hidden="true" />
        <span>{label}</span>
        <em>{language}</em>
      </div>
      <div className="code-editor__body">
        <div className="code-editor__gutter" ref={gutterRef} aria-hidden="true">
          {Array.from({ length: lines }, (_, index) => (
            <span key={index}>{index + 1}</span>
          ))}
        </div>
        <div className="code-editor__code">
          <pre className="code-editor__highlight" ref={preRef} aria-hidden="true">
            <code dangerouslySetInnerHTML={{ __html: markup }} />
          </pre>
          <textarea
            ref={areaRef}
            className="code-editor__input"
            value={safeValue}
            rows={rows}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            aria-label={label}
            style={minHeight ? { minHeight } : undefined}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={onKeyDown}
            onScroll={(event) => {
              const area = event.currentTarget;
              if (preRef.current) {
                preRef.current.scrollTop = area.scrollTop;
                preRef.current.scrollLeft = area.scrollLeft;
              }
              if (gutterRef.current) gutterRef.current.scrollTop = area.scrollTop;
            }}
          />
        </div>
      </div>
    </div>
  );
}
