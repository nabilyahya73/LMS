import { useState, useEffect } from "react";
import axios from "axios";

interface FeedbackItem {
  id: string;
  student_id: string;
  course_id: string;
  student_name?: string;
  course_title?: string;
  rating: number;
  comment?: string | null;
  created_at: string;
}

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3000";

export function AdminFeedbackPage() {
  const [feedbackList, setFeedbackList] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filters & Search States
  const [filterRating, setFilterRating] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Fetch all feedback records
  useEffect(() => {
    let isMounted = true;

    const fetchFeedback = async () => {
      try {
        if (isMounted) setLoading(true);

        const response = await axios.get(`${API_BASE_URL}/api/feedback`, {
          withCredentials: true,
        });

        if (isMounted) {
          const data =
            response.data.data?.feedback ||
            response.data.data ||
            response.data ||
            [];
          setFeedbackList(data);
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          console.error("Failed to fetch feedback records:", err);
          setError(
            "Unable to load feedback and course reviews from the server.",
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchFeedback();

    return () => {
      isMounted = false;
    };
  }, []);

  // Refetch helper for manual triggers after mutations
  const refetchFeedback = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/feedback`, {
        withCredentials: true,
      });

      const data =
        response.data.data?.feedback ||
        response.data.data ||
        response.data ||
        [];

      setFeedbackList(data);
      setError(null);
    } catch (err) {
      console.error("Failed to refresh feedback records:", err);
      setError("Unable to refresh feedback records.");
    }
  };

  // Handle Delete Feedback
  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this review?")) return;

    try {
      setError(null);
      setSuccessMessage(null);

      await axios.delete(`${API_BASE_URL}/api/feedback/${id}`, {
        withCredentials: true,
      });

      setSuccessMessage("Review deleted successfully.");
      await refetchFeedback();
    } catch (err: unknown) {
      console.error("Failed to delete feedback:", err);

      const message = axios.isAxiosError(err)
        ? (err.response?.data as { message?: string } | undefined)?.message
        : undefined;

      alert(message || "Failed to delete feedback record.");
    }
  };

  // Filter & Search Logic
  const filteredFeedback = feedbackList.filter((item) => {
    const matchesRating =
      filterRating === "ALL" || Number(item.rating) === Number(filterRating);
    const matchesSearch =
      (item.student_name &&
        item.student_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (item.course_title &&
        item.course_title.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (item.comment &&
        item.comment.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesRating && matchesSearch;
  });

  // Calculate overall average rating
  const averageRating =
    feedbackList.length > 0
      ? (
          feedbackList.reduce((acc, curr) => acc + Number(curr.rating), 0) /
          feedbackList.length
        ).toFixed(1)
      : "0.0";

  return (
    <div className="container-fluid px-0">
      {/* Page Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold text-dark mb-1">Student Feedback & Reviews</h2>
          <p className="text-muted mb-0">
            Monitor course ratings, student feedback, and manage platform
            reviews.
          </p>
        </div>

        <div className="card border-0 shadow-sm bg-white px-3 py-2 rounded-3 d-flex flex-row align-items-center gap-3">
          <div>
            <span className="text-muted small d-block">Overall Rating</span>
            <div className="fw-bold text-dark fs-5 d-flex align-items-center gap-1">
              <i className="bi bi-star-fill text-warning"></i>
              <span>{averageRating}</span>
              <span className="text-muted small fw-normal">
                ({feedbackList.length} reviews)
              </span>
            </div>
          </div>
        </div>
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

      {/* Filters & Search Toolbar */}
      <div className="card border-0 shadow-sm rounded-3 p-3 mb-4 bg-white">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-md-6">
            <div className="input-group">
              <span className="input-group-text bg-light border-end-0 text-muted">
                <i className="bi bi-search"></i>
              </span>
              <input
                type="text"
                className="form-control bg-light border-start-0 ps-0 shadow-none"
                placeholder="Search by student, course title, or comment..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="col-12 col-md-6 d-flex justify-content-md-end gap-2 flex-wrap">
            {["ALL", "5", "4", "3", "2", "1"].map((rate) => (
              <button
                key={rate}
                className={`btn btn-sm ${
                  filterRating === rate
                    ? "btn-primary"
                    : "btn-outline-secondary"
                }`}
                onClick={() => setFilterRating(rate)}
              >
                {rate === "ALL" ? "All Ratings" : `${rate} Stars`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Feedback Table Card */}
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
                  <th scope="col">Course Title</th>
                  <th scope="col">Student</th>
                  <th scope="col">Rating</th>
                  <th scope="col">Comment</th>
                  <th scope="col">Submitted Date</th>
                  <th scope="col" className="text-end">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredFeedback.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-5 text-muted">
                      No feedback records found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  filteredFeedback.map((item) => (
                    <tr key={item.id}>
                      <td className="fw-semibold text-dark">
                        {item.course_title || "Unnamed Course"}
                      </td>

                      <td>
                        <span className="text-dark">
                          <i className="bi bi-person-fill me-1 text-muted"></i>
                          {item.student_name || item.student_id}
                        </span>
                      </td>

                      <td>
                        <span className="badge bg-warning-subtle text-warning border border-warning-subtle px-2 py-1 fw-bold">
                          <i className="bi bi-star-fill me-1"></i>
                          {item.rating} / 5
                        </span>
                      </td>

                      <td
                        className="text-muted fst-italic"
                        style={{ maxWidth: "300px" }}
                      >
                        {item.comment
                          ? `"${
                              item.comment.length > 90
                                ? `${item.comment.substring(0, 90)}...`
                                : item.comment
                            }"`
                          : "No comment provided."}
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

                      <td className="text-end">
                        <button
                          className="btn btn-sm btn-outline-danger"
                          title="Delete Review"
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
    </div>
  );
}

export default AdminFeedbackPage;
