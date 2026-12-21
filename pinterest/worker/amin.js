// Amin, l'agent Cloudflare de Baraka Sélection (fiche : cloudflare/AMIN.md).
// Module du Worker « baraka-rappel-publications » : contrôle quotidien du site
// (alerte e-mail seulement en cas de problème) et bulletin chaque vendredi matin.
import { EmailMessage } from "cloudflare:email";

const SITE = "https://barakaselection.ca";
const NOM = "Amin";
const LENT_MS = 3000; // au-delà, la page est signalée comme lente
const MAX_PAGES = 40; // pages du sitemap contrôlées (limite de 50 sous-requêtes par exécution)

const enc = s => "=?UTF-8?B?" + btoa(String.fromCharCode(...new TextEncoder().encode(s))) + "?=";
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/.{76}/g, "$&\r\n");
const jourFr = d => new Date(d + "T12:00:00Z").toLocaleDateString("fr-CA", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Une requête, avec un second essai si la première échoue (évite les fausses alertes).
async function sonder(url, opts = {}) {
  let dernier;
  for (let essai = 0; essai < 2; essai++) {
    const t0 = Date.now();
    try {
      const r = await fetch(url, { method: opts.method || "GET", redirect: "manual", headers: { "User-Agent": "amin-baraka-selection" }, cf: { cacheTtl: 0 } });
      const corps = opts.texte ? await r.text() : (await r.body?.cancel(), "");
      dernier = { code: r.status, lieu: r.headers.get("location") || "", ms: Date.now() - t0, corps };
      if (!opts.attendu || opts.attendu(dernier)) return { ...dernier, ok: true };
    } catch (e) {
      dernier = { code: 0, lieu: "", ms: Date.now() - t0, corps: "", erreur: String(e && e.message || e) };
    }
  }
  return { ...dernier, ok: false };
}

const verdict = (nom, url, r, detail) => ({ nom, url, ok: r.ok, code: r.code, ms: r.ms, detail: r.ok ? detail : (r.erreur || `réponse ${r.code}${r.lieu ? " vers " + r.lieu : ""}`) });

export async function verifier() {
  const res = [];
  const accueil = await sonder(SITE + "/", { texte: true, attendu: r => r.code === 200 && r.corps.includes("Baraka") });
  res.push(verdict("Page d'accueil", SITE + "/", accueil, "en ligne"));
  const www = await sonder("https://www.barakaselection.ca/", { attendu: r => r.code === 200 || (r.code >= 301 && r.code <= 308 && r.lieu.startsWith(SITE)) });
  res.push(verdict("Adresse www", "https://www.barakaselection.ca/", www, www.code === 200 ? "en ligne" : "redirige vers barakaselection.ca"));
  const http = await sonder("http://barakaselection.ca/", { attendu: r => r.code >= 301 && r.code <= 308 && r.lieu.startsWith("https://") });
  res.push(verdict("Passage en https", "http://barakaselection.ca/", http, "redirection vers https"));
  const robots = await sonder(SITE + "/robots.txt", { texte: true, attendu: r => r.code === 200 && /sitemap/i.test(r.corps) });
  res.push(verdict("robots.txt", SITE + "/robots.txt", robots, "présent, avec le sitemap"));
  const plan = await sonder(SITE + "/sitemap.xml", { texte: true, attendu: r => r.code === 200 && r.corps.includes("<loc>") });
  const locs = [...plan.corps.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim());
  res.push(verdict("Sitemap", SITE + "/sitemap.xml", plan, `${locs.length} pages déclarées`));
  // Toutes les pages du sitemap, par petits groupes.
  const pages = locs.filter(u => u.startsWith(SITE)).slice(0, MAX_PAGES - res.length - 2);
  for (let i = 0; i < pages.length; i += 6) {
    const lot = await Promise.all(pages.slice(i, i + 6).map(u => sonder(u, { attendu: r => r.code === 200 }).then(r => ({ u, r }))));
    for (const { u, r } of lot) if (!r.ok) res.push(verdict("Page du sitemap", u, r, ""));
  }
  const pagesOk = pages.length - res.filter(x => x.nom === "Page du sitemap").length;
  if (pages.length) res.push({ nom: "Pages du sitemap", url: SITE + "/sitemap.xml", ok: pagesOk === pages.length, code: 200, ms: 0, detail: `${pagesOk}/${pages.length} pages répondent` });
  const lentes = res.filter(x => x.ok && x.ms > LENT_MS);
  return { res, problemes: res.filter(x => !x.ok && x.nom !== "Pages du sitemap"), lentes, accueilMs: accueil.ms };
}

function ligne(x) {
  const pastille = x.ok ? "#2e7d32" : "#c62828";
  return `<tr><td style="padding:6px 10px 6px 0;vertical-align:top"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${pastille}"></span></td>
<td style="padding:6px 0;font:14px/1.45 Georgia,serif;color:#1d2b26"><b>${esc(x.nom)}</b> · ${esc(x.detail)}${x.ms ? ` <span style="color:#6b6b6b">(${x.ms} ms)</span>` : ""}<br><span style="color:#6b6b6b;font-size:12px">${esc(x.url)}</span></td></tr>`;
}

async function envoyer(env, sujet, html) {
  const raw = ["From: " + enc(NOM + " · Baraka Sélection") + " <contact@barakaselection.ca>", "To: " + env.DEST, "Subject: " + enc(sujet),
    "Date: " + new Date().toUTCString(), "Message-ID: <" + crypto.randomUUID() + "@barakaselection.ca>", "MIME-Version: 1.0",
    "Content-Type: text/html; charset=UTF-8", "Content-Transfer-Encoding: base64", "", b64(html)].join("\r\n");
  await env.MAIL.send(new EmailMessage("contact@barakaselection.ca", env.DEST, raw));
}

function gabarit(titre, intro, corps) {
  return `<!DOCTYPE html><html><body style="margin:0;background:#f6f1e4"><div style="max-width:600px;margin:0 auto;background:#fff;padding:28px 30px">
<div style="background:#0c5544;color:#fbf6e9;padding:20px 24px;border-radius:10px;font:600 22px Georgia,serif">Baraka <span style="color:#e0bd5c">Sélection</span> · Cloudflare<br><span style="font:14px Georgia,serif;color:#e9dfc4">${esc(titre)}</span></div>
<p style="font:15px/1.5 Georgia,serif;color:#1d2b26;margin-top:22px">Salam Aby,<br>${intro}</p>
${corps}
<p style="font:14px/1.5 Georgia,serif;color:#1d2b26;margin-top:26px">Site : <a href="${SITE}" style="color:#0c5544">barakaselection.ca</a> · Tableau de bord : <a href="https://dash.cloudflare.com" style="color:#0c5544">Cloudflare</a> · Visites : <a href="https://barakaselection.goatcounter.com" style="color:#0c5544">GoatCounter</a></p>
<p style="font:italic 14px Georgia,serif;color:#6b6b6b">${NOM}, l'agent Cloudflare de Baraka Sélection</p></div></body></html>`;
}

// Appelé chaque jour par le cron d'Amin. vendredi = true : bulletin envoyé même si tout va bien.
export async function controleAmin(env, date, vendredi) {
  const v = await verifier();
  const table = l => `<table cellpadding="0" cellspacing="0">${l.map(ligne).join("")}</table>`;
  if (v.problemes.length) {
    const sujet = `${NOM} · Alerte : ${v.problemes.length} problème(s) sur barakaselection.ca`;
    const html = gabarit(`Alerte du ${jourFr(date)}`, `J'ai trouvé <b>${v.problemes.length} problème(s)</b> sur le site ce matin (chaque adresse a été testée deux fois). Je m'en occupe à ma prochaine revue ; s'il s'agit d'une panne, écris « Amin, le site a un problème » dans le projet Claude.`,
      `<h2 style="font:600 18px Georgia,serif;color:#c62828;margin:22px 0 6px">À corriger</h2>${table(v.problemes)}<h2 style="font:600 18px Georgia,serif;color:#0c5544;margin:22px 0 6px">Tous les contrôles</h2>${table(v.res.filter(x => x.nom !== "Page du sitemap"))}`);
    await envoyer(env, sujet, html);
    return sujet;
  }
  if (!vendredi) return "rien à signaler";
  const lent = v.lentes.length ? `<p style="font:14px Georgia,serif;background:#fff8e1;border-left:4px solid #d4af37;padding:10px 14px">${v.lentes.length} adresse(s) ont mis plus de ${LENT_MS / 1000} s à répondre : je surveille.</p>` : "";
  const sujet = `${NOM} · Cloudflare : site en ligne, tout est en ordre`;
  const html = gabarit(`Bulletin de la semaine, ${jourFr(date)}`, `Le site est en ligne et en bonne santé. Page d'accueil servie en ${v.accueilMs} ms.`,
    `${lent}<h2 style="font:600 18px Georgia,serif;color:#0c5544;margin:22px 0 6px">Contrôles du jour</h2>${table(v.res)}
<p style="font:14px/1.5 Georgia,serif;color:#1d2b26">Je contrôle le site chaque matin et je ne t'écris que s'il y a un problème. Le vendredi, je fais aussi le tour de Cloudflare (déploiements, DNS, e-mail, domaine) et je corrige ce qui peut l'être.</p>`);
  await envoyer(env, sujet, html);
  return sujet;
}
