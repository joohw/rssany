import { readConfigFile, updateConfigFile } from "./configFile.js";

export interface DeliverConfig {
  urls: string[];
  token: string;
}

export interface DeliverSettings {
  url?: unknown;
  urls?: unknown;
  token?: unknown;
}

/** URL 可能包含签名或区分末尾斜杠，只去除首尾空白和完全重复的地址。 */
function webhookUrls(settings: DeliverSettings): string[] {
  const { url = "", urls = [] } = settings;
  if (typeof url !== "string" || !Array.isArray(urls) || urls.some((v) => typeof v !== "string")) {
    throw new Error("Webhook 地址应为字符串，多个地址请使用 urls 数组");
  }
  return [...new Set([url, ...urls].map((value: string) => value.trim()).filter(Boolean))];
}

export function validateWebhookUrls(urls: string[]): void {
  for (const [index, url] of urls.entries()) {
    if (!/^https?:\/\/[^/]/i.test(url) || /[\s#\\]/.test(url) || !URL.canParse(url)) {
      throw new Error(`第 ${index + 1} 个 Webhook 地址需填写完整的 HTTP 或 HTTPS URL，不能含空白或片段标识符`);
    }
    const { username, password } = new URL(url);
    if (username || password) throw new Error("请勿在 Webhook 地址中填写用户名或密码");
  }
}

function resolveConfig(settings: DeliverSettings, previous?: DeliverConfig): DeliverConfig {
  const urls = previous && settings.url === undefined && settings.urls === undefined
    ? previous.urls
    : webhookUrls(settings);
  // 共享令牌只能沿用于原有接收地址，新增地址时需要显式提供。
  let { token } = settings;
  if (token === undefined) {
    const saved = new Set(previous?.urls);
    token = previous && urls.every((url) => saved.has(url)) ? previous.token : "";
  }
  if (typeof token !== "string" || /[^\x21-\x7e]/.test(token.trim())) {
    throw new Error("Bearer Token 需为不含空白的可打印 ASCII 字符串");
  }
  return { urls, token: urls.length ? token.trim() : "" };
}

function fromFile(deliver: unknown): DeliverConfig {
  return resolveConfig((deliver ?? {}) as DeliverSettings);
}

export async function getDeliverConfig(overrides?: DeliverSettings): Promise<DeliverConfig> {
  const { deliver } = await readConfigFile();
  const config = fromFile(deliver);
  return overrides ? resolveConfig(overrides, config) : config;
}

export async function saveDeliverConfig(settings: DeliverSettings): Promise<DeliverConfig> {
  let saved: DeliverConfig;
  await updateConfigFile((root) => {
    saved = resolveConfig(settings, fromFile(root.deliver));
    const { urls, token } = saved;
    validateWebhookUrls(urls);
    root.deliver = urls.length > 1 ? { urls, token } : { url: urls[0] ?? "", token };
  });
  return saved!;
}
