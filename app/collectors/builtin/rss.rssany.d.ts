import type { CollectorContext } from "../../scraper/sources/types.js";
import type { FeedItem } from "../../types/feedItem.js";

/** True only when the document begins with an RSS, Atom, or RDF feed root. */
export function looksLikeFeedDocument(text: string): boolean;
export function parseFeedDocument(xml: string, sourceId: string, ctx: CollectorContext): Promise<FeedItem[]>;
