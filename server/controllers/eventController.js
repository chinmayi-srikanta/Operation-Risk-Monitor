import pool from "../config/db.js";
import { ensureOpenAlert, writeAuditLog } from "../services/eventAlertService.js";
import { withTransaction } from "../utils/transaction.js";
import { calculateRiskScore } from "../utils/riskScore.js";
import { validateEventInput } from "../utils/eventValidation.js";

export const createEvent = async (req, res, next) => {
  const validation = validateEventInput(req.body);
  if (validation.error) return res.status(400).json({ message: validation.error });

  const { title, description, severity, source } = validation.value;
  const risk = calculateRiskScore({ severity, title, source });
  try {
    const result = await withTransaction(pool, async (client) => {
      const eventResult = await client.query(
        `INSERT INTO operational_events (title, description, severity, source, risk_score, created_by)
         VALUES($1, $2, $3, $4, $5, $6) RETURNING *`,
        [title, description, severity, source, risk, req.user.id]
      );
      const event = eventResult.rows[0];
      const alert = await ensureOpenAlert(client, event, req.user.id);
      await writeAuditLog(client, req.user.id, `Created Event: ${title}`);
      return { event, alert };
    });
    return res.status(201).json({ message: "Event Created", ...result });
  } catch (error) { return next(error); }
};

export const getEvents = async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT e.*, u.name AS created_by_name
      FROM operational_events e LEFT JOIN users u ON e.created_by = u.id
      ORDER BY e.created_at DESC`);
    return res.json(result.rows);
  } catch (error) { return next(error); }
};

export const updateEvent = async (req, res, next) => {
  const validation = validateEventInput(req.body);
  if (validation.error) return res.status(400).json({ message: validation.error });

  const { title, description, severity, source } = validation.value;
  const riskScore = calculateRiskScore({ severity, title, source });
  try {
    const result = await withTransaction(pool, async (client) => {
      const eventResult = await client.query(
        `UPDATE operational_events
         SET title = $1, description = $2, severity = $3, source = $4, risk_score = $5
         WHERE id = $6 RETURNING *`,
        [title, description, severity, source, riskScore, req.params.id]
      );
      if (eventResult.rowCount === 0) {
        const error = new Error("Event not found");
        error.status = 404;
        error.publicCode = "NOT_FOUND";
        throw error;
      }
      const event = eventResult.rows[0];
      const alert = await ensureOpenAlert(client, event, req.user.id);
      await writeAuditLog(client, req.user.id, `Updated Event ${req.params.id}`);
      return { event, alert };
    });
    return res.json({ message: "Event updated successfully", ...result });
  } catch (error) { return next(error); }
};
