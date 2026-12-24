/* Couverture de la page Facebook et image de partage du site (og-image).
   Usage : node facebook/page/generer.js */
const path = require("path");
const { chromium } = require("playwright");
const ICI = __dirname;
const IMAGES = [
  ["couverture.html", "couverture.png", 1640, 624],
  ["couverture.html", "couverture-1408.png", 1408, 737],
  ["partage.html", "../../assets/og-image.jpg", 1200, 630],
];
(async () => {
  const b = await chromium.launch();
  for (const [source, sortie, width, height] of IMAGES) {
    const p = await b.newPage({ viewport: { width, height } });
    await p.goto("file://" + path.join(ICI, source));
    await p.evaluate(() => document.fonts.ready);
    const jpeg = sortie.endsWith(".jpg") ? { type: "jpeg", quality: 90 } : {};
    await p.screenshot({ path: path.join(ICI, sortie), ...jpeg });
    await p.close();
    console.log("✓", sortie);
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
