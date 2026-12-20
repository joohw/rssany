---
title: Turn email newsletters into a private RSS feed with IMAP
description: Route newsletters to a dedicated folder, limit each fetch and verify the result in a local reader.
date: 2026-08-03
---

Create a folder called `Newsletters` in your mailbox. Add a rule that moves selected newsletters there and place one recognizable test message in the folder. Note its subject. This isolates the test from receipts and personal mail.

## Check where data can go

An IMAP source `ref` includes credentials. Configuration, backups, API responses and outbound delivery can carry that value. Use a dedicated mailbox and a revocable app password. Disable unrelated delivery and external model processing during the test. Keep real connection strings out of cloud readers and support tickets.

## Build the address

Add a source locally using the pattern below. Replace the sample account, app password and host with the values supplied by your email provider.

```text
imaps://reader%40example.org:APP_PASSWORD@imap.example.org:993/Newsletters?limit=5
```

- `imaps` selects an encrypted connection. Encode the account’s `@` as `%40`. Encode the username, password and folder separately, preserving the URL separators.
- An omitted folder selects `INBOX`. Check the IMAP path if your mail app uses a different display name.
- `limit=5` reads the newest five messages. The default window is 30. If more mail arrives between pulls than the window holds, earlier arrivals can be missed.

## Check both the message and the feed

Pull the source and find the test subject locally. The collector prefers the HTML body. A message can have an `imap://` link that a web browser cannot open, so verify the body in the item itself.

On an instance containing only the test subscription, add `http://127.0.0.1:18473/rss?subscribed=1&limit=10` to a local reader. That URL combines all configured sources. For a mixed collection, [filter by keyword or tag](/en/blog/merge-filter-rss-feeds) and keep the credential-bearing IMAP address out of the reader’s URL.

For missing messages, check the folder, fetch window, authentication and [pull logs](/en/blog/rss-not-updating).
