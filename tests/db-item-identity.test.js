import { execFile } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { expect, it } from "vitest";

const run = promisify(execFile);

async function withDb(script) {
  const dir = await mkdtemp(join(tmpdir(), "rssany-item-identity-test-"));
  try {
    await run(process.execPath, ["--import", "tsx", "--input-type=module", "--eval", script], {
      cwd: new URL("..", import.meta.url),
      env: { ...process.env, RSSANY_USER_DIR: dir, LOG_TO_DB: "false" },
    });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

it("keeps independent records for reused GUIDs and retries unfinished processing by canonical ID", async () => {
  await withDb(`
    import assert from "node:assert/strict";
    import { getItemById, upsertItems, updateItemContent } from "./app/db/index.ts";
    const a = { guid: "42", link: "https://example.org/a", sourceRef: "https://example.org/feed", summary: "A" };
    const b = { guid: "42", link: "https://example.net/b", sourceRef: "https://example.net/feed", summary: "B longer than A" };
    const first = await upsertItems([a, b]);
    const [aId, bId] = first.itemIds;
    assert.equal(aId, "42");
    assert.notEqual(aId, bId);
    assert.equal(first.newCount, 2);
    assert.deepEqual([...first.pipelinePendingIds], [aId, bId]);
    assert.equal((await getItemById(aId)).summary, "A");
    assert.equal((await getItemById(bId)).summary, "B longer than A");
    await updateItemContent({ ...b, content: "Processed B" }, bId);
    const retry = await upsertItems([a,b]);
    assert.deepEqual(retry.itemIds, [aId,bId]);
    assert.equal(retry.newCount, 0);
    assert.deepEqual([...retry.pipelinePendingIds], [aId]);
    assert.equal((await getItemById(aId)).content, null);
    assert.equal((await getItemById(bId)).content, "Processed B");
  `);
});

it("preserves shared URLs in both feeds, through backup and source removal", async () => {
  await withDb(`
    import assert from "node:assert/strict";
    import {
      deleteItemsBySourceUrl, getSourceStats, getItemById, queryItems, queryItemsBySource,
      upsertItems, updateItemContent
    } from "./app/db/index.ts";
    import { createItemsBackup, importItemsBackup } from "./app/backup/index.ts";
    const sourceA = "https://example.org/a";
    const sourceB = "https://example.org/b";
    const a = { guid: "original", link: "https://example.org/article", sourceRef: sourceA, title: "Fixture article" };
    const b = { ...a, guid: "duplicate", sourceRef: sourceB };
    await upsertItems([a]);
    await updateItemContent({ ...a, content: "ok" });
    assert.equal((await upsertItems([b])).newCount, 0);
    assert.equal((await queryItems({ sourceUrls: [sourceA, sourceB] })).total, 1);
    assert.equal((await queryItems({ sourceUrls: [sourceB] })).items[0]?.source_url, sourceB);
    assert.equal((await queryItems({ sourceUrl: sourceB, q: "Fixture" })).total, 1);
    assert.equal((await queryItemsBySource(sourceB))[0]?.source_url, sourceB);
    assert.equal((await getSourceStats()).filter((row) => row.count === 1).length, 2);
    const backup = await createItemsBackup();
    assert.deepEqual(backup.items[0]?.source_urls?.sort(), [sourceA,sourceB]);
    await importItemsBackup(backup, "replace");
    assert.equal((await queryItemsBySource(sourceA))[0]?.id, "original");
    assert.equal((await queryItemsBySource(sourceB))[0]?.id, "original");
    assert.equal(await deleteItemsBySourceUrl(sourceA), 1);
    assert.equal((await queryItemsBySource(sourceA)).length, 0);
    assert.equal((await getItemById("original"))?.source_url, sourceB);
    assert.equal(await deleteItemsBySourceUrl(sourceB), 1);
    assert.equal(await getItemById("original"), null);
  `);
});
