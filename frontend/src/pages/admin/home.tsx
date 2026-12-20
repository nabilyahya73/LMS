import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  type ChartData,
  type ChartOptions,
} from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
);

interface Course {
  id: string;
  title: string;
  price: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED" | string;
}

interface Instructor {
  id: string;
}

interface User {
  id: string;
  role: "STUDENT" | "INSTRUCTOR" | "TEACHER" | "ADMIN" | string;
}

interface EnrollmentRecord {
  id: string;
  student_id: string;
  course_id: string;
  status?: string;
  enrolled_at: string;
}

interface DashboardStats {
  totalUsers: number;
  publishedCoursesCount: number;
  totalInstructors: number;
  totalEnrollments: number;
  enrollments: EnrollmentRecord[];
  users: User[];
}

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3000";

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const extractArray = <T,>(responseData: unknown, key: string): T[] => {
  if (!responseData || typeof responseData !== "object") return [];

  const record = responseData as Record<string, unknown>;
  const data = record.data;

  if (Array.isArray(data)) return data as T[];

  if (
    data &&
    typeof data === "object" &&
    Array.isArray((data as Record<string, unknown>)[key])
  ) {
    return (data as Record<string, unknown>)[key] as T[];
  }

  if (Array.isArray(record[key])) return record[key] as T[];
  if (Array.isArray(responseData)) return responseData as T[];

  return [];
};

const getMonthlyEnrollmentCounts = (
  enrollments: EnrollmentRecord[],
  targetYear: number,
): number[] => {
  const counts: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

  for (const record of enrollments) {
    if (!record.enrolled_at) continue;
    const parsed = new Date(record.enrolled_at);
    if (Number.isNaN(parsed.getTime())) continue;
    if (parsed.getFullYear() === targetYear) {
      const monthIndex = parsed.getMonth();
      counts[monthIndex] = (counts[monthIndex] ?? 0) + 1;
    }
  }

  return counts;
};

const loadDashboardStats = async (): Promise<DashboardStats> => {
  const [coursesRes, instructorsRes, usersRes, enrollmentsRes] =
    await Promise.all([
      axios
        .get(`${API_BASE_URL}/api/courses`, { withCredentials: true })
        .catch(() => ({ data: [] })),
      axios
        .get(`${API_BASE_URL}/api/instructors`, { withCredentials: true })
        .catch(() => ({ data: [] })),
      axios
        .get(`${API_BASE_URL}/api/users`, { withCredentials: true })
        .catch(() => ({ data: [] })),
      axios
        .get(`${API_BASE_URL}/api/enrollments`, { withCredentials: true })
        .catch(() => ({ data: [] })),
    ]);

  const courseList = extractArray<Course>(coursesRes.data, "courses");
  const instructorList = extractArray<Instructor>(
    instructorsRes.data,
    "instructors",
  );
  const userList = extractArray<User>(usersRes.data, "users");
  const enrollmentList = extractArray<EnrollmentRecord>(
    enrollmentsRes.data,
    "enrollments",
  );

  const published = courseList.filter((c) => c.status === "PUBLISHED").length;

  return {
    totalUsers: userList.length,
    publishedCoursesCount: published || courseList.length,
    totalInstructors: instructorList.length,
    totalEnrollments: enrollmentList.length,
    enrollments: enrollmentList,
    users: userList,
  };
};

export function AdminHome() {
  const [totalUsers, setTotalUsers] = useState<number>(0);
  const [publishedCoursesCount, setPublishedCoursesCount] = useState<number>(0);
  const [totalInstructors, setTotalInstructors] = useState<number>(0);
  const [totalEnrollments, setTotalEnrollments] = useState<number>(0);
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const applyStats = useCallback((stats: DashboardStats) => {
    setUsers(stats.users);
    setEnrollments(stats.enrollments);
    setTotalUsers(stats.totalUsers);
    setPublishedCoursesCount(stats.publishedCoursesCount);
    setTotalInstructors(stats.totalInstructors);
    setTotalEnrollments(stats.totalEnrollments);
  }, []);

  const handleRefresh = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);
      setError(null);
      const stats = await loadDashboardStats();
      applyStats(stats);
    } catch (err: unknown) {
      console.error("Failed to fetch dashboard data:", err);
      setError("Unable to synchronize live platform statistics.");
    } finally {
      setLoading(false);
    }
  }, [applyStats]);

  useEffect(() => {
    let isMounted = true;

    const init = async () => {
      try {
        setLoading(true);
        setError(null);
        const stats = await loadDashboardStats();
        if (!isMounted) return;
        applyStats(stats);
      } catch (err: unknown) {
        if (!isMounted) return;
        console.error("Failed to fetch dashboard data:", err);
        setError("Unable to synchronize live platform statistics.");
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    void init();

    return () => {
      isMounted = false;
    };
  }, [applyStats]);

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonthIndex = now.getMonth();
  const lastMonthDate = new Date(currentYear, currentMonthIndex - 1, 1);
  const lastMonthIndex = lastMonthDate.getMonth();
  const lastMonthYear = lastMonthDate.getFullYear();

  const monthlyCounts = getMonthlyEnrollmentCounts(enrollments, currentYear);
  const lastMonthCounts = getMonthlyEnrollmentCounts(
    enrollments,
    lastMonthYear,
  );
  const lastMonthEnrollments = lastMonthCounts[lastMonthIndex] ?? 0;
  const lastMonthName = MONTH_LABELS[lastMonthIndex] ?? "Last Month";

  const studentCount = users.filter((u) => u.role === "STUDENT").length;
  const teacherCount = users.filter(
    (u) => u.role === "INSTRUCTOR" || u.role === "TEACHER",
  ).length;
  const adminCount = users.filter((u) => u.role === "ADMIN").length;

  const enrollmentBarData: ChartData<"bar"> = {
    labels: MONTH_LABELS,
    datasets: [
      {
        label: `Enrolled Students (${currentYear})`,
        data: monthlyCounts,
        backgroundColor: "rgba(13, 110, 253, 0.8)",
        borderColor: "#0d6efd",
        borderWidth: 1,
        borderRadius: 4,
      },
    ],
  };

  const enrollmentBarOptions: ChartOptions<"bar"> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: "top" },
      title: { display: false },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: { stepSize: 1, precision: 0 },
        title: {
          display: true,
          text: "Enrolled Students",
        },
        grid: { color: "rgba(0, 0, 0, 0.05)" },
      },
      x: {
        title: {
          display: true,
          text: "Months",
        },
        grid: { display: false },
      },
    },
  };

  const doughnutChartData: ChartData<"doughnut"> = {
    labels: ["Students", "Teachers", "Administrators"],
    datasets: [
      {
        data: [studentCount, teacherCount, adminCount],
        backgroundColor: ["#0dcaf0", "#ffc107", "#0d6efd"],
        borderWidth: 0,
      },
    ],
  };

  const doughnutChartOptions: ChartOptions<"doughnut"> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: "bottom" },
    },
  };

  return (
    <div className="container-fluid px-0">
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <h2 className="fw-bold text-dark mb-1">Admin Dashboard</h2>
          <p className="text-muted mb-0">
            Live overview of platform enrollments, user roles, and courses.
          </p>
        </div>
        <div>
          <button
            type="button"
            className="btn btn-outline-primary d-flex align-items-center gap-2"
            onClick={() => void handleRefresh()}
            disabled={loading}
          >
            <i className="bi bi-arrow-clockwise"></i>
            <span>{loading ? "Syncing..." : "Refresh Data"}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger border-0 shadow-sm rounded-3 p-3 mb-4">
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          {error}
        </div>
      )}

      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-3 p-3 bg-white h-100">
            <div className="d-flex align-items-center justify-content-between">
              <div>
                <span className="text-muted small fw-semibold text-uppercase">
                  Total Users
                </span>
                <h3 className="fw-bold text-dark mt-1 mb-0">
                  {loading ? "..." : totalUsers}
                </h3>
              </div>
              <div
                className="bg-primary-subtle text-primary p-3 rounded-circle fs-4 d-flex align-items-center justify-content-center"
                style={{ width: "50px", height: "50px" }}
              >
                <i className="bi bi-people-fill"></i>
              </div>
            </div>
            <div className="mt-3 text-muted small fw-medium">
              Registered accounts
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-3 p-3 bg-white h-100">
            <div className="d-flex align-items-center justify-content-between">
              <div>
                <span className="text-muted small fw-semibold text-uppercase">
                  Published Courses
                </span>
                <h3 className="fw-bold text-dark mt-1 mb-0">
                  {loading ? "..." : publishedCoursesCount}
                </h3>
              </div>
              <div
                className="bg-success-subtle text-success p-3 rounded-circle fs-4 d-flex align-items-center justify-content-center"
                style={{ width: "50px", height: "50px" }}
              >
                <i className="bi bi-journal-code"></i>
              </div>
            </div>
            <div className="mt-3 text-success small fw-medium">
              <i className="bi bi-check-circle me-1"></i> Active in catalog
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-3 p-3 bg-white h-100">
            <div className="d-flex align-items-center justify-content-between">
              <div>
                <span className="text-muted small fw-semibold text-uppercase">
                  Instructors
                </span>
                <h3 className="fw-bold text-dark mt-1 mb-0">
                  {loading ? "..." : totalInstructors}
                </h3>
              </div>
              <div
                className="bg-warning-subtle text-warning p-3 rounded-circle fs-4 d-flex align-items-center justify-content-center"
                style={{ width: "50px", height: "50px" }}
              >
                <i className="bi bi-person-badge-fill"></i>
              </div>
            </div>
            <div className="mt-3 text-muted small fw-medium">
              Managing assigned courses
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-3 p-3 bg-white h-100">
            <div className="d-flex align-items-center justify-content-between">
              <div>
                <span className="text-muted small fw-semibold text-uppercase">
                  Total Enrollments
                </span>
                <h3 className="fw-bold text-dark mt-1 mb-0">
                  {loading ? "..." : totalEnrollments}
                </h3>
              </div>
              <div
                className="bg-info-subtle text-info p-3 rounded-circle fs-4 d-flex align-items-center justify-content-center"
                style={{ width: "50px", height: "50px" }}
              >
                <i className="bi bi-mortarboard-fill"></i>
              </div>
            </div>
            <div className="mt-3 text-primary small fw-semibold">
              Last month ({lastMonthName} {lastMonthYear}):{" "}
              {lastMonthEnrollments} enrolled
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-12 col-lg-8">
          <div className="card border-0 shadow-sm rounded-3 p-4 bg-white h-100">
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
              <h5 className="fw-bold text-dark mb-0">
                Monthly Student Enrollments
              </h5>
              <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-3 py-2">
                Last month ({lastMonthName} {lastMonthYear}):{" "}
                {lastMonthEnrollments} students
              </span>
            </div>
            <hr className="text-muted opacity-25" />
            <div style={{ height: "320px" }}>
              <Bar data={enrollmentBarData} options={enrollmentBarOptions} />
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-4">
          <div className="card border-0 shadow-sm rounded-3 p-4 bg-white h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold text-dark mb-0">User Roles Breakdown</h5>
              <span className="badge bg-light text-muted border">
                Distribution
              </span>
            </div>
            <hr className="text-muted opacity-25" />
            <div
              className="d-flex justify-content-center align-items-center"
              style={{ height: "320px" }}
            >
              <Doughnut
                data={doughnutChartData}
                options={doughnutChartOptions}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminHome;
