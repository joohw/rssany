---
title: How often should an RSS collector refresh? Set intervals and cron schedules
description: Choose a polling interval from the publication rate and the number of entries the source retains.
date: 2026-08-10
---

A page showing 30 stories can lose half its submissions between hourly checks if 60 arrive in a busy hour. A weekly digest at the other extreme rarely warrants a browser visit every minute.

## Intervals and fixed times

These entries illustrate two schedules in `sources`. Edit an existing entry if the address is already configured.

```json
[
  { "ref": "https://news.ycombinator.com/newest", "refresh": "10min" },
  { "ref": "https://rss.arxiv.org/rss/cs.AI", "cron": "0 9 * * 1-5" }
]
```

The first runs on ten-minute clock boundaries. The second runs at 9 a.m. on weekdays in the service’s time zone. A `cron` expression takes precedence over `refresh`. Remove the expression to resume interval scheduling. Use `5 * * * *` to spread work five minutes past each hour.

## Measure the interval

1. Record the first and last titles across two pulls. If the lists do not overlap at all, test a shorter interval.
2. Inspect `/api/scheduler/stats` locally. Stagger slow browser jobs if a queue keeps building.
3. Compare `/api/sources/pull-status` with the last refresh in your reader. Each has its own clock.

A sleeping laptop cannot collect updates. When it wakes, a faster reader refresh cannot recover entries that already rolled off the upstream list. For completed jobs without new stories, [trace a pull to storage](/en/blog/rss-not-updating).
