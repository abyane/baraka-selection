// Cherif, la vigie des liens affiliés de Baraka Sélection (fiche : amazon/CHERIF.md).
// Module du Worker « baraka-rappel-publications ». Toutes les 48 h (les jours impairs du mois,
// heure de Montréal), les 4 crons de 13 h, 14 h, 22 h et 23 h UTC contrôlent chacun un quart
// des produits (limite de 50 sous-requêtes par exécution sur le plan gratuit). Le dernier fait
// le rapport : e-mail tout de suite s'il y a un lien à corriger, sinon un bilan par semaine.
// Pour chaque lien SiteStripe (link.amazon/…) : il doit rediriger vers une fiche produit
// amazon.ca, avec le tag ideescadeau0b-20, et toujours vers le même produit (ASIN) que la
// référence enregistrée au premier passage. Si la fiche Amazon est lisible, Cherif vérifie
// aussi qu'elle existe encore, son titre et sa disponibilité.
// Mémoire (KV « CHERIF ») : references (ASIN + titre par produit), lot:<date>:<n>, dernier-rapport.
import { EmailMessage } from "cloudflare:email";

const NOM = "Cherif";
const TAG = "ideescadeau0b-20";
const SRC = "https://raw.githubusercontent.com/abyane/baraka-selection/main/donnees/produits.js";
const SITE = "https://barakaselection.ca";
export const CRONS_CHERIF = ["0 13 * * *", "0 14 * * *", "0 22 * * *", "0 23 * * *"]; // lots 0 à 3
// Jour de vigie : un jour sur deux (jours impairs du mois ; le 31 puis le 1er font exception).
export const jourDeVigie = date => +date.slice(8, 10) % 2 === 1;
const BILAN_JOURS = 6; // sans problème, un bilan par e-mail au plus tous les 6 jours
const UA = { "User-Agent": "Mozilla/5.0 (compatible; cherif-baraka-selection; +https://barakaselection.ca)", "Accept-Language": "fr-CA,fr;q=0.9" };

const enc = s => "=?UTF-8?B?" + btoa(String.fromCharCode(...new TextEncoder().encode(s))) + "?=";
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/.{76}/g, "$&\r\n");
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const jourFr = d => new Date(d + "T12:00:00Z").toLocaleDateString("fr-CA", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
let budget = 0; // sous-requêtes restantes dans cette exécution (plan gratuit : 50, les récaps en prennent quelques-unes)
const decode = s => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();

// Lit la liste des produits du site (donnees/produits.js sur la branche main).
export function lireProduits(src) {
  const out = [];
  for (const l of src.split("\n")) {
    if (!/^\s*\{\s*cat:"/.test(l)) continue;
    const champ = k => (l.match(new RegExp(k + ':"([^"]*)"')) || [])[1];
    out.push({ nom: champ("nom"), titre: champ("titre") || champ("nom"), lien: champ("lien"), suspendu: champ("lienSuspendu") });
  }
  return out;
}

// Analyse une adresse amazon.ca : fiche produit ? quel ASIN ? quel tag ?
export function analyserUrl(u) {
  let url;
  try { url = new URL(u); } catch { return { amazon: false }; }
  const amazon = /(^|\.)amazon\.ca$/.test(url.hostname);
  const asin = (url.pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d|exec\/obidos\/ASIN)\/([A-Z0-9]{10})(?:[/?]|$)/i) || [])[1];
  return { amazon, asin: asin && asin.toUpperCase(), tag: url.searchParams.get("tag"), recherche: url.pathname.startsWith("/s") };
}

// Suit les redirections du lien court jusqu'à amazon.ca, sans ouvrir la fiche.
async function suivre(lien) {
  let u = lien;
  for (let i = 0; i < 3; i++) {
    let r;
    budget--;
    try { r = await fetch(u, { redirect: "manual", headers: UA }); } catch (e) { return { erreur: String(e && e.message || e), url: u }; }
    const loc = r.headers.get("location");
    await r.body?.cancel();
    if (r.status >= 300 && r.status < 400 && loc) {
      u = new URL(loc, u).href;
      if (analyserUrl(u).amazon) return { url: u, code: r.status };
      continue;
    }
    return { url: u, code: r.status };
  }
  return { url: u, code: 0, erreur: "trop de redirections" };
}

// Lit la fiche Amazon si Amazon la sert (sinon : « non lisible », ce n'est pas une panne du lien).
async function lireFiche(url) {
  try {
    budget -= 2;
    const r = await fetch(url, { headers: UA, redirect: "follow" });
    const h = (await r.text()).slice(0, 500000);
    if (r.status === 404 || /Page introuvable|Looking for something\?|We couldn't find that page|Nous n'avons pas trouvé/i.test(h)) return { existe: false };
    if (r.status !== 200 || /captcha|api-services-support@amazon|Robot Check|Toutes nos excuses/i.test(h)) return { lisible: false, code: r.status };
    const titre = decode((h.match(/id="productTitle"[^>]*>([\s\S]*?)<\/span>/) || [])[1] || "");
    const dispo = decode(((h.match(/id="availability"[^>]*>([\s\S]{0,600}?)<\/div>/) || [])[1] || "").replace(/<[^>]+>/g, " "));
    const indispo = /Actuellement indisponible|Currently unavailable|Temporairement en rupture|Temporarily out of stock|n'est pas disponible|not available/i.test(dispo) || /id="outOfStock"/.test(h);
    const canon = (h.match(/<link rel="canonical" href="([^"]+)"/) || [])[1] || "";
    return { lisible: !!titre, existe: true, titre, indispo, dispo, asinPage: analyserUrl(canon).asin };
  } catch (e) {
    return { lisible: false, erreur: String(e && e.message || e) };
  }
}

const mots = s => new Set(String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter(w => w.length > 3));
const ressemblance = (a, b) => { const A = mots(a), B = mots(b); if (!A.size || !B.size) return 1; let n = 0; for (const w of A) if (B.has(w)) n++; return n / Math.min(A.size, B.size); };

// Contrôle complet d'un produit. gravite : "ok" | "attention" | "grave".
export async function controler(p, ref, lire = true) {
  const res = { nom: p.nom, titre: p.titre, lien: p.lien, gravite: "ok", constats: [] };
  const pb = (g, t) => { res.constats.push(t); if (g === "grave" || res.gravite === "ok") res.gravite = g; };
  if (p.suspendu) { res.gravite = "attention"; res.constats.push("Lien suspendu sur le site (" + p.suspendu + ") : le site renvoie vers une recherche Amazon en attendant un nouveau lien."); res.suspendu = true; }
  if (!p.lien) { pb("attention", "Pas de lien SiteStripe : le site renvoie vers une recherche Amazon."); return res; }
  const s = await suivre(p.lien);
  res.urlFinale = s.url;
  if (s.erreur) { pb("grave", "Le lien ne répond pas (" + s.erreur + ")."); return res; }
  const a = analyserUrl(s.url);
  res.asin = a.asin;
  if (!a.amazon) { pb("grave", `Le lien ne mène plus à Amazon.ca (réponse ${s.code}${s.url !== p.lien ? ", vers " + s.url : ""}).`); return res; }
  if (!a.asin) pb("grave", a.recherche ? "Le lien mène à une recherche Amazon, plus à une fiche produit." : "Le lien mène à Amazon.ca mais plus à une fiche produit.");
  if (a.tag !== TAG) pb("grave", a.tag ? `Mauvais identifiant partenaire (${a.tag} au lieu de ${TAG}) : les ventes ne seraient pas créditées.` : `L'identifiant partenaire ${TAG} a disparu du lien : les ventes ne seraient pas créditées.`);
  if (ref && a.asin && ref.asin && ref.asin !== a.asin) pb("grave", `Le lien pointe vers un autre produit qu'avant (ASIN ${ref.asin} → ${a.asin}).`);
  if (!a.asin) return res;
  const f = lire ? await lireFiche(s.url) : { lisible: false };
  res.lisible = !!f.lisible;
  if (f.existe === false) { pb("grave", "La fiche Amazon n'existe plus (page introuvable)."); return res; }
  if (!f.lisible) { res.constats.push("Fiche Amazon non lisible par le robot (Amazon l'a bloqué) : lien et produit vérifiés par l'adresse seulement."); return res; }
  res.titreAmazon = f.titre;
  if (f.asinPage && f.asinPage !== a.asin) pb("attention", `Amazon redirige vers une autre variante (ASIN ${a.asin} → ${f.asinPage}).`);
  if (f.indispo) pb("attention", "Produit indisponible sur Amazon.ca" + (f.dispo ? ` (« ${f.dispo.slice(0, 120)} »)` : "") + ".");
  if (ref && ref.titreAmazon && ressemblance(ref.titreAmazon, f.titre) < 0.5) pb("attention", `Le titre Amazon a changé : « ${ref.titreAmazon.slice(0, 90)} » → « ${f.titre.slice(0, 90)} ».`);
  if (!ref && ressemblance(p.titre, f.titre) === 0) pb("attention", `À confirmer : la fiche Amazon (« ${f.titre.slice(0, 90)} ») ne ressemble pas au produit du site (« ${p.titre} »).`);
  return res;
}

// Contrôle d'un lot (0 à 3). Les produits sont répartis par position : i % 4 === lot.
export async function lotCherif(env, date, lot) {
  budget = 40;
  const src = await (await fetch(SRC, { headers: { "User-Agent": "cherif-baraka-selection" } })).text();
  const produits = lireProduits(src);
  const refs = (await env.CHERIF.get("references", "json")) || {};
  const miens = produits.filter((_, i) => i % 4 === lot);
  const out = [];
  for (const [k, p] of miens.entries()) {
    const restants = miens.length - k - 1;
    const r = await controler(p, refs[p.nom], budget - restants * 3 >= 5); // garder de quoi suivre tous les liens du lot
    // Première référence : l'ASIN du lien (et le titre Amazon si lisible). Elle n'est jamais écrasée
    // par un changement d'ASIN, pour que l'alerte reste visible tant que ce n'est pas corrigé.
    const ref = refs[p.nom];
    if (r.asin && (!ref || ref.lien !== p.lien)) { refs[p.nom] = { lien: p.lien, asin: r.asin, titreAmazon: r.titreAmazon || "", depuis: date }; r.nouvelleReference = true; }
    else if (ref && r.titreAmazon && !ref.titreAmazon) ref.titreAmazon = r.titreAmazon;
    out.push(r);
  }
  await env.CHERIF.put("references", JSON.stringify(refs));
  await env.CHERIF.put(`lot:${date}:${lot}`, JSON.stringify({ date, lot, total: produits.length, resultats: out }), { expirationTtl: 60 * 86400 });
  return out;
}

function ligne(r) {
  const c = { ok: "#2e7d32", attention: "#d4af37", grave: "#c62828" }[r.gravite];
  return `<tr><td style="padding:6px 10px 6px 0;vertical-align:top"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${c}"></span></td>
<td style="padding:6px 0;font:14px/1.45 Georgia,serif;color:#1d2b26"><b>${esc(r.titre)}</b>${r.asin ? ` <span style="color:#6b6b6b">· ${esc(r.asin)}</span>` : ""}<br>${r.constats.map(esc).join("<br>")}<br><a href="${esc(r.lien || "")}" style="color:#0c5544;font-size:12px">${esc(r.lien || "")}</a></td></tr>`;
}

async function envoyer(env, sujet, html) {
  const raw = ["From: " + enc(NOM + " · Baraka Sélection") + " <contact@barakaselection.ca>", "To: " + env.DEST, "Subject: " + enc(sujet),
    "Date: " + new Date().toUTCString(), "Message-ID: <" + crypto.randomUUID() + "@barakaselection.ca>", "MIME-Version: 1.0",
    "Content-Type: text/html; charset=UTF-8", "Content-Transfer-Encoding: base64", "", b64(html)].join("\r\n");
  await env.MAIL.send(new EmailMessage("contact@barakaselection.ca", env.DEST, raw));
}

// Rassemble les 4 lots du jour, garde le rapport pour la revue et envoie l'e-mail
// (toujours s'il y a un lien à corriger, sinon seulement si le dernier bilan date de 6 jours ou plus).
export async function rapportCherif(env, date) {
  const lots = await Promise.all([0, 1, 2, 3].map(n => env.CHERIF.get(`lot:${date}:${n}`, "json")));
  const R = lots.filter(Boolean).flatMap(l => l.resultats);
  const manquants = [0, 1, 2, 3].filter(n => !lots[n]);
  const graves = R.filter(r => r.gravite === "grave"), attention = R.filter(r => r.gravite === "attention");
  const lisibles = R.filter(r => r.lisible).length, nouvelles = R.filter(r => r.nouvelleReference).length;
  await env.CHERIF.put("dernier-rapport", JSON.stringify({ date, graves, attention, ok: R.length - graves.length - attention.length, total: R.length, lisibles, manquants }));
  const dernier = await env.CHERIF.get("dernier-envoi");
  if (!graves.length && dernier && (Date.parse(date) - Date.parse(dernier)) / 86400000 < BILAN_JOURS) return "rien à signaler, pas d'e-mail";
  const table = l => `<table cellpadding="0" cellspacing="0">${l.map(ligne).join("")}</table>`;
  const titre = (t, c) => `<h2 style="font:600 18px Georgia,serif;color:${c};margin:22px 0 6px">${t}</h2>`;
  const intro = graves.length
    ? `J'ai contrôlé <b>${R.length} liens affiliés</b> ce ${esc(jourFr(date).split(" ")[0])} : <b>${graves.length} à corriger</b>. Je les suspends sur le site (il renvoie vers une recherche Amazon avec ton identifiant, donc aucune vente perdue) et je te demanderai un nouveau lien SiteStripe dans le projet Claude.`
    : `J'ai contrôlé <b>${R.length} liens affiliés</b> (contrôle toutes les 48 h) : tous mènent au bon produit sur Amazon.ca, avec ton identifiant ${TAG}.`;
  const notes = [
    nouvelles ? `${nouvelles} lien(s) contrôlé(s) pour la première fois : j'ai enregistré leur produit comme référence.` : "",
    lisibles < R.length ? `Amazon m'a laissé lire ${lisibles} fiche(s) sur ${R.length} ; pour les autres, j'ai vérifié l'adresse (produit et identifiant), pas la disponibilité.` : "",
    manquants.length ? `Lot(s) ${manquants.join(", ")} non exécuté(s) ce jour-là : je les reprends au prochain contrôle, dans 48 h.` : ""
  ].filter(Boolean).map(t => `<p style="font:13px/1.5 Georgia,serif;color:#6b6b6b">${esc(t)}</p>`).join("");
  const html = `<!DOCTYPE html><html><body style="margin:0;background:#f6f1e4"><div style="max-width:600px;margin:0 auto;background:#fff;padding:28px 30px">
<div style="background:#0c5544;color:#fbf6e9;padding:20px 24px;border-radius:10px;font:600 22px Georgia,serif">Baraka <span style="color:#e0bd5c">Sélection</span> · Liens Amazon<br><span style="font:14px Georgia,serif;color:#e9dfc4">Vigie du ${esc(jourFr(date))}</span></div>
<p style="font:15px/1.5 Georgia,serif;color:#1d2b26;margin-top:22px">Salam Aby,<br>${intro}</p>
${graves.length ? titre("À corriger", "#c62828") + table(graves) : ""}
${attention.length ? titre("À surveiller", "#b8901f") + table(attention) : ""}
${notes}
<p style="font:14px/1.5 Georgia,serif;color:#1d2b26;margin-top:26px">Site : <a href="${SITE}" style="color:#0c5544">barakaselection.ca</a> · Rapports Amazon : <a href="https://associates.amazon.ca" style="color:#0c5544">Partenaires Amazon</a></p>
<p style="font:italic 14px Georgia,serif;color:#6b6b6b">${NOM}, la vigie des liens affiliés de Baraka Sélection</p></div></body></html>`;
  const sujet = graves.length ? `${NOM} · Liens Amazon : ${graves.length} à corriger` : `${NOM} · Liens Amazon : ${R.length} liens en ordre${attention.length ? `, ${attention.length} à surveiller` : ""}`;
  await envoyer(env, sujet, html);
  await env.CHERIF.put("dernier-envoi", date);
  return sujet;
}
