import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { getProfile } from "../services/api";

export default function Sidebar() {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();
  useEffect(() => {
    getProfile()
      .then(setUser)
      .catch(() => {
        localStorage.removeItem("token");
        navigate("/login");
      });
  }, [navigate]);
  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  }
  const links = [
    ["/dashboard", "Dashboard"],
    ["/incidents", "Incidents"],
    ["/events", "Events"],
    ["/alerts", "Alerts"],
    ...(user?.role === "ADMIN" ? [["/audit-logs", "Audit logs"]] : []),
  ];
  return (
    <>
      <header className="topbar">
        <NavLink className="brand" to="/dashboard">
          Operational Risk Monitor
        </NavLink>
        <nav className="topnav">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="top-user">
          <span>{user?.name || "Loading profile…"}</span>
          <button className="text-link" onClick={logout}>
            Log out
          </button>
        </div>
      </header>
    </>
  );
}
