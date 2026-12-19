/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import { getAlerts, resolveAlert } from "../services/api";
export default function Alerts() {
  const [items, setItems] = useState([]),
    [toast, setToast] = useState(""),
    [error, setError] = useState("");
  async function load() {
    try {
      setItems(await getAlerts());
    } catch (e) {
      setError(
        e.response?.data?.error?.message ||
          e.response?.data?.message ||
          "Can't reach the server",
      );
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function resolve(id) {
    try {
      await resolveAlert(id);
      await load();
      setToast("Alert resolved");
    } catch (e) {
      setToast(
        e.response?.data?.error?.message ||
          e.response?.data?.message ||
          "Can't reach the server",
      );
    }
  }
  return (
    <>
      <Sidebar />
      <main className="page">
        <Navbar
          title="Alerts"
          subtitle="Review and resolve alerts raised from operational events."
        />
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Event</th>
                <th scope="col">Severity</th>
                <th scope="col">Risk score</th>
                <th scope="col">Status</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id}>
                  <td>{a.title}</td>
                  <td>
                    <span
                      className={`severity sev-${a.severity.toLowerCase()}`}
                    >
                      {a.severity}
                    </span>
                  </td>
                  <td>{a.risk_score}</td>
                  <td>
                    <span className={`status status-${a.status.toLowerCase()}`}>
                      {a.status[0] + a.status.slice(1).toLowerCase()}
                    </span>
                  </td>
                  <td>
                    {a.status === "OPEN" ? (
                      <button
                        className="text-link"
                        onClick={() => resolve(a.id)}
                      >
                        Resolve
                      </button>
                    ) : (
                      <span className="met">Resolved</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {error && <p className="inline-error">{error}</p>}
          {!items.length && !error && (
            <div className="empty">No alerts have been recorded.</div>
          )}
        </div>
        {toast && <div className="toast">{toast}</div>}
      </main>
    </>
  );
}
