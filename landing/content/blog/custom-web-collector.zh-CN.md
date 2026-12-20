---
title: 给没有公开 Feed 的公告页写一个 RSS 采集器
description: 用一个最小的 JavaScript 模块解析标题和相对链接，剔除页内重复项，并在页面结构变化时明确报错。
date: 2026-09-07
---

假设你管理的公告页在 `https://example.org/announcements`，每条公告长这样。以下是教学用的页面结构，实际使用时要换成自己获准采集的页面和选择器。

```html
<article><h2><a href="/posts/42">Release 42</a></h2></article>
```

## 从一条规则开始

在「采集器」中新建 `announcements`，或在当前用户目录的 `collectors` 下保存 `announcements.rssany.js`。让文件名和导出的 ID 保持一致。下面只取文章标题下的链接，避开导航和分页。

```js
export const id = "announcements"
export const listUrlPattern = "https://example.org/announcements"

export async function fetchItems(url, ctx) {
  const { html, finalUrl } = await ctx.fetchHtml(url)
  const root = ctx.deps.parseHtml(html)
  const entries = new Map()
  for (const a of root.querySelectorAll("article h2 a[href]")) {
    const title = a.textContent.trim()
    const href = a.getAttribute("href")?.trim()
    if (!title || !href || href.startsWith("#")) continue
    const target = new URL(href, finalUrl)
    if (target.protocol !== "https:") continue
    const link = target.href
    entries.set(link, { guid: link, title, link, pubDate: new Date() })
  }
  if (!entries.size) throw new Error("No announcement links found")
  return [...entries.values()]
}
```

`finalUrl` 让相对路径按重定向后的页面解析。`Map` 处理同一页中重复出现的链接，稳定的 `guid` 负责下一次抓取时识别同一条公告。若目标站点以编号区分文章，优先使用带站点前缀的永久编号。

## 验证规则再加定时任务

把真实列表地址接到本机 `/admin/parse/` 后。确认 `collectorId` 为 `announcements`，示例片段应得到一条标题为 Release 42 的记录，链接以 `/posts/42` 结尾。再用重复链接和空列表各测一次。空列表报错可以及时发现选择器失效。

只在验证通过后[配置信源](/zh-CN/blog/rssany-collector-and-source-setup)。要抓取详情页，请先确认[正文是否可被提取](/zh-CN/blog/full-text-rss)。
