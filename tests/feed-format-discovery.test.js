import { afterEach, describe, expect, it, vi } from "vitest";
import { COLLECTOR_HOST_DEPS } from "../app/collectors/hostDeps.ts";
import { getCollector, registeredCollectors } from "../app/scraper/sources/index.ts";
import { genericWebCollector } from "../app/scraper/sources/web/index.ts";
import { fetchHtml } from "../app/scraper/sources/web/fetcher/index.ts";

vi.mock("../app/scraper/sources/web/fetcher/index.ts", () => ({
  fetchHtml: vi.fn(),
  preCheckAuth: vi.fn(),
}));
vi.mock("../app/scraper/sources/web/parser/index.ts", () => ({
  parseHtml: async () => ({ items: [{ guid: "browser", title: "Browser fallback" }] }),
}));

const SOURCE = "https://example.test/newest?q=LLM&points=20";
const ctx = { deps: COLLECTOR_HOST_DEPS };
const rss = '<?xml version="1.0"?><!-- lead --><rss version="2.0"><channel><title>RSS</title><item><title>RSS item</title><link>https://example.test/item</link><guid>rss-item</guid></item></channel></rss>';
const atom = '<feed xmlns="http://www.w3.org/2005/Atom"><title>Atom</title><entry><title>Atom entry</title><id>urn:example:1</id><link href="https://example.test/entry"/></entry></feed>';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe("feed format discovery for generic URL collection", () => {
  it.each([
    ["RSS", rss, "RSS item"],
    ["Atom", atom, "Atom entry"],
  ])("parses %s once via HTTP even without a feed-like URL", async (_type, xml, title) => {
    const request = vi.fn().mockResolvedValue(new Response(xml, { headers: { "Content-Type": "text/plain" } }));
    vi.stubGlobal("fetch", request);
    expect(getCollector(SOURCE)).toBe(genericWebCollector);
    const items = await genericWebCollector.fetchItems(SOURCE, ctx);
    expect(items).toMatchObject([{ title }]);
    expect(request).toHaveBeenCalledTimes(1);
    expect(fetchHtml).not.toHaveBeenCalled();
  });

  it("keeps specific collector matches ahead of discovery", async () => {
    const request = vi.fn();
    vi.stubGlobal("fetch", request);
    const fetchItems = vi.fn().mockResolvedValue([{ guid: "specific" }]);
    const collector = { id: "specific", pattern: /^https:\/\/example\.test\//, fetchItems };
    registeredCollectors.unshift(collector);
    try {
      expect(await getCollector(SOURCE).fetchItems(SOURCE, ctx)).toEqual([{ guid: "specific" }]);
      expect(request).not.toHaveBeenCalled();
    } finally {
      registeredCollectors.splice(registeredCollectors.indexOf(collector), 1);
    }
  });

  it.each([
    () => new Response("<!DOCTYPE html><html><body>Web page</body></html>"),
    () => new Response("<rss></rss>", { status: 429 }),
    () => new Response("<rss>" + "x".repeat(4 * 1024 * 1024)),
  ])("preserves the existing browser path when the probe cannot use the response", async (response) => {
    const request = vi.fn().mockResolvedValue(response());
    vi.stubGlobal("fetch", request);
    vi.mocked(fetchHtml).mockResolvedValue({ body: "<html>", status: 200, finalUrl: SOURCE });
    expect(await genericWebCollector.fetchItems(SOURCE, ctx)).toMatchObject([{ guid: "browser" }]);
    expect(request).toHaveBeenCalledTimes(1);
    expect(fetchHtml).toHaveBeenCalledTimes(1);
  });

  it("does not make an unproxied request when the source has a proxy", async () => {
    const request = vi.fn();
    vi.stubGlobal("fetch", request);
    vi.mocked(fetchHtml).mockResolvedValue({ body: "<html>", status: 200, finalUrl: SOURCE });
    const proxy = "http://test.invalid";
    expect(await genericWebCollector.fetchItems(SOURCE, { ...ctx, proxy })).toMatchObject([{ guid: "browser" }]);
    expect(request).not.toHaveBeenCalled();
    expect(fetchHtml).toHaveBeenCalledWith(SOURCE, expect.objectContaining({ proxy }));
  });
});
