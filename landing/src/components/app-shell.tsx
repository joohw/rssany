import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <div className="site-frame mt-[var(--app-header-height)] min-h-[calc(100svh-var(--app-header-height))] shrink-0">
        {children}
        <SiteFooter />
      </div>
    </>
  );
}
