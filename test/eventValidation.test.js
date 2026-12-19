import { beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = "test-secret";
});

vi.mock("../server/config/db.js", () => ({ default: { query: vi.fn(), connect: vi.fn() } }));

import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../server/server.js";
import pool from "../server/config/db.js";

const token = jwt.sign({ id: 1 }, "test-secret");
const base = { title: "Event", source: "monitor", severity: "LOW" };
const endpoints = [["post", "/api/events"], ["put", "/api/events/1"], ["post", "/api/ingest/events"]];

beforeEach(() => {
  pool.query.mockReset();
  pool.query.mockResolvedValue({ rowCount: 1, rows: [{ id: 1, role: "ADMIN" }] });
});

describe("event input validation", () => {
  it.each([42, {}, [], null])("rejects non-string title %p for create, update, and ingest", async (title) => {
    for (const [method, url] of endpoints) {
      const requestBuilder = request(app)[method](url).set("Authorization", `Bearer ${token}`).send({ ...base, title });
      if (url.includes("ingest")) requestBuilder.set("Idempotency-Key", "validation-key");
      const response = await requestBuilder;
      expect(response.status).toBe(400);
    }
  });

  it.each([42, {}, [], null])("rejects non-string source %p for create, update, and ingest", async (source) => {
    for (const [method, url] of endpoints) {
      const requestBuilder = request(app)[method](url).set("Authorization", `Bearer ${token}`).send({ ...base, source });
      if (url.includes("ingest")) requestBuilder.set("Idempotency-Key", "validation-key");
      const response = await requestBuilder;
      expect(response.status).toBe(400);
    }
  });
});
