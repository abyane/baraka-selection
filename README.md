# Baraka Sélection — site affilié Amazon.ca

Site statique bilingue (français / anglais) pour la communauté musulmane au Canada : https://barakaselection.ca. Les pages sont générées par `build.js` à partir des fichiers du dossier `donnees/`, puis mises en ligne automatiquement par Cloudflare Pages à chaque modification de la branche `main`.

## Modifier le site

| Je veux… | Fichier |
|---|---|
| Changer l'identifiant Amazon, l'e-mail, l'adresse du site, le code Google | `donnees/config.js` |
| Ajouter, modifier ou retirer un produit ou une catégorie | `donnees/produits.js` |
| Écrire ou modifier un guide | `donnees/articles/*.html` (FR) et `donnees/articles-en/*.html` (EN) |
| Traduire un produit ou une catégorie en anglais | `donnees/en.js` |
| Changer le design | `assets/style.css` |

Sur GitHub, il suffit d'éditer le fichier dans le navigateur et de valider : Cloudflare régénère et republie le site tout seul en 1 à 2 minutes.

### Un produit
```js
{ cat:"bakhour", nom:"Bakhour au bois d'oud", desc:"…", recherche:"bakhour oud", badge:"Populaire" }
```
`recherche` = mots-clés envoyés à Amazon.ca. Ajoute `asin:"B0XXXXXXXX"` pour pointer vers un produit précis.

### Un guide
Chaque fichier de `donnees/articles/` commence par ses infos SEO :
```html
<!-- {"titre":"…","court":"…","description":"…","date":"2027-01-10","ordre":8,"cats":["bakhour"]} -->
```
puis le texte en HTML. Pour insérer des produits : `[[produits noms="Nom 1|Nom 2"]]` ou `[[produits cats=bakhour max=3]]`.

## Hébergement
Cloudflare Pages, projet connecté à ce dépôt. Réglages : commande de build `node build.js`, dossier de sortie `_site`. Domaine : barakaselection.ca (et www).

## Tester sur son ordinateur
`node build.js` puis ouvrir `_site/index.html`.

## Règles Amazon Partenaires
- La phrase de divulgation est dans le pied de chaque page : ne pas la retirer.
- Pas de prix ni de photos Amazon recopiés à la main (autorisés seulement via l'API Amazon, après 3 ventes).
- Pas de liens Amazon dans des e-mails, PDF ou messages privés. Ne pas acheter via ses propres liens.
- 3 ventes qualifiées dans les 180 jours suivant l'inscription, sinon le compte est fermé.

Le plan SEO (calendrier, Pinterest, Facebook, Search Console) est dans le document « Plan SEO Baraka Sélection ».
