/**
 * A single, shared Pyodide runtime for the whole app.
 *
 * Python runs in the learner's browser: nothing is uploaded, and no learner
 * code is ever executed on a server. The runtime is downloaded once from a CDN
 * and reused by every lab and practice activity.
 */

type Pyodide = {
  runPythonAsync: (code: string) => Promise<unknown>;
  setStdout?: (options: { batched: (text: string) => void }) => void;
};

declare global {
  interface Window {
    loadPyodide?: (options: { indexURL: string }) => Promise<Pyodide>;
  }
}

const PYODIDE_SRC = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
let pyodidePromise: Promise<Pyodide> | null = null;

function loadPython(): Promise<Pyodide> {
  if (pyodidePromise) return pyodidePromise;
  pyodidePromise = new Promise<Pyodide>((resolve, reject) => {
    const start = () => {
      if (!window.loadPyodide) {
        reject(new Error("The Python runtime did not initialise."));
        return;
      }
      window.loadPyodide({ indexURL: PYODIDE_SRC }).then(resolve).catch(reject);
    };
    if (window.loadPyodide) {
      start();
      return;
    }
    const script = document.createElement("script");
    script.src = `${PYODIDE_SRC}pyodide.js`;
    script.async = true;
    script.onload = start;
    script.onerror = () =>
      reject(new Error("Could not download the Python runtime. Check your connection, then try again."));
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    pyodidePromise = null;
    throw error;
  });
  return pyodidePromise;
}

export interface PythonResult {
  output: string;
  error?: string;
}

/** Runs learner code, optionally followed by an assertion suite. */
export async function runPython(code: string, tests?: string): Promise<PythonResult> {
  const lines: string[] = [];
  try {
    const py = await loadPython();
    py.setStdout?.({ batched: (text: string) => lines.push(text) });
    await py.runPythonAsync(code);
    if (tests) await py.runPythonAsync(tests);
    return { output: lines.join("\n") };
  } catch (caught) {
    return {
      output: lines.join("\n"),
      error: caught instanceof Error ? caught.message : String(caught),
    };
  }
}
