import Link from "next/link";
import { localizedPath, resources, type AppLanguage } from "@/i18n/config";
import { BLOG_PAGE_SIZE, BLOG_SLUGS, blogIndexPath, type BlogPostMeta } from "@/lib/blog-data";

type LocalizedBlogPost = {
  meta: BlogPostMeta;
  html: string;
};

type BlogPostContentProps = {
  language: AppLanguage;
  post: LocalizedBlogPost;
};

export function BlogPostContent({ language, post }: BlogPostContentProps) {
  const copy = resources[language].translation.blog;
  const page = Math.floor(BLOG_SLUGS.indexOf(post.meta.slug) / BLOG_PAGE_SIZE) + 1;
  const indexUrl = localizedPath(language, blogIndexPath(page));

  return (
    <div className="page-wrap relative">
      <article className="page-content page-content--with-bottom relative z-[1] mx-auto max-w-6xl px-5 sm:px-6">
        <nav className="text-sm text-muted-foreground">
          <Link href={indexUrl} className="hover:text-foreground">
            {copy.indexTitle}
          </Link>
          <span className="mx-2">/</span>
          <span className="text-foreground">{post.meta.title}</span>
        </nav>

        <header className="mt-6 max-w-3xl">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">{post.meta.title}</h1>
          <time dateTime={post.meta.lastModified} className="mt-3 block text-sm text-muted-foreground">
            {post.meta.date !== post.meta.lastModified && `${copy.updated} `}{post.meta.lastModified}
          </time>
          {post.meta.description ? (
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">{post.meta.description}</p>
          ) : null}
        </header>

        <div className="blog-prose mt-10 max-w-3xl" dangerouslySetInnerHTML={{ __html: post.html }} />

        <footer className="mt-12 max-w-3xl border-t border-border/60 pt-6">
          <Link href={indexUrl} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            {copy.backToBlog}
          </Link>
        </footer>
      </article>
    </div>
  );
}
