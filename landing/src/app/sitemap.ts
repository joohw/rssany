import type { MetadataRoute } from "next";
import { localizedPath, SUPPORTED_LANGUAGES } from "@/i18n/config";
import { BLOG_PAGE_COUNT, blogIndexPath, blogPathname } from "@/lib/blog-data";
import { getAllBlogPosts } from "@/lib/blog-data.server";
import { resolvePublicSiteUrl } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = resolvePublicSiteUrl();

  return SUPPORTED_LANGUAGES.flatMap((language) => {
    const posts = getAllBlogPosts(language);
    function entry(path: string, date: string, priority: number): MetadataRoute.Sitemap[number] {
      const url = (lang: typeof language) => siteUrl + localizedPath(lang, path);
      return {
        url: url(language),
        lastModified: date,
        priority,
        alternates: { languages: { "zh-CN": url("zh-CN"), en: url("en"), "x-default": url("zh-CN") } },
      };
    }
    const updated = "2026-12-21";
    return [
      entry("/", updated, 1),
      entry("/mcp", updated, 0.9),
      ...Array.from({ length: BLOG_PAGE_COUNT }, (_, i) => entry(blogIndexPath(i + 1), updated, 0.88)),
      ...posts.map((post) => entry(blogPathname(post.slug), post.lastModified, 0.85)),
    ];
  });
}
