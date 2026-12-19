import crypto from "node:crypto";
import pool from "../config/db.js";
import { changeIncidentStatus } from "../services/incidentStatusService.js";
import { withTransaction } from "../utils/transaction.js";
import { INCIDENT_SEVERITIES, INCIDENT_STATUSES, parsePositiveId, validateIncidentInput } from "../utils/incidentValidation.js";
import { calculateSla } from "../utils/sla.js";

function requestError(message, status, publicCode) {
  const error = new Error(message);
  error.status = status;
  error.publicCode = publicCode;
  return error;
}

function requestHash({ title, severity, eventId }) {
  return crypto.createHash("sha256").update(JSON.stringify({
    title,
    severity,
    event_id: eventId,
  })).digest("hex");
}

async function respondWithExistingIncident(res, userId, idempotencyKey, hash) {
  const existing = await pool.query(
    "SELECT * FROM incidents WHERE created_by = $1 AND idempotency_key = $2",
    [userId, idempotencyKey]
  );
  if (existing.rowCount === 0) throw new Error("Unable to load the incident for this Idempotency-Key");
  const incident = existing.rows[0];
  if (incident.request_hash !== hash) {
    return res.status(409).json({ message: "Idempotency-Key has already been used with a different request." });
  }
  return res.status(200).json(incident);
}

function withSla(incident) {
  return {
    ...incident,
    sla: calculateSla({
      severity: incident.severity,
      createdAt: incident.created_at,
      respondedAt: incident.responded_at,
      resolvedAt: incident.resolved_at,
    }),
  };
}

function parseListQuery(query) {
  const { status, severity, limit = "50", offset = "0" } = query;
  if (status !== undefined && (typeof status !== "string" || !INCIDENT_STATUSES.has(status))) return { error: "status is invalid" };
  if (severity !== undefined && (typeof severity !== "string" || !INCIDENT_SEVERITIES.has(severity))) return { error: "severity is invalid" };
  if (!/^\d+$/.test(String(limit)) || Number(limit) < 1 || Number(limit) > 100) return { error: "limit must be between 1 and 100" };
  if (!/^\d+$/.test(String(offset))) return { error: "offset must be a non-negative integer" };
  return { value: { status, severity, limit: Number(limit), offset: Number(offset) } };
}

export const createIncident = async (req, res, next) => {
  const validation = validateIncidentInput(req.body);
  if (validation.error) return next(requestError(validation.error, 400, "VALIDATION_ERROR"));
  const { title, severity, eventId } = validation.value;
  const idempotencyKey = req.get("Idempotency-Key");
  if (idempotencyKey !== undefined && (!idempotencyKey.trim() || idempotencyKey.length > 255)) {
    return next(requestError("Idempotency-Key must be between 1 and 255 characters", 400, "VALIDATION_ERROR"));
  }
  const hash = idempotencyKey === undefined ? null : requestHash({ title, severity, eventId });

  try {
    const result = await withTransaction(pool, async (client) => {
      if (eventId !== null) {
        const event = await client.query("SELECT id FROM operational_events WHERE id = $1", [eventId]);
        if (event.rowCount === 0) throw requestError("Event not found", 404, "NOT_FOUND");
      }
      const inserted = idempotencyKey === undefined
        ? await client.query(
          `INSERT INTO incidents(event_id, title, severity, status, created_by)
           VALUES($1, $2, $3, 'OPEN', $4) RETURNING *`,
          [eventId, title, severity, req.user.id]
        )
        : await client.query(
          `INSERT INTO incidents(event_id, title, severity, status, created_by, idempotency_key, request_hash)
           VALUES($1, $2, $3, 'OPEN', $4, $5, $6)
           ON CONFLICT (created_by, idempotency_key) DO NOTHING RETURNING *`,
          [eventId, title, severity, req.user.id, idempotencyKey, hash]
        );
      if (inserted.rowCount === 0) return { replay: true };
      const incident = inserted.rows[0];
      await client.query(
        "INSERT INTO incident_timeline(incident_id, actor_id, action, details) VALUES($1, $2, 'CREATED', $3)",
        [incident.id, req.user.id, `Created incident: ${title}`]
      );
      await client.query("INSERT INTO audit_logs(user_id, action) VALUES($1, $2)", [req.user.id, `Created incident ${incident.id}`]);
      return { incident };
    });
    if (result.replay) return respondWithExistingIncident(res, req.user.id, idempotencyKey, hash);
    return res.status(201).json(result.incident);
  } catch (error) {
    if (error.code === "23505" && idempotencyKey !== undefined) {
      try { return await respondWithExistingIncident(res, req.user.id, idempotencyKey, hash); }
      catch (lookupError) { return next(lookupError); }
    }
    return next(error);
  }
};

export const listIncidents = async (req, res, next) => {
  const validation = parseListQuery(req.query);
  if (validation.error) return next(requestError(validation.error, 400, "VALIDATION_ERROR"));
  const { status, severity, limit, offset } = validation.value;
  const values = [];
  const clauses = [];
  if (status) { values.push(status); clauses.push(`status = $${values.length}`); }
  if (severity) { values.push(severity); clauses.push(`severity = $${values.length}`); }
  values.push(limit, offset);
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  try {
    const result = await pool.query(
      `SELECT id, event_id, service_id, title, severity, status, created_by, created_at, responded_at, resolved_at
       FROM incidents ${where} ORDER BY created_at DESC, id DESC LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values
    );
    return res.json(result.rows.map(withSla));
  } catch (error) { return next(error); }
};

export const getIncident = async (req, res, next) => {
  const parsedId = parsePositiveId(req.params.id);
  if (parsedId.error) return next(requestError(parsedId.error, 400, "VALIDATION_ERROR"));
  const incidentId = parsedId.value;
  try {
    const incidentResult = await pool.query(
      `SELECT id, event_id, service_id, title, severity, status, created_by, created_at, responded_at, resolved_at
       FROM incidents WHERE id = $1`,
      [incidentId]
    );
    if (incidentResult.rowCount === 0) return next(requestError("Incident not found", 404, "NOT_FOUND"));
    const [assignees, timeline] = await Promise.all([
      pool.query(`SELECT ia.*, u.name AS user_name FROM incident_assignments ia
        LEFT JOIN users u ON u.id = ia.user_id WHERE ia.incident_id = $1 ORDER BY ia.assigned_at ASC, ia.id ASC`, [incidentId]),
      pool.query(`SELECT it.*, u.name AS actor_name FROM incident_timeline it
        LEFT JOIN users u ON u.id = it.actor_id WHERE it.incident_id = $1 ORDER BY it.created_at ASC, it.id ASC`, [incidentId]),
    ]);
    return res.json({ incident: withSla(incidentResult.rows[0]), assignees: assignees.rows, timeline: timeline.rows });
  } catch (error) { return next(error); }
};

export const updateIncidentStatus = async (req, res, next) => {
  const parsedId = parsePositiveId(req.params.id);
  if (parsedId.error) return next(requestError(parsedId.error, 400, "VALIDATION_ERROR"));
  if (typeof req.body.status !== "string" || !INCIDENT_STATUSES.has(req.body.status)) {
    return next(requestError("status must be OPEN, INVESTIGATING, MITIGATED, or RESOLVED", 400, "VALIDATION_ERROR"));
  }
  try {
    const incident = await changeIncidentStatus({
      incidentId: parsedId.value,
      actorId: req.user.id,
      nextStatus: req.body.status,
      auditAction: `Changed incident ${parsedId.value} status to ${req.body.status}`,
    });
    return res.json(incident);
  } catch (error) { return next(error); }
};

export const assignIncident = async (req, res, next) => {
  const parsedId = parsePositiveId(req.params.id);
  const parsedUserId = parsePositiveId(req.body.user_id, "user_id");
  if (parsedId.error || parsedUserId.error) return next(requestError(parsedId.error ?? parsedUserId.error, 400, "VALIDATION_ERROR"));
  const incidentId = parsedId.value;
  const userId = parsedUserId.value;
  try {
    const assignment = await withTransaction(pool, async (client) => {
      const incident = await client.query("SELECT id FROM incidents WHERE id = $1 FOR UPDATE", [incidentId]);
      if (incident.rowCount === 0) throw requestError("Incident not found", 404, "NOT_FOUND");
      const user = await client.query("SELECT id, role FROM users WHERE id = $1", [userId]);
      if (user.rowCount === 0 || !["ADMIN", "RESPONDER"].includes(user.rows[0].role)) {
        throw requestError("Assigned user must be an ADMIN or RESPONDER", 400, "VALIDATION_ERROR");
      }
      const exists = await client.query("SELECT id FROM incident_assignments WHERE incident_id = $1 AND user_id = $2 FOR UPDATE", [incidentId, userId]);
      if (exists.rowCount > 0) throw requestError("User is already assigned to this incident", 409, "CONFLICT");
      const inserted = await client.query(
        `INSERT INTO incident_assignments(incident_id, user_id, assigned_by)
         VALUES($1, $2, $3) RETURNING *`,
        [incidentId, userId, req.user.id]
      );
      await client.query(
        "INSERT INTO incident_timeline(incident_id, actor_id, action, details) VALUES($1, $2, 'ASSIGNED', $3)",
        [incidentId, req.user.id, `Assigned user ${userId}`]
      );
      await client.query("INSERT INTO audit_logs(user_id, action) VALUES($1, $2)", [req.user.id, `Assigned user ${userId} to incident ${incidentId}`]);
      return inserted.rows[0];
    });
    return res.status(201).json(assignment);
  } catch (error) { return next(error); }
};

export const addIncidentNote = async (req, res, next) => {
  const parsedId = parsePositiveId(req.params.id);
  const { note } = req.body;
  if (parsedId.error) return next(requestError(parsedId.error, 400, "VALIDATION_ERROR"));
  if (typeof note !== "string" || !note.trim() || note.length > 2000) {
    return next(requestError("note must be a non-empty string with at most 2000 characters", 400, "VALIDATION_ERROR"));
  }
  const incidentId = parsedId.value;
  try {
    await withTransaction(pool, async (client) => {
      const incident = await client.query("SELECT id FROM incidents WHERE id = $1 FOR UPDATE", [incidentId]);
      if (incident.rowCount === 0) throw requestError("Incident not found", 404, "NOT_FOUND");
      await client.query(
        "INSERT INTO incident_timeline(incident_id, actor_id, action, details) VALUES($1, $2, 'NOTE', $3)",
        [incidentId, req.user.id, note.trim()]
      );
      await client.query("INSERT INTO audit_logs(user_id, action) VALUES($1, $2)", [req.user.id, `Added note to incident ${incidentId}`]);
    });
    return res.status(201).json({ message: "Note added" });
  } catch (error) { return next(error); }
};
