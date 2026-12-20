import { useContext, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/user/AuthContext";

export default function SignIn() {
  const auth = useContext(AuthContext);
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  if (!auth) {
    throw new Error("SignIn must be used within an AuthProvider");
  }

  const { login, loading } = auth;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    try {
      await login(email.trim(), password);
      navigate("/", { replace: true });
    } catch (error: unknown) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to sign in. Please try again.",
      );
    }
  };

  return (
    <main className="container-fluid min-vh-100 d-flex align-items-center justify-content-center bg-light p-3">
      <div
        className="row w-100 shadow-lg rounded-4 overflow-hidden bg-white"
        style={{ maxWidth: "950px" }}
      >
        <div className="col-md-6 d-none d-md-flex flex-column justify-content-center bg-primary text-white p-5">
          <Link
            to="/"
            className="text-white text-decoration-none"
            aria-label="EduVortex home"
          >
            <i className="bi bi-mortarboard-fill display-3 mb-4"></i>
            <h1 className="fw-bold mb-3">EduVortex LMS</h1>
          </Link>

          <p className="fs-5 text-white-50">
            Empower your future through learning.
          </p>

          <hr className="border-light opacity-50 my-4" />

          <div className="d-flex align-items-center gap-3 mb-3">
            <i className="bi bi-check-circle-fill fs-5"></i>
            <span>Access your courses anytime</span>
          </div>

          <div className="d-flex align-items-center gap-3 mb-3">
            <i className="bi bi-check-circle-fill fs-5"></i>
            <span>Track your learning progress</span>
          </div>

          <div className="d-flex align-items-center gap-3">
            <i className="bi bi-check-circle-fill fs-5"></i>
            <span>Learn from expert instructors</span>
          </div>
        </div>

        <div className="col-12 col-md-6 p-4 p-lg-5">
          <div className="text-center mb-4">
            <i className="bi bi-person-circle text-primary display-4"></i>
            <h2 className="fw-bold mt-3">Welcome Back</h2>
            <p className="text-secondary">
              Sign in to continue to your account.
            </p>
          </div>

          {error && (
            <div className="alert alert-danger" role="alert">
              <i className="bi bi-exclamation-circle me-2"></i>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label htmlFor="email" className="form-label fw-semibold">
                Email Address
              </label>

              <div className="input-group">
                <span className="input-group-text bg-light">
                  <i className="bi bi-envelope"></i>
                </span>

                <input
                  id="email"
                  type="email"
                  className="form-control form-control-lg"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div className="mb-4">
              <label htmlFor="password" className="form-label fw-semibold">
                Password
              </label>

              <div className="input-group">
                <span className="input-group-text bg-light">
                  <i className="bi bi-lock"></i>
                </span>

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  className="form-control form-control-lg"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  disabled={loading}
                />

                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setShowPassword((previous) => !previous)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  disabled={loading}
                >
                  <i
                    className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`}
                  ></i>
                </button>
              </div>
            </div>

            <div className="text-end mb-4">
              <Link
                to="/forgot-password"
                className="link-primary text-decoration-none"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg w-100"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    aria-hidden="true"
                  ></span>
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <i className="bi bi-arrow-right ms-2"></i>
                </>
              )}
            </button>
          </form>

          <div className="text-center mt-4">
            <small className="text-secondary">
              <i className="bi bi-shield-lock me-1"></i>
              Secure access to your learning dashboard
            </small>
          </div>

          <div className="text-center mt-3">
            <Link to="/" className="small text-secondary text-decoration-none">
              <i className="bi bi-arrow-left me-1"></i>
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
