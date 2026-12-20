---
title: 把一周的 RSS 更新导出成 Markdown 阅读清单
description: 用 Node.js 读取本地订阅库，把最近七个自然日的公开文章导出为可勾选的 Markdown 链接。
date: 2026-11-30
---

周末整理笔记时，一张保留原文链接的待办清单通常就够用。下面的脚本只读取本机已订阅的条目，按 ID 去重并跳过非 HTTP(S) 链接。私密文章即使使用 HTTPS 也可能带有访问参数，分享前请逐条审阅。

## 生成文件

把代码保存成 `weekly.mjs`。在空目录里运行 `node weekly.mjs`。文件已存在时写入会停止，避免覆盖你手工勾选过的内容。

```js
import { writeFile } from "node:fs/promises"

const links = new Map()
for (let offset = 0; ; offset += 100) {
  const url = new URL("http://127.0.0.1:18473/api/items")
  url.search = new URLSearchParams({
    days: "7", subscribed: "1", limit: "100", offset: String(offset)
  })
  const response = await fetch(url)
  if (!response.ok) throw new Error("HTTP " + response.status)
  const { items, hasMore } = await response.json()
  for (const item of items) {
    if (!URL.canParse(item.url)) continue
    const link = new URL(item.url)
    if (!["http:", "https:"].includes(link.protocol)) continue
    const title = (item.title || link.host).replace(/[\[\]<>\r\n]/g, " ")
    links.set(item.id, "- [ ] [" + title + "](<" + link.href + ">)")
  }
  if (!hasMore) break
}
await writeFile("weekly.md", [...links.values()].join("\n"), { flag: "wx" })
console.log(links.size)
```

## 核对范围和条数

`days=7` 包含今天及之前六个自然日，按服务所在机器的日期计算。接口每页请求 100 条，直到 `hasMore` 为假。脚本记录数可能小于接口总数，因为过滤了邮件链接、无效网址和重复 ID。

如果只想导出一个专题，在 `URLSearchParams` 里加上 `q: "SQLite"`。要在每周复盘中保留不同版本，可以在运行前把上周的文件按日期归档。需要按信源加一段说明时，参阅[编辑周报流程](/zh-CN/blog/curate-feeds-for-content-pipeline)。
