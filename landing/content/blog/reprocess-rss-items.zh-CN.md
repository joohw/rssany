---
title: 新加的流水线为什么没处理旧文章？按 ID 或信源重跑
description: 用本机 API 为历史文章补标签、补译文，限制处理范围，并通过任务状态核对结果。
date: 2026-10-26
---

普通拉取只对本次新写入的条目执行流水线。强制抓取让采集器再读一次上游，已存在的 GUID 仍然属于旧文章。要处理存量记录，可以直接从数据库选取一批重跑。

## 先验证一条

在本机用 `GET /api/items?limit=5` 找到目标文章的 `id`。再用 `GET /api/pipeline` 核对步骤。下面的示例假设已经安装了[规则打标签步骤](/zh-CN/blog/custom-rss-pipeline)。将占位值替换成真实 ID，使用 JSON 请求体向 `POST /api/pipeline/run` 提交。

```json
{ "itemIds": ["YOUR_ITEM_ID"], "stepIds": ["sqlite-tag"] }
```

响应状态 `202` 表示任务入队。用返回的任务编号查询 `GET /api/tasks/任务编号`。任务结束后重新读文章，核对预期标签。先备份数据，尤其要避免误选会返回 `null` 的过滤步骤，它们可能删除已保存的文章。

## 再按信源扩大范围

同一接口也接受下面这种请求。`sourceRef` 和 `itemIds` 只能选一种。指定时间边界，先用小批量估算耗时和模型费用。

```json
{
  "sourceRef": "https://techcrunch.com/feed/",
  "since": "2026-10-01T00:00:00Z",
  "until": "2026-10-08T00:00:00Z",
  "limit": 10,
  "stepIds": ["sqlite-tag"]
}
```

看结果中的 `selected`、`processed`、`updated`、`dropped` 和 `missing`。选中数为零时，检查信源地址和时间。执行了却看不到变化时，核对该步骤自己的跳过条件，例如已有中文译文的文章不会被内置翻译器再次翻译。
