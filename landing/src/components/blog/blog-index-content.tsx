import Link from "next/link";
import { BLOG_PAGE_COUNT, BLOG_PAGE_SIZE, blogIndexPath, blogPathname, type BlogPostMeta } from "@/lib/blog-data";
import { localizedPath, resources, type AppLanguage } from "@/i18n/config";
import styles from "./blog-index-content.module.css";

type BlogIndexContentProps = {
  language: AppLanguage;
  posts: BlogPostMeta[];
  page: number;
};

export function BlogIndexContent({ language, posts, page }: BlogIndexContentProps) {
  const copy = resources[language].translation.blog;

  return (
    <main>
      <header className={styles.blogHeader}>
        <h1>{copy.indexTitle}</h1>
        <p>{copy.indexSubtitle}</p>
      </header>

      {posts.length === 0 ? (
        <p className={styles.emptyState}>{copy.empty}</p>
      ) : (
        <div>
          {posts.map((post, index) => (
            <Link
              key={post.slug}
              href={localizedPath(language, blogPathname(post.slug))}
              className={styles.postRow}
            >
              <div className={styles.postMeta}>
                <span>{String((page - 1) * BLOG_PAGE_SIZE + index + 1).padStart(2, "0")}</span>
                <time dateTime={post.date}>{post.date}</time>
              </div>
              <div className={styles.postCopy}>
                <h2>{post.title}</h2>
                {post.description ? <p>{post.description}</p> : null}
              </div>
              <span className={styles.postArrow} aria-hidden="true">↗</span>
            </Link>
          ))}
        </div>
      )}
      {BLOG_PAGE_COUNT > 1 && (
        <nav aria-label={copy.pages} className="flex flex-wrap justify-center gap-2 border-t py-6 font-mono text-sm">
          {Array.from({ length: BLOG_PAGE_COUNT }, (_, i) => i + 1).map((number) => (
            <Link
              key={number}
              href={localizedPath(language, blogIndexPath(number))}
              aria-current={page === number ? "page" : undefined}
              className="grid size-10 place-items-center border border-transparent opacity-60 hover:opacity-100 aria-[current=page]:border-foreground aria-[current=page]:opacity-100"
            >
              {number}
            </Link>
          ))}
        </nav>
      )}
    </main>
  );
}
