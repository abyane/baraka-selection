/* Takwa (agent TikTok) : fabrique les vidéos verticales (1080 x 1920, 30 i/s, MP4 H.264) et leur couverture
   à partir de donnees/tiktok.json. Chaque vidéo est une suite de scènes animées (texte cinétique, style
   Baraka Sélection : vert profond, ivoire, or). Types de scènes (champ scenes[].type) :
     accroche : la phrase choc des 2 premières secondes, mot par mot
     point    : un point numéroté (01, 02, 03) avec titre, texte et icône
     liste    : un titre et des lignes qui apparaissent une à une
     duel     : « A ou B ? », deux moitiés et un VS doré
     compte   : un grand nombre (compte à rebours, chiffre clé)
     texte    : une phrase forte et une ligne d'explication
     citation : verset ou hadith, avec sa référence
     cta      : la fin (enregistre, commente, lien en bio)
   Fond par scène : vert (défaut), ivoire ou nuit. Durée par scène : champ d (ms), sinon valeur par type.
   Seules les vidéos sans fichier sont fabriquées (--tout pour tout refaire).
   Usage : node tiktok/generer.js [--tout] [id ...]
   Sortie : tiktok/videos/<id>.mp4 et assets/tiktok/<id>.jpg (couverture = fin de la 1re scène). */
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { chromium } = require("playwright");

const ROOT = path.join(__dirname, "..");
// Youba (YouTube) réutilise ce moteur : youtube/generer.js passe ses propres chemins par ces variables.
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, process.env.VIDEOS_DONNEES || "donnees/tiktok.json"), "utf8"));
const OUT_V = process.env.VIDEOS_SORTIE ? path.join(ROOT, process.env.VIDEOS_SORTIE) : path.join(__dirname, "videos");
const OUT_C = path.join(ROOT, process.env.VIDEOS_COUVERTURES || "assets/tiktok");
const FPS = 30;
const police = f => "data:font/woff2;base64," + fs.readFileSync(path.join(ROOT, "pinterest/polices", f)).toString("base64");
const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const icone = n => n ? fs.readFileSync(path.join(ROOT, "assets/ill", n + ".svg"), "utf8") : "";
const mots = s => esc(s).split(/[ \t\n]+/).map(m => `<span class="m">${m}</span>`).join(" ");
const taille = (t, paliers) => { for (const [n, px] of paliers) if (String(t).length > n) return px; return paliers[paliers.length - 1][1]; };
const etoile = c => `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cpolygon points='70,35 80,60 105,70 80,80 70,105 60,80 35,70 60,60' fill='none' stroke='%23${c}' stroke-width='2'/%3E%3C/svg%3E")`;
const DUREE = { accroche: 2600, point: 3300, liste: 5200, duel: 4200, compte: 3200, texte: 3400, citation: 4800, cta: 3200 };

const CSS = `
@font-face{font-family:Cormorant;src:url(${police("cormorant.woff2")}) format("woff2");font-weight:300 700}
@font-face{font-family:Inter;src:url(${police("inter.woff2")}) format("woff2");font-weight:100 900}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1920px;overflow:hidden;font-family:Cormorant,serif;background:#062b24}
.sc{position:absolute;inset:0;opacity:0;overflow:hidden}
.fond{position:absolute;inset:-60px}
.vert .fond{background:radial-gradient(ellipse at 50% 38%,#16765f 0%,#0c5544 45%,#052520 100%)}
.nuit .fond{background:radial-gradient(ellipse at 50% 30%,#123d33 0%,#071d18 55%,#020b09 100%)}
.ivoire .fond{background:radial-gradient(ellipse at 50% 40%,#fffaf0 0%,#f5eddA 60%,#e6d8b8 100%)}
.motif{position:absolute;inset:-60px;opacity:.07;background-image:${etoile("f3dc8a")}}
.ivoire .motif{opacity:.1;background-image:${etoile("c9a74e")}}
.vert,.nuit{color:#fbf6e9}.ivoire{color:#0c4a3c}
.zone{position:absolute;left:96px;right:150px;top:300px;bottom:520px;display:flex;flex-direction:column;justify-content:center;text-align:center}
.sur{font-family:Inter,sans-serif;font-weight:700;letter-spacing:.28em;font-size:30px;color:#e0bd5c;text-transform:uppercase}
.ivoire .sur{color:#a8842a}
.or{font-variant-numeric:lining-nums;font-feature-settings:'lnum';background:linear-gradient(135deg,#f6e19a,#d4af37 50%,#a3801f);-webkit-background-clip:text;background-clip:text;color:transparent}
.ivoire .or{background:linear-gradient(135deg,#c9a74e,#9c7a1e);-webkit-background-clip:text;background-clip:text}
h1{font-weight:700;line-height:1.04}
.m{display:inline-block}
.p{font-family:Inter,sans-serif;font-weight:500;font-size:40px;line-height:1.4;color:#efe6cf}
.ivoire .p{color:#2c4a41}
.sep{margin:44px auto;width:300px;height:22px;position:relative}
.sep:before,.sep:after{content:"";position:absolute;top:10px;width:118px;height:2px;background:#c9a74e}
.sep:before{left:0}.sep:after{right:0}
.sep i{position:absolute;left:50%;top:-4px;transform:translateX(-50%);color:#d4af37;font-style:normal;font-size:26px}
.ico svg{width:100%;height:100%}
.ivoire .ico{filter:brightness(.6) saturate(1.4)}
.btn{display:inline-block;background:linear-gradient(135deg,#f3dc8a,#d4af37);color:#073a2f;border-radius:60px;padding:26px 56px;font-family:Inter,sans-serif;font-weight:800;font-size:38px;letter-spacing:.04em}
.ligne{display:flex;align-items:center;gap:30px;text-align:left;margin:22px 0;font-family:Inter,sans-serif;font-weight:600;font-size:42px;line-height:1.25}
.ligne b{flex:none;width:74px;height:74px;border-radius:50%;border:2px solid #d4af37;display:flex;align-items:center;justify-content:center;font-family:Cormorant,serif;font-size:44px;color:#e8c766}
.ivoire .ligne b{color:#a8842a}
.moitie{position:absolute;left:0;right:0;height:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 150px 0 96px;text-align:center}
.vs{position:absolute;left:50%;top:50%;width:190px;height:190px;margin:-95px 0 0 -95px;border-radius:50%;background:linear-gradient(135deg,#f6e19a,#d4af37 50%,#a3801f);color:#073a2f;font:800 70px Inter,sans-serif;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 14px rgba(212,175,55,.25)}
#barre{position:absolute;top:58px;left:96px;right:96px;display:flex;gap:10px;z-index:9}
#barre div{flex:1;height:7px;border-radius:4px;background:rgba(255,255,255,.28);overflow:hidden}
#barre div i{display:block;height:100%;width:100%;background:#e0bd5c;transform-origin:left;transform:scaleX(0)}
#signe{position:absolute;top:196px;left:50%;transform:translateX(-50%);z-index:9;font-size:36px;font-weight:600;color:#fbf6e9;background:rgba(6,43,36,.82);border:1.5px solid rgba(212,175,55,.6);border-radius:40px;padding:6px 30px 10px;white-space:nowrap}
#signe span{color:#e0bd5c}
`;

const ZONE = (h, extra = "") => `<div class="zone" ${extra}>${h}</div>`;
const SCENES = {
  accroche: s => ZONE(`${s.icone ? `<div class="ico a" data-a="pop" style="width:230px;height:230px;margin:0 auto 50px">${icone(s.icone)}</div>` : ""}
${s.sur ? `<div class="sur a" data-a="haut">${esc(s.sur)}</div>` : ""}
<h1 class="mots" style="font-size:${taille(s.grand, [[60, 104], [38, 120], [22, 136], [0, 150]])}px;margin-top:36px">${mots(s.grand)}</h1>
${s.petit ? `<p class="p a" data-a="bas" data-t="700" style="margin-top:50px;font-size:44px">${esc(s.petit)}</p>` : ""}`),

  point: s => ZONE(`<div class="or a" data-a="pop" style="font-size:250px;font-weight:700;line-height:.95">${esc(s.n)}</div>
${s.icone ? `<div class="ico a" data-a="pop" data-t="150" style="width:150px;height:150px;margin:20px auto 10px">${icone(s.icone)}</div>` : ""}
<h1 class="a" data-a="gauche" data-t="250" style="font-size:${taille(s.titre, [[40, 82], [24, 96], [0, 110]])}px;margin-top:24px">${esc(s.titre)}</h1>
<div class="sep a" data-a="large" data-t="450"><i>✦</i></div>
<p class="p a" data-a="bas" data-t="600">${esc(s.texte)}</p>`),

  liste: s => ZONE(`${s.sur ? `<div class="sur a" data-a="haut">${esc(s.sur)}</div>` : ""}
<h1 class="a" data-a="pop" style="font-size:${taille(s.titre, [[40, 84], [0, 100]])}px;margin:30px 0 50px">${esc(s.titre)}</h1>
${s.items.map((x, i) => `<div class="ligne a" data-a="gauche" data-t="${600 + i * 700}"><b>${i + 1}</b><span>${esc(x)}</span></div>`).join("")}`),

  duel: s => `<div class="moitie" style="top:0;background:linear-gradient(180deg,rgba(0,0,0,0) 30%,rgba(0,0,0,.18))">
<div class="sur a" data-a="haut" style="margin-top:120px">${esc(s.question || "TEAM")}</div>
${s.icone_a ? `<div class="ico a" data-a="pop" style="width:170px;height:170px;margin:30px 0 10px">${icone(s.icone_a)}</div>` : ""}
<h1 class="a" data-a="gauche" data-t="200" style="font-size:${taille(s.a, [[24, 92], [0, 116]])}px;margin-top:20px">${esc(s.a)}</h1>
${s.pa ? `<p class="p a" data-a="bas" data-t="400" style="margin-top:20px">${esc(s.pa)}</p>` : ""}</div>
<div class="moitie" style="top:50%;background:#f6efdd;color:#0c4a3c">
${s.icone_b ? `<div class="ico a" data-a="pop" data-t="700" style="width:170px;height:170px;margin:0 0 10px;filter:brightness(.6) saturate(1.4)">${icone(s.icone_b)}</div>` : ""}
<h1 class="a" data-a="droite" data-t="800" style="font-size:${taille(s.b, [[24, 92], [0, 116]])}px">${esc(s.b)}</h1>
${s.pb ? `<p class="p a" data-a="bas" data-t="1000" style="margin-top:20px;color:#2c4a41">${esc(s.pb)}</p>` : ""}
<div class="sur a" data-a="bas" data-t="1600" style="margin:40px 0 200px;color:#a8842a">${esc(s.vote || "Réponds A ou B en commentaire")}</div></div>
<div class="vs a" data-a="vs" data-t="500">VS</div>`,

  compte: s => ZONE(`${s.icone ? `<div class="ico a" data-a="pop" style="width:200px;height:200px;margin:0 auto 20px">${icone(s.icone)}</div>` : ""}
<div class="sur a" data-a="haut">${esc(s.sur)}</div>
<div class="or a" data-a="zoom" data-t="150" style="font-size:420px;font-weight:700;line-height:1.05">${esc(s.nombre)}</div>
<h1 class="a" data-a="bas" data-t="500" style="font-size:${taille(s.grand, [[30, 76], [0, 92]])}px">${esc(s.grand)}</h1>
${s.petit ? `<p class="p a" data-a="bas" data-t="800" style="margin-top:36px">${esc(s.petit)}</p>` : ""}`),

  texte: s => ZONE(`${s.icone ? `<div class="ico a" data-a="pop" style="width:200px;height:200px;margin:0 auto 40px">${icone(s.icone)}</div>` : ""}
${s.sur ? `<div class="sur a" data-a="haut">${esc(s.sur)}</div>` : ""}
<h1 class="mots" style="font-size:${taille(s.grand, [[80, 86], [50, 98], [28, 112], [0, 126]])}px;margin-top:30px">${mots(s.grand)}</h1>
<div class="sep a" data-a="large" data-t="600"><i>✦</i></div>
${s.petit ? `<p class="p a" data-a="bas" data-t="800">${esc(s.petit)}</p>` : ""}`),

  citation: s => ZONE(`${s.icone ? `<div class="ico a" data-a="pop" style="width:170px;height:170px;margin:0 auto 30px">${icone(s.icone)}</div>` : ""}
${s.sur ? `<div class="sur a" data-a="haut">${esc(s.sur)}</div>` : ""}
<div class="or a" data-a="pop" data-t="100" style="font-size:230px;line-height:.55;margin-top:60px">“</div>
<h1 class="mots" style="font-weight:600;font-style:italic;font-size:${taille(s.grand, [[110, 70], [70, 80], [40, 92], [0, 104]])}px;line-height:1.14">${mots(s.grand)}</h1>
<div class="sep a" data-a="large" data-t="1200"><i>✦</i></div>
<p class="a" data-a="bas" data-t="1400" style="font-family:Inter,sans-serif;font-size:32px;letter-spacing:.06em;color:#d9b65a">${esc(s.ref)}</p>`),

  cta: s => ZONE(`<div class="ico a" data-a="pop" style="width:200px;height:200px;margin:0 auto 40px">${icone(s.icone || "maison")}</div>
<h1 class="mots" style="font-size:${taille(s.grand, [[40, 96], [0, 116]])}px">${mots(s.grand)}</h1>
${s.petit ? `<p class="p a" data-a="bas" data-t="600" style="margin-top:40px">${esc(s.petit)}</p>` : ""}
<div class="a" data-a="pop" data-t="900" style="margin-top:70px"><span class="btn">${esc(s.bouton || "Lien en bio")}</span></div>
<div class="a" data-a="bas" data-t="1100" style="margin-top:46px;font-size:46px;font-weight:600">Baraka <span class="or">Sélection</span></div>
<div class="a" data-a="bas" data-t="1200" style="font-family:Inter,sans-serif;font-size:30px;letter-spacing:.08em;opacity:.8;margin-top:8px">barakaselection.ca</div>`)
};

function page(v) {
  let t = 0;
  const sc = v.scenes.map((s, i) => {
    const d = s.d || DUREE[s.type];
    const h = `<div class="sc ${s.fond || (s.type === "citation" ? "ivoire" : "vert")}" data-debut="${t}" data-duree="${d}" data-i="${i}"><div class="fond"></div><div class="motif"></div>${SCENES[s.type](s)}</div>`;
    t += d;
    return h;
  });
  return { total: t, html: `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>
${sc.join("\n")}
<div id="barre">${v.scenes.map(() => "<div><i></i></div>").join("")}</div>
<div id="signe">Baraka <span>Sélection</span></div>
<script>
const FONDU = 280;
const A = {
  pop: [{opacity:0,transform:"scale(.6)"},{opacity:1,transform:"scale(1.06)",offset:.7},{opacity:1,transform:"scale(1)"}],
  zoom: [{opacity:0,transform:"scale(1.8)"},{opacity:1,transform:"scale(.97)",offset:.75},{opacity:1,transform:"scale(1)"}],
  haut: [{opacity:0,transform:"translateY(-40px)"},{opacity:1,transform:"none"}],
  bas: [{opacity:0,transform:"translateY(50px)"},{opacity:1,transform:"none"}],
  gauche: [{opacity:0,transform:"translateX(-90px)"},{opacity:1,transform:"none"}],
  droite: [{opacity:0,transform:"translateX(90px)"},{opacity:1,transform:"none"}],
  large: [{opacity:0,transform:"scaleX(0)"},{opacity:1,transform:"none"}],
  vs: [{opacity:0,transform:"scale(0) rotate(-200deg)"},{opacity:1,transform:"scale(1.15) rotate(8deg)",offset:.75},{opacity:1,transform:"none"}]
};
const total = ${t};
const barres = document.querySelectorAll("#barre i");
document.querySelectorAll(".sc").forEach((sc, i) => {
  const d0 = +sc.dataset.debut, d = +sc.dataset.duree, fin = i === barres.length - 1;
  const tot = d + (i ? FONDU : 0);
  sc.animate([{opacity:i ? 0 : 1},{opacity:1,offset:i ? FONDU/tot : 0},{opacity:1,offset:fin ? 1 : (tot-1)/tot},{opacity:fin ? 1 : 0}],
    {delay: Math.max(0, d0 - (i ? FONDU : 0)), duration: tot + (fin ? 0 : 1), fill: fin ? "forwards" : "none"});
  sc.querySelector(".fond").animate([{transform:"scale(1)"},{transform:"scale(1.08)"}], {delay:d0, duration:d, fill:"both"});
  sc.querySelector(".motif").animate([{transform:"translateY(0) rotate(0)"},{transform:"translateY(-40px) rotate(2deg)"}], {delay:d0, duration:d, fill:"both"});
  barres[i].animate([{transform:"scaleX(0)"},{transform:"scaleX(1)"}], {delay:d0, duration:d, fill:"both"});
  sc.querySelectorAll(".a").forEach(e => e.animate(A[e.dataset.a], {delay:d0 + 120 + (+e.dataset.t || 0), duration:e.dataset.a === "vs" ? 650 : 520, easing:"cubic-bezier(.2,.8,.2,1)", fill:"both"}));
  sc.querySelectorAll(".mots .m").forEach((e, k) => e.animate([{opacity:0,transform:"translateY(40px) scale(.9)"},{opacity:1,transform:"none"}], {delay:d0 + 150 + k * 85, duration:380, easing:"cubic-bezier(.2,.8,.2,1)", fill:"both"}));
});
const anims = document.getAnimations(); anims.forEach(a => a.pause());
window.aller = ms => anims.forEach(a => a.currentTime = ms);
</script></body></html>` };
}

async function fabriquer(navigateur, v) {
  const { total, html } = page(v);
  const p = await navigateur.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(html, { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  const n = Math.ceil(total / 1000 * FPS);
  const sortie = path.join(OUT_V, v.id + ".mp4");
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
    "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-shortest", "-c:v", "libx264", "-preset", "medium", "-crf", "23",
    "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "64k", "-movflags", "+faststart", sortie], { stdio: ["pipe", "inherit", "inherit"] });
  const fini = new Promise((ok, ko) => ff.on("close", c => c ? ko(new Error("ffmpeg " + c)) : ok()));
  const couv = (v.scenes[0].d || DUREE[v.scenes[0].type]) - 450;
  for (let f = 0; f < n; f++) {
    const ms = f * 1000 / FPS;
    await p.evaluate(ms => window.aller(ms), ms);
    const img = await p.screenshot({ type: "jpeg", quality: 88 });
    if (!ff.stdin.write(img)) await new Promise(r => ff.stdin.once("drain", r));
  }
  ff.stdin.end();
  await p.evaluate(ms => window.aller(ms), couv);
  await p.screenshot({ path: path.join(OUT_C, v.id + ".jpg"), type: "jpeg", quality: 86 });
  await fini;
  await p.close();
  console.log("✓", v.id, (total / 1000).toFixed(1) + " s");
}

(async () => {
  const args = process.argv.slice(2);
  const tout = args.includes("--tout");
  const ids = args.filter(a => !a.startsWith("--"));
  fs.mkdirSync(OUT_V, { recursive: true });
  fs.mkdirSync(OUT_C, { recursive: true });
  const liste = DATA.videos.filter(v => ids.length ? ids.includes(v.id) : (tout || !fs.existsSync(path.join(OUT_V, v.id + ".mp4"))));
  const navigateur = await chromium.launch();
  for (const v of liste) await fabriquer(navigateur, v);
  await navigateur.close();
})().catch(e => { console.error(e); process.exit(1); });
