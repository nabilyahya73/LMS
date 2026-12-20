import { useContext } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { AuthContext } from "../../context/user/AuthContext";

interface AdminNavItem {
  label: string;
  to: string;
  icon: string;
  end?: boolean;
}

const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    label: "Dashboard & Reports",
    to: "/admin",
    icon: "bi-speedometer2",
    end: true,
  },
  { label: "Users & Roles", to: "/admin/users", icon: "bi-people-fill" },
  { label: "Courses", to: "/admin/courses", icon: "bi-journal-code" },
  { label: "Categories", to: "/admin/categories", icon: "bi-tags-fill" },
  {
    label: "Instructors",
    to: "/admin/instructors",
    icon: "bi-person-badge-fill",
  },
  {
    label: "Enrollments",
    to: "/admin/enrollments",
    icon: "bi-mortarboard-fill",
  },
  {
    label: "Enrollment Requests",
    to: "/admin/enrollment-requests",
    icon: "bi-person-check-fill",
  },
  { label: "Lessons", to: "/admin/lessons", icon: "bi-book-half" },
  {
    label: "Lesson Progress",
    to: "/admin/lesson-progress",
    icon: "bi-bar-chart-fill",
  },
  {
    label: "Discounts",
    to: "/admin/discounts",
    icon: "bi-ticket-perforated-fill",
  },
  { label: "Financial Aid", to: "/admin/financial-aid", icon: "bi-cash-stack" },
  { label: "Feedback & Reviews", to: "/admin/feedback", icon: "bi-star-fill" },
  {
    label: "Announcements",
    to: "/admin/announcements",
    icon: "bi-megaphone-fill",
  },
  { label: "Packages", to: "/admin/packages", icon: "bi-box-seam-fill" },
];

export function AdminSidebar() {
  const auth = useContext(AuthContext);
  const navigate = useNavigate();

  const logout = auth?.logout;
  const loading = auth?.loading ?? false;

  const handleSignOut = async (): Promise<void> => {
    try {
      if (logout) {
        await logout();
      }
      navigate("/signin", { replace: true });
    } catch (error: unknown) {
      console.error("Failed to sign out:", error);
    }
  };

  return (
    <aside
      className="d-flex flex-column flex-shrink-0 p-3 bg-white border-end shadow-sm"
      style={{ width: "280px", minHeight: "100vh" }}
    >
      <Link
        to="/admin"
        className="d-flex align-items-center mb-2 link-dark text-decoration-none px-2"
      >
        <i className="bi bi-shield-lock-fill text-primary fs-4 me-2"></i>
        <span className="fs-5 fw-bold text-dark">Admin Panel</span>
      </Link>

      <hr className="text-muted my-2" />

      <ul className="nav nav-pills flex-column mb-auto gap-1">
        {ADMIN_NAV_ITEMS.map((item) => (
          <li className="nav-item" key={item.to}>
            <NavLink
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `nav-link d-flex align-items-center gap-2 px-3 py-2 rounded-2 fw-medium small ${
                  isActive ? "active bg-primary text-white" : "link-dark"
                }`
              }
            >
              <i className={`bi ${item.icon} fs-6`}></i>
              <span>{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>

      <hr className="text-muted my-3" />

      <div className="d-flex flex-column gap-2 px-1">
        <Link
          to="/"
          className="btn btn-outline-secondary btn-sm d-flex align-items-center justify-content-center gap-2 rounded-2 py-2 fw-medium"
        >
          <i className="bi bi-house-door"></i>
          <span>Back to Home</span>
        </Link>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={loading}
          className="btn btn-outline-danger btn-sm d-flex align-items-center justify-content-center gap-2 rounded-2 py-2 fw-medium"
        >
          <i className="bi bi-box-arrow-right"></i>
          <span>{loading ? "Signing out..." : "Sign Out"}</span>
        </button>

        <div className="pt-1 text-center text-muted small">
          <span>EduVortex Admin v1.0</span>
        </div>
      </div>
    </aside>
  );
}

export default AdminSidebar;
