import { useContext, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/user/AuthContext";

interface NavItem {
  label: string;
  to: string;
  icon?: string;
}

export function Navbar() {
  const auth = useContext(AuthContext);
  const navigate = useNavigate();
  const [isNavCollapsed, setIsNavCollapsed] = useState(true);

  if (auth === undefined) {
    throw new Error("Navbar must be used within an AuthProvider");
  }

  const { user, isAuthenticated, logout, loading } = auth;

  const handleNavClose = () => {
    setIsNavCollapsed(true);
  };

  const handleLogout = async (): Promise<void> => {
    try {
      handleNavClose();
      await logout();
      navigate("/signin", { replace: true });
    } catch (error: unknown) {
      console.error("Logout failed:", error);
    }
  };

  const getDashboardRoute = () => {
    if (!user) return "/";
    switch (user.role) {
      case "ADMIN":
        return "/admin";
      case "TEACHER":
        return "/teacher/dashboard";
      case "STUDENT":
        return "/student/dashboard";
      default:
        return "/";
    }
  };

  const getDashboardLabel = () => {
    if (!user) return "Dashboard";
    switch (user.role) {
      case "ADMIN":
        return "Admin Dashboard";
      case "TEACHER":
        return "Teacher Dashboard";
      case "STUDENT":
        return "My Dashboard";
      default:
        return "Dashboard";
    }
  };

  const getRoleNavItems = (): NavItem[] => {
    if (!isAuthenticated || !user) return [];

    if (user.role === "TEACHER") {
      return [
        {
          label: "Teacher Dashboard",
          to: "/teacher/dashboard",
          icon: "bi-speedometer2",
        },
      ];
    }

    return [
      {
        label: getDashboardLabel(),
        to: getDashboardRoute(),
        icon: "bi-speedometer2",
      },
    ];
  };

  const displayAccountName =
    user?.full_name?.trim() || user?.email?.split("@")[0] || "My Account";

  const roleNavItems = getRoleNavItems();

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-dark sticky-top shadow-sm py-2 py-lg-3">
      <div className="container">
        {/* Brand */}
        <Link
          className="navbar-brand fw-bold d-flex align-items-center gap-2 fs-5"
          to="/"
          onClick={handleNavClose}
        >
          <i className="bi bi-mortarboard-fill text-primary fs-4"></i>
          <span className="tracking-tight">EduVortex LMS</span>
        </Link>

        {/* Mobile Toggle Button */}
        <button
          className="navbar-toggler border-0 shadow-none p-2"
          type="button"
          aria-controls="navbarNav"
          aria-expanded={!isNavCollapsed}
          aria-label="Toggle navigation"
          onClick={() => setIsNavCollapsed(!isNavCollapsed)}
        >
          <i
            className={`bi ${isNavCollapsed ? "bi-list" : "bi-x-lg"} fs-3 text-white`}
          ></i>
        </button>

        {/* Navigation Links */}
        <div
          className={`collapse navbar-collapse ${!isNavCollapsed ? "show mt-3 mt-lg-0 pb-3 pb-lg-0" : ""}`}
          id="navbarNav"
        >
          <ul className="navbar-nav ms-auto align-items-lg-center gap-2 gap-lg-3">
            {/* Home Link */}
            <li className="nav-item">
              <NavLink
                className={({ isActive }) =>
                  `nav-link px-3 py-2 rounded-2 ${isActive ? "active fw-semibold text-primary" : ""}`
                }
                to="/"
                end
                onClick={handleNavClose}
              >
                Home
              </NavLink>
            </li>

            {/* Courses Link */}
            <li className="nav-item">
              <NavLink
                className={({ isActive }) =>
                  `nav-link px-3 py-2 rounded-2 ${isActive ? "active fw-semibold text-primary" : ""}`
                }
                to="/courses"
                onClick={handleNavClose}
              >
                Courses
              </NavLink>
            </li>
                {/* Packages Link */}
            <li className="nav-item">
              <NavLink
                className={({ isActive }) =>
                  `nav-link px-3 py-2 rounded-2 ${isActive ? "active fw-semibold text-primary" : ""}`
                }
                to="/packages"
                onClick={handleNavClose}
              >
                Packages
              </NavLink>
            </li>
                
            {/* Categories Link */}
            <li className="nav-item">
              <NavLink
                className={({ isActive }) =>
                  `nav-link px-3 py-2 rounded-2 ${isActive ? "active fw-semibold text-primary" : ""}`
                }
                to="/categories"
                onClick={handleNavClose}
              >
                Categories
              </NavLink>
            </li>

            {/* Role-Based Navigation Links */}
            {roleNavItems.map((item) => (
              <li className="nav-item" key={item.to}>
                <NavLink
                  className={({ isActive }) =>
                    `nav-link px-3 py-2 rounded-2 d-flex align-items-center gap-2 ${
                      isActive ? "active fw-semibold text-primary" : ""
                    }`
                  }
                  to={item.to}
                  onClick={handleNavClose}
                >
                  {item.icon && <i className={`bi ${item.icon}`}></i>}
                  <span>{item.label}</span>
                </NavLink>
              </li>
            ))}

            <hr className="d-lg-none my-2 text-secondary opacity-25" />

            {/* Authenticated User Actions */}
            {isAuthenticated && user && (
              <li className="nav-item d-flex flex-column flex-lg-row align-items-stretch align-items-lg-center gap-2 mt-2 mt-lg-0">
                <div
                  className="d-flex align-items-center gap-2 px-3 py-1.5 rounded-pill bg-primary bg-opacity-15 border border-primary border-opacity-25 text-white"
                  title={user.email || displayAccountName}
                >
                  <i className="bi bi-person-circle fs-5 text-primary flex-shrink-0"></i>
                  <span
                    className="fw-semibold small text-truncate"
                    style={{ maxWidth: "160px" }}
                  >
                    {displayAccountName}
                  </span>
                  {user.role && (
                    <span
                      className="badge bg-primary text-white rounded-pill text-uppercase"
                      style={{ fontSize: "10px" }}
                    >
                      {user.role}
                    </span>
                  )}
                </div>

                <button
                  className="btn btn-outline-danger btn-sm px-3 py-2 d-flex align-items-center justify-content-center gap-2 rounded-pill fw-medium"
                  type="button"
                  onClick={handleLogout}
                  disabled={loading}
                >
                  <i className="bi bi-box-arrow-right"></i>
                  <span>{loading ? "Logging out..." : "Logout"}</span>
                </button>
              </li>
            )}

            {/* Guest Action Buttons */}
            {!isAuthenticated && (
              <li className="nav-item d-flex flex-column flex-lg-row align-items-stretch align-items-lg-center gap-2 mt-2 mt-lg-0">
                <Link
                  className="btn btn-outline-light px-3 py-2 rounded-2 text-center"
                  to="/signin"
                  onClick={handleNavClose}
                >
                  Sign In
                </Link>

                <Link
                  className="btn btn-primary px-3 py-2 rounded-2 text-center"
                  to="/signin"
                  onClick={handleNavClose}
                >
                  Get Started
                </Link>
              </li>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
