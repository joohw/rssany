---
title: Send RSS updates to a webhook without duplicate notifications
description: Configure a complete callback URL and verify test requests, real deliveries and repeated batches separately.
date: 2026-11-02
---

Treat generated webhook URLs as secrets. This guide applies to builds with Webhook delivery in Settings. They send requests to the complete HTTP(S) URL you enter.

## Configure a receiver

Enter one full destination per line. In the configuration file use `deliver.url` for one destination or `deliver.urls` for several. A configured Bearer token is shared across destinations, so add only trusted receivers.

If your handler listens at `https://example.org/hooks/rss`, enter that exact URL. RssAny neither appends a path nor follows redirects. Here is a shortened production payload.

```json
{
  "sourceRef": "https://example.org/feed",
  "items": [
    { "guid": "post-42", "title": "Release 42", "link": "https://example.org/42" }
  ]
}
```

## Separate test events from real stories

Before sending a test item, have the receiver recognize `rssany-deliver-test` in `sourceRef` and record the test without triggering production notifications. Tests and production batches use the same URL. A 2xx status acknowledges receipt.

Pull one public source. Iterate through `items` and update records by `guid`, notifying only on first insertion. Replay a synthetic batch twice and expect a single new business record. Real batches can contain previously collected stories.

## When local articles never arrive

Compare `/api/logs?category=deliver&level=warn` with receiver timestamps and responses. Use the final URL for 3xx, check authentication for 401 and check the full path for 404. Confirm receipt in the destination logs even when no warning appears. To catch up, [query the JSON API](/en/blog/rss-to-json-api) for a bounded period.
