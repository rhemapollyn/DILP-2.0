"""Practice Centre: activities, grading and sandboxed code exercises.

Correct answers never leave the server. The question payload is sanitised
before it is sent, grading happens here, and code runs through
:mod:`app.services.code_runner` in a separate interpreter.
"""

from __future__ import annotations

import re
from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.errors import ConflictError, ForbiddenError, NotFoundError, ValidationFailedError
from app.models.curriculum import (
    ACTIVITY_CHALLENGE,
    ACTIVITY_PRACTICE,
    ACTIVITY_WEEKLY_ASSESSMENT,
    QUESTION_CODE,
    QUESTION_FILL_BLANK,
    QUESTION_MATCH,
    QUESTION_MCQ,
    QUESTION_PREDICT_OUTPUT,
    QUESTION_SCENARIO,
    QUESTION_TRUE_FALSE,
    Activity,
    ExerciseTest,
    Lesson,
    Module,
    Month,
    Question,
    QuestionOption,
    Week,
)
from app.models.gamification import XpTransaction
from app.models.system import Notification
from app.models.progress import ActivityAttempt, AttemptAnswer
from app.models.user import User
from app.schemas.learning import (
    OptionRead,
    PracticeDetail,
    PracticeSummary,
    QuestionRead,
    QuestionResult,
    RunResult,
    RunTestResult,
    SubmitResult,
)
from app.services import code_runner, gamification_service

PRACTICE_KINDS = (ACTIVITY_PRACTICE, ACTIVITY_CHALLENGE, ACTIVITY_WEEKLY_ASSESSMENT)

# Keys that must never reach the browser.
_SECRET_KEYS = {"answer", "correct", "solution", "expected", "expected_stdout"}


def _sanitise(payload: dict | None) -> dict:
    return {key: value for key, value in (payload or {}).items() if key not in _SECRET_KEYS}


def _activity_track_id(db: Session, activity: Activity) -> int | None:
    if activity.lesson_id is not None:
        lesson = db.get(Lesson, activity.lesson_id)
        if lesson is None:
            return None
        module = db.get(Module, lesson.module_id)
        week = db.get(Week, module.week_id) if module else None
        month = db.get(Month, week.month_id) if week else None
        return month.track_id if month else None
    if activity.week_id is not None:
        week = db.get(Week, activity.week_id)
        month = db.get(Month, week.month_id) if week else None
        return month.track_id if month else None
    if activity.month_id is not None:
        month = db.get(Month, activity.month_id)
        return month.track_id if month else None
    return None


def _lesson_title(db: Session, activity: Activity) -> tuple[str, int | None]:
    if activity.lesson_id is None:
        return ("Weekly challenge", None)
    lesson = db.get(Lesson, activity.lesson_id)
    return (lesson.title if lesson else "Lesson", lesson.id if lesson else None)


def _attempts(db: Session, user_id: int, activity_id: int) -> list[ActivityAttempt]:
    return list(
        db.scalars(
            select(ActivityAttempt)
            .where(ActivityAttempt.user_id == user_id, ActivityAttempt.activity_id == activity_id)
            .order_by(ActivityAttempt.attempt_no)
        ).all()
    )


def _summarise(db: Session, user: User, activity: Activity) -> PracticeSummary:
    attempts = _attempts(db, user.id, activity.id)
    passed_attempts = [attempt for attempt in attempts if attempt.passed]
    question_count = int(
        db.scalar(
            select(func.count()).select_from(Question).where(Question.activity_id == activity.id)
        )
        or 0
    )
    lesson_title, lesson_id = _lesson_title(db, activity)
    return PracticeSummary(
        id=activity.id,
        kind=activity.kind,
        title=activity.title,
        description=activity.description,
        lesson_title=lesson_title,
        lesson_id=lesson_id,
        xp_value=activity.xp_value,
        pass_score=int(activity.pass_score or 70),
        question_count=question_count,
        attempts_used=len(attempts),
        passed=bool(passed_attempts),
        best_score=max((attempt.score or 0) for attempt in passed_attempts) if passed_attempts else None,
    )


def list_practice(db: Session, user: User) -> list[PracticeSummary]:
    if user.selected_track_id is None:
        return []

    activities = db.scalars(
        select(Activity)
        .where(Activity.kind.in_(PRACTICE_KINDS), Activity.is_published.is_(True))
        .order_by(Activity.id)
    ).all()

    rows = [
        _summarise(db, user, activity)
        for activity in activities
        if _activity_track_id(db, activity) == user.selected_track_id
    ]
    return rows


def get_activity(db: Session, user: User, activity_id: int) -> PracticeDetail:
    activity = db.get(Activity, activity_id)
    if activity is None or not activity.is_published:
        raise NotFoundError("That activity does not exist.", code="activity_not_found")
    if _activity_track_id(db, activity) != user.selected_track_id:
        raise ForbiddenError("That activity belongs to a different track.", code="wrong_track")

    questions = db.scalars(
        select(Question).where(Question.activity_id == activity.id).order_by(Question.position)
    ).all()

    read_questions: list[QuestionRead] = []
    for question in questions:
        options = db.scalars(
            select(QuestionOption)
            .where(QuestionOption.question_id == question.id)
            .order_by(QuestionOption.position)
        ).all()
        visible_tests: list[dict] = []
        if question.kind == QUESTION_CODE:
            tests = db.scalars(
                select(ExerciseTest)
                .where(ExerciseTest.question_id == question.id)
                .order_by(ExerciseTest.position)
            ).all()
            visible_tests = [
                {
                    "test_id": test.id,
                    "stdin": test.stdin,
                    "label": f"Test {index}",
                }
                for index, test in enumerate(
                    [test for test in tests if not test.is_hidden], start=1
                )
            ]
        read_questions.append(
            QuestionRead(
                id=question.id,
                position=question.position,
                kind=question.kind,
                prompt=question.prompt,
                points=question.points,
                options=[OptionRead(id=option.id, label=option.label) for option in options],
                payload=_sanitise(question.payload),
                tests=visible_tests,
            )
        )

    summary = _summarise(db, user, activity)
    return PracticeDetail(
        **summary.model_dump(),
        instructions=activity.instructions,
        max_attempts=activity.max_attempts,
        questions=read_questions,
    )


def _normalise_text(value: str) -> str:
    return re.sub(r"\s+", " ", value.strip().lower())


def _grade_choice(db: Session, question: Question, value) -> tuple[bool, dict]:
    correct_ids = [
        option.id
        for option in db.scalars(
            select(QuestionOption).where(
                QuestionOption.question_id == question.id, QuestionOption.is_correct.is_(True)
            )
        ).all()
    ]
    if isinstance(value, bool):
        chosen_label = "True" if value else "False"
        selected = db.scalar(
            select(QuestionOption).where(
                QuestionOption.question_id == question.id, QuestionOption.label == chosen_label
            )
        )
        chosen_id = selected.id if selected else None
    elif isinstance(value, int):
        chosen_id = value
    elif isinstance(value, str) and value.isdigit():
        chosen_id = int(value)
    elif isinstance(value, str):
        selected = db.scalar(
            select(QuestionOption).where(
                QuestionOption.question_id == question.id, QuestionOption.label == value
            )
        )
        chosen_id = selected.id if selected else None
    else:
        chosen_id = None
    return chosen_id in correct_ids, {"chosen": chosen_id}


def _expected_blank(question: Question) -> list[str]:
    payload = question.payload or {}
    blanks = payload.get("blanks") or payload.get("answers") or []
    if isinstance(blanks, str):
        return [blanks]
    return [str(item) for item in blanks]


def _grade_blank(question: Question, value) -> tuple[bool, dict]:
    expected = _expected_blank(question)
    given = value if isinstance(value, list) else [value]
    given_text = [_normalise_text(str(item or "")) for item in given]
    expected_text = [_normalise_text(item) for item in expected]
    if not expected_text:
        return False, {"expected": []}
    correct = len(given_text) >= len(expected_text) and all(
        expected_text[index] == given_text[index] for index in range(len(expected_text))
    )
    return correct, {"expected": expected}


def _grade_text(question: Question, value) -> tuple[bool, dict]:
    payload = question.payload or {}
    expected = payload.get("expected") or payload.get("answer") or ""
    given = _normalise_text(str(value or ""))
    correct = bool(given) and _normalise_text(str(expected)) in given
    return correct, {"expected": expected}


def _grade_match(question: Question, value) -> tuple[bool, dict]:
    pairs = (question.payload or {}).get("pairs", [])
    expected = {str(pair.get("left")): str(pair.get("right")) for pair in pairs}
    given = value if isinstance(value, dict) else {}
    correct = bool(expected) and all(
        _normalise_text(str(given.get(left, ""))) == _normalise_text(right)
        for left, right in expected.items()
    )
    return correct, {"expected": expected}


def _grade_code(db: Session, question: Question, value) -> tuple[bool, dict]:
    code = str(value or "")
    tests = db.scalars(
        select(ExerciseTest)
        .where(ExerciseTest.question_id == question.id)
        .order_by(ExerciseTest.position)
    ).all()
    if not tests:
        return False, {"error": "This exercise has no tests configured."}

    results, all_passed, fatal = code_runner.run_tests(
        code,
        [(test.id, test.stdin, test.expected_stdout, test.is_hidden) for test in tests],
    )
    visible = [item for item in results if not item["hidden"]]
    return all_passed, {
        "tests": visible,
        "passed": sum(1 for item in results if item["passed"]),
        "total": len(results),
        "error": fatal,
    }


def _grade(db: Session, question: Question, value) -> tuple[bool, dict]:
    if question.kind in (QUESTION_MCQ, QUESTION_TRUE_FALSE):
        return _grade_choice(db, question, value)
    if question.kind == QUESTION_FILL_BLANK:
        return _grade_blank(question, value)
    if question.kind in (QUESTION_PREDICT_OUTPUT, QUESTION_SCENARIO):
        return _grade_text(question, value)
    if question.kind == QUESTION_MATCH:
        return _grade_match(question, value)
    if question.kind == QUESTION_CODE:
        return _grade_code(db, question, value)
    return False, {}


def submit(
    db: Session, user: User, activity_id: int, answers: list
) -> SubmitResult:
    activity = db.get(Activity, activity_id)
    if activity is None or not activity.is_published:
        raise NotFoundError("That activity does not exist.", code="activity_not_found")
    if _activity_track_id(db, activity) != user.selected_track_id:
        raise ForbiddenError("That activity belongs to a different track.", code="wrong_track")

    questions = db.scalars(
        select(Question).where(Question.activity_id == activity.id).order_by(Question.position)
    ).all()
    if not questions:
        raise ValidationFailedError("This activity has no questions yet.", code="empty_activity")

    attempts = _attempts(db, user.id, activity.id)
    if activity.max_attempts and len(attempts) >= activity.max_attempts:
        raise ConflictError(
            "You have used every attempt for this activity.", code="attempts_exhausted"
        )

    answers_by_question = {answer.question_id: answer.value for answer in answers}
    results: list[QuestionResult] = []
    earned = 0.0
    total_points = 0

    for question in questions:
        total_points += question.points
        value = answers_by_question.get(question.id)
        correct, detail = _grade(db, question, value)
        points = float(question.points) if correct else 0.0
        earned += points
        results.append(
            QuestionResult(
                question_id=question.id,
                correct=correct,
                points_awarded=points,
                explanation=question.explanation,
                expected=detail.get("expected"),
                actual=detail.get("tests") or detail.get("chosen") or detail.get("error"),
            )
        )

    score = round(100 * earned / total_points, 1) if total_points else 0.0
    pass_score = activity.pass_score or 70
    passed = score >= pass_score
    attempt_no = len(attempts) + 1

    previous_total = int(
        db.scalar(
            select(func.coalesce(func.sum(XpTransaction.amount), 0)).where(
                XpTransaction.user_id == user.id
            )
        )
        or 0
    )

    attempt = ActivityAttempt(
        user_id=user.id,
        activity_id=activity.id,
        attempt_no=attempt_no,
        status="graded",
        score=score,
        max_score=float(total_points),
        passed=passed,
        submitted_at=datetime.now(UTC),
    )
    db.add(attempt)
    db.flush()

    for question, result in zip(questions, results, strict=False):
        db.add(
            AttemptAnswer(
                attempt_id=attempt.id,
                question_id=question.id,
                response={"value": answers_by_question.get(question.id)},
                is_correct=result.correct,
                points_awarded=result.points_awarded,
                feedback=(result.explanation or "")[:500] or None,
            )
        )

    xp_awarded = 0
    first_pass = passed and not any(item.passed for item in attempts)
    if first_pass:
        if gamification_service.award_xp(
            db,
            user.id,
            activity.xp_value,
            "activity_passed",
            "activity",
            activity.id,
            activity.title,
        ):
            xp_awarded = activity.xp_value

    total_xp, level = gamification_service.refresh_level(db, user.id)
    achievements = gamification_service.unlock_achievements(db, user)

    if passed:
        db.add(
            Notification(
                user_id=user.id,
                title=f"Practice passed · {activity.title}",
                body=f"Score {score}%." + (f" +{xp_awarded} XP." if xp_awarded else ""),
                kind="practice",
                link=f"/practice/{activity.id}",
            )
        )

    db.commit()

    return SubmitResult(
        activity_id=activity.id,
        score=score,
        passed=passed,
        xp_awarded=xp_awarded,
        correct_count=sum(1 for result in results if result.correct),
        question_count=len(questions),
        attempt_no=attempt_no,
        total_xp=total_xp,
        level=level,
        level_up=total_xp // gamification_service.XP_PER_LEVEL
        > previous_total // gamification_service.XP_PER_LEVEL,
        achievements=[a.name for a in achievements],
        results=results,
    )


def run(db: Session, user: User, activity_id: int, code: str) -> RunResult:
    activity = db.get(Activity, activity_id)
    if activity is None or not activity.is_published:
        raise NotFoundError("That activity does not exist.", code="activity_not_found")
    if _activity_track_id(db, activity) != user.selected_track_id:
        raise ForbiddenError("That activity belongs to a different track.", code="wrong_track")

    question = db.scalar(
        select(Question).where(Question.activity_id == activity.id, Question.kind == QUESTION_CODE)
    )
    if question is None:
        raise NotFoundError("This activity has no code exercise.", code="no_code_exercise")

    tests = db.scalars(
        select(ExerciseTest)
        .where(ExerciseTest.question_id == question.id)
        .order_by(ExerciseTest.position)
    ).all()

    rejection = code_runner.validate_code(code)
    if rejection is not None:
        return RunResult(
            ok=False, stdout="", stderr="", duration_ms=0, error=rejection, tests=[]
        )

    results, all_passed, fatal = code_runner.run_tests(
        code,
        [(test.id, test.stdin, test.expected_stdout, test.is_hidden) for test in tests],
    )
    first = code_runner.run_code(code, tests[0].stdin if tests else None)

    return RunResult(
        ok=first.ok,
        stdout=first.stdout,
        stderr=first.stderr,
        duration_ms=first.duration_ms,
        error=fatal,
        tests=[
            RunTestResult(
                test_id=item["test_id"],
                passed=item["passed"],
                hidden=item["hidden"],
                expected=item["expected"],
                actual=item["actual"],
                error=item["error"],
            )
            for item in results
        ],
    )
