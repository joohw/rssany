// Feeder：根据 URL 生成 RSS，直接通过 Collector 接口驱动，与具体采集器解耦

import { getCollector } from "../scraper/sources/index.js";
import { runPipeline } from "../pipeline/index.js";
import { buildRssXml } from "./rss.js";
import type { RssChannel, RssEntry } from "./types.js";
import type { FeedItem } from "../types/feedItem.js";
import { normalizeAuthor, getEffectiveItemFields, pubDateToIsoOrNull } from "../types/feedItem.js";
import type { FeederConfig } from "./types.js";
import { buildCollectorContext } from "../scraper/sources/context.js";
import { upsertItems, updateItemContent, getSystemTags, deleteItem } from "../db/index.js";
import { emitFeedUpdated } from "../core/events/index.js";
import { chatJson, chatText } from "../core/llm.js";
import type { PipelineContext } from "../pipeline/index.js";
import { logger } from "../core/logger/index.js";
import { getDeliverConfig } from "../config/deliver.js";
import { joinGatewayPath, postDeliverItemsSafe } from "../deliver/post.js";
import { getEffectiveProxyForListUrl } from "../scraper/subscription/index.js";
import { canonicalHttpSourceRef } from "../utils/httpSourceRef.js";
import { beginSourcePull, finishSourcePull } from "../core/sourcePullStatus.js";

/** 主动拉取默认有头；仅显式 headless:true 时用无头；其余场景沿用 config.headless */
function resolveHeadlessForFeeder(config: FeederConfig): boolean | undefined {
  if (config.force === true) {
    return config.headless === true ? true : false;
  }
  return config.headless;
}

/** 根据 listUrl + items 构建 RssChannel（与 generateAndCache 一致，用于缓存命中时实时生成 XML）；lng 存在时设置 channel.language */
function buildChannelFromItems(listUrl: string, items: FeedItem[], lng?: string | null): RssChannel {
  const channel: RssChannel = {
    title: items[0]?.author?.length ? `${items[0].author[0]} 的订阅` : "RSS 订阅",
    link: listUrl,
    description: `来自 ${listUrl} 的订阅`,
  };
  if (lng) channel.language = lng;
  return channel;
}


/** 根据条目生成 RssEntry：有 lng 且存在译文则用译文，否则用原文；有正文用 content，否则用 summary */
function toRssEntry(item: FeedItem, lng?: string | null): RssEntry {
  const eff = getEffectiveItemFields(item, lng);
  const hasContent = eff.content != null && eff.content !== "";
  const desc = hasContent ? eff.content : eff.summary;
  return {
    title: eff.title,
    link: item.link,
    description: desc,
    guid: item.guid,
    published: pubDateToIsoOrNull(item.pubDate) ?? undefined,
    imageUrl: item.imageUrl,
  };
}


export interface CrawlResult {
  items: FeedItem[];
  stages: { fetched: number; inserted: number; processed: number; dropped: number };
}

/** 同一信源的在途任务必须覆盖抓取、写库及后处理，而不只是下载。 */
const generatingKeys = new Map<string, Promise<CrawlResult>>();


/** Pipeline 上下文 */
const pipelineCtx: PipelineContext = {
  llm: { chatJson, chatText } as PipelineContext["llm"],
  db: { getSystemTags },
};

/** 单条 pipeline */
async function runPipelineOnItem(item: FeedItem, ctx: { sourceUrl: string }): Promise<FeedItem | null> {
  return runPipeline(item, { ...pipelineCtx, ...ctx }, undefined, { failOnError: true });
}


/** 执行生成流程：抓取 → 入库 → 对新条目跑 pipeline → 更新库 */
async function generateAndCache(
  listUrl: string,
  config: FeederConfig,
  proxy: string | undefined,
): Promise<CrawlResult> {
  const { cacheDir = "cache" } = config;
  const headless = resolveHeadlessForFeeder(config);
  const source = getCollector(listUrl);
  const ctx = buildCollectorContext({ cacheDir, headless, proxy });
  let items: FeedItem[];
  try {
    items = await source.fetchItems(listUrl, ctx);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error("scraper", "抓取失败", { source_url: listUrl, err: message });
    throw err;
  }
  const sourceRefStored = canonicalHttpSourceRef(listUrl);
  items.forEach((i) => {
    i.sourceRef = sourceRefStored;
    i.author = normalizeAuthor(i.author);
  });
  logger.info("scraper", "抓取成功", { source_url: listUrl, count: items.length });

  const { gateways: deliverGateways, token: deliverToken } = await getDeliverConfig();

  const insertion = await upsertItems(items).catch((err: unknown) => {
    const message = err instanceof Error ? err.message : String(err);
    logger.warn("db", "upsertItems 失败", { source_url: listUrl, err: message });
    throw new Error(`入库失败: ${message}`, { cause: err });
  });

  const stages = { fetched: items.length, inserted: insertion.newCount, processed: 0, dropped: 0 };
  const handled = new Set<string>();
  const out: FeedItem[] = [];
  for (let i = 0; i < items.length; i++) {
    const itemId = insertion.itemIds[i];
    if (handled.has(itemId)) continue;
    handled.add(itemId);
    if (!insertion.pipelinePendingIds.has(itemId)) {
      out.push({ ...items[i], guid: itemId });
      continue;
    }
    try {
      const processed = await runPipelineOnItem(items[i], { sourceUrl: sourceRefStored });
      if (!processed) {
        await deleteItem(itemId);
        stages.dropped++;
      } else {
        await updateItemContent(processed, itemId);
        stages.processed++;
        out.push({ ...processed, guid: itemId });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      logger.warn("pipeline", "条目处理或保存失败", { source_url: listUrl, itemId, err: message });
      throw new Error(`后处理失败: ${message}`, { cause: err });
    }
  }
  if (stages.processed > 0) {
    emitFeedUpdated({ sourceUrl: sourceRefStored, newCount: stages.processed });
  }
  if (deliverGateways.length > 0 && out.length > 0) {
    await Promise.all(
      deliverGateways.map((gateway) =>
        postDeliverItemsSafe(joinGatewayPath(gateway, "items"), sourceRefStored, out, {
          bearerToken: deliverToken || undefined,
        }),
      ),
    );
  }
  return { items: out, stages };
}


/** 立即拉取信源；同一信源的重叠调用共享一次完整执行。 */
export async function crawlSource(listUrl: string, config: FeederConfig = {}): Promise<CrawlResult> {
  beginSourcePull(listUrl);
  const key = canonicalHttpSourceRef(listUrl);
  try {
    let task = generatingKeys.get(key);
    if (!task) {
      task = (async () => {
        const source = getCollector(listUrl);
        const proxy = await getEffectiveProxyForListUrl(listUrl, source);
        const headless = resolveHeadlessForFeeder(config);
        if (source.preCheck != null) {
          await source.preCheck(buildCollectorContext({ cacheDir: config.cacheDir ?? "cache", headless, proxy }));
        }
        return generateAndCache(listUrl, config, proxy);
      })().finally(() => generatingKeys.delete(key));
      generatingKeys.set(key, task);
    }
    const result = await task;
    finishSourcePull(listUrl);
    return result;
  } catch (err) {
    finishSourcePull(listUrl, err instanceof Error ? err.message : String(err));
    throw err;
  }
}

export async function getItems(listUrl: string, config: FeederConfig = {}): Promise<{ items: FeedItem[]; fromCache: boolean }> {
  const { items } = await crawlSource(listUrl, config);
  return { items, fromCache: false };
}


/** 将 FeedItem[] 转为 RSS 2.0 XML 字符串；可选 channelTitle/channelDesc 覆盖默认 */
export function feedItemsToRssXml(
  items: FeedItem[],
  listUrl: string,
  lng?: string | null,
  opts?: { channelTitle?: string; channelDesc?: string }
): string {
  const channel = buildChannelFromItems(listUrl, items, lng);
  if (opts?.channelTitle) channel.title = opts.channelTitle;
  if (opts?.channelDesc) channel.description = opts.channelDesc;
  return buildRssXml(channel, items.map((it) => toRssEntry(it, lng)));
}
