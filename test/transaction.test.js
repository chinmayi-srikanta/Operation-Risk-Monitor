import { describe, expect, it, vi } from "vitest";
import { withTransaction } from "../server/utils/transaction.js";

function mockPool() {
  const client = { query: vi.fn(), release: vi.fn() };
  return { pool: { connect: vi.fn(async () => client) }, client };
}

describe("withTransaction", () => {
  it("commits and releases after a successful callback", async () => {
    const { pool, client } = mockPool();
    const result = await withTransaction(pool, async () => "done");

    expect(result).toBe("done");
    expect(client.query).toHaveBeenNthCalledWith(1, "BEGIN");
    expect(client.query).toHaveBeenNthCalledWith(2, "COMMIT");
    expect(client.release).toHaveBeenCalledOnce();
  });

  it("rolls back and releases when the callback fails", async () => {
    const { pool, client } = mockPool();
    const failure = new Error("write failed");

    await expect(withTransaction(pool, async () => { throw failure; })).rejects.toBe(failure);
    expect(client.query).toHaveBeenNthCalledWith(1, "BEGIN");
    expect(client.query).toHaveBeenNthCalledWith(2, "ROLLBACK");
    expect(client.release).toHaveBeenCalledOnce();
  });
});
