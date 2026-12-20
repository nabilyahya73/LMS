import { useState, useEffect } from "react";
import axios from "axios";

interface FinancialAidItem {
  id: string;
  student_id: string;
  course_id: string;
  student_name?: string;
  course_title?: string;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reviewed_by?: string | null;
  reviewer_name?: string | null;
  created_at: string;
}

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3000";

export function AdminFinancialAidPage() {
  const [requests, setRequests] = useState<FinancialAidItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filters & Search States
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Fetch all financial aid requests on mount
  useEffect(() => {
    let isMounted = true;

    const fetchFinancialAid = async () => {
      try {
        if (isMounted) setLoading(true);

        const response = await axios.get(`${API_BASE_URL}/api/financial-aid`, {
          withCredentials: true,
        });

        if (isMounted) {
          const data =
            response.data.data?.financial_aid ||
            response.data.data ||
            response.data ||
            [];
          setRequests(data);
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          console.error("Failed to fetch financial aid requests:", err);
          setError(
            "Unable to load financial aid applications from the server.",
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchFinancialAid();

    return () => {
      isMounted = false;
    };
  }, []);

  // Refetch helper for manual updates after reviews
  const refetchRequests = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/financial-aid`, {
        withCredentials: true,
      });
      const data =
        response.data.data?.financial_aid ||
        response.data.data ||
        response.data ||
        [];
      setRequests(data);
      setError(null);
    } catch (err) {
      console.error("Failed to refresh financial aid requests:", err);
      setError("Unable to refresh financial aid records.");
    }
  };

  // Review / Approve / Reject Handler matching `PUT /:id/review`
  const handleReviewRequest = async (
    id: string,
    newStatus: "APPROVED" | "REJECTED",
  ) => {
    try {
      setError(null);
      setSuccessMessage(null);

      await axios.put(
        `${API_BASE_URL}/api/financial-aid/${id}/review`,
        { status: newStatus },
        { withCredentials: true },
      );

      setSuccessMessage(
        `Financial aid request successfully ${newStatus.toLowerCase()}.`,
      );
      await refetchRequests();

      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: unknown) {
      console.error("Failed to review financial aid request:", err);
      const message = axios.isAxiosError(err)
        ? (err.response?.data as { message?: string } | undefined)?.message
        : undefined;
      alert(message || "Failed to update financial aid status.");
    }
  };

  // Filter & Search Logic
  const filteredRequests = requests.filter((item) => {
    const matchesStatus =
      filterStatus === "ALL" || item.status === filterStatus;
    const matchesSearch =
      (item.student_name &&
        item.student_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (item.course_title &&
        item.course_title.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (item.reason &&
        item.reason.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="container-fluid px-0">
      {/* Page Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold text-dark mb-1">Financial Aid Requests</h2>
          <p className="text-muted mb-0">
            Review student financial aid applications, reasons, and manage
            approval statuses.
          </p>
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
                placeholder="Search by student name, course title, or statement..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="col-12 col-md-6 d-flex justify-content-md-end gap-2 flex-wrap">
            {["ALL", "PENDING", "APPROVED", "REJECTED"].map((st) => (
              <button
                key={st}
                className={`btn btn-sm ${
                  filterStatus === st ? "btn-primary" : "btn-outline-secondary"
                }`}
                onClick={() => setFilterStatus(st)}
              >
                {st.charAt(0) + st.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table Card */}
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
                  <th scope="col">Student</th>
                  <th scope="col">Course Title</th>
                  <th scope="col">Reason / Statement</th>
                  <th scope="col">Status</th>
                  <th scope="col">Submitted Date</th>
                  <th scope="col" className="text-end">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-5 text-muted">
                      No financial aid requests found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  filteredRequests.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <span className="fw-semibold text-dark">
                          <i className="bi bi-person-fill me-1 text-muted"></i>
                          {item.student_name || item.student_id}
                        </span>
                      </td>

                      <td>
                        <span className="badge bg-light text-dark border">
                          {item.course_title || item.course_id}
                        </span>
                      </td>

                      <td
                        className="text-muted fst-italic"
                        style={{ maxWidth: "280px" }}
                      >
                        {item.reason && item.reason.length > 80
                          ? `"${item.reason.substring(0, 80)}..."`
                          : `"${item.reason || "No reason provided."}"`}
                      </td>

                      <td>
                        <span
                          className={`badge ${
                            item.status === "APPROVED"
                              ? "bg-success-subtle text-success border border-success-subtle"
                              : item.status === "PENDING"
                                ? "bg-warning-subtle text-warning border border-warning-subtle"
                                : "bg-danger-subtle text-danger border border-danger-subtle"
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>

                      <td>
                        <span className="badge bg-light text-dark border">
                          {new Date(item.created_at).toLocaleDateString(
                            "en-US",
                            {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            },
                          )}
                        </span>
                      </td>

                      <td className="text-end">
                        {item.status === "PENDING" ? (
                          <div className="d-flex justify-content-end gap-2">
                            <button
                              className="btn btn-sm btn-outline-success"
                              title="Approve Request"
                              onClick={() =>
                                handleReviewRequest(item.id, "APPROVED")
                              }
                            >
                              <i className="bi bi-check-lg"></i>
                            </button>
                            <button
                              className="btn btn-sm btn-outline-danger"
                              title="Reject Request"
                              onClick={() =>
                                handleReviewRequest(item.id, "REJECTED")
                              }
                            >
                              <i className="bi bi-x-lg"></i>
                            </button>
                          </div>
                        ) : (
                          <span className="text-muted small">
                            Reviewed by {item.reviewer_name || "Admin"}
                          </span>
                        )}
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

export default AdminFinancialAidPage;
