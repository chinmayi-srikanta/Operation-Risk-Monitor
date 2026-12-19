import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import { getIncidents } from "../services/api";
const dt = (v) =>
  new Date(v).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
export default function Incidents() {
  const [items, setItems] = useState([]),
    [error, setError] = useState("");
  useEffect(() => {
    getIncidents()
      .then(setItems)
      .catch((e) =>
        setError(
          e.response?.data?.error?.message ||
            e.response?.data?.message ||
            "Can't reach the server",
        ),
      );
  }, []);
  return (
    <>
      <Sidebar />
      <main className="page">
        <Navbar
          title="Incidents"
          subtitle="A working record of operational issues and response."
        />
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Incident</th>
                <th scope="col">Severity</th>
                <th scope="col">Status</th>
                <th scope="col">Created</th>
                <th scope="col">Response SLA</th>
                <th scope="col">Resolution SLA</th>
              </tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id}>
                  <td>
                    <Link className="text-link" to={`/incidents/${i.id}`}>
                      {i.title}
                    </Link>
                  </td>
                  <td>
                    <span
                      className={`severity sev-${i.severity.toLowerCase()}`}
                    >
                      {i.severity}
                    </span>
                  </td>
                  <td>
                    <span className={`status status-${i.status.toLowerCase()}`}>
                      {i.status[0] + i.status.slice(1).toLowerCase()}
                    </span>
                  </td>
                  <td>{dt(i.created_at)}</td>
                  <td
                    className={
                      i.sla?.response.status === "BREACHED"
                        ? "breached"
                        : i.sla?.response.status === "MET"
                          ? "met"
                          : "muted"
                    }
                  >
                    {i.sla?.response.status || "—"}
                  </td>
                  <td
                    className={
                      i.sla?.resolution.status === "BREACHED"
                        ? "breached"
                        : i.sla?.resolution.status === "MET"
                          ? "met"
                          : "muted"
                    }
                  >
                    {i.sla?.resolution.status || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {error && <div className="empty inline-error">{error}</div>}
          {!items.length && !error && (
            <div className="empty">No incidents have been recorded.</div>
          )}
        </div>
      </main>
    </>
  );
}
