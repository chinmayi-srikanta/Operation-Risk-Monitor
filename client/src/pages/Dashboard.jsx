import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import { getEvents, getIncidents } from "../services/api";
const severityClass = (s) => `severity sev-${String(s || "low").toLowerCase()}`;
const statusClass = (s) => `status status-${String(s || "open").toLowerCase()}`;
const date = (v) =>
  v
    ? new Date(v).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
function Sla({ sla }) {
  const state = sla?.status || "PENDING";
  return (
    <span
      className={
        state === "BREACHED" ? "breached" : state === "MET" ? "met" : "muted"
      }
    >
      {state === "BREACHED" ? "Breached" : state === "MET" ? "Met" : "Pending"}
    </span>
  );
}
export default function Dashboard() {
  const [events, setEvents] = useState([]),
    [incidents, setIncidents] = useState([]),
    [error, setError] = useState("");
  useEffect(() => {
    Promise.all([getEvents(), getIncidents()])
      .then(([e, i]) => {
        setEvents(e);
        setIncidents(i);
      })
      .catch((e) =>
        setError(
          e.response?.data?.error?.message ||
            e.response?.data?.message ||
            "Can't reach the server",
        ),
      );
  }, []);
  const open = incidents.filter((i) => i.status !== "RESOLVED").length,
    breached = incidents.filter((i) => i.sla?.breached).length;
  return (
    <>
      <Sidebar />
      <main className="page">
        <Navbar
          title="Operational overview"
          subtitle="Incidents, events and service levels at a glance."
        />
        <div className="figures">
          <div className="figure">
            <div className="figure-label">Open incidents</div>
            <div className="figure-value">{open}</div>
          </div>
          <div className="figure">
            <div className="figure-label">SLA breaches</div>
            <div className="figure-value">{breached}</div>
          </div>
          <div className="figure">
            <div className="figure-label">Events recorded</div>
            <div className="figure-value">{events.length}</div>
          </div>
          <div className="figure">
            <div className="figure-label">Critical incidents</div>
            <div className="figure-value">
              {
                incidents.filter(
                  (i) => i.severity === "CRITICAL" && i.status !== "RESOLVED",
                ).length
              }
            </div>
          </div>
        </div>
        {error && <p className="inline-error">{error}</p>}
        <section className="section">
          <div className="section-head">
            <h2>Recent incidents</h2>
            <Link className="text-link" to="/incidents">
              View all incidents →
            </Link>
          </div>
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
                {incidents.slice(0, 6).map((i) => (
                  <tr key={i.id}>
                    <td>
                      <Link className="text-link" to={`/incidents/${i.id}`}>
                        {i.title}
                      </Link>
                    </td>
                    <td>
                      <span className={severityClass(i.severity)}>
                        {i.severity}
                      </span>
                    </td>
                    <td>
                      <span className={statusClass(i.status)}>
                        {i.status?.[0] + i.status?.slice(1).toLowerCase()}
                      </span>
                    </td>
                    <td>{date(i.created_at)}</td>
                    <td>
                      <Sla sla={i.sla?.response} />
                    </td>
                    <td>
                      <Sla sla={i.sla?.resolution} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!incidents.length && !error && (
              <div className="empty">No incidents have been recorded.</div>
            )}
          </div>
        </section>
        <section className="section">
          <div className="section-head">
            <h2>Recent events</h2>
            <Link className="text-link" to="/events">
              View all events →
            </Link>
          </div>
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
                </tr>
              </thead>
              <tbody>
                {events.slice(0, 6).map((e) => (
                  <tr key={e.id}>
                    <td>{e.title}</td>
                    <td>
                      <span className={severityClass(e.severity)}>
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
                    <td>{date(e.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!events.length && !error && (
              <div className="empty">No events have been recorded.</div>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
