import { useState, useEffect, type FormEvent } from "react";
import axios from "axios";

interface Announcement {
  id: string;
  user_id: string;
  author_name?: string;
  title: string;
  content: string;
  created_at: string;
}

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3000";

export function AdminAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Modal & Form States
  const [showModal, setShowModal] = useState<boolean>(false);
  const [title, setTitle] = useState<string>("");
  const [content, setContent] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Fetch all announcements
  useEffect(() => {
    let isMounted = true;

    const fetchAnnouncements = async () => {
      try {
        setLoading(true);

        const response = await axios.get(`${API_BASE_URL}/api/announcements`, {
          withCredentials: true,
        });

        if (isMounted) {
          const data = response.data.data || response.data;
          setAnnouncements(data);
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          console.error("Failed to fetch announcements:", err);
          setError("Unable to load announcements from the server.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchAnnouncements();

    return () => {
      isMounted = false;
    };
  }, []);

  // Refetch helper for manual triggers
  const refetchAnnouncements = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/announcements`, {
        withCredentials: true,
      });

      const data = response.data.data || response.data;

      setAnnouncements(data);
      setError(null);
    } catch (err) {
      console.error("Failed to refresh announcements:", err);
      setError("Unable to refresh announcements.");
    }
  };

  // Open Create Modal
  const handleOpenCreate = () => {
    setTitle("");
    setContent("");
    setShowModal(true);
  };

  // Handle Form Submit
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !content.trim()) return;

    try {
      setSubmitting(true);
      setError(null);
      setSuccessMessage(null);

      await axios.post(
        `${API_BASE_URL}/api/announcements`,
        {
          title: title.trim(),
          content: content.trim(),
        },
        {
          withCredentials: true,
        },
      );

      setShowModal(false);
      setTitle("");
      setContent("");

      setSuccessMessage(
        "Announcement published successfully and email broadcast dispatched to active students!",
      );

      await refetchAnnouncements();
    } catch (err: unknown) {
      console.error("Failed to create announcement:", err);

      const message = axios.isAxiosError(err)
        ? (err.response?.data as { message?: string } | undefined)?.message
        : undefined;

      alert(message || "Failed to publish announcement.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-fluid px-0">
      {/* Page Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold text-dark mb-1">Announcements Management</h2>

          <p className="text-muted mb-0">
            Create and publish platform-wide announcements to notify students.
          </p>
        </div>

        <button
          className="btn btn-primary d-flex align-items-center gap-2"
          onClick={handleOpenCreate}
        >
          <i className="bi bi-plus-lg"></i>
          <span>New Announcement</span>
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

      {/* Announcements Table Card */}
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
                  <th scope="col">Announcement Title</th>
                  <th scope="col">Content</th>
                  <th scope="col">Author</th>
                  <th scope="col">Published Date</th>
                </tr>
              </thead>

              <tbody>
                {announcements.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-5 text-muted">
                      No announcements found. Click "New Announcement" to
                      publish your first announcement.
                    </td>
                  </tr>
                ) : (
                  announcements.map((item) => (
                    <tr key={item.id}>
                      <td className="fw-semibold text-dark">{item.title}</td>

                      <td
                        className="text-muted"
                        style={{
                          maxWidth: "350px",
                          whiteSpace: "pre-line",
                        }}
                      >
                        {item.content.length > 120
                          ? `${item.content.substring(0, 120)}...`
                          : item.content}
                      </td>

                      <td>
                        <span className="text-dark">
                          <i className="bi bi-person-fill me-1 text-muted"></i>
                          {item.author_name || "Administrator"}
                        </span>
                      </td>

                      <td>
                        <span className="badge bg-light text-dark border">
                          {new Date(item.created_at).toLocaleString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Announcement Modal */}
      {showModal && (
        <div
          className="modal show fade d-block"
          tabIndex={-1}
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow-lg rounded-3">
              <div className="modal-header bg-light">
                <h5 className="modal-title fw-bold text-dark">
                  Create New Announcement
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
                  <div className="alert alert-info border-0 small mb-4">
                    <i className="bi bi-info-circle-fill me-1"></i>
                    Publishing this announcement will notify all active students
                    through an automated <strong>SMTP email broadcast</strong>.
                  </div>

                  {/* Title */}
                  <div className="mb-3">
                    <label className="form-label fw-semibold">
                      Announcement Title
                    </label>

                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g., Spring Semester Enrollment Now Open!"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                      maxLength={255}
                      disabled={submitting}
                    />
                  </div>

                  {/* Content */}
                  <div className="mb-3">
                    <label className="form-label fw-semibold">
                      Content & Message
                    </label>

                    <textarea
                      className="form-control"
                      rows={6}
                      placeholder="Write your announcement message here..."
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      required
                      disabled={submitting}
                    ></textarea>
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
                    {submitting ? "Publishing..." : "Publish Announcement"}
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

export default AdminAnnouncementsPage;
