import pool from "../config/db.js";

export const getAlerts = async (req, res) => {
    try {

        const result = await pool.query(`
            SELECT
                a.id,
                a.status,
                a.created_at,
                e.title,
                e.severity,
                e.risk_score
            FROM alerts a
            JOIN operational_events e
            ON a.event_id = e.id
            ORDER BY a.created_at DESC
        `);

        res.json(result.rows);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            message: "Server Error"
        });

    }
};

export const resolveAlert = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      UPDATE alerts
      SET status = 'RESOLVED'
      WHERE id = $1
      RETURNING *;
      `,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Alert not found"
      });
    }

    await pool.query(
      `
      INSERT INTO audit_logs(user_id, action)
      VALUES($1, $2)
      `,
      [
        req.user.id,
        `Resolved Alert ${id}`
      ]
    );

    res.json({
      message: "Alert Resolved"
    });

  } catch (err) {
    console.error(err);

    res.status(500).json({
      message: "Server Error"
    });
  }
};