// Worker « baraka-rappel-publications » : rappel des séances (1 vendredi sur 2, 9 h Montréal)
// + récaps de Baulo (Pinterest), Faysal (Facebook), Takwa (TikTok) et Youba (YouTube) (chaque vendredi, 18 h Montréal)
// + contrôle quotidien du site par Amin (amin.js, alerte seulement si problème, bulletin le vendredi)
// + vigie des liens Amazon par Cherif (cherif.js, le 1er du mois, sans ouvrir les liens affiliés : un quart des fiches sur chacun des 4 crons, rapport à 23 h UTC).
// Les 4 crons de 13 h, 14 h, 22 h et 23 h UTC tournent chaque jour : rappel et récaps ne partent que le vendredi. Adresse et horaires du rappel : variables du Worker.
import { EmailMessage } from "cloudflare:email";
import { controleAmin } from "./amin.js"; // Amin, l'agent Cloudflare (contrôle quotidien du site)
import { CRONS_CHERIF, jourDeVigie, lotCherif, rapportCherif } from "./cherif.js"; // Cherif, la vigie des liens affiliés (une fois par mois)
const CRON_AMIN = "37 12 * * *"; // chaque jour, 7 h 37 (hiver) ou 8 h 37 (été) à Montréal
const SRC = "https://raw.githubusercontent.com/abyane/baraka-selection/main/donnees/pinterest.json";
const SITE = "https://barakaselection.ca";
const enc = s => "=?UTF-8?B?" + btoa(String.fromCharCode(...new TextEncoder().encode(s))) + "?=";
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/.{76}/g, "$&\r\n");
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function mtl(d) {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hour12: false });
  const p = Object.fromEntries(f.formatToParts(d).map(x => [x.type, x.value]));
  return { date: p.year + "-" + p.month + "-" + p.day, hour: +p.hour % 24 };
}
const plus = (date, n) => new Date(Date.parse(date + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10);
const jour = d => new Date(d + "T12:00:00Z").toLocaleDateString("fr-CA", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

function carte(p) {
  return `<tr><td style="padding:8px 12px 8px 0;vertical-align:top"><img src="${SITE}/assets/pins/${p.id}.jpg" width="60" height="90" alt="" style="border-radius:6px;display:block"></td>
<td style="padding:8px 0;vertical-align:top;font:14px/1.45 Georgia,serif;color:#1d2b26"><b>${esc(p.titre)}</b><br><span style="color:#6b6b6b">${esc(jour(p.date))} · tableau ${esc(p.tableau)}</span><br>
<a href="${SITE}/${p.page.replace(/\.html$/, "")}" style="color:#0c5544">${SITE.replace("https://", "")}/${esc(p.page.replace(/\.html$/, ""))}</a></td></tr>`;
}
const bloc = (titre, l, vide) => `<h2 style="font:600 18px Georgia,serif;color:#0c5544;margin:26px 0 6px">${titre}</h2>` +
  (l.length ? `<table cellpadding="0" cellspacing="0">${l.map(carte).join("")}</table>` : `<p style="font:14px Georgia,serif;color:#6b6b6b">${vide}</p>`);

async function recap(env, aujourdhui) {
  const data = await (await fetch(SRC, { headers: { "User-Agent": "baulo-recap" } })).json();
  const E = data.epingles;
  const debut = plus(aujourdhui, -6);
  const publiees = E.filter(p => p.statut === "publiée" && p.date >= debut && p.date <= aujourdhui);
  const ratees = E.filter(p => p.statut !== "publiée" && p.date >= debut && p.date <= aujourdhui);
  const avenir = E.filter(p => p.statut !== "publiée" && p.date > aujourdhui && p.date <= plus(aujourdhui, 7));
  const stock = E.filter(p => p.statut !== "publiée" && p.date > aujourdhui).length;
  const total = E.filter(p => p.statut === "publiée").length;
  const tableaux = [...new Set(E.filter(p => p.statut === "publiée").map(p => p.tableau))];
  const alerte = stock < 7 ? `<p style="font:14px Georgia,serif;background:#fff8e1;border-left:4px solid #d4af37;padding:10px 14px">Il me reste ${stock} épingle(s) en réserve : j'en prépare de nouvelles à la prochaine séance.</p>` : "";
  const html = `<!DOCTYPE html><html><body style="margin:0;background:#f6f1e4"><div style="max-width:600px;margin:0 auto;background:#fff;padding:28px 30px">
<div style="background:#0c5544;color:#fbf6e9;padding:20px 24px;border-radius:10px;font:600 22px Georgia,serif">Baraka <span style="color:#e0bd5c">Sélection</span> · Pinterest<br><span style="font:14px Georgia,serif;color:#e9dfc4">Récap de la semaine par Baulo, du ${esc(jour(debut))} au ${esc(jour(aujourdhui))}</span></div>
<p style="font:15px/1.5 Georgia,serif;color:#1d2b26;margin-top:22px">Salam Aby,<br>Cette semaine, j'ai publié <b>${publiees.length} épingle(s)</b>. Depuis le début : ${total} épingle(s) dans ${tableaux.length} tableau(x).</p>
${alerte}
${bloc("Publiées cette semaine", publiees, "Aucune épingle publiée cette semaine.")}
${ratees.length ? bloc("Prévues mais pas encore publiées", ratees, "") : ""}
${bloc("Au programme la semaine prochaine", avenir, "Rien de programmé pour l'instant.")}
<p style="font:14px/1.5 Georgia,serif;color:#1d2b26;margin-top:26px">Le compte : <a href="https://ca.pinterest.com/08hw8mcmr4gg2tzt992lk02knhs8d4/" style="color:#0c5544">Pinterest BarakaSélection</a> · Site : <a href="${SITE}" style="color:#0c5544">barakaselection.ca</a> · Visites : <a href="https://barakaselection.goatcounter.com" style="color:#0c5544">GoatCounter</a></p>
<p style="font:italic 14px Georgia,serif;color:#6b6b6b">Baulo, l'agent Pinterest de Baraka Sélection</p></div></body></html>`;
  const sujet = `Baulo · Pinterest : ${publiees.length} épingle(s) publiée(s) cette semaine`;
  const raw = ["From: " + enc("Baulo · Baraka Sélection") + " <contact@barakaselection.ca>", "To: " + env.DEST, "Subject: " + enc(sujet),
    "Date: " + new Date().toUTCString(), "Message-ID: <" + crypto.randomUUID() + "@barakaselection.ca>", "MIME-Version: 1.0",
    "Content-Type: text/html; charset=UTF-8", "Content-Transfer-Encoding: base64", "", b64(html)].join("\r\n");
  await env.MAIL.send(new EmailMessage("contact@barakaselection.ca", env.DEST, raw));
  return sujet;
}
// ---- Récap Facebook de Faysal (chaque vendredi, 18 h Montréal), lit donnees/facebook.json ----
const SRC_FB = "https://raw.githubusercontent.com/abyane/baraka-selection/main/donnees/facebook.json";
const NOM_FB = "Faysal"; // nom de l'agent Facebook
const lienFb = p => SITE + (p.page ? "/" + p.page.replace(/\.html$/, "") : "");
function carteFb(p) {
  return `<tr><td style="padding:8px 12px 8px 0;vertical-align:top"><img src="${SITE}/assets/facebook/${p.id}.jpg" width="72" height="90" alt="" style="border-radius:6px;display:block"></td>
<td style="padding:8px 0;vertical-align:top;font:14px/1.45 Georgia,serif;color:#1d2b26"><b>${esc(p.visuel ? p.visuel.grand : p.id)}</b><br><span style="color:#6b6b6b">${esc(jour(p.date))} · ${esc(p.type)}</span><br>
<a href="${lienFb(p)}" style="color:#0c5544">${esc(lienFb(p).replace("https://", ""))}</a></td></tr>`;
}
const blocFb = (titre, l, vide) => `<h2 style="font:600 18px Georgia,serif;color:#0c5544;margin:26px 0 6px">${titre}</h2>` +
  (l.length ? `<table cellpadding="0" cellspacing="0">${l.map(carteFb).join("")}</table>` : `<p style="font:14px Georgia,serif;color:#6b6b6b">${vide}</p>`);

async function recapFacebook(env, aujourdhui) {
  const data = await (await fetch(SRC_FB, { headers: { "User-Agent": "recap-facebook" } })).json();
  const E = data.publications;
  const debut = plus(aujourdhui, -6);
  const publiees = E.filter(p => p.statut === "publiée" && p.date >= debut && p.date <= aujourdhui);
  const ratees = E.filter(p => p.statut !== "publiée" && p.date >= debut && p.date <= aujourdhui);
  const avenir = E.filter(p => p.statut !== "publiée" && p.date > aujourdhui && p.date <= plus(aujourdhui, 7));
  const stock = E.filter(p => p.statut !== "publiée" && p.date > aujourdhui).length;
  const total = E.filter(p => p.statut === "publiée").length;
  const alerte = stock < 7 ? `<p style="font:14px Georgia,serif;background:#fff8e1;border-left:4px solid #d4af37;padding:10px 14px">Il me reste ${stock} publication(s) en réserve : j'en prépare de nouvelles à la prochaine séance.</p>` : "";
  const html = `<!DOCTYPE html><html><body style="margin:0;background:#f6f1e4"><div style="max-width:600px;margin:0 auto;background:#fff;padding:28px 30px">
<div style="background:#0c5544;color:#fbf6e9;padding:20px 24px;border-radius:10px;font:600 22px Georgia,serif">Baraka <span style="color:#e0bd5c">Sélection</span> · Facebook<br><span style="font:14px Georgia,serif;color:#e9dfc4">Récap de la semaine par ${esc(NOM_FB)}, du ${esc(jour(debut))} au ${esc(jour(aujourdhui))}</span></div>
<p style="font:15px/1.5 Georgia,serif;color:#1d2b26;margin-top:22px">Salam Aby,<br>Cette semaine, j'ai publié <b>${publiees.length} publication(s)</b> sur la page Facebook. Depuis le début : ${total} publication(s).</p>
${alerte}
${blocFb("Publiées cette semaine", publiees, "Aucune publication cette semaine.")}
${ratees.length ? blocFb("Prévues mais pas encore publiées", ratees, "") : ""}
${blocFb("Au programme la semaine prochaine", avenir, "Rien de programmé pour l'instant.")}
<p style="font:14px/1.5 Georgia,serif;color:#1d2b26;margin-top:26px">${data.page ? `La page : <a href="${data.page}" style="color:#0c5544">Facebook Baraka Sélection</a> · ` : ""}Site : <a href="${SITE}" style="color:#0c5544">barakaselection.ca</a> · Visites : <a href="https://barakaselection.goatcounter.com" style="color:#0c5544">GoatCounter</a></p>
<p style="font:italic 14px Georgia,serif;color:#6b6b6b">${esc(NOM_FB)}, l'agent Facebook de Baraka Sélection</p></div></body></html>`;
  const sujet = `${NOM_FB} · Facebook : ${publiees.length} publication(s) cette semaine`;
  const raw = ["From: " + enc(NOM_FB + " · Baraka Sélection") + " <contact@barakaselection.ca>", "To: " + env.DEST, "Subject: " + enc(sujet),
    "Date: " + new Date().toUTCString(), "Message-ID: <" + crypto.randomUUID() + "@barakaselection.ca>", "MIME-Version: 1.0",
    "Content-Type: text/html; charset=UTF-8", "Content-Transfer-Encoding: base64", "", b64(html)].join("\r\n");
  await env.MAIL.send(new EmailMessage("contact@barakaselection.ca", env.DEST, raw));
  return sujet;
}
// ---- Récaps vidéo de Takwa (TikTok, donnees/tiktok.json) et Youba (YouTube, donnees/youtube.json), chaque vendredi 18 h Montréal ----
const SRC_TT = "https://raw.githubusercontent.com/abyane/baraka-selection/main/donnees/tiktok.json";
const SRC_YT = "https://raw.githubusercontent.com/abyane/baraka-selection/main/donnees/youtube.json";
const TAKWA = { src: SRC_TT, dossier: "tiktok", agent: "Takwa", reseau: "TikTok", quoi: "vidéo", e: "e", lienCompte: d => d.compte, nomCompte: "TikTok Baraka Sélection" };
const YOUBA = { src: SRC_YT, dossier: "youtube", agent: "Youba", reseau: "YouTube", quoi: "Short", e: "", lienCompte: d => d.chaine, nomCompte: "chaîne YouTube Baraka Sélection" };
function carteVideo(v, c) {
  const lien = SITE + "/" + v.page.replace(/\.html$/, "");
  return `<tr><td style="padding:8px 12px 8px 0;vertical-align:top"><img src="${SITE}/assets/${c.dossier}/${v.id}.jpg" width="54" height="96" alt="" style="border-radius:6px;display:block"></td>
<td style="padding:8px 0;vertical-align:top;font:14px/1.45 Georgia,serif;color:#1d2b26"><b>${esc(v.titre || v.scenes[0].grand)}</b><br><span style="color:#6b6b6b">${esc(jour(v.date))} · ${esc(v.format)}</span><br>
<a href="${lien}" style="color:#0c5544">${esc(lien.replace("https://", ""))}</a></td></tr>`;
}
const blocVideos = (titre, l, vide, c) => `<h2 style="font:600 18px Georgia,serif;color:#0c5544;margin:26px 0 6px">${titre}</h2>` +
  (l.length ? `<table cellpadding="0" cellspacing="0">${l.map(v => carteVideo(v, c)).join("")}</table>` : `<p style="font:14px Georgia,serif;color:#6b6b6b">${vide}</p>`);

async function recapVideos(env, aujourdhui, c) {
  const data = await (await fetch(c.src, { headers: { "User-Agent": "recap-" + c.dossier } })).json();
  const E = data.videos;
  const debut = plus(aujourdhui, -6);
  const publiees = E.filter(v => v.statut === "publiée" && v.date >= debut && v.date <= aujourdhui);
  const ratees = E.filter(v => v.statut !== "publiée" && v.date >= debut && v.date <= aujourdhui);
  const avenir = E.filter(v => v.statut !== "publiée" && v.date > aujourdhui && v.date <= plus(aujourdhui, 7));
  const stock = E.filter(v => v.statut !== "publiée" && v.date > aujourdhui).length;
  const total = E.filter(v => v.statut === "publiée").length;
  const q = c.quoi + "(s)";
  const alerte = stock < 7 ? `<p style="font:14px Georgia,serif;background:#fff8e1;border-left:4px solid #d4af37;padding:10px 14px">Il me reste ${stock} ${q} en réserve : j'en prépare de ${c.e ? "nouvelles" : "nouveaux"} à la prochaine séance.</p>` : "";
  const compte = c.lienCompte(data);
  const html = `<!DOCTYPE html><html><body style="margin:0;background:#f6f1e4"><div style="max-width:600px;margin:0 auto;background:#fff;padding:28px 30px">
<div style="background:#0c5544;color:#fbf6e9;padding:20px 24px;border-radius:10px;font:600 22px Georgia,serif">Baraka <span style="color:#e0bd5c">Sélection</span> · ${c.reseau}<br><span style="font:14px Georgia,serif;color:#e9dfc4">Récap de la semaine par ${c.agent}, du ${esc(jour(debut))} au ${esc(jour(aujourdhui))}</span></div>
<p style="font:15px/1.5 Georgia,serif;color:#1d2b26;margin-top:22px">Salam Aby,<br>Cette semaine, j'ai publié <b>${publiees.length} ${q}</b> sur ${c.reseau}. Depuis le début : ${total} ${q}.</p>
${alerte}
${blocVideos(`Publié${c.e}s cette semaine`, publiees, "Rien de publié cette semaine.", c)}
${ratees.length ? blocVideos(`Prévu${c.e}s mais pas encore publié${c.e}s`, ratees, "", c) : ""}
${blocVideos("Au programme la semaine prochaine", avenir, "Rien de programmé pour l'instant.", c)}
<p style="font:14px/1.5 Georgia,serif;color:#1d2b26;margin-top:26px">${compte ? `Le compte : <a href="${compte}" style="color:#0c5544">${c.nomCompte}</a> · ` : ""}Site : <a href="${SITE}" style="color:#0c5544">barakaselection.ca</a> · Visites : <a href="https://barakaselection.goatcounter.com" style="color:#0c5544">GoatCounter</a></p>
<p style="font:italic 14px Georgia,serif;color:#6b6b6b">${c.agent}, l'agent ${c.reseau} de Baraka Sélection</p></div></body></html>`;
  const sujet = `${c.agent} · ${c.reseau} : ${publiees.length} ${q} cette semaine`;
  const raw = ["From: " + enc(c.agent + " · Baraka Sélection") + " <contact@barakaselection.ca>", "To: " + env.DEST, "Subject: " + enc(sujet),
    "Date: " + new Date().toUTCString(), "Message-ID: <" + crypto.randomUUID() + "@barakaselection.ca>", "MIME-Version: 1.0",
    "Content-Type: text/html; charset=UTF-8", "Content-Transfer-Encoding: base64", "", b64(html)].join("\r\n");
  await env.MAIL.send(new EmailMessage("contact@barakaselection.ca", env.DEST, raw));
  return sujet;
}
const recapTiktok = (env, date) => recapVideos(env, date, TAKWA);
const recapYoutube = (env, date) => recapVideos(env, date, YOUBA);
async function envoyer(env, dateTxt) {
  const sujet = "Baraka Sélection : séance de publications à " + env.HEURE + " h aujourd'hui";
  const texte = "Salam Aby,\n\nC'est le vendredi de la séance de publications (" + dateTxt + ", " + env.HEURE + " h).\n\nAu programme, pour les deux semaines à venir :\n- Pinterest : Baulo publie une épingle par jour (récap ce soir)\n- Facebook : Faysal publie une publication par jour sur la page (récap ce soir)\n- Instagram : Faysal y publie les mêmes visuels que sur Facebook\n- TikTok : Takwa publie une vidéo par jour (récap ce soir)\n- YouTube : Youba publie un Short par jour (récap ce soir)\n\nOuvre le projet Baraka Sélection dans Claude et écris « On prépare les publications » : on les prépare ensemble.\n\nPlan de suivi : https://claude.ai/artifact/BP5aZb4rqNPM7uGNgsXLJe\nSite : https://barakaselection.ca\nStatistiques : https://barakaselection.goatcounter.com\n\nBaraka Sélection";
  const raw = ["From: " + enc("Baraka Sélection") + " <contact@barakaselection.ca>", "To: " + env.DEST, "Subject: " + enc(sujet),
    "Date: " + new Date().toUTCString(), "Message-ID: <" + crypto.randomUUID() + "@barakaselection.ca>", "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", b64(texte)].join("\r\n");
  await env.MAIL.send(new EmailMessage("contact@barakaselection.ca", env.DEST, raw));
}
const HEURE_RECAP = 18;
export default {
  async scheduled(evt, env) {
    try { await taches(evt, env); } catch (e) { console.error(e); }
    // Cherif passe après les autres tâches : s'il manque de temps, rappel et récaps sont déjà partis.
    const lot = CRONS_CHERIF.indexOf(evt.cron);
    const { date } = mtl(new Date(evt.scheduledTime));
    if (lot >= 0 && env.CHERIF && jourDeVigie(date)) {
      await lotCherif(env, date, lot);
      if (lot === 3) console.log(await rapportCherif(env, date));
    }
  },
  async fetch() { return new Response("ok"); }
};
async function taches(evt, env) {
    const { date, hour } = mtl(new Date(evt.scheduledTime));
    if (evt.cron === CRON_AMIN) {
      const vendredi = new Date(evt.scheduledTime).getUTCDay() === 5;
      console.log(await controleAmin(env, date, vendredi));
      return;
    }
    if (new Date(date + "T12:00:00Z").getUTCDay() !== 5) return; // rappel et récaps : le vendredi seulement
    if (hour === HEURE_RECAP) {
      const r = await Promise.allSettled([recap(env, date), recapFacebook(env, date), recapTiktok(env, date), recapYoutube(env, date)]);
      for (const x of r) if (x.status === "rejected") console.error(x.reason);
      return;
    }
    if (hour !== +env.HEURE_ENVOI) return;
    const jours = Math.round((Date.parse(date + "T00:00:00Z") - Date.parse(env.DEBUT + "T00:00:00Z")) / 86400000);
    if (jours < 0 || jours % 14 !== 0) return;
    await envoyer(env, date);
}
