---
title: 用 SSE 监听 RSS 更新，让本地看板自动刷新
description: 通过 /api/events 接收更新信号，再从 /api/feed 取回文章，处理首次加载、断线重连和重复记录。
date: 2026-11-09
---

看板每隔几秒请求一次文章列表，即使半天没有新稿也在重复传输。RssAny 可以在有新增条目时发出事件。事件只带信源与数量，正文仍从查询接口读取。

## 观察一次事件

在本机终端执行 `curl -N http://127.0.0.1:18473/api/events`。先看到 `connected`，随后会有名为 `ping` 的心跳。当拉取产生新记录时，普通消息可能如下。

```json
{ "type": "feed:updated", "sourceUrl": "https://example.org/feed", "newCount": 2 }
```

## 在同源页面接入

下面的代码适合由 RssAny 同源提供的本地页面。打开连接和恢复连接时都会收到 `connected`。通过重新读取最新一页，可补上短暂离线期间的变化。

```js
const stream = new EventSource("/api/events")
let revision = 0
stream.onmessage = async ({ data }) => {
  const event = JSON.parse(data)
  if (!["connected", "feed:updated"].includes(event.type)) return
  const current = ++revision
  const response = await fetch("/api/feed?limit=20")
  if (!response.ok) throw new Error("HTTP " + response.status)
  const { items } = await response.json()
  if (current === revision) console.table(items.map(({ id, title }) => ({ id, title })))
}
```

`ping` 是具名事件，不进入这里的 `onmessage`。离开页面或卸载组件时调用 `stream.close()`。不要将包含私密信源的原始事件直接转发给访客。

## 什么时候需要额外同步

如果断线期间可能新增超过 20 条记录，重读首页只能恢复当前视图。做归档时，需要按时间段[分页读取 JSON](/zh-CN/blog/rss-to-json-api)并按条目 ID 合并。对需要服务端主动发送文章的场景，可选择 [Webhook](/zh-CN/blog/rss-webhook-delivery)。
