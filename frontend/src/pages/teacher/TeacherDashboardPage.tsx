import { useContext, useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { AuthContext } from "../../context/user/AuthContext";

interface CourseAssignment {
  course_id: string;
  instructor_id: string;
  assigned_at?: string;
  course_title?: string;
  instructor_name?: string;
}

interface CourseItem {
  id: string;
  title: string;
  slug?: string;
  description?: string;
  thumbnail_url?: string | null;
  price?: number | string;
  status?: string;
  category_id?: string;
}

interface LessonItem {
  id: string;
  course_id: string;
  title: string;
  description?: string | null;
  video_url?: string | null;
  duration_seconds?: number | null;
  position?: number;
  is_preview?: number | boolean;
}

interface DashboardPayload {
  assignments: CourseAssignment[];
  courses: CourseItem[];
  lessons: LessonItem[];
}

interface LessonFormState {
  course_id: string;
  title: string;
  description: string;
  position: string;
  duration_seconds: string;
  is_preview: boolean;
  video_url: string;
}

const API_BASE_URL = (
  import.meta.env.VITE_SERVER_URL || "http://localhost:3000"
).replace(/\/+$/, "");

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
});

const extractArray = <T,>(payload: unknown, key: string): T[] => {
  if (Array.isArray(payload)) return payload as T[];

  if (!payload || typeof payload !== "object") return [];

  const record = payload as Record<string, unknown>;
  const data = record.data;

  if (Array.isArray(data)) return data as T[];

  if (data && typeof data === "object") {
    const nested = (data as Record<string, unknown>)[key];

    if (Array.isArray(nested)) return nested as T[];
  }

  if (Array.isArray(record[key])) {
    return record[key] as T[];
  }

  return [];
};

const formatDate = (value?: string): string => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const formatDuration = (seconds?: number | null): string | null => {
  if (!seconds || seconds <= 0) return null;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

const getErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message || error.message;
  }

  if (error instanceof Error) return error.message;

  return "Failed to load teacher dashboard.";
};

export function TeacherDashboardPage() {
  const auth = useContext(AuthContext);
  const user = auth?.user;

  const [assignments, setAssignments] = useState<CourseAssignment[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [lessons, setLessons] = useState<LessonItem[]>([]);

  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "danger";
    text: string;
  } | null>(null);

  const [showLessonModal, setShowLessonModal] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [submittingLesson, setSubmittingLesson] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [formData, setFormData] = useState<LessonFormState>({
    course_id: "",
    title: "",
    description: "",
    position: "1",
    duration_seconds: "",
    is_preview: false,
    video_url: "",
  });

  const fetchDashboardData =
    useCallback(async (): Promise<DashboardPayload> => {
      const [assignmentsRes, coursesRes, lessonsRes] = await Promise.all([
        api.get("/api/course-instructors"),
        api.get("/api/courses").catch(() => ({ data: [] })),
        api.get("/api/lessons").catch(() => ({ data: [] })),
      ]);

      const allAssignments = extractArray<CourseAssignment>(
        assignmentsRes.data,
        "assignments",
      );

      const allCourses = extractArray<CourseItem>(coursesRes.data, "courses");

      const allLessons = extractArray<LessonItem>(lessonsRes.data, "lessons");

      const teacherId = user?.id;
      const teacherName = user?.full_name?.trim().toLowerCase();

      const myAssignments = allAssignments.filter((item) => {
        if (teacherId && item.instructor_id === teacherId) {
          return true;
        }

        return Boolean(
          teacherName &&
          item.instructor_name &&
          item.instructor_name.trim().toLowerCase() === teacherName,
        );
      });

      return {
        assignments: myAssignments,
        courses: allCourses,
        lessons: allLessons,
      };
    }, [user?.id, user?.full_name]);

  const loadDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const payload = await fetchDashboardData();

      setAssignments(payload.assignments);
      setCourses(payload.courses);
      setLessons(payload.lessons);

      setSelectedCourseId((previous) => {
        if (
          previous &&
          payload.assignments.some(
            (assignment) => assignment.course_id === previous,
          )
        ) {
          return previous;
        }

        return payload.assignments[0]?.course_id ?? null;
      });
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [fetchDashboardData]);

  useEffect(() => {
    let active = true;

    const init = async () => {
      try {
        setLoading(true);
        setError(null);

        const payload = await fetchDashboardData();

        if (!active) return;

        setAssignments(payload.assignments);
        setCourses(payload.courses);
        setLessons(payload.lessons);

        setSelectedCourseId((previous) => {
          if (
            previous &&
            payload.assignments.some(
              (assignment) => assignment.course_id === previous,
            )
          ) {
            return previous;
          }

          return payload.assignments[0]?.course_id ?? null;
        });
      } catch (err: unknown) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    };

    init();

    return () => {
      active = false;
    };
  }, [fetchDashboardData]);

  const openCreateModal = (courseId: string) => {
    const courseLessonCount = lessons.filter(
      (lesson) => lesson.course_id === courseId,
    ).length;

    setEditingLessonId(null);
    setUploadProgress(0);
    setFormData({
      course_id: courseId,
      title: "",
      description: "",
      position: String(courseLessonCount + 1),
      duration_seconds: "",
      is_preview: false,
      video_url: "",
    });
    setVideoFile(null);
    setShowLessonModal(true);
  };

  const openEditModal = (lesson: LessonItem) => {
    setEditingLessonId(lesson.id);
    setUploadProgress(0);
    setFormData({
      course_id: lesson.course_id,
      title: lesson.title,
      description: lesson.description || "",
      position: String(lesson.position ?? 1),
      duration_seconds: lesson.duration_seconds
        ? String(lesson.duration_seconds)
        : "",
      is_preview: Boolean(lesson.is_preview),
      video_url: lesson.video_url || "",
    });
    setVideoFile(null);
    setShowLessonModal(true);
  };

  const closeLessonModal = () => {
    if (submittingLesson) return;
    setShowLessonModal(false);
    setEditingLessonId(null);
    setVideoFile(null);
    setUploadProgress(0);
  };

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.course_id || !formData.title.trim()) return;

    try {
      setSubmittingLesson(true);
      setUploadProgress(0);
      setFeedback(null);

      const payload = new FormData();
      payload.append("course_id", formData.course_id);
      payload.append("title", formData.title.trim());
      payload.append("description", formData.description.trim());
      payload.append("position", String(Number(formData.position) || 1));
      if (formData.duration_seconds.trim()) {
        payload.append(
          "duration_seconds",
          String(Number(formData.duration_seconds)),
        );
      }
      payload.append("is_preview", String(formData.is_preview));
      if (formData.video_url.trim()) {
        payload.append("video_url", formData.video_url.trim());
      }
      if (videoFile) {
        payload.append("video", videoFile);
      }

      const uploadConfig = {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 0,
        onUploadProgress: (progressEvent: {
          loaded: number;
          total?: number;
        }) => {
          if (progressEvent.total) {
            setUploadProgress(
              Math.round((progressEvent.loaded * 100) / progressEvent.total),
            );
          }
        },
      };

      if (editingLessonId) {
        const res = await api.patch(
          `/api/lessons/${editingLessonId}`,
          payload,
          uploadConfig,
        );
        const updated = res.data?.data || res.data;

        setLessons((prev) =>
          prev.map((item) =>
            item.id === editingLessonId
              ? {
                  ...item,
                  ...updated,
                  title: updated?.title ?? formData.title.trim(),
                  description:
                    updated?.description ??
                    (formData.description.trim() || null),
                  position:
                    updated?.position ?? (Number(formData.position) || 1),
                  is_preview: updated?.is_preview ?? formData.is_preview,
                }
              : item,
          ),
        );
        setSelectedCourseId(formData.course_id);
        setFeedback({
          type: "success",
          text: "Lesson updated successfully.",
        });
      } else {
        const res = await api.post("/api/lessons", payload, uploadConfig);
        const created = res.data?.data || res.data;

        if (created && created.id) {
          setLessons((prev) => [...prev, created as LessonItem]);
        } else {
          await loadDashboardData();
        }
        setSelectedCourseId(formData.course_id);
        setFeedback({
          type: "success",
          text: "Lesson added successfully.",
        });
      }

      setShowLessonModal(false);
      setEditingLessonId(null);
      setVideoFile(null);
    } catch (err: unknown) {
      setFeedback({
        type: "danger",
        text: getErrorMessage(err) || "Failed to save lesson.",
      });
    } finally {
      setSubmittingLesson(false);
      setUploadProgress(0);
    }
  };

  const handleDeleteLesson = async (lesson: LessonItem) => {
    if (!window.confirm(`Delete lesson "${lesson.title}"?`)) return;

    try {
      setActionId(lesson.id);
      setFeedback(null);
      await api.delete(`/api/lessons/${lesson.id}`);
      setLessons((prev) => prev.filter((item) => item.id !== lesson.id));
      setFeedback({
        type: "success",
        text: `Deleted lesson "${lesson.title}".`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: "danger",
        text: getErrorMessage(err) || "Failed to delete lesson.",
      });
    } finally {
      setActionId(null);
    }
  };

  const courseMap = useMemo(
    () => new Map(courses.map((course) => [course.id, course])),
    [courses],
  );

  const assignedCourseIds = useMemo(
    () => new Set(assignments.map((assignment) => assignment.course_id)),
    [assignments],
  );

  const myLessons = useMemo(
    () => lessons.filter((lesson) => assignedCourseIds.has(lesson.course_id)),
    [lessons, assignedCourseIds],
  );

  const publishedCount = assignments.filter(
    (assignment) => courseMap.get(assignment.course_id)?.status === "PUBLISHED",
  ).length;

  const selectedCourse = useMemo(
    () => (selectedCourseId ? courseMap.get(selectedCourseId) : undefined),
    [courseMap, selectedCourseId],
  );

  const selectedAssignment = useMemo(
    () =>
      selectedCourseId
        ? assignments.find((a) => a.course_id === selectedCourseId)
        : undefined,
    [assignments, selectedCourseId],
  );

  const selectedCourseTitle =
    selectedAssignment?.course_title ||
    selectedCourse?.title ||
    selectedCourseId ||
    "";

  const activeLessons = useMemo(
    () =>
      selectedCourseId
        ? lessons
            .filter((lesson) => lesson.course_id === selectedCourseId)
            .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
        : [],
    [lessons, selectedCourseId],
  );

  const displayTeacherName =
    user?.full_name?.trim() || user?.email?.split("@")[0] || "Instructor";

  return (
    <div className="bg-light min-vh-100 py-4 py-md-5">
      <div className="container-fluid px-3 px-md-4 px-xl-5">
        {/* Top Hero Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="card border-0 shadow-sm rounded-4 bg-white p-4 mb-4"
        >
          <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3">
            <div>
              <div className="d-flex align-items-center gap-2 mb-2">
                <span className="badge bg-primary bg-opacity-10 text-primary rounded-pill px-3 py-1.5 fw-semibold">
                  <i className="bi bi-mortarboard-fill me-1.5" />
                  Instructor Workspace
                </span>
                <span className="text-secondary small">
                  {user?.email || "Authenticated Instructor"}
                </span>
              </div>

              <h1 className="h2 fw-bold text-dark mb-1">
                Welcome back, {displayTeacherName}
              </h1>

              <p className="text-secondary small mb-0">
                Select an assigned course to organize lessons, upload videos,
                and keep your syllabus up to date.
              </p>
            </div>

            <div className="d-flex flex-wrap align-items-center gap-2">
              {selectedCourseId && (
                <button
                  type="button"
                  className="btn btn-primary rounded-pill px-4 py-2 fw-semibold shadow-sm d-flex align-items-center gap-2"
                  onClick={() => openCreateModal(selectedCourseId)}
                >
                  <i className="bi bi-plus-lg" />
                  <span>Add Lesson</span>
                </button>
              )}

              <button
                type="button"
                className="btn btn-outline-secondary rounded-pill px-3 py-2 fw-medium d-flex align-items-center gap-2"
                onClick={loadDashboardData}
                disabled={loading}
              >
                <i className="bi bi-arrow-clockwise" />
                <span>Refresh</span>
              </button>

              <Link
                to="/courses"
                className="btn btn-light border rounded-pill px-3 py-2 fw-semibold text-dark d-flex align-items-center gap-2"
              >
                <i className="bi bi-collection-play text-primary" />
                <span>All Courses</span>
              </Link>
            </div>
          </div>
        </motion.div>

        {/* Feedback Alert */}
        <AnimatePresence>
          {feedback && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className={`alert alert-${feedback.type} alert-dismissible fade show border-0 shadow-sm rounded-4 px-4 py-3 mb-4 d-flex align-items-center justify-content-between`}
              role="alert"
            >
              <div className="d-flex align-items-center gap-2">
                <i
                  className={`bi ${
                    feedback.type === "success"
                      ? "bi-check-circle-fill"
                      : "bi-exclamation-triangle-fill"
                  } fs-5`}
                />
                <span className="small fw-semibold">{feedback.text}</span>
              </div>
              <button
                type="button"
                className="btn-close"
                aria-label="Close"
                onClick={() => setFeedback(null)}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* KPI Cards */}
        <div className="row g-3 g-xl-4 mb-4">
          <div className="col-sm-6 col-xl-4">
            <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
              <div className="d-flex justify-content-between align-items-start mb-3">
                <div>
                  <span className="text-secondary small fw-semibold text-uppercase d-block mb-1">
                    Assigned Courses
                  </span>
                  <h2 className="fw-bold text-dark mb-0 display-6">
                    {assignments.length}
                  </h2>
                </div>
                <div
                  className="bg-primary bg-opacity-10 text-primary rounded-4 d-flex align-items-center justify-content-center flex-shrink-0"
                  style={{ width: "48px", height: "48px" }}
                >
                  <i className="bi bi-journal-bookmark-fill fs-4" />
                </div>
              </div>
              <span className="small text-secondary">
                {publishedCount} published{" "}
                {publishedCount === 1 ? "course" : "courses"}
              </span>
            </div>
          </div>

          <div className="col-sm-6 col-xl-4">
            <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
              <div className="d-flex justify-content-between align-items-start mb-3">
                <div>
                  <span className="text-secondary small fw-semibold text-uppercase d-block mb-1">
                    Total Lessons
                  </span>
                  <h2 className="fw-bold text-dark mb-0 display-6">
                    {myLessons.length}
                  </h2>
                </div>
                <div
                  className="bg-success bg-opacity-10 text-success rounded-4 d-flex align-items-center justify-content-center flex-shrink-0"
                  style={{ width: "48px", height: "48px" }}
                >
                  <i className="bi bi-play-btn-fill fs-4" />
                </div>
              </div>
              <span className="small text-secondary">
                Across {assignments.length} assigned{" "}
                {assignments.length === 1 ? "course" : "courses"}
              </span>
            </div>
          </div>

          <div className="col-sm-12 col-xl-4">
            <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
              <div className="d-flex justify-content-between align-items-start mb-3">
                <div>
                  <span className="text-secondary small fw-semibold text-uppercase d-block mb-1">
                    Active Course Focus
                  </span>
                  <h4 className="fw-bold text-dark mb-0 text-truncate">
                    {selectedCourseTitle || "None Selected"}
                  </h4>
                </div>
                <div
                  className="bg-info bg-opacity-10 text-info rounded-4 d-flex align-items-center justify-content-center flex-shrink-0"
                  style={{ width: "48px", height: "48px" }}
                >
                  <i className="bi bi-layers-half fs-4" />
                </div>
              </div>
              <span className="small text-secondary">
                {selectedCourseId
                  ? `${activeLessons.length} ${
                      activeLessons.length === 1 ? "lesson" : "lessons"
                    } in syllabus`
                  : "Pick a course below to manage lessons"}
              </span>
            </div>
          </div>
        </div>

        {/* Main Content */}
        {loading ? (
          <div className="card border-0 shadow-sm rounded-4 p-5 bg-white text-center">
            <div
              className="spinner-border text-primary mx-auto"
              role="status"
              style={{ width: "2.5rem", height: "2.5rem" }}
            >
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="text-secondary small fw-medium mt-3 mb-0">
              Loading your assigned courses and lessons...
            </p>
          </div>
        ) : error ? (
          <div className="card border-0 shadow-sm rounded-4 p-5 bg-white text-center">
            <div
              className="bg-danger bg-opacity-10 text-danger rounded-circle d-inline-flex align-items-center justify-content-center mx-auto mb-3"
              style={{ width: "56px", height: "56px" }}
            >
              <i className="bi bi-exclamation-octagon fs-3" />
            </div>
            <h5 className="fw-bold text-dark mb-1">Could Not Load Dashboard</h5>
            <p className="text-secondary small mb-3">{error}</p>
            <button
              type="button"
              className="btn btn-primary rounded-pill px-4 py-2 fw-semibold"
              onClick={loadDashboardData}
            >
              Try Again
            </button>
          </div>
        ) : (
          <div className="row g-4 align-items-start">
            {/* Left Column: Assigned Courses */}
            <div className="col-lg-5">
              <div className="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
                <div className="p-4 border-bottom d-flex justify-content-between align-items-center">
                  <div>
                    <h5 className="fw-bold text-dark mb-0">
                      My Assigned Courses
                    </h5>
                    <p className="text-secondary small mb-0 mt-0.5">
                      Click a course to inspect and edit its lessons
                    </p>
                  </div>
                  <span className="badge bg-primary bg-opacity-10 text-primary rounded-pill px-3 py-1.5 fw-semibold">
                    {assignments.length}
                  </span>
                </div>

                <div className="p-3 p-md-4">
                  {assignments.length === 0 ? (
                    <div className="text-center py-5 bg-light rounded-4 px-3">
                      <i className="bi bi-folder2-open display-5 text-secondary opacity-50 d-block mb-2" />
                      <h6 className="fw-bold text-dark mb-1">
                        No Courses Assigned Yet
                      </h6>
                      <p className="text-secondary small mb-0">
                        Courses assigned to you by an administrator will appear
                        here.
                      </p>
                    </div>
                  ) : (
                    <div className="d-flex flex-column gap-2.5">
                      {assignments.map((assignment) => {
                        const course = courseMap.get(assignment.course_id);
                        const title =
                          assignment.course_title ||
                          course?.title ||
                          assignment.course_id;
                        const lessonCount = lessons.filter(
                          (lesson) => lesson.course_id === assignment.course_id,
                        ).length;
                        const isSelected =
                          selectedCourseId === assignment.course_id;

                        return (
                          <div
                            key={`${assignment.course_id}-${assignment.instructor_id}`}
                            role="button"
                            tabIndex={0}
                            onClick={() =>
                              setSelectedCourseId(assignment.course_id)
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                setSelectedCourseId(assignment.course_id);
                              }
                            }}
                            className={`rounded-4 p-3 border transition ${
                              isSelected
                                ? "border-primary bg-primary bg-opacity-10 shadow-xs"
                                : "border-light bg-light"
                            }`}
                            style={{ cursor: "pointer" }}
                          >
                            <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                              <h6 className="fw-bold text-dark mb-0">
                                {title}
                              </h6>
                              {course?.status && (
                                <span
                                  className={`badge rounded-pill px-2.5 py-1 fw-semibold ${
                                    course.status === "PUBLISHED"
                                      ? "bg-success-subtle text-success"
                                      : "bg-secondary-subtle text-secondary"
                                  }`}
                                >
                                  {course.status}
                                </span>
                              )}
                            </div>

                            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-1">
                              <div className="d-flex flex-wrap gap-3 text-secondary small">
                                <span>
                                  <i className="bi bi-play-circle me-1 text-primary" />
                                  {lessonCount}{" "}
                                  {lessonCount === 1 ? "lesson" : "lessons"}
                                </span>
                                <span>
                                  <i className="bi bi-calendar3 me-1 text-primary" />
                                  {formatDate(assignment.assigned_at)}
                                </span>
                              </div>

                              <Link
                                to={`/courses/${assignment.course_id}`}
                                onClick={(e) => e.stopPropagation()}
                                className="btn btn-sm btn-white border rounded-pill px-3 py-1 fw-semibold text-dark bg-white"
                              >
                                View
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Course Lessons Manager */}
            <div className="col-lg-7">
              <div className="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
                <div className="p-4 border-bottom d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3">
                  <div>
                    <div className="d-flex align-items-center gap-2">
                      <h5 className="fw-bold text-dark mb-0">Course Lessons</h5>
                      <span className="badge bg-primary bg-opacity-10 text-primary rounded-pill px-2.5 py-1 fw-semibold">
                        {activeLessons.length}
                      </span>
                    </div>
                    <p className="text-secondary small mb-0 mt-0.5">
                      {selectedCourseId
                        ? `Managing syllabus for ${selectedCourseTitle}`
                        : "Select a course to manage its lessons"}
                    </p>
                  </div>

                  {selectedCourseId && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm rounded-pill px-3.5 py-2 fw-semibold d-flex align-items-center gap-1.5 align-self-start align-self-sm-center"
                      onClick={() => openCreateModal(selectedCourseId)}
                    >
                      <i className="bi bi-plus-lg" />
                      <span>Add Lesson</span>
                    </button>
                  )}
                </div>

                <div className="p-3 p-md-4">
                  {!selectedCourseId ? (
                    <div className="text-center py-5 bg-light rounded-4 px-3">
                      <i className="bi bi-list-ul display-5 text-secondary opacity-50 d-block mb-2" />
                      <h6 className="fw-bold text-dark mb-1">
                        No Course Selected
                      </h6>
                      <p className="text-secondary small mb-0">
                        Choose one of your assigned courses on the left to view
                        and edit its lessons.
                      </p>
                    </div>
                  ) : activeLessons.length === 0 ? (
                    <div className="text-center py-5 bg-light rounded-4 px-3">
                      <i className="bi bi-film display-5 text-secondary opacity-50 d-block mb-2" />
                      <h6 className="fw-bold text-dark mb-1">No Lessons Yet</h6>
                      <p className="text-secondary small mb-3">
                        This course does not have any lessons yet. Add your
                        first lesson to get started.
                      </p>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm rounded-pill px-4 py-2 fw-semibold"
                        onClick={() => openCreateModal(selectedCourseId)}
                      >
                        <i className="bi bi-plus-lg me-1" />
                        Add First Lesson
                      </button>
                    </div>
                  ) : (
                    <div className="d-flex flex-column gap-2.5">
                      {activeLessons.map((lesson, index) => {
                        const isBusy = actionId === lesson.id;
                        const durationLabel = formatDuration(
                          lesson.duration_seconds,
                        );

                        return (
                          <div
                            key={lesson.id}
                            className="p-3 rounded-4 bg-light border border-light d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3"
                          >
                            <div className="d-flex align-items-start align-items-sm-center gap-3 min-w-0">
                              <span
                                className="bg-primary text-white fw-bold rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                                style={{
                                  width: "32px",
                                  height: "32px",
                                  fontSize: "13px",
                                }}
                              >
                                {lesson.position ?? index + 1}
                              </span>

                              <div className="min-w-0">
                                <div className="d-flex flex-wrap align-items-center gap-2">
                                  <span className="fw-bold text-dark small text-truncate">
                                    {lesson.title}
                                  </span>
                                  <span
                                    className={`badge rounded-pill px-2.5 py-0.5 fw-semibold ${
                                      lesson.is_preview
                                        ? "bg-success-subtle text-success"
                                        : "bg-secondary-subtle text-secondary"
                                    }`}
                                  >
                                    {lesson.is_preview ? "Preview" : "Lesson"}
                                  </span>
                                  {durationLabel && (
                                    <span className="text-secondary small">
                                      <i className="bi bi-clock me-1" />
                                      {durationLabel}
                                    </span>
                                  )}
                                </div>

                                {lesson.description && (
                                  <p className="text-secondary small mb-0 mt-1 text-truncate">
                                    {lesson.description}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="d-flex align-items-center gap-2 align-self-end align-self-sm-center flex-shrink-0">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => openEditModal(lesson)}
                                className="btn btn-outline-primary btn-sm rounded-pill px-3 py-1 fw-semibold d-flex align-items-center gap-1"
                              >
                                <i className="bi bi-pencil" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleDeleteLesson(lesson)}
                                className="btn btn-outline-danger btn-sm rounded-pill px-3 py-1 fw-semibold d-flex align-items-center gap-1"
                              >
                                <i className="bi bi-trash" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Create / Update Lesson Modal */}
      <AnimatePresence>
        {showLessonModal && (
          <div
            className="modal fade show d-block"
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            style={{ backgroundColor: "rgba(15, 23, 42, 0.55)" }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2 }}
              className="modal-dialog modal-dialog-centered modal-lg"
            >
              <div className="modal-content border-0 shadow-lg rounded-4 bg-white overflow-hidden">
                <form onSubmit={handleSaveLesson}>
                  <div className="modal-header border-0 pt-4 px-4 pb-2">
                    <div>
                      <span className="badge bg-primary bg-opacity-10 text-primary rounded-pill px-3 py-1 fw-semibold mb-1">
                        Curriculum Editor
                      </span>
                      <h5 className="modal-title fw-bold text-dark mb-0">
                        {editingLessonId ? "Update Lesson" : "Add New Lesson"}
                      </h5>
                    </div>
                    <button
                      type="button"
                      className="btn-close"
                      aria-label="Close"
                      onClick={closeLessonModal}
                      disabled={submittingLesson}
                    />
                  </div>

                  <div className="modal-body px-4 py-3">
                    <div className="row g-3">
                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold text-dark">
                          Course
                        </label>
                        <select
                          className="form-select bg-light border-0 rounded-3 py-2.5 px-3"
                          value={formData.course_id}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              course_id: e.target.value,
                            }))
                          }
                          required
                        >
                          <option value="">Select course...</option>
                          {assignments.map((assignment) => {
                            const c = courseMap.get(assignment.course_id);
                            const label =
                              assignment.course_title ||
                              c?.title ||
                              assignment.course_id;
                            return (
                              <option
                                key={assignment.course_id}
                                value={assignment.course_id}
                              >
                                {label}
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold text-dark">
                          Lesson Title
                        </label>
                        <input
                          type="text"
                          className="form-control bg-light border-0 rounded-3 py-2.5 px-3"
                          placeholder="e.g. Introduction to Routing"
                          value={formData.title}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              title: e.target.value,
                            }))
                          }
                          required
                        />
                      </div>

                      <div className="col-12">
                        <label className="form-label small fw-semibold text-dark">
                          Description
                        </label>
                        <textarea
                          rows={2}
                          className="form-control bg-light border-0 rounded-3 py-2 px-3"
                          placeholder="Brief lesson summary or key takeaways..."
                          value={formData.description}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              description: e.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="col-12 col-md-4">
                        <label className="form-label small fw-semibold text-dark">
                          Lesson Order
                        </label>
                        <input
                          type="number"
                          min={1}
                          className="form-control bg-light border-0 rounded-3 py-2.5 px-3"
                          value={formData.position}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              position: e.target.value,
                            }))
                          }
                          required
                        />
                      </div>

                      <div className="col-12 col-md-4">
                        <label className="form-label small fw-semibold text-dark">
                          Duration (Seconds)
                        </label>
                        <input
                          type="number"
                          min={0}
                          className="form-control bg-light border-0 rounded-3 py-2.5 px-3"
                          placeholder="e.g. 300"
                          value={formData.duration_seconds}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              duration_seconds: e.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="col-12 col-md-4 d-flex align-items-end">
                        <div className="p-2.5 px-3 bg-light rounded-3 w-100">
                          <div className="form-check form-switch mb-0">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              id="lessonPreviewToggle"
                              checked={formData.is_preview}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  is_preview: e.target.checked,
                                }))
                              }
                            />
                            <label
                              className="form-check-label small fw-semibold text-dark ms-1"
                              htmlFor="lessonPreviewToggle"
                            >
                              Free Preview
                            </label>
                          </div>
                        </div>
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold text-dark">
                          Video URL (Optional)
                        </label>
                        <input
                          type="text"
                          className="form-control bg-light border-0 rounded-3 py-2.5 px-3"
                          placeholder="https://..."
                          value={formData.video_url}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              video_url: e.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold text-dark">
                          Upload Video File (Optional)
                        </label>
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/quicktime"
                          className="form-control bg-light border-0 rounded-3 py-2 px-3"
                          onChange={(e) =>
                            setVideoFile(e.target.files?.[0] || null)
                          }
                        />
                      </div>

                      {submittingLesson && videoFile && (
                        <div className="col-12">
                          <div className="p-3 bg-light rounded-3">
                            <div className="d-flex justify-content-between small fw-semibold text-dark mb-1.5">
                              <span>Uploading video file...</span>
                              <span>{uploadProgress}%</span>
                            </div>
                            <div
                              className="progress rounded-pill bg-white"
                              style={{ height: "8px" }}
                            >
                              <div
                                className="progress-bar progress-bar-striped progress-bar-animated bg-primary"
                                style={{ width: `${uploadProgress}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="modal-footer border-0 pt-2 pb-4 px-4 gap-2">
                    <button
                      type="button"
                      className="btn btn-light rounded-pill px-4 py-2 fw-semibold text-secondary"
                      onClick={closeLessonModal}
                      disabled={submittingLesson}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary rounded-pill px-4 py-2 fw-semibold"
                      disabled={submittingLesson}
                    >
                      {submittingLesson
                        ? videoFile
                          ? `Uploading ${uploadProgress}%...`
                          : "Saving..."
                        : editingLessonId
                          ? "Update Lesson"
                          : "Save Lesson"}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default TeacherDashboardPage;
