import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="container d-flex flex-column justify-content-center align-items-center min-vh-100 text-center py-5 bg-light">
      <div
        className="card border-0 shadow-sm rounded-4 p-5 bg-white"
        style={{ maxWidth: "520px", width: "100%" }}
      >
        <div className="mb-4">
          <div
            className="bg-danger-subtle text-danger rounded-circle d-flex align-items-center justify-content-center mx-auto"
            style={{ width: "80px", height: "80px", fontSize: "2.5rem" }}
          >
            <i className="bi bi-exclamation-octagon-fill"></i>
          </div>
        </div>

        <h1 className="display-4 fw-bold text-dark mb-1">404</h1>
        <h4 className="fw-semibold text-secondary mb-3">Page Not Found</h4>

        <p className="text-muted mb-4">
          The page you are looking for might have been removed, had its name
          changed, or is temporarily unavailable.
        </p>

        <div className="d-flex justify-content-center gap-3 flex-wrap">
          <Link
            to="/"
            className="btn btn-primary px-4 py-2 rounded-3 shadow-sm d-flex align-items-center gap-2"
          >
            <i className="bi bi-house-door-fill"></i>
            <span>Back to Home</span>
          </Link>
          <button
            className="btn btn-outline-secondary px-4 py-2 rounded-3 d-flex align-items-center gap-2"
            onClick={() => window.history.back()}
          >
            <i className="bi bi-arrow-left"></i>
            <span>Go Back</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default NotFoundPage;
