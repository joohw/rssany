---
title: 自托管 RSS 服务入门，从安装 RssAny 到订阅第一条 Feed
description: 用 Node.js 和 npm 启动本地服务，通过三个检查点判断服务、信源和阅读器是否各自正常。
date: 2026-07-13
---

准备一台能按时联网的电脑。下面按 RssAny 0.5.x 和 Node.js 22 的环境演示。先在终端运行 `node -v` 和 `npm -v`，确认两个命令都能执行。涉及浏览器采集的站点还需要本机可用的 Chrome 或 Chromium。

## 启动并确认服务可用

```bash
npm install -g rssany
rssany start
rssany status
```

启动后访问 `http://127.0.0.1:18473/api/server-info`。能读到 `port` 和 `pid`，说明 HTTP 服务已响应。若启动命令打印的是其他端口，后面的地址也要一起改。回到根地址完成首次初始化。

## 用已有 RSS 源做对照

在「信源」里查找 `https://techcrunch.com/feed/`，没有时再添加。手动拉取后打开两个地址。

1. `http://127.0.0.1:18473/api/feed?limit=3` 返回 JSON。`sources` 是配置清单，`items` 是已采集的文章。
2. `http://127.0.0.1:18473/rss?subscribed=1&limit=20` 返回 RSS XML。找到一篇刚才看过的文章，再把这个地址添加到同机阅读器。

如果 XML 有内容，手机却无法订阅，先确认阅读器实际从哪里发起请求。手机上的 `127.0.0.1` 指向手机自身，云端阅读器也无法用该地址访问你的电脑。请将管理接口留在受控网络内。

## 确认数据会保留

记录 `npm prefix -g` 的结果。默认全局安装把数据放在该路径下的 `var/rssany`。通过 `rssany stop` 正常停止服务，再执行 `rssany start`，核对原来的信源和同一篇文章是否仍在。若使用自定义用户目录，每次启动、停止和查看状态都要指定相同目录。

下一步可以[订阅网页列表](/zh-CN/blog/website-to-rss)，也可以先[备份本地订阅库](/zh-CN/blog/rssany-backup-restore)。
