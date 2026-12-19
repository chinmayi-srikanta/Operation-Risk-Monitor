import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import { getAuditLogs } from "../services/api";
export default function AuditLogs() {
  const [logs, setLogs] = useState([]),
    [error, setError] = useState("");
  useEffect(() => {
    getAuditLogs()
      .then(setLogs)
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
          title="Audit logs"
          subtitle="A chronological record of actions taken in the monitor."
        />
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">User</th>
                <th scope="col">Action</th>
                <th scope="col">Time</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td>{l.user_name || "System"}</td>
                  <td>{l.action}</td>
                  <td>
                    {new Date(l.created_at).toLocaleString("en-IN", {
                      timeZone: "Asia/Kolkata",
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {error && <p className="inline-error">{error}</p>}
          {!logs.length && !error && (
            <div className="empty">No audit entries yet.</div>
          )}
        </div>
      </main>
    </>
  );
}
