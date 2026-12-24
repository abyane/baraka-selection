/* Youba : image de la chaîne YouTube Baraka Sélection.
   banniere.png (2560 x 1440 ; tout le texte tient dans la zone sûre centrale de 1546 x 423, visible sur tous les écrans)
   et photo.png (800 x 800, le logo de la page Facebook, recadré pour le cercle YouTube).
   Usage : node youtube/chaine/generer.js */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, "../..");
const police = f => "data:font/woff2;base64," + fs.readFileSync(path.join(ROOT, "pinterest/polices", f)).toString("base64");
const logo = fs.readFileSync(path.join(ROOT, "facebook/page/profil.html"), "utf8").match(/<svg[\s\S]*<\/svg>/)[0];
const FONTS = `@font-face{font-family:Cormorant;src:url(${police("cormorant.woff2")}) format("woff2");font-weight:300 700}
@font-face{font-family:Inter;src:url(${police("inter.woff2")}) format("woff2");font-weight:100 900}`;
const etoile = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cpolygon points='80,40 91,69 120,80 91,91 80,120 69,91 40,80 69,69' fill='none' stroke='%23f3dc8a' stroke-width='2'/%3E%3C/svg%3E")`;

const BANNIERE = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${FONTS}
*{margin:0;padding:0;box-sizing:border-box}
body{width:2560px;height:1440px;overflow:hidden;background:radial-gradient(ellipse at 50% 50%,#16765f 0%,#0c5544 40%,#052520 100%);color:#fbf6e9;font-family:Cormorant,serif;position:relative}
.m{position:absolute;inset:0;opacity:.07;background-image:${etoile}}
.sur{position:absolute;left:507px;top:508px;width:1546px;height:423px;display:flex;align-items:center;justify-content:center;gap:70px}
.logo{width:250px;height:250px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 4px #c9a74e55}
.logo svg{width:250px;height:250px}
.t{text-align:left}
.s{font-family:Inter,sans-serif;font-weight:600;letter-spacing:.34em;font-size:26px;color:#e0bd5c}
h1{font-weight:600;font-size:122px;line-height:1;margin:10px 0 6px}h1 span{background:linear-gradient(135deg,#f6e19a,#d4af37 50%,#a3801f);-webkit-background-clip:text;background-clip:text;color:transparent}
p{font-size:42px;line-height:1.15;color:#efe6cf;font-weight:500}
.u{font-family:Inter,sans-serif;font-size:24px;letter-spacing:.14em;color:#c9b98a;margin-top:14px}
.l{position:absolute;top:50%;width:2px;height:520px;transform:translateY(-50%);background:linear-gradient(transparent,#c9a74e,transparent)}
</style></head><body><div class="m"></div><div class="l" style="left:420px"></div><div class="l" style="right:420px"></div>
<div class="sur"><div class="logo">${logo}</div><div class="t"><div class="s">UN SHORT PAR JOUR · VIE MUSULMANE AU QUOTIDIEN</div>
<h1>Baraka <span>Sélection</span></h1><p>Tapis de prière · Livre Saint · Bakhour<br>Mode pudique · Décoration pour Ramadan et Aïd</p><div class="u">BARAKASELECTION.CA · LIVRÉ PARTOUT AU CANADA</div></div></div></body></html>`;

const PHOTO = `<!DOCTYPE html><html><body style="margin:0;width:800px;height:800px;overflow:hidden">${logo.replace(/width="\d+" height="\d+"/, 'width="800" height="800"')}</body></html>`;

(async () => {
  const b = await chromium.launch();
  for (const [nom, html, w, h] of [["banniere.png", BANNIERE, 2560, 1440], ["photo.png", PHOTO, 800, 800]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(html, { waitUntil: "load" });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(__dirname, nom) });
    await p.close();
    console.log("✓", nom);
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
