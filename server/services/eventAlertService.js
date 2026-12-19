import { requiresOpenAlert } from "../utils/riskScore.js";

export async function writeAuditLog(client, userId, action) {
  await client.query("INSERT INTO audit_logs(user_id, action) VALUES($1, $2)", [userId, action]);
}

export async function ensureOpenAlert(client, event, userId) {
  if (!requiresOpenAlert(event.risk_score)) return null;

  const openAlert = await client.query(
    "SELECT id FROM alerts WHERE event_id = $1 AND status = 'OPEN' FOR UPDATE LIMIT 1",
    [event.id]
  );
  if (openAlert.rowCount > 0) return null;

  const createdAlert = await client.query("INSERT INTO alerts(event_id) VALUES($1) RETURNING *", [event.id]);
  await writeAuditLog(client, userId, `Created OPEN alert for event ${event.id}`);
  return createdAlert.rows[0];
}
