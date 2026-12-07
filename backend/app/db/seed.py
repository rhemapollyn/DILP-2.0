"""Seed the platform with roles, tracks, a sample curriculum and demo accounts.

Run from the ``backend`` directory:

    .venv\\Scripts\\python.exe -m app.db.seed

Everything created here is marked ``is_sample``. It is demonstration material,
not the confirmed official DILP curriculum, and the UI labels it as such.
The script is idempotent: roles, tracks, achievements and settings are matched
by their unique keys, and curriculum content is only created if the track has
no months yet.
"""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.assessment import Project, Submission
from app.models.certificate import CertificateRequirement
from app.models.cohort import Cohort
from app.models.curriculum import (
    ACTIVITY_KNOWLEDGE_CHECK,
    ACTIVITY_PRACTICE,
    ACTIVITY_WEEKLY_ASSESSMENT,
    QUESTION_CODE,
    QUESTION_MCQ,
    QUESTION_TRUE_FALSE,
    Activity,
    ExerciseTest,
    Lesson,
    LessonSection,
    Module,
    Month,
    Question,
    QuestionOption,
    Track,
    Week,
)
from app.models.gamification import (
    Achievement,
    LearningDay,
    Quest,
    Streak,
    UserAchievement,
    UserLevel,
)
from app.models.progress import LessonCompletion
from app.models.system import PlatformSetting
from app.models.user import ROLE_ADMIN, ROLE_FACILITATOR, ROLE_LEARNER, Role, User

DEMO_PASSWORD = "DilpDemo123!"

ROLES = [
    (ROLE_LEARNER, "Learner", "Enrolled learner following a learning track"),
    (ROLE_FACILITATOR, "Facilitator", "Reviews learners, submissions and content"),
    (ROLE_ADMIN, "Administrator", "Manages users, tracks, cohorts and platform settings"),
]

TRACKS = [
    {
        "slug": "backend-development",
        "name": "Backend Development",
        "tagline": "Design APIs, model data and ship services that hold up.",
        "icon": "server",
        "accent_color": "#1250E6",
        "is_primary": True,
        "position": 1,
        "description": "Python, FastAPI, relational data, testing and deployment.",
    },
    {
        "slug": "frontend-development",
        "name": "Frontend Development",
        "tagline": "Build interfaces people enjoy using.",
        "icon": "layout",
        "accent_color": "#17A28B",
        "is_primary": False,
        "position": 2,
        "description": "HTML, CSS, JavaScript, React and accessible interface design.",
    },
    {
        "slug": "data-analysis",
        "name": "Data Analysis",
        "tagline": "Turn raw data into decisions.",
        "icon": "chart",
        "accent_color": "#FDB827",
        "is_primary": False,
        "position": 3,
        "description": "Spreadsheets, SQL, Python for data and visual storytelling.",
    },
    {
        "slug": "product-design",
        "name": "Product Design",
        "tagline": "Research, prototype and validate product ideas.",
        "icon": "pen-tool",
        "accent_color": "#8B5CF6",
        "is_primary": False,
        "position": 4,
        "description": "User research, wireframing, prototyping and design critique.",
    },
    {
        "slug": "cybersecurity",
        "name": "Cybersecurity",
        "tagline": "Think like an attacker, defend like a professional.",
        "icon": "shield",
        "accent_color": "#EF4444",
        "is_primary": False,
        "position": 5,
        "description": "Threat models, safe configuration, and defensive practice.",
    },
]

ACHIEVEMENTS = [
    ("first_lesson", "First Lesson Completed", "Finished your very first lesson.", "book-open", "lessons_completed", {"count": 1}, 10),
    ("first_practice", "First Practice Completed", "Completed a practice exercise.", "dumbbell", "exercises_completed", {"count": 1}, 10),
    ("first_assessment", "First Weekly Challenge Passed", "Passed a weekly assessment.", "target", "assessments_passed", {"count": 1}, 25),
    ("streak_7", "Seven-Day Learning Streak", "Learned on seven consecutive learning days.", "flame", "streak_days", {"count": 7}, 50),
    ("first_project", "First Project Submitted", "Submitted a boss-level project.", "folder-check", "projects_submitted", {"count": 1}, 25),
    ("first_boss", "First Boss Level Completed", "Passed a monthly boss level.", "crown", "boss_levels_passed", {"count": 1}, 75),
    ("program_complete", "Program Completed", "Completed every requirement of the track.", "graduation-cap", "program_completed", {"count": 1}, 200),
]

QUESTS = [
    ("daily_lesson", "Complete one lesson", "Finish any lesson today.", "lessons_completed", 1, 15),
    ("daily_exercises", "Complete two exercises", "Finish two practice exercises today.", "exercises_completed", 2, 20),
    ("daily_xp", "Earn 30 XP", "Collect 30 XP from real learning today.", "xp_earned", 30, 10),
    ("daily_review", "Review a previous lesson", "Revisit a lesson you already finished.", "lessons_reviewed", 1, 10),
]

SETTINGS = [
    ("xp.lesson_completed", {"default": 20}, "XP for finishing a lesson for the first time"),
    ("xp.practice_passed", {"default": 10}, "XP for passing a practice activity"),
    ("xp.weekly_assessment_passed", {"default": 50}, "XP for passing a weekly assessment"),
    ("xp.boss_level_passed", {"default": 150}, "XP for a facilitator-approved boss level"),
    ("learning.schedule", {"days": [1, 2, 3, 4], "label": "Monday to Thursday"}, "Regular training days"),
    ("progression.unlock_policy", {"policy": "sequential"}, "How the next node unlocks"),
    ("progression.allow_retakes", {"value": True}, "Learners may retry exercises and assessments"),
    ("program.name", {"value": "Digital Innovation and Leadership Program"}, "Program name shown in the UI"),
    ("program.positioning", {"value": "A proposed digital learning platform inspired by DILP"}, "Honest framing shown on login and certificates"),
]


# --------------------------------------------------------------------------
# helpers
# --------------------------------------------------------------------------
def _get_or_create_role(db: Session, key: str, name: str, description: str) -> Role:
    role = db.scalar(select(Role).where(Role.key == key))
    if role is None:
        role = Role(key=key, name=name, description=description)
        db.add(role)
        db.flush()
    return role


def _section(lesson: Lesson, db: Session, position: int, kind: str, title: str | None, body: dict) -> None:
    db.add(LessonSection(lesson_id=lesson.id, position=position, kind=kind, title=title, body=body))


def _text(markdown: str) -> dict:
    return {"markdown": markdown}


def _lesson(
    db: Session,
    module: Module,
    position: int,
    title: str,
    description: str,
    objectives: list[str],
    sections: list[tuple[str, str | None, dict]],
    xp: int = 20,
) -> Lesson:
    lesson = Lesson(
        module_id=module.id,
        position=position,
        title=title,
        description=description,
        objectives=objectives,
        xp_value=xp,
        estimated_minutes=12 + 3 * len(sections),
        is_sample=True,
    )
    db.add(lesson)
    db.flush()
    for index, (kind, section_title, body) in enumerate(sections, start=1):
        _section(lesson, db, index, kind, section_title, body)
    return lesson


def _mcq(db: Session, activity: Activity, position: int, prompt: str, options: list[str], correct: int, explanation: str) -> None:
    question = Question(
        activity_id=activity.id,
        position=position,
        kind=QUESTION_MCQ,
        prompt=prompt,
        points=1,
        explanation=explanation,
        payload={"hint": "Eliminate the options that do not match the definition."},
    )
    db.add(question)
    db.flush()
    for i, label in enumerate(options):
        db.add(QuestionOption(question_id=question.id, position=i + 1, label=label, is_correct=(i == correct)))


def _true_false(db: Session, activity: Activity, position: int, prompt: str, answer: bool, explanation: str) -> None:
    question = Question(
        activity_id=activity.id,
        position=position,
        kind=QUESTION_TRUE_FALSE,
        prompt=prompt,
        points=1,
        explanation=explanation,
        payload={"answer": answer},
    )
    db.add(question)
    db.flush()
    db.add(QuestionOption(question_id=question.id, position=1, label="True", is_correct=answer))
    db.add(QuestionOption(question_id=question.id, position=2, label="False", is_correct=not answer))


def _code_question(db: Session, activity: Activity, prompt: str, starter: str, solution_hint: str, tests: list[tuple[str | None, str]]) -> None:
    question = Question(
        activity_id=activity.id,
        position=1,
        kind=QUESTION_CODE,
        prompt=prompt,
        points=len(tests),
        payload={
            "starter_code": starter,
            "language": "python",
            "hint": solution_hint,
            "runtime": "pyodide",
        },
    )
    db.add(question)
    db.flush()
    for index, (stdin, expected) in enumerate(tests, start=1):
        db.add(
            ExerciseTest(
                question_id=question.id,
                position=index,
                stdin=stdin,
                expected_stdout=expected,
                is_hidden=index > 1,
                points=1,
            )
        )


# --------------------------------------------------------------------------
# curriculum
# --------------------------------------------------------------------------
def _backend_week_one(db: Session, month: Month) -> None:
    week = Week(month_id=month.id, position=1, title="Week 1 · How the web works", description="Requests, responses and your first API endpoint.")
    db.add(week)
    db.flush()

    module = Module(week_id=week.id, position=1, title="Requests, responses and APIs")
    db.add(module)
    db.flush()

    lesson = _lesson(
        db, module, 1,
        "What happens when you open a URL",
        "Follow a single request from the browser to a server and back again.",
        ["Describe the request/response cycle", "Identify the parts of an HTTP request", "Explain what an API adds"],
        [
            ("objectives", "Learning objectives", {"items": ["Describe the request/response cycle", "Identify the parts of an HTTP request", "Explain what an API adds"]}),
            ("text", "The journey of a request", _text(
                "When you type an address into a browser, your device asks a **DNS server** to translate the name into an IP address. "
                "It then opens a TCP connection and sends an HTTP request.\n\n"
                "The request has a method (`GET`), a path (`/lessons`), headers (who you are, what format you accept) and sometimes a body. "
                "The server reads it, decides what to do, and replies with a **status code**, headers and a body."
            )),
            ("diagram", "Request and response cycle", {
                "kind": "sequence",
                "nodes": ["Browser", "DNS", "Server", "Database"],
                "caption": "Each hop adds latency. Caching removes hops.",
                "steps": [
                    "Browser asks DNS for the server address",
                    "Browser sends the HTTP request",
                    "Server validates and queries the database",
                    "Server returns a status code and a JSON body",
                ],
            }),
            ("code", "A raw HTTP request", {
                "language": "http",
                "code": "GET /api/v1/tracks HTTP/1.1\nHost: dilp.local\nAccept: application/json",
                "caption": "The smallest useful request: a method, a path and the headers that describe what you want back.",
            }),
            ("callout", "Why this matters for APIs", _text(
                "An API is the same exchange with the human removed. Another program sends the request and reads the response, "
                "so the **shape** of that response becomes a contract you have to keep."
            )),
            ("summary", "Lesson summary", {"items": ["A request is method + path + headers + optional body", "A response is status code + headers + body", "APIs are contracts between programs"]}),
        ],
    )

    check = Activity(
        kind=ACTIVITY_KNOWLEDGE_CHECK,
        title="Knowledge check · The request cycle",
        description="Three quick questions to confirm the basics.",
        lesson_id=lesson.id,
        xp_value=0,
        pass_score=60,
        is_published=True,
    )
    db.add(check)
    db.flush()
    _mcq(db, check, 1, "Which HTTP method is normally used to read a resource?", ["GET", "POST", "DELETE", "PATCH"], 0,
         "GET is safe and read-only, which is why browsers and caches can repeat it freely.")
    _mcq(db, check, 2, "What does a 404 status code mean?", ["The request was malformed", "The resource does not exist", "The server crashed", "Authentication failed"], 1,
         "404 is a client error meaning the server understood the request but has nothing at that path.")
    _true_false(db, check, 3, "An API response body must always be JSON.", False,
                "JSON is common, but responses can be HTML, CSV, images or binary data.")

    lesson2 = _lesson(
        db, module, 2,
        "Your first FastAPI endpoint",
        "Create a route, return JSON and read it from the interactive docs.",
        ["Create a FastAPI app", "Define a GET route", "Read the generated OpenAPI docs"],
        [
            ("objectives", "Learning objectives", {"items": ["Create a FastAPI app", "Define a GET route", "Read the generated OpenAPI docs"]}),
            ("text", "From function to endpoint", _text(
                "FastAPI turns a Python function into an HTTP endpoint. The decorator declares the method and path; "
                "the return value is serialised to JSON; the type hints become validation and documentation."
            )),
            ("code", "app/main.py", {
                "language": "python",
                "code": "from fastapi import FastAPI\n\napp = FastAPI()\n\n@app.get(\"/health\")\ndef health():\n    return {\"status\": \"ok\"}",
                "caption": "Run it with uvicorn and open /docs to see this endpoint documented automatically.",
            }),
            ("callout", "Read the docs before you write them", _text(
                "The `/docs` page is generated from your code. If it looks wrong, your types or paths are wrong."
            )),
            ("summary", "Lesson summary", {"items": ["Decorators map functions to routes", "Return values become JSON", "Type hints drive validation and docs"]}),
        ],
    )

    practice = Activity(
        kind=ACTIVITY_PRACTICE,
        title="Practice · Build a greeting route",
        description="Write a function that returns a greeting for a given name.",
        lesson_id=lesson2.id,
        xp_value=10,
        pass_score=100,
        is_published=True,
        config={"editor": "python", "runtime": "subprocess"},
    )
    db.add(practice)
    db.flush()
    _code_question(
        db, practice,
        "Write `greet(name)` that returns `Welcome to DILP, <name>!`.\n\n"
        "The program reads a name from standard input and prints the greeting. "
        "Two tests run your code: one visible, one hidden.",
        "def greet(name):\n    # your code here\n    return \"\"\n\nname = input().strip()\nprint(greet(name))",
        'Return an f-string: f"Welcome to DILP, {name}!"',
        [("Amina", "Welcome to DILP, Amina!"), ("Cedars", "Welcome to DILP, Cedars!")],
    )

    quiz = Activity(
        kind=ACTIVITY_PRACTICE,
        title="Practice · HTTP status codes",
        description="Four quick checks on methods, status codes and payloads.",
        lesson_id=lesson.id,
        xp_value=15,
        pass_score=75,
        is_published=True,
    )
    db.add(quiz)
    db.flush()
    _mcq(db, quiz, 1, "A request creates a new resource. Which status code is the best fit?",
         ["200 OK", "201 Created", "204 No Content", "400 Bad Request"], 1,
         "201 Created says a new resource now exists; include a Location header.")
    _true_false(db, quiz, 2, "A GET request should change server state.", False,
                "GET is safe: repeating it must not change anything.")
    db.add(
        Question(
            activity_id=quiz.id,
            position=3,
            kind="fill_blank",
            prompt="Complete the sentence: a 4xx status code means the problem is on the ______ side.",
            points=1,
            explanation="4xx is a client error, 5xx is a server error.",
            payload={"blanks": ["client"], "hint": "One word, five letters."},
        )
    )
    db.add(
        Question(
            activity_id=quiz.id,
            position=4,
            kind="predict_output",
            prompt="What does this print?\n\n```python\nprint(len(\"DILP\"))\n```",
            points=1,
            explanation="len() counts characters, so the output is 4.",
            payload={"expected": "4", "hint": "Count the characters."},
        )
    )

    module2 = Module(week_id=week.id, position=2, title="Python essentials for APIs")
    db.add(module2)
    db.flush()
    _lesson(
        db, module2, 1,
        "Types, functions and errors",
        "The Python you will use in every endpoint you write.",
        ["Use type hints", "Write small pure functions", "Handle expected errors"],
        [
            ("objectives", "Learning objectives", {"items": ["Use type hints", "Write small pure functions", "Handle expected errors"]}),
            ("text", "Small functions, clear contracts", _text(
                "A route handler should read like a sentence. Push branching logic into services and keep the handler to: "
                "parse, delegate, return. Type hints are the cheapest documentation you will ever write."
            )),
            ("code", "A typed service function", {
                "language": "python",
                "code": "def completion_percent(completed: int, total: int) -> float:\n    if total <= 0:\n        return 0.0\n    return round(100 * completed / total, 1)",
                "caption": "Guard the edge case once, here, instead of in every caller.",
            }),
            ("summary", "Lesson summary", {"items": ["Type hints document intent", "Guard edge cases at the boundary", "Keep handlers thin"]}),
        ],
    )


def _simple_week(db: Session, month: Month, position: int, title: str, description: str, lesson_title: str, bullets: list[str]) -> Week:
    week = Week(month_id=month.id, position=position, title=title, description=description)
    db.add(week)
    db.flush()
    module = Module(week_id=week.id, position=1, title=f"Module · {lesson_title}")
    db.add(module)
    db.flush()
    _lesson(
        db, module, 1, lesson_title, description,
        bullets,
        [
            ("objectives", "Learning objectives", {"items": bullets}),
            ("text", "Overview", _text(
                f"{description}\n\nThis week's material is part of the **sample curriculum** prepared for the platform demonstration. "
                "The full lesson body for this week is expanded in the Learning Centre phase of the build."
            )),
            ("summary", "Lesson summary", {"items": bullets}),
        ],
    )
    return week


def _backend_curriculum(db: Session, track: Track) -> None:
    months = [
        (1, "Month 1 · Foundation", "How the web works, Python essentials and your first API"),
        (2, "Month 2 · Development", "Authentication, data modelling, testing and delivery"),
        (3, "Month 3 · Mastery", "Performance, observability, security and a production-ready service"),
    ]
    created: list[Month] = []
    for position, title, subtitle in months:
        month = Month(
            track_id=track.id, position=position, title=title, subtitle=subtitle,
            description=f"{subtitle}. Sample curriculum for platform demonstration.",
            is_sample=True,
        )
        db.add(month)
        db.flush()
        created.append(month)

    m1, m2, m3 = created
    _backend_week_one(db, m1)

    w2 = _simple_week(db, m1, 2, "Week 2 · Building your first API",
                      "Routing, validation and clean request handling.",
                      "Path and query parameters",
                      ["Declare path parameters with types", "Validate query strings", "Return correct status codes"])
    w3 = _simple_week(db, m1, 3, "Week 3 · Working with data",
                      "Relational thinking and SQLAlchemy.",
                      "SQL basics and SQLAlchemy models",
                      ["Model a one-to-many relationship", "Write a select query", "Understand sessions and transactions"])
    w4 = _simple_week(db, m1, 4, "Week 4 · Consolidation",
                      "Pull the month together and prove it with a challenge.",
                      "Debugging an API",
                      ["Read a traceback", "Reproduce a failing request", "Fix at the right layer"])

    weekly_assessments = [
        (w4, "Weekly challenge · Month 1", [
            ("Which status code fits a successful resource creation?", ["200 OK", "201 Created", "204 No Content", "302 Found"], 1,
             "201 Created signals that a new resource now exists, ideally with a Location header."),
            ("What is the purpose of validation at the API boundary?", ["To make responses smaller", "To reject bad input before it reaches business logic", "To speed up the database", "To log every request"], 1,
             "Validation keeps invalid data out of your domain logic, and returns a clear 422 to the client."),
        ]),
    ]

    for week, activity_title, prompts in weekly_assessments:
        assessment = Activity(
            kind=ACTIVITY_WEEKLY_ASSESSMENT,
            title=activity_title,
            description="Weekly assessment covering everything from weeks 1 to 4.",
            week_id=week.id,
            xp_value=50,
            pass_score=70,
            max_attempts=3,
            duration_minutes=25,
            deadline=datetime.now(UTC) + timedelta(days=7),
            is_published=True,
        )
        db.add(assessment)
        db.flush()
        for index, (prompt, options, correct, explanation) in enumerate(prompts, start=1):
            _mcq(db, assessment, index, prompt, options, correct, explanation)

    _simple_week(db, m2, 1, "Week 5 · Identity and access",
                  "Password storage, tokens and role checks.",
                  "JWT authentication end to end",
                  ["Hash passwords safely", "Issue and verify tokens", "Enforce role-based access"])
    _simple_week(db, m2, 2, "Week 6 · Data modelling",
                  "Design tables that survive real requirements.",
                  "Normalisation and relationships",
                  ["Choose keys deliberately", "Avoid duplicated facts", "Add constraints that protect you"])
    _simple_week(db, m2, 3, "Week 7 · Testing",
                  "Confidence through automated checks.",
                  "Testing an API with pytest",
                  ["Write a failing test first", "Use fixtures for isolation", "Test permissions, not just happy paths"])
    _simple_week(db, m2, 4, "Week 8 · Delivery",
                  "Environments, configuration and deployment basics.",
                  "Shipping a service safely",
                  ["Separate configuration from code", "Run migrations before traffic", "Verify after deploy"])

    _simple_week(db, m3, 1, "Week 9 · Performance",
                  "Measure first, then optimise.",
                  "Indexes, N+1 queries and caching",
                  ["Read a query plan", "Spot an N+1 pattern", "Cache what is expensive and stable"])
    _simple_week(db, m3, 2, "Week 10 · Observability",
                  "Logs, metrics and traces that answer questions.",
                  "Instrumenting a FastAPI service",
                  ["Log structured events", "Time the critical path", "Alert on symptoms, not causes"])
    _simple_week(db, m3, 3, "Week 11 · Security",
                  "Threat modelling for small teams.",
                  "Securing an API",
                  ["Validate every input", "Apply least privilege", "Never trust client-side checks"])
    w12 = _simple_week(db, m3, 4, "Week 12 · Mastery review",
                       "Final consolidation before the program project.",
                       "Reviewing your architecture",
                       ["Explain every design decision", "Document trade-offs", "Plan the next iteration"])

    assessment = Activity(
        kind=ACTIVITY_WEEKLY_ASSESSMENT,
        title="Weekly challenge · Month 3",
        description="Final weekly assessment before the boss level.",
        week_id=w12.id,
        xp_value=50,
        pass_score=70,
        max_attempts=3,
        duration_minutes=30,
        is_published=True,
    )
    db.add(assessment)
    db.flush()
    _mcq(db, assessment, 1, "A query runs 200 times for one request. What is that called?",
         ["An N+1 query problem", "A deadlock", "A race condition", "A cache miss"], 0,
         "One query for the parent plus one per child is the classic N+1 pattern; fix it with eager loading.")


def _other_track_content(db: Session, track: Track, month_title: str, week_title: str, lesson_title: str, bullets: list[str]) -> None:
    month = Month(
        track_id=track.id, position=1, title=month_title,
        subtitle="Sample curriculum for platform demonstration",
        description="Representative content showing how this track uses the same learning engine.",
        is_sample=True,
    )
    db.add(month)
    db.flush()
    _simple_week(db, month, 1, week_title, "Representative sample week for this track.", lesson_title, bullets)


PROJECTS: dict[str, list[dict]] = {
    "backend-development": [
        {
            "title": "Boss Level 1 · Task API",
            "summary": "Build a small JSON API that stores tasks in PostgreSQL.",
            "requirements": [
                "Create, read, update and delete tasks over HTTP",
                "Validate every request body with Pydantic",
                "Persist data in PostgreSQL using SQLAlchemy",
                "Return correct status codes and an error shape",
                "Include a README with run instructions",
            ],
            "rubric": [
                {"criterion": "Working endpoints", "points": 40},
                {"criterion": "Validation and error handling", "points": 25},
                {"criterion": "Data model and migrations", "points": 20},
                {"criterion": "README and code clarity", "points": 15},
            ],
        },
        {
            "title": "Boss Level 2 · Authenticated service",
            "summary": "Add accounts, JWT authentication and per-user data to your API.",
            "requirements": [
                "Register and sign in with hashed passwords",
                "Protect routes with a bearer token",
                "Scope every query to the signed-in user",
                "Add automated tests for the auth flow",
            ],
            "rubric": [
                {"criterion": "Secure authentication", "points": 40},
                {"criterion": "Authorisation and data isolation", "points": 30},
                {"criterion": "Tests", "points": 20},
                {"criterion": "Documentation", "points": 10},
            ],
        },
        {
            "title": "Boss Level 3 · Production readiness",
            "summary": "Harden and instrument the service you built, then present it.",
            "requirements": [
                "Add structured logging and request timing",
                "Remove an N+1 query and show the before/after",
                "Document the deployment and rollback plan",
                "Present the architecture and trade-offs in five minutes",
            ],
            "rubric": [
                {"criterion": "Performance evidence", "points": 30},
                {"criterion": "Observability", "points": 25},
                {"criterion": "Security review", "points": 25},
                {"criterion": "Presentation", "points": 20},
            ],
        },
    ],
    "frontend-development": [
        {
            "title": "Boss Level 1 · Responsive landing page",
            "summary": "Ship an accessible, responsive page from a written brief.",
            "requirements": [
                "Semantic HTML structure",
                "Mobile-first responsive layout",
                "Keyboard-accessible navigation",
                "Deployed preview link",
            ],
            "rubric": [
                {"criterion": "Layout and responsiveness", "points": 40},
                {"criterion": "Accessibility", "points": 30},
                {"criterion": "Code quality", "points": 30},
            ],
        },
        {
            "title": "Boss Level 2 · React dashboard",
            "summary": "Build a data dashboard with loading, empty and error states.",
            "requirements": [
                "Typed component props",
                "Fetch and render API data",
                "Handle loading, empty and error states",
                "Reusable chart or table component",
            ],
            "rubric": [
                {"criterion": "Component design", "points": 35},
                {"criterion": "State handling", "points": 35},
                {"criterion": "Polish", "points": 30},
            ],
        },
        {
            "title": "Boss Level 3 · Capstone interface",
            "summary": "Deliver a complete product interface and defend your decisions.",
            "requirements": [
                "End-to-end user flow",
                "Design system with tokens",
                "Performance budget met",
                "Five-minute walkthrough",
            ],
            "rubric": [
                {"criterion": "Product thinking", "points": 30},
                {"criterion": "Craft", "points": 40},
                {"criterion": "Presentation", "points": 30},
            ],
        },
    ],
    "data-analysis": [
        {
            "title": "Boss Level 1 · Dataset story",
            "summary": "Clean a messy dataset and present three defensible findings.",
            "requirements": [
                "Document every cleaning decision",
                "Three findings with supporting charts",
                "State the limits of the data",
            ],
            "rubric": [
                {"criterion": "Cleaning rigour", "points": 35},
                {"criterion": "Insight quality", "points": 40},
                {"criterion": "Communication", "points": 25},
            ],
        },
        {
            "title": "Boss Level 2 · SQL analysis pack",
            "summary": "Answer five business questions with SQL and document each query.",
            "requirements": [
                "Five questions, five queries",
                "Correct joins and aggregations",
                "Written interpretation per answer",
            ],
            "rubric": [
                {"criterion": "SQL correctness", "points": 50},
                {"criterion": "Interpretation", "points": 30},
                {"criterion": "Presentation", "points": 20},
            ],
        },
        {
            "title": "Boss Level 3 · Decision dashboard",
            "summary": "Build a dashboard a non-technical manager could actually use.",
            "requirements": [
                "Three decision-relevant metrics",
                "Refreshable data source",
                "Clear labelling and caveats",
            ],
            "rubric": [
                {"criterion": "Metric choice", "points": 40},
                {"criterion": "Usability", "points": 35},
                {"criterion": "Documentation", "points": 25},
            ],
        },
    ],
    "product-design": [
        {
            "title": "Boss Level 1 · Research readout",
            "summary": "Run five interviews and synthesise them into themes.",
            "requirements": [
                "Neutral interview script",
                "Five interview summaries",
                "Three themes with evidence",
            ],
            "rubric": [
                {"criterion": "Research quality", "points": 40},
                {"criterion": "Synthesis", "points": 40},
                {"criterion": "Presentation", "points": 20},
            ],
        },
        {
            "title": "Boss Level 2 · Prototype and test",
            "summary": "Prototype one flow and test it with three users.",
            "requirements": [
                "Clickable prototype",
                "Task-based test script",
                "Findings and design changes",
            ],
            "rubric": [
                {"criterion": "Prototype", "points": 35},
                {"criterion": "Testing rigour", "points": 40},
                {"criterion": "Iteration", "points": 25},
            ],
        },
        {
            "title": "Boss Level 3 · Design system",
            "summary": "Deliver a documented component library for a real product.",
            "requirements": [
                "Tokens for colour, type and spacing",
                "Eight documented components",
                "Accessibility notes",
            ],
            "rubric": [
                {"criterion": "System thinking", "points": 40},
                {"criterion": "Craft", "points": 35},
                {"criterion": "Documentation", "points": 25},
            ],
        },
    ],
    "cybersecurity": [
        {
            "title": "Boss Level 1 · Threat model",
            "summary": "Threat-model a small web application and prioritise the risks.",
            "requirements": [
                "Asset inventory",
                "Threat list with likelihood and impact",
                "Prioritised controls",
            ],
            "rubric": [
                {"criterion": "Threat coverage", "points": 40},
                {"criterion": "Prioritisation", "points": 35},
                {"criterion": "Write-up", "points": 25},
            ],
        },
        {
            "title": "Boss Level 2 · Hardening report",
            "summary": "Audit a deliberately vulnerable app and document your fixes.",
            "requirements": [
                "Reproduce three issues safely",
                "Explain impact and fix for each",
                "Verify each fix",
            ],
            "rubric": [
                {"criterion": "Findings", "points": 40},
                {"criterion": "Remediation", "points": 40},
                {"criterion": "Ethical handling", "points": 20},
            ],
        },
        {
            "title": "Boss Level 3 · Incident playbook",
            "summary": "Write and walk through an incident response playbook.",
            "requirements": [
                "Detection and triage steps",
                "Communication plan",
                "Post-incident review template",
            ],
            "rubric": [
                {"criterion": "Completeness", "points": 40},
                {"criterion": "Practicality", "points": 35},
                {"criterion": "Presentation", "points": 25},
            ],
        },
    ],
}


# --------------------------------------------------------------------------
# sample learners and progress
# --------------------------------------------------------------------------
SAMPLE_LEARNERS = [
    ("alisha@dilp.local", "Alisha Mwangi", 12_500),
    ("david@dilp.local", "David Otieno", 11_200),
    ("tunde@dilp.local", "Tunde Adeyemi", 10_800),
    ("blessing@dilp.local", "Blessing Wanjiru", 10_200),
    ("chioma@dilp.local", "Chioma Eze", 9_750),
]


def _track_lessons(db: Session, track_id: int) -> list[Lesson]:
    return list(
        db.scalars(
            select(Lesson)
            .join(Module, Module.id == Lesson.module_id)
            .join(Week, Week.id == Module.week_id)
            .join(Month, Month.id == Week.month_id)
            .where(Month.track_id == track_id, Lesson.is_published.is_(True))
            .order_by(Month.position, Week.position, Module.position, Lesson.position)
        ).all()
    )


def _seed_sample_progress(
    db: Session,
    user: User,
    track_id: int,
    *,
    completed_count: int,
    total_xp: int,
    streak_days: int,
) -> None:
    """Give a demonstration account a believable mid-programme state.

    Idempotent: completions are only written once, and cached XP/streak values
    are only ever raised, never reset.
    """
    already = db.scalar(
        select(func.count()).select_from(LessonCompletion).where(LessonCompletion.user_id == user.id)
    ) or 0
    lessons = _track_lessons(db, track_id)
    if already == 0:
        for lesson in lessons[:completed_count]:
            db.add(
                LessonCompletion(
                    user_id=user.id,
                    lesson_id=lesson.id,
                    score=100.0,
                    xp_awarded=lesson.xp_value,
                )
            )

    level = db.get(UserLevel, user.id)
    if level is None:
        db.add(UserLevel(user_id=user.id, total_xp=total_xp, level=total_xp // 500 + 1))
    elif level.total_xp < total_xp:
        level.total_xp = total_xp
        level.level = total_xp // 500 + 1

    today = datetime.now(UTC).date()
    streak = db.get(Streak, user.id)
    if streak is None:
        db.add(
            Streak(
                user_id=user.id,
                current_streak=streak_days,
                longest_streak=streak_days,
                last_learning_date=today,
            )
        )
    elif streak.current_streak < streak_days:
        streak.current_streak = streak_days
        streak.longest_streak = max(streak.longest_streak, streak_days)
        streak.last_learning_date = today

    for offset in range(streak_days):
        day = today - timedelta(days=offset)
        exists = db.scalar(
            select(LearningDay).where(LearningDay.user_id == user.id, LearningDay.day == day)
        )
        if exists is None:
            db.add(LearningDay(user_id=user.id, day=day, xp_earned=20, activities_completed=1))


def _seed_projects(db: Session, track: Track) -> None:
    """One boss-level brief per month, in the learner's own track."""
    presets = PROJECTS.get(track.slug) or PROJECTS["backend-development"]
    months = db.scalars(
        select(Month).where(Month.track_id == track.id).order_by(Month.position)
    ).all()
    now = datetime.now(UTC)

    for month in months:
        if db.scalar(select(Project).where(Project.month_id == month.id)) is not None:
            continue
        preset = presets[(month.position - 1) % len(presets)]
        deadline = now + timedelta(days=21 * month.position)
        db.add(
            Project(
                month_id=month.id,
                title=preset["title"],
                summary=preset["summary"],
                brief=(
                    f"{preset['summary']}\n\n"
                    "This is a sample boss-level brief prepared for the platform demonstration. "
                    "Your facilitator will confirm the official brief before the final Friday.\n\n"
                    "Submit a repository link, a short description of what you built and the trade-offs "
                    "you made. You may resubmit after feedback."
                ),
                requirements=preset["requirements"],
                objectives=preset["requirements"][:3],
                rubric=preset["rubric"],
                deadline=deadline,
                presentation_on=deadline - timedelta(days=2),
                pass_score=70,
                max_attempts=3,
                xp_reward=150,
                is_sample=True,
            )
        )


def _ensure_practice_library(db: Session, track: Track) -> None:
    """Add the mixed-question practice set to databases seeded before it existed."""
    title = "Practice · HTTP status codes"
    if db.scalar(select(Activity).where(Activity.title == title)) is not None:
        return

    lesson = db.scalar(
        select(Lesson)
        .join(Module, Module.id == Lesson.module_id)
        .join(Week, Week.id == Module.week_id)
        .join(Month, Month.id == Week.month_id)
        .where(Month.track_id == track.id, Lesson.title == "What happens when you open a URL")
        .order_by(Lesson.id)
    )
    if lesson is None:
        return

    quiz = Activity(
        kind=ACTIVITY_PRACTICE,
        title=title,
        description="Four quick checks on methods, status codes and payloads.",
        lesson_id=lesson.id,
        xp_value=15,
        pass_score=75,
        is_published=True,
    )
    db.add(quiz)
    db.flush()
    _mcq(db, quiz, 1, "A request creates a new resource. Which status code is the best fit?",
         ["200 OK", "201 Created", "204 No Content", "400 Bad Request"], 1,
         "201 Created says a new resource now exists; include a Location header.")
    _true_false(db, quiz, 2, "A GET request should change server state.", False,
                "GET is safe: repeating it must not change anything.")
    db.add(
        Question(
            activity_id=quiz.id,
            position=3,
            kind="fill_blank",
            prompt="Complete the sentence: a 4xx status code means the problem is on the ______ side.",
            points=1,
            explanation="4xx is a client error, 5xx is a server error.",
            payload={"blanks": ["client"], "hint": "One word, five letters."},
        )
    )
    db.add(
        Question(
            activity_id=quiz.id,
            position=4,
            kind="predict_output",
            prompt="What does this print?\n\n```python\nprint(len(\"DILP\"))\n```",
            points=1,
            explanation="len() counts characters, so the output is 4.",
            payload={"expected": "4", "hint": "Count the characters."},
        )
    )


def _sync_practice(db: Session) -> None:
    """Bring an older seeded exercise up to the current runner contract.

    The first version of the greeting exercise expected function calls; the
    practice runner feeds standard input. This rewrites that one exercise in
    place so existing databases behave like a fresh seed.
    """
    activity = db.scalar(
        select(Activity).where(Activity.title == "Practice · Build a greeting route")
    )
    if activity is None:
        return

    question = db.scalar(
        select(Question).where(Question.activity_id == activity.id, Question.kind == QUESTION_CODE)
    )
    if question is None:
        return

    tests = db.scalars(
        select(ExerciseTest).where(ExerciseTest.question_id == question.id)
    ).all()
    if tests and all(test.stdin is not None for test in tests):
        return

    for test in tests:
        db.delete(test)
    db.flush()

    question.prompt = (
        "Write `greet(name)` that returns `Welcome to DILP, <name>!`.\n\n"
        "The program reads a name from standard input and prints the greeting. "
        "Two tests run your code: one visible, one hidden."
    )
    question.payload = {
        "starter_code": "def greet(name):\n    # your code here\n    return \"\"\n\nname = input().strip()\nprint(greet(name))",
        "language": "python",
        "hint": 'Return an f-string: f"Welcome to DILP, {name}!"',
        "runtime": "subprocess",
    }
    activity.config = {"editor": "python", "runtime": "subprocess"}
    db.flush()
    for index, (stdin, expected) in enumerate(
        [("Amina", "Welcome to DILP, Amina!"), ("Cedars", "Welcome to DILP, Cedars!")], start=1
    ):
        db.add(
            ExerciseTest(
                question_id=question.id,
                position=index,
                stdin=stdin,
                expected_stdout=expected,
                is_hidden=index > 1,
                points=1,
            )
        )


# --------------------------------------------------------------------------
# main
# --------------------------------------------------------------------------
def seed(db: Session) -> dict[str, int]:
    counts = {"roles": 0, "tracks": 0, "months": 0, "lessons": 0, "users": 0}

    for key, name, description in ROLES:
        _get_or_create_role(db, key, name, description)
        counts["roles"] += 1

    for setting_key, value, description in SETTINGS:
        if db.scalar(select(PlatformSetting).where(PlatformSetting.key == setting_key)) is None:
            db.add(PlatformSetting(key=setting_key, value=value, description=description))

    for code, name, description, icon, criteria, value, xp in ACHIEVEMENTS:
        if db.scalar(select(Achievement).where(Achievement.code == code)) is None:
            db.add(Achievement(code=code, name=name, description=description, icon=icon,
                               criteria_type=criteria, criteria_value=value, xp_reward=xp))

    for code, title, description, metric, target, xp in QUESTS:
        if db.scalar(select(Quest).where(Quest.code == code)) is None:
            db.add(Quest(code=code, title=title, description=description, metric=metric, target=target, xp_reward=xp))

    db.flush()

    track_models: dict[str, Track] = {}
    for data in TRACKS:
        track = db.scalar(select(Track).where(Track.slug == data["slug"]))
        if track is None:
            track = Track(**data, is_sample=True, is_active=True)
            db.add(track)
            db.flush()
            counts["tracks"] += 1
        track_models[data["slug"]] = track

    backend = track_models["backend-development"]
    if db.scalar(select(Month).where(Month.track_id == backend.id)) is None:
        _backend_curriculum(db, backend)
        db.flush()
        counts["months"] = 3

    if db.scalar(select(Month).where(Month.track_id == track_models["frontend-development"].id)) is None:
        _other_track_content(db, track_models["frontend-development"],
                             "Month 1 · Foundation", "Week 1 · Structure and style",
                             "Semantic HTML and the box model",
                             ["Structure a page with semantic elements", "Explain the box model", "Use flexbox for layout"])
    if db.scalar(select(Month).where(Month.track_id == track_models["data-analysis"].id)) is None:
        _other_track_content(db, track_models["data-analysis"],
                             "Month 1 · Foundation", "Week 1 · Asking questions of data",
                             "From question to dataset",
                             ["Turn a business question into a measurable one", "Inspect a dataset responsibly", "Summarise with mean, median and spread"])
    if db.scalar(select(Month).where(Month.track_id == track_models["product-design"].id)) is None:
        _other_track_content(db, track_models["product-design"],
                             "Month 1 · Foundation", "Week 1 · Understanding users",
                             "Interviewing without leading",
                             ["Write a neutral interview script", "Separate observation from opinion", "Synthesise findings into themes"])
    if db.scalar(select(Month).where(Month.track_id == track_models["cybersecurity"].id)) is None:
        _other_track_content(db, track_models["cybersecurity"],
                             "Month 1 · Foundation", "Week 1 · Thinking in threats",
                             "Assets, threats and controls",
                             ["List assets and who cares about them", "Name realistic threats", "Match controls to risk"])

    for track in track_models.values():
        _seed_projects(db, track)
    _sync_practice(db)
    _ensure_practice_library(db, backend)

    counts["lessons"] = db.scalar(select(func.count()).select_from(Lesson)) or 0

    # --- demo accounts ---------------------------------------------------
    demo_users = [
        ("admin@dilp.local", "Platform Administrator", ROLE_ADMIN),
        ("facilitator@dilp.local", "Sample Facilitator", ROLE_FACILITATOR),
        ("learner@dilp.local", "Sample Learner", ROLE_LEARNER),
    ]
    for email, name, role_key in demo_users:
        if db.scalar(select(User).where(User.email == email)) is None:
            user = User(
                email=email,
                full_name=name,
                password_hash=hash_password(DEMO_PASSWORD),
                is_sample=True,
                headline="Demonstration account",
            )
            role = db.scalar(select(Role).where(Role.key == role_key))
            if role is not None:
                user.roles.append(role)
            db.add(user)
            counts["users"] += 1

    # --- sample learners that populate the leaderboard --------------------
    learner_role = db.scalar(select(Role).where(Role.key == ROLE_LEARNER))
    for email, name, total_xp in SAMPLE_LEARNERS:
        if db.scalar(select(User).where(User.email == email)) is not None:
            continue
        sample = User(
            email=email,
            full_name=name,
            password_hash=hash_password(DEMO_PASSWORD),
            is_sample=True,
            headline="Sample learner",
            selected_track_id=backend.id,
            track_selected_at=datetime.now(UTC),
        )
        if learner_role is not None:
            sample.roles.append(learner_role)
        db.add(sample)
        db.flush()
        db.add(UserLevel(user_id=sample.id, total_xp=total_xp, level=total_xp // 500 + 1))
        db.add(Streak(user_id=sample.id, current_streak=4, longest_streak=11))
        counts["users"] += 1

    # --- the demo learner has a real, mid-programme path ------------------
    demo_learner = db.scalar(select(User).where(User.email == "learner@dilp.local"))
    if demo_learner is not None:
        if demo_learner.selected_track_id is None:
            demo_learner.selected_track_id = backend.id
            demo_learner.track_selected_at = datetime.now(UTC)
        _seed_sample_progress(
            db,
            demo_learner,
            backend.id,
            completed_count=3,
            total_xp=8_900,
            streak_days=7,
        )
        # Badges the demo learner has genuinely earned from the facts above.
        for code in ("first_lesson", "streak_7"):
            achievement = db.scalar(select(Achievement).where(Achievement.code == code))
            if achievement is None:
                continue
            already = db.scalar(
                select(UserAchievement).where(
                    UserAchievement.user_id == demo_learner.id,
                    UserAchievement.achievement_id == achievement.id,
                )
            )
            if already is None:
                db.add(
                    UserAchievement(
                        user_id=demo_learner.id,
                        achievement_id=achievement.id,
                        unlocked_at=datetime.now(UTC),
                    )
                )

    # --- a submission waiting in the facilitator queue ---------------------
    sample_submitter = db.scalar(select(User).where(User.email == "alisha@dilp.local"))
    first_project = db.scalar(select(Project).order_by(Project.id))
    if sample_submitter is not None and first_project is not None:
        exists = db.scalar(
            select(Submission).where(
                Submission.user_id == sample_submitter.id,
                Submission.project_id == first_project.id,
            )
        )
        if exists is None:
            db.add(
                Submission(
                    user_id=sample_submitter.id,
                    project_id=first_project.id,
                    attempt_no=1,
                    github_url="https://github.com/example/dilp-task-api",
                    description=(
                        "Sample submission for the demonstration: a FastAPI task service with "
                        "PostgreSQL persistence, Pydantic validation and a README."
                    ),
                    status="submitted",
                    submitted_at=datetime.now(UTC) - timedelta(days=2),
                )
            )

    # --- cohort ----------------------------------------------------------
    cohort = db.scalar(select(Cohort).where(Cohort.join_code == "DILP-2026"))
    if cohort is None:
        db.add(Cohort(
            name="DILP Cohort 1 (Sample)",
            join_code="DILP-2026",
            track_id=backend.id,
            description="Demonstration cohort. Not a real DILP intake.",
            is_sample=True,
            starts_on=datetime.now(UTC).date(),
        ))

    # --- certificate requirements ---------------------------------------
    for track in track_models.values():
        if db.scalar(select(CertificateRequirement).where(CertificateRequirement.track_id == track.id)) is None:
            db.add_all([
                CertificateRequirement(track_id=track.id, kind="lessons_completed", threshold=90,
                                       description="At least 90% of published lessons completed", position=1),
                CertificateRequirement(track_id=track.id, kind="assessments_passed", threshold=100,
                                       description="Every weekly assessment passed", position=2),
                CertificateRequirement(track_id=track.id, kind="boss_levels_passed", threshold=3,
                                       description="All three monthly boss levels passed", position=3),
            ])

    db.commit()
    return counts


def main() -> None:
    with SessionLocal() as db:
        counts = seed(db)
    print("Seed complete:", counts)
    print(f"Demo accounts use the password: {DEMO_PASSWORD}")
    print("  admin@dilp.local · facilitator@dilp.local · learner@dilp.local")


if __name__ == "__main__":
    main()
