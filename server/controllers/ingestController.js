import crypto from "node:crypto";
import pool from "../config/db.js";
import { ensureOpenAlert, writeAuditLog } from "../services/eventAlertService.js";
import { withTransaction } from "../utils/transaction.js";
import { calculateRiskScore } from "../utils/riskScore.js";
import { validateEventInput } from "../utils/eventValidation.js";

function requestHash({ title, description, severity, source }) {
  return crypto.createHash("sha256").update(JSON.stringify({ title, description: description ?? null, severity, source })).digest("hex");
}

async function respondWithExistingEvent(res, userId, idempotencyKey, hash) {
  const existing = await pool.query(
    "SELECT * FROM operational_events WHERE created_by = $1 AND idempotency_key = $2",
    [userId, idempotencyKey]
  );
  if (existing.rowCount === 0) throw new Error("Unable to load the event for this Idempotency-Key");
  const event = existing.rows[0];
  if (event.request_hash !== hash) {
    return res.status(409).json({ message: "Idempotency-Key has already been used with a different request." });
  }
  return res.status(200).json({ message: "Event already ingested", event, alert: null });
}

export const ingestEvent = async (req, res, next) => {
  const validation = validateEventInput(req.body);
  const idempotencyKey = req.get("Idempotency-Key");
  if (validation.error) return res.status(400).json({ message: validation.error });
  if (typeof idempotencyKey !== "string" || !idempotencyKey.trim() || idempotencyKey.length > 255) {
    return res.status(400).json({ message: "Idempotency-Key must be between 1 and 255 characters" });
  }

  const { title, description, severity, source } = validation.value;
  const hash = requestHash({ title, description, severity, source });
  const risk = calculateRiskScore({ title, severity, source });
  try {
    const result = await withTransaction(pool, async (client) => {
      const inserted = await client.query(
        `INSERT INTO operational_events
          (title, description, severity, source, risk_score, created_by, idempotency_key, request_hash)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (created_by, idempotency_key) DO NOTHING RETURNING *`,
        [title, description, severity, source, risk, req.user.id, idempotencyKey, hash]
      );
      if (inserted.rowCount === 0) return { replay: true };
      const event = inserted.rows[0];
      const alert = await ensureOpenAlert(client, event, req.user.id);
      await writeAuditLog(client, req.user.id, `Ingested Event: ${title}`);
      return { event, alert };
    });
    if (result.replay) return respondWithExistingEvent(res, req.user.id, idempotencyKey, hash);
    return res.status(201).json({ message: "Event ingested", ...result });
  } catch (error) {
    if (error.code === "23505") {
      try { return await respondWithExistingEvent(res, req.user.id, idempotencyKey, hash); }
      catch (lookupError) { return next(lookupError); }
    }
    return next(error);
  }
};
