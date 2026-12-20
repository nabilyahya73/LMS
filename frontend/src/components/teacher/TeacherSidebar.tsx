import { useContext } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { AuthContext } from "../../context/user/AuthContext";

interface TeacherSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function TeacherSidebar({ isOpen, onClose }: TeacherSidebarProps) {
  const auth = useContext(AuthContext);
  const navigate = useNavigate();

  const user = auth?.user;
  const logout = auth?.logout;
  const loading = auth?.loading ?? false;

  const displayName =
    user?.full_name?.trim() || user?.email?.split("@")[0] || "Instructor";

  const handleLogout = async (): Promise<void> => {
    try {
      onClose();

      if (logout) {
        await logout();
      }

      navigate("/signin", { replace: true });
    } catch (error) {
      console.error("Failed to sign out:", error);
    }
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-lg-none"
          style={{
            backgroundColor: "rgba(0, 0, 0, 0.55)",
            zIndex: 1040,
            backdropFilter: "blur(2px)",
          }}
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`teacher-sidebar d-flex flex-column ${
          isOpen
            ? "position-fixed top-0 start-0 h-100"
            : "d-none d-lg-flex position-sticky top-0 vh-100"
        }`}
        style={{
          width: "270px",
          minWidth: "270px",
          zIndex: 1045,
          backgroundColor: "#111827",
          color: "#fff",
          overflowY: "auto",
        }}
      >
        {/* Brand */}
        <div className="px-4 pt-4 pb-4">
          <div className="d-flex align-items-center justify-content-between">
            <Link
              to="/teacher/dashboard"
              onClick={onClose}
              className="d-flex align-items-center gap-3 text-decoration-none text-white"
            >
              <div
                className="d-flex align-items-center justify-content-center rounded-3"
                style={{
                  width: "43px",
                  height: "43px",
                  background: "linear-gradient(135deg, #3b82f6, #2563eb)",
                  boxShadow: "0 4px 14px rgba(37, 99, 235, 0.3)",
                }}
              >
                <i className="bi bi-mortarboard-fill fs-4"></i>
              </div>

              <div>
                <div className="fw-bold fs-5 lh-1">EduVortex</div>
                <small
                  className="text-uppercase"
                  style={{
                    color: "#94a3b8",
                    fontSize: "9px",
                    letterSpacing: "1.5px",
                  }}
                >
                  Teacher Portal
                </small>
              </div>
            </Link>

            <button
              type="button"
              className="btn btn-sm text-white d-lg-none border-0"
              onClick={onClose}
              aria-label="Close sidebar"
            >
              <i className="bi bi-x-lg fs-5"></i>
            </button>
          </div>
        </div>

        <div className="mx-4" style={{ borderTop: "1px solid #263244" }} />

        {/* Profile */}
        <div
          className="p-3 mx-3 mt-4 mb-4 rounded-4"
          style={{ backgroundColor: "#1e293b" }}
        >
          <div className="d-flex align-items-center gap-3">
            <div
              className="rounded-circle d-flex align-items-center justify-content-center fw-bold text-white flex-shrink-0"
              style={{
                width: "44px",
                height: "44px",
                background: "linear-gradient(135deg, #3b82f6, #6366f1)",
                fontSize: "17px",
              }}
            >
              {displayName.charAt(0).toUpperCase()}
            </div>

            <div className="overflow-hidden">
              <div className="fw-semibold text-white text-truncate">
                {displayName}
              </div>

              <div className="d-flex align-items-center gap-2 mt-1">
                <span
                  className="rounded-circle bg-success"
                  style={{
                    width: "7px",
                    height: "7px",
                  }}
                />

                <small
                  className="text-uppercase"
                  style={{
                    color: "#94a3b8",
                    fontSize: "10px",
                    letterSpacing: "1px",
                  }}
                >
                  {user?.role || "TEACHER"}
                </small>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="px-3 flex-grow-1">
          <div
            className="text-uppercase fw-semibold px-3 mb-3"
            style={{
              color: "#64748b",
              fontSize: "10px",
              letterSpacing: "1.5px",
            }}
          >
            Main Menu
          </div>

          <nav className="d-flex flex-column gap-2">
            <NavLink
              to="/teacher/dashboard"
              end
              onClick={onClose}
              className={({ isActive }) =>
                `teacher-nav-link d-flex align-items-center gap-3 px-3 py-3 rounded-3 text-decoration-none ${
                  isActive ? "active" : ""
                }`
              }
            >
              <i className="bi bi-grid-1x2-fill fs-5"></i>

              <span className="fw-semibold small">Dashboard</span>

              <i className="bi bi-chevron-right ms-auto small"></i>
            </NavLink>
          </nav>

          {/* Platform */}
          <div
            className="text-uppercase fw-semibold px-3 mt-5 mb-3"
            style={{
              color: "#64748b",
              fontSize: "10px",
              letterSpacing: "1.5px",
            }}
          >
            Platform
          </div>

          <nav className="d-flex flex-column gap-2">
            <Link
              to="/"
              onClick={onClose}
              className="teacher-nav-link d-flex align-items-center gap-3 px-3 py-3 rounded-3 text-decoration-none"
            >
              <i className="bi bi-house-door fs-5"></i>
              <span className="small fw-medium">Home Page</span>
            </Link>

            <Link
              to="/courses"
              onClick={onClose}
              className="teacher-nav-link d-flex align-items-center gap-3 px-3 py-3 rounded-3 text-decoration-none"
            >
              <i className="bi bi-book fs-5"></i>
              <span className="small fw-medium">All Courses</span>
            </Link>
          </nav>
        </div>

        {/* Logout */}
        <div className="p-3 mt-4">
          <div className="mb-3" style={{ borderTop: "1px solid #263244" }} />

          <button
            type="button"
            onClick={handleLogout}
            disabled={loading}
            className="teacher-logout-btn btn w-100 d-flex align-items-center justify-content-center gap-2 py-3 rounded-3 fw-semibold"
          >
            <i className="bi bi-box-arrow-left fs-5"></i>

            <span className="small">
              {loading ? "Signing out..." : "Sign Out"}
            </span>
          </button>

          <div
            className="text-center mt-3"
            style={{
              color: "#64748b",
              fontSize: "10px",
            }}
          >
            EduVortex © {new Date().getFullYear()}
          </div>
        </div>
      </aside>

      {/* Sidebar Styles */}
      <style>{`
        .teacher-nav-link {
          color: #94a3b8;
          transition: all 0.2s ease;
          border: 1px solid transparent;
        }

        .teacher-nav-link:hover {
          color: #ffffff;
          background-color: #1e293b;
        }

        .teacher-nav-link.active {
          color: #ffffff;
          background: linear-gradient(
            90deg,
            rgba(37, 99, 235, 0.25),
            rgba(37, 99, 235, 0.08)
          );
          border-color: rgba(59, 130, 246, 0.25);
          box-shadow: inset 3px 0 0 #3b82f6;
        }

        .teacher-nav-link.active i {
          color: #60a5fa;
        }

        .teacher-logout-btn {
          color: #fca5a5;
          border: 1px solid rgba(239, 68, 68, 0.2);
          background-color: rgba(239, 68, 68, 0.08);
          transition: all 0.2s ease;
        }

        .teacher-logout-btn:hover:not(:disabled) {
          color: #ffffff;
          background-color: #dc2626;
          border-color: #dc2626;
        }

        .teacher-logout-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
      `}</style>
    </>
  );
}

export default TeacherSidebar;
