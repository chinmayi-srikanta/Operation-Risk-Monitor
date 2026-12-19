/* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import {
  addIncidentNote,
  assignIncident,
  getIncident,
  getProfile,
  getUsers,
  updateIncidentStatus,
} from "../services/api";
const dt = (v) =>
  v
    ? new Date(v).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
function relative(v) {
  if (!v) return "";
  const d = new Date(v) - Date.now(),
    m = Math.ceil(Math.abs(d) / 60000);
  if (Math.abs(d) < 60000) return "now";
  if (d >= 0)
    return `due in ${m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr`}`;
  return `breached ${m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr`} ago`;
}
export default function IncidentDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null),
    [user, setUser] = useState(null),
    [users, setUsers] = useState([]),
    [note, setNote] = useState(""),
    [assigned, setAssigned] = useState(""),
    [toast, setToast] = useState(null),
    [error, setError] = useState("");
  async function load() {
    try {
      const [d, p] = await Promise.all([getIncident(id), getProfile()]);
      setData(d);
      setUser(p);
      if (p.role === "ADMIN") setUsers(await getUsers());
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
  }, [id]);
  const canAct = ["ADMIN", "RESPONDER"].includes(user?.role);
  function notify(message, isError = false) {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 3600);
  }
  async function act(fn, message) {
    try {
      await fn();
      await load();
      notify(message);
    } catch (e) {
      notify(
        e.response?.data?.error?.message ||
          e.response?.data?.message ||
          "Can't reach the server",
        true,
      );
    }
  }
  if (error && !data)
    return (
      <>
        <Sidebar />
        <main className="page">
          <p className="inline-error">{error}</p>
          <Link className="text-link" to="/incidents">
            Back to incidents
          </Link>
        </main>
      </>
    );
  if (!data)
    return (
      <>
        <Sidebar />
        <main className="page muted">Loading incident…</main>
      </>
    );
  const i = data.incident,
    sla = i.sla;
  return (
    <>
      <Sidebar />
      <main className="page">
        <div className="muted" style={{ marginBottom: 24 }}>
          <Link className="text-link" to="/incidents">
            Incidents
          </Link>{" "}
          / Incident {i.id}
        </div>
        <Navbar
          title={i.title}
          subtitle={`Incident ${i.id} · created ${dt(i.created_at)}`}
        >
          <div className="actions">
            <span className={`severity sev-${i.severity.toLowerCase()}`}>
              {i.severity}
            </span>
            <span className={`status status-${i.status.toLowerCase()}`}>
              {i.status[0] + i.status.slice(1).toLowerCase()}
            </span>
          </div>
        </Navbar>
        <div className="detail-block">
          <div className="detail-row">
            <span>Linked event</span>
            <span>
              {i.event_id ? `Event ${i.event_id}` : "No linked event"}
            </span>
          </div>
        </div>
        <div className="incident-grid">
          <section>
            <h2>Timeline</h2>
            <div className="timeline">
              {data.timeline.map((t) => (
                <div className="timeline-item" key={t.id}>
                  <span className="timeline-time">{dt(t.created_at)}</span>
                  <strong>
                    {{
                      CREATED: "Created",
                      STATUS_CHANGED: "Status changed",
                      NOTE: "Note",
                      ASSIGNED: "Assigned",
                    }[t.action] || t.action}
                  </strong>
                  <span className="timeline-detail">
                    {t.details}
                    {t.actor_name ? ` · ${t.actor_name}` : ""}
                  </span>
                </div>
              ))}
            </div>
            {!data.timeline.length && (
              <div className="empty">No timeline entries.</div>
            )}
          </section>
          <aside>
            <h2>Service level</h2>
            <div className="detail-block">
              <div className="detail-row">
                <span>Response target</span>
                <span>{sla?.response ? dt(sla.response.dueAt) : "—"}</span>
              </div>
              <div className="detail-row">
                <span>Response status</span>
                <span
                  className={
                    sla?.response.status === "BREACHED"
                      ? "breached"
                      : sla?.response.status === "MET"
                        ? "met"
                        : "muted"
                  }
                >
                  {sla?.response.status || "—"}{" "}
                  {sla?.response.status === "PENDING" &&
                    relative(sla.response.dueAt)}
                </span>
              </div>
              <div className="detail-row">
                <span>Resolution target</span>
                <span>{sla?.resolution ? dt(sla.resolution.dueAt) : "—"}</span>
              </div>
              <div className="detail-row">
                <span>Resolution status</span>
                <span
                  className={
                    sla?.resolution.status === "BREACHED"
                      ? "breached"
                      : sla?.resolution.status === "MET"
                        ? "met"
                        : "muted"
                  }
                >
                  {sla?.resolution.status || "—"}{" "}
                  {sla?.resolution.status === "PENDING" &&
                    relative(sla.resolution.dueAt)}
                </span>
              </div>
            </div>
            <div className="detail-block">
              <h3 style={{ margin: "0 0 12px", fontSize: 15 }}>Assigned</h3>
              {data.assignees.length ? (
                data.assignees.map((a) => (
                  <div key={a.id} className="detail-row">
                    <span>{a.user_name || "Unassigned"}</span>
                    <span className="muted">{dt(a.assigned_at)}</span>
                  </div>
                ))
              ) : (
                <div className="muted">Unassigned</div>
              )}
            </div>
            {canAct && (
              <div className="detail-block">
                <h3 style={{ margin: "0 0 12px", fontSize: 15 }}>Actions</h3>
                <label className="field">
                  <span>Change status</span>
                  <select
                    className="control"
                    value=""
                    onChange={(e) =>
                      e.target.value &&
                      act(
                        () => updateIncidentStatus(i.id, e.target.value),
                        "Status updated",
                      )
                    }
                  >
                    <option value="">Choose status</option>
                    {["OPEN", "INVESTIGATING", "MITIGATED", "RESOLVED"]
                      .filter((s) => s !== i.status)
                      .map((s) => (
                        <option key={s} value={s}>
                          {s[0] + s.slice(1).toLowerCase()}
                        </option>
                      ))}
                  </select>
                </label>
                {user.role === "ADMIN" && (
                  <label className="field">
                    <span>Assign to responder</span>
                    <div style={{ display: "flex", gap: 8 }}>
                      <select
                        className="control"
                        value={assigned}
                        onChange={(e) => setAssigned(e.target.value)}
                      >
                        <option value="">Select person</option>
                        {users
                          .filter((u) =>
                            ["ADMIN", "RESPONDER"].includes(u.role),
                          )
                          .map((u) => (
                            <option value={u.id} key={u.id}>
                              {u.name}
                            </option>
                          ))}
                      </select>
                      <button
                        className="btn"
                        disabled={!assigned}
                        onClick={() =>
                          act(
                            () => assignIncident(i.id, Number(assigned)),
                            "Responder assigned",
                          )
                        }
                      >
                        Assign
                      </button>
                    </div>
                  </label>
                )}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (note.trim())
                      act(() => addIncidentNote(i.id, note), "Note added").then(
                        () => setNote(""),
                      );
                  }}
                >
                  <label className="field">
                    <span>Add note</span>
                    <textarea
                      className="control"
                      rows="3"
                      maxLength="2000"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Record an update"
                    />
                  </label>
                  <button className="btn btn-accent" disabled={!note.trim()}>
                    Add note
                  </button>
                </form>
              </div>
            )}
          </aside>
        </div>
        {error && <div className="inline-error">{error}</div>}
        {toast && (
          <div className={`toast ${toast.isError ? "error" : ""}`}>
            {toast.message}
          </div>
        )}
      </main>
    </>
  );
}
