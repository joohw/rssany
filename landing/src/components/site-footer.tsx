"use client";

import { useTranslation } from "react-i18next";
import { SiteNav } from "@/components/site-nav";
import { localizedPath, type AppLanguage } from "@/i18n/config";

export function SiteFooter() {
  const { t, i18n } = useTranslation();
  const language: AppLanguage = i18n.resolvedLanguage?.startsWith("en") ? "en" : "zh-CN";
  const homePath = localizedPath(language);

  return (
    <footer className="flex flex-col gap-6 border-t px-3 pt-8 pb-10 sm:flex-row sm:items-start sm:justify-between sm:px-5">
      <div>
        <p className="header-wordmark text-foreground">
          <a href={homePath} className="transition-colors hover:text-muted-foreground">
            rssany
          </a>
        </p>
        <p className="mt-2 text-xs text-muted-foreground">{t("home.footerTagline")}</p>
        <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
          {t("home.footerCopyright")}
        </p>
      </div>
      <SiteNav language={language} />
    </footer>
  );
}
