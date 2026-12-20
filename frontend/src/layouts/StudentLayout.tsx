import { useState, useContext } from "react";
import { Outlet } from "react-router-dom";
import { Menu } from "lucide-react";
import { AuthContext } from "../context/user/AuthContext";
import { StudentSidebar } from "../components/student/StudentSidebar";

export function StudentLayout() {
  const auth = useContext(AuthContext);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (auth === undefined) {
    throw new Error("StudentLayout must be used within an AuthProvider");
  }

  const { user, logout, loading } = auth;

  if (loading) {
    return (
      <div className="min-vh-100 d-flex justify-content-center align-items-center bg-light">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading session...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="d-flex min-vh-100 bg-light w-100 overflow-x-hidden">
      <StudentSidebar
        user={user}
        mobileOpen={sidebarOpen}
        onCloseMobile={() => setSidebarOpen(false)}
        onLogout={logout}
      />

      {/* Main Content Area */}
      <div
        className="flex-grow-1 d-flex flex-column min-vh-100 overflow-x-hidden"
        style={{ minWidth: 0 }}
      >
        {/* Top Navbar for Mobile */}
        <header
          className="bg-white border-bottom py-3 px-3 px-md-4 d-lg-none d-flex justify-content-between align-items-center sticky-top shadow-xs"
          style={{ zIndex: 1040 }}
        >
          <button
            type="button"
            className="btn btn-light shadow-none"
            onClick={() => setSidebarOpen(true)}
            aria-label="Toggle navigation menu"
          >
            <Menu size={22} />
          </button>
          <span className="fw-bold text-dark text-truncate px-2">
            Student Dashboard
          </span>
          <div
            className="bg-primary bg-opacity-10 text-primary rounded-circle fw-bold d-flex align-items-center justify-content-center flex-shrink-0"
            style={{ width: "36px", height: "36px" }}
          >
            {user?.full_name?.charAt(0).toUpperCase() || "S"}
          </div>
        </header>

        {/* Dynamic Route Content */}
        <main className="flex-grow-1 p-2 p-md-4 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default StudentLayout;
