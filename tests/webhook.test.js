import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Hono } from "hono";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../app/pipeline/index.js", () => ({
  runPipeline: async (item) => item.guid === "drop" ? null : { ...item, content: "processed" },
}));

const app = new Hono();
const requests = [];
const server = createServer(async (req, res) => {
  let raw = "";
  for await (const chunk of req) raw += chunk;
  requests.push({ method: req.method, url: req.url, headers: req.headers, body: raw && JSON.parse(raw) });
  if (req.url === "/redirect") res.writeHead(302, { Location: "/unexpected" });
  else res.writeHead(req.url === "/fail" ? 503 : 204);
  res.end();
});
const sources = [{ ref: "https://example.org/private-feed", label: "private source" }];
let dir, configPath, base;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "rssany-webhook-"));
  configPath = join(dir, "config.json");
  vi.stubEnv("RSSANY_USER_DIR", dir);
  vi.stubEnv("LOG_TO_DB", "0");
  const { registerDeliverRoutes } = await import("../app/router/routes/api/deliver.ts");
  const { registerMcpRoutes } = await import("../app/router/routes/mcp.ts");
  registerDeliverRoutes(app);
  registerMcpRoutes(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(async () => {
  requests.length = 0;
  await writeFile(configPath, JSON.stringify({ sources, deliver: { url: base + "/saved", token: "saved" } }));
});

afterAll(async () => {
  await new Promise((resolve) => server.close(resolve));
  vi.unstubAllEnvs();
  await rm(dir, { recursive: true, force: true });
});

const save = (settings) => app.request("/api/deliver", { method: "PUT", body: JSON.stringify(settings) });
const test = (settings) => app.request("/api/deliver/test", { method: "POST", body: JSON.stringify(settings) });
const read = async () => JSON.parse(await readFile(configPath, "utf8"));

async function callMcp(name, args = {}) {
  const res = await app.request("/mcp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
  });
  const { result } = await res.json();
  return { isError: Boolean(result.isError), ...JSON.parse(result.content[0].text) };
}

describe("outbound webhooks", () => {
  it("tests unsaved URLs with one ordinary item, no source configuration and no URL rewriting", async () => {
    const path = "/hooks/Case/items/?signature=A%2BB&x=1";
    const url = base + path;
    const response = await test({ urls: [` ${url} `, "", url], token: " draft " });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, results: [{ ok: true, status: 204 }] });
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({
      method: "POST", url: path,
      headers: { "content-type": "application/json", authorization: "Bearer draft" },
    });
    const { body } = requests[0];
    expect(body).toEqual({
      sourceRef: "rssany-deliver-test",
      items: [expect.objectContaining({ guid: expect.any(String), sourceRef: "rssany-deliver-test" })],
    });
    expect(JSON.stringify(body)).not.toContain("private-feed");
    expect((await read()).deliver).toEqual({ url: base + "/saved", token: "saved" });
  });

  it("round-trips multiple addresses and supports token updates, a single URL and disabling delivery", async () => {
    const urls = [base + "/test", base + "/hooks/"];
    expect((await save({ urls, token: "shared" })).status).toBe(200);
    expect((await save({ token: "" })).status).toBe(200);
    expect(await read()).toEqual({ sources, deliver: { urls, token: "" } });
    expect(await (await app.request("/api/deliver")).json()).toEqual({ urls, hasToken: false });
    expect(requests).toHaveLength(0);
    expect((await test()).status).toBe(200);
    expect(requests.map((r) => r.url).sort()).toEqual(["/hooks/", "/test"]);
    expect(requests.every((r) => !r.headers.authorization)).toBe(true);
    await save({ url: base + "/one/" });
    expect((await read()).deliver.url).toBe(base + "/one/");
    await save({ urls: [] });
    expect((await test({})).status).toBe(400);
    expect(requests).toHaveLength(2);
  });

  it("rejects invalid addresses before attempting any request or changing saved settings", async () => {
    for (const settings of [{ url: "file:///foo" }, { urls: [base, "bad"] }, { urls: "wrong type" }, { gateway: base }]) {
      expect((await save(settings)).status).toBe(400);
      expect((await test(settings)).status).toBe(400);
    }
    expect((await test({ url: " " })).status).toBe(400);
    expect(requests).toHaveLength(0);
    expect((await read()).deliver.url).toBe(base + "/saved");
  });

  it("reports every response and does not follow redirects", async () => {
    const response = await test({ urls: [base + "/ok", base + "/fail", base + "/redirect"], token: "" });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      ok: false, results: [{ ok: true, status: 204 }, { ok: false, status: 503 }, { ok: false, status: 302 }],
    });
    expect(requests).toHaveLength(3);
  });

  it("allows MCP to replace and disable destinations without revealing credentials or sending requests", async () => {
    const urls = [base + "/private?key=secret", base + "/receiver/"];
    const summary = {
      enabled: true, hasToken: true,
      endpoints: [{ target: 1, origin: base }, { target: 2, origin: base }],
    };
    expect(await callMcp("set_webhooks", { urls, token: "private-token" }))
      .toEqual({ isError: false, ok: true, ...summary });
    expect(await callMcp("list_webhooks")).toEqual({ isError: false, ...summary });
    expect(await (await app.request("/api/deliver")).json()).toEqual({ urls, hasToken: true });
    expect(await read()).toEqual({ sources, deliver: { urls, token: "private-token" } });
    expect((await callMcp("set_webhooks", { urls: [urls[1]] })).hasToken).toBe(true);
    expect((await callMcp("set_webhooks", { urls: [base + "/other"] })).hasToken).toBe(false);
    expect((await read()).deliver).toEqual({ url: base + "/other", token: "" });
    expect(await callMcp("set_webhooks", { urls: [] }))
      .toMatchObject({ ok: true, enabled: false, hasToken: false, endpoints: [] });
    expect((await test()).status).toBe(400);
    expect(requests).toHaveLength(0);
  });

  it("keeps configuration intact on invalid MCP calls and never forwards a saved token to a new URL", async () => {
    for (const args of [{}, { urls: [" "] }, { urls: ["ftp://example.org"] }, { urls: [], extra: true }, { urls: [base], token: 3 }]) {
      expect((await callMcp("set_webhooks", args)).isError).toBe(true);
    }
    expect((await read()).deliver).toEqual({ url: base + "/saved", token: "saved" });
    await test();
    await test({ url: base + "/another" });
    expect(requests[0].headers.authorization).toBe("Bearer saved");
    expect(requests[1].headers.authorization).toBeUndefined();
  });

  it("delivers the filtered batch to each URL and retains local items on HTTP failure", async () => {
    const { registeredCollectors } = await import("../app/scraper/sources/index.ts");
    const { crawlSource } = await import("../app/feeder/feeder.ts");
    const { getDb, getItemById, getLogsDb } = await import("../app/db/index.ts");
    vi.stubEnv("LOG_TO_DB", "1");
    const logsDb = await getLogsDb();
    const ref = "https://example.org/feed";
    const pubDate = new Date("2026-01-02T00:00:00Z");
    const item = { guid: "keep", link: ref + "/1", title: "original", pubDate };
    registeredCollectors.push({
      pattern: ref,
      fetchItems: async () => [{ ...item }, { ...item, guid: "drop", link: ref + "/2" }],
    });
    try {
      await callMcp("set_webhooks", { urls: [base + "/hooks/rss/", base + "/fail"], token: "shared" });
      const { items } = await crawlSource(ref);
      expect(items).toHaveLength(1);
      expect((await getItemById("keep")).content).toBe("processed");
      expect(await getItemById("drop")).toBeNull();
      const { logs } = await callMcp("query_logs", { category: "deliver", level: "warn", limit: 10 });
      expect(logs).toHaveLength(1);
      expect(JSON.parse(logs[0].payload)).toEqual({ target: 2, sourceRef: ref, count: 1, err: "HTTP 503" });
      expect(requests.map((r) => r.url).sort()).toEqual(["/fail", "/hooks/rss/"]);
      for (const request of requests) {
        expect(request.headers.authorization).toBe("Bearer shared");
        expect(request.body).toEqual({
          sourceRef: ref,
          items: [{ ...item, pubDate: pubDate.toISOString(), sourceRef: ref, content: "processed" }],
        });
      }
    } finally {
      registeredCollectors.pop();
      (await getDb()).close();
      logsDb.close();
      vi.stubEnv("LOG_TO_DB", "0");
    }
  });
});
