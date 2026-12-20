import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogIndexContent } from "@/components/blog/blog-index-content";
import { StructuredData } from "@/components/structured-data";
import { isAppLanguage } from "@/i18n/config";
import { BLOG_PAGE_SIZE, BLOG_PAGE_COUNT } from "@/lib/blog-data";
import { buildBlogIndexJsonLd, getAllBlogPosts } from "@/lib/blog-data.server";
import { buildPageMetadata } from "@/lib/seo";
import { PUBLIC_SITE_URL } from "@/lib/site";

type BlogIndexPageProps = { params: Promise<{ lang: string; page?: string }> };

function getPage(value?: string) {
  if (value === undefined) return 1;
  const page = Number(value);
  if (!Number.isInteger(page) || page < 2 || page > BLOG_PAGE_COUNT || String(page) !== value) notFound();
  return page;
}

export async function generateMetadata({ params }: BlogIndexPageProps): Promise<Metadata> {
  const { lang, page } = await params;
  if (!isAppLanguage(lang)) return {};
  return buildPageMetadata("blog", lang, getPage(page));
}

export default async function BlogIndexPage({ params }: BlogIndexPageProps) {
  const { lang, page: value } = await params;
  if (!isAppLanguage(lang)) notFound();
  const page = getPage(value);
  const posts = getAllBlogPosts(lang).slice((page - 1) * BLOG_PAGE_SIZE, page * BLOG_PAGE_SIZE);
  const jsonLd = buildBlogIndexJsonLd({ siteUrl: PUBLIC_SITE_URL, language: lang, page, posts });

  return (
    <>
      <StructuredData data={jsonLd} />
      <BlogIndexContent language={lang} posts={posts} page={page} />
    </>
  );
}
