import { NavLink, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  BookOpen,
  Briefcase,
  LogOut,
  X,
  Sparkles,
} from "lucide-react";

interface StudentUser {
  full_name?: string | null;
  email?: string | null;
}

interface StudentSidebarProps {
  user?: StudentUser | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout: () => Promise<void> | void;
}

const navItems = [
  { label: "Dashboard", path: "/student/dashboard", icon: LayoutDashboard },
  { label: "My Courses", path: "/student/courses", icon: BookOpen },
  { label: "AI Interview", path: "/student/interview", icon: Briefcase },
];

export function StudentSidebar({
  user,
  mobileOpen,
  onCloseMobile,
  onLogout,
}: StudentSidebarProps) {
  const navigate = useNavigate();

  const handleSignOut = async () => {
    onCloseMobile();
    try {
      await onLogout();
      navigate("/signin", { replace: true });
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className="d-none d-lg-flex flex-column bg-dark text-white p-4 shadow-sm flex-shrink-0"
        style={{
          width: "280px",
          minHeight: "100vh",
          position: "sticky",
          top: 0,
          zIndex: 1020,
        }}
      >
        <div className="d-flex align-items-center gap-3 mb-5 px-2">
          <div className="bg-primary p-2 rounded-3 text-white shadow-sm flex-shrink-0">
            <Sparkles size={24} />
          </div>
          <div className="overflow-hidden">
            <h5 className="fw-bold mb-0 text-white text-truncate">EduVortex</h5>
            <span className="text-secondary small text-truncate d-block">
              Student Portal
            </span>
          </div>
        </div>

        <nav className="nav flex-column gap-2 flex-grow-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `nav-link d-flex align-items-center gap-3 px-3 py-3 rounded-3 text-truncate ${
                    isActive
                      ? "bg-primary text-white fw-semibold shadow-sm"
                      : "text-secondary"
                  }`
                }
              >
                <Icon size={20} className="flex-shrink-0" />
                <span className="text-truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* User Mini Profile */}
        <div className="mt-auto pt-3 border-top border-secondary border-opacity-25">
          <div className="d-flex align-items-center gap-3 mb-3 px-2">
            <div
              className="bg-secondary bg-opacity-25 text-primary rounded-circle d-flex align-items-center justify-content-center fw-bold flex-shrink-0"
              style={{ width: "42px", height: "42px", minWidth: "42px" }}
            >
              {user?.full_name?.charAt(0).toUpperCase() || "S"}
            </div>
            <div className="overflow-hidden">
              <h6 className="fw-bold mb-0 text-white text-truncate">
                {user?.full_name || "Student"}
              </h6>
              <span className="text-secondary small text-truncate d-block">
                {user?.email || "student@eduvortex.com"}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="btn btn-outline-danger w-100 d-flex align-items-center justify-content-center gap-2 rounded-3 py-2 fw-semibold text-truncate"
          >
            <LogOut size={16} className="flex-shrink-0" />
            <span className="text-truncate">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div
            className="d-lg-none position-fixed top-0 start-0 w-100 h-100"
            style={{ zIndex: 1050, backgroundColor: "rgba(0,0,0,0.5)" }}
            onClick={onCloseMobile}
          >
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              className="bg-dark text-white p-4 h-100 d-flex flex-column overflow-y-auto"
              style={{ width: "280px", maxWidth: "80vw" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="d-flex justify-content-between align-items-center mb-4">
                <div className="d-flex align-items-center gap-2 overflow-hidden">
                  <Sparkles className="text-primary flex-shrink-0" size={24} />
                  <h5 className="fw-bold mb-0 text-white text-truncate">
                    EduVortex
                  </h5>
                </div>
                <button
                  type="button"
                  className="btn text-white p-0 shadow-none flex-shrink-0"
                  onClick={onCloseMobile}
                >
                  <X size={24} />
                </button>
              </div>

              <nav className="nav flex-column gap-2 flex-grow-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={onCloseMobile}
                      className={({ isActive }) =>
                        `nav-link d-flex align-items-center gap-3 px-3 py-3 rounded-3 text-truncate ${
                          isActive
                            ? "bg-primary text-white fw-semibold"
                            : "text-secondary"
                        }`
                      }
                    >
                      <Icon size={20} className="flex-shrink-0" />
                      <span className="text-truncate">{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>

              <button
                type="button"
                onClick={handleSignOut}
                className="btn btn-outline-danger w-100 d-flex align-items-center justify-content-center gap-2 rounded-3 py-2 mt-auto text-truncate"
              >
                <LogOut size={16} className="flex-shrink-0" />
                <span className="text-truncate">Sign Out</span>
              </button>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

export default StudentSidebar;
