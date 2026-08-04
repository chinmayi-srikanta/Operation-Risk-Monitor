import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  ClipboardList,
  TriangleAlert,
  FileText,
} from "lucide-react";

function Sidebar() {
  const linkClass = ({ isActive }) =>
    `w-full flex items-center gap-3 p-4 rounded-lg transition-colors ${
      isActive
        ? "bg-[var(--hover)] text-white font-semibold"
        : "hover:bg-[var(--hover)]"
    }`;

  return (
    <aside className="sidebar fixed left-0 top-0 h-screen w-56 p-6">
      <h1 className="text-2xl font-bold mb-10">
        Operational Risk Monitor
      </h1>

      <nav className="space-y-3">

        <NavLink to="/dashboard" className={linkClass}>
          <LayoutDashboard size={20} />
          <span>Dashboard</span>
        </NavLink>

        <NavLink to="/events" className={linkClass}>
          <ClipboardList size={20} />
          <span>Events</span>
        </NavLink>

        <NavLink to="/alerts" className={linkClass}>
          <TriangleAlert size={20} />
          <span>Alerts</span>
        </NavLink>

        <NavLink to="/audit-logs" className={linkClass}>
          <FileText size={20} />
          <span>Audit Logs</span>
        </NavLink>

      </nav>
    </aside>
  );
}

export default Sidebar;