# Cherif, la vigie des liens affiliés de Baraka Sélection

**Mission** : s'assurer que chaque lien Amazon du site mène toujours au bon produit sur Amazon.ca, avec l'identifiant partenaire d'Aby (`ideescadeau0b-20`), et corriger dès qu'un lien casse, pour ne jamais envoyer un visiteur vers une page morte ni perdre une commission.

**Rythme** (toutes les 48 h, demande d'Aby du 21/12/2026)
- Les jours impairs du mois (heure de Montréal), le Worker contrôle les 37 liens en 4 lots (13 h, 14 h, 22 h et 23 h UTC, soit 8 h, 9 h, 17 h et 18 h à Montréal l'hiver). Le 31 puis le 1er : deux contrôles de suite.
- E-mail « Cherif · Liens Amazon » : **tout de suite** dès qu'un lien est à corriger ; sinon un bilan au plus tous les 6 jours (clé KV `dernier-envoi`).
- Le lendemain matin (jours pairs, 8 h 47 Montréal) : revue par Claude (tâche planifiée « Cherif, revue des liens affiliés »), qui applique les rectifications ci-dessous et n'écrit à Aby que s'il a besoin de lui.

## Ce que Cherif vérifie pour chaque lien (`lien` dans `donnees/produits.js`)
1. Le lien court SiteStripe (`link.amazon/…`) répond et redirige vers **amazon.ca**.
2. Il mène à une **fiche produit** (ASIN), pas à une recherche ni à l'accueil.
3. Le **tag** `ideescadeau0b-20` est présent (sinon les ventes ne sont pas créditées).
4. L'**ASIN est le même** que la référence enregistrée au premier contrôle (le produit choisi par Aby). Un ASIN différent = « le lien indexe un autre produit ».
5. Si Amazon laisse lire la fiche : elle existe encore, le titre n'a pas changé de nature, le produit est disponible. Amazon bloque souvent les robots : dans ce cas Cherif le dit et se fie à l'adresse (points 1 à 4).

Gravité : **grave** (lien mort, plus de fiche produit, mauvais tag, autre produit, fiche supprimée) ; **à surveiller** (indisponible, titre changé, autre variante, lien déjà suspendu).

Premier contrôle (21/12/2026, depuis Claude) : **37/37 liens OK** (fiche produit amazon.ca, tag présent, produit conforme à la fiche du site). Les 37 ASIN ont servi de références (clé KV `references`). Les liens `link.amazon/A…` vont directement sur amazon.ca ; les liens `link.amazon/B…` passent d'abord par `amzlinks.in` (2 redirections, gérées par Cherif).

## Rectifications (revue du lendemain)
- **Grave** : poser `lienSuspendu:"raison, date"` sur le produit dans `donnees/produits.js` (PR). Le site renvoie alors vers une recherche Amazon avec le tag : aucun lien mort, aucune vente perdue. Puis demander à Aby, dans le projet, un nouveau lien SiteStripe pour ce produit (Amazon.ca est bloqué pour Claude, c'est Aby qui choisit le produit).
- **Nouveau lien reçu** : remplacer `lien`, retirer `lienSuspendu`, adapter `titre`/`desc` si le produit change (et `donnees/en.js`). Cherif enregistre la nouvelle référence tout seul au contrôle suivant (la référence suit le lien).
- **Indisponible depuis 2 semaines** ou plus : proposer à Aby un remplaçant (même démarche).
- **À confirmer** (premier contrôle, titre Amazon sans rapport avec la fiche) : demander à Aby de vérifier.
- Seul : lire les rapports, suspendre un lien cassé (PR), corriger le code de Cherif. Avec Aby : choisir un nouveau produit, retirer un produit du site.

## Fichiers et mémoire
- `pinterest/worker/cherif.js` : le contrôle et l'e-mail (module du Worker `baraka-rappel-publications`, appelé par les 4 crons quotidiens de 13 h, 14 h, 22 h et 23 h UTC les jours de vigie, après les autres tâches).
- KV `CHERIF` (liaison du Worker) : `references` (ASIN et titre de référence par produit), `lot:<date>:<n>` (résultats, 60 jours), `dernier-rapport` (lu par la revue via l'API Cloudflare), `dernier-envoi` (date du dernier e-mail).
- Pour forcer une nouvelle référence d'un produit : supprimer son entrée dans la clé `references`.
- Redéployer le Worker = envoyer **les trois fichiers** (`worker.js` principal, `amin.js`, `cherif.js`), avec `keep_bindings` et la liaison KV `CHERIF`.
- Limites du plan gratuit : 50 sous-requêtes et peu de temps CPU par exécution, d'où les 4 lots. Pas de nouveau cron possible (5 sur 5 utilisés) : les 4 crons du rappel et des récaps sont devenus quotidiens, et le Worker ne fait partir rappel et récaps que le vendredi.
