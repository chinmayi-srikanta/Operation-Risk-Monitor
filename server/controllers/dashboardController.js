import pool from "../config/db.js";

export const getDashboard = async (req, res) => {
  try {
    const totalEvents = await pool.query(
      "SELECT COUNT(*) FROM operational_events"
    );

    const activeAlerts = await pool.query(
      "SELECT COUNT(*) FROM alerts WHERE status='OPEN'"
    );

    const resolvedAlerts = await pool.query(
      "SELECT COUNT(*) FROM alerts WHERE status='RESOLVED'"
    );

    const avgRisk = await pool.query(
      "SELECT ROUND(AVG(risk_score),2) AS avg FROM operational_events"
    );

    const criticalEvents = await pool.query(
      `SELECT COUNT(*) FROM operational_events
       WHERE severity='CRITICAL'`
    );

    res.json({
      totalEvents: Number(totalEvents.rows[0].count),
      activeAlerts: Number(activeAlerts.rows[0].count),
      resolvedAlerts: Number(resolvedAlerts.rows[0].count),
      criticalEvents: Number(criticalEvents.rows[0].count),
      averageRisk: avgRisk.rows[0].avg || 0
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Server Error"
    });
  }
};