import { describe, it, expect, beforeEach } from "vitest";
import express from "express";
import request from "supertest";
import {
  register,
  ingestMetrics,
  metricsApp,
  ingestRequestsTotal,
} from "../server/metrics.js";

function buildApp() {
  const app = express();
  const router = express.Router();
  router.post("/events", (req, res) => res.status(201).json({}));
  router.post("/events/:id", (req, res) => res.status(409).json({}));
  // Stands in for a failure before any route matches (e.g. auth middleware).
  router.use("/fail", (req, res) => res.status(500).json({}));
  app.use("/api/ingest", ingestMetrics, router);
  return app;
}

const tick = () => new Promise((resolve) => setImmediate(resolve));

async function findCount(labels) {
  const { values } = await ingestRequestsTotal.get();
  return values.find((v) =>
    Object.entries(labels).every(([k, val]) => v.labels[k] === val)
  );
}

describe("ingest metrics", () => {
  beforeEach(() => {
    register.resetMetrics();
  });

  it("counts a request by method, route pattern and status code", async () => {
    await request(buildApp()).post("/api/ingest/events");
    await tick();
    const sample = await findCount({
      method: "POST",
      route: "/api/ingest/events",
      status_code: "201",
    });
    expect(sample.value).toBe(1);
  });

  it("labels by route pattern, not the raw URL", async () => {
    await request(buildApp()).post("/api/ingest/events/123");
    await tick();
    const sample = await findCount({
      route: "/api/ingest/events/:id",
      status_code: "409",
    });
    expect(sample.value).toBe(1);
    expect(await findCount({ route: "/api/ingest/events/123" })).toBeUndefined();
  });

  it("still counts 5xx responses that never matched a route", async () => {
    await request(buildApp()).post("/api/ingest/fail");
    await tick();
    const sample = await findCount({
      route: "/api/ingest/unmatched",
      status_code: "500",
    });
    expect(sample.value).toBe(1);
  });

  it("serves counter and histogram on the metrics app", async () => {
    await request(buildApp()).post("/api/ingest/events");
    await tick();
    const res = await request(metricsApp).get("/metrics");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/plain");
    expect(res.text).toContain("orm_ingest_requests_total");
    expect(res.text).toContain("orm_ingest_request_duration_seconds_bucket");
    expect(res.text).toContain('le="0.3"');
  });

  it("does not serve API routes on the metrics app", async () => {
    const res = await request(metricsApp).get("/api/events");
    expect(res.status).toBe(404);
  });
});