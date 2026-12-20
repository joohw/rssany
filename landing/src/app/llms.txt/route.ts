import { localizedPath, SUPPORTED_LANGUAGES } from "@/i18n/config";
import { blogPathname } from "@/lib/blog-data";
import { getAllBlogPosts } from "@/lib/blog-data.server";
import { GITHUB_URL, NPM_URL, PUBLIC_SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export function GET() {
  const lines = [
    "# RssAny",
    "",
    "> 自托管的 RSS 聚合工具，将网页、订阅源与邮件汇集到本地，支持 RSS、JSON API、Webhook 和 MCP。",
    "",
    "## Quick start",
    "",
    "```bash",
    "npm install -g rssany",
    "rssany start",
    "```",
    "",
    `- [GitHub](${GITHUB_URL})`,
    `- [npm](${NPM_URL})`,
    `- [Collectors](${GITHUB_URL}/blob/main/docs/collectors.md)`,
    `- [Sitemap](${PUBLIC_SITE_URL}/sitemap.xml)`,
  ];
  for (const lang of SUPPORTED_LANGUAGES) {
    const link = (title: string, path: string) =>
      `- [${title}](${PUBLIC_SITE_URL}${localizedPath(lang, path)})`;
    lines.push(
      "", `## ${lang}`, "",
      link("RssAny", "/"),
      link("MCP", "/mcp"),
      link(lang === "zh-CN" ? "博客" : "Blog", "/blog"),
      ...getAllBlogPosts(lang).map(({ title, slug }) => link(title, blogPathname(slug))),
    );
  }
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
