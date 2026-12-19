import pool from "../config/db.js";
import { withTransaction } from "../utils/transaction.js";
import { assertIncidentTransition } from "../utils/incidentTransitions.js";

export async function changeIncidentStatus({ incidentId, actorId, nextStatus, auditAction }) {
  return withTransaction(pool, async (client) => {
    const currentResult = await client.query(
      "SELECT id, status FROM incidents WHERE id = $1 FOR UPDATE",
      [incidentId]
    );
    if (currentResult.rowCount === 0) {
      const error = new Error("Incident not found");
      error.status = 404;
      error.publicCode = "NOT_FOUND";
      throw error;
    }

    const current = currentResult.rows[0];
    assertIncidentTransition(current.status, nextStatus);

    const updated = await client.query(
  `UPDATE incidents
   SET status = $1::text,
       resolved_at = CASE
         WHEN $1::text = 'RESOLVED' THEN CURRENT_TIMESTAMP
         ELSE resolved_at
       END,
       responded_at = CASE
         WHEN $1::text = 'INVESTIGATING' THEN COALESCE(responded_at, CURRENT_TIMESTAMP)
         ELSE responded_at
       END
   WHERE id = $2
   RETURNING *`,
  [nextStatus, incidentId]
);
    await client.query(
      "INSERT INTO incident_timeline(incident_id, actor_id, action, details) VALUES($1, $2, $3, $4)",
      [incidentId, actorId, "STATUS_CHANGED", `${current.status} -> ${nextStatus}`]
    );
    await client.query(
      "INSERT INTO audit_logs(user_id, action) VALUES($1, $2)",
      [actorId, auditAction ?? `Changed incident ${incidentId} status to ${nextStatus}`]
    );
    return updated.rows[0];
  });
}
