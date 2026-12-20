"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { localizedPath } from "@/i18n/config";
import { SiteNav } from "@/components/site-nav";

export function SiteHeader() {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage?.startsWith("en") ? "en" : "zh-CN";
  const home = localizedPath(language);

  return (
    <header className="fixed inset-x-0 top-0 z-40 bg-background/95 backdrop-blur-md supports-[backdrop-filter]:bg-background/85">
      <div className="site-frame flex h-[var(--app-header-height)] items-center justify-between gap-2 border-b px-3 sm:px-5">
        <Link
          href={home}
          className="w-fit rounded-sm opacity-90 transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring/45"
          aria-label={t("header.backHome")}
        >
          <span className="header-wordmark" aria-hidden="true">rssany</span>
        </Link>
        <SiteNav language={language} />
      </div>
    </header>
  );
}
