import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  upsertItems: vi.fn(),
  updateItemContent: vi.fn(),
  getSystemTags: vi.fn(),
  deleteItem: vi.fn(),
}));
const fixture = vi.hoisted(() => ({
  fetchItems: vi.fn(),
  pipeline: vi.fn(),
  deliver: vi.fn(),
}));

vi.mock("../app/db/index.js", () => db);
vi.mock("../app/scraper/sources/index.js", () => ({
  getCollector: () => ({ fetchItems: fixture.fetchItems }),
}));
vi.mock("../app/scraper/subscription/index.js", () => ({
  getEffectiveProxyForListUrl: async () => undefined,
}));
vi.mock("../app/scraper/sources/context.js", () => ({ buildCollectorContext: () => ({}) }));
vi.mock("../app/pipeline/index.js", () => ({ runPipeline: fixture.pipeline }));
vi.mock("../app/core/logger/index.js", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));
vi.mock("../app/config/deliver.js", () => ({
  getDeliverConfig: async () => ({ gateways: ["https://example.org/gateway"], token: "" }),
}));
vi.mock("../app/deliver/post.js", () => ({
  joinGatewayPath: (url, path) => url + "/" + path,
  postDeliverItemsSafe: fixture.deliver,
}));

import { Hono } from "hono";
import { crawlSource } from "../app/feeder/feeder.ts";
import { registerTasksRoutes } from "../app/router/routes/api/tasks.ts";

const ref = "https://example.com/feed.xml";
const item = { guid: "local-42", title: "example entry", link: "https://example.com/42" };
const stored = (newCount = 1) => ({
  newCount,
  newIds: new Set(newCount ? ["canonical-row"] : []),
  itemIds: ["canonical-row"],
  pipelinePendingIds: new Set(["canonical-row"]),
});

beforeEach(() => {
  vi.resetAllMocks();
  fixture.fetchItems.mockImplementation(async () => [{ ...item }]);
  db.upsertItems.mockResolvedValue(stored());
  fixture.pipeline.mockImplementation(async (source) => ({ ...source, summary: "processed" }));
  db.updateItemContent.mockResolvedValue(undefined);
});

async function runPullTask() {
  const app = new Hono();
  registerTasksRoutes(app);
  const response = await app.request("/api/tasks", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ type: "source-pull", ref }),
  });
  expect(response.status).toBe(200);
  const { taskId } = await response.json();
  let status;
  await vi.waitFor(async () => {
    status = await (await app.request("/api/tasks/" + taskId)).json();
    expect(["done", "error"]).toContain(status.status);
  });
  return status;
}

describe("crawl reliability", () => {
  it("does not mark an interrupted database write as done or deliver its raw items", async () => {
    db.upsertItems.mockRejectedValueOnce(new Error("fixture: disk full"));
    expect(await runPullTask()).toMatchObject({ status: "error", error: "入库失败: fixture: disk full" });
    expect(fixture.pipeline).not.toHaveBeenCalled();
    expect(fixture.deliver).not.toHaveBeenCalled();
  });

  it("awaits persistence, surfaces failure and retries pending canonical IDs on the next crawl", async () => {
    db.updateItemContent.mockRejectedValueOnce(new Error("fixture: write interrupted"));
    expect(await runPullTask()).toMatchObject({ status: "error", error: "后处理失败: fixture: write interrupted" });
    expect(fixture.deliver).not.toHaveBeenCalled();
    db.upsertItems.mockResolvedValueOnce(stored(0));
    expect(await runPullTask()).toMatchObject({
      status: "done", result: { ok: true, stages: { fetched: 1, inserted: 0, processed: 1, dropped: 0 } },
    });
    expect(fixture.pipeline).toHaveBeenCalledTimes(2);
    expect(fixture.pipeline.mock.calls[0][3]).toEqual({ failOnError: true });
    expect(db.updateItemContent).toHaveBeenLastCalledWith(expect.objectContaining({ summary: "processed" }), "canonical-row");
    expect(fixture.deliver).toHaveBeenCalledTimes(1);
    expect(fixture.deliver.mock.calls[0][2][0]).toMatchObject({ guid: "canonical-row", summary: "processed" });
  });

  it("coalesces overlapping pulls until post-processing is saved", async () => {
    let release;
    db.updateItemContent.mockImplementationOnce(() => new Promise((resolve) => { release = resolve; }));
    const first = crawlSource(ref);
    await vi.waitFor(() => expect(db.updateItemContent).toHaveBeenCalled());
    const second = crawlSource(ref, { force: true });
    release();
    await Promise.all([first, second]);
    expect(fixture.fetchItems).toHaveBeenCalledTimes(1);
    expect(fixture.deliver).toHaveBeenCalledTimes(1);
  });
});
