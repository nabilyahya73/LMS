import React, { useContext, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { AuthContext } from "../context/user/AuthContext";

interface PackageCourseItem {
  course_id: string;
  title: string;
  slug?: string;
  description?: string;
  thumbnail_url?: string | null;
  price?: number | string;
  position: number;
}

interface CoursePackageDetail {
  id: string;
  title: string;
  slug: string;
  description: string;
  thumbnail_url: string | null;
  price: number | string;
  discount_id?: string | null;
  status: "DRAFT" | "PUBLISHED" | "UNPUBLISHED";
  created_at?: string;
  courses?: PackageCourseItem[];
}

const API_BASE_URL = (
  import.meta.env.VITE_SERVER_URL || "http://localhost:3000"
).replace(/\/+$/, "");

export function PackageDetailPage() {
  const { id } = useParams<{ id: string }>();
  const auth = useContext(AuthContext);
  const user = auth?.user;

  const [pkg, setPkg] = useState<CoursePackageDetail | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(id));
  const [errorMsg, setErrorMsg] = useState<string | null>(
    id ? null : "Package ID is missing.",
  );

  // Enrollment Request Form State (lazy-initialized from user if already loaded)
  const [fullName, setFullName] = useState<string>(() =>
    typeof user?.full_name === "string" ? user.full_name.trim() : "",
  );
  const [email, setEmail] = useState<string>(() =>
    typeof user?.email === "string" ? user.email.trim() : "",
  );
  const [password, setPassword] = useState<string>("");
  const [enrolling, setEnrolling] = useState<boolean>(false);
  const [enrollMessage, setEnrollMessage] = useState<{
    success: boolean;
    text: string;
  } | null>(null);

  // Keep user-derived fallbacks if auth resolves after mount
  const effectiveFullName =
    fullName ||
    (typeof user?.full_name === "string" ? user.full_name.trim() : "");
  const effectiveEmail =
    email || (typeof user?.email === "string" ? user.email.trim() : "");

  useEffect(() => {
    if (!id) return;

    const controller = new AbortController();

    async function fetchPackageDetail(packageId: string) {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(`${API_BASE_URL}/api/packages/${packageId}`, {
          credentials: "include",
          signal: controller.signal,
        });
        const json = await res.json();

        if (!res.ok) {
          throw new Error(json?.message || "Failed to load package details.");
        }

        const loaded: CoursePackageDetail | null =
          json?.data?.package ?? json?.package ?? json?.data ?? null;

        if (!loaded || !loaded.id) {
          throw new Error("Package not found.");
        }

        setPkg(loaded);
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Unable to load package details right now.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void fetchPackageDetail(id);
    return () => controller.abort();
  }, [id]);

  const metrics = useMemo(() => {
    const orderedCourses = [...(pkg?.courses ?? [])].sort(
      (a, b) => a.position - b.position,
    );
    const bundlePrice = Math.max(0, Number(pkg?.price || 0));
    const individualTotal = orderedCourses.reduce(
      (sum, c) => sum + Math.max(0, Number(c.price || 0)),
      0,
    );
    const savingsAmount =
      individualTotal > bundlePrice ? individualTotal - bundlePrice : 0;
    const savingsPercent =
      individualTotal > 0 && savingsAmount > 0
        ? Math.round((savingsAmount / individualTotal) * 100)
        : 0;

    return {
      orderedCourses,
      bundlePrice,
      individualTotal,
      savingsAmount,
      savingsPercent,
    };
  }, [pkg]);

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkg?.id) return;

    const trimmedName = effectiveFullName.trim();
    const trimmedEmail = effectiveEmail.trim();

    if (!trimmedName || !trimmedEmail || !password) {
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
          package_id: pkg.id,
        },
        { withCredentials: true },
      );

      setEnrollMessage({
        success: true,
        text:
          response.data?.message ||
          "Package enrollment request submitted! An administrator will review your request shortly.",
      });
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
      <div className="min-vh-100 bg-light d-flex flex-column align-items-center justify-content-center py-5">
        <div className="spinner-border text-primary mb-3" role="status" />
        <p className="text-secondary small mb-0">
          Loading course package details...
        </p>
      </div>
    );
  }

  if (errorMsg || !pkg) {
    return (
      <div className="min-vh-100 bg-light py-5">
        <div className="container">
          <div
            className="card border-0 shadow-sm rounded-4 p-5 text-center bg-white mx-auto"
            style={{ maxWidth: "560px" }}
          >
            <div
              className="bg-danger bg-opacity-10 text-danger rounded-circle d-inline-flex align-items-center justify-content-center mx-auto mb-3"
              style={{ width: "56px", height: "56px" }}
            >
              <i className="bi bi-exclamation-triangle-fill fs-4"></i>
            </div>
            <h4 className="fw-bold text-dark mb-2">Package Not Available</h4>
            <p className="text-secondary small mb-4">
              {errorMsg || "The requested course package could not be found."}
            </p>
            <div>
              <Link
                to="/packages"
                className="btn btn-primary rounded-pill px-4 py-2 small fw-semibold"
              >
                <i className="bi bi-arrow-left me-1.5"></i>
                Back to All Packages
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-light min-vh-100 pb-5">
      {/* Top Breadcrumb & Hero Banner */}
      <section className="bg-white border-bottom py-4 py-md-5">
        <div className="container">
          <nav aria-label="breadcrumb" className="mb-3">
            <ol className="breadcrumb small mb-0">
              <li className="breadcrumb-item">
                <Link to="/" className="text-decoration-none text-secondary">
                  Home
                </Link>
              </li>
              <li className="breadcrumb-item">
                <Link
                  to="/packages"
                  className="text-decoration-none text-secondary"
                >
                  Packages
                </Link>
              </li>
              <li
                className="breadcrumb-item active text-dark fw-semibold"
                aria-current="page"
              >
                {pkg.title}
              </li>
            </ol>
          </nav>

          <div className="row align-items-center g-4">
            <div className="col-lg-8">
              <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
                <span className="badge bg-primary bg-opacity-10 text-primary rounded-pill px-3 py-1.5 fw-semibold">
                  <i className="bi bi-boxes me-1.5"></i>
                  Complete Learning Bundle
                </span>
                <span className="badge bg-light text-dark border rounded-pill px-3 py-1.5">
                  <i className="bi bi-journal-bookmark-fill text-primary me-1.5"></i>
                  {metrics.orderedCourses.length}{" "}
                  {metrics.orderedCourses.length === 1 ? "Course" : "Courses"}{" "}
                  Included
                </span>
                {metrics.savingsPercent > 0 && (
                  <span className="badge bg-success text-white rounded-pill px-3 py-1.5 fw-semibold">
                    Save {metrics.savingsPercent}% ($
                    {metrics.savingsAmount.toFixed(2)} OFF)
                  </span>
                )}
              </div>

              <h1 className="display-6 fw-bold text-dark mb-3">{pkg.title}</h1>
              <p className="text-secondary mb-0" style={{ lineHeight: 1.7 }}>
                {pkg.description}
              </p>
            </div>

            <div className="col-lg-4">
              <div
                className="rounded-4 overflow-hidden border bg-primary bg-opacity-10 shadow-xs"
                style={{ height: "210px" }}
              >
                {pkg.thumbnail_url ? (
                  <img
                    src={pkg.thumbnail_url}
                    alt={pkg.title}
                    className="w-100 h-100 object-fit-cover"
                  />
                ) : (
                  <div className="w-100 h-100 d-flex flex-column align-items-center justify-content-center text-primary p-3 text-center">
                    <i className="bi bi-collection-play-fill display-4 mb-2"></i>
                    <span className="fw-semibold small">
                      Structured Multi-Course Track
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Two-Column Content */}
      <div className="container mt-4">
        <div className="row g-4 align-items-start">
          {/* Left Column: Bundle Highlights + Included Courses Roadmap */}
          <div className="col-lg-7 col-xl-8 d-flex flex-column gap-4">
            <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
              <h5 className="fw-bold text-dark mb-3">
                What You Get in This Package
              </h5>
              <div className="row g-3">
                <div className="col-sm-4">
                  <div className="p-3 rounded-3 bg-light h-100">
                    <div className="text-primary mb-1">
                      <i className="bi bi-layers-fill fs-5"></i>
                    </div>
                    <div className="fw-bold text-dark small">
                      {metrics.orderedCourses.length} Step-by-Step Courses
                    </div>
                    <div
                      className="text-secondary"
                      style={{ fontSize: "12px" }}
                    >
                      Ordered sequence from foundations to mastery
                    </div>
                  </div>
                </div>

                <div className="col-sm-4">
                  <div className="p-3 rounded-3 bg-light h-100">
                    <div className="text-success mb-1">
                      <i className="bi bi-piggy-bank-fill fs-5"></i>
                    </div>
                    <div className="fw-bold text-dark small">
                      {metrics.savingsAmount > 0
                        ? `Save $${metrics.savingsAmount.toFixed(2)}`
                        : "All-In-One Access"}
                    </div>
                    <div
                      className="text-secondary"
                      style={{ fontSize: "12px" }}
                    >
                      {metrics.individualTotal > 0
                        ? `Total individual value: $${metrics.individualTotal.toFixed(2)}`
                        : "Single enrollment activates every course"}
                    </div>
                  </div>
                </div>

                <div className="col-sm-4">
                  <div className="p-3 rounded-3 bg-light h-100">
                    <div className="text-primary mb-1">
                      <i className="bi bi-patch-check-fill fs-5"></i>
                    </div>
                    <div className="fw-bold text-dark small">
                      Unified Activation
                    </div>
                    <div
                      className="text-secondary"
                      style={{ fontSize: "12px" }}
                    >
                      One approval unlocks all included courses
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="card border-0 shadow-sm rounded-4 p-4 bg-white">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <div>
                  <h4 className="h5 fw-bold text-dark mb-1">
                    Included Courses Roadmap
                  </h4>
                  <p className="text-secondary small mb-0">
                    Complete these courses in order or explore any individual
                    syllabus below.
                  </p>
                </div>
                <span className="badge bg-primary bg-opacity-10 text-primary rounded-pill px-3 py-1.5">
                  {metrics.orderedCourses.length}{" "}
                  {metrics.orderedCourses.length === 1 ? "Course" : "Courses"}
                </span>
              </div>

              {metrics.orderedCourses.length === 0 ? (
                <div className="text-center py-4 text-muted small border border-dashed rounded-3">
                  No courses have been assigned to this package yet.
                </div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {metrics.orderedCourses.map((course, index) => (
                    <div
                      key={course.course_id}
                      className="p-3 p-md-4 rounded-4 border bg-light bg-opacity-50 d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3"
                    >
                      <div className="d-flex align-items-start gap-3">
                        <div
                          className="bg-primary text-white rounded-3 d-flex align-items-center justify-content-center fw-bold flex-shrink-0 shadow-2xs"
                          style={{ width: "38px", height: "38px" }}
                        >
                          {index + 1}
                        </div>

                        <div>
                          <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                            <span className="badge bg-white text-secondary border small">
                              Course {index + 1}
                            </span>
                            {course.price !== undefined && (
                              <span className="text-muted small">
                                Standalone value: $
                                {Number(course.price).toFixed(2)}
                              </span>
                            )}
                          </div>

                          <h5 className="h6 fw-bold text-dark mb-1">
                            {course.title}
                          </h5>

                          {course.description && (
                            <p className="text-secondary small mb-0">
                              {course.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex-shrink-0">
                        <Link
                          to={`/courses/${course.course_id}`}
                          className="btn btn-outline-primary btn-sm rounded-pill px-3 py-2 fw-semibold d-inline-flex align-items-center gap-1.5"
                        >
                          <span>View Course</span>
                          <i className="bi bi-arrow-right"></i>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Sticky Pricing & Enrollment Form */}
          <div className="col-lg-5 col-xl-4">
            <div
              className="card border-0 shadow-lg rounded-4 p-4 bg-white position-sticky"
              style={{ top: "90px" }}
            >
              <div className="pb-3 mb-3 border-bottom">
                <span className="badge bg-primary bg-opacity-10 text-primary rounded-pill px-2.5 py-1 fw-semibold mb-2">
                  Bundle Enrollment
                </span>

                <div className="d-flex align-items-baseline gap-2">
                  <span className="display-6 fw-bold text-dark mb-0">
                    {metrics.bundlePrice === 0
                      ? "Free"
                      : `$${metrics.bundlePrice.toFixed(2)}`}
                  </span>
                  {metrics.savingsAmount > 0 && (
                    <span className="text-muted text-decoration-line-through fs-6">
                      ${metrics.individualTotal.toFixed(2)}
                    </span>
                  )}
                </div>

                {metrics.savingsAmount > 0 && (
                  <div className="text-success small fw-semibold mt-1">
                    <i className="bi bi-tag-fill me-1"></i>
                    You save ${metrics.savingsAmount.toFixed(2)} (
                    {metrics.savingsPercent}% off individual prices)
                  </div>
                )}
              </div>

              <p className="text-secondary small mb-3">
                Submit your name, email, and password to request enrollment in
                all <strong>{metrics.orderedCourses.length}</strong> courses in{" "}
                <strong>{pkg.title}</strong>. Once approved by an administrator,
                your student account and course access are activated.
              </p>

              {enrollMessage && (
                <div
                  className={`alert ${enrollMessage.success ? "alert-success" : "alert-danger"} border-0 rounded-3 small p-3 mb-3`}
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
                    className="form-control bg-light border-0 shadow-none py-2 px-3 rounded-3 small"
                    placeholder="e.g. Nabil Yahya"
                    value={effectiveFullName}
                    onChange={(e) => setFullName(e.target.value)}
                    disabled={enrolling}
                    required
                  />
                </div>

                <div>
                  <label className="form-label small fw-semibold text-dark">
                    Email Address
                  </label>
                  <input
                    type="email"
                    className="form-control bg-light border-0 shadow-none py-2 px-3 rounded-3 small"
                    placeholder="e.g. student@eduvortex.com"
                    value={effectiveEmail}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={enrolling}
                    required
                  />
                </div>

                <div>
                  <label className="form-label small fw-semibold text-dark">
                    Password
                  </label>
                  <input
                    type="password"
                    className="form-control bg-light border-0 shadow-none py-2 px-3 rounded-3 small"
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
                    disabled={enrolling}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary rounded-pill fw-semibold shadow-sm w-100 mt-1 py-2.5"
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
                    <>
                      <i className="bi bi-person-plus-fill me-2"></i>
                      Request Package Enrollment
                    </>
                  )}
                </button>
              </form>

              <div className="mt-3 pt-3 border-top d-flex flex-column gap-2 text-secondary small">
                <div className="d-flex align-items-center gap-2">
                  <i className="bi bi-check2-circle text-success"></i>
                  <span>
                    Instant enrollment across all{" "}
                    {metrics.orderedCourses.length} courses upon approval
                  </span>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <i className="bi bi-check2-circle text-success"></i>
                  <span>Track progress individually per course</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PackageDetailPage;
