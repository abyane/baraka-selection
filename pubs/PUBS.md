# Deux produits par jour

Demande d'Aby (29/12/2026) : promouvoir chaque jour deux produits du catalogue « exactement comme le tasbih ». Vidéo verticale 3D de 15 s, façon grande marque, le produit **en action**, publiée sur tous les réseaux avec le lien affilié en évidence **dans le texte** (jamais sur la vidéo).

## Fichiers
- `calendrier.json` : les 36 produits, deux par jour, avec l'action à montrer et le statut. Heures : 12 h 15 et 20 h 30 (Montréal), pour ne pas gêner les publications de Takwa, Faysal, Youba et Baulo.
- `pubs.json` : une fiche par vidéo (textes à l'écran, musique, légende, images à calculer).
- `studio.py` : matériaux, lumières, caméra, rendu. `scenes/<id>.py` : une scène par produit.
- `musique.py` : musique originale. Une graine par vidéo, jamais deux fois la même (voir celles déjà prises dans `pubs.json`) ; varier le maqam.
- `texte.html`, `textes.js`, `monter.py` : textes, montage, couverture et version TikTok.
- `videos/` : seulement sur la branche de travail, jamais dans main (fichiers lourds) ; servies par raw.githubusercontent pour l'envoi.
- `facebook.py` : publication sur la page Facebook par l'API de Meta.

## Fabriquer une vidéo
1. Écrire `scenes/<id>.py` (partir de `lanterne.py` ou `tapis.py`). Trois plans : 0 à 3,2 s gros plan avec l'action, 3,2 à 6,2 s second détail, 6,2 à 15 s révélation. Coupes aux images 78 et 150. Changer de décor, de lumière et de couleur d'une vidéo à l'autre.
2. Essai rapide : `python3 pubs/scenes/<id>.py 432 768 10 /tmp/essai "[24,82,170,300]"`, regarder les images, corriger.
3. Ajouter la fiche dans `pubs.json`, mettre l'identifiant dans `a-calculer.txt`, pousser : GitHub calcule les images en parallèle (environ 10 minutes, workflow « Images des pubs »).
4. Mettre le numéro d'exécution et les identifiants dans `a-monter.json`, pousser : le workflow « Montage des pubs » dépose les vidéos dans `pubs/videos/` sur la branche (retoucher un texte ne demande que cette étape). Puis `git pull`, regarder une planche d'images et vérifier les textes, le son et la couverture.

Texte illisible sur un décor chargé : `y_textes` pour le déplacer, `fond` (halo) ou `bas` (« r,g,b », bas de l'image assombri pendant le 2e plan) dans `ecran`.

## Règles
- Pas de photo ni de prix Amazon. Le produit est une image de synthèse : le dire dans la légende.
- Ne rien promettre qui n'est pas dans `donnees/produits.js`. Ne jamais ouvrir un lien affilié par script (faux clics interdits par Amazon).
- Livre Saint : jamais au sol, toujours posé en hauteur, pas de faux texte arabe ni de verset inventé.
- Personne n'est montré de face ; une main ou un geste suffit.
- Zones sûres : rien d'important au-dessus de 150 px ni au-dessous de 1650 px.

## Publier
- YouTube (Studio, Chrome Baraka Sélection), Instagram, TikTok et Pinterest (Buffer Baraka Sélection), Facebook. Vérifier le compte et le canal avant chaque action.
- Texte : le lien affilié d'abord, puis l'accroche, la mention image de synthèse et Partenaire Amazon, 5 mots-clics au plus. Mentions IA et contenu commercial activées quand le réseau les propose.
- Après publication : vérifier en visiteur, puis noter les adresses et le statut dans `calendrier.json`.

## Gestes qui marchent
- Buffer : coller la légende par un évènement `paste` (taper « : » ouvre la liste des émojis et abîme le texte) ; vidéo par `fetch` depuis raw.githubusercontent puis `DataTransfer` sur le champ de fichier. Utiliser `<id>-tiktok.mp4` (couverture en tête).
- Pinterest refuse tout lien raccourci, même dans le texte : y mettre `lien_pinterest` (adresse Amazon complète avec le tag) comme lien de destination et aucun lien dans la description (500 signes au plus).
- TikTok : la file gratuite de 10 est souvent pleine, seul « Now » marche ; activer « AI-Generated » et « Branded content ». Instagram : activer « AI-Generated ».
- YouTube Studio : Planifier la veille ; « contenu modifié ou synthétique » = oui.
