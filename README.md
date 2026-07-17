# App Gallery — Portfolio photo

Deux applications Vue 3 complémentaires pour gérer et publier un portfolio photographique.

| Application       | Rôle                                      | Port dev (défaut) |
|-------------------|-------------------------------------------|-------------------|
| `gallery_admin`   | Administration : photos, albums, pages    | 5173              |
| `gallery_photo`   | Site public : accueil, albums, panier ZIP | 5174              |

Les deux apps partagent les mêmes données via `gallery_photo/public/photos/index.json` et le dossier d'images `gallery_photo/public/photos/`.

---

## Prérequis

- [Node.js](https://nodejs.org/) 18+ et npm
- Un éditeur de texte ou IDE

---

## Installation

Chaque application a son propre `package.json` et ses propres dépendances.

```bash
# Admin
cd gallery_admin
npm install

# Site public
cd ../gallery_photo
npm install
```

---

## Workflow quotidien

### 1. Déposer les photos

Copiez vos fichiers image (JPG, PNG, WebP, GIF, AVIF) dans :

```
gallery_photo/public/photos/
```

Les photos ne sont **pas versionnées** par git (voir `.gitignore`).

### 2. Lancer l'admin

```bash
cd gallery_admin
npm run dev
```

Ouvrez l'URL affichée (souvent `http://localhost:5173`).

Au démarrage, l'admin :
- lit `index.json` s'il existe ;
- scanne le dossier photos ;
- ajoute automatiquement les nouveaux fichiers au JSON.

### 3. Organiser et éditer

Dans l'admin vous pouvez :

- **Bibliothèque** : toutes les photos
- **Imports** : photos sans album
- **Memories** : navigation par date
- **Places** : navigation par lieu (pays → ville → lieu)
- **Albums** : créer, éditer, supprimer des albums
- **Tags** : tags texte colorés
- **Pages** : accueil, carte photographe, réglages site

Utilisez le panneau de droite (clic sur une photo ou un album) pour éditer les métadonnées.

**Important :** cliquez sur **Enregistrer** (header) pour écrire les modifications dans `index.json`.

### 4. Bouton « Mise à jour »

Rescanne le dossier photos :
- ajoute les nouveaux fichiers ;
- **supprime du JSON** les entrées dont le fichier n'existe plus sur le disque.

Pensez à **Enregistrer** après une mise à jour.

### 5. Prévisualiser le site public

Dans un second terminal :

```bash
cd gallery_photo
npm run dev
```

Le site lit `public/photos/index.json` et sert les images depuis `public/photos/`.

### 6. Déployer

```bash
cd gallery_photo
npm run build
npm run deploy   # publie dist/ sur GitHub Pages (gh-pages)
```

Le build inclut `public/photos/` (images + `index.json`). Vérifiez que vos photos et le JSON sont bien présents avant de déployer.

---

## gallery_admin — Guide des fonctionnalités

### Header

| Action | Description |
|--------|-------------|
| Enregistrer | Écrit `index.json` |
| Mise à jour | Rescanne le dossier photos |
| Tout sélectionner | Sélectionne les photos visibles |
| Poubelle | Vide la sélection (panier admin) |
| Grille ± | Colonnes de 2 à 10 |
| Cover / Fit | Mode d'affichage des vignettes |
| Tags | Applique un tag aux photos sélectionnées |
| Favori | Bascule le favori |
| Séparateurs date | Année / Mois / Journée / Tout |
| Rotation | Rotation anti-horaire (270°) |
| Filtres | Orientation, favoris, tag |

### Photos

- **Clic** : sélectionner
- **Double-clic** : lightbox plein écran (← → pour naviguer, Échap pour fermer)
- **Panneau droit** : album, favori, tags, lieu

### Albums

- Album **admin** (système) : photos pour la homepage et la carte de visite ; masqué du site public
- **Couverture** : photo utilisée sur la carte album et le hero de la page album
- **Lieu album** : propagé à toutes les photos sauf modification individuelle
- **Supprimer** : déplace les photos vers Imports

### Pages

- **Accueil** : blocs hero, damier, CTA, à la une, footer
- **Carte de visite** : photo, nom, email, réseaux, message readme (inclus dans le ZIP panier)
- **Admin** : titre du menu du site public

---

## gallery_photo — Guide des fonctionnalités

### Navigation

- **Accueil** (`/`) : blocs configurés dans l'admin
- **Albums** (`/archive`) : grille d'albums avec filtres
- **Page album** (`/album/:slug`) : hero, filtres, galerie, lightbox

### Panier

- Sélectionner des photos ou un album entier
- Télécharger un **ZIP** avec structure par album + `readme.txt`
- Modal contact (email photographe)

### Filtres (page album)

- Date, tags (uniquement ceux présents dans l'album), lieux
- Mode sélection → ajout au panier

---

## Structure du projet

```
App_gallery/
├── README.md                 ← ce fichier
├── promp.txt                 ← cahier des charges et rapports
├── gallery_admin/
│   ├── src/
│   │   ├── components/       ← UI admin
│   │   ├── composables/      ← useGalleryStore (état global)
│   │   ├── services/         ← API client dev
│   │   └── types/            ← types partagés (modèle de données)
│   ├── vite-plugin-gallery-api.ts  ← API fichiers en dev
│   └── vite.config.ts
└── gallery_photo/
    ├── public/photos/        ← images + index.json
    ├── src/
    │   ├── pages/            ← Home, Archive, Album
    │   ├── components/       ← Header, Footer, Panier, Contact
    │   ├── composables/      ← useGallery (état public)
    │   └── services/         ← export ZIP
    └── vite.config.ts
```

---

## Fichier `index.json`

Fichier central généré par l'admin. Structure simplifiée :

```json
{
  "version": 1,
  "photos": [{ "id", "filename", "albumId", "textTagIds", "location", ... }],
  "albums": [{ "id", "title", "url", "photoIds", "coverPhotoId", "location", ... }],
  "textTags": [{ "id", "name", "color" }],
  "homepage": [{ "type": "hero" | "damier" | "cta" | "featured" | "footer", ... }],
  "photographer": { "name", "email", "photo", "socials", "readmeMessage" },
  "siteSettings": { "menuTitle" }
}
```

---

## Scripts npm

### gallery_admin

| Commande | Action |
|----------|--------|
| `npm run dev` | Serveur de développement + API fichiers |
| `npm run build` | Build production |
| `npm run preview` | Prévisualiser le build |

### gallery_photo

| Commande | Action |
|----------|--------|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build production |
| `npm run preview` | Prévisualiser le build |
| `npm run deploy` | Déploiement GitHub Pages |

---

## Dépannage

### Erreur « Install @vitejs/plugin-vue »

1. Exécutez `npm install` dans le dossier de l'app concernée.
2. Lancez `npm run dev` **depuis** `gallery_admin` ou `gallery_photo`, pas depuis la racine.

### Les photos n'apparaissent pas dans l'admin

- Vérifiez qu'elles sont dans `gallery_photo/public/photos/`.
- Cliquez **Mise à jour** puis **Enregistrer**.

### Le site public ne reflète pas les changements

- L'admin doit avoir **Enregistré** (écriture de `index.json`).
- Rechargez la page du site public (ou relancez `npm run dev`).

### Chemins et API en développement

L'admin utilise un plugin Vite qui :
- lit/écrit `../gallery_photo/public/photos/index.json`
- sert les images sous `/photos/`
- expose `/api/gallery/*` pour le CRUD en dev

---

## Licence

Projet privé — usage personnel.
