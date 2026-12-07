"""Import every model so ``Base.metadata`` is complete for Alembic."""

from app.models.assessment import (
    Assessment,
    Project,
    Review,
    Submission,
    SubmissionFile,
)
from app.models.certificate import Certificate, CertificateRequirement
from app.models.cohort import Cohort, Enrollment
from app.models.curriculum import (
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
    QuestProgress,
    Streak,
    UserAchievement,
    UserLevel,
    XpTransaction,
)
from app.models.progress import ActivityAttempt, AttemptAnswer, LessonCompletion, LessonProgress
from app.models.system import Notification, PasswordResetToken, PlatformSetting
from app.models.user import Role, User, user_roles

__all__ = [
    "Achievement",
    "Activity",
    "ActivityAttempt",
    "Assessment",
    "AttemptAnswer",
    "Certificate",
    "CertificateRequirement",
    "Cohort",
    "Enrollment",
    "ExerciseTest",
    "LearningDay",
    "Lesson",
    "LessonCompletion",
    "LessonProgress",
    "LessonSection",
    "Module",
    "Month",
    "Notification",
    "PasswordResetToken",
    "PlatformSetting",
    "Project",
    "Quest",
    "QuestProgress",
    "Question",
    "QuestionOption",
    "Review",
    "Role",
    "Streak",
    "Submission",
    "SubmissionFile",
    "Track",
    "User",
    "UserAchievement",
    "UserLevel",
    "Week",
    "XpTransaction",
    "user_roles",
]
