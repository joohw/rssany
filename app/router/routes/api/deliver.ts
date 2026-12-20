import type { Hono } from "hono";
import { getDeliverConfig, saveDeliverConfig, type DeliverConfig, type DeliverSettings } from "../../../config/deliver.js";
import { postWebhooks } from "../../../deliver/post.js";

function parseSettings(text: string): DeliverSettings {
  const body: unknown = JSON.parse(text);
  if (!body || typeof body !== "object" || Array.isArray(body)
    || Object.keys(body).some((key) => !["url", "urls", "token"].includes(key))) {
    throw new Error("请使用 url 或 urls 配置完整的 Webhook 地址，可选填 token");
  }
  return body;
}

function publicSettings({ urls, token }: DeliverConfig) {
  return { urls, hasToken: Boolean(token) };
}

export function registerDeliverRoutes(app: Hono): void {
  app.get("/api/deliver", async (c) => {
    return c.json(publicSettings(await getDeliverConfig()));
  });

  app.put("/api/deliver", async (c) => {
    try {
      const config = await saveDeliverConfig(parseSettings(await c.req.text()));
      return c.json({ ok: true, ...publicSettings(config) });
    } catch (err) {
      return c.json({ ok: false, message: err instanceof Error ? err.message : String(err) }, 400);
    }
  });

  app.post("/api/deliver/test", async (c) => {
    try {
      const text = await c.req.text();
      const config = await getDeliverConfig(parseSettings(text || "{}"));
      if (!config.urls.length) return c.json({ ok: false, message: "请填写 Webhook 地址" }, 400);

      const sourceRef = "rssany-deliver-test";
      const results = await postWebhooks(config, sourceRef, [{
        guid: `deliver-test-${Date.now()}`,
        title: "RssAny Webhook 投递测试",
        link: "https://example.com/rssany-deliver-test",
        pubDate: new Date(),
        summary: "这是一条用于测试 Webhook 的示例条目。",
        sourceRef,
      }]);
      const failed = results.filter((result) => !result.ok);
      if (failed.length) {
        const message = failed.map((r) => `第 ${r.index + 1} 个 Webhook 投递失败（${r.message}）`).join("，");
        return c.json({ ok: false, message, results }, 400);
      }
      return c.json({ ok: true, results });
    } catch (err) {
      return c.json({ ok: false, message: err instanceof Error ? err.message : String(err) }, 400);
    }
  });
}
