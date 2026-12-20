import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import { lazy, Suspense } from "react";
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
} from "react-router-dom";

import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { SuspenseLoader } from "./components/SuspenseLoader";
import { ChatbotWidget } from "./components/chatbot/ChatbotWidget";

const Home = lazy(() =>
  import("./pages/home").then((m) => ({ default: m.Home })),
);
const SignIn = lazy(() => import("./pages/signin"));
const ForgotPasswordPage = lazy(() => import("./pages/ForgotPasswordPage"));
const CategoriesPage = lazy(() =>
  import("./pages/category").then((m) => ({ default: m.CategoriesPage })),
);
const CoursesPage = lazy(() =>
  import("./pages/course").then((m) => ({ default: m.CoursesPage })),
);
const CourseDetailPage = lazy(() =>
  import("./pages/CourseDetailPage").then((m) => ({
    default: m.CourseDetailPage,
  })),
);
const PackagesPage = lazy(() =>
  import("./pages/PackagesPage").then((m) => ({
    default: m.PackagesPage,
  })),
);
const PackageDetailPage = lazy(() =>
  import("./pages/PackageDetailPage").then((m) => ({
    default: m.PackageDetailPage,
  })),
);

// Student Layout & Pages
const StudentLayout = lazy(() =>
  import("./layouts/StudentLayout").then((m) => ({ default: m.StudentLayout })),
);
const StudentDashboardPage = lazy(() =>
  import("./pages/student/StudentDashboardPage").then((m) => ({
    default: m.StudentDashboardPage,
  })),
);
const StudentCoursePlayerPage = lazy(() =>
  import("./pages/student/StudentCoursePlayerPage").then((m) => ({
    default: m.StudentCoursePlayerPage,
  })),
);
const StudentInterviewPage = lazy(() =>
  import("./pages/student/StudentInterviewPage").then((m) => ({
    default: m.StudentInterviewPage,
  })),
);

// Teacher Layout & Pages
const TeacherLayout = lazy(() =>
  import("./layouts/TeacherLayout").then((m) => ({ default: m.TeacherLayout })),
);
const TeacherDashboardPage = lazy(() =>
  import("./pages/teacher/TeacherDashboardPage").then((m) => ({
    default: m.TeacherDashboardPage,
  })),
);

// Admin Section
const AdminHome = lazy(() => import("./pages/admin/home"));
const AdminCategoriesPage = lazy(
  () => import("./pages/admin/AdminCategoriesPage"),
);
const AdminCoursesPage = lazy(() => import("./pages/admin/AdminCoursesPage"));
const AdminAnnouncementsPage = lazy(
  () => import("./pages/admin/AdminAnnouncementsPage"),
);
const AdminFeedbackPage = lazy(() => import("./pages/admin/AdminFeedbackPage"));
const AdminFinancialAidPage = lazy(
  () => import("./pages/admin/AdminFinancialAidPage"),
);
const AdminDiscountsPage = lazy(
  () => import("./pages/admin/AdminDiscountsPage"),
);
const AdminInstructorsPage = lazy(() =>
  import("./pages/admin/AdminInstructorsPage").then((m) => ({
    default: m.AdminInstructorsPage,
  })),
);
const AdminUsersPage = lazy(() =>
  import("./pages/admin/AdminUsersPage").then((m) => ({
    default: m.AdminUsersPage,
  })),
);
const AdminLayout = lazy(() =>
  import("./layouts/AdminLayout").then((m) => ({ default: m.AdminLayout })),
);
const AdminEnrollmentsPage = lazy(() =>
  import("./pages/admin/AdminEnrollmentsPage").then((m) => ({
    default: m.AdminEnrollmentsPage,
  })),
);
const AdminLessonsPage = lazy(() =>
  import("./pages/admin/AdminLessonsPage").then((m) => ({
    default: m.AdminLessonsPage,
  })),
);
const AdminLessonProgressPage = lazy(() =>
  import("./pages/admin/AdminLessonProgressPage").then((m) => ({
    default: m.AdminLessonProgressPage,
  })),
);
const AdminEnrollmentRequestsPage = lazy(() =>
  import("./pages/admin/AdminEnrollmentRequestsPage").then((m) => ({
    default: m.AdminEnrollmentRequestsPage,
  })),
);
const AdminPackagesPage = lazy(() =>
  import("./pages/admin/AdminPackagesPage").then((m) => ({
    default: m.AdminPackagesPage,
  })),
);

const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

function PublicLayout() {
  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar />
      <main className="flex-grow-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<SuspenseLoader />}>
        <Routes>
          {/* General / Public Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/signin" element={<SignIn />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/courses" element={<CoursesPage />} />
            <Route path="/courses/:id" element={<CourseDetailPage />} />
            <Route path="/packages" element={<PackagesPage />} />
            <Route path="/packages/:id" element={<PackageDetailPage />} />
          </Route>

          {/* Student Section (Sidebar Layout via Nested Routes) */}
          <Route path="/student" element={<StudentLayout />}>
            <Route
              index
              element={<Navigate to="/student/dashboard" replace />}
            />
            <Route path="dashboard" element={<StudentDashboardPage />} />
            <Route path="courses" element={<StudentDashboardPage />} />
            <Route
              path="courses/:courseId/learn"
              element={<StudentCoursePlayerPage />}
            />
            <Route path="interview" element={<StudentInterviewPage />} />
          </Route>

          {/* Teacher Section (Sidebar Layout via Nested Routes) */}
          <Route path="/teacher" element={<TeacherLayout />}>
            <Route
              index
              element={<Navigate to="/teacher/dashboard" replace />}
            />
            <Route path="dashboard" element={<TeacherDashboardPage />} />
            <Route path="courses" element={<TeacherDashboardPage />} />
            <Route path="lessons" element={<TeacherDashboardPage />} />
          </Route>

          {/* Admin Section (Shared Sidebar Layout via Nested Routes) */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminHome />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="courses" element={<AdminCoursesPage />} />
            <Route path="announcements" element={<AdminAnnouncementsPage />} />
            <Route path="feedback" element={<AdminFeedbackPage />} />
            <Route path="financial-aid" element={<AdminFinancialAidPage />} />
            <Route path="discounts" element={<AdminDiscountsPage />} />
            <Route path="instructors" element={<AdminInstructorsPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="enrollments" element={<AdminEnrollmentsPage />} />
            <Route
              path="enrollment-requests"
              element={<AdminEnrollmentRequestsPage />}
            />
            <Route path="lessons" element={<AdminLessonsPage />} />
            <Route
              path="lesson-progress"
              element={<AdminLessonProgressPage />}
            />
            <Route path="packages" element={<AdminPackagesPage />} />
          </Route>

          {/* 404 Catch-all Route */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
      <ChatbotWidget />
    </BrowserRouter>
  );
}
