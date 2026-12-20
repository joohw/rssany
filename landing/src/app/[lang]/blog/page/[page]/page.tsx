import { BLOG_PAGE_COUNT } from "@/lib/blog-data";

export { default, generateMetadata } from "../../page";

export const dynamicParams = false;

export function generateStaticParams() {
  return Array.from({ length: BLOG_PAGE_COUNT - 1 }, (_, i) => ({ page: String(i + 2) }));
}
