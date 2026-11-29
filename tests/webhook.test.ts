import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "../src/lib/prisma";

describe("Webhook idempotency", () => {
  const ext = `wamid.dup-${Date.now()}`;
  beforeAll(async () => {
    await prisma.webhookEvent.create({ data: { externalId: ext, payload: {}, status: "RECEIVED" } });
  });
  afterAll(async () => {
    await prisma.webhookEvent.deleteMany({ where: { externalId: ext } });
  });
  it("rejects duplicate externalId", async () => {
    await expect(
      prisma.webhookEvent.create({ data: { externalId: ext, payload: {}, status: "RECEIVED" } })
    ).rejects.toThrow();
  });
});
