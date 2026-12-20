---
title: 没有 RSS 的网站怎么订阅？把网页列表转成 RSS
description: 用 Hacker News 最新列表跑通一次抓取，检查标题和原文链接，再生成阅读器可以长期订阅的地址。
date: 2026-07-27
---

先找到会不断出现新链接的页面。以 Hacker News 为例，`/newest` 是按时间排列的投稿列表，`/item?id=…` 是一条讨论。把讨论页交给列表采集器，很难得到预期的更新。

## 先验证列表能不能读

启动 RssAny，在同一台电脑的浏览器里打开下面的地址。这里的第二个 `https://` 是要采集的网站，保留它。

```text
http://127.0.0.1:18473/admin/parse/https://news.ycombinator.com/newest?headless=1
```

默认采集器包含 `hacker-news-newest`。检查返回的 `collectorId`，再从 `items` 中挑三条，与网站上看到的标题和目标链接逐一比对。这个采集器读取投稿列表，摘要可能包含分数和评论数，不会逐篇下载外链正文。

## 选一种更新方式

**临时试读**可以直接把列表地址接在 `/rss/` 后面。访问时会走抓取流程。浏览器看到 XML 源码也正常，先在其中找 `<item>`。

```text
http://127.0.0.1:18473/rss/https://news.ycombinator.com/newest
```

**长期订阅**时，在「信源」里添加 `https://news.ycombinator.com/newest`，设置刷新周期并手动拉取一次。把下面的查询地址交给同机阅读器，它会读本地已保存的记录。这里用 URL 编码把整条信源地址放进 `ref`。

```text
http://127.0.0.1:18473/rss?ref=https%3A%2F%2Fnews.ycombinator.com%2Fnewest&limit=30
```

## 换成自己关心的站点

替换列表页后重新检查解析结果。若 `mode` 是 `generic`，只说明这次使用了通用解析。检查它是否把广告、导航栏或置顶链接当成文章。列表需要登录时，请只在有访问权限的本机浏览器中操作。

同一站点不同栏目可能适用不同规则。新页面能读出标题但始终没有正文时，按[全文提取排查步骤](/zh-CN/blog/full-text-rss)检查详情页。还没配置定时更新，可以先看[信源配置示例](/zh-CN/blog/rssany-collector-and-source-setup)。
