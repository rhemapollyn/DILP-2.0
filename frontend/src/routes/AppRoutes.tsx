import { Route, Routes } from "react-router-dom";

import LearnerLayout from "../layouts/LearnerLayout";
import PublicLayout from "../layouts/PublicLayout";
import AchievementsPage from "../pages/learner/AchievementsPage";
import AssessmentRunnerPage from "../pages/learner/AssessmentRunnerPage";
import AssessmentsPage from "../pages/learner/AssessmentsPage";
import BossLevelPage from "../pages/learner/BossLevelPage";
import BossPage from "../pages/learner/BossPage";
import DashboardPage from "../pages/learner/DashboardPage";
import GraduationPage from "../pages/learner/GraduationPage";
import LeaderboardPage from "../pages/learner/LeaderboardPage";
import LeadershipPage from "../pages/learner/LeadershipPage";
import LearnPage from "../pages/learner/LearnPage";
import LessonPage from "../pages/learner/LessonPage";
import MyTrackPage from "../pages/learner/MyTrackPage";
import PracticeActivityPage from "../pages/learner/PracticeActivityPage";
import PracticePage from "../pages/learner/PracticePage";
import ProfilePage from "../pages/learner/ProfilePage";
import ProjectDetailPage from "../pages/learner/ProjectDetailPage";
import ProjectsPage from "../pages/learner/ProjectsPage";
import QuestsPage from "../pages/learner/QuestsPage";
import ResourcesPage from "../pages/learner/ResourcesPage";
import StorePage from "../pages/learner/StorePage";
import WeekPage from "../pages/learner/WeekPage";
import ChooseTrackPage from "../pages/public/ChooseTrackPage";
import LandingPage from "../pages/public/LandingPage";
import LoginPage from "../pages/public/LoginPage";
import NotFoundPage from "../pages/public/NotFoundPage";
import SignupPage from "../pages/public/SignupPage";
import RequireAuth from "./RequireAuth";
import RequireAdmin from "./RequireAdmin";
import AdminDashboardPage from "../pages/admin/AdminDashboardPage";
import AdminLoginPage from "../pages/admin/AdminLoginPage";

/**
 * Route table. The public site and the learner app are separate layouts:
 * public screens keep the marketing chrome, learner screens use the sidebar
 * shell. Every learner route is private — without a session it returns to the
 * splash page.
 */
export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route
        path="/admin/dashboard"
        element={
          <RequireAdmin>
            <AdminDashboardPage />
          </RequireAdmin>
        }
      />

      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/choose-track" element={<ChooseTrackPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route
        element={
          <RequireAuth>
            <LearnerLayout />
          </RequireAuth>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/learn" element={<LearnPage />} />
        <Route path="/learn/week/:weekNumber" element={<WeekPage />} />
        <Route path="/learn/lesson/:lessonId" element={<LessonPage />} />
        <Route path="/practice" element={<PracticePage />} />
        <Route path="/practice/:activityId" element={<PracticeActivityPage />} />
        <Route path="/assessments" element={<AssessmentsPage />} />
        <Route path="/assessments/:weekNumber" element={<AssessmentRunnerPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/projects/:projectId" element={<ProjectDetailPage />} />
        <Route path="/boss" element={<BossPage />} />
        <Route path="/boss/:month" element={<BossLevelPage />} />
        <Route path="/achievements" element={<AchievementsPage />} />
        <Route path="/quests" element={<QuestsPage />} />
        <Route path="/leadership" element={<LeadershipPage />} />
        <Route path="/leaderboards" element={<LeaderboardPage />} />
        <Route path="/resources" element={<ResourcesPage />} />
        <Route path="/store" element={<StorePage />} />
        <Route path="/graduation" element={<GraduationPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/my-track" element={<MyTrackPage />} />
      </Route>
    </Routes>
  );
}
