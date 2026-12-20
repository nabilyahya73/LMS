import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import axios from "axios";

type EnrollmentRequestStatus = "PENDING" | "APPROVED" | "REJECTED";
type StatusFilter = "ALL" | EnrollmentRequestStatus;

interface EnrollmentRequestItem {
  id: string;
  full_name: string;
  email: string;
  course_id: string;
  course_title?: string | null;
  status: EnrollmentRequestStatus;
  rejection_reason?: string | null;
  reviewed_by?: string | null;
  reviewer_name?: string | null;
  created_at: string;
  reviewed_at?: string | null;
}

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3000";

const api = axios.create({
  baseURL: `${API_BASE_URL.replace(/\/+$/, "")}/api/enrollment-requests`,
  withCredentials: true,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

const extractRequests = (responseData: unknown): EnrollmentRequestItem[] => {
  if (!responseData || typeof responseData !== "object") return [];
  const record = responseData as Record<string, unknown>;
  const data = record.data;

  if (Array.isArray(data)) return data as EnrollmentRequestItem[];
  if (
    data &&
    typeof data === "object" &&
    Array.isArray((data as Record<string, unknown>).requests)
  ) {
    return (data as Record<string, unknown>)
      .requests as EnrollmentRequestItem[];
  }
  if (Array.isArray(record.requests)) {
    return record.requests as EnrollmentRequestItem[];
  }
  return [];
};

const formatDate = (value?: string | null): string => {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const renderStatusBadge = (status: EnrollmentRequestStatus) => {
  switch (status) {
    case "APPROVED":
      return (
        <span className="badge bg-success-subtle text-success border border-success border-opacity-25 px-3 py-1.5 rounded-pill fw-semibold">
          <i className="bi bi-check-circle-fill me-1"></i>Approved
        </span>
      );
    case "REJECTED":
      return (
        <span className="badge bg-danger-subtle text-danger border border-danger border-opacity-25 px-3 py-1.5 rounded-pill fw-semibold">
          <i className="bi bi-x-circle-fill me-1"></i>Rejected
        </span>
      );
    default:
      return (
        <span className="badge bg-warning-subtle text-warning-emphasis border border-warning border-opacity-25 px-3 py-1.5 rounded-pill fw-semibold">
          <i className="bi bi-hourglass-split me-1"></i>Pending
        </span>
      );
  }
};

export function AdminEnrollmentRequestsPage() {
  const [requests, setRequests] = useState<EnrollmentRequestItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("PENDING");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [actionId, setActionId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "danger";
    message: string;
  } | null>(null);

  const [rejectTarget, setRejectTarget] =
    useState<EnrollmentRequestItem | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>("");

  const fetchRequests = useCallback(
    async (filter: StatusFilter): Promise<void> => {
      try {
        setLoading(true);
        setError(null);

        const response = await api.get("/", {
          params: filter !== "ALL" ? { status: filter } : undefined,
        });

        setRequests(extractRequests(response.data));
      } catch (err: unknown) {
        const message = axios.isAxiosError(err)
          ? err.response?.data?.message || err.message
          : "Failed to load enrollment requests.";
        setError(message);
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    let active = true;

    const loadRequests = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await api.get("/", {
          params: statusFilter !== "ALL" ? { status: statusFilter } : undefined,
        });

        if (active) {
          setRequests(extractRequests(response.data));
        }
      } catch (err: unknown) {
        if (!active) return;
        const message = axios.isAxiosError(err)
          ? err.response?.data?.message || err.message
          : "Failed to load enrollment requests.";
        setError(message);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadRequests();

    return () => {
      active = false;
    };
  }, [statusFilter]);

  const handleApprove = async (item: EnrollmentRequestItem): Promise<void> => {
    try {
      setActionId(item.id);
      setFeedback(null);

      const response = await api.post(`/${item.id}/approve`);
      setFeedback({
        type: "success",
        message:
          response.data?.message ||
          `Approved ${item.full_name} and activated course enrollment.`,
      });

      await fetchRequests(statusFilter);
    } catch (err: unknown) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.message || err.message
        : "Failed to approve enrollment request.";
      setFeedback({ type: "danger", message });
    } finally {
      setActionId(null);
    }
  };

  const openRejectModal = (item: EnrollmentRequestItem) => {
    setRejectTarget(item);
    setRejectionReason("");
  };

  const closeRejectModal = () => {
    setRejectTarget(null);
    setRejectionReason("");
  };

  const handleConfirmReject = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!rejectTarget) return;

    try {
      setActionId(rejectTarget.id);
      setFeedback(null);

      const response = await api.post(`/${rejectTarget.id}/reject`, {
        rejection_reason: rejectionReason.trim() || null,
      });

      setFeedback({
        type: "success",
        message:
          response.data?.message ||
          `Rejected enrollment request from ${rejectTarget.full_name}.`,
      });

      closeRejectModal();
      await fetchRequests(statusFilter);
    } catch (err: unknown) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.message || err.message
        : "Failed to reject enrollment request.";
      setFeedback({ type: "danger", message });
    } finally {
      setActionId(null);
    }
  };

  const filteredRequests = requests.filter((reqItem) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return (
      reqItem.full_name.toLowerCase().includes(q) ||
      reqItem.email.toLowerCase().includes(q) ||
      (reqItem.course_title || "").toLowerCase().includes(q) ||
      reqItem.course_id.toLowerCase().includes(q)
    );
  });

  const pendingCount = requests.filter((r) => r.status === "PENDING").length;

  return (
    <div className="bg-light min-vh-100 py-4 py-md-5">
      <div className="container">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="d-flex flex-column flex-md-row justify-content-between align-md-items-center gap-3 mb-4"
        >
          <div>
            <span className="badge bg-primary-subtle text-primary px-3 py-1.5 rounded-pill fw-semibold mb-2">
              Admin Portal
            </span>
            <h1 className="h2 fw-bold text-dark mb-1">Enrollment Requests</h1>
            <p className="text-secondary mb-0 small">
              Review prospective student applications, create accounts, and
              activate course enrollments.
            </p>
          </div>

          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary rounded-pill px-3 py-2 d-flex align-items-center gap-2"
              onClick={() => fetchRequests(statusFilter)}
              disabled={loading}
            >
              <i className="bi bi-arrow-clockwise"></i>
              <span>Refresh</span>
            </button>
          </div>
        </motion.div>

        {feedback && (
          <div
            className={`alert alert-${feedback.type} alert-dismissible fade show border-0 shadow-xs rounded-4 mb-4`}
            role="alert"
          >
            <i
              className={`bi ${
                feedback.type === "success"
                  ? "bi-check-circle-fill"
                  : "bi-exclamation-triangle-fill"
              } me-2`}
            ></i>
            {feedback.message}
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={() => setFeedback(null)}
            ></button>
          </div>
        )}

        <div className="card border-0 shadow-sm rounded-4 p-3 p-md-4 bg-white mb-4">
          <div className="row g-3 align-items-center justify-content-between">
            <div className="col-lg-auto">
              <div className="d-flex flex-wrap gap-2" role="tablist">
                {(
                  [
                    { key: "PENDING", label: "Pending" },
                    { key: "APPROVED", label: "Approved" },
                    { key: "REJECTED", label: "Rejected" },
                    { key: "ALL", label: "All Requests" },
                  ] as const
                ).map((tab) => {
                  const isActive = statusFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStatusFilter(tab.key)}
                      className={`btn btn-sm rounded-pill px-3 py-2 fw-semibold d-flex align-items-center gap-2 ${
                        isActive
                          ? "btn-primary shadow-xs"
                          : "btn-light text-secondary border"
                      }`}
                    >
                      <span>{tab.label}</span>
                      {tab.key === "PENDING" && pendingCount > 0 && (
                        <span
                          className={`badge rounded-pill ${
                            isActive
                              ? "bg-white text-primary"
                              : "bg-warning text-dark"
                          }`}
                        >
                          {pendingCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="col-lg-4">
              <div className="input-group">
                <span className="input-group-text bg-light border-0 rounded-start-pill ps-3">
                  <i className="bi bi-search text-secondary"></i>
                </span>
                <input
                  type="text"
                  className="form-control bg-light border-0 rounded-end-pill py-2 shadow-none"
                  placeholder="Search student, email, or course..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
          {loading ? (
            <div className="py-5 text-center">
              <div
                className="spinner-border text-primary"
                role="status"
                style={{ width: "2.5rem", height: "2.5rem" }}
              >
                <span className="visually-hidden">Loading...</span>
              </div>
              <p className="text-secondary mt-3 mb-0 small fw-medium">
                Loading enrollment requests...
              </p>
            </div>
          ) : error ? (
            <div className="p-5 text-center">
              <div className="text-danger mb-2">
                <i className="bi bi-exclamation-octagon fs-2"></i>
              </div>
              <h5 className="fw-bold text-dark">Unable to Load Requests</h5>
              <p className="text-secondary small mb-3">{error}</p>
              <button
                type="button"
                className="btn btn-primary btn-sm rounded-pill px-4 py-2"
                onClick={() => fetchRequests(statusFilter)}
              >
                Try Again
              </button>
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="p-5 text-center text-secondary">
              <i className="bi bi-inbox display-5 opacity-50 d-block mb-2"></i>
              <h5 className="fw-bold text-dark">
                No Enrollment Requests Found
              </h5>
              <p className="small mb-0">
                {searchQuery
                  ? "No requests match your current search query."
                  : `There are no ${
                      statusFilter === "ALL"
                        ? ""
                        : statusFilter.toLowerCase() + " "
                    }enrollment requests right now.`}
              </p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="bg-light text-secondary small text-uppercase">
                  <tr>
                    <th className="py-3 ps-4">Applicant</th>
                    <th className="py-3">Requested Course</th>
                    <th className="py-3">Submitted</th>
                    <th className="py-3">Status</th>
                    <th className="py-3 pe-4 text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRequests.map((item) => {
                    const isBusy = actionId === item.id;
                    return (
                      <tr key={item.id}>
                        <td className="py-3 ps-4">
                          <div className="fw-semibold text-dark">
                            {item.full_name}
                          </div>
                          <div className="small text-secondary">
                            {item.email}
                          </div>
                        </td>
                        <td className="py-3">
                          <div className="fw-medium text-dark">
                            {item.course_title || item.course_id}
                          </div>
                          {!item.course_title && (
                            <div className="small text-muted font-monospace">
                              {item.course_id}
                            </div>
                          )}
                        </td>
                        <td className="py-3 small text-secondary">
                          <div>{formatDate(item.created_at)}</div>
                          {item.reviewed_at && (
                            <div
                              className="text-muted"
                              style={{ fontSize: "11px" }}
                            >
                              Reviewed {formatDate(item.reviewed_at)}
                            </div>
                          )}
                        </td>
                        <td className="py-3">
                          <div>{renderStatusBadge(item.status)}</div>
                          {item.status === "REJECTED" &&
                            item.rejection_reason && (
                              <div
                                className="small text-danger mt-1"
                                style={{ maxWidth: "240px" }}
                              >
                                Reason: {item.rejection_reason}
                              </div>
                            )}
                        </td>
                        <td className="py-3 pe-4 text-end">
                          {item.status === "PENDING" ? (
                            <div className="d-inline-flex gap-2">
                              <button
                                type="button"
                                className="btn btn-success btn-sm rounded-pill px-3 py-1.5 fw-semibold d-inline-flex align-items-center gap-1"
                                disabled={isBusy}
                                onClick={() => handleApprove(item)}
                              >
                                {isBusy ? (
                                  <span
                                    className="spinner-border spinner-border-sm"
                                    role="status"
                                    aria-hidden="true"
                                  ></span>
                                ) : (
                                  <i className="bi bi-check-lg"></i>
                                )}
                                <span>Approve</span>
                              </button>

                              <button
                                type="button"
                                className="btn btn-outline-danger btn-sm rounded-pill px-3 py-1.5 fw-semibold d-inline-flex align-items-center gap-1"
                                disabled={isBusy}
                                onClick={() => openRejectModal(item)}
                              >
                                <i className="bi bi-x-lg"></i>
                                <span>Reject</span>
                              </button>
                            </div>
                          ) : (
                            <span className="small text-muted">
                              {item.reviewer_name
                                ? `By ${item.reviewer_name}`
                                : "Processed"}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {rejectTarget && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.5)" }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow-lg rounded-4">
              <form onSubmit={handleConfirmReject}>
                <div className="modal-header border-0 pb-0 pt-4 px-4">
                  <h5 className="modal-title fw-bold text-dark">
                    Reject Enrollment Request
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    aria-label="Close"
                    onClick={closeRejectModal}
                    disabled={actionId === rejectTarget.id}
                  ></button>
                </div>
                <div className="modal-body px-4 py-3">
                  <p className="text-secondary small mb-3">
                    Are you sure you want to reject the request from{" "}
                    <strong className="text-dark">
                      {rejectTarget.full_name}
                    </strong>{" "}
                    ({rejectTarget.email})?
                  </p>
                  <label className="form-label small fw-semibold text-dark">
                    Rejection Reason (Optional)
                  </label>
                  <textarea
                    rows={3}
                    className="form-control bg-light border-0 rounded-3 shadow-none"
                    placeholder="e.g. Course capacity reached or incomplete details..."
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                  />
                </div>
                <div className="modal-footer border-0 pt-0 pb-4 px-4 gap-2">
                  <button
                    type="button"
                    className="btn btn-light rounded-pill px-4 py-2 fw-semibold"
                    onClick={closeRejectModal}
                    disabled={actionId === rejectTarget.id}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-danger rounded-pill px-4 py-2 fw-semibold"
                    disabled={actionId === rejectTarget.id}
                  >
                    {actionId === rejectTarget.id
                      ? "Rejecting..."
                      : "Confirm Rejection"}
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

export default AdminEnrollmentRequestsPage;
