import { chmod, copyFile, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { describe, expect, it } from "vitest";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));
const binPath = join(repoRoot, "bin", "rssany.js");

function runNode(args, env) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, args, {
      cwd: repoRoot,
      env: { ...process.env, ...env },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("close", (code) => resolve({ code, stdout, stderr }));
  });
}

async function runFailedUpdate({ noRestart = false, canRestore = true } = {}) {
  const dir = await mkdtemp(join(tmpdir(), "rssany-update-failure-"));
  const userDir = join(dir, "user");
  const pidFile = join(userDir, "rssany.pid");
  const fakeNpm = join(dir, process.platform === "win32" ? "fake-npm.cmd" : "fake-npm");
  let original;
  try {
    const probe = createServer();
    await new Promise((resolve, reject) => {
      probe.once("error", reject);
      probe.listen(0, "127.0.0.1", resolve);
    });
    const { port } = probe.address();
    await new Promise((resolve, reject) => probe.close((error) => error ? reject(error) : resolve()));
    await Promise.all(["bin", "dist", "scripts", "user", "node_modules"].map((subdir) => mkdir(join(dir, subdir))));
    const fixtureBin = join(dir, "bin", "rssany.js");
    await Promise.all([
      copyFile(binPath, fixtureBin),
      copyFile(join(repoRoot, "scripts", "user-dir.mjs"), join(dir, "scripts", "user-dir.mjs")),
      writeFile(join(dir, "package.json"), JSON.stringify({ type: "module" })),
      symlink(join(repoRoot, "node_modules", "dotenv"), join(dir, "node_modules", "dotenv"), process.platform === "win32" ? "junction" : "dir"),
      writeFile(fakeNpm, process.platform === "win32" ? "@echo off\r\nexit /b 42\r\n" : "#!/bin/sh\nexit 42\n"),
    ]);
    if (process.platform !== "win32") await chmod(fakeNpm, 0o755);
    if (canRestore) {
      await writeFile(join(dir, "dist", "index.js"), `
        import http from 'node:http';
        const port = Number(process.env.PORT);
        http.createServer((_req, response) => {
          response.setHeader("Content-Type", "application/json");
          response.end(JSON.stringify({ port, pid: process.pid }));
        }).listen(port, '127.0.0.1');
      `);
    }
    original = spawn(process.execPath, ["-e", "setInterval(()=>{},1000)"], { stdio: "ignore" });
    await once(original, "spawn");
    await writeFile(pidFile, `${original.pid}\n`);
    const env = { RSSANY_USER_DIR: userDir, RSSANY_UPDATE_NPM_CMD: fakeNpm, PORT: String(port) };
    const result = await runNode([fixtureBin, "update", ...(noRestart ? ["--no-restart"] : [])], env);
    const status = await runNode([fixtureBin, "status"], env);
    return { result, status, oldPid: original.pid, newPid: Number(await readFile(pidFile, "utf-8").catch(() => "")) };
  } finally {
    try { original?.kill(); } catch {}
    const restored = Number(await readFile(pidFile, "utf-8").catch(() => ""));
    if (restored > 0 && restored !== original?.pid) {
      try { process.kill(restored); } catch {}
    }
    await rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
}

describe("rssany update", () => {
  it("installs the latest npm package and does not restart when no pid is running", async () => {
    const dir = await mkdtemp(join(tmpdir(), "rssany-update-test-"));
    const fakeNpm = join(dir, process.platform === "win32" ? "fake-npm.cmd" : "fake-npm");
    const logPath = join(dir, "npm-args.txt");
    if (process.platform === "win32") {
      await writeFile(fakeNpm, ["@echo off", "echo %* > \"" + logPath + "\""].join("\n") + "\n", "utf-8");
    } else {
      await writeFile(fakeNpm, ["#!/bin/sh", "printf '%s\n' \"" + String.fromCharCode(36) + "*\" > '" + logPath + "'"].join("\n") + "\n", "utf-8");
      await chmod(fakeNpm, 0o755);
    }

    const result = await runNode([binPath, "update"], {
      RSSANY_USER_DIR: dir,
      RSSANY_UPDATE_NPM_CMD: fakeNpm,
    });

    expect(result.code).toBe(0);
    await expect(readFile(logPath, "utf-8")).resolves.toContain("install -g rssany@latest");
    expect(result.stdout).toContain("RssAny 更新完成");
    expect(result.stdout).not.toContain("重新启动");
  });

  it("waits for the managed process to exit before installing", async () => {
    const dir = await mkdtemp(join(tmpdir(), "rssany-update-wait-test-"));
    const fakeNpm = join(dir, process.platform === "win32" ? "fake-npm.cmd" : "fake-npm");
    const fakeNpmScript = process.platform === "win32" ? join(dir, "fake-npm.cjs") : fakeNpm;
    const statePath = join(dir, "process-state.txt");
    const managed = spawn(process.execPath, [
      "-e",
      "process.on('SIGTERM',()=>setTimeout(()=>process.exit(0),300));setInterval(()=>{},1000)",
    ], { stdio: "ignore" });
    await new Promise((resolve) => setTimeout(resolve, 100));
    await writeFile(join(dir, "rssany.pid"), `${managed.pid}\n`, "utf-8");
    await writeFile(
      fakeNpmScript,
      [
        "#!/usr/bin/env node",
        "const { writeFileSync } = require('node:fs');",
        `try { process.kill(${managed.pid}, 0); writeFileSync(${JSON.stringify(statePath)}, 'running'); }`,
        `catch { writeFileSync(${JSON.stringify(statePath)}, 'stopped'); }`,
      ].join("\n") + "\n",
      "utf-8",
    );
    if (process.platform === "win32") {
      await writeFile(fakeNpm, `@echo off\r\n"${process.execPath}" "${fakeNpmScript}" %*\r\n`, "utf-8");
    } else {
      await chmod(fakeNpm, 0o755);
    }

    const result = await runNode([binPath, "update", "--no-restart"], {
      RSSANY_USER_DIR: dir,
      RSSANY_UPDATE_NPM_CMD: fakeNpm,
    });

    expect(result.code).toBe(0);
    await expect(readFile(statePath, "utf-8")).resolves.toBe("stopped");
    expect(result.stdout).toContain(`RssAny 已停止 (pid ${managed.pid})`);
    expect(result.stdout).toContain("RssAny 更新完成");
  });

  it("restores the running service but keeps npm failure as the update result", async () => {
    const { result, status, oldPid, newPid } = await runFailedUpdate();

    expect(result.code).toBe(1);
    expect(result.stderr).toContain("退出码 42");
    expect(result.stderr).toContain("正在尝试恢复服务");
    expect(result.stdout).not.toContain("更新完成");
    expect(newPid).toBeGreaterThan(0);
    expect(newPid).not.toBe(oldPid);
    expect(status.stdout).toContain(`RssAny: 运行中 (pid ${newPid})`);
  });

  it("reports both errors when npm and service restoration fail", async () => {
    const { result, status } = await runFailedUpdate({ canRestore: false });

    expect(result.code).toBe(1);
    expect(result.stderr).toContain("退出码 42");
    expect(result.stderr).toContain("RssAny 启动失败: 未找到 dist/index.js");
    expect(status.stdout).toContain("RssAny: 未运行");
  });

  it("honors --no-restart even if npm fails", async () => {
    const { result, status } = await runFailedUpdate({ noRestart: true });

    expect(result.code).toBe(1);
    expect(result.stderr).toContain("退出码 42");
    expect(result.stderr).not.toContain("正在尝试恢复服务");
    expect(status.stdout).toContain("RssAny: 未运行");
  });
});
