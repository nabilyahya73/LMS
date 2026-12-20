import { useState, useEffect, type FormEvent } from "react";
import axios from "axios";

interface User {
  id: string;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean | number;
  created_at?: string;
  updated_at?: string;
}

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3000";

// Safely extract arrays from various API response formats without using 'any'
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

export function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Modal & Form States
  const [showModal, setShowModal] = useState<boolean>(false);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Form Fields
  const [fullName, setFullName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [role, setRole] = useState<string>("STUDENT");
  const [isActive, setIsActive] = useState<boolean>(true);

  // Fetch all users
  useEffect(() => {
    let isMounted = true;

    const fetchUsers = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await axios.get(`${API_BASE_URL}/api/users`, {
          withCredentials: true,
        });

        if (!isMounted) return;

        const userData = extractArray<User>(response.data, "users");
        setUsers(userData);
      } catch (err: unknown) {
        if (isMounted) {
          console.error("Failed to fetch users:", err);
          setError("Unable to load users from the server.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchUsers();

    return () => {
      isMounted = false;
    };
  }, []);

  const refetchUsers = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/users`, {
        withCredentials: true,
      });
      const userData = extractArray<User>(response.data, "users");
      setUsers(userData);
      setError(null);
    } catch (err: unknown) {
      console.error("Failed to refresh users:", err);
      setError("Unable to refresh user records.");
    }
  };

  // Open Create Modal
  const handleOpenCreate = () => {
    setIsEditing(false);
    setCurrentId(null);
    setFullName("");
    setEmail("");
    setPassword("");
    setRole("STUDENT");
    setIsActive(true);
    setShowModal(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (user: User) => {
    setIsEditing(true);
    setCurrentId(user.id);
    setFullName(user.full_name);
    setEmail(user.email);
    setPassword(""); // Don't prefill password
    setRole(user.role);
    setIsActive(user.is_active === true || user.is_active === 1);
    setShowModal(true);
  };

  // Handle Form Submission (Create or Update)
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!fullName.trim() || !email.trim()) {
      setError("Please fill in all required fields.");
      return;
    }

    if (!isEditing && !password.trim()) {
      setError("Password is required when creating a new user.");
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      setSuccessMessage(null);

      if (isEditing && currentId) {
        const payload: Record<string, unknown> = {
          full_name: fullName.trim(),
          email: email.trim(),
          role,
          is_active: isActive,
        };

        if (password.trim()) {
          payload.password = password.trim();
        }

        await axios.patch(`${API_BASE_URL}/api/users/${currentId}`, payload, {
          withCredentials: true,
        });

        setSuccessMessage("User updated successfully.");
      } else {
        const payload = {
          full_name: fullName.trim(),
          email: email.trim(),
          password: password.trim(),
          role,
          is_active: isActive,
        };

        await axios.post(`${API_BASE_URL}/api/users`, payload, {
          withCredentials: true,
        });

        setSuccessMessage("User created successfully.");
      }

      setShowModal(false);
      await refetchUsers();

      window.setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: unknown) {
      console.error("Failed to save user:", err);
      const message = axios.isAxiosError(err)
        ? (err.response?.data as { message?: string } | undefined)?.message
        : err instanceof Error
          ? err.message
          : undefined;

      setError(message || "Failed to save user record.");
    } finally {
      setSubmitting(false);
    }
  };

  // Delete User
  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this user?")) {
      return;
    }

    try {
      setError(null);
      setSuccessMessage(null);

      await axios.delete(`${API_BASE_URL}/api/users/${id}`, {
        withCredentials: true,
      });

      setSuccessMessage("User deleted successfully.");
      await refetchUsers();

      window.setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: unknown) {
      console.error("Failed to delete user:", err);
      const message = axios.isAxiosError(err)
        ? (err.response?.data as { message?: string } | undefined)?.message
        : err instanceof Error
          ? err.message
          : undefined;

      setError(message || "Failed to delete user.");
    }
  };

  return (
    <div className="container-fluid px-0">
      {/* Page Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold text-dark mb-1">Users & Roles Management</h2>
          <p className="text-muted mb-0">
            Manage system users, student accounts, and access roles.
          </p>
        </div>

        <button
          className="btn btn-primary d-flex align-items-center gap-2"
          onClick={handleOpenCreate}
        >
          <i className="bi bi-person-plus-fill"></i>
          <span>Add New User</span>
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

      {/* Users Table */}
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
                  <th>Full Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>

              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-5 text-muted">
                      No users found in the system.
                    </td>
                  </tr>
                ) : (
                  users.map((user) => {
                    const isActiveBool =
                      user.is_active === true || user.is_active === 1;

                    return (
                      <tr key={user.id}>
                        <td>
                          <div className="fw-bold text-dark">
                            {user.full_name}
                          </div>
                        </td>

                        <td>
                          <span className="text-muted">{user.email}</span>
                        </td>

                        <td>
                          <span
                            className={`badge ${
                              user.role === "ADMIN"
                                ? "bg-danger-subtle text-danger border border-danger-subtle"
                                : "bg-primary-subtle text-primary border border-primary-subtle"
                            }`}
                          >
                            {user.role}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`badge ${
                              isActiveBool
                                ? "bg-success-subtle text-success border border-success-subtle"
                                : "bg-secondary-subtle text-secondary border border-secondary-subtle"
                            }`}
                          >
                            {isActiveBool ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td className="text-end">
                          <button
                            className="btn btn-sm btn-outline-secondary me-2"
                            title="Edit User"
                            onClick={() => handleOpenEdit(user)}
                          >
                            <i className="bi bi-pencil-fill"></i>
                          </button>

                          <button
                            className="btn btn-sm btn-outline-danger"
                            title="Delete User"
                            onClick={() => handleDelete(user.id)}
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
                    ? "Edit User Account"
                    : "Create New Student Account"}
                </h5>
                <button
                  type="button"
                  className="btn-close shadow-none"
                  onClick={() => setShowModal(false)}
                  disabled={submitting}
                ></button>
              </div>

              {/* Form container */}
              <form
                onSubmit={handleSubmit}
                className="d-flex flex-column flex-grow-1 overflow-hidden"
              >
                {/* Modal Body */}
                <div
                  className="modal-body p-3 p-sm-4 overflow-y-auto"
                  style={{
                    WebkitOverflowScrolling: "touch",
                    touchAction: "pan-y",
                  }}
                >
                  <div className="row g-3">
                    {/* Full Name */}
                    <div className="col-12">
                      <label className="form-label fw-semibold text-dark small">
                        Full Name
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. John Doe"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required
                        disabled={submitting}
                      />
                    </div>

                    {/* Email */}
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-semibold text-dark small">
                        Email Address
                      </label>
                      <input
                        type="email"
                        className="form-control"
                        placeholder="e.g. john@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        disabled={submitting}
                      />
                    </div>

                    {/* Password */}
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-semibold text-dark small">
                        Password{" "}
                        {isEditing && (
                          <span className="text-muted fw-normal">
                            (Leave blank to keep current)
                          </span>
                        )}
                      </label>
                      <input
                        type="password"
                        className="form-control"
                        placeholder={isEditing ? "••••••••" : "Enter password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required={!isEditing}
                        disabled={submitting}
                      />
                    </div>

                    {/* Role Selection */}
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-semibold text-dark small">
                        User Role
                      </label>
                      <select
                        className="form-select"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        disabled={submitting}
                      >
                        <option value="STUDENT">Student</option>
                        <option value="ADMIN">Admin</option>
                      </select>
                    </div>

                    {/* Status Selection */}
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-semibold text-dark small">
                        Account Status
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
                  </div>
                </div>

                {/* Modal Footer */}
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
                        ? "Update User"
                        : "Create User"}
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

export default AdminUsersPage;
