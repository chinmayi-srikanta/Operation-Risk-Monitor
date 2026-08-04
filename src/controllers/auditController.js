import pool from "../config/db.js";

export const getAuditLogs = async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT
        audit_logs.id,
        audit_logs.action,
        audit_logs.created_at,
        users.name AS user_name
      FROM audit_logs
      JOIN users
      ON audit_logs.user_id = users.id
      ORDER BY audit_logs.created_at DESC
      `
    );

    res.json(result.rows);

  } catch (err) {

    console.error(err);

    res.status(500).json({
      message: "Server Error",
    });

  }
};