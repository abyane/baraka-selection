/* Faysal (agent Facebook) : génère les visuels des publications Facebook (1080 x 1350, format 4:5, JPG)
   à partir de donnees/facebook.json. Chaque publication choisit un modèle dans visuel.modele :
     vedette   : produit ou guide mis en scène sous l'arche dorée (fond vert)
     manifeste : grande phrase de marque, fond vert profond
     citation  : verset, invocation ou rappel, fond ivoire façon papier
     compte    : compte à rebours géant (Ramadan, Aïd)
     duel      : « Team A ou Team B ? », deux moitiés et un VS doré (sondage en commentaire)
     etapes    : 3 ou 4 étapes numérotées (rituel, coin prière, mode d'emploi)
     saviez    : « Le saviez-vous ? », une anecdote courte
     liste     : idées cadeaux « pour qui → quoi »
   Seules les publications sans image sont générées (--tout pour tout refaire).
   Usage : node facebook/generer.js [--tout] [id ...]   Sortie : assets/facebook/<id>.jpg */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.join(__dirname, "..");
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, "donnees/facebook.json"), "utf8"));
const OUT = path.join(ROOT, "assets/facebook");
const police = f => "data:font/woff2;base64," + fs.readFileSync(path.join(ROOT, "pinterest/polices", f)).toString("base64");
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const icone = n => n ? fs.readFileSync(path.join(ROOT, "assets/ill", n + ".svg"), "utf8") : "";
const etoile = c => `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cpolygon points='60,30 69,51 90,60 69,69 60,90 51,69 30,60 51,51' fill='none' stroke='%23${c}' stroke-width='2'/%3E%3C/svg%3E")`;
const taille = (t, paliers) => { for (const [n, px] of paliers) if (t.length > n) return px; return paliers[paliers.length - 1][2]; };

const CSS = `
@font-face{font-family:Cormorant;src:url(${police("cormorant.woff2")}) format("woff2");font-weight:300 700}
@font-face{font-family:Inter;src:url(${police("inter.woff2")}) format("woff2");font-weight:100 900}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1350px;overflow:hidden;font-family:Cormorant,serif;position:relative}
.vert{background:radial-gradient(ellipse at 50% 35%,#14705a 0%,#0c5544 48%,#062b24 100%);color:#fbf6e9}
.ivoire{background:radial-gradient(ellipse at 50% 40%,#fffaf0 0%,#f6efdd 60%,#ebe0c6 100%);color:#0c4a3c}
.motif{position:absolute;inset:0;opacity:.06;background-image:${etoile("f3dc8a")}}
.ivoire .motif{opacity:.09;background-image:${etoile("c9a74e")}}
.sur{font-family:Inter,sans-serif;font-weight:600;letter-spacing:.32em;font-size:24px;color:#d9b65a}
.ivoire .sur{color:#a8842a}
.sep{margin:40px auto;width:280px;height:20px;position:relative}
.sep:before,.sep:after{content:"";position:absolute;top:9px;width:110px;height:1px;background:#c9a74e}
.sep:before{left:0}.sep:after{right:0}
.sep i{position:absolute;left:50%;top:0;transform:translateX(-50%);color:#d4af37;font-style:normal;font-size:20px}
.pied{position:absolute;bottom:70px;left:0;right:0;text-align:center}
.btn{display:inline-block;border:1.5px solid #c9a74e;border-radius:40px;padding:16px 42px;font-family:Inter,sans-serif;font-weight:600;letter-spacing:.14em;font-size:22px;color:#e8c766;margin-bottom:30px}
.ivoire .btn{background:#0c5544;color:#f3dc8a;border-color:#0c5544}
.marque{font-size:36px;font-weight:600}.marque span{color:#d4af37}
.ivoire .marque{color:#0c4a3c}.ivoire .marque span{color:#a8842a}
.url{font-family:Inter,sans-serif;font-size:18px;letter-spacing:.08em;opacity:.75;margin-top:6px}
.cadre{position:absolute;inset:36px;border:1.5px solid rgba(201,167,78,.55);border-radius:6px}
.cadre:after{content:"";position:absolute;inset:10px;border:1px solid rgba(201,167,78,.25);border-radius:4px}
.ico svg{width:100%;height:100%}
.centre{position:absolute;top:80px;bottom:250px;display:flex;flex-direction:column;justify-content:center}
`;
const pied = (v, p) => `<div class="pied">${v.bouton ? `<div class="btn">${esc(v.bouton)}</div>` : ""}<div class="marque">Baraka <span>Sélection</span></div><div class="url">barakaselection.ca${p.page ? "/" + esc(p.page.replace(/\.html$/, "")) : ""}</div></div>`;
const arche = `<svg style="position:absolute;inset:0" viewBox="0 0 1080 1350"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3dc8a"/><stop offset=".5" stop-color="#d4af37"/><stop offset="1" stop-color="#9c7a1e"/></linearGradient></defs>
<path d="M60 1300 V290 C60 165 300 72 540 52 C780 72 1020 165 1020 290 V1300 Z" fill="none" stroke="url(#g)" stroke-width="3"/>
<path d="M80 1280 V300 C80 185 310 95 540 74 C770 95 1000 185 1000 300 V1280 Z" fill="none" stroke="#c9a74e" stroke-opacity=".45" stroke-width="1.2"/>
<polygon points="540,34 545,45 557,50 545,55 540,66 535,55 523,50 535,45" fill="#e8c766"/></svg>`;

const MODELES = {
  vedette: (v, p) => `<body class="vert"><div class="motif"></div>${arche}
<div class="ico" style="position:absolute;top:170px;left:50%;transform:translateX(-50%);width:250px;height:250px">${icone(v.icone)}</div>
<div style="position:absolute;top:450px;left:140px;right:140px;text-align:center"><div class="sur">${esc(v.surtitre)}</div>
<h1 style="font-weight:600;font-size:${taille(v.grand, [[40, 70], [28, 82], [0, 92, 92]])}px;line-height:1.06;margin-top:24px">${esc(v.grand)}</h1><div class="sep"><i>✦</i></div>
<p style="font-size:38px;line-height:1.35;color:#efe6cf;font-weight:500">${esc(v.texte)}</p></div>${pied(v, p)}</body>`,

  manifeste: (v, p) => `<body class="vert"><div class="motif"></div><div class="cadre"></div>
<div class="centre" style="left:120px;right:120px;text-align:center"><div class="sur">${esc(v.surtitre)}</div>
<div style="font-size:200px;line-height:.6;color:#d4af37;margin-top:60px">“</div>
<h1 style="font-weight:500;font-style:italic;font-size:${taille(v.grand, [[60, 80], [40, 90], [0, 100, 100]])}px;line-height:1.12;margin-top:10px">${esc(v.grand)}</h1>
<div class="sep"><i>✦</i></div><p style="font-size:40px;line-height:1.4;color:#e9dfc4">${esc(v.texte)}</p></div>${pied(v, p)}</body>`,

  citation: (v, p) => `<body class="ivoire"><div class="motif"></div><div class="cadre"></div>
<div class="centre" style="left:120px;right:120px;text-align:center"><div class="ico" style="width:170px;height:170px;margin:0 auto 40px;filter:brightness(.55) saturate(1.4)">${icone(v.icone)}</div><div class="sur">${esc(v.surtitre)}</div>
${v.arabe ? `<div style="font-size:54px;line-height:1.6;margin-top:30px;color:#0c5544;direction:rtl;font-family:'Amiri','Noto Naskh Arabic',serif">${esc(v.arabe)}</div>` : ""}
<h1 style="font-weight:600;font-size:${taille(v.grand, [[80, 66], [50, 76], [0, 88, 88]])}px;line-height:1.15;margin-top:34px">« ${esc(v.grand)} »</h1>
<div class="sep"><i>✦</i></div><p style="font-family:Inter,sans-serif;font-size:24px;letter-spacing:.08em;color:#8a6d22">${esc(v.texte)}</p></div>${pied(v, p)}</body>`,

  compte: (v, p) => `<body class="vert"><div class="motif"></div><div class="cadre"></div>
<div class="centre" style="left:0;right:0;text-align:center"><div class="ico" style="width:170px;height:170px;margin:0 auto 30px">${icone(v.icone)}</div><div class="sur">${esc(v.surtitre)}</div>
<div style="font-size:300px;font-weight:600;line-height:1.15;margin:10px 0 30px;background:linear-gradient(135deg,#f3dc8a,#d4af37 50%,#9c7a1e);-webkit-background-clip:text;color:transparent">${esc(v.nombre)}</div>
<h1 style="font-weight:600;font-size:66px;line-height:1.1;margin:0 120px">${esc(v.grand)}</h1>
<div class="sep"><i>✦</i></div><p style="font-size:36px;line-height:1.38;color:#efe6cf;margin:0 140px">${esc(v.texte)}</p></div>${pied(v, p)}</body>`,

  duel: (v, p) => `<body class="vert" style="background:none">
<div style="position:absolute;left:0;right:0;top:0;height:675px;background:radial-gradient(ellipse at 50% 60%,#14705a,#073a2e)"></div>
<div style="position:absolute;left:0;right:0;top:675px;bottom:0;background:radial-gradient(ellipse at 50% 40%,#fffaf0,#efe5cc)"></div>
<div style="position:absolute;top:70px;left:0;right:0;text-align:center"><div class="sur">${esc(v.surtitre)}</div></div>
<div style="position:absolute;top:150px;left:0;right:0;text-align:center;color:#fbf6e9">
<div class="ico" style="width:200px;height:200px;margin:0 auto">${icone(v.a.icone)}</div>
<div style="font-family:Inter,sans-serif;font-size:24px;letter-spacing:.3em;color:#d9b65a;margin-top:26px">TEAM</div>
<h1 style="font-size:96px;font-weight:600;line-height:1">${esc(v.a.nom)}</h1><p style="font-size:34px;color:#e9dfc4;margin-top:12px">${esc(v.a.texte)}</p></div>
<div style="position:absolute;top:615px;left:50%;transform:translateX(-50%);width:120px;height:120px;border-radius:50%;background:linear-gradient(135deg,#f3dc8a,#d4af37 50%,#9c7a1e);box-shadow:0 0 0 8px #fbf6e9;display:flex;align-items:center;justify-content:center;font-family:Inter,sans-serif;font-weight:800;font-size:40px;color:#0c4a3c">VS</div>
<div style="position:absolute;top:760px;left:0;right:0;text-align:center;color:#0c4a3c">
<div style="font-family:Inter,sans-serif;font-size:24px;letter-spacing:.3em;color:#a8842a">TEAM</div>
<h1 style="font-size:96px;font-weight:600;line-height:1">${esc(v.b.nom)}</h1><p style="font-size:34px;color:#3d5a50;margin-top:12px">${esc(v.b.texte)}</p>
<div class="ico" style="width:170px;height:170px;margin:26px auto 0;filter:brightness(.55) saturate(1.4)">${icone(v.b.icone)}</div></div>
<div style="position:absolute;bottom:60px;left:0;right:0;text-align:center;color:#0c4a3c"><div style="font-family:Inter,sans-serif;font-weight:600;font-size:24px;letter-spacing:.12em;color:#a8842a">${esc(v.bouton)}</div><div class="marque" style="font-size:30px;margin-top:8px">Baraka <span style="color:#a8842a">Sélection</span></div></div></body>`,

  etapes: (v, p) => `<body class="ivoire"><div class="motif"></div><div class="cadre"></div>
<div class="centre" style="left:110px;right:110px"><div class="sur" style="text-align:center">${esc(v.surtitre)}</div>
<h1 style="text-align:center;font-weight:600;font-size:${taille(v.grand, [[30, 78], [0, 90, 90]])}px;line-height:1.08;margin-top:24px">${esc(v.grand)}</h1><div class="sep" style="margin:34px auto 40px"><i>✦</i></div>
${v.etapes.map((e, i) => `<div style="display:flex;gap:30px;align-items:flex-start;margin-bottom:${v.etapes.length > 3 ? 40 : 56}px">
<div style="flex:none;width:88px;height:88px;border-radius:50%;background:#0c5544;color:#f3dc8a;font-size:50px;font-weight:600;display:flex;align-items:center;justify-content:center">${i + 1}</div>
<div><div style="font-size:52px;font-weight:700;line-height:1.1">${esc(e[0])}</div><div style="font-size:36px;line-height:1.3;color:#3d5a50;margin-top:4px">${esc(e[1])}</div></div></div>`).join("")}
</div>${pied(v, p)}</body>`,

  saviez: (v, p) => `<body class="vert"><div class="motif"></div><div class="cadre"></div>
<div class="centre" style="left:120px;right:120px;text-align:center;align-items:center">
<div style="display:inline-block;border:1.5px solid #c9a74e;border-radius:40px;padding:14px 36px;font-family:Inter,sans-serif;font-weight:600;letter-spacing:.24em;font-size:24px;color:#e8c766">LE SAVIEZ-VOUS ?</div>
<div class="ico" style="width:220px;height:220px;margin:50px auto 10px">${icone(v.icone)}</div>
<h1 style="font-weight:600;font-size:${taille(v.grand, [[40, 76], [0, 88, 88]])}px;line-height:1.1;margin-top:20px">${esc(v.grand)}</h1><div class="sep"><i>✦</i></div>
<p style="font-size:40px;line-height:1.4;color:#efe6cf">${esc(v.texte)}</p></div>${pied(v, p)}</body>`,

  liste: (v, p) => `<body class="ivoire"><div class="motif"></div><div class="cadre"></div>
<div class="centre" style="left:100px;right:100px"><div class="sur" style="text-align:center">${esc(v.surtitre)}</div>
<h1 style="text-align:center;font-weight:600;font-size:86px;line-height:1.06;margin-top:22px">${esc(v.grand)}</h1><div class="sep" style="margin:30px auto 34px"><i>✦</i></div>
${v.lignes.map(l => `<div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(201,167,78,.5);padding:26px 6px">
<span style="font-size:48px;font-weight:600;font-style:italic">${esc(l[0])}</span><span style="font-family:Inter,sans-serif;font-size:30px;color:#0c5544;font-weight:500;text-align:right;max-width:520px">${esc(l[1])}</span></div>`).join("")}
</div>${pied(v, p)}</body>`
};

const html = p => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head>${MODELES[p.visuel.modele || "vedette"](p.visuel, p)}</html>`;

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
    console.log("✓", p.id, "(" + (p.visuel.modele || "vedette") + ")");
  }
  await nav.close();
})();
