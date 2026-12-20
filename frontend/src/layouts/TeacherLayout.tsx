import { useState } from "react";
import { Outlet, Link } from "react-router-dom";
import { TeacherSidebar } from "../components/teacher/TeacherSidebar";

export function TeacherLayout() {
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

  return (
    <div className="d-flex min-vh-100 bg-light">
      <TeacherSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="d-flex flex-column flex-grow-1 min-w-0">
        <header className="bg-white border-bottom sticky-top px-3 px-md-4 py-2 d-flex align-items-center justify-content-between shadow-sm">
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-outline-dark btn-sm d-lg-none rounded-2"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open teacher menu"
            >
              <i className="bi bi-list fs-5"></i>
            </button>
            <span className="fw-semibold text-dark small mb-0">
              Teacher Portal
            </span>
          </div>

          <div className="d-flex align-items-center gap-2">
            <Link
              to="/"
              className="btn btn-sm btn-outline-secondary rounded-pill px-3 fw-medium"
            >
              Home
            </Link>
            <Link
              to="/courses"
              className="btn btn-sm btn-light border rounded-pill px-3 fw-medium"
            >
              Course Catalog
            </Link>
          </div>
        </header>

        <main className="flex-grow-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default TeacherLayout;
