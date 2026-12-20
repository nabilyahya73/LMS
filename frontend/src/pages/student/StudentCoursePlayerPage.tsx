import { useState, useEffect, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import axios from "axios";
import { AuthContext } from "../../context/user/AuthContext";
import { CourseVideoPlayer } from "../../components/student/CourseVideoPlayer";

interface Lesson {
  id: string;
  course_id: string;
  title: string;
  description?: string;
  video_url: string;
  duration_seconds?: number;
  position: number;
  is_preview: boolean;
}

interface LessonProgress {
  id?: string;
  enrollment_id: string;
  lesson_id: string;
  is_completed: boolean;
  last_position_seconds?: number;
}

interface StudentEnrollmentRecord {
  id?: string;
  course_id?: string;
  enrollment_id?: string;
  title?: string;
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

export function StudentCoursePlayerPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const auth = useContext(AuthContext);
  const user = auth?.user;
  const authLoading = auth?.loading ?? false;

  const [courseTitle, setCourseTitle] = useState<string>("");
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [enrollmentId, setEnrollmentId] = useState<string | null>(null);
  const [progressMap, setProgressMap] = useState<
    Record<string, LessonProgress>
  >({});
  const [loading, setLoading] = useState<boolean>(true);
  const [updating, setUpdating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    if (authLoading) return;

    if (!user) {
      queueMicrotask(() => {
        if (isMounted) setLoading(false);
      });
      return;
    }

    const fetchCourseData = async () => {
      try {
        setLoading(true);
        setError(null);

        const enrollmentsRes = await axios.get(
          `${API_BASE_URL}/api/enrollments/my`,
          { withCredentials: true },
        );

        const enrollments = extractArray<StudentEnrollmentRecord>(
          enrollmentsRes.data,
          "enrollments",
        );

        const currentEnrollment = enrollments.find(
          (e) =>
            e.course_id === courseId ||
            e.id === courseId ||
            e.enrollment_id === courseId,
        );

        const targetCourseId =
          currentEnrollment?.course_id || currentEnrollment?.id || courseId;
        const targetEnrollmentId =
          currentEnrollment?.enrollment_id || currentEnrollment?.id;

        if (!currentEnrollment || !targetEnrollmentId || !targetCourseId) {
          setError(
            "You are not enrolled in this course or your enrollment record was not found.",
          );
          setLoading(false);
          return;
        }

        if (currentEnrollment.title) {
          setCourseTitle(currentEnrollment.title);
        }
        setEnrollmentId(targetEnrollmentId);

        const [lessonsRes, progressRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/lessons/course/${targetCourseId}`, {
            withCredentials: true,
          }),
          axios
            .get(
              `${API_BASE_URL}/api/lesson-progress/enrollment/${targetEnrollmentId}`,
              { withCredentials: true },
            )
            .catch(() => ({ data: { progress: [] } })),
        ]);

        if (!isMounted) return;

        const fetchedLessons = extractArray<Lesson>(lessonsRes.data, "lessons");
        setLessons(fetchedLessons);

        if (fetchedLessons.length > 0) {
          setCurrentLesson(fetchedLessons[0]);
        }

        const progressList = extractArray<LessonProgress>(
          progressRes.data,
          "progress",
        );
        const map: Record<string, LessonProgress> = {};
        progressList.forEach((p) => {
          map[p.lesson_id] = {
            enrollment_id: targetEnrollmentId,
            lesson_id: p.lesson_id,
            is_completed: Boolean(p.is_completed),
            last_position_seconds: p.last_position_seconds || 0,
          };
        });
        setProgressMap(map);
      } catch (err: unknown) {
        if (!isMounted) return;
        console.error("Failed to load course player:", err);
        setError("Unable to load course lessons. Please try again later.");
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    void fetchCourseData();

    return () => {
      isMounted = false;
    };
  }, [user, authLoading, courseId]);

  const handleToggleComplete = async (lessonId: string) => {
    if (!enrollmentId) return;
    const currentStatus = progressMap[lessonId]?.is_completed || false;
    const newStatus = !currentStatus;

    try {
      setUpdating(true);
      await axios.post(
        `${API_BASE_URL}/api/lesson-progress`,
        {
          enrollment_id: enrollmentId,
          lesson_id: lessonId,
          is_completed: newStatus,
          last_position_seconds: 0,
        },
        { withCredentials: true },
      );

      setProgressMap((prev) => ({
        ...prev,
        [lessonId]: {
          enrollment_id: enrollmentId,
          lesson_id: lessonId,
          is_completed: newStatus,
        },
      }));
    } catch (err) {
      console.error("Failed to update lesson progress:", err);
    } finally {
      setUpdating(false);
    }
  };

  const currentIndex = lessons.findIndex((l) => l.id === currentLesson?.id);
  const hasNextLesson =
    currentIndex !== -1 && currentIndex < lessons.length - 1;
  const hasPrevLesson = currentIndex > 0;

  const completedCount = lessons.filter(
    (l) => progressMap[l.id]?.is_completed,
  ).length;
  const progressPercentage =
    lessons.length > 0
      ? Math.round((completedCount / lessons.length) * 100)
      : 0;

  if (loading) {
    return (
      <div className="min-vh-100 d-flex flex-column justify-content-center align-items-center bg-light">
        <div className="spinner-border text-primary mb-2" role="status">
          <span className="visually-hidden">Loading course player...</span>
        </div>
        <span className="text-muted small">Loading your lessons...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-5 text-center" style={{ maxWidth: "600px" }}>
        <div className="alert alert-danger rounded-4 p-4 shadow-sm border-0">
          <i className="bi bi-exclamation-triangle-fill display-5 mb-2 d-block"></i>
          <h4 className="fw-bold">Access Error</h4>
          <p className="text-muted small mb-4">{error}</p>
          <button
            onClick={() => navigate("/student/dashboard")}
            className="btn btn-primary rounded-pill px-4"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid px-2 px-md-4 py-3 min-vh-100 bg-light">
      {/* Top Header Bar */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4 bg-white p-3 rounded-4 shadow-sm">
        <div className="d-flex align-items-center gap-3">
          <button
            onClick={() => navigate("/student/dashboard")}
            className="btn btn-outline-secondary btn-sm rounded-pill px-3 d-flex align-items-center gap-2"
          >
            <i className="bi bi-arrow-left"></i>
            <span>Dashboard</span>
          </button>
          {courseTitle && (
            <h6
              className="fw-bold text-dark mb-0 d-none d-md-block text-truncate"
              style={{ maxWidth: "400px" }}
            >
              {courseTitle}
            </h6>
          )}
        </div>

        <div className="d-flex align-items-center gap-2">
          <span className="text-muted small d-none d-sm-inline">Progress:</span>
          <span
            className={`badge rounded-pill px-3 py-2 fw-bold ${
              progressPercentage === 100
                ? "bg-success text-white"
                : "bg-primary bg-opacity-10 text-primary"
            }`}
          >
            {progressPercentage}% Completed
          </span>
        </div>
      </div>

      <div className="row g-4">
        {/* Left Column: Reusable Video Player Component */}
        <div className="col-12 col-lg-8">
          <CourseVideoPlayer
            lesson={currentLesson}
            totalLessons={lessons.length}
            currentIndex={currentIndex}
            isCompleted={
              currentLesson
                ? Boolean(progressMap[currentLesson.id]?.is_completed)
                : false
            }
            updating={updating}
            onToggleComplete={handleToggleComplete}
            onPrevLesson={() => setCurrentLesson(lessons[currentIndex - 1])}
            onNextLesson={() => setCurrentLesson(lessons[currentIndex + 1])}
            hasPrev={hasPrevLesson}
            hasNext={hasNextLesson}
          />
        </div>

        {/* Right Column: Curriculum Sidebar */}
        <div className="col-12 col-lg-4">
          <div className="card border-0 shadow-sm rounded-4 bg-white p-4 h-100 d-flex flex-column">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2 fs-6">
                <i className="bi bi-list-nested text-primary"></i>
                <span>Course Curriculum</span>
              </h5>
              <span className="badge bg-light text-secondary fw-semibold px-2 py-1">
                {completedCount} / {lessons.length} Done
              </span>
            </div>

            {/* Curriculum Progress Bar */}
            <div
              className="progress rounded-pill bg-light mb-3"
              style={{ height: "8px" }}
            >
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progressPercentage}%` }}
                className="progress-bar rounded-pill bg-success"
                role="progressbar"
              ></motion.div>
            </div>

            {/* Scrollable Playlist */}
            <div
              className="lesson-list overflow-auto pe-1 d-flex flex-column gap-2"
              style={{ maxHeight: "550px", scrollbarWidth: "thin" }}
            >
              {lessons.length === 0 ? (
                <div className="text-center py-4 text-muted small">
                  No lessons published yet.
                </div>
              ) : (
                lessons.map((lesson) => {
                  const isSelected = currentLesson?.id === lesson.id;
                  const isCompleted =
                    progressMap[lesson.id]?.is_completed || false;

                  return (
                    <div
                      key={lesson.id}
                      onClick={() => setCurrentLesson(lesson)}
                      className={`p-3 rounded-3 d-flex align-items-center justify-content-between transition-all ${
                        isSelected
                          ? isCompleted
                            ? "bg-success text-white shadow-sm"
                            : "bg-primary text-white shadow-sm"
                          : isCompleted
                            ? "bg-success bg-opacity-10 text-success border border-success border-opacity-25"
                            : "bg-light text-dark"
                      }`}
                      style={{ cursor: "pointer" }}
                    >
                      <div className="d-flex align-items-center gap-3 text-truncate">
                        <div
                          className={`rounded-circle d-flex align-items-center justify-content-center fw-bold flex-shrink-0 ${
                            isSelected
                              ? isCompleted
                                ? "bg-white text-success"
                                : "bg-white text-primary"
                              : isCompleted
                                ? "bg-success text-white"
                                : "bg-white text-secondary shadow-sm"
                          }`}
                          style={{
                            width: "32px",
                            height: "32px",
                            fontSize: "12px",
                          }}
                        >
                          {isCompleted ? (
                            <i className="bi bi-check-lg"></i>
                          ) : (
                            lesson.position
                          )}
                        </div>
                        <div className="text-truncate">
                          <h6
                            className={`fw-bold mb-0 small text-truncate ${
                              isSelected
                                ? "text-white"
                                : isCompleted
                                  ? "text-success"
                                  : "text-dark"
                            }`}
                          >
                            {lesson.title}
                          </h6>
                          <span
                            className={`d-block ${
                              isSelected ? "text-white-50" : "text-muted"
                            }`}
                            style={{ fontSize: "11px" }}
                          >
                            {lesson.duration_seconds
                              ? `${Math.round(lesson.duration_seconds / 60)} mins`
                              : "Video Lesson"}
                          </span>
                        </div>
                      </div>

                      {/* Quick Toggle Checkmark Button */}
                      <button
                        type="button"
                        title={
                          isCompleted ? "Mark incomplete" : "Mark complete"
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleToggleComplete(lesson.id);
                        }}
                        className={`btn btn-sm p-1 border-0 shadow-none ${
                          isSelected
                            ? "text-white"
                            : isCompleted
                              ? "text-success"
                              : "text-muted"
                        }`}
                      >
                        <i
                          className={`bi ${
                            isCompleted
                              ? "bi-check-circle-fill fs-5"
                              : "bi-circle fs-5"
                          }`}
                        ></i>
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default StudentCoursePlayerPage;
