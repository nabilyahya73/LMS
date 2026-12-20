import React, { useCallback, useEffect, useMemo, useState } from "react";

type PackageStatus = "DRAFT" | "PUBLISHED" | "UNPUBLISHED";

interface CourseOption {
  id: string;
  title: string;
  price?: number | string;
  status?: string;
}

interface PackageCourseItem {
  course_id: string;
  title: string;
  slug?: string;
  price?: number | string;
  position: number;
}

interface CoursePackage {
  id: string;
  title: string;
  slug: string;
  description: string;
  thumbnail_url: string | null;
  price: number | string;
  discount_id: string | null;
  status: PackageStatus;
  created_at?: string;
  courses?: PackageCourseItem[];
}

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

const INITIAL_FORM = {
  title: "",
  slug: "",
  description: "",
  thumbnail_url: "",
  price: "0.00",
  discount_id: "",
  status: "DRAFT" as PackageStatus,
  course_ids: [] as string[],
};

function getStatusBadgeClass(status: PackageStatus): string {
  if (status === "PUBLISHED")
    return "bg-success-subtle text-success-emphasis border border-success-subtle";
  if (status === "DRAFT")
    return "bg-warning-subtle text-warning-emphasis border border-warning-subtle";
  return "bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle";
}

async function fetchPackagesAndCourses(signal?: AbortSignal) {
  const [pkgRes, courseRes] = await Promise.all([
    fetch(`${API_BASE}/packages`, {
      credentials: "include",
      signal,
    }),
    fetch(`${API_BASE}/courses`, {
      credentials: "include",
      signal,
    }),
  ]);

  const pkgData = await pkgRes.json();
  const courseData = await courseRes.json();

  if (!pkgRes.ok) {
    throw new Error(pkgData?.message || "Failed to load packages");
  }

  const rawPackages = pkgData?.data?.packages ?? pkgData?.packages ?? [];
  const rawCourses =
    courseData?.data?.courses ??
    courseData?.courses ??
    (Array.isArray(courseData?.data) ? courseData.data : []);

  return {
    packages: Array.isArray(rawPackages)
      ? (rawPackages as CoursePackage[])
      : [],
    courses: Array.isArray(rawCourses) ? (rawCourses as CourseOption[]) : [],
  };
}

export function AdminPackagesPage() {
  const [packages, setPackages] = useState<CoursePackage[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [search, setSearch] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(INITIAL_FORM);

  const refreshData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchPackagesAndCourses();
      setPackages(data.packages);
      setCourses(data.courses);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load admin packages",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetchPackagesAndCourses(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setPackages(data.packages);
        setCourses(data.courses);
        setErrorMsg(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load admin packages",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, []);

  const filteredPackages = useMemo(() => {
    return packages.filter((pkg) => {
      const matchesStatus =
        statusFilter === "ALL" || pkg.status === statusFilter;
      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q ||
        pkg.title.toLowerCase().includes(q) ||
        pkg.slug.toLowerCase().includes(q) ||
        pkg.description.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [packages, search, statusFilter]);

  const toggleCourseSelection = (courseId: string) => {
    setForm((prev) => {
      const exists = prev.course_ids.includes(courseId);
      return {
        ...prev,
        course_ids: exists
          ? prev.course_ids.filter((id) => id !== courseId)
          : [...prev.course_ids, courseId],
      };
    });
  };

  const moveSelectedCourse = (index: number, direction: -1 | 1) => {
    setForm((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.course_ids.length) return prev;
      const nextIds = [...prev.course_ids];
      const temp = nextIds[index]!;
      nextIds[index] = nextIds[target]!;
      nextIds[target] = temp;
      return { ...prev, course_ids: nextIds };
    });
  };

  const startEdit = async (pkg: CoursePackage) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setEditingId(pkg.id);

    let fullPkg = pkg;
    if (!pkg.courses) {
      try {
        const res = await fetch(`${API_BASE}/packages/${pkg.id}`, {
          credentials: "include",
        });
        const json = await res.json();
        if (res.ok && (json?.data?.package || json?.package)) {
          fullPkg = json.data?.package ?? json.package;
        }
      } catch {
        // Fallback to existing summary item
      }
    }

    const orderedCourseIds = [...(fullPkg.courses ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((c) => c.course_id);

    setForm({
      title: fullPkg.title ?? "",
      slug: fullPkg.slug ?? "",
      description: fullPkg.description ?? "",
      thumbnail_url: fullPkg.thumbnail_url ?? "",
      price: String(fullPkg.price ?? "0.00"),
      discount_id: fullPkg.discount_id ?? "",
      status: fullPkg.status ?? "DRAFT",
      course_ids: orderedCourseIds,
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!form.title.trim() || !form.description.trim()) {
      setErrorMsg("Package title and description are required.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: form.title.trim(),
        slug: form.slug.trim() || undefined,
        description: form.description.trim(),
        thumbnail_url: form.thumbnail_url.trim() || null,
        price: Number(form.price || 0),
        discount_id: form.discount_id.trim() || null,
        status: form.status,
        course_ids: form.course_ids,
      };

      const url = editingId
        ? `${API_BASE}/packages/${editingId}`
        : `${API_BASE}/packages`;
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || "Failed to save package");
      }

      setSuccessMsg(
        editingId
          ? "Package updated successfully."
          : "Package created successfully.",
      );
      resetForm();
      await refreshData();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error saving package");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    const confirmed = window.confirm(
      `Delete package "${title}"? This action cannot be undone.`,
    );
    if (!confirmed) return;

    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`${API_BASE}/packages/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || "Failed to delete package");
      }

      if (editingId === id) {
        resetForm();
      }
      setSuccessMsg("Package deleted successfully.");
      await refreshData();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Error deleting package",
      );
    }
  };

  const handleQuickStatusChange = async (
    pkg: CoursePackage,
    nextStatus: PackageStatus,
  ) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`${API_BASE}/packages/${pkg.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || "Failed to update status");
      }
      setSuccessMsg(`"${pkg.title}" marked as ${nextStatus}.`);
      await refreshData();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update package status",
      );
    }
  };

  const courseMap = useMemo(() => {
    const map = new Map<string, CourseOption>();
    courses.forEach((c) => map.set(c.id, c));
    return map;
  }, [courses]);

  const selectedCoursesTotal = useMemo(() => {
    return form.course_ids.reduce((sum, id) => {
      const c = courseMap.get(id);
      return sum + (c ? Number(c.price || 0) : 0);
    }, 0);
  }, [form.course_ids, courseMap]);

  return (
    <div className="container-fluid py-4 px-4 bg-light min-vh-100">
      {/* Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1 text-dark">Course Packages</h1>
          <p className="text-muted small mb-0">
            Bundle multiple courses together, set package pricing, and publish
            learning tracks.
          </p>
        </div>

        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            onClick={() => void refreshData()}
            className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
          >
            <i className="bi bi-arrow-clockwise" />
            <span>Refresh</span>
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="btn btn-primary btn-sm"
            >
              <i className="bi bi-plus-lg me-1" />
              New Package
            </button>
          )}
        </div>
      </div>

      {/* Alerts */}
      {errorMsg && (
        <div
          className="alert alert-danger alert-dismissible d-flex align-items-center justify-content-between"
          role="alert"
        >
          <span>{errorMsg}</span>
          <button
            type="button"
            className="btn-close"
            aria-label="Close"
            onClick={() => setErrorMsg(null)}
          />
        </div>
      )}

      {successMsg && (
        <div
          className="alert alert-success alert-dismissible d-flex align-items-center justify-content-between"
          role="status"
        >
          <span>{successMsg}</span>
          <button
            type="button"
            className="btn-close"
            aria-label="Close"
            onClick={() => setSuccessMsg(null)}
          />
        </div>
      )}

      <div className="row g-4 align-items-start">
        {/* Left: Create / Edit Package Form */}
        <div className="col-12 col-lg-5 col-xl-4">
          <form
            onSubmit={handleSubmit}
            className="card border-0 shadow-sm rounded-3"
          >
            <div className="card-header bg-white border-bottom py-3 d-flex align-items-center justify-content-between">
              <h2 className="h6 fw-bold mb-0 text-dark">
                {editingId ? "Edit Package" : "Create Course Package"}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="btn btn-link btn-sm text-secondary text-decoration-none p-0"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="card-body d-flex flex-column gap-3">
              <div>
                <label className="form-label small fw-semibold text-secondary">
                  Package Title *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Full-Stack & Cloud Bundle"
                  className="form-control form-control-sm"
                />
              </div>

              <div className="row g-2">
                <div className="col-6">
                  <label className="form-label small fw-semibold text-secondary">
                    Price ($) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: e.target.value })
                    }
                    className="form-control form-control-sm"
                  />
                </div>

                <div className="col-6">
                  <label className="form-label small fw-semibold text-secondary">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as PackageStatus,
                      })
                    }
                    className="form-select form-select-sm"
                  >
                    <option value="DRAFT">DRAFT</option>
                    <option value="PUBLISHED">PUBLISHED</option>
                    <option value="UNPUBLISHED">UNPUBLISHED</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="form-label small fw-semibold text-secondary">
                  Slug (Optional)
                </label>
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="auto-generated-from-title"
                  className="form-control form-control-sm"
                />
              </div>

              <div>
                <label className="form-label small fw-semibold text-secondary">
                  Thumbnail URL (Optional)
                </label>
                <input
                  type="text"
                  value={form.thumbnail_url}
                  onChange={(e) =>
                    setForm({ ...form, thumbnail_url: e.target.value })
                  }
                  placeholder="https://..."
                  className="form-control form-control-sm"
                />
              </div>

              <div>
                <label className="form-label small fw-semibold text-secondary">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="What will students achieve by completing this package?"
                  className="form-control form-control-sm"
                />
              </div>

              {/* Course Selection */}
              <div>
                <div className="d-flex align-items-center justify-content-between mb-1">
                  <label className="form-label small fw-semibold text-secondary mb-0">
                    Included Courses ({form.course_ids.length})
                  </label>
                  <span className="text-muted small">
                    Sum: ${selectedCoursesTotal.toFixed(2)}
                  </span>
                </div>

                <div
                  className="border rounded-2 p-2 bg-light"
                  style={{ maxHeight: "190px", overflowY: "auto" }}
                >
                  {courses.length === 0 ? (
                    <p className="text-center text-muted small my-3 mb-0">
                      No courses available
                    </p>
                  ) : (
                    <div className="d-flex flex-column gap-1">
                      {courses.map((course) => {
                        const checked = form.course_ids.includes(course.id);
                        return (
                          <label
                            key={course.id}
                            className={`d-flex align-items-center justify-content-between px-2 py-1 rounded-2 small ${
                              checked
                                ? "bg-primary-subtle fw-semibold text-primary-emphasis"
                                : "bg-white text-dark"
                            }`}
                            style={{ cursor: "pointer" }}
                          >
                            <span className="d-flex align-items-center gap-2 text-truncate">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  toggleCourseSelection(course.id)
                                }
                                className="form-check-input mt-0"
                              />
                              <span className="text-truncate">
                                {course.title}
                              </span>
                            </span>
                            {course.price !== undefined && (
                              <span className="text-muted ms-2">
                                ${Number(course.price).toFixed(2)}
                              </span>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Ordered Selected Courses */}
              {form.course_ids.length > 0 && (
                <div>
                  <label className="form-label small fw-semibold text-secondary">
                    Package Course Order
                  </label>
                  <div className="list-group list-group-flush border rounded-2">
                    {form.course_ids.map((cid, idx) => {
                      const c = courseMap.get(cid);
                      return (
                        <div
                          key={cid}
                          className="list-group-item d-flex align-items-center justify-content-between py-1.5 px-2.5 small"
                        >
                          <span className="text-truncate fw-medium">
                            {idx + 1}. {c?.title ?? cid}
                          </span>
                          <div className="btn-group btn-group-sm ms-2">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveSelectedCourse(idx, -1)}
                              className="btn btn-outline-secondary py-0 px-1.5"
                              title="Move up"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              disabled={idx === form.course_ids.length - 1}
                              onClick={() => moveSelectedCourse(idx, 1)}
                              className="btn btn-outline-secondary py-0 px-1.5"
                              title="Move down"
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleCourseSelection(cid)}
                              className="btn btn-outline-danger py-0 px-1.5"
                              title="Remove"
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary w-100 fw-semibold mt-1"
              >
                {submitting
                  ? "Saving..."
                  : editingId
                    ? "Update Package"
                    : "Create Package"}
              </button>
            </div>
          </form>
        </div>

        {/* Right: Packages List */}
        <div className="col-12 col-lg-7 col-xl-8">
          <div className="card border-0 shadow-sm rounded-3">
            <div className="card-body">
              {/* Search & Filter Bar */}
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search packages by title or slug..."
                  className="form-control form-control-sm"
                  style={{ maxWidth: "280px" }}
                />

                <div className="d-flex flex-wrap gap-1">
                  {(["ALL", "PUBLISHED", "DRAFT", "UNPUBLISHED"] as const).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`btn btn-sm rounded-pill px-3 ${
                          statusFilter === st
                            ? "btn-primary"
                            : "btn-light text-secondary border"
                        }`}
                      >
                        {st}
                      </button>
                    ),
                  )}
                </div>
              </div>

              {loading ? (
                <div className="text-center py-5 text-muted small">
                  <div
                    className="spinner-border spinner-border-sm me-2"
                    role="status"
                  />
                  Loading packages...
                </div>
              ) : filteredPackages.length === 0 ? (
                <div className="text-center py-5 text-muted small border border-dashed rounded-3">
                  No packages match your current filter.
                </div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {filteredPackages.map((pkg) => (
                    <div key={pkg.id} className="border rounded-3 p-3 bg-white">
                      <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
                        <div className="flex-grow-1">
                          <div className="d-flex flex-wrap align-items-center gap-2">
                            <h3 className="h6 fw-bold mb-0 text-dark">
                              {pkg.title}
                            </h3>
                            <span
                              className={`badge rounded-pill ${getStatusBadgeClass(pkg.status)}`}
                            >
                              {pkg.status}
                            </span>
                            <span className="badge rounded-pill bg-primary-subtle text-primary-emphasis border border-primary-subtle">
                              ${Number(pkg.price || 0).toFixed(2)}
                            </span>
                          </div>

                          <div className="text-muted small mt-1">
                            /{pkg.slug}
                          </div>

                          {pkg.description && (
                            <p className="text-secondary small mt-2 mb-2">
                              {pkg.description}
                            </p>
                          )}

                          {/* Included Courses */}
                          <div className="mt-2">
                            <span className="text-muted small fw-semibold">
                              Courses ({pkg.courses?.length ?? 0}):
                            </span>
                            {pkg.courses && pkg.courses.length > 0 ? (
                              <div className="d-flex flex-wrap gap-1.5 mt-1.5">
                                {[...pkg.courses]
                                  .sort((a, b) => a.position - b.position)
                                  .map((c, index) => (
                                    <span
                                      key={c.course_id}
                                      className="badge bg-light text-dark border fw-normal py-1.5 px-2"
                                    >
                                      {index + 1}. {c.title}
                                    </span>
                                  ))}
                              </div>
                            ) : (
                              <span className="text-muted fst-italic small ms-2">
                                No courses assigned yet
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="d-flex flex-wrap align-items-center gap-2">
                          <select
                            aria-label={`Status for ${pkg.title}`}
                            value={pkg.status}
                            onChange={(e) =>
                              handleQuickStatusChange(
                                pkg,
                                e.target.value as PackageStatus,
                              )
                            }
                            className="form-select form-select-sm"
                            style={{ width: "auto" }}
                          >
                            <option value="DRAFT">DRAFT</option>
                            <option value="PUBLISHED">PUBLISHED</option>
                            <option value="UNPUBLISHED">UNPUBLISHED</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => startEdit(pkg)}
                            className="btn btn-outline-primary btn-sm"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(pkg.id, pkg.title)}
                            className="btn btn-outline-danger btn-sm"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
