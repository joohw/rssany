import { looksLikeFeedDocument, parseFeedDocument } from "../../../collectors/builtin/rss.rssany.js";
import type { FeedItem } from "../../../types/feedItem.js";
import type { CollectorContext } from "../types.js";

const PROBE_TIMEOUT_MS = 5_000;
const ROOT_SCAN_BYTES = 16 * 1024;
const MAX_FEED_BYTES = 4 * 1024 * 1024;

/** A cheap discovery step only for generic HTTP(S) URLs without a configured proxy. */
export async function tryReadFeedItems(sourceId: string, ctx: CollectorContext): Promise<FeedItem[] | undefined> {
  if (ctx.proxy || !/^https?:\/\//i.test(sourceId)) return undefined;
  try {
    const response = await fetch(sourceId, {
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
      headers: {
        Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, */*;q=0.1",
        "User-Agent": "RssAny/1.0 (+https://github.com/joohw/rssany)",
      },
    });
    if (!response.ok || !response.body) {
      void response.body?.cancel().catch(() => {});
      return undefined;
    }

    const reader = response.body.getReader();
    let xml = "";
    let bytesRead = 0;
    let recognized = false;
    const decoder = new TextDecoder();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        bytesRead += value.byteLength;
        if (bytesRead > MAX_FEED_BYTES) return undefined;
        xml += decoder.decode(value, { stream: true });
        recognized ||= looksLikeFeedDocument(xml);
        if (!recognized && (bytesRead >= ROOT_SCAN_BYTES || /^\s*(?:<!doctype\s+html|<html[\s>])/i.test(xml))) {
          return undefined;
        }
      }
      xml += decoder.decode();
    } finally {
      void reader.cancel().catch(() => {});
      reader.releaseLock();
    }
    return recognized || looksLikeFeedDocument(xml)
      ? await parseFeedDocument(xml, sourceId, ctx)
      : undefined;
  } catch {
    // Don't substitute unauthenticated HTTP for an existing browser-based workflow.
    return undefined;
  }
}
