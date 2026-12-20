// Newest first. The same order drives the index and the return link on each article.
export const BLOG_SLUGS = [
  "rss-mcp-daily-briefing",
  "rss-mcp-troubleshooting",
  "curate-feeds-for-content-pipeline",
  "rss-to-markdown",
  "search-rss-archive",
  "chrome-collector-troubleshooting",
  "rss-live-updates",
  "rss-webhook-delivery",
  "reprocess-rss-items",
  "custom-rss-pipeline",
  "translate-rss-to-chinese",
  "rss-to-json-api",
  "arxiv-rss",
  "rssany-backup-restore",
  "rss-not-updating",
  "custom-web-collector",
  "rss-deduplication",
  "full-text-rss",
  "merge-filter-rss-feeds",
  "schedule-rss-updates",
  "newsletter-to-rss",
  "website-to-rss",
  "rssany-collector-and-source-setup",
  "self-host-rssany",
];

export const BLOG_PAGE_SIZE = 20;
export const BLOG_PAGE_COUNT = Math.ceil(BLOG_SLUGS.length / BLOG_PAGE_SIZE);

export type BlogPostMeta = {
  slug: string;
  title: string;
  description: string;
  date: string;
  lastModified: string;
};

export type BlogPost = BlogPostMeta & {
  body: string;
};

export function blogPathname(slug: string): string {
  return `/blog/${slug}`;
}

export function blogIndexPath(page: number): string {
  return page === 1 ? "/blog" : `/blog/page/${page}`;
}
