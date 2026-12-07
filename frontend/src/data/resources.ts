import type { TrackId } from "../types/landing";

/**
 * Contextual resources. These are the canonical documentation and practice
 * sites for each track — not generic link lists. Every URL below is a real,
 * publicly accessible page maintained by the project or organisation itself.
 */

export interface TrackResource {
  label: string;
  url: string;
  note: string;
}

export const trackResources: Record<TrackId, TrackResource[]> = {
  frontend: [
    {
      label: "MDN Web Docs — Learn web development",
      url: "https://developer.mozilla.org/en-US/docs/Learn",
      note: "The reference for HTML, CSS and JavaScript behaviour, maintained by Mozilla.",
    },
    {
      label: "React documentation",
      url: "https://react.dev/learn",
      note: "The official guide to components, state and hooks, with runnable examples.",
    },
    {
      label: "web.dev — Learn Performance",
      url: "https://web.dev/learn/performance",
      note: "Google's course on why pages feel slow and how to measure the fix.",
    },
    {
      label: "freeCodeCamp curriculum",
      url: "https://www.freecodecamp.org/learn",
      note: "Free, browser-based exercises for responsive design and JavaScript.",
    },
  ],
  backend: [
    {
      label: "Python documentation",
      url: "https://docs.python.org/3/",
      note: "The language reference and tutorial, including the standard library.",
    },
    {
      label: "FastAPI documentation",
      url: "https://fastapi.tiangolo.com/tutorial/",
      note: "Official tutorial covering path operations, validation and dependencies.",
    },
    {
      label: "PostgreSQL documentation",
      url: "https://www.postgresql.org/docs/current/",
      note: "SQL syntax, data types, indexes and transactions for the database you use.",
    },
    {
      label: "SQLBolt",
      url: "https://sqlbolt.com/",
      note: "Short interactive SQL lessons you can finish in an afternoon.",
    },
  ],
  data: [
    {
      label: "pandas documentation",
      url: "https://pandas.pydata.org/docs/user_guide/index.html",
      note: "The user guide for loading, cleaning, grouping and merging data.",
    },
    {
      label: "Kaggle datasets",
      url: "https://www.kaggle.com/datasets",
      note: "Real datasets to practise on, with licences and descriptions.",
    },
    {
      label: "SQLBolt",
      url: "https://sqlbolt.com/",
      note: "Interactive SELECT, JOIN and aggregation practice in the browser.",
    },
    {
      label: "NumPy documentation",
      url: "https://numpy.org/doc/stable/user/",
      note: "Arrays, vectorised operations and the statistics you will reuse.",
    },
  ],
  product: [
    {
      label: "Figma — Learn design",
      url: "https://www.figma.com/resource-library/",
      note: "Figma's own guides on frames, components, prototyping and handoff.",
    },
    {
      label: "Nielsen Norman Group articles",
      url: "https://www.nngroup.com/articles/",
      note: "Evidence-based usability research and interface guidance.",
    },
    {
      label: "Material Design 3",
      url: "https://m3.material.io/",
      note: "A complete, documented design system to study and borrow patterns from.",
    },
    {
      label: "Web Content Accessibility Guidelines",
      url: "https://www.w3.org/WAI/standards-guidelines/wcag/",
      note: "The standard your colour, type and interaction decisions are checked against.",
    },
  ],
  cyber: [
    {
      label: "OWASP Top 10",
      url: "https://owasp.org/www-project-top-ten/",
      note: "The most critical web application security risks and their mitigations.",
    },
    {
      label: "OWASP Web Security Testing Guide",
      url: "https://owasp.org/www-project-web-security-testing-guide/",
      note: "A structured, authorised methodology for testing a system you own.",
    },
    {
      label: "TryHackMe",
      url: "https://tryhackme.com/",
      note: "Guided, legal lab environments for defensive and offensive practice.",
    },
    {
      label: "CIS Benchmarks",
      url: "https://www.cisecurity.org/cis-benchmarks",
      note: "Configuration baselines used to harden operating systems and services.",
    },
  ],
};
