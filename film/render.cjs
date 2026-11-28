// Renders the stage frame by frame: seek(t) → screenshot → ffmpeg. Deterministic, any range, any fps.
// node film/render.cjs --from 0 --to 6 --fps 30 --out film/out/hook.mp4 [--audio] [--stills 0.5,2.6,4.2]
const { chromium } = require("playwright");
const { spawn } = require("child_process");
const http = require("http"), fs = require("fs"), path = require("path");

const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > -1 ? process.argv[i + 1] : d; };
const FROM = +arg("from", 0), TO = +arg("to", 6), FPS = +arg("fps", 30), OUT = arg("out", "film/out/draft.mp4");
const STAGE = arg("stage", "stage.html");
const VW = +arg("w", 1920), VH = +arg("h", 1080);
const STILLS = arg("stills", "") ? arg("stills").split(",").map(Number) : null;
const ROOT = path.join(__dirname);

const types = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".json": "application/json", ".wav": "audio/wav" };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
}).listen(0);

(async () => {
  const port = server.address().port;
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 })).newPage();
  p.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  await p.goto(`http://localhost:${port}/${STAGE}`);
  await p.waitForFunction(() => window.seek && window.ready);
  await p.evaluate(() => window.ready);
  const stage = p.locator("#stage");

  if (STILLS) {
    for (const t of STILLS) { await p.evaluate((t) => window.seek(t), t); await stage.screenshot({ path: OUT.replace(/\.\w+$/, `-${t.toFixed(2)}s.png`) }); console.log("still", t); }
  } else {
    const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-preset", "medium", "-movflags", "+faststart", OUT], { stdio: ["pipe", "inherit", "inherit"] });
    const n = Math.round((TO - FROM) * FPS);
    for (let f = 0; f < n; f++) {
      await p.evaluate((t) => window.seek(t), FROM + f / FPS);
      ff.stdin.write(await stage.screenshot({ type: "jpeg", quality: 95 }));
      if (f % 30 === 0) process.stdout.write(`\rframe ${f}/${n}`);
    }
    ff.stdin.end(); await new Promise((r) => ff.on("close", r));
    fs.writeFileSync(OUT.replace(/\.\w+$/, ".cues.json"), JSON.stringify(await p.evaluate(() => window.cues), null, 1));
    console.log(`\n→ ${OUT}`);
  }
  await b.close(); server.close();
})();
