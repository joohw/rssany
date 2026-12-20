---
title: RssAny 信源配置实战，如何用 config.json 添加 RSS 和网页
description: 一份可核对的 sources 示例，解释 ref、refresh 和分组如何工作，以及为什么填了地址却没有文章。
date: 2026-07-20
---

添加信源前，先看「信源」列表里是否已有同一地址。RssAny 的默认配置带有一些示例订阅。直接调整已有信源的分组与周期，可以避免重复调度。

## 找到当前实例的配置

日常操作可以直接用 Web 界面保存。需要批量编辑时，全局 npm 安装的默认目录是 `npm prefix -g` 输出目录下的 `var/rssany`，源码开发默认在仓库的 `.rssany`。如果启动时指定过 `--user-dir`，请以指定目录为准。

先备份 `config.json`。下面展示其中的 `sources` 段，合并数组里的记录，保留其他信源、模型和管线设置。手工编辑文件前停止对应实例，保存后重新启动，让进程加载新配置。

```json
{
  "sources": [
    {
      "ref": "https://techcrunch.com/feed/",
      "label": "TechCrunch",
      "group": ["科技", "媒体"],
      "refresh": "1h"
    },
    {
      "ref": "https://news.ycombinator.com/newest",
      "label": "HN 最新投稿",
      "group": ["科技", "社区"],
      "refresh": "10min"
    }
  ]
}
```

## 哪些字段决定抓取结果

- `ref` 是采集器匹配和查询使用的信源标识。`label` 只负责显示，改名不会切换订阅目标。
- `group` 是从父级到子级的路径。示例里的两个来源都在「科技」下。分组和文章标签分别管理。
- `refresh` 使用 `10min`、`1h` 或 `1day` 这样的值。已有 `cron` 时先检查它，调度会优先采用该表达式。
- 通常可以省略 `type`。需要显式指定时，可选 `web`、`rss` 或 `email`。网站采集器依据地址匹配规则工作。

## 确认配置已生效

在本机访问 `http://127.0.0.1:18473/api/sources/groups` 检查分组树，再从界面拉取一个信源。打开 `/api/feed?limit=5`，查看 `sources` 中的名称和 `items` 里的 `sub_title`。前者存在但后者为空时，继续查[抓取与入库日志](/zh-CN/blog/rss-not-updating)。

如果希望每天固定时间更新，参阅[刷新周期与定时任务](/zh-CN/blog/schedule-rss-updates)。
