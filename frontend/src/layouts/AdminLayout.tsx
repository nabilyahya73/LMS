import { Outlet } from "react-router-dom";
import { AdminSidebar } from "../components/admin/Sidebar";

export function AdminLayout() {
  return (
    <div className="d-flex bg-light min-vh-100">
      {/* Persistent Admin Sidebar on the Left */}
      <AdminSidebar />

      {/* Main Content Area for Nested Admin Sub-routes */}
      <main className="flex-grow-1 p-4 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}

export default AdminLayout;
