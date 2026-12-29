// Cherif, la vigie des liens affiliés de Baraka Sélection (fiche : amazon/CHERIF.md).
// Module du Worker « baraka-rappel-publications ». Une fois par mois (le 1er, heure de Montréal),
// les 4 crons de 13 h, 14 h, 22 h et 23 h UTC contrôlent chacun un quart des produits (limite de
// 50 sous-requêtes par exécution sur le plan gratuit). Le dernier envoie le rapport par e-mail.
// Cherif n'ouvre JAMAIS les liens affiliés (link.amazon/…) : chaque ouverture compterait comme un
// clic dans Amazon Partenaires, et les clics de robots sont interdits (règles du programme, 6(s)).
// Il lit la fiche produit sans identifiant partenaire, https://www.amazon.ca/dp/<asin>, à partir du
// champ `asin` de donnees/produits.js : elle existe encore ? le produit est-il disponible ? le titre
// a-t-il changé de nature depuis la référence ?
// Mémoire (KV « CHERIF ») : references (titre Amazon par produit), lot:<date>:<n>, dernier-rapport.
import { EmailMessage } from "cloudflare:email";

const NOM = "Cherif";
const SRC = "https://raw.githubusercontent.com/abyane/baraka-selection/main/donnees/produits.js";
const SITE = "https://barakaselection.ca";
export const CRONS_CHERIF = ["0 13 * * *", "0 14 * * *", "0 22 * * *", "0 23 * * *"]; // lots 0 à 3
// Jour de vigie : le 1er de chaque mois (demande d'Aby du 29/12/2026).
export const jourDeVigie = date => date.slice(8, 10) === "01";
const UA = { "User-Agent": "Mozilla/5.0 (compatible; cherif-baraka-selection; +https://barakaselection.ca)", "Accept-Language": "fr-CA,fr;q=0.9" };

const enc = s => "=?UTF-8?B?" + btoa(String.fromCharCode(...new TextEncoder().encode(s))) + "?=";
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/.{76}/g, "$&\r\n");
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const jourFr = d => new Date(d + "T12:00:00Z").toLocaleDateString("fr-CA", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const moisFr = d => new Date(d + "T12:00:00Z").toLocaleDateString("fr-CA", { month: "long", year: "numeric", timeZone: "UTC" });
const decode = s => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();

// Lit la liste des produits du site (donnees/produits.js sur la branche main).
export function lireProduits(src) {
  const out = [];
  for (const l of src.split("\n")) {
    if (!/^\s*\{\s*cat:"/.test(l)) continue;
    const champ = k => (l.match(new RegExp(k + ':"([^"]*)"')) || [])[1];
    out.push({ nom: champ("nom"), titre: champ("titre") || champ("nom"), lien: champ("lien"), asin: champ("asin"), suspendu: champ("lienSuspendu") });
  }
  return out;
}

// Lit la fiche Amazon si Amazon la sert (sinon : « non lisible », ce n'est pas une panne du lien).
async function lireFiche(url) {
  try {
    const r = await fetch(url, { headers: UA, redirect: "follow" });
    const h = (await r.text()).slice(0, 500000);
    if (r.status === 404 || /Page introuvable|Looking for something\?|We couldn't find that page|Nous n'avons pas trouvé/i.test(h)) return { existe: false };
    if (r.status !== 200 || /captcha|api-services-support@amazon|Robot Check|Toutes nos excuses/i.test(h)) return { lisible: false, code: r.status };
    const titre = decode((h.match(/id="productTitle"[^>]*>([\s\S]*?)<\/span>/) || [])[1] || "");
    const dispo = decode(((h.match(/id="availability"[^>]*>([\s\S]{0,600}?)<\/div>/) || [])[1] || "").replace(/<[^>]+>/g, " "));
    const indispo = /Actuellement indisponible|Currently unavailable|Temporairement en rupture|Temporarily out of stock|n'est pas disponible|not available/i.test(dispo) || /id="outOfStock"/.test(h);
    return { lisible: !!titre, existe: true, titre, indispo, dispo };
  } catch (e) {
    return { lisible: false, erreur: String(e && e.message || e) };
  }
}

const mots = s => new Set(String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter(w => w.length > 3));
const ressemblance = (a, b) => { const A = mots(a), B = mots(b); if (!A.size || !B.size) return 1; let n = 0; for (const w of A) if (B.has(w)) n++; return n / Math.min(A.size, B.size); };

// Contrôle d'un produit, sans jamais ouvrir le lien affilié. gravite : "ok" | "attention" | "grave".
export async function controler(p, ref) {
  const res = { nom: p.nom, titre: p.titre, lien: p.lien, asin: p.asin, gravite: "ok", constats: [] };
  const pb = (g, t) => { res.constats.push(t); if (g === "grave" || res.gravite === "ok") res.gravite = g; };
  if (p.suspendu) { res.gravite = "attention"; res.constats.push("Lien suspendu sur le site (" + p.suspendu + ") : le site renvoie vers une recherche Amazon en attendant un nouveau lien."); res.suspendu = true; }
  if (!p.lien) { pb("attention", "Pas de lien SiteStripe : le site renvoie vers une recherche Amazon."); return res; }
  if (!p.asin) { pb("attention", "ASIN inconnu dans produits.js : fiche Amazon non contrôlée (à renseigner à la revue)."); return res; }
  const f = await lireFiche("https://www.amazon.ca/dp/" + p.asin);
  res.lisible = !!f.lisible;
  if (f.existe === false) { pb("grave", "La fiche Amazon n'existe plus (page introuvable) : le lien mène à une page morte."); return res; }
  if (!f.lisible) { res.constats.push("Fiche Amazon non lisible par le robot (Amazon l'a bloqué ce jour-là)."); return res; }
  res.titreAmazon = f.titre;
  if (f.indispo) pb("attention", "Produit indisponible sur Amazon.ca" + (f.dispo ? ` (« ${f.dispo.slice(0, 120)} »)` : "") + ".");
  if (ref && ref.titreAmazon && ressemblance(ref.titreAmazon, f.titre) < 0.5) pb("attention", `Le titre Amazon a changé : « ${ref.titreAmazon.slice(0, 90)} » → « ${f.titre.slice(0, 90)} ».`);
  return res;
}

// Contrôle d'un lot (0 à 3). Les produits sont répartis par position : i % 4 === lot.
export async function lotCherif(env, date, lot) {
  const src = await (await fetch(SRC, { headers: { "User-Agent": "cherif-baraka-selection" } })).text();
  const produits = lireProduits(src);
  const refs = (await env.CHERIF.get("references", "json")) || {};
  const out = [];
  for (const p of produits.filter((_, i) => i % 4 === lot)) {
    const ref = refs[p.nom] && refs[p.nom].asin === p.asin ? refs[p.nom] : null;
    const r = await controler(p, ref);
    // Référence = le titre Amazon du produit, enregistré la première fois que la fiche est lisible.
    if (p.asin && r.titreAmazon && !ref) refs[p.nom] = { lien: p.lien, asin: p.asin, titreAmazon: r.titreAmazon, depuis: date };
    else if (ref && r.titreAmazon && !ref.titreAmazon) ref.titreAmazon = r.titreAmazon;
    out.push(r);
  }
  await env.CHERIF.put("references", JSON.stringify(refs));
  await env.CHERIF.put(`lot:${date}:${lot}`, JSON.stringify({ date, lot, total: produits.length, resultats: out }), { expirationTtl: 120 * 86400 });
  return out;
}

function ligne(r) {
  const c = { ok: "#2e7d32", attention: "#d4af37", grave: "#c62828" }[r.gravite];
  return `<tr><td style="padding:6px 10px 6px 0;vertical-align:top"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${c}"></span></td>
<td style="padding:6px 0;font:14px/1.45 Georgia,serif;color:#1d2b26"><b>${esc(r.titre)}</b>${r.asin ? ` <span style="color:#6b6b6b">· ${esc(r.asin)}</span>` : ""}<br>${r.constats.map(esc).join("<br>")}</td></tr>`;
}

async function envoyer(env, sujet, html) {
  const raw = ["From: " + enc(NOM + " · Baraka Sélection") + " <contact@barakaselection.ca>", "To: " + env.DEST, "Subject: " + enc(sujet),
    "Date: " + new Date().toUTCString(), "Message-ID: <" + crypto.randomUUID() + "@barakaselection.ca>", "MIME-Version: 1.0",
    "Content-Type: text/html; charset=UTF-8", "Content-Transfer-Encoding: base64", "", b64(html)].join("\r\n");
  await env.MAIL.send(new EmailMessage("contact@barakaselection.ca", env.DEST, raw));
}

// Rassemble les 4 lots du jour, garde le rapport pour la revue et envoie le bilan du mois par e-mail.
export async function rapportCherif(env, date) {
  const lots = await Promise.all([0, 1, 2, 3].map(n => env.CHERIF.get(`lot:${date}:${n}`, "json")));
  const R = lots.filter(Boolean).flatMap(l => l.resultats);
  const manquants = [0, 1, 2, 3].filter(n => !lots[n]);
  const graves = R.filter(r => r.gravite === "grave"), attention = R.filter(r => r.gravite === "attention");
  const lisibles = R.filter(r => r.lisible).length;
  await env.CHERIF.put("dernier-rapport", JSON.stringify({ date, graves, attention, ok: R.length - graves.length - attention.length, total: R.length, lisibles, manquants }));
  const table = l => `<table cellpadding="0" cellspacing="0">${l.map(ligne).join("")}</table>`;
  const titre = (t, c) => `<h2 style="font:600 18px Georgia,serif;color:${c};margin:22px 0 6px">${t}</h2>`;
  const intro = graves.length
    ? `J'ai contrôlé les fiches Amazon de tes <b>${R.length} produits</b> : <b>${graves.length} à corriger</b>. Je les suspends sur le site (il renvoie vers une recherche Amazon avec ton identifiant, donc aucune vente perdue) et je te demanderai un nouveau lien SiteStripe dans le projet Claude.`
    : `J'ai contrôlé les fiches Amazon de tes <b>${R.length} produits</b> : aucune n'a disparu.`;
  const notes = [
    "Contrôle mensuel, fait sans ouvrir tes liens affiliés : il ne compte aucun clic dans Amazon Partenaires.",
    lisibles < R.length ? `Amazon m'a laissé lire ${lisibles} fiche(s) sur ${R.length} ; pour les autres, je n'ai pas pu voir la disponibilité ce jour-là.` : "",
    manquants.length ? `Lot(s) ${manquants.join(", ")} non exécuté(s) : je les reprends le mois prochain.` : ""
  ].filter(Boolean).map(t => `<p style="font:13px/1.5 Georgia,serif;color:#6b6b6b">${esc(t)}</p>`).join("");
  const html = `<!DOCTYPE html><html><body style="margin:0;background:#f6f1e4"><div style="max-width:600px;margin:0 auto;background:#fff;padding:28px 30px">
<div style="background:#0c5544;color:#fbf6e9;padding:20px 24px;border-radius:10px;font:600 22px Georgia,serif">Baraka <span style="color:#e0bd5c">Sélection</span> · Liens Amazon<br><span style="font:14px Georgia,serif;color:#e9dfc4">Vigie de ${esc(moisFr(date))} (${esc(jourFr(date))})</span></div>
<p style="font:15px/1.5 Georgia,serif;color:#1d2b26;margin-top:22px">Salam Aby,<br>${intro}</p>
${graves.length ? titre("À corriger", "#c62828") + table(graves) : ""}
${attention.length ? titre("À surveiller", "#b8901f") + table(attention) : ""}
${notes}
<p style="font:14px/1.5 Georgia,serif;color:#1d2b26;margin-top:26px">Site : <a href="${SITE}" style="color:#0c5544">barakaselection.ca</a> · Rapports Amazon : <a href="https://associates.amazon.ca" style="color:#0c5544">Partenaires Amazon</a></p>
<p style="font:italic 14px Georgia,serif;color:#6b6b6b">${NOM}, la vigie des liens affiliés de Baraka Sélection</p></div></body></html>`;
  const sujet = graves.length ? `${NOM} · Liens Amazon : ${graves.length} à corriger` : `${NOM} · Liens Amazon : ${R.length} fiches en ordre${attention.length ? `, ${attention.length} à surveiller` : ""}`;
  await envoyer(env, sujet, html);
  return sujet;
}
