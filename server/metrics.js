import express from "express";
import client from "prom-client";

export const register = new client.Registry();
client.collectDefaultMetrics({ register });

const labelNames = ["method", "route", "status_code"];

export const ingestRequestsTotal = new client.Counter({
  name: "orm_ingest_requests_total",
  help: "Ingest requests by method, route pattern and status code",
  labelNames,
  registers: [register],
});

export const ingestRequestDuration = new client.Histogram({
  name: "orm_ingest_request_duration_seconds",
  help: "Ingest request latency in seconds",
  labelNames,
  // 0.3 must stay a bucket boundary: the 300 ms SLO reads le="0.3".
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.2, 0.3, 0.5, 1, 2.5, 5],
  registers: [register],
});

// Mounted on the ingest router mount point. The route label is the route
// PATTERN (never the raw URL), so ids cannot blow up label cardinality.
export function ingestMetrics(req, res, next) {
  const base = req.baseUrl;
  const start = process.hrtime.bigint();

  res.on("finish", () => {
    const route = req.route ? base + String(req.route.path) : `${base}/unmatched`;
    const labels = {
      method: req.method,
      route,
      status_code: String(res.statusCode),
    };
    const seconds = Number(process.hrtime.bigint() - start) / 1e9;
    ingestRequestsTotal.inc(labels);
    ingestRequestDuration.observe(labels, seconds);
  });

  next();
}

// Separate app on its own port (METRICS_PORT). That port is never published
// or routed publicly, so /metrics is not reachable from the internet.
export const metricsApp = express();
metricsApp.get("/metrics", async (req, res, next) => {
  try {
    res.set("Content-Type", register.contentType);
    res.end(await register.metrics());
  } catch (err) {
    next(err);
  }
});