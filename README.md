# Docteur 3B — site docteur3b.fr

Site statique (HTML, CSS, JavaScript natif), sans framework ni base de données, hébergé sur **GitHub Pages**. Aucun cookie, aucun traceur publicitaire ; mesure d'audience anonyme avec GoatCounter.

Ce fichier est une documentation technique de maintenance. Il n'est **pas publié** sur docteur3b.fr (exclu par `_config.yml`).

---

## 1. Contenu du dépôt

| Fichier | Rôle |
|---|---|
| `index.html` | Accueil |
| `soignants.html`, `patients-proches.html` | Pages des deux séries |
| `videos.html` | Toutes les vidéos, avec filtres par série et par thème |
| `a-propos.html`, `contact.html` | Présentation et contact |
| `mentions-legales.html`, `confidentialite.html` | Pages légales (exclues de l'indexation : `noindex`) |
| `404.html` | Page d'erreur « Fausse note » |
| `style.css` | Mise en forme |
| `script.js` | Menu mobile, vidéos, filtres, générique, réseaux sociaux |
| `videos.json` | **Liste des vidéos** : seul fichier à modifier pour publier une capsule |
| `sitemap.xml`, `robots.txt` | Référencement |
| `CNAME` | Domaine personnalisé : `docteur3b.fr` |
| `_config.yml` | Fichiers à ne pas publier sur le site (dont ce README) |
| `favicon.ico`, `apple-touch-icon.png` | Icônes |
| `assets/fonts/` | Polices Anton, Montserrat, Inter hébergées localement (licence SIL OFL) |
| `assets/img/` | Micro, trait rouge, texture « usée », image de partage, icônes |
| `assets/audio/` | Emplacement du générique (`generique.mp3`) |
| `assets/miniatures/` | Emplacement des miniatures des vidéos |

---

## 2. Ajouter une capsule vidéo

1. Publier la vidéo sur YouTube.
2. Récupérer son **identifiant** : les 11 caractères après `v=` (ex. `youtube.com/watch?v=AbCdEfGhIjK`) ou après `/shorts/`.
3. *(Facultatif)* Déposer une miniature 1280 × 720 px en `.webp` ou `.jpg` (moins de 150 Ko) dans `assets/miniatures/`.
4. Ajouter un bloc dans la liste `"videos"` de `videos.json` :

```json
"videos": [
  {
    "titre": "La morphine accélère-t-elle la fin de vie ?",
    "description": "Une idée reçue tenace, décryptée en deux minutes.",
    "serie": "patients-proches",
    "categorie": "Douleur",
    "duree": "2:05",
    "date": "2027-01-15",
    "youtube": "AbCdEfGhIjK",
    "miniature": "assets/miniatures/morphine-fin-de-vie.webp",
    "references": [
      { "texte": "HAS — Recommandation (année)", "url": "https://www.has-sante.fr/..." }
    ]
  }
]
```

- `serie` : `soignants` ou `patients-proches` (obligatoire).
- `categorie` : thème libre. Le filtre par thème apparaît dès qu'il existe deux thèmes.
- `date` : `AAAA-MM-JJ`. Une date future masque la vidéo jusqu'au jour J.
- `"publie": false` masque une vidéo sans la supprimer.
- Séparer deux vidéos par une virgule ; en cas de doute, vérifier le fichier avec un validateur JSON.

La vidéo apparaît automatiquement dans « Dernières vidéos » (les 3 plus récentes), sur la page de sa série et dans « Toutes les vidéos ». Les données structurées `VideoObject` sont générées automatiquement.

Aucune connexion à YouTube n'a lieu avant le clic du visiteur sur « Lire » (lecteur `youtube-nocookie.com`). Sans miniature locale, une vignette « 3B » est affichée.

---

## 3. Réseaux sociaux

Facebook, Instagram et YouTube (https://www.youtube.com/@docteur3b) sont actifs (accueil et pied de page de chaque page, nouvel onglet, sans widget ni traceur) et déclarés dans les données structurées (`sameAs`).

LinkedIn est masqué. Pour l'activer, renseigner son adresse officielle en haut de `script.js` :

```js
const RESEAUX = {
  youtube: "",
  linkedin: "https://www.linkedin.com/..."
};
```

---

## 4. Générique

Déposer le fichier `assets/audio/generique.mp3` (quelques secondes, idéalement moins de 300 Ko). Le bouton « Écouter le générique » apparaît automatiquement dès que le fichier est en ligne, et reste masqué tant qu'il est absent. Lecture uniquement au clic.

---

## 5. Maintenance

- **Cache** : après toute modification de `style.css` ou `script.js`, augmenter le numéro `?v=` dans les balises `<link>` et `<script>` de toutes les pages.
- **Sitemap** : mettre à jour la date `<lastmod>` d'une page modifiée dans `sitemap.xml`.
- **Fichiers non publiés** : tout fichier à garder hors du site (notes, documents de travail) doit être ajouté à la liste `exclude` de `_config.yml`.
- **Aperçu en local** (les vidéos sont chargées depuis `videos.json`) :

```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

---

## 6. Hébergement et domaine

- **GitHub Pages** : Settings → Pages → *Deploy from a branch* → `main` / `(root)`, domaine personnalisé `docteur3b.fr`, *Enforce HTTPS* coché.
- **DNS** (chez le registraire) — ne pas toucher aux enregistrements MX ni aux TXT de vérification :

| Type | Hôte | Valeur |
|---|---|---|
| A | `@` | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` |
| AAAA | `@` | `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153` |
| CNAME | `www` | `docteur3b.github.io.` |

- **Google Search Console** : propriété *Domaine* `docteur3b.fr`, sitemap `https://docteur3b.fr/sitemap.xml`.
