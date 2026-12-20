import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useParams, Link } from "react-router-dom";
import axios from "axios";

interface Course {
  id: string;
  category_id: string;
  title: string;
  slug: string;
  description: string;
  thumbnail_url?: string | null;
  price: number;
  status: "DRAFT" | "PUBLISHED" | "UNPUBLISHED";
}

interface Lesson {
  id: string;
  course_id: string;
  title: string;
  description?: string | null;
  video_url: string;
  duration_seconds?: number | null;
  position: number;
  is_preview: number | boolean;
}

interface Instructor {
  instructor_id: string;
  instructor_name: string;
  bio?: string | null;
  profile_image?: string | null;
}

interface Skill {
  id: string;
  name: string;
}

interface CourseSkillItem {
  course_id?: string;
  skill_id?: string;
  id?: string;
  position?: number;
  skill_name?: string;
  name?: string;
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

export function CourseDetailPage() {
  const params = useParams<{ id?: string; categoryId?: string }>();
  const courseId = params.id || params.categoryId;

  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [courseSkills, setCourseSkills] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Enrollment Request Form State
  const [fullName, setFullName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [enrolling, setEnrolling] = useState<boolean>(false);
  const [enrollMessage, setEnrollMessage] = useState<{
    success: boolean;
    text: string;
  } | null>(null);

  useEffect(() => {
    let isMounted = true;

    const fetchCourseDetails = async () => {
      if (!courseId) {
        if (isMounted) {
          setError("Invalid course ID provided.");
          setLoading(false);
        }
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const [
          courseRes,
          lessonsRes,
          instructorsRes,
          courseSkillsRes,
          allSkillsRes,
        ] = await Promise.all([
          axios
            .get(`${API_BASE_URL}/api/courses/${courseId}`)
            .catch(() => ({ data: null })),
          axios
            .get(`${API_BASE_URL}/api/lessons/course/${courseId}`)
            .catch(() =>
              axios
                .get(`${API_BASE_URL}/api/courses/${courseId}/lessons`)
                .catch(() => ({ data: [] })),
            ),
          axios
            .get(`${API_BASE_URL}/api/course-instructors/${courseId}`)
            .catch(() => ({ data: [] })),
          axios
            .get(`${API_BASE_URL}/api/course-skills/course/${courseId}`)
            .catch(() =>
              axios
                .get(`${API_BASE_URL}/api/course-skills`)
                .catch(() => ({ data: [] })),
            ),
          axios.get(`${API_BASE_URL}/api/skills`).catch(() => ({ data: [] })),
        ]);

        if (!isMounted) return;

        const courseData = courseRes.data?.data || courseRes.data;
        if (!courseData) {
          throw new Error("Course not found or unavailable.");
        }

        const skillsCatalog = extractArray<Skill>(allSkillsRes.data, "skills");
        const skillNameMap = new Map<string, string>(
          skillsCatalog.map((s) => [s.id, s.name]),
        );

        const rawCourseSkills = extractArray<CourseSkillItem>(
          courseSkillsRes.data,
          "courseSkills",
        )
          .filter((item) => !item.course_id || item.course_id === courseId)
          .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

        const resolvedSkills = rawCourseSkills
          .map((item) => {
            const lookupId = item.skill_id || item.id || "";
            return (
              item.skill_name ||
              item.name ||
              skillNameMap.get(lookupId) ||
              ""
            ).trim();
          })
          .filter(Boolean);

        setCourse(courseData);
        setLessons(extractArray<Lesson>(lessonsRes.data, "lessons"));
        setInstructors(
          extractArray<Instructor>(instructorsRes.data, "assignments"),
        );
        setCourseSkills(Array.from(new Set(resolvedSkills)));
      } catch (err: unknown) {
        if (isMounted) {
          setError((err as Error).message || "Failed to load course details.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchCourseDetails();

    return () => {
      isMounted = false;
    };
  }, [courseId]);

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail || !password || !courseId) {
      setEnrollMessage({
        success: false,
        text: "Please enter your full name, email address, and password.",
      });
      return;
    }

    if (password.length < 6) {
      setEnrollMessage({
        success: false,
        text: "Password must be at least 6 characters long.",
      });
      return;
    }

    try {
      setEnrolling(true);
      setEnrollMessage(null);

      const response = await axios.post(
        `${API_BASE_URL}/api/enrollment-requests`,
        {
          full_name: trimmedName,
          email: trimmedEmail,
          password,
          course_id: courseId,
        },
        { withCredentials: true },
      );

      setEnrollMessage({
        success: true,
        text:
          response.data?.message ||
          "Enrollment request submitted. An administrator will review your request shortly.",
      });
      setFullName("");
      setEmail("");
      setPassword("");
    } catch (err: unknown) {
      const apiMessage = axios.isAxiosError(err)
        ? err.response?.data?.message || err.message
        : "Failed to submit enrollment request. Please try again.";

      setEnrollMessage({
        success: false,
        text: apiMessage,
      });
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) {
    return (
      <div className="min-vh-100 d-flex flex-column align-items-center justify-content-center bg-light">
        <div
          className="spinner-border text-primary shadow-sm"
          role="status"
          style={{ width: "3.5rem", height: "3.5rem" }}
        >
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="text-secondary mt-3 fw-medium">
          Loading course curriculum...
        </p>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light py-5 px-3">
        <div
          className="card border-0 shadow-lg rounded-4 p-5 text-center bg-white"
          style={{ maxWidth: "480px", width: "100%" }}
        >
          <div className="mb-3 text-danger">
            <i className="bi bi-exclamation-octagon display-4"></i>
          </div>
          <h3 className="fw-bold text-dark mb-2">Course Unavailable</h3>
          <p className="text-secondary mb-4">
            {error ||
              "The requested course could not be found or has been archived."}
          </p>
          <Link
            to="/courses"
            className="btn btn-primary rounded-pill px-4 py-2 fw-semibold shadow-sm"
          >
            <i className="bi bi-arrow-left me-2"></i>Back to Catalog
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-light min-vh-100 pb-5">
      {/* --- HERO HEADER --- */}
      <header className="bg-dark text-white py-5 position-relative overflow-hidden shadow">
        <div
          className="position-absolute top-0 start-0 w-100 h-100"
          style={{
            backgroundImage: `url('${course.thumbnail_url || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=1920&auto=format&fit=crop"}')`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            opacity: 0.15,
          }}
        ></div>
        <div className="container py-4 position-relative z-1">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <nav aria-label="breadcrumb" className="mb-3">
              <ol className="breadcrumb mb-0 small">
                <li className="breadcrumb-item">
                  <Link
                    to="/courses"
                    className="text-white-50 text-decoration-none hover-white"
                  >
                    Courses
                  </Link>
                </li>
                <li
                  className="breadcrumb-item active text-white-50"
                  aria-current="page"
                >
                  Details
                </li>
              </ol>
            </nav>

            <div className="d-flex flex-wrap gap-2 align-items-center mb-3">
              <span className="badge bg-primary bg-opacity-25 text-primary border border-primary border-opacity-25 px-3 py-1 rounded-pill fw-semibold">
                {course.status}
              </span>
            </div>

            <h1 className="display-5 fw-bold text-white mb-3 tracking-tight">
              {course.title}
            </h1>
            <p className="lead text-white-50 max-w-2xl mb-4 fs-6 lh-base">
              {course.description}
            </p>

            <div className="d-flex flex-wrap gap-3 gap-sm-4 align-items-center text-white-50 small">
              <div>
                <i className="bi bi-journal-richtext text-primary me-2"></i>
                <span className="fw-semibold text-white">
                  {lessons.length}
                </span>{" "}
                Structured Lessons
              </div>
              <div>
                <i className="bi bi-person-badge text-primary me-2"></i>
                <span className="fw-semibold text-white">
                  {instructors.length || 1}
                </span>{" "}
                Expert Instructor(s)
              </div>
              {courseSkills.length > 0 && (
                <div>
                  <i className="bi bi-patch-check text-primary me-2"></i>
                  <span className="fw-semibold text-white">
                    {courseSkills.length}
                  </span>{" "}
                  Skills Gained
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </header>

      {/* --- MAIN CONTENT & ENROLLMENT SIDEBAR --- */}
      <div className="container py-5">
        <div className="row g-4 g-lg-5">
          {/* Left Column: Overview, Curriculum & Instructors */}
          <div className="col-lg-8">
            {/* Overview Card */}
            <div className="card border-0 shadow-sm rounded-4 p-3 p-sm-4 p-md-5 mb-4 bg-white">
              <h3 className="fw-bold text-dark mb-3 h4">Course Overview</h3>
              <p className="text-secondary lh-lg mb-4">{course.description}</p>

              <div className="p-3 p-sm-4 bg-light rounded-4 border-start border-4 border-primary">
                <h5 className="fw-bold text-dark mb-3 h6 text-uppercase tracking-wider">
                  Skills You Will Obtain Upon Completion
                </h5>

                {courseSkills.length > 0 ? (
                  <div className="d-flex flex-wrap gap-2 mw-100">
                    {courseSkills.map((skill) => (
                      <span
                        key={skill}
                        className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 px-3 py-2 rounded-3 rounded-sm-pill fw-semibold d-inline-flex align-items-start align-items-sm-center gap-2 text-wrap text-start lh-sm mw-100"
                        style={{ maxWidth: "100%", fontSize: "0.82rem" }}
                      >
                        <i className="bi bi-check-circle-fill flex-shrink-0 mt-0.5 mt-sm-0"></i>
                        <span className="text-break">{skill}</span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-secondary small mb-0">
                    Practical hands-on skills and core competencies covered
                    throughout the course lessons.
                  </p>
                )}
              </div>
            </div>

            {/* Curriculum Card */}
            <div className="card border-0 shadow-sm rounded-4 p-3 p-sm-4 p-md-5 mb-4 bg-white">
              <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
                <h3 className="fw-bold text-dark mb-0 h4">Course Curriculum</h3>
                <span className="badge bg-primary-subtle text-primary px-3 py-2 rounded-pill fw-semibold">
                  {lessons.length} Modules
                </span>
              </div>

              {lessons.length === 0 ? (
                <div className="text-center py-5 text-secondary bg-light rounded-4 p-4">
                  <i className="bi bi-journal-bookmark display-5 opacity-50 mb-2 d-block"></i>
                  <p className="mb-0 fw-medium">
                    Curriculum modules are currently being updated. Check back
                    soon!
                  </p>
                </div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {lessons.map((lesson, idx) => (
                    <div
                      key={lesson.id}
                      className="p-3 p-md-3.5 bg-light rounded-3 border-0 d-flex flex-column flex-md-row align-md-items-center justify-content-between gap-3 transition hover-bg-white shadow-xs"
                    >
                      <div className="d-flex align-items-center gap-3 min-w-0">
                        <div
                          className="bg-primary bg-opacity-10 text-primary rounded-circle fw-bold d-flex align-items-center justify-content-center shadow-xs flex-shrink-0"
                          style={{
                            width: "40px",
                            height: "40px",
                          }}
                        >
                          {lesson.position || idx + 1}
                        </div>
                        <div className="min-w-0">
                          <h6 className="fw-bold text-dark mb-1 text-break">
                            {lesson.title}
                          </h6>
                          <p className="text-secondary small mb-0 text-truncate">
                            {lesson.description ||
                              "Core foundational instructional module."}
                          </p>
                        </div>
                      </div>
                      <div className="align-self-start align-self-md-center flex-shrink-0">
                        {lesson.is_preview ? (
                          <span className="badge bg-success-subtle text-success border border-success border-opacity-25 px-3 py-1.5 rounded-pill fw-semibold small">
                            <i className="bi bi-play-circle me-1"></i>Preview
                          </span>
                        ) : (
                          <span className="badge bg-secondary-subtle text-secondary px-3 py-1.5 rounded-pill fw-semibold small">
                            <i className="bi bi-lock me-1"></i>Locked
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Instructors Card */}
            {instructors.length > 0 && (
              <div className="card border-0 shadow-sm rounded-4 p-3 p-sm-4 p-md-5 bg-white">
                <h3 className="fw-bold text-dark mb-4 h4">
                  Meet Your Instructor(s)
                </h3>
                <div className="row g-4">
                  {instructors.map((inst) => (
                    <div key={inst.instructor_id} className="col-md-6">
                      <div className="d-flex align-items-center gap-3 p-3.5 bg-light rounded-4 h-100 border-0">
                        <img
                          src={
                            inst.profile_image ||
                            "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150"
                          }
                          alt={inst.instructor_name}
                          className="rounded-circle object-fit-cover shadow-xs border border-2 border-white flex-shrink-0"
                          style={{
                            width: "64px",
                            height: "64px",
                          }}
                        />
                        <div className="min-w-0">
                          <h5 className="fw-bold text-dark mb-1 h6 text-break">
                            {inst.instructor_name}
                          </h5>
                          <p className="text-secondary small mb-0 lh-sm">
                            {inst.bio ||
                              "Senior Technical Instructor & Software Architect."}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Sticky Enrollment Sidebar */}
          <div className="col-lg-4">
            <div
              className="card border-0 shadow-lg rounded-4 p-3 p-sm-4 bg-white sticky-top"
              style={{ top: "6rem", zIndex: 10 }}
            >
              <div
                className="position-relative rounded-3 overflow-hidden mb-4 shadow-xs"
                style={{ height: "190px" }}
              >
                <img
                  src={
                    course.thumbnail_url ||
                    "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=600&auto=format&fit=crop"
                  }
                  alt={course.title}
                  className="w-100 h-100 object-fit-cover"
                />
                <div className="position-absolute top-0 end-0 m-3">
                  <span className="badge bg-dark bg-opacity-85 text-white px-3.5 py-2 rounded-pill fs-6 fw-bold shadow-sm">
                    ${Number(course.price).toFixed(2)}
                  </span>
                </div>
              </div>

              <h4 className="fw-bold text-dark mb-2 h5">Request Enrollment</h4>
              <p className="text-secondary small mb-4">
                Submit your name, email, and password to request access. Once an
                admin approves your request, your student account and course
                enrollment are activated.
              </p>

              {enrollMessage && (
                <div
                  className={`alert ${enrollMessage.success ? "alert-success" : "alert-danger"} border-0 rounded-3 small p-3 mb-4 shadow-xs`}
                  role="alert"
                >
                  <i
                    className={`bi ${enrollMessage.success ? "bi-check-circle-fill" : "bi-exclamation-triangle-fill"} me-2`}
                  ></i>
                  {enrollMessage.text}
                </div>
              )}

              <form
                onSubmit={handleEnroll}
                className="d-flex flex-column gap-3"
              >
                <div>
                  <label className="form-label small fw-semibold text-dark">
                    Full Name
                  </label>
                  <input
                    type="text"
                    className="form-control bg-light border-0 shadow-none py-2.5 px-3 rounded-3 fs-6"
                    placeholder="e.g. Nabil Yahya"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="form-label small fw-semibold text-dark">
                    Email Address
                  </label>
                  <input
                    type="email"
                    className="form-control bg-light border-0 shadow-none py-2.5 px-3 rounded-3 fs-6"
                    placeholder="e.g. student@eduvortex.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="form-label small fw-semibold text-dark">
                    Password
                  </label>
                  <input
                    type="password"
                    className="form-control bg-light border-0 shadow-none py-2.5 px-3 rounded-3 fs-6"
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-lg rounded-pill fw-semibold shadow-sm w-100 mt-2 py-3 fs-6"
                  disabled={enrolling}
                >
                  {enrolling ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        role="status"
                        aria-hidden="true"
                      ></span>
                      Submitting Request...
                    </>
                  ) : (
                    "Submit Enrollment Request"
                  )}
                </button>
              </form>

              <hr className="text-muted opacity-25 my-4" />

              <div className="d-flex flex-column gap-2.5 text-secondary small fw-medium">
                <div className="d-flex align-items-center gap-2">
                  <i className="bi bi-shield-check text-success fs-5"></i>{" "}
                  Lifetime access to course lessons
                </div>
                <div className="d-flex align-items-center gap-2">
                  <i className="bi bi-award text-warning fs-5"></i> Official
                  certificate of completion
                </div>
                <div className="d-flex align-items-center gap-2">
                  <i className="bi bi-headset text-primary fs-5"></i> Dedicated
                  instructor Q&A support
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CourseDetailPage;
