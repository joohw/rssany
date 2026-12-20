---
title: 如何订阅 arXiv 论文，只看与研究方向相关的更新
description: 从 cs.AI 学科源开始，把完整论文列表和关键词追踪分开，避免只靠标题挑选论文。
date: 2026-09-28
---

如果只想跟踪检索增强相关的论文，先保留完整学科源，再从本地建立窄一些的视图。这样下个月改研究方向时，仍能回查已保存的摘要。

## 确认学科源

在「信源」里查找 `https://rss.arxiv.org/rss/cs.AI`。默认配置中已有这条记录时，可以直接调整刷新周期。手动拉取一次，核对论文标题、摘要和指向原文的链接。不要把 PDF 下载地址填进信源栏。

## 建立两条可以对照的查询

第一条列出该源的最近记录，第二条只找包含 `retrieval` 的文章。用 % 编码传递完整上游地址，避免内外两层参数混在一起。

```text
http://127.0.0.1:18473/rss?ref=https%3A%2F%2Frss.arxiv.org%2Frss%2Fcs.AI&limit=50
http://127.0.0.1:18473/rss?ref=https%3A%2F%2Frss.arxiv.org%2Frss%2Fcs.AI&search=retrieval
```

先比较两条结果的标题。若相关论文常用 `RAG` 缩写，可以把第二条的搜索值改成 `retrieval%20OR%20RAG`。要对比两个词分别带来多少结果，在 `/api/items` 上使用 `q` 参数，观察 `total`。

## 保留样本，定期复核

每周从完整列表抽十篇，标注哪些应该入选。查漏掉的论文用了什么表达，再调整检索式。标题相似的版本保留论文链接和日期供复查。摘要里没有给出的实验细节，需要回原文核对。

有了候选集，可以[导出 Markdown 清单](/zh-CN/blog/rss-to-markdown)或[让助手生成带引用的简报](/zh-CN/blog/rss-mcp-daily-briefing)。
