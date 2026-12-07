"""Sandboxed execution of learner Python for practice exercises.

Learner code is **never** executed inside the FastAPI process. Each run is a
separate, isolated interpreter (``python -I``) started in a temporary working
directory, with a cleared environment, a hard wall-clock timeout and an
allow-list of safe imports checked with the ``ast`` module before the process
starts.

This is a pragmatic guard for a single-machine demonstration deployment. A
production rollout should replace ``_execute`` with a container or
micro-VM runner (gVisor, Firecracker, a disposable container per run); the rest
of the API contract would not change.
"""

from __future__ import annotations

import ast
import os
import subprocess
import sys
import tempfile
import time
from dataclasses import dataclass

TIMEOUT_SECONDS = 6
MAX_OUTPUT_CHARS = 8_000
MAX_CODE_CHARS = 20_000

# Names a learner may import. Anything else is rejected before execution.
ALLOWED_IMPORTS = {
    "collections",
    "dataclasses",
    "datetime",
    "decimal",
    "functools",
    "itertools",
    "json",
    "math",
    "random",
    "re",
    "statistics",
    "string",
    "textwrap",
    "typing",
    "unicodedata",
}

# Builtins that would let code escape the exercise or stall the runner.
BLOCKED_NAMES = {
    "__import__",
    "breakpoint",
    "compile",
    "eval",
    "exec",
    "exit",
    "globals",
    "help",
    "locals",
    "memoryview",
    "open",
    "quit",
    "setattr",
    "vars",
}


@dataclass
class RunOutcome:
    ok: bool
    stdout: str
    stderr: str
    duration_ms: int
    error: str | None = None


def validate_code(code: str) -> str | None:
    """Return a human-readable rejection reason, or ``None`` when it is safe."""
    if len(code) > MAX_CODE_CHARS:
        return f"Code is too long (limit {MAX_CODE_CHARS} characters)."

    try:
        tree = ast.parse(code)
    except SyntaxError as exc:
        return f"SyntaxError on line {exc.lineno}: {exc.msg}"

    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                root = alias.name.split(".")[0]
                if root not in ALLOWED_IMPORTS:
                    return f"Importing '{root}' is not available in the practice sandbox."
        elif isinstance(node, ast.ImportFrom):
            root = (node.module or "").split(".")[0]
            if root not in ALLOWED_IMPORTS:
                return f"Importing '{root}' is not available in the practice sandbox."
        elif isinstance(node, ast.Name) and isinstance(node.ctx, ast.Load):
            if node.id in BLOCKED_NAMES:
                return f"'{node.id}' is not allowed in the practice sandbox."
        elif isinstance(node, ast.Attribute):
            if node.attr.startswith("__") and node.attr.endswith("__"):
                return "Dunder attributes are not allowed in the practice sandbox."
    return None


def _child_env() -> dict[str, str]:
    """A minimal environment: no secrets, no user profile, no proxies."""
    return {
        "PATH": os.environ.get("PATH", ""),
        "SYSTEMROOT": os.environ.get("SYSTEMROOT", ""),
        "PYTHONIOENCODING": "utf-8",
        "PYTHONHASHSEED": "0",
        "PYTHONDONTWRITEBYTECODE": "1",
    }


def _execute(code: str, stdin: str | None) -> RunOutcome:
    started = time.perf_counter()
    with tempfile.TemporaryDirectory(prefix="dilp-run-") as workdir:
        script = os.path.join(workdir, "exercise.py")
        with open(script, "w", encoding="utf-8") as handle:
            handle.write(code)

        creation_flags = 0
        if sys.platform == "win32":  # pragma: no cover - platform specific
            creation_flags = getattr(subprocess, "CREATE_NO_WINDOW", 0)

        try:
            completed = subprocess.run(  # noqa: S603 - deliberate sandboxed execution
                [sys.executable, "-I", "-B", script],
                input=stdin or "",
                capture_output=True,
                text=True,
                timeout=TIMEOUT_SECONDS,
                cwd=workdir,
                env=_child_env(),
                creationflags=creation_flags,
                check=False,
            )
            duration = int((time.perf_counter() - started) * 1000)
            return RunOutcome(
                ok=completed.returncode == 0,
                stdout=completed.stdout[:MAX_OUTPUT_CHARS],
                stderr=completed.stderr[:MAX_OUTPUT_CHARS],
                duration_ms=duration,
            )
        except subprocess.TimeoutExpired:
            return RunOutcome(
                ok=False,
                stdout="",
                stderr="",
                duration_ms=int((time.perf_counter() - started) * 1000),
                error=f"Your code ran for longer than {TIMEOUT_SECONDS} seconds and was stopped.",
            )
        except OSError as exc:  # pragma: no cover - environment failure
            return RunOutcome(
                ok=False,
                stdout="",
                stderr="",
                duration_ms=0,
                error=f"The practice runner is unavailable: {exc}",
            )


def run_code(code: str, stdin: str | None = None) -> RunOutcome:
    rejection = validate_code(code)
    if rejection is not None:
        return RunOutcome(ok=False, stdout="", stderr="", duration_ms=0, error=rejection)
    return _execute(code, stdin)


def _normalise(text: str) -> str:
    lines = [line.rstrip() for line in text.replace("\r\n", "\n").strip().split("\n")]
    return "\n".join(lines)


def run_tests(
    code: str,
    tests: list[tuple[int, str | None, str, bool]],
) -> tuple[list[dict], bool, str | None]:
    """Run each visible/hidden test case.

    Returns ``(results, all_passed, fatal_error)``. A rejection or a crash on the
    first case is reported once rather than repeated per test.
    """
    results: list[dict] = []
    fatal: str | None = None

    for test_id, stdin, expected, hidden in tests:
        outcome = run_code(code, stdin)
        passed = outcome.ok and _normalise(outcome.stdout) == _normalise(expected)
        if not outcome.ok and fatal is None:
            fatal = outcome.error or (outcome.stderr.strip().splitlines()[-1:] or ["Execution failed."])[0]
        results.append(
            {
                "test_id": test_id,
                "passed": passed,
                "hidden": hidden,
                "expected": None if hidden else expected,
                "actual": None if hidden else outcome.stdout,
                "error": None if hidden else (outcome.error or (outcome.stderr[-600:] or None)),
                "duration_ms": outcome.duration_ms,
            }
        )

    return results, all(item["passed"] for item in results), fatal
