---
title: Refresh a local RSS dashboard with server-sent events
description: Listen on /api/events, load content from /api/feed and recover the latest view after a reconnect.
date: 2026-11-09
---

A dashboard that polls every few seconds transfers the same list even on quiet days. RssAny can signal new records as they arrive. The event identifies the source and count, while the query API provides the articles.

## Inspect one event

Run `curl -N http://127.0.0.1:18473/api/events` on the host. Expect a `connected` message and named `ping` heartbeats. A pull that inserts articles can produce a message like this.

```json
{ "type": "feed:updated", "sourceUrl": "https://example.org/feed", "newCount": 2 }
```

## Connect a same-origin view

This example runs on a local page served from the RssAny origin. Initial connections and reconnections both receive `connected`. Reloading the latest page refreshes the view after a short interruption.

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

The named `ping` events do not go through this `onmessage` handler. Call `stream.close()` when the component unmounts. Keep raw events containing private source references out of public views.

## Recover a longer gap

If more than 20 articles arrived offline, reading one page only restores the dashboard. An archive needs [paginated time-range queries](/en/blog/rss-to-json-api) and ID-based reconciliation. For server-to-server content delivery, consider a [webhook](/en/blog/rss-webhook-delivery).
