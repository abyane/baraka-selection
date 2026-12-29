# Cherif, la vigie des liens affiliés de Baraka Sélection

**Mission** : s'assurer que chaque lien Amazon du site mène toujours au bon produit sur Amazon.ca, avec l'identifiant partenaire d'Aby (`ideescadeau0b-20`), et corriger dès qu'un lien casse, pour ne jamais envoyer un visiteur vers une page morte ni perdre une commission.

**Règle d'or (29/12/2026)** : Cherif et toute revue par Claude **n'ouvrent jamais un lien affilié** (`link.amazon/…`, `amzlinks.in/…`, ni une adresse Amazon avec `tag=`). Chaque ouverture compte comme un clic dans Amazon Partenaires, et les clics générés par des robots sont interdits par les règles du programme (section 6(s)). Les contrôles toutes les 48 h de décembre ouvraient les liens et ont gonflé les clics : c'est arrêté.

**Rythme** (une fois par mois, demande d'Aby du 29/12/2026)
- Le **1er de chaque mois** (heure de Montréal), le Worker contrôle les 37 fiches en 4 lots (13 h, 14 h, 22 h et 23 h UTC). E-mail « Cherif · Liens Amazon » au dernier lot.
- Le **2 au matin** (8 h 47 Montréal) : revue par Claude (tâche planifiée « Cherif, revue des liens affiliés »), qui applique les rectifications ci-dessous et n'écrit à Aby que s'il a besoin de lui.

## Ce que Cherif vérifie pour chaque produit
Chaque produit de `donnees/produits.js` porte `lien` (SiteStripe) **et** `asin` (le produit vers lequel ce lien mène, relevé une fois le 21/12/2026). Cherif lit la fiche **sans identifiant partenaire** : `https://www.amazon.ca/dp/<asin>`.
1. La fiche existe encore (sinon **grave** : le lien mène à une page morte).
2. Si Amazon laisse lire la fiche (souvent 2 sur 3) : le produit est disponible, et son titre n'a pas changé de nature depuis la référence (clé KV `references`) — sinon **à surveiller**.
3. Un produit sans `asin` est signalé (**à surveiller**) : à renseigner à la revue.

Ce qui n'est plus vérifié : la redirection du lien court et la présence du tag. Les liens SiteStripe sont figés par Amazon (le tag est inscrit dedans), et les vérifier coûterait un clic.

## Rectifications (revue du 2)
- **Grave** : poser `lienSuspendu:"raison, date"` sur le produit dans `donnees/produits.js` (PR). Le site renvoie alors vers une recherche Amazon avec le tag : aucun lien mort, aucune vente perdue. Puis demander à Aby, dans le projet, un nouveau lien SiteStripe pour ce produit.
- **Nouveau lien reçu** : remplacer `lien`, retirer `lienSuspendu`, adapter `titre`/`desc` si le produit change (et `donnees/en.js`), et **renseigner `asin`** à partir de ce qu'Aby voit sur la fiche (ligne « ASIN » ou adresse `/dp/…` de la page qu'il a ouverte), jamais en ouvrant le lien.
- **Indisponible deux mois de suite** : proposer à Aby un remplaçant.
- Seul : lire les rapports, suspendre un lien cassé (PR), corriger le code de Cherif. Avec Aby : choisir un nouveau produit, retirer un produit du site.

## Fichiers et mémoire
- `pinterest/worker/cherif.js` : le contrôle et l'e-mail (module du Worker `baraka-rappel-publications`, appelé par les 4 crons quotidiens de 13 h, 14 h, 22 h et 23 h UTC le 1er du mois, après les autres tâches).
- KV `CHERIF` (liaison du Worker) : `references` (titre Amazon de référence par produit et ASIN), `lot:<date>:<n>` (résultats, 120 jours), `dernier-rapport` (lu par la revue via l'API Cloudflare).
- Pour forcer une nouvelle référence d'un produit : supprimer son entrée dans la clé `references`.
- Redéployer le Worker = envoyer **les trois fichiers** (`worker.js` principal, `amin.js`, `cherif.js`), avec `keep_bindings` et la liaison KV `CHERIF`.
- Limites du plan gratuit : 50 sous-requêtes et peu de temps CPU par exécution, d'où les 4 lots. Pas de nouveau cron possible (5 sur 5 utilisés) : les 4 crons du rappel et des récaps sont quotidiens, et le Worker ne fait partir rappel et récaps que le vendredi.
