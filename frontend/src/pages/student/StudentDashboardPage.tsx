import { useState, useEffect, useContext } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import { AuthContext } from "../../context/user/AuthContext";
import { Link } from "react-router-dom";

interface EnrolledCourse {
  id: string;
  enrollment_id?: string;
  title: string;
  description?: string;
  skills?: string[] | string | null;
  thumbnail_url?: string;
  total_lessons: number;
  completed_lessons: number;
  enrollment_status?: string;
  enrolled_at?: string;
}

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3000";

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

const parseCourseSkills = (raw: unknown): string[] => {
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item).trim()).filter(Boolean);
        }
      } catch {
        // Fall back to delimiter split
      }
    }
    return trimmed
      .split(/[,\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
};

const isCourseCompleted = (course: EnrolledCourse): boolean => {
  const total = Math.max(0, Number(course.total_lessons) || 0);
  const completed = Math.max(0, Number(course.completed_lessons) || 0);
  return total > 0 && completed >= total;
};

export function StudentDashboardPage() {
  const auth = useContext(AuthContext);
  const user = auth?.user;
  const authLoading = auth?.loading ?? false;

  const [courses, setCourses] = useState<EnrolledCourse[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Course Feedback Modal State
  const [feedbackCourse, setFeedbackCourse] = useState<EnrolledCourse | null>(
    null,
  );
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>("");
  const [submittingFeedback, setSubmittingFeedback] = useState<boolean>(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: "success" | "danger";
    text: string;
  } | null>(null);

  useEffect(() => {
    let isMounted = true;

    if (authLoading) return;

    if (!user) {
      queueMicrotask(() => {
        if (isMounted) setLoading(false);
      });
      return;
    }

    const fetchEnrolledCourses = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await axios.get(`${API_BASE_URL}/api/enrollments/my`, {
          withCredentials: true,
        });

        if (!isMounted) return;

        const rawCourses = extractArray<EnrolledCourse>(
          res.data,
          "enrollments",
        );

        const formattedCourses: EnrolledCourse[] = rawCourses.map((c) => {
          const total = Math.max(0, Number(c.total_lessons) || 0);
          const completed = Math.min(
            total,
            Math.max(0, Number(c.completed_lessons) || 0),
          );
          const finished = total > 0 && completed >= total;

          return {
            ...c,
            total_lessons: total,
            completed_lessons: completed,
            enrollment_status: finished
              ? "COMPLETED"
              : c.enrollment_status === "COMPLETED"
                ? "ACTIVE"
                : c.enrollment_status || "ACTIVE",
            thumbnail_url:
              c.thumbnail_url ||
              "https://images.unsplash.com/photo-1516116216624-53e697fedbea?auto=format&fit=crop&w=600&q=80",
          };
        });

        setCourses(formattedCourses);
      } catch (err: unknown) {
        if (!isMounted) return;
        console.error("Failed to load enrolled courses:", err);
        const message = axios.isAxiosError(err)
          ? err.response?.data?.message
          : undefined;
        setError(message || "Unable to load your enrolled courses right now.");
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void fetchEnrolledCourses();

    return () => {
      isMounted = false;
    };
  }, [user, authLoading]);

  const openFeedbackModal = (course: EnrolledCourse) => {
    setFeedbackCourse(course);
    setRating(5);
    setComment("");
    setFeedbackBanner(null);
  };

  const closeFeedbackModal = () => {
    if (submittingFeedback) return;
    setFeedbackCourse(null);
    setRating(5);
    setComment("");
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackCourse) return;

    if (rating < 1 || rating > 5) {
      setFeedbackBanner({
        type: "danger",
        text: "Please select a rating between 1 and 5.",
      });
      return;
    }

    try {
      setSubmittingFeedback(true);
      setFeedbackBanner(null);

      const res = await axios.post(
        `${API_BASE_URL}/api/feedback`,
        {
          course_id: feedbackCourse.id,
          rating,
          comment: comment.trim() || null,
        },
        { withCredentials: true },
      );

      setFeedbackBanner({
        type: "success",
        text:
          res.data?.message ||
          `Thank you! Your feedback for "${feedbackCourse.title}" has been submitted.`,
      });
      setFeedbackCourse(null);
      setRating(5);
      setComment("");
    } catch (err: unknown) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.message || err.message
        : "Failed to submit feedback. Please try again.";
      setFeedbackBanner({
        type: "danger",
        text: message,
      });
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const totalCompleted = courses.reduce(
    (acc, c) => acc + c.completed_lessons,
    0,
  );
  const totalLessonsCount = courses.reduce(
    (acc, c) => acc + c.total_lessons,
    0,
  );
  const overallPercentage =
    totalLessonsCount > 0
      ? Math.min(100, Math.round((totalCompleted / totalLessonsCount) * 100))
      : 0;

  const completedCoursesCount = courses.filter(isCourseCompleted).length;

  const courseSkillGroups = courses
    .map((course) => ({
      id: course.id,
      title: course.title,
      skills: parseCourseSkills(course.skills),
    }))
    .filter((group) => group.skills.length > 0);

  return (
    <div className="container-fluid px-3 px-md-4 py-4 overflow-hidden">
      {/* Welcome Banner */}
      <motion.div
        initial={{ opacity: 0, y: -15 }}
        animate={{ opacity: 1, y: 0 }}
        className="card border-0 shadow-sm rounded-4 text-white p-4 p-md-5 mb-4 position-relative overflow-hidden"
        style={{
          background: "linear-gradient(135deg, #0d6efd 0%, #0a58ca 100%)",
        }}
      >
        <div style={{ position: "relative", zIndex: 2 }}>
          <span className="badge bg-white bg-opacity-25 px-3 py-2 rounded-pill fw-semibold mb-2">
            🚀 Keep up the momentum!
          </span>
          <h1 className="fw-bold mb-2 fs-3 fs-md-2 text-break">
            Welcome Back, {user?.full_name || "Student"}!
          </h1>
          <p className="text-white-50 mb-0 small fs-md-6">
            Here is an overview of your enrolled courses, course skills, and
            ongoing learning progress.
          </p>
        </div>
        <i
          className="bi bi-book position-absolute end-0 bottom-0 opacity-10 me-4 d-none d-lg-block"
          style={{ fontSize: "8rem", lineHeight: 1, pointerEvents: "none" }}
        ></i>
      </motion.div>

      {/* Feedback Status Alert */}
      {feedbackBanner && (
        <div
          className={`alert alert-${feedbackBanner.type} alert-dismissible fade show border-0 shadow-sm rounded-4 mb-4`}
          role="alert"
        >
          <i
            className={`bi ${
              feedbackBanner.type === "success"
                ? "bi-check-circle-fill"
                : "bi-exclamation-triangle-fill"
            } me-2`}
          ></i>
          {feedbackBanner.text}
          <button
            type="button"
            className="btn-close"
            aria-label="Close"
            onClick={() => setFeedbackBanner(null)}
          ></button>
        </div>
      )}

      {/* Overall Progress & Course Skills Section */}
      <div className="row g-3 g-md-4 mb-4">
        <div className="col-12 col-xl-7">
          <div className="card border-0 shadow-sm rounded-4 p-3 p-md-4 bg-white h-100 d-flex flex-column justify-content-between">
            <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
              <h5 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2 fs-6 fs-md-5">
                <i className="bi bi-graph-up-arrow text-primary"></i>
                <span>Overall Curriculum Progress</span>
              </h5>
              <span className="badge bg-primary bg-opacity-10 text-primary fw-bold px-3 py-2 rounded-pill align-self-start align-self-sm-center">
                {overallPercentage}% Completed
              </span>
            </div>

            <div
              className="progress rounded-pill bg-light mb-4"
              style={{ height: "14px" }}
            >
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${overallPercentage}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
                className="progress-bar rounded-pill bg-primary"
                role="progressbar"
              ></motion.div>
            </div>

            <div className="row g-2 text-center">
              <div className="col-4 border-end">
                <span className="text-muted small d-block mb-1">Enrolled</span>
                <h4 className="fw-bold text-dark mb-0 fs-5 fs-md-4">
                  {courses.length}
                </h4>
              </div>
              <div className="col-4 border-end">
                <span className="text-muted small d-block mb-1">
                  Lessons Done
                </span>
                <h4 className="fw-bold text-success mb-0 fs-5 fs-md-4">
                  {totalCompleted} / {totalLessonsCount}
                </h4>
              </div>
              <div className="col-4">
                <span className="text-muted small d-block mb-1">
                  Certificates
                </span>
                <h4 className="fw-bold text-primary mb-0 fs-5 fs-md-4">
                  {completedCoursesCount}
                </h4>
              </div>
            </div>
          </div>
        </div>

        {/* Skills You Will Earn by Course (replaces Study Schedule) */}
        <div className="col-12 col-xl-5">
          <div className="card border-0 shadow-sm rounded-4 p-3 p-md-4 bg-white h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2 fs-6 fs-md-5">
                <i className="bi bi-patch-check-fill text-primary"></i>
                <span>Skills You Will Earn</span>
              </h5>
              <span className="badge bg-primary bg-opacity-10 text-primary rounded-pill px-2.5 py-1 small">
                By Course
              </span>
            </div>

            {courseSkillGroups.length > 0 ? (
              <div
                className="d-flex flex-column gap-2.5 overflow-auto pe-1"
                style={{ maxHeight: "230px", scrollbarWidth: "thin" }}
              >
                {courseSkillGroups.map((group) => (
                  <div
                    key={group.id}
                    className="p-2.5 bg-light rounded-3 border border-light"
                  >
                    <div className="fw-bold text-dark small mb-1.5">
                      {group.title}
                    </div>
                    <div className="d-flex flex-wrap gap-1.5">
                      {group.skills.map((skill) => (
                        <span
                          key={`${group.id}-${skill}`}
                          className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 px-2.5 py-1 rounded-pill fw-semibold"
                          style={{ fontSize: "11px" }}
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted small mb-0">
                No course skills listed yet for your enrolled courses.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Enrolled Courses Section Header */}
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
        <h4 className="fw-bold text-dark mb-0 fs-5 fs-md-4">
          My Enrolled Courses
        </h4>
        <span className="text-muted small">
          Showing {courses.length} enrolled course
          {courses.length === 1 ? "" : "s"}
        </span>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="text-muted small mt-2">
            Loading your enrolled courses...
          </p>
        </div>
      ) : error ? (
        <div className="alert alert-danger rounded-4 border-0 shadow-sm p-4">
          <div className="d-flex align-items-center gap-2 fw-bold mb-1">
            <i className="bi bi-exclamation-triangle-fill"></i>
            <span>Error Loading Courses</span>
          </div>
          <p className="small mb-0">{error}</p>
        </div>
      ) : courses.length === 0 ? (
        <div className="text-center py-5 bg-white rounded-4 shadow-sm p-4">
          <i className="bi bi-journal-x display-4 text-muted opacity-50 mb-3 d-block"></i>
          <h5 className="fw-bold text-dark">No Enrolled Courses Found</h5>
          <p className="text-muted small mb-3">
            You are not currently enrolled in any courses. Explore the catalog
            to get started.
          </p>
          <Link
            to="/courses"
            className="btn btn-primary rounded-pill px-4 py-2 fw-semibold"
          >
            Browse Course Catalog
          </Link>
        </div>
      ) : (
        <div className="row g-3 g-md-4">
          {courses.map((course, idx) => {
            const completed = Math.max(0, course.completed_lessons);
            const total = Math.max(0, course.total_lessons);
            const progressPct =
              total > 0
                ? Math.min(100, Math.round((completed / total) * 100))
                : 0;
            const courseDone = isCourseCompleted(course);
            const statusLabel = courseDone
              ? "COMPLETED"
              : course.enrollment_status === "COMPLETED"
                ? "ACTIVE"
                : course.enrollment_status || "ACTIVE";
            const courseSkills = parseCourseSkills(course.skills);

            return (
              <motion.div
                key={course.enrollment_id || course.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: idx * 0.05 }}
                className="col-12 col-sm-6 col-xl-4"
              >
                <div className="card border-0 shadow-sm rounded-4 bg-white h-100 overflow-hidden d-flex flex-column">
                  {/* Course Thumbnail */}
                  <div
                    className="position-relative w-100"
                    style={{ height: "170px", overflow: "hidden" }}
                  >
                    <img
                      src={course.thumbnail_url}
                      alt={course.title}
                      className="w-100 h-100 object-fit-cover"
                    />
                    <div className="position-absolute top-0 end-0 m-3 d-flex flex-wrap gap-1 justify-content-end">
                      <span
                        className={`badge ${courseDone ? "bg-success" : "bg-primary"} px-2.5 py-1.5 rounded-pill fw-semibold`}
                        style={{ fontSize: "11px" }}
                      >
                        {statusLabel}
                      </span>
                      <span
                        className="badge bg-dark bg-opacity-75 px-2.5 py-1.5 rounded-pill fw-semibold"
                        style={{ fontSize: "11px" }}
                      >
                        {progressPct}% Done
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="card-body p-3 p-md-4 d-flex flex-column justify-content-between flex-grow-1">
                    <div>
                      <h5 className="fw-bold text-dark mb-2 fs-6 fs-md-5 text-truncate">
                        {course.title}
                      </h5>
                      <p
                        className="text-muted small mb-3"
                        style={{
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {course.description ||
                          "Comprehensive module covering essential principles and practical projects."}
                      </p>

                      {courseSkills.length > 0 && (
                        <div className="mb-3">
                          <div
                            className="text-muted fw-semibold mb-1.5"
                            style={{ fontSize: "11px" }}
                          >
                            Skills You Will Earn
                          </div>
                          <div className="d-flex flex-wrap gap-1.5">
                            {courseSkills.map((skill) => (
                              <span
                                key={skill}
                                className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 px-2.5 py-1 rounded-pill fw-semibold"
                                style={{ fontSize: "11px" }}
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Real Lesson Progress Bar */}
                      <div className="mb-3">
                        <div
                          className="d-flex justify-content-between text-muted small mb-1 fw-medium"
                          style={{ fontSize: "12px" }}
                        >
                          <span>
                            Lessons: {completed} / {total}
                          </span>
                          <span>{progressPct}%</span>
                        </div>
                        <div
                          className="progress rounded-pill bg-light"
                          style={{ height: "7px" }}
                        >
                          <div
                            className="progress-bar rounded-pill bg-success"
                            role="progressbar"
                            style={{ width: `${progressPct}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>

                    <div className="d-flex flex-column gap-2">
                      <Link
                        to={`/student/courses/${course.id}/learn`}
                        className="btn btn-outline-primary rounded-pill w-100 py-2 fw-semibold d-flex align-items-center justify-content-center gap-2 text-truncate"
                      >
                        <i className="bi bi-play-circle-fill"></i>
                        <span>
                          {courseDone
                            ? "Review Course"
                            : completed > 0
                              ? "Continue Learning"
                              : "Start Course"}
                        </span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => openFeedbackModal(course)}
                        className="btn btn-light border rounded-pill w-100 py-2 fw-semibold d-flex align-items-center justify-content-center gap-2 text-dark small"
                      >
                        <i className="bi bi-star-fill text-warning"></i>
                        <span>Leave Feedback</span>
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Course Feedback Modal */}
      {feedbackCourse && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg rounded-4">
              <form onSubmit={handleSubmitFeedback}>
                <div className="modal-header border-0 pb-0 pt-4 px-4">
                  <div>
                    <h5 className="modal-title fw-bold text-dark">
                      Course Feedback
                    </h5>
                    <p className="text-muted small mb-0">
                      {feedbackCourse.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn-close"
                    aria-label="Close"
                    onClick={closeFeedbackModal}
                    disabled={submittingFeedback}
                  ></button>
                </div>

                <div className="modal-body px-4 py-3">
                  <label className="form-label small fw-semibold text-dark d-block mb-2">
                    Rating (1 to 5 Stars)
                  </label>
                  <div className="d-flex gap-2 mb-3">
                    {[1, 2, 3, 4, 5].map((starValue) => (
                      <button
                        key={starValue}
                        type="button"
                        onClick={() => setRating(starValue)}
                        className={`btn btn-sm rounded-pill px-3 py-2 fw-semibold d-flex align-items-center gap-1 ${
                          rating >= starValue
                            ? "btn-warning text-dark"
                            : "btn-light border text-secondary"
                        }`}
                      >
                        <i className="bi bi-star-fill"></i>
                        <span>{starValue}</span>
                      </button>
                    ))}
                  </div>

                  <label className="form-label small fw-semibold text-dark">
                    Comment (Optional)
                  </label>
                  <textarea
                    rows={3}
                    className="form-control bg-light border-0 rounded-3"
                    placeholder="Share what you liked or how this course helped you..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                </div>

                <div className="modal-footer border-0 pt-0 pb-4 px-4 gap-2">
                  <button
                    type="button"
                    className="btn btn-light rounded-pill px-4 py-2 fw-semibold"
                    onClick={closeFeedbackModal}
                    disabled={submittingFeedback}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary rounded-pill px-4 py-2 fw-semibold"
                    disabled={submittingFeedback}
                  >
                    {submittingFeedback ? "Submitting..." : "Submit Feedback"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentDashboardPage;
