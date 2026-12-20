import { getDeliverConfig, validateWebhookUrls, type DeliverConfig } from "../config/deliver.js";
import { logger } from "../core/logger/index.js";
import { pubDateToIsoOrNull, type FeedItem } from "../types/feedItem.js";

function feedItemsToPayload(items: FeedItem[]) {
  return items.map((i) => ({
    guid: i.guid,
    title: i.title,
    link: i.link,
    pubDate: pubDateToIsoOrNull(i.pubDate) ?? new Date().toISOString(),
    author: i.author,
    summary: i.summary,
    content: i.content,
    tags: i.tags,
    sourceRef: i.sourceRef,
    translations: i.translations,
  }));
}

/** 正式投递和测试共用请求格式。每批只序列化一次，直接向各完整地址发起 POST。 */
export async function postWebhooks({ urls, token }: DeliverConfig, sourceRef: string, items: FeedItem[]) {
  if (!urls.length || !items.length) return [];
  validateWebhookUrls(urls);
  const body = JSON.stringify({ sourceRef, items: feedItemsToPayload(items) });
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  return Promise.all(urls.map(async (url, index) => {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers,
        body,
        redirect: "manual",
        signal: AbortSignal.timeout(120_000),
      });
      await res.body?.cancel();
      return { index, ok: res.ok, status: res.status, message: `HTTP ${res.status}` };
    } catch (err) {
      return { index, ok: false, message: err instanceof Error ? err.message : String(err) };
    }
  }));
}

/** Webhook 失败只记日志，不影响本地抓取结果。地址的路径和查询参数可能包含密钥。 */
export async function deliverItems(sourceRef: string, items: FeedItem[]): Promise<void> {
  if (items.length === 0) return;
  try {
    const results = await postWebhooks(await getDeliverConfig(), sourceRef, items);
    for (const result of results) {
      if (!result.ok) {
        logger.warn("deliver", "Webhook 投递失败", {
          target: result.index + 1, sourceRef, count: items.length, err: result.message,
        });
      }
    }
  } catch (err) {
    logger.warn("deliver", "Webhook 投递失败", {
      sourceRef, count: items.length, err: err instanceof Error ? err.message : String(err),
    });
  }
}
