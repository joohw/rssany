---
title: RSS 不更新或返回空白，从任务记录查到阅读器
description: 一份按故障现象排列的排查清单，分开检查服务、调度、采集、入库和订阅条件。
date: 2026-09-14
---

先找一篇上游已经发布、阅读器里却缺失的文章，记下链接和发布时间。整个排查只追踪这一条。以下相对路径都在本机服务 `http://127.0.0.1:18473` 下打开。

## 从最便宜的检查开始

| 观察结果 | 下一步 |
| --- | --- |
| `/api/server-info` 无响应 | 执行 `rssany status`，核对端口、用户目录和启动日志 |
| 服务可用，信源列表里没有地址 | 检查当前实例的 `/api/sources`，核对完整 `ref` |
| 手动拉取有效，定时没有更新 | 对照 `/api/scheduler/stats` 与 `/api/sources/pull-status` |
| 任务成功，文章数不变 | 查看解析结果、重复 GUID 和过滤步骤 |
| 能查到记录，XML 里没有 | 移除日期、关键词和标签条件后逐个加回 |

## 如何追踪一次手动拉取

在本机的 HTTP 客户端中向 `POST /api/tasks` 提交下列 JSON，替换为自己的公开测试源。手动任务会真实抓取和入库，也可能触发已配置的外部处理。

```json
{ "type": "source-pull", "ref": "https://techcrunch.com/feed/" }
```

把响应里的 `taskId` 代入 `GET /api/tasks/任务编号`。拿到编号只代表任务已提交。若执行失败，查看 `/api/logs?level=error&limit=20`。若执行成功但仍为空，也要看 `level=warn`，有些采集器会记录警告后返回空列表。

## 用文章标题做最后核对

用一个独特词查询 `/api/items?q=关键词`。如果结果里有目标文章，在 `/rss?limit=100` 中核对相同链接。两处都有时检查阅读器缓存和同步周期。两个地方都没有时，再检查[去重标识](/zh-CN/blog/rss-deduplication)和[浏览器采集环境](/zh-CN/blog/chrome-collector-troubleshooting)。
