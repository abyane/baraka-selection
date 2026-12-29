/* Générateur du site Baraka Sélection (français + anglais)
   Usage : node build.js   → produit le site complet dans le dossier _site/
   Données : donnees/config.js, produits.js, en.js, articles/ (FR), articles-en/ (EN). */
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const OUT = path.join(ROOT, "_site");
const lire = f => fs.readFileSync(path.join(ROOT, f), "utf8");

const { SITE, CATEGORIES, PRODUITS, SITE_EN, CATEGORIES_EN, BADGES_EN, PRODUITS_EN } = new Function(
  lire("donnees/config.js") + lire("donnees/produits.js") + lire("donnees/en.js") +
  "; return { SITE, CATEGORIES, PRODUITS, SITE_EN, CATEGORIES_EN, BADGES_EN, PRODUITS_EN };"
)();

const AUJ = new Date().toISOString().slice(0, 10);
const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* ---------- Langues ---------- */
const L = {
  fr: { dir: "", html: "fr-CA", og: "fr_CA", base: "", autre: "en", code: "EN", cadeaux: "cadeaux-aid.html", legal: "mentions-legales.html", apropos: "a-propos.html", aproposNom: "À propos",
    t: { produits: "Produits", guides: "Guides", cadeaux: "Cadeaux Aïd", voir: "Voir sur Amazon.ca", accueil: "Accueil",
      cats: "Catégories", divulg: "En tant que Partenaire Amazon, nous réalisons un bénéfice sur les achats remplissant les conditions requises. Les prix et la disponibilité sont ceux affichés sur Amazon.ca au moment de l'achat.",
      livraison: "Livraison et retours assurés par Amazon.ca, partout au Canada.", mentions: "Mentions légales et confidentialité", contact: "Contact",
      ariane: "Fil d'Ariane", menu: "Menu principal", majLe: "Mis à jour le", affil: "Contient des liens affiliés Amazon.ca", aLire: "À lire aussi",
      guidesLies: "Guides pour bien choisir", autresCats: "Autres catégories", lire: "Lire le guide →", langue: "English version", langueLabel: "Read in English" } },
  en: { dir: "en/", html: "en-CA", og: "en_CA", base: "../", autre: "fr", code: "FR", cadeaux: "eid-gift-ideas.html", legal: "legal-notice.html", apropos: "about-us.html", aproposNom: "About us",
    t: { produits: "Products", guides: "Guides", cadeaux: "Eid gifts", voir: "View on Amazon.ca", accueil: "Home",
      cats: "Categories", divulg: "As an Amazon Associate, we earn from qualifying purchases. Prices and availability are those shown on Amazon.ca at the time of purchase.",
      livraison: "Shipping and returns handled by Amazon.ca, across Canada.", mentions: "Legal notice and privacy", contact: "Contact",
      ariane: "Breadcrumb", menu: "Main menu", majLe: "Updated", affil: "Contains Amazon.ca affiliate links", aLire: "Read next",
      guidesLies: "Buying guides", autresCats: "Other categories", lire: "Read the guide →", langue: "Version française", langueLabel: "Lire en français" } }
};
// Adresses publiques sans « .html » : Cloudflare Pages sert /page pour page.html
const abs = (lg, f) => SITE.url + "/" + L[lg].dir + (f === "index.html" ? "" : f.replace(/\.html$/, ""));

/* ---------- Données traduites ---------- */
const catLg = (c, lg) => lg === "en" ? { ...c, ...CATEGORIES_EN[c.id] } : c;
const cat = (id, lg) => catLg(CATEGORIES.find(c => c.id === id), lg);
function prodLg(p, lg) {
  if (lg !== "en") return p.titre ? { ...p, nom: p.titre } : p;
  const tr = PRODUITS_EN[p.nom];
  return { ...p, nom: tr ? tr[0] : p.nom, desc: tr ? tr[1] : p.desc, badge: p.badge ? (BADGES_EN[p.badge] || p.badge) : "" };
}
function lienAmazon(p, lg) {
  const base = "https://" + SITE.domaineAmazon;
  const tag = encodeURIComponent(SITE.tagAmazon);
  const rechEn = lg === "en" && PRODUITS_EN[p.nom] && PRODUITS_EN[p.nom][2];
  if (rechEn) return `${base}/s?k=${encodeURIComponent(rechEn)}&tag=${tag}&language=en_CA`;
  // lien affilié choisi à la main (SiteStripe) ; lienSuspendu (posé par Cherif) = lien cassé, on renvoie vers la recherche en attendant
  if (p.lien && !p.lienSuspendu) return p.lien;
  const langue = lg === "en" ? "&language=en_CA" : "";
  return p.asin ? `${base}/dp/${p.asin}?tag=${tag}${langue}` : `${base}/s?k=${encodeURIComponent(p.recherche)}&tag=${tag}${langue}`;
}

/* ---------- Articles ---------- */
function chargerArticles(dossier) {
  const d = path.join(ROOT, dossier);
  if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).filter(f => f.endsWith(".html")).sort().map(f => {
    const brut = lire(dossier + "/" + f);
    const m = brut.match(/^<!--\s*([\s\S]*?)\s*-->/);
    return { ...JSON.parse(m[1]), fichier: f, corps: brut.slice(m[0].length) };
  }).sort((a, b) => (a.ordre || 99) - (b.ordre || 99));
}
const ARTICLES = { fr: chargerArticles("donnees/articles"), en: chargerArticles("donnees/articles-en") };
// Correspondance FR ↔ EN : chaque article anglais indique "fr": "<fichier français>"
const pair = {};
for (const a of ARTICLES.en) if (a.fr) { pair["fr:" + a.fr] = a.fichier; pair["en:" + a.fichier] = a.fr; }

/* ---------- Gabarits ---------- */
const slugProd = n => n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
function carte(p0, lg, plus) {
  const p = prodLg(p0, lg), c = cat(p0.cat, lg);
  return `<article class="carte" data-cat="${p0.cat}"${plus ? " data-plus hidden" : ""} data-texte="${esc((p.nom + " " + p.desc + " " + c.nom).toLowerCase())}">
  <div class="vis" aria-hidden="true">${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ""}<img src="${L[lg].base || ""}assets/ill/${p0.cat}.svg" alt="" width="110" height="110" loading="lazy"></div>
  <div class="corps"><h3>${esc(p.nom)}</h3><p>${esc(p.desc)}</p>
  <a class="btn" href="${esc(lienAmazon(p0, lg))}" target="_blank" rel="nofollow sponsored noopener" data-goatcounter-click="amazon-${slugProd(p0.nom)}" data-goatcounter-title="${esc(prodLg(p0, "fr").nom)}">${L[lg].t.voir}</a></div>
</article>`;
}
const grille = (liste, lg, vedette) => `<div class="grille">${liste.map(p => carte(p, lg, vedette && !p.badge)).join("\n")}</div>`;

// [[produits cats=priere,coran max=3]]  ou  [[produits noms="Nom français 1|Nom français 2"]] (noms français dans les deux langues)
function blocsProduits(html, lg) {
  return html.replace(/\[\[produits ([^\]]+)\]\]/g, (_, args) => {
    const a = {};
    args.replace(/(\w+)=("([^"]*)"|\S+)/g, (_, k, v, q) => (a[k] = q ?? v));
    let liste;
    if (a.noms) { const n = a.noms.split("|"); liste = n.map(x => PRODUITS.find(p => p.nom === x) || console.warn("⚠ Produit introuvable dans produits.js : " + x)).filter(Boolean); }
    else { const c = a.cats.split(","); liste = PRODUITS.filter(p => c.includes(p.cat)).slice(0, +a.max || 99); }
    return grille(liste, lg);
  });
}

function fil(items, lg) {
  const html = `<nav class="ariane" aria-label="${L[lg].t.ariane}">${items.map((it, i) =>
    i < items.length - 1 ? `<a href="${it.href}">${esc(it.nom)}</a> › ` : `<span>${esc(it.nom)}</span>`).join("")}</nav>`;
  const ld = { "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.nom, item: abs(lg, it.href) })) };
  return { html, ld };
}

function page({ lg, fichier, alt, titre, description, corps, ld = [], type = "website", robots = "index,follow" }) {
  const { t, base } = L[lg];
  const autre = L[lg].autre;
  // alt = fichier équivalent dans l'autre langue (null s'il n'existe pas : le bouton mène à l'accueil)
  const versAutre = f => (lg === "fr" ? "en/" : "../") + f;
  const hrefAutre = versAutre(alt || "index.html");
  const hreflang = alt ? [
    `<link rel="alternate" hreflang="${L[lg].html}" href="${abs(lg, fichier)}">`,
    `<link rel="alternate" hreflang="${L[autre].html}" href="${abs(autre, alt)}">`,
    `<link rel="alternate" hreflang="x-default" href="${abs("fr", lg === "fr" ? fichier : alt)}">`].join("\n") + "\n" : "";
  const slogan = lg === "en" ? SITE_EN.slogan : SITE.slogan;
  const C = CATEGORIES.map(c => catLg(c, lg));
  return `<!DOCTYPE html>
<html lang="${L[lg].html}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titre)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${robots}">
<link rel="canonical" href="${abs(lg, fichier)}">
${hreflang}<meta property="og:type" content="${type}">
<meta property="og:locale" content="${L[lg].og}">
<meta property="og:locale:alternate" content="${L[autre].og}">
<meta property="og:site_name" content="${esc(SITE.nom)}">
<meta property="og:title" content="${esc(titre)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${abs(lg, fichier)}">
<meta property="og:image" content="${SITE.url}/assets/og-image.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${SITE.googleVerification ? `<meta name="google-site-verification" content="${esc(SITE.googleVerification)}">\n` : ""}<link rel="icon" href="${base}assets/favicon.ico" sizes="48x48">
<link rel="icon" href="${base}assets/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${base}assets/apple-touch-icon.png">
<link rel="manifest" href="${base}assets/site.webmanifest">
<meta name="theme-color" content="#0f5c4d">
<link rel="stylesheet" href="${base}assets/style.css">
${ld.map(o => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join("\n")}
</head>
<body>
<header><div class="wrap">
<a class="logo" href="index.html"><img src="${base}assets/favicon.svg" alt="" width="34" height="34"> Baraka <span>Sélection</span></a>
<nav aria-label="${t.menu}"><a href="index.html#produits">${t.produits}</a><a href="guides.html">${t.guides}</a><a href="${cat("bakhour", lg).slug}.html">Bakhour</a><a href="${L[lg].cadeaux}">${t.cadeaux}</a><a class="langue" href="${hrefAutre}" hreflang="${L[autre].html}" lang="${L[autre].html}" title="${t.langueLabel}">${L[lg].code}</a></nav>
</div></header>
${corps}
<footer><div class="wrap">
<div class="pied-cols">
<div><strong>${esc(SITE.nom)}</strong><p>${esc(slogan)}. ${t.livraison}</p></div>
<div><strong>${t.cats}</strong><ul>${C.map(c => `<li><a href="${c.slug}.html">${esc(c.nom)}</a></li>`).join("")}</ul></div>
<div><strong>${t.guides}</strong><ul>${ARTICLES[lg].slice(0, 7).map(a => `<li><a href="${a.fichier}">${esc(a.court || a.titre)}</a></li>`).join("")}</ul></div>
</div>
<p class="divulg">${t.divulg}</p>
<p><a href="${L[lg].apropos}">${L[lg].aproposNom}</a> · <a href="${L[lg].legal}">${t.mentions}</a> · ${t.contact} : ${esc(SITE.email)} · © ${new Date().getFullYear()} ${esc(SITE.nom)} · <a href="${hrefAutre}" lang="${L[autre].html}">${t.langue}</a></p>
</div></footer>
<script src="${base}assets/site.js" defer></script>${SITE.goatcounter ? `\n<script data-goatcounter="https://${SITE.goatcounter}.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>` : ""}
</body>
</html>`;
}

/* ---------- Textes des pages fixes ---------- */
const TX = {
  fr: {
    accueilTitre: `${SITE.nom} | Tapis de prière, bakhour, Coran et cadeaux de l'Aïd au Canada`, desc: SITE.description,
    h1: "Produits islamiques sélectionnés pour vous, livrés partout au Canada",
    heroP: "Tapis de prière, Livre Saint, bakhour, mode pudique, décoration pour Ramadan et Aïd : nous repérons sur Amazon.ca les articles les mieux notés pour vous faire gagner du temps.",
    decouvrir: "Découvrir la sélection", lireGuides: "Lire nos guides", nosCats: "Nos catégories", nosCatsP: "Choisissez un univers pour voir toute la sélection.",
    toute: "Toute la sélection", vedette: "Nos coups de cœur", voirTout: n => `Voir les ${n} produits`, nb: n => `${n} produits, livraison et retours gérés par Amazon.ca.`, rech: "Rechercher un produit", ph: "Rechercher : tapis, coran, bakhour, hijab…",
    vide: "Aucun produit trouvé.", nosGuides: "Nos guides d'achat", nosGuidesP: "Des conseils honnêtes pour bien choisir.",
    pourquoi: "Pourquoi Baraka Sélection ?",
    apropos: `<p>Trouver un beau tapis de prière, un bakhour de qualité ou un Coran adapté à un enfant n'est pas toujours simple au Canada : les boutiques spécialisées sont rares hors de Montréal, Toronto ou Ottawa, et Amazon propose des milliers d'articles de qualité très inégale. Baraka Sélection fait le tri pour vous. Nous regroupons les produits les plus appréciés des acheteurs, par thème, avec des guides pour comprendre ce qui fait la différence.</p>
<p>Vous commandez directement sur Amazon.ca : mêmes prix, même livraison (rapide avec Prime) et mêmes conditions de retour. Lorsque vous passez par nos liens, Amazon nous reverse une petite commission, sans aucun coût supplémentaire pour vous. C'est ce qui permet au site d'exister.</p>`,
    guidesTitre: `Guides d'achat : tapis de prière, bakhour, Coran, Aïd | ${SITE.nom}`,
    guidesDesc: "Tous nos guides d'achat et conseils pour bien choisir vos produits islamiques au Canada : tapis de prière, bakhour, Coran pour enfant, cadeaux de l'Aïd, Ramadan.",
    guidesH1: "Nos guides d'achat", guidesIntro: "Des conseils concrets pour bien choisir, que vous prépariez le Ramadan, cherchiez un cadeau pour l'Aïd ou découvriez le bakhour.",
    aproposTitre: "À propos de Baraka Sélection : qui sommes-nous ?",
    aproposDesc: "Une petite équipe de Montréal qui sélectionne sur Amazon.ca des produits islamiques fiables pour la communauté musulmane du Canada.",
    aproposH1: "À propos de Baraka Sélection",
    aproposCorps: `<p class="bismillah">Bismillah ar-Rahman ar-Rahim.</p>
<p>Nous sommes une petite équipe musulmane de Montréal qui a créé Baraka Sélection pour une raison simple : nous ne trouvions pas facilement ce dont nos familles avaient besoin.</p>
<h2>Pourquoi ce site ?</h2>
<p>Au Canada, les boutiques islamiques sont rares en dehors de quelques quartiers, et sur Amazon, les bons produits côtoient beaucoup d'articles décevants. Nous avons nous-mêmes été déçus par des achats en ligne. Chaque Ramadan et chaque Aïd, il fallait chercher longtemps pour offrir quelque chose de beau à nos proches.</p>
<p>Nous avons donc voulu un seul endroit, simple, qui réunit tout ce qui accompagne la vie d'un foyer musulman : la prière, le Coran, le Ramadan, les enfants, la mode pudique, les parfums, la décoration et le bakhour.</p>
<h2>Comment nous choisissons les produits</h2>
<ul>
<li>Une note d'au moins 3 étoiles, avec de nombreux avis.</li>
<li>Un vendeur fiable : vendu ou expédié par Amazon de préférence.</li>
<li>La lecture des avis négatifs récents, pour repérer les défauts et les contrefaçons.</li>
<li>Une livraison rapide partout au Canada, avec les retours gérés par Amazon.ca.</li>
</ul>
<p>Nous ne vendons rien nous-mêmes. Lorsque vous achetez par nos liens, Amazon nous verse une petite commission, sans aucun coût supplémentaire pour vous. Cela nous permet de faire vivre le site.</p>
<p class="baraka">Nous demandons à Allah de mettre la baraka dans chaque foyer qui nous fait confiance, dans vos prières, vos repas partagés et vos moments en famille.</p>`,
    legalTitre: "Mentions légales et confidentialité",
    legalCorps: `<h2>Éditeur</h2><p>${esc(SITE.nom)}, site exploité depuis Montréal (Québec, Canada). Contact : ${esc(SITE.email)}.</p>
<h2>Hébergement</h2><p>Cloudflare Pages, Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, États-Unis.</p>
<h2>Affiliation Amazon</h2><p>En tant que Partenaire Amazon, nous réalisons un bénéfice sur les achats remplissant les conditions requises. Les liens « Voir sur Amazon.ca » sont des liens affiliés : ils ne changent pas le prix que vous payez. Amazon et le logo Amazon sont des marques de commerce d'Amazon.com, Inc. ou de ses sociétés affiliées.</p>
<h2>Prix et disponibilité</h2><p>Les prix et la disponibilité des produits sont fixés par Amazon.ca et peuvent changer à tout moment. Seules les informations affichées sur Amazon.ca au moment de l'achat font foi.</p>
<h2>Données personnelles</h2><p>Ce site ne collecte aucune donnée personnelle et ne dépose aucun cookie. Nous mesurons les visites et les clics de façon anonyme avec GoatCounter, qui ne conserve aucune donnée personnelle et n'utilise aucun cookie. En cliquant sur un lien Amazon, vous êtes redirigé vers Amazon.ca, qui peut déposer ses propres cookies selon sa politique de confidentialité.</p>`
  },
  en: {
    accueilTitre: `${SITE.nom} | Prayer rugs, bakhoor, Quran and Eid gifts in Canada`, desc: SITE_EN.description,
    h1: "Islamic products hand-picked for you, delivered across Canada",
    heroP: "Prayer rugs, the Holy Book, bakhoor, modest fashion, Ramadan and Eid decor: we find the best-rated items on Amazon.ca to save you time.",
    decouvrir: "Browse the selection", lireGuides: "Read our guides", nosCats: "Our categories", nosCatsP: "Pick a category to see the full selection.",
    toute: "The full selection", vedette: "Our top picks", voirTout: n => `See all ${n} products`, nb: n => `${n} products, shipping and returns handled by Amazon.ca.`, rech: "Search for a product", ph: "Search: prayer rug, Quran, bakhoor, hijab…",
    vide: "No products found.", nosGuides: "Our buying guides", nosGuidesP: "Honest advice to help you choose.",
    pourquoi: "Why Baraka Sélection?",
    apropos: `<p>Finding a beautiful prayer rug, quality bakhoor or the right Quran for a child isn't always easy in Canada: specialised shops are rare outside Toronto, Montreal or Ottawa, and Amazon lists thousands of items of very uneven quality. Baraka Sélection does the sorting for you. We gather the products buyers love most, by theme, with guides that explain what makes the difference.</p>
<p>You order directly on Amazon.ca: same prices, same shipping (fast with Prime) and same return policy. When you use our links, Amazon pays us a small commission at no extra cost to you. That is what keeps this site running.</p>`,
    guidesTitre: `Buying guides: prayer rugs, bakhoor, Quran, Eid | ${SITE.nom}`,
    guidesDesc: "All our buying guides and tips to choose Islamic products in Canada: prayer rugs, bakhoor, Quran for kids, Eid gifts, Ramadan.",
    guidesH1: "Our buying guides", guidesIntro: "Practical advice to help you choose, whether you are getting ready for Ramadan, looking for an Eid gift or discovering bakhoor.",
    aproposTitre: "About Baraka Sélection: who we are",
    aproposDesc: "A small team from Montreal selecting reliable Islamic products on Amazon.ca for the Muslim community in Canada.",
    aproposH1: "About Baraka Sélection",
    aproposCorps: `<p class="bismillah">Bismillah ar-Rahman ar-Rahim.</p>
<p>We are a small Muslim team from Montreal who created Baraka Sélection for a simple reason: we could not easily find what our families needed.</p>
<h2>Why this site?</h2>
<p>In Canada, Islamic shops are rare outside a few neighbourhoods, and on Amazon good products sit next to many disappointing ones. We have been let down by online purchases ourselves. Every Ramadan and every Eid, it took a long search to give our loved ones something beautiful.</p>
<p>So we wanted one simple place that brings together everything for a Muslim home: prayer, the Quran, Ramadan, kids, modest fashion, fragrances, home decor and bakhoor.</p>
<h2>How we choose products</h2>
<ul>
<li>A rating of at least 3 stars, with many reviews.</li>
<li>A reliable seller: sold or shipped by Amazon whenever possible.</li>
<li>A close read of recent negative reviews, to spot defects and counterfeits.</li>
<li>Fast delivery across Canada, with returns handled by Amazon.ca.</li>
</ul>
<p>We do not sell anything ourselves. When you buy through our links, Amazon pays us a small commission at no extra cost to you. That is what keeps the site running.</p>
<p class="baraka">We ask Allah to place baraka in every home that trusts us: in your prayers, your shared meals and your family moments.</p>`,
    legalTitre: "Legal notice and privacy",
    legalCorps: `<h2>Publisher</h2><p>${esc(SITE.nom)}, a website run from Montreal, Quebec, Canada. Contact: ${esc(SITE.email)}.</p>
<h2>Hosting</h2><p>Cloudflare Pages, Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, USA.</p>
<h2>Amazon affiliate disclosure</h2><p>As an Amazon Associate, we earn from qualifying purchases. The "View on Amazon.ca" links are affiliate links: they do not change the price you pay. Amazon and the Amazon logo are trademarks of Amazon.com, Inc. or its affiliates.</p>
<h2>Prices and availability</h2><p>Product prices and availability are set by Amazon.ca and may change at any time. Only the information shown on Amazon.ca at the time of purchase applies.</p>
<h2>Personal data</h2><p>This site does not collect any personal data and sets no cookies. We measure visits and clicks anonymously with GoatCounter, which stores no personal data and uses no cookies. When you click an Amazon link, you are taken to Amazon.ca, which may set its own cookies under its privacy policy.</p>`
  }
};

/* ---------- Pages ---------- */
const pages = [];
/* ---------- Épingles Pinterest (Baulo) : images affichées en bas des pages FR, pour « Enregistrer depuis l'URL » ---------- */
const PINS = JSON.parse(fs.readFileSync(path.join(ROOT, "donnees/pinterest.json"), "utf8")).epingles;
function epingles(fichier, lg) {
  if (lg !== "fr") return "";
  const l = PINS.filter(p => p.page === fichier && fs.existsSync(path.join(ROOT, "assets/pins", p.id + ".jpg")));
  if (!l.length) return "";
  return `<div class="epingles">${l.map(p => `<figure class="epingle"><img src="assets/pins/${p.id}.jpg" alt="${esc(p.alt || p.titre)}" data-pin-description="${esc(p.description)}" width="500" height="750" loading="lazy"></figure>`).join("")}<p class="epingles-txt">Gardez ces idées sur Pinterest</p></div>`;
}

for (const lg of ["fr", "en"]) {
  const x = TX[lg], t = L[lg].t, autre = L[lg].autre;
  const C = CATEGORIES.map(c => catLg(c, lg));

  pages.push({ lg, fichier: "index.html", alt: "index.html", titre: x.accueilTitre, description: x.desc,
    ld: [{ "@context": "https://schema.org", "@type": "WebSite", name: SITE.nom, url: abs(lg, "index.html"), inLanguage: L[lg].html, description: x.desc },
         { "@context": "https://schema.org", "@type": "Organization", name: SITE.nom, url: SITE.url + "/", logo: SITE.url + "/assets/favicon-512.png" }],
    corps: `<div class="hero"><div class="wrap">
  <h1>${x.h1}</h1>
  <p>${x.heroP}</p>
  <a class="btn" href="#produits">${x.decouvrir}</a> <a class="btn ghost" href="guides.html">${x.lireGuides}</a>
</div></div>
<main class="wrap">
${lg === "fr" ? `<a class="vu-video" href="tasbih.html"><img src="assets/pubs/tasbih-vignette.jpg" alt="" width="72" height="96"><span><b>Vu dans notre vidéo : le tasbih en bois de santal</b><small>99 perles, au parfum délicat</small></span><i>Voir le produit</i></a>\n` : ""}<section><h2>${x.nosCats}</h2><p class="sous">${x.nosCatsP}</p>
<div class="cats">${C.map(c => `<a class="cat" href="${c.slug}.html"><span class="ic" aria-hidden="true"><img src="${L[lg].base || ""}assets/ill/${c.id}.svg" alt="" width="64" height="64" loading="lazy"></span><b>${esc(c.nom)}</b><small>${esc(c.texte)}</small></a>`).join("")}</div></section>
<section id="produits"><h2>${x.vedette}</h2><p class="sous">${x.nb(PRODUITS.length)}</p>
<div class="filtres"><label class="sr" for="q">${x.rech}</label><input id="q" type="search" placeholder="${x.ph}"></div>
${grille(PRODUITS, lg, true)}<p class="vide" id="vide" hidden>${x.vide}</p>
<p class="voir-tout"><button class="btn sec" id="tout" type="button">${x.voirTout(PRODUITS.length)}</button></p></section>
<section><h2>${x.nosGuides}</h2><p class="sous">${x.nosGuidesP}</p>
<div class="guides">${ARTICLES[lg].map(a => `<a class="guide" href="${a.fichier}"><h3>${esc(a.titre)}</h3><p>${esc(a.description)}</p><span>${t.lire}</span></a>`).join("")}</div></section>
<section class="apropos"><h2>${x.pourquoi}</h2>${x.apropos}<p><a href="${L[lg].apropos}">${L[lg].aproposNom} →</a></p></section>
</main>` });

  // Page du tasbih vu dans la vidéo : c'est elle que visent les « lien en bio » (Instagram, TikTok, YouTube)
  if (lg === "fr") {
    const p = PRODUITS.find(y => y.nom === "Chapelet (misbaha) 99 perles");
    const a = fil([{ nom: t.accueil, href: "index.html" }, { nom: "Prière", href: cat("priere", lg).slug + ".html" }, { nom: "Tasbih en bois de santal", href: "tasbih.html" }], lg);
    pages.push({ lg, fichier: "tasbih.html", alt: null, titre: `Tasbih en bois de santal, 99 perles | ${SITE.nom}`,
      description: "Le tasbih de notre vidéo : 99 perles de 8 mm en bois de santal, au parfum délicat. À commander sur Amazon.ca.", ld: [a.ld],
      corps: `<main class="wrap"><section>${a.html}<div class="fiche">
<video src="assets/pubs/tasbih-site.mp4" poster="assets/pubs/tasbih.jpg" width="720" height="1280" autoplay muted loop playsinline controls></video>
<div><p class="sur">Vu dans notre vidéo</p><h1>Tasbih en bois de santal, 99 perles</h1>
<p class="intro">${esc(p.desc)}</p>
<p><a class="btn grand" href="${esc(lienAmazon(p, lg))}" target="_blank" rel="nofollow sponsored noopener" data-goatcounter-click="amazon-tasbih-video" data-goatcounter-title="Tasbih (page vidéo)">Voir le tasbih sur Amazon.ca</a></p>
<p class="meta">Lien affilié : en tant que Partenaire Amazon, nous réalisons un bénéfice sur les achats remplissant les conditions requises. Le prix ne change pas pour vous. La vidéo est une image de synthèse, le modèle vendu peut différer.</p>
<p><a href="${cat("priere", lg).slug}.html">Voir aussi nos tapis de prière et accessoires</a></p></div>
</div></section></main>` });
  }

  for (const c of C) {
    const f = c.slug + ".html";
    const a = fil([{ nom: t.accueil, href: "index.html" }, { nom: c.nom, href: f }], lg);
    const guidesLies = ARTICLES[lg].filter(g => (g.cats || []).includes(c.id));
    pages.push({ lg, fichier: f, alt: cat(c.id, autre).slug + ".html", titre: `${c.titre} | ${SITE.nom}`, description: c.intro.slice(0, 155),
      ld: [a.ld, { "@context": "https://schema.org", "@type": "CollectionPage", name: c.titre, url: abs(lg, f), inLanguage: L[lg].html }],
      corps: `<main class="wrap"><section>${a.html}
<h1>${esc(c.titre)}</h1><p class="intro">${esc(c.intro)}</p>
${grille(PRODUITS.filter(p => p.cat === c.id), lg)}
${epingles(f, lg)}
${guidesLies.length ? `<h2>${t.guidesLies}</h2><ul class="liste-guides">${guidesLies.map(g => `<li><a href="${g.fichier}">${esc(g.titre)}</a></li>`).join("")}</ul>` : ""}
<h2>${t.autresCats}</h2><p class="autres">${C.filter(y => y !== c).map(y => `<a href="${y.slug}.html">${esc(y.nom)}</a>`).join(" · ")}</p>
</section></main>` });
  }

  for (const ar of ARTICLES[lg]) {
    const a = fil([{ nom: t.accueil, href: "index.html" }, { nom: t.guides, href: "guides.html" }, { nom: ar.court || ar.titre, href: ar.fichier }], lg);
    const autres = ARTICLES[lg].filter(y => y !== ar).slice(0, 3);
    const maj = ar.maj || ar.date;
    const dateTxt = new Date(maj + "T12:00:00").toLocaleDateString(L[lg].html, { day: "numeric", month: "long", year: "numeric" });
    pages.push({ lg, fichier: ar.fichier, alt: pair[lg + ":" + ar.fichier] || null, type: "article", titre: `${ar.titre} | ${SITE.nom}`, description: ar.description,
      ld: [a.ld, { "@context": "https://schema.org", "@type": "Article", headline: ar.titre, description: ar.description,
        datePublished: ar.date, dateModified: maj, inLanguage: L[lg].html, image: SITE.url + "/assets/og-image.jpg",
        author: { "@type": "Organization", name: SITE.nom, url: SITE.url + "/" },
        publisher: { "@type": "Organization", name: SITE.nom, logo: { "@type": "ImageObject", url: SITE.url + "/assets/favicon-512.png" } },
        mainEntityOfPage: abs(lg, ar.fichier) }],
      corps: `<main class="wrap"><section><article class="article">${a.html}
<h1>${esc(ar.titre)}</h1>
<p class="meta">${t.majLe} ${dateTxt} · ${t.affil}</p>
${blocsProduits(ar.corps, lg)}
${epingles(ar.fichier, lg)}
<aside class="a-lire"><h2>${t.aLire}</h2><ul>${autres.map(y => `<li><a href="${y.fichier}">${esc(y.titre)}</a></li>`).join("")}</ul></aside>
</article></section></main>` });
  }

  {
    const a = fil([{ nom: t.accueil, href: "index.html" }, { nom: t.guides, href: "guides.html" }], lg);
    pages.push({ lg, fichier: "guides.html", alt: "guides.html", titre: x.guidesTitre, description: x.guidesDesc, ld: [a.ld],
      corps: `<main class="wrap"><section>${a.html}<h1>${x.guidesH1}</h1>
<p class="intro">${x.guidesIntro}</p>
<div class="guides">${ARTICLES[lg].map(y => `<a class="guide" href="${y.fichier}"><h2>${esc(y.titre)}</h2><p>${esc(y.description)}</p><span>${t.lire}</span></a>`).join("")}</div></section></main>` });
  }

  { const a = fil([{ nom: t.accueil, href: "index.html" }, { nom: L[lg].aproposNom, href: L[lg].apropos }], lg);
    pages.push({ lg, fichier: L[lg].apropos, alt: L[autre].apropos, titre: `${x.aproposTitre}`, description: x.aproposDesc,
      ld: [a.ld, { "@context": "https://schema.org", "@type": "AboutPage", name: x.aproposH1, url: abs(lg, L[lg].apropos), inLanguage: L[lg].html,
        about: { "@type": "Organization", name: SITE.nom, url: SITE.url + "/", email: SITE.email, address: { "@type": "PostalAddress", addressLocality: "Montréal", addressRegion: "QC", addressCountry: "CA" } } }],
      corps: `<main class="wrap"><section>${a.html}<div class="article"><h1>${x.aproposH1}</h1>${x.aproposCorps}</div></section></main>` }); }
  pages.push({ lg, fichier: L[lg].legal, alt: L[autre].legal, robots: "noindex,follow", titre: `${x.legalTitre} | ${SITE.nom}`, description: x.legalTitre,
    corps: `<main class="wrap"><section><div class="article"><h1>${x.legalTitre}</h1>${x.legalCorps}</div></section></main>` });
}

/* ---------- Écriture ---------- */
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, "en"), { recursive: true });
fs.cpSync(path.join(ROOT, "assets"), path.join(OUT, "assets"), { recursive: true });
for (const p of pages) fs.writeFileSync(path.join(OUT, L[p.lg].dir, p.fichier), page(p));

const indexables = pages.filter(p => p.robots !== "noindex,follow");
fs.writeFileSync(path.join(OUT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
  indexables.map(p => {
    const ar = ARTICLES[p.lg].find(a => a.fichier === p.fichier);
    const au = L[p.lg].autre;
    const alt = p.alt ? `\n    <xhtml:link rel="alternate" hreflang="${L[p.lg].html}" href="${abs(p.lg, p.fichier)}"/>\n    <xhtml:link rel="alternate" hreflang="${L[au].html}" href="${abs(au, p.alt)}"/>` : "";
    return `  <url><loc>${abs(p.lg, p.fichier)}</loc><lastmod>${ar ? (ar.maj || ar.date) : AUJ}</lastmod>${alt}</url>`;
  }).join("\n") + `\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, "404.html"), page({ lg: "fr", fichier: "404.html", alt: null, robots: "noindex", titre: `Page introuvable / Page not found | ${SITE.nom}`, description: "Page introuvable.",
  corps: `<main class="wrap"><section class="article"><h1>Page introuvable / Page not found</h1><p>Cette page n'existe pas ou a été déplacée. This page does not exist or has moved.</p><p><a class="btn" href="${SITE.url}/">Accueil / Home</a></p></section></main>` }));
fs.writeFileSync(path.join(OUT, ".nojekyll"), "");
const nb = lg => pages.filter(p => p.lg === lg).length;
console.log(`Site généré : ${nb("fr")} pages FR, ${nb("en")} pages EN, ${PRODUITS.length} produits, ${ARTICLES.fr.length} + ${ARTICLES.en.length} articles → _site/`);
const manquants = PRODUITS.filter(p => !PRODUITS_EN[p.nom]).map(p => p.nom);
if (manquants.length) console.warn("⚠ Produits sans traduction anglaise : " + manquants.join(", "));
const sansEn = ARTICLES.fr.filter(a => !pair["fr:" + a.fichier]).map(a => a.fichier);
if (sansEn.length) console.warn("⚠ Guides sans version anglaise : " + sansEn.join(", "));
