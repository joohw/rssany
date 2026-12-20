"use client";

import { Copy } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useToast } from "@/components/ui/toast-provider";

export function CopyButton({ value }: { value: string }) {
  const { t } = useTranslation();
  const { showSuccess, showError } = useToast();

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      showSuccess(t("mcp.copied"));
    } catch {
      showError(t("home.copyFailed"));
    }
  }

  return (
    <button
      type="button"
      className="inline-flex shrink-0 cursor-pointer items-center gap-2 py-2 font-mono text-xs text-muted-foreground hover:text-foreground"
      onClick={copy}
    >
      <Copy aria-hidden="true" size={14} />
      {t("home.copy")}
    </button>
  );
}
