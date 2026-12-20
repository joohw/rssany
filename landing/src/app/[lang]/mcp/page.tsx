import { notFound } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isAppLanguage, resources } from "@/i18n/config";
import { buildPageMetadata } from "@/lib/seo";
import { CopyButton } from "./copy-button";

type PageProps = { params: Promise<{ lang: string }> };

const url = "http://127.0.0.1:18473/mcp";
const examples = [
  { label: "HTTP", key: "http", value: url },
  { label: "Codex CLI", key: "codex", value: `codex mcp add rssany --url ${url}` },
  { label: "JSON", key: "json", value: JSON.stringify({ mcpServers: { rssany: { url } } }, null, 2) },
] as const;

export async function generateMetadata({ params }: PageProps) {
  const { lang } = await params;
  return isAppLanguage(lang) ? buildPageMetadata("mcp", lang) : {};
}

export default async function McpPage({ params }: PageProps) {
  const { lang } = await params;
  if (!isAppLanguage(lang)) notFound();
  const copy = resources[lang].translation.mcp;

  return (
    <main>
      <header className="grid items-end gap-6 border-b px-4 py-14 sm:px-10 md:grid-cols-2 md:py-20">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">{copy.title}</h1>
        <p className="max-w-lg font-mono text-sm leading-7 text-muted-foreground">{copy.intro}</p>
      </header>
      <section className="grid gap-8 border-b px-4 py-10 sm:p-10 lg:grid-cols-[1fr_1.7fr] lg:py-14">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">{copy.connect}</h2>
          <p className="mt-4 max-w-md text-sm leading-7 text-muted-foreground">{copy.setup}</p>
        </div>
        <Tabs defaultValue="http" className="min-w-0 gap-0 border">
          <TabsList variant="line" aria-label={copy.connect} className="w-full justify-start gap-3 border-b px-4 group-data-horizontal/tabs:h-12 sm:px-6">
            {examples.map(({ key, label }) => (
              <TabsTrigger key={key} value={key} className="flex-none cursor-pointer font-mono text-xs">
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
          {examples.map(({ key, value }) => (
            <TabsContent key={key} value={key} className="px-4 py-5 sm:px-6">
              <div className="flex items-start justify-between gap-3">
                <pre className="whitespace-pre-wrap py-1.5 text-[13px] leading-5 [overflow-wrap:anywhere]"><code>{value}</code></pre>
                <CopyButton value={value} />
              </div>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">{copy[key]}</p>
            </TabsContent>
          ))}
        </Tabs>
      </section>
      <section className="grid gap-6 border-b px-4 py-10 sm:p-10 lg:grid-cols-[1fr_1.7fr] lg:gap-8">
        <h2 className="text-2xl font-semibold tracking-tight">{copy.tryIt}</h2>
        <div className="flex items-start justify-between gap-4">
          <blockquote className="max-w-xl text-base leading-8">{copy.prompt}</blockquote>
          <CopyButton value={copy.prompt} />
        </div>
      </section>
      <section className="grid gap-6 px-4 py-10 sm:p-10 lg:grid-cols-[1fr_1.7fr] lg:gap-8">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">{copy.tools}</h2>
          <p className="mt-4 max-w-md text-sm leading-7 text-muted-foreground">{copy.access}</p>
        </div>
        <dl className="divide-y text-sm">
          {Object.entries(copy.descriptions).map(([name, description]) => (
            <div key={name} className="grid gap-2 py-4 first:pt-1 sm:grid-cols-[11rem_1fr]">
              <dt><code>{name}</code></dt>
              <dd className="leading-6 text-muted-foreground">{description}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
