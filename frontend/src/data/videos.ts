import type { TrackId } from "../types/landing";

/**
 * Curated video library.
 *
 * Every entry below is a real YouTube video from an official or well-known
 * educational channel. The embed uses the official player, and the thumbnail
 * is YouTube's own image for that id — nothing here is invented.
 */

export interface LearningVideo {
  youtubeId: string;
  title: string;
  channel: string;
  duration: string;
  description: string;
}

export const trackVideos: Record<TrackId, LearningVideo[]> = {
  frontend: [
    {
      youtubeId: "916GWv2Qs08",
      title: "HTML Tutorial – Website Crash Course for Beginners",
      channel: "freeCodeCamp.org",
      duration: "45 min",
      description:
        "Build a page from an empty file: document structure, text, images, links, lists and forms, explained element by element.",
    },
    {
      youtubeId: "OXGznpKZ_sA",
      title: "CSS Tutorial – Full Course for Beginners",
      channel: "freeCodeCamp.org",
      duration: "11h 08m",
      description:
        "A complete CSS reference in course form: the cascade, the box model, layout, colour, typography and responsive design.",
    },
    {
      youtubeId: "PkZNo7MFNFg",
      title: "Learn JavaScript – Full Course for Beginners",
      channel: "freeCodeCamp.org",
      duration: "3h 27m",
      description:
        "Variables, functions, objects, arrays, loops and the DOM — the language fundamentals that every interface is built on.",
    },
    {
      youtubeId: "x4rFhThSX04",
      title: "Learn React JS – Full Beginner's Tutorial & Practice Projects",
      channel: "freeCodeCamp.org",
      duration: "15h 40m",
      description:
        "Components, JSX, props, state and hooks taught through interactive challenges and six small projects.",
    },
    {
      youtubeId: "RGOj5yH7evk",
      title: "Git and GitHub for Beginners – Crash Course",
      channel: "freeCodeCamp.org",
      duration: "1h 08m",
      description:
        "Version control from the terminal: commits, branches, remotes, pull requests and the workflow teams actually use.",
    },
  ],
  backend: [
    {
      youtubeId: "eWRfhZUzrAc",
      title: "Python for Beginners – Full Course",
      channel: "freeCodeCamp.org",
      duration: "4h 40m",
      description:
        "Python from the first line of code: types, control flow, functions, collections and errors, with exercises throughout.",
    },
    {
      youtubeId: "Ej_02ICOIgs",
      title: "Object Oriented Programming with Python – Full Course",
      channel: "freeCodeCamp.org",
      duration: "2h 13m",
      description:
        "Classes, objects, inheritance and composition, and how to model a real problem instead of piling up dictionaries.",
    },
    {
      youtubeId: "tLKKmouUams",
      title: "FastAPI Course for Beginners",
      channel: "freeCodeCamp.org",
      duration: "Full course",
      description:
        "Build an API with FastAPI: path and query parameters, request bodies, validation and the generated documentation.",
    },
    {
      youtubeId: "HXV3zeQKqGY",
      title: "SQL Tutorial – Full Database Course for Beginners",
      channel: "freeCodeCamp.org",
      duration: "4h 20m",
      description:
        "Relational databases from first principles: tables, keys, joins, aggregation and designing a schema that stays honest.",
    },
    {
      youtubeId: "WXsD0ZgxjRw",
      title: "APIs for Beginners – How to Use an API",
      channel: "freeCodeCamp.org",
      duration: "3h 07m",
      description:
        "What an API is, how HTTP requests and responses work, and how to read status codes and JSON without guessing.",
    },
  ],
  data: [
    {
      youtubeId: "r-uOLxNrNk8",
      title: "Data Analysis with Python – Full Course for Beginners",
      channel: "freeCodeCamp.org",
      duration: "Full course",
      description:
        "A complete analysis workflow with NumPy, pandas, Matplotlib and Seaborn, including exercises on real data.",
    },
    {
      youtubeId: "gtjxAH8uaP0",
      title: "Pandas & Python for Data Analysis by Example",
      channel: "freeCodeCamp.org",
      duration: "Full course",
      description:
        "Cleaning, reshaping and joining real datasets in pandas, taught through small projects rather than isolated syntax.",
    },
    {
      youtubeId: "LHBE6Q9XlzI",
      title: "Python for Data Science – Python, Pandas, NumPy, Matplotlib",
      channel: "freeCodeCamp.org",
      duration: "12h 19m",
      description:
        "The full analyst toolkit: load data, test it, transform it, visualise it and explain what the numbers mean.",
    },
    {
      youtubeId: "HXV3zeQKqGY",
      title: "SQL Tutorial – Full Database Course for Beginners",
      channel: "freeCodeCamp.org",
      duration: "4h 20m",
      description:
        "SELECT, filtering, sorting, grouping and joins — the SQL you will write every week as an analyst.",
    },
  ],
  product: [
    {
      youtubeId: "jQ1sfKIl50E",
      title: "Figma Tutorial for Beginners (13-minute crash course)",
      channel: "Flux Academy",
      duration: "13 min",
      description:
        "The Figma interface, frames, shapes, text and the handful of shortcuts that make daily design work fast.",
    },
    {
      youtubeId: "zzhSFobLkYw",
      title: "Figma Design for Beginners 2025",
      channel: "Figma",
      duration: "Course",
      description:
        "Figma's own beginner course: frames, auto layout, components and the move from static screens to a working file.",
    },
    {
      youtubeId: "3iLTarRY8a8",
      title: "Figma Auto Layout for Beginners",
      channel: "Adi Purdila",
      duration: "Full tutorial",
      description:
        "Auto layout explained properly, so a design survives real content instead of breaking the moment a title gets longer.",
    },
    {
      youtubeId: "Dtd40cHQQlk",
      title: "Introduction to Design Systems",
      channel: "Figma",
      duration: "9 lessons",
      description:
        "How tokens, components and documentation become a system a whole product team can build with.",
    },
  ],
  cyber: [
    {
      youtubeId: "y2kg3MOk1sY",
      title: "Computer & Technology Basics Course for Absolute Beginners",
      channel: "freeCodeCamp.org",
      duration: "55 min",
      description:
        "Operating systems, files, networks and accounts — the machine you are defending, explained without jargon.",
    },
    {
      youtubeId: "WXsD0ZgxjRw",
      title: "APIs for Beginners – How to Use an API",
      channel: "freeCodeCamp.org",
      duration: "3h 07m",
      description:
        "Requests, responses, tokens and status codes: the attack surface behind most web application risk.",
    },
    {
      youtubeId: "HXV3zeQKqGY",
      title: "SQL Tutorial – Full Database Course for Beginners",
      channel: "freeCodeCamp.org",
      duration: "4h 20m",
      description:
        "Read and reason about the data attackers target, and understand why least privilege matters in a database.",
    },
  ],
};

/**
 * Each week of each track points at the video that actually teaches that
 * week's topic. Indexes refer to the video list above, so an HTML week never
 * surfaces the Git course and a SQL week never surfaces a design tutorial.
 */
const weekVideoIndex: Record<TrackId, number[]> = {
  // 0 HTML · 1 CSS · 2 JavaScript · 3 React · 4 Git
  frontend: [0, 1, 1, 2, 3, 3, 3, 3, 3, 4, 4, 4],
  // 0 Python · 1 OOP · 2 FastAPI · 3 SQL · 4 APIs
  backend: [0, 0, 1, 4, 2, 3, 3, 2, 4, 4, 4, 4],
  // 0 Data analysis · 1 pandas · 2 Python for data science · 3 SQL
  data: [0, 1, 0, 3, 3, 3, 2, 1, 1, 0, 0, 0],
  // 0 Figma crash · 1 Figma beginners · 2 Auto layout · 3 Design systems
  product: [3, 3, 3, 3, 0, 2, 1, 3, 3, 1, 0, 1],
  // 0 Computer basics · 1 APIs · 2 SQL
  cyber: [0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 1, 1],
};

export function videoFor(trackId: TrackId, weekNumber: number): LearningVideo {
  const list = trackVideos[trackId];
  const index = weekVideoIndex[trackId][weekNumber - 1] ?? 0;
  return list[index];
}

