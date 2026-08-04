import pool from "../config/db.js";
import { calculateRiskScore } from "../services/riskService.js";

export const createEvent = async (req, res) => {
  try {
    const { title, description, severity, source } = req.body;

    if (!title || !severity || !source) {
      return res.status(400).json({
        message: "Title, Severity and Source are required"
      });
    }

    let risk = calculateRiskScore(severity);

    // Additional business rules
    if (title.toLowerCase().includes("database")) {
      risk += 10;
    }

    if (title.toLowerCase().includes("unauthorized")) {
      risk += 15;
    }

    if (source.toLowerCase().includes("payment")) {
      risk += 10;
    }

    if (risk > 100) risk = 100;

    const eventResult = await pool.query(
      `INSERT INTO operational_events
      (title,description,severity,source,risk_score,created_by)
      VALUES($1,$2,$3,$4,$5,$6)
      RETURNING *`,
      [
        title,
        description,
        severity,
        source,
        risk,
        req.user.id
      ]
    );

    const event = eventResult.rows[0];

    let alert = null;
console.log("Calculated risk:", risk);
    if (risk >= 70) {

  console.log("Creating alert for event:", event.id);

  const alertResult = await pool.query(
    `INSERT INTO alerts(event_id)
     VALUES($1)
     RETURNING *`,
    [event.id]
  );

  console.log("Alert created:", alertResult.rows[0]);

  alert = alertResult.rows[0];
}

    await pool.query(
      `INSERT INTO audit_logs(user_id,action)
       VALUES($1,$2)`,
      [
        req.user.id,
        `Created Event: ${title}`
      ]
    );

    res.status(201).json({
      message: "Event Created",
      event,
      alert
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Server Error"
    });
  }
};
export const getEvents = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        e.*,
        u.name AS created_by_name
      FROM operational_events e
      LEFT JOIN users u
      ON e.created_by = u.id
      ORDER BY e.created_at DESC
    `);

    res.json(result.rows);

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Server Error"
    });
  }
};
export const deleteEvent = async (req, res) => {
  try {
    const { id } = req.params;

   const result = await pool.query(
  `
  DELETE FROM operational_events
  WHERE id = $1
  `,
  [id]
);

if (result.rowCount === 0) {
  return res.status(404).json({
    message: "Event not found"
  });
}

    await pool.query(
      `
      INSERT INTO audit_logs(user_id, action)
      VALUES($1, $2)
      `,
      [req.user.id, `Deleted Event ${id}`]
    );

    res.json({
      message: "Event deleted successfully",
    });

  } catch (err) {
    console.error(err);

    res.status(500).json({
      message: "Server Error",
    });
  }
};
export const updateEvent = async (req, res) => {
  try {
    const { id } = req.params;

    const { title, description, severity, source } = req.body;

    const riskScore =
      severity === "LOW"
        ? 25
        : severity === "MEDIUM"
        ? 50
        : severity === "HIGH"
        ? 75
        : 100;

    const result = await pool.query(
  `
  UPDATE operational_events
  SET
    title = $1,
    description = $2,
    severity = $3,
    source = $4,
    risk_score = $5
  WHERE id = $6
  `,
  [title, description, severity, source, riskScore, id]
);

if (result.rowCount === 0) {
  return res.status(404).json({
    message: "Event not found"
  });
}
    await pool.query(
      `
      INSERT INTO audit_logs(user_id, action)
      VALUES($1,$2)
      `,
      [
        req.user.id,
        `Updated Event ${id}`,
      ]
    );

    res.json({
      message: "Event updated successfully",
    });

  } catch (err) {
    console.error(err);

    res.status(500).json({
      message: "Server Error",
    });
  }
};