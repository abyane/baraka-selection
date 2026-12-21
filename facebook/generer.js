/* Faysal (agent Facebook) : génère les images des publications Facebook (1080 x 1350, format 4:5, JPG) à partir de donnees/facebook.json.
   Seules les publications qui ont un champ "visuel" et pas encore d'image sont générées (--tout pour tout refaire).
   Usage : node facebook/generer.js [--tout] [id ...]
   Sortie : assets/facebook/<id>.jpg (polices partagées avec Baulo : pinterest/polices) */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.join(__dirname, "..");
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, "donnees/facebook.json"), "utf8"));
const OUT = path.join(ROOT, "assets/facebook");
const police = f => "data:font/woff2;base64," + fs.readFileSync(path.join(ROOT, "pinterest/polices", f)).toString("base64");
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function html(p) {
  const v = p.visuel;
  const icone = fs.readFileSync(path.join(ROOT, "assets/ill", v.icone + ".svg"), "utf8");
  const url = "barakaselection.ca" + (p.page ? "/" + p.page.replace(/\.html$/, "") : "");
  const taille = v.grand.length > 40 ? 66 : v.grand.length > 30 ? 76 : v.grand.length > 22 ? 86 : 96;
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Cormorant;src:url(${police("cormorant.woff2")}) format("woff2");font-weight:300 700}
@font-face{font-family:Inter;src:url(${police("inter.woff2")}) format("woff2");font-weight:100 900}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1350px;overflow:hidden;background:radial-gradient(ellipse at 50% 32%,#14705a 0%,#0c5544 45%,#073a2e 100%);font-family:Cormorant,serif;color:#fbf6e9;position:relative}
.motif{position:absolute;inset:0;opacity:.05;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cpolygon points='60,30 69,51 90,60 69,69 60,90 51,69 30,60 51,51' fill='none' stroke='%23f3dc8a' stroke-width='2'/%3E%3C/svg%3E")}
svg.arche{position:absolute;inset:0}
.icone{position:absolute;top:170px;left:50%;transform:translateX(-50%);width:250px;height:250px}
.icone svg{width:100%;height:100%}
.contenu{position:absolute;top:440px;left:140px;right:140px;text-align:center}
.sur{font-family:Inter,sans-serif;font-weight:500;letter-spacing:.32em;font-size:24px;color:#d9b65a;margin-bottom:26px}
h1{font-weight:600;font-size:${taille}px;line-height:1.08;color:#fbf6e9}
.sep{margin:40px auto 36px;width:270px;height:20px;position:relative}
.sep:before,.sep:after{content:"";position:absolute;top:9px;width:105px;height:1px;background:#c9a74e}
.sep:before{left:0}.sep:after{right:0}
.sep i{position:absolute;left:50%;top:0;transform:translateX(-50%);color:#e0bd5c;font-style:normal;font-size:20px}
p.txt{font-size:37px;line-height:1.38;color:#efe6cf;font-weight:500}
.bas{position:absolute;bottom:95px;left:0;right:0;text-align:center}
.btn{display:inline-block;border:1.5px solid #c9a74e;border-radius:40px;padding:17px 44px;font-family:Inter,sans-serif;font-weight:500;letter-spacing:.14em;font-size:24px;color:#e8c766;margin-bottom:34px}
.marque{font-size:38px;font-weight:600;letter-spacing:.02em}.marque span{color:#e0bd5c}
.url{font-family:Inter,sans-serif;font-size:19px;letter-spacing:.06em;color:#c9b98a;margin-top:8px}
</style></head><body><div class="motif"></div>
<svg class="arche" viewBox="0 0 1080 1350"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3dc8a"/><stop offset=".5" stop-color="#d4af37"/><stop offset="1" stop-color="#9c7a1e"/></linearGradient></defs>
<path d="M60 1300 V290 C60 165 300 72 540 52 C780 72 1020 165 1020 290 V1300 Z" fill="none" stroke="url(#g)" stroke-width="3"/>
<path d="M80 1280 V300 C80 185 310 95 540 74 C770 95 1000 185 1000 300 V1280 Z" fill="none" stroke="#c9a74e" stroke-opacity=".45" stroke-width="1.2"/>
<polygon points="540,34 545,45 557,50 545,55 540,66 535,55 523,50 535,45" fill="#e8c766"/></svg>
<div class="icone">${icone}</div>
<div class="contenu"><div class="sur">${esc(v.surtitre)}</div><h1>${esc(v.grand)}</h1><div class="sep"><i>✦</i></div><p class="txt">${esc(v.texte)}</p></div>
<div class="bas"><div class="btn">${esc(v.bouton)}</div><div class="marque">Baraka <span>Sélection</span></div><div class="url">${esc(url)}</div></div>
</body></html>`;
}

(async () => {
  const args = process.argv.slice(2);
  const tout = args.includes("--tout");
  const ids = args.filter(a => !a.startsWith("--"));
  const liste = DATA.publications.filter(p => p.visuel && (ids.length ? ids.includes(p.id) : (tout || !fs.existsSync(path.join(OUT, p.id + ".jpg")))));
  if (!liste.length) return console.log("Rien à générer.");
  fs.mkdirSync(OUT, { recursive: true });
  const nav = await chromium.launch();
  const page = await nav.newPage({ viewport: { width: 1080, height: 1350 } });
  for (const p of liste) {
    await page.setContent(html(p), { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(OUT, p.id + ".jpg"), type: "jpeg", quality: 90 });
    console.log("✓", p.id);
  }
  await nav.close();
})();
