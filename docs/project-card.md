# DILP Learning Platform — project card

**One line:** A gamified learning platform that puts the Digital Innovation and Leadership Program online — five tracks, twelve weeks each, with XP, streaks, boss levels and certificates.

## What it is

DILP is taught face to face by Cedars Productivity Centre. This project turns it into a web app: learners pick a track, work through weekly lessons and practice, sit a weekly assessment, build a monthly boss-level project, and graduate with a certificate. Facilitators review submissions and admins manage the platform.

Sample curriculum, built as a student capstone project. Not an official DILP product.

## Stack

| Layer | Tools |
|---|---|
| Frontend | React 18, TypeScript, Vite 6, React Router 7, Framer Motion, Lucide icons |
| Styling | Hand-written CSS on a design-token system (colour, type, spacing, motion) |
| Backend | Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2 |
| Database | PostgreSQL, 36 tables, Alembic migrations |
| Auth | Argon2id password hashing, JWT access and refresh tokens, role based access |
| Practice | Pyodide runs Python in the browser, then tests run on the server |
| Files | jsPDF for generated certificates |
| Deploy | Render (Postgres, Python web service, static site), plus a single-image Dockerfile |

## Design

- **Brand palette:** deep blue `#0846A0`, navy `#071F43` and gold `#FFC94A`, taken from the supplied DILP and Cedars logos.
- **Type:** Nunito, 400 to 900, with a clear size scale.
- **Tokens first:** every colour, radius, shadow and easing curve is a CSS variable, so screens stay consistent.
- **Raised buttons:** a thick bottom edge that compresses on press, so actions feel physical.
- **Soft surfaces:** pale blue, peach, mint and yellow cards keep long lesson pages calm.
- **Motion with purpose:** page and card transitions explain where things came from, and respect reduced motion.
- **Encouraging, not childish:** a mascot and animated avatars carry the gamification without taking over the work.

## Inspirations

- **Duolingo** — streaks, XP, daily quests, badges and the raised-button feel that make a habit stick.
- **Duolingo and Codecademy practice loops** — short exercises with instant checks instead of long readings.
- **The DILP programme itself** — Learn, Practise, Build, Submit, Feedback, Progress. The app follows that order, so the online version matches how the cohort already works.
- **Cedars brand book and logos** — colours, wordmark and the calm, professional tone.
- **Common LMS patterns** — a sidebar with learning path, week and lesson views, and a dashboard that answers "what next?".

## By the numbers

- 5 tracks, 12 weeks each, 3 months per programme
- 36 database tables and 7 practice exercise types
- 1 API, 2 deploy options (split services or one container)
