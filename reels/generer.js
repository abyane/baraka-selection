/* Faysal : génère les reels (1080x1920, 15 s, 30 i/s, MP4 H.264 + musique originale) à partir de donnees/reels.json,
   et les stories (1080x1920, JPG) de chaque publication de donnees/facebook.json.
   Reel = 4 scènes animées : accroche, visuel de la publication (zoom lent), 3 points, appel à l'action.
   Musique : reels/musique.py (oud + darbouka feutrée + nappe, maqam Hijaz, sans droits).
   Usage : node reels/generer.js [--tout] [--stories] [id ...]
   Sorties : assets/reels/<id>.mp4, assets/reels/<id>.jpg (couverture), assets/stories/<id>.jpg */
const fs = require("fs");
const path = require("path");
const { spawn, execFileSync } = require("child_process");
const { chromium } = require("playwright");

const ROOT = path.join(__dirname, "..");
const REELS = JSON.parse(fs.readFileSync(path.join(ROOT, "donnees/reels.json"), "utf8")).reels;
const POSTS = JSON.parse(fs.readFileSync(path.join(ROOT, "donnees/facebook.json"), "utf8")).publications;
const OUT = path.join(ROOT, "assets/reels"), OUT_S = path.join(ROOT, "assets/stories");
const DUREE = 15, FPS = 30;
const police = f => "data:font/woff2;base64," + fs.readFileSync(path.join(ROOT, "pinterest/polices", f)).toString("base64");
const img = f => "data:image/jpeg;base64," + fs.readFileSync(path.join(ROOT, "assets/facebook", f + ".jpg")).toString("base64");
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const etoile = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cpolygon points='60,30 69,51 90,60 69,69 60,90 51,69 30,60 51,51' fill='none' stroke='%23f3dc8a' stroke-width='2'/%3E%3C/svg%3E")`;

const CSS = `
@font-face{font-family:Cormorant;src:url(${police("cormorant.woff2")}) format("woff2");font-weight:300 700}
@font-face{font-family:Inter;src:url(${police("inter.woff2")}) format("woff2");font-weight:100 900}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1920px;overflow:hidden;font-family:Cormorant,serif;color:#fbf6e9;position:relative;
 background:radial-gradient(ellipse at 50% 38%,#14705a 0%,#0c5544 48%,#05241e 100%)}
.motif{position:absolute;inset:-60px;opacity:.07;background-image:${etoile};animation:glisse 15s linear both}
@keyframes glisse{to{transform:translate(60px,60px)}}
.cadre{position:absolute;inset:44px;border:1.5px solid rgba(201,167,78,.55);border-radius:8px}
.cadre:after{content:"";position:absolute;inset:12px;border:1px solid rgba(201,167,78,.22);border-radius:5px}
.sur{font-family:Inter,sans-serif;font-weight:600;letter-spacing:.32em;font-size:30px;color:#d9b65a}
.sep{margin:46px auto;width:320px;height:22px;position:relative}
.sep:before,.sep:after{content:"";position:absolute;top:10px;width:125px;height:1px;background:#c9a74e}
.sep:before{left:0}.sep:after{right:0}.sep i{position:absolute;left:50%;top:0;transform:translateX(-50%);color:#d4af37;font-style:normal;font-size:22px}
.scene{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;opacity:0}
.marque{font-size:46px;font-weight:600}.marque span{color:#d4af37}
.pied{position:absolute;bottom:120px;left:0;right:0;text-align:center}
.url{font-family:Inter,sans-serif;font-size:24px;letter-spacing:.08em;opacity:.8;margin-top:8px}
@keyframes vis{0%{opacity:0}6%{opacity:1}94%{opacity:1}100%{opacity:0}}
@keyframes monte{from{opacity:0;transform:translateY(60px)}to{opacity:1;transform:none}}
@keyframes zoom{from{transform:scale(1)}to{transform:scale(1.09)}}
@keyframes trait{from{width:0}to{width:320px}}
@keyframes eclat{0%,100%{opacity:.5;transform:scale(1)}50%{opacity:1;transform:scale(1.25)}}
`;
// fenêtre [début, fin] d'une scène en secondes
const sc = (d, f) => `animation:vis ${f - d}s linear ${d}s both`;
const an = (nom, dur, d, ease = "cubic-bezier(.2,.7,.2,1)") => `animation:${nom} ${dur}s ${ease} ${d}s both`;

function htmlReel(r) {
  const p = POSTS.find(x => x.id === r.visuel);
  const url = "barakaselection.ca/" + r.page.replace(/\.html$/, "");
  return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>
<div class="motif"></div><div class="cadre"></div>
<div class="scene" style="${sc(0, 3.6)};padding:0 130px">
  <div style="font-size:90px;color:#d4af37;${an("eclat", 2.4, 0, "ease-in-out")};animation-iteration-count:2">✦</div>
  <div class="sur" style="margin-top:40px;${an("monte", .9, .2)}">${esc(r.accroche.sur)}</div>
  <h1 style="font-weight:600;font-size:${r.accroche.grand.length > 24 ? 112 : 132}px;line-height:1.05;margin-top:34px;${an("monte", 1, .5)}">${esc(r.accroche.grand)}</h1>
  <div class="sep" style="${an("monte", .8, 1.1)}"><i>✦</i></div>
</div>
<div class="scene" style="${sc(3.4, 8.4)}">
  <div style="width:880px;height:1100px;overflow:hidden;border-radius:14px;box-shadow:0 30px 80px rgba(0,0,0,.45);outline:2px solid rgba(212,175,55,.6);outline-offset:14px">
    <img src="${img(p.id)}" style="width:880px;height:1100px;object-fit:cover;display:block;${an("zoom", 5, 3.4, "linear")}"></div>
</div>
<div class="scene" style="${sc(8.2, 12.6)};padding:0 120px">
  <div class="sur" style="${an("monte", .8, 8.3)}">${esc(r.accroche.sur)}</div>
  <div class="sep" style="${an("monte", .8, 8.4)}"><i>✦</i></div>
  ${r.points.map((t, i) => `<div style="display:flex;align-items:center;gap:34px;margin:28px 0;text-align:left;width:100%;${an("monte", .8, 8.7 + i * 1.1)}">
    <div style="flex:none;width:96px;height:96px;border-radius:50%;border:2px solid #d4af37;display:flex;align-items:center;justify-content:center;font-size:52px;font-weight:600;color:#e8c766">${i + 1}</div>
    <div style="font-size:66px;font-weight:600;line-height:1.08">${esc(t)}</div></div>`).join("")}
</div>
<div class="scene" style="animation:vis 2.6s linear 12.4s both;animation-name:vis2">
  <div style="font-size:84px;color:#d4af37">✦</div>
  <h2 style="font-weight:600;font-style:italic;font-size:110px;line-height:1.05;margin:34px 100px 0;${an("monte", .9, 12.5)}">${esc(r.cta)}</h2>
  <div style="margin-top:60px;border:2px solid #c9a74e;border-radius:60px;padding:24px 56px;font-family:Inter,sans-serif;font-weight:600;font-size:32px;letter-spacing:.06em;color:#e8c766;${an("monte", .9, 12.9)}">${esc(url)}</div>
  <div style="margin-top:34px;font-family:Inter,sans-serif;font-size:28px;letter-spacing:.1em;color:#d9cfb4;${an("monte", .9, 13.2)}">LIEN DANS LA BIO</div>
</div>
<style>@keyframes vis2{0%{opacity:0}12%{opacity:1}100%{opacity:1}}</style>
<div class="pied"><div class="marque">Baraka <span>Sélection</span></div><div class="url">@barakaselection</div></div>
</body></html>`;
}

function htmlStory(p) {
  const url = "barakaselection.ca/" + (p.page || "").replace(/\.html$/, "");
  return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}.scene{opacity:1}</style></head><body>
<div class="motif" style="animation:none"></div><div class="cadre"></div>
<div style="position:absolute;top:150px;left:0;right:0;text-align:center"><div class="sur">NOUVELLE PUBLICATION</div><div class="sep" style="margin:30px auto 0"><i>✦</i></div></div>
<div style="position:absolute;top:290px;left:110px;width:860px;height:1075px;border-radius:14px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.45);outline:2px solid rgba(212,175,55,.6);outline-offset:14px">
<img src="${img(p.id)}" style="width:860px;height:1075px;object-fit:cover;display:block"></div>
<div style="position:absolute;top:1440px;left:0;right:0;text-align:center">
<div style="display:inline-block;border:2px solid #c9a74e;border-radius:60px;padding:22px 50px;font-family:Inter,sans-serif;font-weight:600;font-size:30px;letter-spacing:.06em;color:#e8c766">${esc(url)}</div></div>
<div class="pied"><div class="marque">Baraka <span>Sélection</span></div><div class="url">@barakaselection</div></div></body></html>`;
}

async function reel(page, r) {
  const wav = path.join(OUT, r.id + ".wav");
  execFileSync("python3", [path.join(__dirname, "musique.py"), String(r.musique), String(DUREE), wav]);
  await page.setContent(htmlReel(r), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const mp4 = path.join(OUT, r.id + ".mp4");
  const ff = spawn("ffmpeg", ["-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-i", wav,
    "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", mp4], { stdio: ["pipe", "inherit", "inherit"] });
  const fin = new Promise((ok, ko) => ff.on("close", c => c ? ko(new Error("ffmpeg " + c)) : ok()));
  for (let i = 0; i < DUREE * FPS; i++) {
    await page.evaluate(ms => document.getAnimations().forEach(a => { a.pause(); a.currentTime = ms; }), (i * 1000) / FPS);
    const buf = await page.screenshot({ type: "jpeg", quality: 92 });
    if (i === Math.round(1.8 * FPS)) fs.writeFileSync(path.join(OUT, r.id + ".jpg"), buf); // couverture = l'accroche
    if (!ff.stdin.write(buf)) await new Promise(ok => ff.stdin.once("drain", ok));
  }
  ff.stdin.end();
  await fin;
  fs.unlinkSync(wav);
  console.log("reel", mp4);
}

(async () => {
  const args = process.argv.slice(2);
  const tout = args.includes("--tout"), stories = args.includes("--stories");
  const ids = args.filter(a => !a.startsWith("--"));
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(OUT_S, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const r of REELS) {
    if (ids.length && !ids.includes(r.id)) continue;
    if (!tout && !ids.length && fs.existsSync(path.join(OUT, r.id + ".mp4"))) continue;
    await reel(page, r);
  }
  if (stories) for (const p of POSTS) {
    const f = path.join(OUT_S, p.id + ".jpg");
    if (!tout && fs.existsSync(f)) continue;
    await page.setContent(htmlStory(p), { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    fs.writeFileSync(f, await page.screenshot({ type: "jpeg", quality: 90 }));
    console.log("story", f);
  }
  await browser.close();
})();
