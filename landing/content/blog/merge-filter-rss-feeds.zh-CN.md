---
title: 如何合并多个 RSS 源，按关键词和标签拆成专题订阅
description: 同一批订阅可以生成总览、关键词追踪和标签专栏。用查询参数调整结果，保留原有信源和抓取周期。
date: 2026-08-17
---

假如你订阅了技术媒体、博客和研究论文，希望日常只看与 SQLite 有关的更新。可以在已有文章库上建立多个 RSS 地址，让阅读器分别订阅。每个地址查询同一批记录，不需要给每个主题重新添加上游信源。

## 先建一条总览

```text
http://127.0.0.1:18473/rss?subscribed=1&limit=50&title=Inbox
```

`subscribed=1` 把范围限制在当前配置的信源。省略这个条件时，历史库中已取消订阅的来源也可能出现。`title` 决定阅读器看到的频道名，`limit` 控制一次输出数量，最多 200 条。

## 关键词和标签分别适合什么

想发现正文里提到某项技术的新文章，用 `search`。下面查询最近七个自然日的内容。

```text
http://127.0.0.1:18473/rss?subscribed=1&search=SQLite&days=7&title=SQLite
```

想查看已经归类的文章，用 `tags`。例如库中已有 `database` 和 `storage` 两个标签，以下地址可以选出匹配其中任一标签的记录。

```text
http://127.0.0.1:18473/rss?subscribed=1&tags=database,storage&title=Data
```

分组属于信源，标签属于文章。把信源放入「数据库」文件夹，并不会自动给历史文章打上 `database` 标签。要按一个具体来源筛选，改用 `ref` 并对它的值进行 URL 编码。

## 结果太少时逐个撤掉条件

先在 `/api/items?q=SQLite&limit=5` 确认库里确实有相关内容。再依次添加 `subscribed=1`、`days=7` 和标签条件，观察 `total` 在哪一步变成零。查到原因后再把最终地址放到阅读器，避免反复刷新上游网站。

还没有标签时，可以先配置[自动标注和翻译](/zh-CN/blog/translate-rss-to-chinese)。需要让脚本读取同批条目时，用 [JSON API](/zh-CN/blog/rss-to-json-api)。
