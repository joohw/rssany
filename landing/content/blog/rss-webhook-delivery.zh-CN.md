---
title: RSS 更新如何推送到 Webhook？接收批次并避免重复通知
description: 用完整的回调地址接收 RssAny 文章，分别验证测试请求、正式投递和重复批次。
date: 2026-11-02
---

如果自动化平台为你生成了一条带随机路径的回调地址，请把它当作密钥保管。本文对应设置页提供「Webhook 投递」的版本，发送端会按原样请求你填写的完整 HTTP(S) 地址。

## 配置接收端

在「设置 → Webhook 投递」中每行填写一个接收地址。配置文件用 `deliver.url` 指定单个地址，或用 `deliver.urls` 存储多个地址。配置令牌时，所有目标都会收到同一个 Bearer 令牌。只添加你信任的接收端。

例如希望接收器在 `https://example.org/hooks/rss` 处理文章，就填写这个完整地址。服务不会追加路径，也不会跟随重定向。下面是一份精简的正式请求体。

```json
{
  "sourceRef": "https://example.org/feed",
  "items": [
    { "guid": "post-42", "title": "Release 42", "link": "https://example.org/42" }
  ]
}
```

## 把测试请求和真实文章分开

点击「发送测试条目」前，先让接收器识别 `sourceRef` 为 `rssany-deliver-test` 的请求，只记录测试结果，避免触发生产通知。测试与正式投递使用同一接收地址。接收器返回 HTTP 2xx 即表示成功。

再拉取一个公开信源。接收端逐条遍历 `items`，按 `guid` 更新本地记录，只在首次出现时发送通知。用同一份模拟负载测试两次，业务侧应只有一条新增记录。正式批次可能包含以前采集过的条目。

## 本地有文章，下游却没收到

查看 `/api/logs?category=deliver&level=warn`，对照接收器的时间和状态码。3xx 要换成最终地址，401 要核对令牌，404 要核对完整路径。没有告警时仍要检查接收方记录。需要补取数据时，可用 [JSON 查询](/zh-CN/blog/rss-to-json-api)按时间读取。
