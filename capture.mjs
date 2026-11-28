// 用 Chrome DevTools Protocol 逐帧截图，再交给 ffmpeg 合成视频。
// 用法: node capture.mjs <fps> <outDir>
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CHROME =
  process.env.HOME +
  "/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell";

const fps = Number(process.argv[2] || 60);
const outDir = path.resolve(process.argv[3] || path.join(__dirname, "frames"));
const W = 1080, H = 1080, DUR = 3000;
const total = Math.round((DUR / 1000) * fps); // 精确 3.000s

fs.mkdirSync(outDir, { recursive: true });
for (const f of fs.readdirSync(outDir)) if (f.endsWith(".png")) fs.unlinkSync(path.join(outDir, f));

const port = 9333;
const chrome = spawn(CHROME, [
  "--headless",
  `--remote-debugging-port=${port}`,
  "--remote-allow-origins=*",
  `--window-size=${W},${H}`,
  "--force-device-scale-factor=1",
  "--hide-scrollbars",
  "--disable-gpu",
  "--no-first-run",
  "--no-default-browser-check",
  "--user-data-dir=" + path.join(outDir, ".profile"),
  "about:blank"
], { stdio: ["ignore", "pipe", "pipe"] });

let chromeErr = "";
chrome.stderr.on("data", (d) => { chromeErr += d.toString(); });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForDevtools() {
  for (let i = 0; i < 100; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (r.ok) return await r.json();
    } catch {}
    await sleep(100);
  }
  throw new Error("devtools 未就绪\n" + chromeErr);
}

await waitForDevtools();

const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const page = targets.find((t) => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => {
  ws.addEventListener("open", res, { once: true });
  ws.addEventListener("error", rej, { once: true });
});

let msgId = 0;
const pending = new Map();
const events = new Map();

ws.addEventListener("message", (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
  } else if (msg.method) {
    const list = events.get(msg.method);
    if (list && list.length) list.shift()(msg.params);
  }
});

function send(method, params = {}) {
  const id = ++msgId;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}

function once(method) {
  return new Promise((resolve) => {
    if (!events.has(method)) events.set(method, []);
    events.get(method).push(resolve);
  });
}

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", {
  width: W, height: H, deviceScaleFactor: 1, mobile: false
});

const url = "file://" + encodeURI(path.join(__dirname, "shuffle-demo.html")) + "?t=0&still=1";
const loaded = once("Page.loadEventFired");
await send("Page.navigate", { url });
await loaded;
await sleep(200);
await send("Runtime.evaluate", { expression: "window.__ready", awaitPromise: true, returnByValue: true });

const t0 = Date.now();
for (let f = 0; f < total; f++) {
  const t = Math.min(DUR, (f / fps) * 1000);
  await send("Runtime.evaluate", { expression: `window.__frame(${t})` });
  const shot = await send("Page.captureScreenshot", {
    format: "png",
    fromSurface: true,
    captureBeyondViewport: false
  });
  fs.writeFileSync(path.join(outDir, `f${String(f).padStart(5, "0")}.png`), Buffer.from(shot.data, "base64"));
  if (f % 20 === 0) process.stdout.write(`\r${f + 1}/${total}`);
}

const rects = await send("Runtime.evaluate", {
  expression: "JSON.stringify(window.__cardRects())",
  returnByValue: true
});
fs.writeFileSync(path.join(outDir, "rects.json"), rects.result.value);

console.log(`\n完成 ${total} 帧，用时 ${((Date.now() - t0) / 1000).toFixed(1)}s`);
ws.close();
chrome.kill("SIGTERM");
