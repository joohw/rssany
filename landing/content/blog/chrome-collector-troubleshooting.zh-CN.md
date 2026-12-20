---
title: 浏览器能打开网页，为什么自动采集失败？
description: 对照有头和无头浏览器，区分登录状态、加载时机、Chrome 配置目录和代理问题。
date: 2026-11-16
---

日常浏览器里能看到文章，只能说明那个浏览器有正确的会话和网络条件。RssAny 使用自己的浏览器数据目录。排查时固定同一个列表地址，每次只改变一个变量。

## 对照同一张列表

下面用公开的 Hacker News 列表演示。第一条默认打开可见浏览器，第二条使用无头模式。对比两次的 `collectorId`、`items` 和 `effectiveProxy`。

```text
http://127.0.0.1:18473/admin/parse/https://news.ycombinator.com/newest
http://127.0.0.1:18473/admin/parse/https://news.ycombinator.com/newest?headless=1
```

若两次都得到空列表，先核对地址与采集器匹配规则。若可见窗口显示了文章，但解析结果为空，观察标题链接什么时候出现。对于自己维护的采集器，可以在 `ctx.fetchHtml` 中用 `waitForSelector` 等待具体元素，减少任意延时。

## 检查实例自己的环境

- **需要登录**。对声明了认证流程的站点，从采集器管理页检查登录，在该实例打开的窗口中完成授权。不要把 Cookie 写进采集器。
- **找不到 Chrome**。确认运行服务的用户可以访问浏览器可执行文件，再检查 `CHROME_PATH` 或 `CHROMIUM_PATH`。
- **配置目录被占用**。核对是否有另一个实例使用相同的 `CACHE_DIR`。给并行实例分开缓存目录，保留现有浏览器数据。
- **只有部分信源超时**。检查信源的 `proxyMode`，其中 `none` 表示直连，`default` 使用已配置的默认代理，`custom` 使用单独指定的代理。

最后重试一次手动拉取，按[任务排错清单](/zh-CN/blog/rss-not-updating)确认条目已经保存。
