import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";

interface Enrollment {
  id: string;
  student_id: string;
  course_id: string;
  status: "ACTIVE" | "COMPLETED" | "CANCELLED";
  enrolled_at: string;
  completed_at?: string | null;
  student_name?: string;
  student_email?: string;
  course_title?: string;
}

interface Course {
  id: string;
  title: string;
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

export function AdminEnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");

  // Modal & Form State for Create / Edit
  const [showModal, setShowModal] = useState<boolean>(false);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [currentId, setCurrentId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    course_id: "",
    status: "ACTIVE" as "ACTIVE" | "COMPLETED" | "CANCELLED",
  });

  const [formSubmitting, setFormSubmitting] = useState<boolean>(false);
  const [actionMessage, setActionMessage] = useState<{
    success: boolean;
    text: string;
  } | null>(null);

  // Fetch all enrollments and courses for dropdown selection
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [enrollmentsRes, coursesRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/enrollments`, { withCredentials: true }),
        axios
          .get(`${API_BASE_URL}/api/courses`, { withCredentials: true })
          .catch(() => ({ data: [] })),
      ]);

      const enrItems = extractArray<Enrollment>(
        enrollmentsRes.data,
        "enrollments",
      );
      setEnrollments(
        enrItems.length > 0
          ? enrItems
          : extractArray<Enrollment>(enrollmentsRes.data, "data"),
      );

      const courseItems = extractArray<Course>(coursesRes.data, "courses");
      setCourses(
        courseItems.length > 0
          ? courseItems
          : extractArray<Course>(coursesRes.data, "data"),
      );
    } catch (err: unknown) {
      console.error("Failed to load records:", err);
      setError(
        "Unable to retrieve enrollment records. Please check your credentials or permissions.",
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

        const [enrollmentsRes, coursesRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/enrollments`, {
            withCredentials: true,
          }),
          axios
            .get(`${API_BASE_URL}/api/courses`, { withCredentials: true })
            .catch(() => ({ data: [] })),
        ]);

        if (!isMounted) return;

        const enrItems = extractArray<Enrollment>(
          enrollmentsRes.data,
          "enrollments",
        );
        setEnrollments(
          enrItems.length > 0
            ? enrItems
            : extractArray<Enrollment>(enrollmentsRes.data, "data"),
        );

        const courseItems = extractArray<Course>(coursesRes.data, "courses");
        setCourses(
          courseItems.length > 0
            ? courseItems
            : extractArray<Course>(coursesRes.data, "data"),
        );
      } catch (err: unknown) {
        if (!isMounted) return;
        console.error("Failed to load records:", err);
        setError(
          "Unable to retrieve enrollment records. Please check your credentials or permissions.",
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

  // Open Modal for Creation
  const handleOpenCreateModal = () => {
    setIsEditing(false);
    setCurrentId(null);
    setFormData({
      full_name: "",
      email: "",
      course_id: courses[0]?.id || "",
      status: "ACTIVE",
    });
    setShowModal(true);
  };

  // Open Modal for Editing Status/Details
  const handleOpenEditModal = (enr: Enrollment) => {
    setIsEditing(true);
    setCurrentId(enr.id);
    setFormData({
      full_name: enr.student_name || "",
      email: enr.student_email || "",
      course_id: enr.course_id || "",
      status: enr.status,
    });
    setShowModal(true);
  };

  // Handle Create or Update submission
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setFormSubmitting(true);
      setActionMessage(null);

      if (isEditing && currentId) {
        // UPDATE Request
        const response = await axios.put(
          `${API_BASE_URL}/api/enrollments/${currentId}`,
          { status: formData.status },
          { withCredentials: true },
        );

        const updated = response.data?.data || response.data;
        setEnrollments((prev) =>
          prev.map((item) =>
            item.id === currentId
              ? { ...item, ...updated, status: formData.status }
              : item,
          ),
        );
        setActionMessage({
          success: true,
          text: "Enrollment status successfully updated.",
        });
      } else {
        // CREATE Request
        const response = await axios.post(
          `${API_BASE_URL}/api/enrollments`,
          {
            full_name: formData.full_name,
            email: formData.email,
            course_id: formData.course_id,
          },
          { withCredentials: true },
        );

        const newRecord = response.data?.data || response.data;
        setEnrollments((prev) => [newRecord, ...prev]);
        setActionMessage({
          success: true,
          text: "Student successfully enrolled.",
        });
        fetchData(); // Sync list
      }

      setShowModal(false);
    } catch (err: unknown) {
      console.error("Form submission failed:", err);
      setActionMessage({
        success: false,
        text: "Operation failed. Please verify input fields.",
      });
    } finally {
      setFormSubmitting(false);
    }
  };

  // DELETE Request
  const handleDelete = async (id: string) => {
    if (
      !window.confirm("Are you sure you want to remove this enrollment record?")
    )
      return;

    try {
      await axios.delete(`${API_BASE_URL}/api/enrollments/${id}`, {
        withCredentials: true,
      });

      setEnrollments((prev) => prev.filter((e) => e.id !== id));
      setActionMessage({
        success: true,
        text: "Enrollment successfully deleted.",
      });
    } catch (err: unknown) {
      console.error("Failed to delete enrollment:", err);
      setActionMessage({
        success: false,
        text: "Failed to delete enrollment record.",
      });
    }
  };

  // Filtered & Searched Enrollments
  const filteredEnrollments = useMemo(() => {
    return enrollments.filter((e) => {
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        (e.student_name && e.student_name.toLowerCase().includes(query)) ||
        (e.student_email && e.student_email.toLowerCase().includes(query)) ||
        (e.course_title && e.course_title.toLowerCase().includes(query)) ||
        e.id.toLowerCase().includes(query);

      const matchesStatus = !statusFilter || e.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [enrollments, searchQuery, statusFilter]);

  return (
    <div className="container-fluid py-4 px-4 bg-light min-vh-100">
      {/* Header */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 gap-3">
        <div>
          <span className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 px-3 py-1.5 rounded-pill fw-semibold mb-2">
            🛡️ Admin Dashboard
          </span>
          <h1 className="h3 fw-bold text-dark mb-1">Enrollment Management</h1>
          <p className="text-secondary small mb-0">
            Monitor, create, update, and manage student course registrations.
          </p>
        </div>
        <div className="d-flex gap-2">
          <button
            className="btn btn-outline-primary rounded-pill px-4 fw-semibold shadow-xs d-flex align-items-center gap-2"
            onClick={fetchData}
          >
            <i className="bi bi-arrow-clockwise"></i> Refresh
          </button>
          <button
            className="btn btn-primary rounded-pill px-4 fw-semibold shadow-sm d-flex align-items-center gap-2"
            onClick={handleOpenCreateModal}
          >
            <i className="bi bi-plus-lg"></i> Enroll Student
          </button>
        </div>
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

      {/* Search & Filter Card */}
      <div className="card border-0 shadow-sm rounded-4 p-3 mb-4 bg-white">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-md-8">
            <div className="input-group">
              <span className="input-group-text bg-light border-0 text-secondary ps-3">
                <i className="bi bi-search"></i>
              </span>
              <input
                type="text"
                className="form-control bg-light border-0 shadow-none py-2 px-2"
                placeholder="Search by student name, email, or course title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="col-12 col-md-4">
            <select
              className="form-select bg-light border-0 shadow-none py-2"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content Card / Table */}
      <div className="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
        <div className="card-header bg-white border-0 py-3.5 px-4 d-flex justify-content-between align-items-center">
          <h5 className="fw-bold text-dark mb-0 h6">
            Registered Enrollments ({filteredEnrollments.length})
          </h5>
        </div>

        {error && (
          <div className="alert alert-danger border-0 rounded-3 m-4 p-3 shadow-xs">
            <i className="bi bi-exclamation-triangle-fill me-2"></i>
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-6">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="text-secondary small mt-2">
              Loading enrollment database...
            </p>
          </div>
        ) : filteredEnrollments.length === 0 ? (
          <div className="text-center py-6 px-3">
            <i className="bi bi-journal-x display-5 text-secondary opacity-50 mb-3 d-block"></i>
            <h5 className="fw-bold text-dark mb-1">No Enrollments Found</h5>
            <p className="text-secondary small mb-0">
              No matching records found based on your search or status filter.
            </p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="bg-light text-secondary uppercase fs-xs fw-bold tracking-wider">
                <tr>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-3">Course Title</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Enrolled Date</th>
                  <th className="py-3 px-4 text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEnrollments.map((enr, idx) => (
                  <motion.tr
                    key={enr.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.2, delay: idx * 0.03 }}
                  >
                    <td className="py-3 px-4">
                      <div className="d-flex align-items-center gap-3">
                        <div
                          className="bg-primary bg-opacity-10 text-primary rounded-circle fw-bold d-flex align-items-center justify-content-center shadow-xs"
                          style={{
                            width: "38px",
                            height: "38px",
                            minWidth: "38px",
                          }}
                        >
                          {(enr.student_name || "S").charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h6 className="fw-bold text-dark mb-0 fs-6">
                            {enr.student_name || "Unknown Student"}
                          </h6>
                          <span className="text-secondary fs-xs">
                            {enr.student_email || "No email provided"}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="fw-semibold text-dark fs-6">
                        {enr.course_title || "General Course"}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`badge px-3 py-1.5 rounded-pill fw-semibold fs-xs ${
                          enr.status === "ACTIVE"
                            ? "bg-primary-subtle text-primary border border-primary border-opacity-25"
                            : enr.status === "COMPLETED"
                              ? "bg-success-subtle text-success border border-success border-opacity-25"
                              : "bg-danger-subtle text-danger border border-danger border-opacity-25"
                        }`}
                      >
                        {enr.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-secondary small">
                      {new Date(enr.enrolled_at).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </td>
                    <td className="py-3 px-4 text-end">
                      <div className="d-flex justify-content-end gap-2">
                        <button
                          className="btn btn-outline-primary btn-sm rounded-pill px-3 py-1 fw-semibold shadow-xs"
                          onClick={() => handleOpenEditModal(enr)}
                          title="Edit Status"
                        >
                          <i className="bi bi-pencil me-1"></i> Edit
                        </button>
                        <button
                          className="btn btn-outline-danger btn-sm rounded-pill px-3 py-1 fw-semibold shadow-xs"
                          onClick={() => handleDelete(enr.id)}
                          title="Delete Enrollment"
                        >
                          <i className="bi bi-trash me-1"></i> Remove
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* --- CREATE / EDIT MODAL --- */}
      <AnimatePresence>
        {showModal && (
          <div
            className="modal show fade d-block"
            tabIndex={-1}
            style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
          >
            <motion.div
              className="modal-dialog modal-dialog-centered"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
            >
              <div className="modal-content border-0 shadow-lg rounded-4 p-3 bg-white">
                <div className="modal-header border-0 pb-0">
                  <h5 className="modal-title fw-bold text-dark">
                    {isEditing
                      ? "Update Enrollment Status"
                      : "Enroll New Student"}
                  </h5>
                  <button
                    type="button"
                    className="btn-close shadow-none"
                    onClick={() => setShowModal(false)}
                  ></button>
                </div>
                <form onSubmit={handleSubmitForm}>
                  <div className="modal-body py-4">
                    {!isEditing && (
                      <>
                        <div className="mb-3">
                          <label className="form-label small fw-semibold text-dark">
                            Student Full Name
                          </label>
                          <input
                            type="text"
                            className="form-control bg-light border-0 shadow-none py-2.5 px-3 rounded-3"
                            placeholder="e.g. Nabil Yahya"
                            value={formData.full_name}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                full_name: e.target.value,
                              })
                            }
                            required
                          />
                        </div>
                        <div className="mb-3">
                          <label className="form-label small fw-semibold text-dark">
                            Student Email Address
                          </label>
                          <input
                            type="email"
                            className="form-control bg-light border-0 shadow-none py-2.5 px-3 rounded-3"
                            placeholder="e.g. nabil@example.com"
                            value={formData.email}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                email: e.target.value,
                              })
                            }
                            required
                          />
                        </div>
                        <div className="mb-3">
                          <label className="form-label small fw-semibold text-dark">
                            Select Course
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
                            <option value="">Choose course...</option>
                            {courses.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      </>
                    )}

                    <div className="mb-3">
                      <label className="form-label small fw-semibold text-dark">
                        Enrollment Status
                      </label>
                      <select
                        className="form-select bg-light border-0 shadow-none py-2.5 px-3 rounded-3"
                        value={formData.status}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            status: e.target.value as
                              | "ACTIVE"
                              | "COMPLETED"
                              | "CANCELLED",
                          })
                        }
                        required
                      >
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="COMPLETED">COMPLETED</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </select>
                    </div>
                  </div>
                  <div className="modal-footer border-0 pt-0">
                    <button
                      type="button"
                      className="btn btn-light rounded-pill px-4 fw-semibold text-secondary"
                      onClick={() => setShowModal(false)}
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
                          Saving...
                        </>
                      ) : isEditing ? (
                        "Update Status"
                      ) : (
                        "Complete Enrollment"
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

export default AdminEnrollmentsPage;
