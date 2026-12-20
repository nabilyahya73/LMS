import { useState, useEffect, type FormEvent } from "react";
import axios from "axios";

interface Course {
  id: string;
  title: string;
  discount_id?: string | null;
}

interface Discount {
  id: string;
  code: string;
  discount_type: "PERCENTAGE" | "FIXED_AMOUNT";
  value: number;
  start_date?: string | null;
  end_date?: string | null;
  is_active: boolean | number;
  course_count?: number;
  course_titles?: string | null;
  course_ids?: string[] | string | null;
  created_at: string;
  updated_at?: string;
}

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3000";

// Extract arrays from common API response structures safely without using 'any'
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

const formatDateForInput = (date?: string | null): string => {
  if (!date) return "";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "";

  return parsedDate.toISOString().substring(0, 10);
};

const getCourseIds = (discountId: string, courses: Course[]): string[] => {
  // Derive assignments directly from courses where course.discount_id matches this discount's ID
  return courses
    .filter((course) => course.discount_id === discountId)
    .map((course) => course.id);
};

export function AdminDiscountsPage() {
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Modal and form states
  const [showModal, setShowModal] = useState<boolean>(false);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Form fields
  const [code, setCode] = useState<string>("");
  const [discountType, setDiscountType] = useState<
    "PERCENTAGE" | "FIXED_AMOUNT"
  >("PERCENTAGE");
  const [value, setValue] = useState<number | string>(10);
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [isActive, setIsActive] = useState<boolean>(true);
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);

  // Fetch discounts and courses
  useEffect(() => {
    let isMounted = true;

    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [discountResponse, courseResponse] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/discounts`, {
            withCredentials: true,
          }),
          axios.get(`${API_BASE_URL}/api/courses`, {
            withCredentials: true,
          }),
        ]);

        if (!isMounted) return;

        const discountData = extractArray<Discount>(
          discountResponse.data,
          "discounts",
        );

        const courseData = extractArray<Course>(courseResponse.data, "courses");

        setDiscounts(discountData);
        setCourses(courseData);
      } catch (err: unknown) {
        if (isMounted) {
          console.error("Failed to fetch discounts and courses:", err);
          setError("Unable to load discounts or courses from the server.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchData();

    return () => {
      isMounted = false;
    };
  }, []);

  // Refetch discounts and courses
  const refetchData = async () => {
    try {
      const [discountResponse, courseResponse] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/discounts`, {
          withCredentials: true,
        }),
        axios.get(`${API_BASE_URL}/api/courses`, {
          withCredentials: true,
        }),
      ]);

      const discountData = extractArray<Discount>(
        discountResponse.data,
        "discounts",
      );

      const courseData = extractArray<Course>(courseResponse.data, "courses");

      setDiscounts(discountData);
      setCourses(courseData);
      setError(null);
    } catch (err: unknown) {
      console.error("Failed to refresh discounts and courses:", err);
      setError("Unable to refresh discount records.");
    }
  };

  // Open create modal
  const handleOpenCreate = () => {
    setIsEditing(false);
    setCurrentId(null);
    setCode("");
    setDiscountType("PERCENTAGE");
    setValue(10);
    setStartDate("");
    setEndDate("");
    setIsActive(true);
    setSelectedCourseIds([]);
    setShowModal(true);
  };

  // Open edit modal
  const handleOpenEdit = (item: Discount) => {
    setIsEditing(true);
    setCurrentId(item.id);
    setCode(item.code);
    setDiscountType(item.discount_type);
    setValue(item.value);
    setStartDate(formatDateForInput(item.start_date));
    setEndDate(formatDateForInput(item.end_date));
    setIsActive(item.is_active === 1 || item.is_active === true);
    setSelectedCourseIds(getCourseIds(item.id, courses));
    setShowModal(true);
  };

  // Select or unselect a course
  const handleCourseSelection = (courseId: string) => {
    setSelectedCourseIds((previous) =>
      previous.includes(courseId)
        ? previous.filter((id) => id !== courseId)
        : [...previous, courseId],
    );
  };

  // Select all courses
  const handleSelectAllCourses = () => {
    if (selectedCourseIds.length === courses.length) {
      setSelectedCourseIds([]);
    } else {
      setSelectedCourseIds(courses.map((course) => course.id));
    }
  };

  // Handle create and update
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!code.trim()) {
      setError("Please enter a discount code.");
      return;
    }

    if (Number(value) <= 0) {
      setError("Discount value must be greater than zero.");
      return;
    }

    if (discountType === "PERCENTAGE" && Number(value) > 100) {
      setError("Percentage discount cannot be greater than 100%.");
      return;
    }

    if (startDate && endDate && startDate > endDate) {
      setError("End date must be after the start date.");
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      setSuccessMessage(null);

      const payload = {
        code: code.trim().toUpperCase(),
        discount_type: discountType,
        value: Number(value),
        start_date: startDate || null,
        end_date: endDate || null,
        is_active: isActive,
        course_ids: selectedCourseIds,
      };

      if (isEditing && currentId) {
        await axios.put(`${API_BASE_URL}/api/discounts/${currentId}`, payload, {
          withCredentials: true,
        });

        setSuccessMessage("Discount updated successfully.");
      } else {
        await axios.post(`${API_BASE_URL}/api/discounts`, payload, {
          withCredentials: true,
        });

        setSuccessMessage("Discount created successfully.");
      }

      setShowModal(false);
      await refetchData();

      window.setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: unknown) {
      console.error("Failed to save discount:", err);

      const message = axios.isAxiosError(err)
        ? (err.response?.data as { message?: string } | undefined)?.message
        : err instanceof Error
          ? err.message
          : undefined;

      setError(message || "Failed to save discount.");
    } finally {
      setSubmitting(false);
    }
  };

  // Delete discount
  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this discount?")) {
      return;
    }

    try {
      setError(null);
      setSuccessMessage(null);

      await axios.delete(`${API_BASE_URL}/api/discounts/${id}`, {
        withCredentials: true,
      });

      setSuccessMessage("Discount deleted successfully.");
      await refetchData();

      window.setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: unknown) {
      console.error("Failed to delete discount:", err);

      const message = axios.isAxiosError(err)
        ? (err.response?.data as { message?: string } | undefined)?.message
        : err instanceof Error
          ? err.message
          : undefined;

      setError(message || "Failed to delete discount.");
    }
  };

  return (
    <div className="container-fluid px-0">
      {/* Page Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold text-dark mb-1">Discounts & Coupons</h2>
          <p className="text-muted mb-0">
            Manage promotional discounts and assign them to courses.
          </p>
        </div>

        <button
          className="btn btn-primary d-flex align-items-center gap-2"
          onClick={handleOpenCreate}
        >
          <i className="bi bi-plus-lg"></i>
          <span>Add New Discount</span>
        </button>
      </div>

      {/* Success Alert */}
      {successMessage && (
        <div className="alert alert-success border-0 shadow-sm rounded-3 p-3 mb-4">
          <i className="bi bi-check-circle-fill me-2"></i>
          {successMessage}
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div
          className="alert alert-danger border-0 shadow-sm rounded-3 p-3 mb-4"
          role="alert"
        >
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          {error}
        </div>
      )}

      {/* Discounts Table */}
      <div className="card border-0 shadow-sm rounded-3 p-4 bg-white">
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Code</th>
                  <th>Type & Value</th>
                  <th>Associated Courses</th>
                  <th>Validity Period</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>

              <tbody>
                {discounts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-5 text-muted">
                      No discount codes found. Click "Add New Discount" to get
                      started.
                    </td>
                  </tr>
                ) : (
                  discounts.map((item) => {
                    // Match courses where course.discount_id points to this discount's id
                    const linkedCourses = courses.filter(
                      (course) => course.discount_id === item.id,
                    );

                    const courseCount =
                      item.course_count ?? linkedCourses.length;

                    const courseTitles =
                      item.course_titles ||
                      linkedCourses.map((course) => course.title).join(", ");

                    return (
                      <tr key={item.id}>
                        <td>
                          <span className="fw-bold font-monospace text-primary bg-light px-2 py-1 rounded border">
                            {item.code}
                          </span>
                        </td>

                        <td>
                          <div className="fw-bold text-dark">
                            {item.discount_type === "PERCENTAGE"
                              ? `${item.value}% OFF`
                              : `$${Number(item.value).toFixed(2)} OFF`}
                          </div>
                          <small className="text-muted">
                            {item.discount_type}
                          </small>
                        </td>

                        <td>
                          {Number(courseCount) > 0 ? (
                            <div>
                              <span className="badge bg-info-subtle text-info border border-info-subtle mb-1">
                                {courseCount}{" "}
                                {Number(courseCount) === 1
                                  ? "Course"
                                  : "Courses"}{" "}
                                Linked
                              </span>

                              <div
                                className="text-muted small text-truncate"
                                style={{ maxWidth: "220px" }}
                                title={courseTitles || ""}
                              >
                                {courseTitles}
                              </div>
                            </div>
                          ) : (
                            <span className="badge bg-light text-muted border">
                              No courses linked
                            </span>
                          )}
                        </td>

                        <td>
                          <small className="text-muted">
                            {item.start_date
                              ? new Date(item.start_date).toLocaleDateString()
                              : "Anytime"}
                            {" → "}
                            {item.end_date
                              ? new Date(item.end_date).toLocaleDateString()
                              : "No Expiry"}
                          </small>
                        </td>

                        <td>
                          <span
                            className={`badge ${
                              item.is_active === true || item.is_active === 1
                                ? "bg-success-subtle text-success border border-success-subtle"
                                : "bg-danger-subtle text-danger border border-danger-subtle"
                            }`}
                          >
                            {item.is_active === true || item.is_active === 1
                              ? "Active"
                              : "Inactive"}
                          </span>
                        </td>

                        <td className="text-end">
                          <button
                            className="btn btn-sm btn-outline-secondary me-2"
                            title="Edit Discount"
                            onClick={() => handleOpenEdit(item)}
                          >
                            <i className="bi bi-pencil-fill"></i>
                          </button>

                          <button
                            className="btn btn-sm btn-outline-danger"
                            title="Delete Discount"
                            onClick={() => handleDelete(item.id)}
                          >
                            <i className="bi bi-trash-fill"></i>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {showModal && (
        <div
          className="modal show fade d-block"
          tabIndex={-1}
          style={{
            backgroundColor: "rgba(0,0,0,0.5)",
            overflowY: "auto",
          }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable my-2 my-sm-4">
            <div
              className="modal-content border-0 shadow-lg rounded-3 d-flex flex-column"
              style={{ maxHeight: "calc(100vh - 2rem)" }}
            >
              {/* Modal Header */}
              <div className="modal-header bg-light px-3 px-sm-4 py-3 flex-shrink-0">
                <h5 className="modal-title fw-bold text-dark fs-6 fs-sm-5">
                  {isEditing
                    ? "Edit Discount Code"
                    : "Create New Discount Code"}
                </h5>
                <button
                  type="button"
                  className="btn-close shadow-none"
                  onClick={() => setShowModal(false)}
                  disabled={submitting}
                ></button>
              </div>

              {/* Form wraps body and footer as a flex container */}
              <form
                onSubmit={handleSubmit}
                className="d-flex flex-column flex-grow-1 overflow-hidden"
              >
                {/* Modal Body - Primary Scrollable Area */}
                <div
                  className="modal-body p-3 p-sm-4 overflow-y-auto"
                  style={{
                    WebkitOverflowScrolling: "touch",
                    touchAction: "pan-y",
                  }}
                >
                  <div className="row g-3">
                    {/* Coupon Code */}
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-semibold text-dark small">
                        Coupon Code
                      </label>
                      <input
                        type="text"
                        className="form-control font-monospace text-uppercase"
                        placeholder="e.g. WELCOME20"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        required
                        disabled={submitting}
                      />
                    </div>

                    {/* Discount Type */}
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-semibold text-dark small">
                        Discount Type
                      </label>
                      <select
                        className="form-select"
                        value={discountType}
                        onChange={(e) =>
                          setDiscountType(
                            e.target.value as "PERCENTAGE" | "FIXED_AMOUNT",
                          )
                        }
                        disabled={submitting}
                      >
                        <option value="PERCENTAGE">Percentage (%)</option>
                        <option value="FIXED_AMOUNT">Fixed Amount ($)</option>
                      </select>
                    </div>

                    {/* Discount Value */}
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-semibold text-dark small">
                        Value ({discountType === "PERCENTAGE" ? "%" : "$"})
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        max={discountType === "PERCENTAGE" ? 100 : undefined}
                        className="form-control"
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        required
                        disabled={submitting}
                      />
                    </div>

                    {/* Status */}
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-semibold text-dark small">
                        Status
                      </label>
                      <select
                        className="form-select"
                        value={String(isActive)}
                        onChange={(e) => setIsActive(e.target.value === "true")}
                        disabled={submitting}
                      >
                        <option value="true">Active</option>
                        <option value="false">Inactive</option>
                      </select>
                    </div>

                    {/* Start Date */}
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-semibold text-dark small">
                        Start Date (Optional)
                      </label>
                      <input
                        type="date"
                        className="form-control"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        disabled={submitting}
                      />
                    </div>

                    {/* End Date */}
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-semibold text-dark small">
                        End Date (Optional)
                      </label>
                      <input
                        type="date"
                        className="form-control"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        min={startDate || undefined}
                        disabled={submitting}
                      />
                    </div>

                    {/* Course Selection Container */}
                    <div className="col-12 mt-3">
                      <label className="form-label fw-semibold text-dark small mb-2">
                        Assign Courses
                      </label>

                      <div className="card border bg-light bg-opacity-25 rounded-3 p-2 p-sm-3">
                        <div className="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                          <div>
                            <span className="fw-semibold text-dark small d-block">
                              Select Courses for this Discount
                            </span>
                            <small
                              className="text-muted"
                              style={{ fontSize: "0.75rem" }}
                            >
                              {selectedCourseIds.length} of {courses.length}{" "}
                              courses selected
                            </small>
                          </div>

                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary px-2 px-sm-3 py-1 text-nowrap"
                            onClick={handleSelectAllCourses}
                            disabled={submitting || courses.length === 0}
                            style={{ fontSize: "0.8rem" }}
                          >
                            {selectedCourseIds.length === courses.length &&
                            courses.length > 0
                              ? "Deselect All"
                              : "Select All"}
                          </button>
                        </div>

                        {/* Scrollable Course Checklist */}
                        <div
                          className="bg-white border rounded-3 px-2 px-sm-3 py-1 overflow-y-auto"
                          style={{
                            maxHeight: "160px",
                            WebkitOverflowScrolling: "touch",
                            touchAction: "pan-y",
                          }}
                        >
                          {courses.length === 0 ? (
                            <p className="text-muted text-center mb-0 py-3 small">
                              No courses available in the system.
                            </p>
                          ) : (
                            courses.map((course) => {
                              const assignedToAnotherDiscount =
                                course.discount_id &&
                                course.discount_id !== currentId;

                              return (
                                <div
                                  key={course.id}
                                  className="form-check py-2 border-bottom"
                                >
                                  <input
                                    className="form-check-input"
                                    type="checkbox"
                                    id={`course-${course.id}`}
                                    checked={selectedCourseIds.includes(
                                      course.id,
                                    )}
                                    onChange={() =>
                                      handleCourseSelection(course.id)
                                    }
                                    disabled={
                                      submitting ||
                                      Boolean(assignedToAnotherDiscount)
                                    }
                                  />
                                  <label
                                    className="form-check-label d-flex justify-content-between align-items-center w-100 ps-1 small"
                                    htmlFor={`course-${course.id}`}
                                  >
                                    <span className="fw-medium text-dark text-truncate pe-2">
                                      {course.title}
                                    </span>
                                    {assignedToAnotherDiscount && (
                                      <span
                                        className="text-muted fst-italic text-nowrap"
                                        style={{ fontSize: "0.7rem" }}
                                      >
                                        Assigned elsewhere
                                      </span>
                                    )}
                                  </label>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                      <small
                        className="text-muted d-block mt-2"
                        style={{ fontSize: "0.75rem" }}
                      >
                        Each course can be linked to one active discount at a
                        time.
                      </small>
                    </div>
                  </div>
                </div>

                {/* Fixed Footer */}
                <div className="modal-footer bg-light px-3 px-sm-4 py-2 py-sm-3 flex-shrink-0">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary px-3 px-sm-4"
                    onClick={() => setShowModal(false)}
                    disabled={submitting}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="btn btn-sm btn-primary px-3 px-sm-4"
                    disabled={submitting}
                  >
                    {submitting
                      ? "Saving..."
                      : isEditing
                        ? "Update Discount"
                        : "Create Discount"}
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

export default AdminDiscountsPage;
