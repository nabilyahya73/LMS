export function SuspenseLoader() {
  return (
    <div className="d-flex flex-column justify-content-center align-items-center min-vh-100 bg-light">
      <div
        className="card border-0 shadow-sm rounded-4 p-4 text-center bg-white"
        style={{ maxWidth: "360px", width: "100%" }}
      >
        <div className="mb-3">
          <div
            className="spinner-border text-primary"
            role="status"
            style={{ width: "3rem", height: "3rem", borderWidth: "0.25rem" }}
          >
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
        <h5 className="fw-bold text-dark mb-1">EduVortex</h5>
        <p className="text-muted small mb-0">Loading your workspace...</p>
      </div>
    </div>
  );
}

export default SuspenseLoader;
