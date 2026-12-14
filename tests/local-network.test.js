import { Hono } from "hono";
import { expect, it, vi } from "vitest";

vi.mock("node:os", async (importOriginal) => ({
  ...await importOriginal(),
  networkInterfaces: vi.fn(() => { throw new Error("interface enumeration denied"); }),
}));

import { tryGetLanIp } from "../app/core/localNetwork.ts";
import { registerServerRoutes } from "../app/router/routes/api/server.ts";

it("keeps server-info available without local network interface enumeration", async () => {
  const app = new Hono();
  registerServerRoutes(app);
  expect(tryGetLanIp()).toBeUndefined();
  const response = await app.request("/api/server-info");
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ lanUrl: null, pid: process.pid });
});
