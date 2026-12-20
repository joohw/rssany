"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { localizedPath, type AppLanguage } from "@/i18n/config";
import { GITHUB_URL } from "@/lib/site";

const linkClass =
  "rounded-md px-1.5 py-1.5 opacity-[0.62] transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring/45 sm:px-2.5";

export function SiteNav({ language }: { language: AppLanguage }) {
  const { t } = useTranslation();

  return (
    <nav className="flex items-center whitespace-nowrap font-mono text-[13px] font-medium sm:gap-1">
      <Link className={linkClass} href={localizedPath(language)}>{t("header.home")}</Link>
      <Link className={linkClass} href={localizedPath(language, "/mcp")}>MCP</Link>
      <Link className={linkClass} href={localizedPath(language, "/blog")}>{t("header.blog")}</Link>
      <a
        href={GITHUB_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t("header.github")}
        title={t("header.github")}
        className={linkClass}
      >
        <span aria-hidden="true" className="block size-6 bg-current [mask:url(/vendor-icons/github-models.svg)_center/contain_no-repeat]" />
      </a>
    </nav>
  );
}
