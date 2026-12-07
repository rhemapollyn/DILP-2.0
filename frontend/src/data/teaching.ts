import type { Lesson } from "../types/learner";
import type { TrackId } from "../types/landing";
import { decap } from "./curriculum";

/**
 * Teaching layer.
 *
 * Every lesson is taught before it is tested: an introduction, the concept,
 * the vocabulary, a worked demonstration, guided practice, then independent
 * practice with success criteria. The copy is generated from the real lesson
 * (its module, kind and objective) and from per-track terminology, so a lesson
 * never asks for a technique it has not explained first.
 */

export interface TeachTerm {
  term: string;
  meaning: string;
}

export interface TeachGuide {
  introduction: string;
  concept: { heading: string; paragraphs: string[] };
  terms: TeachTerm[];
  demonstration: {
    heading: string;
    paragraphs: string[];
    steps: string[];
    codeHeading?: string;
    code?: string;
    codeLines?: { line: string; meaning: string }[];
  };
  guided: { heading: string; steps: string[] };
  independent: { heading: string; steps: string[]; success: string[] };
  mistakes: string[];
}

interface TermBankEntry {
  match: RegExp;
  terms: TeachTerm[];
}

const TRACK_TERMS: Record<TrackId, TermBankEntry[]> = {
  frontend: [
    {
      match: /html/i,
      terms: [
        { term: "HTML", meaning: "HyperText Markup Language — the language that describes the structure and meaning of a web page." },
        { term: "Element", meaning: "A complete piece of markup: an opening tag, its content and a closing tag, such as <p>Hello</p>." },
        { term: "Tag", meaning: "The angle-bracket label that names an element, such as <div> or <h1>." },
        { term: "Attribute", meaning: "Extra information inside an opening tag, written as name=\"value\" — for example style=\"text-align: center;\"." },
        { term: "<div>", meaning: "A generic block container. It groups content so that a style or layout can be applied to the group." },
        { term: "CSS", meaning: "Cascading Style Sheets — the language that controls how HTML looks: colour, spacing, alignment and layout." },
        { term: "text-align", meaning: "A CSS property that aligns text inside its box: left, right, center or justify." },
        { term: "Inline style", meaning: "CSS written directly in a style attribute on one element. It works, but it is hard to reuse; a stylesheet is better." },
      ],
    },
    {
      match: /css|styling/i,
      terms: [
        { term: "Selector", meaning: "The part of a CSS rule that chooses which elements it styles, such as .card or h1." },
        { term: "Declaration", meaning: "One property and value pair inside a rule, such as padding: 16px;." },
        { term: "Box model", meaning: "Every element is a box made of content, padding, border and margin." },
        { term: "Specificity", meaning: "The rule that decides which style wins when two rules target the same element." },
      ],
    },
    {
      match: /flex|grid|responsive|layout/i,
      terms: [
        { term: "Flexbox", meaning: "A one-dimensional layout system for arranging items in a row or a column." },
        { term: "Grid", meaning: "A two-dimensional layout system with explicit rows and columns." },
        { term: "Breakpoint", meaning: "The screen width at which a media query changes the layout." },
        { term: "Media query", meaning: "A CSS block that applies only when a condition, such as a narrow screen, is true." },
      ],
    },
    {
      match: /javascript|dom|interactive/i,
      terms: [
        { term: "Variable", meaning: "A named storage slot, created with const (cannot be reassigned) or let (can be)." },
        { term: "Function", meaning: "A reusable block of instructions that runs when you call it." },
        { term: "DOM", meaning: "The browser's live tree of the page, which JavaScript can read and change." },
        { term: "Event listener", meaning: "Code that waits for something to happen, such as a click, then runs a function." },
      ],
    },
    {
      match: /react|component|state/i,
      terms: [
        { term: "Component", meaning: "A reusable function that returns part of the interface." },
        { term: "Props", meaning: "Values a parent passes into a component; they are read-only." },
        { term: "State", meaning: "Data a component owns and can change; changing it re-renders the UI." },
        { term: "Hook", meaning: "A function such as useState that gives a component access to React features." },
      ],
    },
    {
      match: /api|fetch|data/i,
      terms: [
        { term: "API", meaning: "A defined way for one program to ask another for data or an action." },
        { term: "Endpoint", meaning: "A specific URL an API accepts requests on." },
        { term: "Status code", meaning: "A number saying how a request went, such as 200 OK or 404 Not Found." },
        { term: "Loading state", meaning: "The interface shown while a request is still in flight." },
      ],
    },
  ],
  backend: [
    {
      match: /http|request|server/i,
      terms: [
        { term: "Request", meaning: "A message from a client asking a server to do something, with a method, path, headers and sometimes a body." },
        { term: "Response", meaning: "The server's reply: a status code, headers and usually a body." },
        { term: "Method", meaning: "The verb of a request: GET reads, POST creates, PUT replaces, DELETE removes." },
        { term: "Status code", meaning: "A three-digit result: 2xx success, 4xx client mistake, 5xx server fault." },
      ],
    },
    {
      match: /python|function|data structure/i,
      terms: [
        { term: "Function", meaning: "A named block of code that takes inputs, does work and returns a result." },
        { term: "Parameter", meaning: "A named input in a function definition; an argument is the value passed in." },
        { term: "Return", meaning: "The value a function hands back to its caller." },
        { term: "List", meaning: "An ordered, changeable collection written with square brackets." },
      ],
    },
    {
      match: /class|object|model/i,
      terms: [
        { term: "Class", meaning: "A blueprint that bundles data and the methods that operate on it." },
        { term: "Instance", meaning: "One object created from a class." },
        { term: "__init__", meaning: "The constructor method that runs when an instance is created." },
        { term: "self", meaning: "The instance a method was called on." },
      ],
    },
    {
      match: /sql|database|relational/i,
      terms: [
        { term: "Table", meaning: "A named set of rows, each with the same columns." },
        { term: "Primary key", meaning: "The column that uniquely identifies each row." },
        { term: "Foreign key", meaning: "A column that points at a row in another table." },
        { term: "SELECT", meaning: "The statement that reads columns from one or more tables." },
      ],
    },
  ],
  data: [
    {
      match: /sql|select|join|aggregat|window|subquer/i,
      terms: [
        { term: "SELECT", meaning: "Chooses the columns a query returns." },
        { term: "WHERE", meaning: "Filters rows before grouping." },
        { term: "GROUP BY", meaning: "Collapses rows that share a value so aggregates can be calculated per group." },
        { term: "JOIN", meaning: "Combines rows from two tables using a related key." },
      ],
    },
    {
      match: /statistic|chart|visual/i,
      terms: [
        { term: "Mean", meaning: "The total divided by the count — sensitive to extreme values." },
        { term: "Median", meaning: "The middle value when the data is ordered — resistant to outliers." },
        { term: "Distribution", meaning: "The shape of how values are spread across their range." },
        { term: "Axis", meaning: "The reference line a chart measures values against; a truncated axis can mislead." },
      ],
    },
    {
      match: /sheet|spreadsheet|clean/i,
      terms: [
        { term: "Cell reference", meaning: "A cell's address, such as B2 — column B, row 2." },
        { term: "Formula", meaning: "A calculation that starts with = and recalculates when its inputs change." },
        { term: "Data type", meaning: "Whether a value is text, a number, a date or a boolean." },
        { term: "Duplicate", meaning: "Two rows describing the same real thing." },
      ],
    },
    {
      match: /pandas|python|notebook/i,
      terms: [
        { term: "DataFrame", meaning: "A pandas table with labelled rows and columns." },
        { term: "Series", meaning: "One labelled column of a DataFrame." },
        { term: "NaN", meaning: "A missing numeric value; it must be handled deliberately." },
        { term: "Method chaining", meaning: "Calling several pandas operations in one readable pipeline." },
      ],
    },
  ],
  product: [
    {
      match: /research|interview|persona|journey/i,
      terms: [
        { term: "User research", meaning: "Evidence about what people actually need, gathered before deciding what to build." },
        { term: "Open question", meaning: "A question that invites a story rather than a yes or no." },
        { term: "Insight", meaning: "A pattern in the evidence that changes a design decision." },
        { term: "Persona", meaning: "A research-grounded description of a user group, not a fictional character." },
      ],
    },
    {
      match: /wireframe|layout|visual|type|colour/i,
      terms: [
        { term: "Hierarchy", meaning: "The order in which the eye is guided: size, weight, colour and space." },
        { term: "Contrast", meaning: "The difference between foreground and background; it must be strong enough to read." },
        { term: "Spacing scale", meaning: "A small set of repeated gaps that keeps a layout consistent." },
        { term: "Wireframe", meaning: "A low-detail layout that fixes structure before visual polish." },
      ],
    },
    {
      match: /prototype|component|figma/i,
      terms: [
        { term: "Component", meaning: "A reusable interface part with defined variants." },
        { term: "Variant", meaning: "A named state of a component, such as primary or disabled." },
        { term: "Prototype", meaning: "A clickable model used to test a flow before it is built." },
        { term: "Auto layout", meaning: "A container that sizes and spaces its children automatically." },
      ],
    },
    {
      match: /test|usability/i,
      terms: [
        { term: "Task", meaning: "A realistic goal given to a participant during a usability test." },
        { term: "Think-aloud", meaning: "Asking a participant to narrate what they expect while they try a task." },
        { term: "Severity", meaning: "How much a finding blocks or slows real users." },
        { term: "Finding", meaning: "An observed problem supported by evidence, not an opinion." },
      ],
    },
  ],
  cyber: [
    {
      match: /network|packet|dns|protocol/i,
      terms: [
        { term: "Packet", meaning: "A small unit of data travelling across a network." },
        { term: "Port", meaning: "A numbered channel that identifies a service on a host." },
        { term: "DNS", meaning: "The system that turns a name such as example.com into an IP address." },
        { term: "TLS", meaning: "The protocol that encrypts traffic between a client and a server." },
      ],
    },
    {
      match: /attack|threat|vulnerab|exploit/i,
      terms: [
        { term: "Vulnerability", meaning: "A weakness that could be exploited." },
        { term: "Exploit", meaning: "A technique that takes advantage of a vulnerability." },
        { term: "Attack surface", meaning: "Everything an attacker can reach and try." },
        { term: "Least privilege", meaning: "Giving each account only the access it needs." },
      ],
    },
    {
      match: /incident|response|log|report/i,
      terms: [
        { term: "Indicator of compromise", meaning: "Evidence such as repeated failed logins that suggests an attack." },
        { term: "Containment", meaning: "Stopping the spread before cleaning up." },
        { term: "Chain of custody", meaning: "A recorded, unbroken history of evidence." },
        { term: "Post-incident review", meaning: "A blameless review that turns an incident into prevention." },
      ],
    },
    {
      match: /cia|risk|identity|auth/i,
      terms: [
        { term: "Confidentiality", meaning: "Only authorised people can read the data." },
        { term: "Integrity", meaning: "Data is accurate and has not been changed improperly." },
        { term: "Availability", meaning: "The service works when authorised people need it." },
        { term: "Risk", meaning: "Likelihood multiplied by impact." },
      ],
    },
  ],
};

const FALLBACK_TERMS: Record<TrackId, TeachTerm[]> = {
  frontend: [
    { term: "Markup", meaning: "The structure of a page, written in HTML." },
    { term: "Style", meaning: "The presentation of that structure, written in CSS." },
    { term: "Behaviour", meaning: "What the page does in response to the user, written in JavaScript." },
  ],
  backend: [
    { term: "Server", meaning: "The program that receives requests and returns responses." },
    { term: "Database", meaning: "Persistent storage organised so it can be queried." },
    { term: "Validation", meaning: "Checking input before trusting it." },
  ],
  data: [
    { term: "Dataset", meaning: "A structured collection of rows and columns." },
    { term: "Metric", meaning: "A number defined precisely enough to compare over time." },
    { term: "Query", meaning: "A precise request for data." },
  ],
  product: [
    { term: "Problem statement", meaning: "A short, evidence-based description of who is stuck and why." },
    { term: "Prototype", meaning: "A cheap model used to learn before building." },
    { term: "Usability", meaning: "How easily real people can complete real tasks." },
  ],
  cyber: [
    { term: "Asset", meaning: "Something worth protecting: data, a service or a device." },
    { term: "Threat", meaning: "Someone or something that could cause harm." },
    { term: "Control", meaning: "A measure that reduces risk." },
  ],
};

const TRACK_NOUN: Record<TrackId, string> = {
  frontend: "a real interface",
  backend: "a real service",
  data: "a real analysis",
  product: "a real design decision",
  cyber: "a real security decision",
};

const HTML_DEMO = `<!DOCTYPE html>
<html>
<head>
    <title>HTML Centered</title>
</head>
<body>
    <div style="text-align: center;">
        <h1>I am a centered heading.</h1>
        <p>I am a centered paragraph.</p>
    </div>
</body>
</html>`;

function termsFor(trackId: TrackId, moduleTitle: string): TeachTerm[] {
  const matched = TRACK_TERMS[trackId].find((entry) => entry.match.test(moduleTitle));
  return matched ? matched.terms : FALLBACK_TERMS[trackId];
}

export function getTeachGuide(trackId: TrackId, lesson: Lesson, moduleTitle: string): TeachGuide {
  const topic = decap(moduleTitle);
  const noun = TRACK_NOUN[trackId];
  const terms = termsFor(trackId, moduleTitle);

  if (trackId === "frontend" && /html/i.test(moduleTitle)) {
    return {
      introduction: `This lesson is about ${topic}. Before you write a single line, you will see what HTML is for, what an element is, and how CSS changes the alignment of text on a page. Only after that will you edit anything.`,
      concept: {
        heading: `What ${moduleTitle} actually means`,
        paragraphs: [
          "HTML is the structure of a web page. It marks up content so the browser knows what each piece is: a heading, a paragraph, a list, a container.",
          "A <div> is a generic block container. On its own it looks like nothing — it is useful because it groups content so a style can be applied to the whole group at once.",
          "CSS is the language that controls presentation. A rule such as text-align: center; tells the browser to centre the text inside that element's box. Change the value to left and the same content moves to the left edge.",
          "There are two ways to write that rule. An inline style puts it directly on the element; a stylesheet puts it in a CSS rule that can be reused. Both are valid, but a stylesheet scales better.",
        ],
      },
      terms,
      demonstration: {
        heading: "A worked example, explained line by line",
        paragraphs: [
          "Read the example below before running it. Every part has one job: <!DOCTYPE html> tells the browser this is modern HTML, <html> wraps the whole document, <head> holds information about the page, and <body> holds what the visitor sees.",
        ],
        steps: [
          "The <div> groups the heading and the paragraph so they can be aligned together.",
          "style=\"text-align: center;\" is CSS written inline on that div.",
          "Both children inherit the alignment, so both the heading and the paragraph are centred.",
          "Change center to left and run it again: the same two elements move to the left.",
        ],
        codeHeading: "index.html",
        code: HTML_DEMO,
        codeLines: [
          { line: "<!DOCTYPE html>", meaning: "Declares the document type, so the browser uses standards mode." },
          { line: "<html> ... </html>", meaning: "The root element that contains the entire page." },
          { line: "<head> ... </head>", meaning: "Metadata: the title shown on the browser tab lives here." },
          { line: "<body> ... </body>", meaning: "Everything the visitor can see goes inside the body." },
          { line: "<div style=\"text-align: center;\">", meaning: "A block container whose text alignment is set to centre by an inline CSS declaration." },
          { line: "<h1>I am a centered heading.</h1>", meaning: "A top-level heading. It inherits centre alignment from the div." },
          { line: "<p>I am a centered paragraph.</p>", meaning: "A paragraph. It inherits the same alignment." },
        ],
      },
      guided: {
        heading: "Guided practice — do this with the example in front of you",
        steps: [
          "Run the example unchanged and confirm both lines are centred.",
          "Change center to left in the inline style. Run again and watch both lines move.",
          "Change left to right, then back to center. Notice that one declaration controls both elements.",
          "Now replace the inline style with a class: add class=\"centered\" to the div and remove the style attribute.",
          "In the stylesheet add .centered { text-align: center; } and run again. The page should look identical — the same idea, written where it can be reused.",
        ],
      },
      independent: {
        heading: "Independent practice — build it yourself",
        steps: [
          "Use the workspace below to create a centred block that contains an <h1> and a <p>.",
          "Move the alignment out of the HTML and into the stylesheet using a class.",
          "Run the page and confirm the rendered output is actually centred.",
        ],
        success: [
          "The wrapper uses a class, not an inline style.",
          "The stylesheet contains a text-align rule for that class.",
          "The heading and paragraph are both visible and centred in the preview.",
        ],
      },
      mistakes: [
        "Forgetting the closing </div>, which leaves the rest of the page inside the container.",
        "Writing text-align in HTML as an attribute (align=\"center\") instead of in CSS.",
        "Expecting the CSS to work before the stylesheet is connected to the page.",
      ],
    };
  }

  const isCheck = lesson.kind === "check";
  const isDemo = lesson.kind === "demo";

  return {
    introduction: `This lesson teaches ${topic} before it asks you to use it. You will first see what the idea is for, then the words that describe it, then a worked demonstration, and only then a task of your own.`,
    concept: {
      heading: `The idea behind ${moduleTitle}`,
      paragraphs: [
        `${moduleTitle} is not a list of facts to memorise — it is a decision you keep making while you build ${noun}. ${lesson.objective}`,
        `Start by asking what the outcome is and what would have to be true for it to hold. Then look at how the idea behaves when it goes wrong; that is where most of the real understanding lives.`,
        isCheck
          ? "This is the final lesson of the module, so the explanation below pulls the earlier lessons together. The practice then checks that you can use the idea without notes."
          : "You will see a demonstration below. Read the code or procedure first and predict what it does before you run it.",
      ],
    },
    terms,
    demonstration: {
      heading: "How it works — read this before you touch the editor",
      paragraphs: [
        isDemo
          ? "The worked example for this module is shown further down the page. Read it in this order: what goes in, what each step does, what comes out."
          : "The demonstration below is the same idea in a smaller form. It is deliberately short so you can trace every step.",
        "A demonstration is not something to copy blindly. After reading it, close it and try to describe the steps in your own words — that gap is exactly what the practice closes.",
      ],
      steps: [
        "Identify the input: what does the example start with?",
        "Name each step and say in one sentence what it changes.",
        "Identify the output: what should a correct result look like?",
        "Predict one thing that would break if a step were removed or reordered.",
      ],
    },
    guided: {
      heading: isCheck ? "Guided recall" : "Guided practice — follow along",
      steps: isCheck
        ? [
            "Skim the key terms above and say each definition out loud without looking.",
            "Find one worked example in this module and explain its output before checking it.",
            "Write down the step you are least confident about, then reread that part.",
          ]
        : [
            "Open the practical workspace below and run the starter exactly as it is. Confirm you understand what it currently does.",
            "Change one value at a time — not several — and rerun after each change.",
            "Explain the change in one sentence, then change it back and confirm the original behaviour returns.",
            "Use Reset whenever you lose track; the starter is always recoverable.",
          ],
    },
    independent: {
      heading: "Independent practice",
      steps: [
        `Complete the practical task in the workspace: ${lesson.objective}`,
        "Work without copying the demonstration. If you get stuck, reread the key term that matches the error.",
        "Run the checks, fix what is missing, and only then mark the lesson complete.",
      ],
      success: [
        "The task runs without an error.",
        "Every check in the workspace passes.",
        "You can explain in one sentence why your solution works.",
      ],
    },
    mistakes: [
      "Copying the example without changing it, so nothing is actually practised.",
      "Changing several things at once and losing track of which one broke the result.",
      "Ignoring the error message instead of reading the first line that names the problem.",
    ],
  };
}
