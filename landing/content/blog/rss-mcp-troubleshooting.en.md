---
title: Troubleshoot an RSS MCP connection, from port checks to tool discovery
description: Separate refused connections, HTTP 403, hanging requests and an empty tool list with three local checks.
date: 2026-12-14
---

The [MCP guide](/en/mcp) is a web page. Your client needs the server running on your computer. Pointing it at the public guide returns HTML instead of an MCP session.

## Check two addresses

Open these on the same machine as the client. Replace `18473` if you configured another port.

```text
http://127.0.0.1:18473/api/server-info
http://127.0.0.1:18473/mcp
```

The first should return port and process details. The second should identify `rssany-local` and include `streamableHttp`. If only the second returns 404, check that the instance and installed version support MCP.

## Match the symptom

| Symptom | Check |
| --- | --- |
| Connection refused | Run `rssany status` and verify the process and port. |
| HTTP 403 | The service defaults to local access. A remote container or cloud client has its own network environment. |
| Request hangs | Use `/mcp` for Streamable HTTP and `/mcp/sse` for a legacy SSE client. |
| Connected but no tools | Restart the existing client session and inspect tool discovery. |

## Inspect the tools directly

Use a local HTTP client to POST the following JSON to `/mcp`. This request lists definitions only. Check `result.tools` for `list_sources`, `query_items` and `get_item`.

```json
{ "jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": {} }
```

If tools appear but no stories match, check whether the source has stored items and widen the time window. Keep local access controls in place. Then [build a briefing with MCP](/en/blog/rss-mcp-daily-briefing).
