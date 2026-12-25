import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";
import pool from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import { ingestMetrics, metricsApp } from "./metrics.js";
dotenv.config();
import { authenticate } from "./middleware/authMiddleware.js";
import eventRoutes from "./routes/eventRoutes.js";
const app = express();
import alertRoutes from "./routes/alertRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import auditRoutes from "./routes/auditRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import ingestRoutes from "./routes/ingestRoutes.js";
import incidentRoutes from "./routes/incidentRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import { errorHandler } from "./middleware/errorMiddleware.js";
app.use(cors());
app.use(helmet());
app.use(morgan("dev"));
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/audit-logs", auditRoutes);
app.use("/api/users", userRoutes);
app.use("/api/ingest", ingestMetrics, ingestRoutes);
app.use("/api/incidents", incidentRoutes);
app.use("/api/analytics", analyticsRoutes);
app.get("/api/profile", authenticate, (req, res) => {

    res.json({
        message: "Protected Route",
        user: req.user
    });

});
app.get("/", async (req, res, next) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json({
      message: "Sentinel Backend Running 🚀",
      database: "Connected",
      time: result.rows[0].now,
    });
  } catch (err) { next(err); }
});
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

if (process.env.NODE_ENV !== "test") {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
  const METRICS_PORT = process.env.METRICS_PORT || 9100;
  metricsApp.listen(METRICS_PORT, () => {
    console.log(`Metrics on port ${METRICS_PORT}`);
  });
}
export default app;
