import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";

interface Lesson {
  id: string;
  course_id: string;
  title: string;
  description?: string | null;
  video_url: string;
  duration_seconds?: number | null;
  position: number;
  is_preview: boolean;
  created_at: string;
  updated_at: string;
}

interface Course {
  id: string;
  title: string;
  description?: string;
  thumbnail_url?: string;
}

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3000";

// Helper function to safely extract arrays from various API response shapes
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

export function AdminLessonsPage() {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Selected Course Modal State
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [showCourseModal, setShowCourseModal] = useState<boolean>(false);

  // Lesson Create / Edit Modal State
  const [showLessonModal, setShowLessonModal] = useState<boolean>(false);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [currentLessonId, setCurrentLessonId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    course_id: "",
    title: "",
    description: "",
    duration_seconds: "",
    position: "1",
    is_preview: false,
    video_url: "",
  });
  const [videoFile, setVideoFile] = useState<File | null>(null);

  const [formSubmitting, setFormSubmitting] = useState<boolean>(false);
  const [actionMessage, setActionMessage] = useState<{
    success: boolean;
    text: string;
  } | null>(null);

  // Fetch initial data
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [lessonsRes, coursesRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/lessons`, { withCredentials: true }),
        axios
          .get(`${API_BASE_URL}/api/courses`, { withCredentials: true })
          .catch(() => ({ data: [] })),
      ]);

      const lessonItems = extractArray<Lesson>(lessonsRes.data, "lessons");
      setLessons(
        lessonItems.length > 0
          ? lessonItems
          : extractArray<Lesson>(lessonsRes.data, "data"),
      );

      const courseItems = extractArray<Course>(coursesRes.data, "courses");
      setCourses(
        courseItems.length > 0
          ? courseItems
          : extractArray<Course>(coursesRes.data, "data"),
      );
    } catch (err: unknown) {
      console.error("Failed to load curriculum records:", err);
      setError(
        "Unable to retrieve curriculum records. Please check your permissions.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadInitialData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [lessonsRes, coursesRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/lessons`, { withCredentials: true }),
          axios
            .get(`${API_BASE_URL}/api/courses`, { withCredentials: true })
            .catch(() => ({ data: [] })),
        ]);

        if (!isMounted) return;

        const lessonItems = extractArray<Lesson>(lessonsRes.data, "lessons");
        setLessons(
          lessonItems.length > 0
            ? lessonItems
            : extractArray<Lesson>(lessonsRes.data, "data"),
        );

        const courseItems = extractArray<Course>(coursesRes.data, "courses");
        setCourses(
          courseItems.length > 0
            ? courseItems
            : extractArray<Course>(coursesRes.data, "data"),
        );
      } catch (err: unknown) {
        if (!isMounted) return;
        console.error("Failed to load curriculum records:", err);
        setError(
          "Unable to retrieve curriculum records. Please check your permissions.",
        );
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadInitialData();

    return () => {
      isMounted = false;
    };
  }, []);

  // Open Course Details Modal
  const handleOpenCourseModal = (course: Course) => {
    setSelectedCourse(course);
    setShowCourseModal(true);
  };

  // Open Lesson Create Modal (Pre-binding the course)
  const handleOpenCreateLessonModal = (courseId: string) => {
    setIsEditing(false);
    setCurrentLessonId(null);
    const courseLessons = lessons.filter((l) => l.course_id === courseId);
    setFormData({
      course_id: courseId,
      title: "",
      description: "",
      duration_seconds: "",
      position: String(courseLessons.length + 1),
      is_preview: false,
      video_url: "",
    });
    setVideoFile(null);
    setShowLessonModal(true);
  };

  // Open Lesson Edit Modal
  const handleOpenEditLessonModal = (lesson: Lesson) => {
    setIsEditing(true);
    setCurrentLessonId(lesson.id);
    setFormData({
      course_id: lesson.course_id,
      title: lesson.title,
      description: lesson.description || "",
      duration_seconds: lesson.duration_seconds
        ? String(lesson.duration_seconds)
        : "",
      position: String(lesson.position),
      is_preview: lesson.is_preview,
      video_url: lesson.video_url || "",
    });
    setVideoFile(null);
    setShowLessonModal(true);
  };

  // Handle Lesson Submit (Create or Update)
  const handleSubmitLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setFormSubmitting(true);
      setActionMessage(null);

      const dataPayload = new FormData();
      dataPayload.append("course_id", formData.course_id);
      dataPayload.append("title", formData.title);
      dataPayload.append("description", formData.description);
      dataPayload.append("duration_seconds", formData.duration_seconds);
      dataPayload.append("position", formData.position);
      dataPayload.append("is_preview", String(formData.is_preview));
      if (formData.video_url) {
        dataPayload.append("video_url", formData.video_url);
      }
      if (videoFile) {
        dataPayload.append("video", videoFile);
      }

      if (isEditing && currentLessonId) {
        const response = await axios.patch(
          `${API_BASE_URL}/api/lessons/${currentLessonId}`,
          dataPayload,
          {
            withCredentials: true,
            headers: { "Content-Type": "multipart/form-data" },
          },
        );

        const updated = response.data?.data || response.data;
        setLessons((prev) =>
          prev.map((item) =>
            item.id === currentLessonId ? { ...item, ...updated } : item,
          ),
        );
        setActionMessage({
          success: true,
          text: "Lesson successfully updated.",
        });
      } else {
        const response = await axios.post(
          `${API_BASE_URL}/api/lessons`,
          dataPayload,
          {
            withCredentials: true,
            headers: { "Content-Type": "multipart/form-data" },
          },
        );

        const newLesson = response.data?.data || response.data;
        setLessons((prev) => [newLesson, ...prev]);
        setActionMessage({
          success: true,
          text: "Lesson successfully created.",
        });
        fetchData();
      }

      setShowLessonModal(false);
    } catch (err: unknown) {
      console.error("Lesson operation failed:", err);
      setActionMessage({
        success: false,
        text: "Operation failed. Please verify video file size and inputs.",
      });
    } finally {
      setFormSubmitting(false);
    }
  };

  // Delete Lesson
  const handleDeleteLesson = async (id: string) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this lesson and its video file?",
      )
    )
      return;

    try {
      await axios.delete(`${API_BASE_URL}/api/lessons/${id}`, {
        withCredentials: true,
      });

      setLessons((prev) => prev.filter((l) => l.id !== id));
      setActionMessage({ success: true, text: "Lesson successfully deleted." });
    } catch (err: unknown) {
      console.error("Failed to delete lesson:", err);
      setActionMessage({
        success: false,
        text: "Failed to delete lesson record.",
      });
    }
  };

  // Filter courses based on search query
  const filteredCourses = useMemo(() => {
    return courses.filter((c) => {
      const query = searchQuery.toLowerCase();
      const matchesCourse =
        c.title.toLowerCase().includes(query) ||
        (c.description && c.description.toLowerCase().includes(query));

      // Also check if any lesson inside this course matches the search
      const courseLessons = lessons.filter((l) => l.course_id === c.id);
      const matchesLesson = courseLessons.some(
        (l) =>
          l.title.toLowerCase().includes(query) ||
          (l.description && l.description.toLowerCase().includes(query)),
      );

      return matchesCourse || matchesLesson;
    });
  }, [courses, lessons, searchQuery]);

  return (
    <div className="container-fluid py-4 px-4 bg-light min-vh-100">
      {/* Header */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 gap-3">
        <div>
          <span className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 px-3 py-1.5 rounded-pill fw-semibold mb-2">
            🛡️ Admin Dashboard
          </span>
          <h1 className="h3 fw-bold text-dark mb-1">
            Course Curriculum Manager
          </h1>
          <p className="text-secondary small mb-0">
            Select a course to manage its lesson modules, video streams, and
            content sequence.
          </p>
        </div>
        <button
          className="btn btn-outline-primary rounded-pill px-4 fw-semibold shadow-xs d-flex align-items-center gap-2"
          onClick={fetchData}
        >
          <i className="bi bi-arrow-clockwise"></i> Refresh Curriculum
        </button>
      </div>

      {/* Feedback Alert */}
      {actionMessage && (
        <div
          className={`alert ${actionMessage.success ? "alert-success" : "alert-danger"} border-0 rounded-4 shadow-xs p-3 mb-4 d-flex align-items-center justify-content-between`}
          role="alert"
        >
          <div className="d-flex align-items-center gap-2">
            <i
              className={`bi ${actionMessage.success ? "bi-check-circle-fill" : "bi-exclamation-triangle-fill"} fs-5`}
            ></i>
            <span className="small fw-medium">{actionMessage.text}</span>
          </div>
          <button
            type="button"
            className="btn-close small"
            onClick={() => setActionMessage(null)}
          ></button>
        </div>
      )}

      {/* Search Bar */}
      <div className="card border-0 shadow-sm rounded-4 p-3 mb-4 bg-white">
        <div className="input-group">
          <span className="input-group-text bg-light border-0 text-secondary ps-3">
            <i className="bi bi-search"></i>
          </span>
          <input
            type="text"
            className="form-control bg-light border-0 shadow-none py-2 px-2"
            placeholder="Search courses or lessons by title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Course Grid */}
      {error && (
        <div className="alert alert-danger border-0 rounded-3 p-4 mb-4 shadow-xs">
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-6">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="text-secondary small mt-2">Loading courses...</p>
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="text-center py-6 px-3 bg-white rounded-4 shadow-sm">
          <i className="bi bi-journal-x display-5 text-secondary opacity-50 mb-3 d-block"></i>
          <h5 className="fw-bold text-dark mb-1">No Courses Found</h5>
          <p className="text-secondary small mb-0">
            No courses match your search query.
          </p>
        </div>
      ) : (
        <div className="row g-4">
          {filteredCourses.map((course, idx) => {
            const courseLessons = lessons.filter(
              (l) => l.course_id === course.id,
            );
            return (
              <motion.div
                key={course.id}
                className="col-12 col-md-6 col-xl-4"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: idx * 0.04 }}
              >
                <div className="card border-0 shadow-sm rounded-4 bg-white h-100 overflow-hidden d-flex flex-column">
                  <div className="card-body p-4 d-flex flex-column justify-content-between flex-grow-1">
                    <div>
                      <div className="d-flex justify-content-between align-items-center mb-3">
                        <span className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 px-3 py-1.5 rounded-pill fw-semibold fs-xs">
                          {courseLessons.length} Lesson
                          {courseLessons.length === 1 ? "" : "s"}
                        </span>
                        <span className="text-secondary fs-xs font-monospace">
                          ID: {course.id.substring(0, 8)}...
                        </span>
                      </div>
                      <h4 className="fw-bold text-dark mb-2 h5">
                        {course.title}
                      </h4>
                      <p className="text-secondary small mb-4 text-truncate-2">
                        {course.description ||
                          "No course description available."}
                      </p>
                    </div>

                    <button
                      className="btn btn-primary rounded-pill w-100 py-2.5 fw-semibold shadow-xs d-flex align-items-center justify-content-center gap-2"
                      onClick={() => handleOpenCourseModal(course)}
                    >
                      <i className="bi bi-folder2-open"></i> Manage Curriculum (
                      {courseLessons.length})
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* --- COURSE LESSONS MANAGEMENT MODAL --- */}
      <AnimatePresence>
        {showCourseModal && selectedCourse && (
          <div
            className="modal show fade d-block"
            tabIndex={-1}
            style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
          >
            <motion.div
              className="modal-dialog modal-dialog-centered modal-xl"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
            >
              <div className="modal-content border-0 shadow-lg rounded-4 p-4 bg-white">
                <div className="modal-header border-0 pb-2">
                  <div>
                    <span className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 px-3 py-1 rounded-pill fw-semibold fs-xs mb-1">
                      Course Curriculum
                    </span>
                    <h3 className="fw-bold text-dark mb-0 h4">
                      {selectedCourse.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    className="btn-close shadow-none"
                    onClick={() => setShowCourseModal(false)}
                  ></button>
                </div>

                <div className="modal-body py-3">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <span className="text-secondary small fw-medium">
                      Total Lessons:{" "}
                      {
                        lessons.filter((l) => l.course_id === selectedCourse.id)
                          .length
                      }
                    </span>
                    <button
                      className="btn btn-primary btn-sm rounded-pill px-3 py-1.5 fw-semibold shadow-xs d-flex align-items-center gap-1.5"
                      onClick={() =>
                        handleOpenCreateLessonModal(selectedCourse.id)
                      }
                    >
                      <i className="bi bi-plus-lg"></i> Add Lesson to Course
                    </button>
                  </div>

                  {lessons.filter((l) => l.course_id === selectedCourse.id)
                    .length === 0 ? (
                    <div className="text-center py-5 bg-light rounded-4">
                      <i className="bi bi-play-btn display-5 text-secondary opacity-50 mb-2 d-block"></i>
                      <h6 className="fw-bold text-dark">
                        No Lessons Added Yet
                      </h6>
                      <p className="text-secondary small mb-0">
                        Click "Add Lesson to Course" to upload videos and build
                        the curriculum.
                      </p>
                    </div>
                  ) : (
                    <div className="table-responsive">
                      <table className="table table-hover align-middle mb-0">
                        <thead className="bg-light text-secondary uppercase fs-xs fw-bold tracking-wider">
                          <tr>
                            <th className="py-3 px-3">Pos</th>
                            <th className="py-3 px-3">Lesson Title</th>
                            <th className="py-3 px-3">Duration</th>
                            <th className="py-3 px-3">Access</th>
                            <th className="py-3 px-3 text-end">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {lessons
                            .filter((l) => l.course_id === selectedCourse.id)
                            .sort((a, b) => a.position - b.position)
                            .map((lesson) => (
                              <tr key={lesson.id}>
                                <td className="py-3 px-3 fw-bold text-primary">
                                  #{lesson.position}
                                </td>
                                <td className="py-3 px-3">
                                  <h6 className="fw-bold text-dark mb-0 fs-6">
                                    {lesson.title}
                                  </h6>
                                  <span className="text-secondary fs-xs">
                                    {lesson.description ||
                                      "No description provided"}
                                  </span>
                                </td>
                                <td className="py-3 px-3 text-secondary small">
                                  {lesson.duration_seconds
                                    ? `${Math.floor(lesson.duration_seconds / 60)}m ${lesson.duration_seconds % 60}s`
                                    : "N/A"}
                                </td>
                                <td className="py-3 px-3">
                                  <span
                                    className={`badge px-2.5 py-1 rounded-pill fw-semibold fs-xs ${
                                      lesson.is_preview
                                        ? "bg-success-subtle text-success border border-success border-opacity-25"
                                        : "bg-secondary-subtle text-secondary border border-secondary border-opacity-25"
                                    }`}
                                  >
                                    {lesson.is_preview ? "Preview" : "Locked"}
                                  </span>
                                </td>
                                <td className="py-3 px-3 text-end">
                                  <div className="d-flex justify-content-end gap-2">
                                    {lesson.video_url && (
                                      <a
                                        href={lesson.video_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="btn btn-outline-secondary btn-sm rounded-pill px-3 py-1 fw-semibold shadow-xs"
                                        title="Watch Video"
                                      >
                                        <i className="bi bi-play-fill me-1"></i>{" "}
                                        Watch
                                      </a>
                                    )}
                                    <button
                                      className="btn btn-outline-primary btn-sm rounded-pill px-3 py-1 fw-semibold shadow-xs"
                                      onClick={() =>
                                        handleOpenEditLessonModal(lesson)
                                      }
                                      title="Edit Lesson"
                                    >
                                      <i className="bi bi-pencil me-1"></i> Edit
                                    </button>
                                    <button
                                      className="btn btn-outline-danger btn-sm rounded-pill px-3 py-1 fw-semibold shadow-xs"
                                      onClick={() =>
                                        handleDeleteLesson(lesson.id)
                                      }
                                      title="Remove Lesson"
                                    >
                                      <i className="bi bi-trash me-1"></i>{" "}
                                      Remove
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="modal-footer border-0 pt-2">
                  <button
                    type="button"
                    className="btn btn-light rounded-pill px-4 fw-semibold text-secondary"
                    onClick={() => setShowCourseModal(false)}
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- CREATE / EDIT LESSON MODAL --- */}
      <AnimatePresence>
        {showLessonModal && (
          <div
            className="modal show fade d-block"
            tabIndex={-1}
            style={{ backgroundColor: "rgba(0,0,0,0.6)", zIndex: 1060 }}
          >
            <motion.div
              className="modal-dialog modal-dialog-centered modal-lg"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
            >
              <div className="modal-content border-0 shadow-lg rounded-4 p-3 bg-white">
                <div className="modal-header border-0 pb-0">
                  <h5 className="modal-title fw-bold text-dark">
                    {isEditing ? "Edit Lesson Details" : "Add New Lesson"}
                  </h5>
                  <button
                    type="button"
                    className="btn-close shadow-none"
                    onClick={() => setShowLessonModal(false)}
                  ></button>
                </div>
                <form onSubmit={handleSubmitLesson}>
                  <div className="modal-body py-4">
                    <div className="row g-3">
                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold text-dark">
                          Parent Course
                        </label>
                        <select
                          className="form-select bg-light border-0 shadow-none py-2.5 px-3 rounded-3"
                          value={formData.course_id}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              course_id: e.target.value,
                            })
                          }
                          required
                        >
                          <option value="">Select course...</option>
                          {courses.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.title}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold text-dark">
                          Lesson Title
                        </label>
                        <input
                          type="text"
                          className="form-control bg-light border-0 shadow-none py-2.5 px-3 rounded-3"
                          placeholder="e.g. Introduction to Routing"
                          value={formData.title}
                          onChange={(e) =>
                            setFormData({ ...formData, title: e.target.value })
                          }
                          required
                        />
                      </div>

                      <div className="col-12">
                        <label className="form-label small fw-semibold text-dark">
                          Description
                        </label>
                        <textarea
                          className="form-control bg-light border-0 shadow-none py-2 px-3 rounded-3"
                          rows={2}
                          placeholder="Brief overview of what students will learn..."
                          value={formData.description}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              description: e.target.value,
                            })
                          }
                        ></textarea>
                      </div>

                      <div className="col-12 col-md-4">
                        <label className="form-label small fw-semibold text-dark">
                          Curriculum Position
                        </label>
                        <input
                          type="number"
                          className="form-control bg-light border-0 shadow-none py-2.5 px-3 rounded-3"
                          value={formData.position}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              position: e.target.value,
                            })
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
                          className="form-control bg-light border-0 shadow-none py-2.5 px-3 rounded-3"
                          placeholder="e.g. 350"
                          value={formData.duration_seconds}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              duration_seconds: e.target.value,
                            })
                          }
                        />
                      </div>

                      <div className="col-12 col-md-4 d-flex align-items-center pt-4">
                        <div className="form-check form-switch">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            id="isPreviewSwitch"
                            checked={formData.is_preview}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                is_preview: e.target.checked,
                              })
                            }
                          />
                          <label
                            className="form-check-label small fw-semibold text-dark ms-2"
                            htmlFor="isPreviewSwitch"
                          >
                            Free Preview Lesson
                          </label>
                        </div>
                      </div>

                      <div className="col-12">
                        <label className="form-label small fw-semibold text-dark">
                          Upload Video File (Cloudflare R2 / S3)
                        </label>
                        <input
                          type="file"
                          className="form-control bg-light border-0 shadow-none py-2.5 px-3 rounded-3"
                          accept="video/mp4,video/webm,video/quicktime"
                          onChange={(e) =>
                            setVideoFile(e.target.files?.[0] || null)
                          }
                        />
                        <div className="form-text small text-secondary mt-1">
                          {isEditing
                            ? "Leave blank to keep the existing lesson video."
                            : "Select an MP4/WebM video file to upload."}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="modal-footer border-0 pt-0">
                    <button
                      type="button"
                      className="btn btn-light rounded-pill px-4 fw-semibold text-secondary"
                      onClick={() => setShowLessonModal(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary rounded-pill px-4 fw-semibold shadow-sm"
                      disabled={formSubmitting}
                    >
                      {formSubmitting ? (
                        <>
                          <span
                            className="spinner-border spinner-border-sm me-2"
                            role="status"
                            aria-hidden="true"
                          ></span>
                          Saving Lesson...
                        </>
                      ) : isEditing ? (
                        "Update Lesson"
                      ) : (
                        "Upload & Create Lesson"
                      )}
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

export default AdminLessonsPage;
