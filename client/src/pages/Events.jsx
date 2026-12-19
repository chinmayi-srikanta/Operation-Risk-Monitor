/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import EditEventModal from "../components/EditEventModal";
import CreateEvent from "../components/CreateEvent";
import { getEvents, getProfile, updateEvent } from "../services/api";
const dt = (v) =>
  v
    ? new Date(v).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
export default function Events() {
  const [items, setItems] = useState([]),
    [search, setSearch] = useState(""),
    [editing, setEditing] = useState(null),
    [toast, setToast] = useState(null),
    [error, setError] = useState("");
  const [user, setUser] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  async function load() {
    try {
      setItems(await getEvents());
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
    getProfile()
      .then(setUser)
      .catch(() => setUser(null));
  }, []);
  const canManageEvents = ["ADMIN", "RESPONDER"].includes(user?.role);
  async function save(value) {
    try {
      await updateEvent(editing.id, value);
      setEditing(null);
      await load();
      setToast("Event updated");
    } catch (e) {
      setToast(
        e.response?.data?.error?.message ||
          e.response?.data?.message ||
          "Can't reach the server",
      );
    }
  }
  const rows = items.filter((e) =>
    e.title.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <>
      <Sidebar />
      <main className="page">
        <Navbar
          title="Events"
          subtitle="Operational events recorded across monitored services."
        >
          <div className="event-tools">
            {canManageEvents && (
              <button
                className="btn btn-accent"
                type="button"
                onClick={() => setShowCreate((visible) => !visible)}
              >
                {showCreate ? "Close" : "New event"}
              </button>
            )}
            <input
              className="control search"
              placeholder="Search events"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </Navbar>
        {showCreate && canManageEvents && (
          <CreateEvent
            onEventCreated={async () => {
              await load();
              setShowCreate(false);
            }}
          />
        )}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Event</th>
                <th scope="col">Severity</th>
                <th scope="col">Risk score</th>
                <th scope="col">Source</th>
                <th scope="col">Reported by</th>
                <th scope="col">Created</th>
                {canManageEvents && <th scope="col">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id}>
                  <td>{e.title}</td>
                  <td>
                    <span
                      className={`severity sev-${e.severity.toLowerCase()}`}
                    >
                      {e.severity}
                    </span>
                  </td>
                  <td>
                    <div className={`risk sev-${e.severity.toLowerCase()}`}>
                      <span>{e.risk_score}</span>
                      <span className="risk-track">
                        <span
                          className="risk-fill"
                          style={{
                            display: "block",
                            width: `${Math.min(100, e.risk_score || 0)}%`,
                          }}
                        />
                      </span>
                    </div>
                  </td>
                  <td>{e.source || "—"}</td>
                  <td>{e.created_by_name || "Unassigned"}</td>
                  <td>{dt(e.created_at)}</td>
                  {canManageEvents && (
                    <td>
                      <button
                        className="text-link"
                        onClick={() => setEditing(e)}
                      >
                        Edit
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {error && <p className="inline-error">{error}</p>}
          {!rows.length && !error && (
            <div className="empty">No matching events.</div>
          )}
        </div>
        <EditEventModal
          event={editing}
          onClose={() => setEditing(null)}
          onSave={save}
        />
        {toast && (
          <div className="toast" onClick={() => setToast(null)}>
            {toast}
          </div>
        )}
      </main>
    </>
  );
}
