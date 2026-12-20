# Local MCP

RssAny exposes one JSON-RPC MCP server over modern Streamable HTTP and legacy HTTP/SSE. For client installation, read [installation.md](installation.md).

## Discovery and transport

- Streamable HTTP: `POST http://127.0.0.1:18473/mcp` (preferred)
- Discovery: `GET http://127.0.0.1:18473/mcp`
- Legacy SSE session: `GET http://127.0.0.1:18473/mcp/sse`
- Client messages: the SSE `endpoint` event supplies `/mcp/messages?sessionId=...`
- Server name: `rssany-local`

Configure a modern URL-based MCP client with the Streamable HTTP endpoint:

```json
{
  "mcpServers": {
    "rssany": {
      "url": "http://127.0.0.1:18473/mcp"
    }
  }
}
```

Use `/mcp/sse` only when a client explicitly requests the legacy SSE transport. It must follow the SSE `endpoint` event to `/mcp/messages?sessionId=...`. Verify `GET /mcp` first when setup fails.

## Access policy

Real HTTP requests are accepted only from loopback by default. `RSSANY_MCP_ALLOW_REMOTE=1` permits remote access, including mutation tools; enable it only with explicit user approval and appropriate network controls.

## Tools

### Read-only

- `list_sources {}`: configured sources and schedule metadata.
- `query_items { q?, source_url?, tags?, author?, since?, until?, limit?, offset? }`: indexed search; limit 1-200.
- `get_item { id }`: one item including full content.
- `get_source_stats {}`: item counts and latest timestamps grouped by source.
- `query_logs { level?, category?, since?, until?, limit?, offset? }`: runtime logs in reverse chronological order; limit 1-200.
- `list_webhooks {}` returns delivery status, `hasToken`, and ordered endpoints with a one-based `target` and `origin`. Paths, query strings, and bearer tokens stay private.
- `list_collectors {}`: loaded user collectors.
- `read_collector { id }`: complete effective collector source.

### Mutating

- `set_webhooks { urls, token? }` replaces all delivery endpoints. Use only the complete URLs the user intends to receive future item batches. Passing `urls: []` disables delivery and clears the token.
- `write_collector { id, content }`: create/update a collector, reload immediately, validate, and roll back on failure. Maximum source size is 2 MiB.
- `delete_collector { id }`: delete a user collector. Require explicit authorization.

## Agent query workflow

1. Call `list_sources` when the source ref is unknown.
2. Call `query_items` with the narrowest useful filters.
3. Call `get_item` only for selected records that need full content.
4. Verify consequential claims against the original item link.
5. Read a collector before editing it. Preserve unrelated user code and use `write_collector` only after validating the full replacement source.

## Configure and troubleshoot webhook delivery

1. Call `list_webhooks` to inspect the current destinations. Never reconstruct a complete URL from its origin.
2. To replace the entire list, call `set_webhooks` with, for example, `{"urls":["https://example.com/hooks/rssany"]}`. Each URL receives a JSON POST containing `{sourceRef, items}` after a crawl. Saving sends no test request. Verify the returned origins and token status.
3. A bearer token is shared by all endpoints. Adding or replacing a URL clears the previous token unless a new one is supplied. Removing a subset or reordering preserves it. Prefer entering secrets in **设置 → Webhook 投递** at `/admin/deliver`.
4. **发送测试条目** sends one sample to each displayed URL, even before saving. This can trigger real workflows. Check for HTTP 2xx and a batch with `sourceRef` set to `rssany-deliver-test` on the receiver.
5. To investigate a missing batch after a crawl, call `query_logs` with these arguments.

```json
{ "category": "deliver", "level": "warn", "limit": 10 }
```

Parse each log's `payload` JSON string. Check `sourceRef`, `err` and the one-based `target` number in the saved URL list at the time of delivery. Avoid displaying secrets. An empty log only means no matching warnings were found. Check the receiver for successful deliveries. Manual test results appear directly in the settings page.
