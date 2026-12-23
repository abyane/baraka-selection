/* Youba : pose une musique orientale originale (sans droits) sur chaque Short, différente d'un Short à l'autre.
   Demande d'Aby (23/12/2026) : musique orientale sur toutes les vidéos, jamais la même.
   La musique vient de reels/musique.py (oud, darbouka feutrée, nappe) ; chaque Short reçoit dans donnees/youtube.json
   un champ musique = { graine, maqam, bpm } (choisi ici s'il manque : maqam et tempo tournent, graine propre au Short).
   La vidéo garde son image (copiée telle quelle), seule la piste son est remplacée.
   Usage : node youtube/musique.js [--tout] [id ...]   (sans argument : les Shorts dont la musique n'est pas encore posée) */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const FICHIER = path.join(ROOT, "donnees/youtube.json");
const DATA = JSON.parse(fs.readFileSync(FICHIER, "utf8"));
const MAQAMS = ["hijaz", "nahawand", "kurd", "rast", "ajam"];
const BPM = [72, 80, 68, 76, 84];
const args = process.argv.slice(2);
const tout = args.includes("--tout");
const ids = args.filter(a => !a.startsWith("--"));
const tmp = fs.mkdtempSync(path.join(require("os").tmpdir(), "youba-"));

DATA.videos.forEach((v, i) => {
  if (!v.musique) v.musique = { graine: 1000 + i * 37, maqam: MAQAMS[i % MAQAMS.length], bpm: BPM[(i * 2) % BPM.length], posee: false };
});
for (const v of DATA.videos) {
  if (ids.length ? !ids.includes(v.id) : !(tout || !v.musique.posee)) continue;
  const mp4 = path.join(ROOT, "assets/youtube", v.id + ".mp4");
  const duree = parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp4]).toString());
  const wav = path.join(tmp, v.id + ".wav");
  const m = v.musique;
  execFileSync("python3", [path.join(ROOT, "reels/musique.py"), String(m.graine), String(duree), wav, m.maqam, String(m.bpm)]);
  const sortie = path.join(tmp, v.id + ".mp4");
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", mp4, "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy",
    "-c:a", "aac", "-b:a", "128k", "-ar", "44100", "-ac", "2", "-shortest", "-movflags", "+faststart", sortie]);
  fs.copyFileSync(sortie, mp4);
  m.posee = true;
  console.log("✓", v.id, m.maqam, m.bpm + " bpm", "graine " + m.graine);
}
fs.writeFileSync(FICHIER, JSON.stringify(DATA, null, 1));
fs.rmSync(tmp, { recursive: true, force: true });
