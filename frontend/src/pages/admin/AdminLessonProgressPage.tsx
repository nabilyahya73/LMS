import { useState, useEffect, useMemo, useCallback } from "react";
import { motion } from "framer-motion";
import axios from "axios";

interface LessonProgressRecord {
  id: string;
  enrollment_id: string;
  lesson_id: string;
  is_completed: boolean | number;
  last_position_seconds: number;
  completed_at: string | null;
  updated_at: string;
  lesson_title?: string;
  lesson_position?: number;
  duration_seconds?: number | null;
  course_id?: string;
  student_id?: string;
  student_name?: string;
  student_email?: string;
  course_title?: string;
}

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3000";

const formatSeconds = (totalSeconds: number): string => {
  if (!totalSeconds || totalSeconds <= 0) return "0:00";
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

export function AdminLessonProgressPage() {
  const [records, setRecords] = useState<LessonProgressRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "COMPLETED" | "IN_PROGRESS"
  >("ALL");

  const fetchProgressRecords = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await axios.get(`${API_BASE_URL}/api/lesson-progress`, {
        withCredentials: true,
      });

      const list = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data)
          ? res.data
          : [];

      setRecords(list);
    } catch (err: unknown) {
      console.error("Failed to fetch lesson progress:", err);
      const message = axios.isAxiosError(err)
        ? err.response?.data?.message
        : undefined;
      setError(message || "Failed to load lesson progress records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadInitial = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await axios.get(`${API_BASE_URL}/api/lesson-progress`, {
          withCredentials: true,
        });

        if (!isMounted) return;

        const list = Array.isArray(res.data?.data)
          ? res.data.data
          : Array.isArray(res.data)
            ? res.data
            : [];

        setRecords(list);
      } catch (err: unknown) {
        if (!isMounted) return;
        console.error("Failed to fetch lesson progress:", err);
        const message = axios.isAxiosError(err)
          ? err.response?.data?.message
          : undefined;
        setError(message || "Failed to load lesson progress records.");
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void loadInitial();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleToggleCompleted = async (record: LessonProgressRecord) => {
    const nextState = !record.is_completed;
    try {
      setActionId(record.id);
      const res = await axios.patch(
        `${API_BASE_URL}/api/lesson-progress/${record.id}`,
        { is_completed: nextState },
        { withCredentials: true },
      );

      const updated = res.data?.data;
      setRecords((prev) =>
        prev.map((item) =>
          item.id === record.id
            ? {
                ...item,
                is_completed: nextState ? 1 : 0,
                completed_at:
                  updated?.completed_at ??
                  (nextState ? new Date().toISOString() : null),
                updated_at: updated?.updated_at ?? new Date().toISOString(),
              }
            : item,
        ),
      );
    } catch (err: unknown) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.message
        : undefined;
      alert(message || "Failed to update lesson completion status.");
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this lesson progress record?",
      )
    ) {
      return;
    }

    try {
      setActionId(id);
      await axios.delete(`${API_BASE_URL}/api/lesson-progress/${id}`, {
        withCredentials: true,
      });
      setRecords((prev) => prev.filter((item) => item.id !== id));
    } catch (err: unknown) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.message
        : undefined;
      alert(message || "Failed to delete progress record.");
    } finally {
      setActionId(null);
    }
  };

  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      const isDone = Boolean(rec.is_completed);
      if (statusFilter === "COMPLETED" && !isDone) return false;
      if (statusFilter === "IN_PROGRESS" && isDone) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (rec.student_name || "").toLowerCase().includes(q) ||
        (rec.student_email || "").toLowerCase().includes(q) ||
        (rec.course_title || "").toLowerCase().includes(q) ||
        (rec.lesson_title || "").toLowerCase().includes(q)
      );
    });
  }, [records, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const total = records.length;
    const completed = records.filter((r) => Boolean(r.is_completed)).length;
    const inProgress = total - completed;
    const completionRate =
      total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, inProgress, completionRate };
  }, [records]);

  return (
    <div className="container-fluid px-3 px-md-4 py-4">
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4"
      >
        <div>
          <h1 className="fw-bold text-dark fs-3 mb-1">
            Lesson Progress Monitor
          </h1>
          <p className="text-muted small mb-0">
            Track student lesson completion, watch positions, and manage
            progress states across all courses.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void fetchProgressRecords()}
          disabled={loading}
          className="btn btn-outline-primary rounded-pill px-4 fw-semibold d-flex align-items-center gap-2 align-self-start align-self-md-center"
        >
          <i className="bi bi-arrow-clockwise"></i>
          <span>Refresh</span>
        </button>
      </motion.div>

      {/* KPI Summary Cards */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-4 p-3 bg-white h-100">
            <span className="text-muted small fw-medium">Total Tracked</span>
            <div className="d-flex align-items-center justify-content-between mt-2">
              <h3 className="fw-bold text-dark mb-0">{stats.total}</h3>
              <span className="badge bg-primary bg-opacity-10 text-primary p-2 rounded-3">
                <i className="bi bi-collection-play fs-5"></i>
              </span>
            </div>
          </div>
        </div>

        <div className="col-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-4 p-3 bg-white h-100">
            <span className="text-muted small fw-medium">Completed</span>
            <div className="d-flex align-items-center justify-content-between mt-2">
              <h3 className="fw-bold text-success mb-0">{stats.completed}</h3>
              <span className="badge bg-success bg-opacity-10 text-success p-2 rounded-3">
                <i className="bi bi-check-circle-fill fs-5"></i>
              </span>
            </div>
          </div>
        </div>

        <div className="col-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-4 p-3 bg-white h-100">
            <span className="text-muted small fw-medium">In Progress</span>
            <div className="d-flex align-items-center justify-content-between mt-2">
              <h3 className="fw-bold text-warning mb-0">{stats.inProgress}</h3>
              <span className="badge bg-warning bg-opacity-10 text-warning p-2 rounded-3">
                <i className="bi bi-hourglass-split fs-5"></i>
              </span>
            </div>
          </div>
        </div>

        <div className="col-6 col-xl-3">
          <div className="card border-0 shadow-sm rounded-4 p-3 bg-white h-100">
            <span className="text-muted small fw-medium">Completion Rate</span>
            <div className="d-flex align-items-center justify-content-between mt-2">
              <h3 className="fw-bold text-primary mb-0">
                {stats.completionRate}%
              </h3>
              <span className="badge bg-info bg-opacity-10 text-info p-2 rounded-3">
                <i className="bi bi-bar-chart-line-fill fs-5"></i>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="card border-0 shadow-sm rounded-4 p-3 bg-white mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-md-6 col-lg-5">
            <div className="input-group">
              <span className="input-group-text bg-light border-0">
                <i className="bi bi-search text-muted"></i>
              </span>
              <input
                type="text"
                className="form-control bg-light border-0"
                placeholder="Search student, email, course, or lesson..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="btn btn-light border-0 text-muted"
                  onClick={() => setSearchQuery("")}
                >
                  <i className="bi bi-x-lg"></i>
                </button>
              )}
            </div>
          </div>

          <div className="col-12 col-md-6 col-lg-7 d-flex flex-wrap justify-content-md-end gap-2">
            {(["ALL", "COMPLETED", "IN_PROGRESS"] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`btn btn-sm rounded-pill px-3 fw-semibold ${
                  statusFilter === status
                    ? "btn-primary"
                    : "btn-light text-secondary"
                }`}
              >
                {status === "ALL"
                  ? "All Records"
                  : status === "COMPLETED"
                    ? "Completed"
                    : "In Progress"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="text-muted small mt-2 mb-0">
              Loading lesson progress data...
            </p>
          </div>
        ) : error ? (
          <div className="p-4">
            <div className="alert alert-danger rounded-3 border-0 mb-0">
              <i className="bi bi-exclamation-triangle-fill me-2"></i>
              {error}
            </div>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="text-center py-5 px-3">
            <i className="bi bi-inbox display-5 text-muted opacity-50 d-block mb-2"></i>
            <h6 className="fw-bold text-dark">No Progress Records Found</h6>
            <p className="text-muted small mb-0">
              {records.length === 0
                ? "No students have started any lessons yet."
                : "Try adjusting your search or filter criteria."}
            </p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="bg-light text-muted small text-uppercase">
                <tr>
                  <th className="ps-4 py-3">Student</th>
                  <th className="py-3">Course & Lesson</th>
                  <th className="py-3">Watch Progress</th>
                  <th className="py-3">Status</th>
                  <th className="py-3">Last Updated</th>
                  <th className="pe-4 py-3 text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((rec) => {
                  const isDone = Boolean(rec.is_completed);
                  const duration = rec.duration_seconds || 0;
                  const watched = rec.last_position_seconds || 0;
                  const watchPct = isDone
                    ? 100
                    : duration > 0
                      ? Math.min(100, Math.round((watched / duration) * 100))
                      : 0;
                  const isBusy = actionId === rec.id;

                  return (
                    <tr key={rec.id}>
                      <td className="ps-4 py-3">
                        <div className="fw-bold text-dark small">
                          {rec.student_name || "Unknown Student"}
                        </div>
                        <div
                          className="text-muted"
                          style={{ fontSize: "12px" }}
                        >
                          {rec.student_email || rec.student_id}
                        </div>
                      </td>

                      <td className="py-3">
                        <div className="fw-semibold text-dark small">
                          {rec.course_title || "Course"}
                        </div>
                        <div
                          className="text-muted"
                          style={{ fontSize: "12px" }}
                        >
                          {rec.lesson_position
                            ? `#${rec.lesson_position} · `
                            : ""}
                          {rec.lesson_title || rec.lesson_id}
                        </div>
                      </td>

                      <td className="py-3" style={{ minWidth: "160px" }}>
                        <div
                          className="d-flex justify-content-between text-muted mb-1"
                          style={{ fontSize: "11px" }}
                        >
                          <span>
                            {formatSeconds(watched)}
                            {duration > 0
                              ? ` / ${formatSeconds(duration)}`
                              : ""}
                          </span>
                          <span className="fw-semibold">{watchPct}%</span>
                        </div>
                        <div
                          className="progress rounded-pill bg-light"
                          style={{ height: "6px" }}
                        >
                          <div
                            className={`progress-bar rounded-pill ${
                              isDone ? "bg-success" : "bg-primary"
                            }`}
                            style={{ width: `${watchPct}%` }}
                          ></div>
                        </div>
                      </td>

                      <td className="py-3">
                        {isDone ? (
                          <span className="badge bg-success bg-opacity-10 text-success rounded-pill px-3 py-1.5 fw-semibold">
                            Completed
                          </span>
                        ) : (
                          <span className="badge bg-warning bg-opacity-10 text-warning rounded-pill px-3 py-1.5 fw-semibold">
                            In Progress
                          </span>
                        )}
                      </td>

                      <td className="py-3 text-muted small">
                        {rec.updated_at
                          ? new Date(rec.updated_at).toLocaleDateString(
                              undefined,
                              {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              },
                            )
                          : "—"}
                      </td>

                      <td className="pe-4 py-3 text-end">
                        <div className="d-inline-flex gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggleCompleted(rec)}
                            title={
                              isDone
                                ? "Mark as Incomplete"
                                : "Mark as Completed"
                            }
                            className={`btn btn-sm rounded-pill px-3 fw-semibold ${
                              isDone
                                ? "btn-outline-secondary"
                                : "btn-outline-success"
                            }`}
                          >
                            {isDone ? "Reset" : "Complete"}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDelete(rec.id)}
                            title="Delete Record"
                            className="btn btn-sm btn-outline-danger rounded-circle"
                            style={{ width: "32px", height: "32px" }}
                          >
                            <i className="bi bi-trash"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminLessonProgressPage;
