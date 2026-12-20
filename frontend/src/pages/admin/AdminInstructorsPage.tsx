import { useState, useEffect, type FormEvent } from "react";
import axios from "axios";

interface Instructor {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean | number;
  bio?: string | null;
  profile_image?: string | null;
  created_at: string;
}

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3000";

export function AdminInstructorsPage() {
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Search filter
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Modal & Form States
  const [showModal, setShowModal] = useState<boolean>(false);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [currentId, setCurrentId] = useState<string | null>(null);

  const [fullName, setFullName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [bio, setBio] = useState<string>("");
  const [isActive, setIsActive] = useState<boolean>(true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Fetch all instructors
  useEffect(() => {
    let isMounted = true;

    const fetchInstructors = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`${API_BASE_URL}/api/instructors`, {
          withCredentials: true,
        });
        if (isMounted) {
          const data =
            response.data.data?.instructors ||
            response.data.data ||
            response.data ||
            [];
          setInstructors(data);
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          console.error("Failed to fetch instructors:", err);
          setError("Unable to load instructors from the server.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchInstructors();

    return () => {
      isMounted = false;
    };
  }, []);

  // Refetch helper for manual triggers
  const refetchInstructors = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/instructors`, {
        withCredentials: true,
      });
      const data =
        response.data.data?.instructors ||
        response.data.data ||
        response.data ||
        [];
      setInstructors(data);
      setError(null);
    } catch (err) {
      console.error("Failed to refresh instructors:", err);
    }
  };

  // Open Create Modal
  const handleOpenCreate = () => {
    setIsEditing(false);
    setCurrentId(null);
    setFullName("");
    setEmail("");
    setPassword("");
    setBio("");
    setIsActive(true);
    setImageFile(null);
    setImagePreview(null);
    setShowModal(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (instructor: Instructor) => {
    setIsEditing(true);
    setCurrentId(instructor.id);
    setFullName(instructor.full_name);
    setEmail(instructor.email);
    setPassword("");
    setBio(instructor.bio || "");
    setIsActive(instructor.is_active === 1 || instructor.is_active === true);
    setImageFile(null);
    setImagePreview(instructor.profile_image || null);
    setShowModal(true);
  };

  // Handle File Input Change with Preview
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  // Handle Form Submit (Create or Update)
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;

    if (!isEditing && !password.trim()) {
      alert("Password is required when registering a new instructor.");
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      setSuccessMessage(null);

      const formData = new FormData();
      formData.append("full_name", fullName.trim());
      formData.append("email", email.trim().toLowerCase());
      if (password.trim()) {
        formData.append("password", password.trim());
      }
      formData.append("bio", bio.trim());
      formData.append("is_active", String(isActive));
      if (imageFile) {
        formData.append("profile_image", imageFile);
      }

      if (isEditing && currentId) {
        // PATCH update instructor
        await axios.patch(
          `${API_BASE_URL}/api/instructors/${currentId}`,
          formData,
          {
            withCredentials: true,
            headers: { "Content-Type": "multipart/form-data" },
          },
        );
        setSuccessMessage("Instructor profile updated successfully.");
      } else {
        // POST create instructor
        await axios.post(`${API_BASE_URL}/api/instructors`, formData, {
          withCredentials: true,
          headers: { "Content-Type": "multipart/form-data" },
        });
        setSuccessMessage("Instructor registered successfully.");
      }

      setShowModal(false);
      await refetchInstructors();

      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: unknown) {
      console.error("Failed to save instructor:", err);
      const message = axios.isAxiosError(err)
        ? (err.response?.data as { message?: string } | undefined)?.message
        : undefined;
      alert(message || "Failed to save instructor. Please check your inputs.");
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Delete Instructor
  const handleDelete = async (id: string) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this instructor? This will also remove their user account.",
      )
    )
      return;

    try {
      setError(null);
      setSuccessMessage(null);

      await axios.delete(`${API_BASE_URL}/api/instructors/${id}`, {
        withCredentials: true,
      });

      setInstructors((prev) => prev.filter((inst) => inst.id !== id));
      setSuccessMessage("Instructor deleted successfully.");
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: unknown) {
      console.error("Failed to delete instructor:", err);
      const message = axios.isAxiosError(err)
        ? (err.response?.data as { message?: string } | undefined)?.message
        : undefined;
      alert(message || "Failed to delete instructor.");
    }
  };

  // Filter instructors based on search input
  const filteredInstructors = instructors.filter(
    (item) =>
      item.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.bio && item.bio.toLowerCase().includes(searchQuery.toLowerCase())),
  );

  return (
    <div className="container-fluid px-0">
      {/* Page Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold text-dark mb-1">Instructors Management</h2>
          <p className="text-muted mb-0">
            Create, edit, and organize teaching staff profiles and accounts.
          </p>
        </div>
        <button
          className="btn btn-primary d-flex align-items-center gap-2"
          onClick={handleOpenCreate}
        >
          <i className="bi bi-plus-lg"></i>
          <span>Add New Instructor</span>
        </button>
      </div>

      {/* Success Alert */}
      {successMessage && (
        <div
          className="alert alert-success border-0 shadow-sm rounded-3 p-3 mb-4"
          role="alert"
        >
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

      {/* Search Toolbar */}
      <div className="card border-0 shadow-sm rounded-3 p-3 mb-4 bg-white">
        <div className="input-group">
          <span className="input-group-text bg-light border-end-0 text-muted">
            <i className="bi bi-search"></i>
          </span>
          <input
            type="text"
            className="form-control bg-light border-start-0 ps-0 shadow-none"
            placeholder="Search instructors by name, email, or bio..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Instructors Table Card */}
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
                  <th scope="col">Instructor</th>
                  <th scope="col">Email</th>
                  <th scope="col">Biography</th>
                  <th scope="col">Status</th>
                  <th scope="col">Joined Date</th>
                  <th scope="col" className="text-end">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredInstructors.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-5 text-muted">
                      No instructors found. Click "Add New Instructor" to get
                      started.
                    </td>
                  </tr>
                ) : (
                  filteredInstructors.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="d-flex align-items-center gap-3">
                          {item.profile_image ? (
                            <img
                              src={item.profile_image}
                              alt={item.full_name}
                              className="rounded-circle object-fit-cover shadow-sm border"
                              style={{ width: "42px", height: "42px" }}
                            />
                          ) : (
                            <div
                              className="rounded-circle bg-primary-subtle text-primary fw-bold d-flex align-items-center justify-content-center shadow-sm"
                              style={{ width: "42px", height: "42px" }}
                            >
                              {item.full_name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <span className="fw-semibold text-dark d-block">
                              {item.full_name}
                            </span>
                            <small className="text-muted">
                              ID: {item.id.substring(0, 8)}...
                            </small>
                          </div>
                        </div>
                      </td>
                      <td className="text-muted">
                        <i className="bi bi-envelope me-1"></i> {item.email}
                      </td>
                      <td
                        className="text-muted fst-italic text-truncate"
                        style={{ maxWidth: "240px" }}
                        title={item.bio || ""}
                      >
                        {item.bio ? `"${item.bio}"` : "No bio provided."}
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
                      <td>
                        <small className="text-muted">
                          {new Date(item.created_at).toLocaleDateString(
                            "en-US",
                            {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            },
                          )}
                        </small>
                      </td>
                      <td className="text-end">
                        <button
                          className="btn btn-sm btn-outline-secondary me-2"
                          title="Edit Instructor"
                          onClick={() => handleOpenEdit(item)}
                        >
                          <i className="bi bi-pencil-fill"></i>
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          title="Delete Instructor"
                          onClick={() => handleDelete(item.id)}
                        >
                          <i className="bi bi-trash-fill"></i>
                        </button>
                      </td>
                    </tr>
                  ))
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
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
            <div className="modal-content border-0 shadow-lg rounded-3">
              <div className="modal-header bg-light">
                <h5 className="modal-title fw-bold text-dark">
                  {isEditing
                    ? "Edit Instructor Profile"
                    : "Register New Instructor"}
                </h5>
                <button
                  type="button"
                  className="btn-close shadow-none"
                  onClick={() => setShowModal(false)}
                  disabled={submitting}
                ></button>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="modal-body p-4">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">
                        Full Name
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g., Dr. John Doe"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required
                        disabled={submitting}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold">
                        Email Address
                      </label>
                      <input
                        type="email"
                        className="form-control"
                        placeholder="e.g., john.doe@eduvortex.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        disabled={submitting}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold">
                        Password{" "}
                        {isEditing ? (
                          <span className="text-muted fw-normal">
                            (Leave blank to keep current)
                          </span>
                        ) : null}
                      </label>
                      <input
                        type="password"
                        className="form-control"
                        placeholder={
                          isEditing ? "••••••••" : "Enter secure password"
                        }
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required={!isEditing}
                        disabled={submitting}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Status</label>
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

                    <div className="col-md-12">
                      <label className="form-label fw-semibold">
                        Profile Picture
                      </label>
                      <div className="d-flex align-items-center gap-3 mb-2">
                        {imagePreview ? (
                          <img
                            src={imagePreview}
                            alt="Avatar preview"
                            className="rounded-circle object-fit-cover border shadow-sm"
                            style={{ width: "60px", height: "60px" }}
                          />
                        ) : (
                          <div
                            className="rounded-circle bg-light border text-muted d-flex align-items-center justify-content-center"
                            style={{ width: "60px", height: "60px" }}
                          >
                            <i className="bi bi-person fs-3"></i>
                          </div>
                        )}
                        <input
                          type="file"
                          className="form-control"
                          accept="image/*"
                          onChange={handleFileChange}
                          disabled={submitting}
                        />
                      </div>
                      <div className="form-text">
                        Upload a profile image avatar (PNG, JPG).
                      </div>
                    </div>

                    <div className="col-md-12">
                      <label className="form-label fw-semibold">
                        Biography
                      </label>
                      <textarea
                        className="form-control"
                        rows={4}
                        placeholder="Write a short professional background about the instructor..."
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        disabled={submitting}
                      ></textarea>
                    </div>
                  </div>
                </div>

                <div className="modal-footer bg-light">
                  <button
                    type="button"
                    className="btn btn-outline-secondary px-4"
                    onClick={() => setShowModal(false)}
                    disabled={submitting}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary px-4"
                    disabled={submitting}
                  >
                    {submitting
                      ? "Saving..."
                      : isEditing
                        ? "Update Instructor"
                        : "Register Instructor"}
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

export default AdminInstructorsPage;
