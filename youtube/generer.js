/* Youba (agent YouTube) : fabrique les Shorts (1080 x 1920, MP4) et leur miniature à partir de donnees/youtube.json,
   avec le même moteur que Takwa (tiktok/generer.js : scènes accroche, point, liste, duel, compte, texte, citation, cta).
   Sortie : assets/youtube/<id>.mp4 et assets/youtube/<id>.jpg (servis aussi par GitHub, pour l'envoi depuis YouTube Studio).
   Usage : node youtube/generer.js [--tout] [id ...] */
process.env.VIDEOS_DONNEES = "donnees/youtube.json";
process.env.VIDEOS_SORTIE = "assets/youtube";
process.env.VIDEOS_COUVERTURES = "assets/youtube";
require("../tiktok/generer.js");
