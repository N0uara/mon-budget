# Mon Budget — Application de gestion de budget personnel

## Description

Application web de gestion de budget personnel (SPA) permettant de suivre les dépenses et revenus au quotidien. Fonctionne entièrement côté client, sans serveur ni dépendance externe, y compris depuis `file://`.

---

## Fonctionnalités implémentées

- **Ajout de transactions** (dépenses et revenus) avec :
  - Type (Dépense / Revenu)
  - Montant en euros
  - Catégorie (masquée automatiquement pour les revenus)
  - Date (pré-remplie à aujourd'hui)
  - Description (optionnelle)
- **Tableau de bord** :
  - Solde actuel (vert si positif, rouge si négatif)
  - Total revenus et total dépenses
  - Graphique donut (Canvas API) avec légende (%, montant, couleur)
  - Résumé des dépenses du mois courant par catégorie
- **Historique filtrable** :
  - Filtre par type (tous / dépenses / revenus)
  - Filtre par catégorie
  - Filtre par plage de dates (du / au)
  - Bouton de réinitialisation des filtres
  - Compteur de transactions visibles
- **Suppression** de transactions avec confirmation
- **Persistance** via `localStorage` (clé : `monbudget_transactions`)
- **Feedback visuel** après ajout ou suppression (bandeau vert/rouge auto-effacé)
- **Design responsive** : grille 3 colonnes → 1 colonne sur mobile (≤ 600 px)

---

## Catégories

| Catégorie     | Icône | Couleur    |
|---------------|-------|------------|
| Alimentation  | 🛒    | `#f97316`  |
| Logement      | 🏠    | `#3b82f6`  |
| Transport     | 🚗    | `#8b5cf6`  |
| Loisirs       | 🎭    | `#ec4899`  |
| Santé         | 🏥    | `#14b8a6`  |
| Autres        | 📦    | `#94a3b8`  |

> Les transactions de type **Revenu** ont toujours la catégorie `"Autres"` en stockage et n'apparaissent jamais dans le graphique des dépenses.

---

## Structure des fichiers

```
mon-budget/
├── index.html          — Structure HTML complète (SPA unique page)
├── css/
│   └── style.css       — Tous les styles (variables CSS, layout, composants, responsive)
├── js/
│   ├── data.js         — Couche localStorage (getAll, add, remove, validation)
│   ├── filters.js      — État et logique de filtrage + tri
│   ├── ui.js           — Rendu DOM (vue pure, formatage Intl)
│   ├── chart.js        — Graphique donut Canvas API
│   └── app.js          — Câblage événements, point d'entrée
├── .claude/
│   └── launch.json     — Config serveur de prévisualisation (npx serve)
└── CLAUDE.md           — Ce fichier
```

---

## Architecture JavaScript

Chaque fichier expose **un objet global via IIFE** (pas d'ES modules). Ordre de chargement dans `<body>` :

```
data.js → filters.js → ui.js → chart.js → app.js
```

| Objet global    | Responsabilité |
|-----------------|----------------|
| `BudgetData`    | CRUD localStorage — `getAll()`, `add(tx)`, `remove(id)` |
| `BudgetFilters` | État de filtre — `getState()`, `setState(partial)`, `reset()`, `apply(transactions)` |
| `BudgetUI`      | Rendu DOM — `renderBalance()`, `renderTransactionList()`, `renderAll()`, `showFeedback()` |
| `BudgetChart`   | Donut Canvas — `draw(transactions)` |
| _(IIFE anonyme)_ | `app.js` — câblage de tous les événements via `init()` |

---

## Modèle de données (localStorage)

```js
// Clé : "monbudget_transactions"
// Valeur : JSON.stringify(Array<Transaction>)

{
  id:          "uuid",            // crypto.randomUUID() avec fallback
  type:        "expense"|"income",
  amount:      42.50,             // Number, toujours positif, arrondi 2 décimales
  category:    "Alimentation",   // "Autres" pour les revenus
  date:        "2026-04-14",      // YYYY-MM-DD
  description: "Courses Lidl",   // trimé, "Sans description" si vide
  createdAt:   1713100000000      // Date.now() — pour le tri stable
}
```

---

## Conventions de code

- **Montant toujours positif** — le signe est porté par `type`, jamais par `amount`
- **Filtres ne touchent pas au solde ni au graphique** — ils n'affectent que la liste
- **Délégation d'événements** pour la suppression (listener unique sur `#transaction-list`)
- **Validation dans `data.js`** — lève des erreurs avec messages en français
- **Formatage via `Intl`** — `Intl.NumberFormat('fr-FR', {style:'currency'...})` et `Intl.DateTimeFormat('fr-FR', ...)`
- **Échappement HTML** dans `ui.js` — toutes les données utilisateur passent par `_escapeHtml()`
- **Pas de mutation de tableau** — `BudgetFilters.apply()` travaille sur une copie (`.slice()`)

---

## Algorithme du graphique donut (Canvas API)

Pour chaque tranche :
1. Agréger les dépenses par catégorie
2. `sliceAngle = (montant / total) * 2π`, départ à −π/2 (12h)
3. `ctx.arc(cx, cy, outerR, start, end)` → arc extérieur sens horaire
4. `ctx.lineTo` → vers rayon intérieur à `end`
5. `ctx.arc(cx, cy, innerR, end, start, true)` → arc intérieur sens anti-horaire
6. `ctx.closePath()` + `fill()` + `stroke()` (séparateur blanc 2 px)
7. Texte centré = total dépenses formaté sur 2 lignes
8. Légende HTML : point coloré + nom + % + montant

---

## Interface

- Langue : **français** (labels, messages d'erreur, formatage des dates et montants)
- Design : moderne et épuré, palette indigo/vert/rouge
- Breakpoints : `≤ 900px` (2 colonnes), `≤ 600px` (1 colonne, formulaire empilé)

---

## Technologies

- HTML5 (sémantique : `<header>`, `<main>`, `<section>`, `<footer>`)
- CSS3 : variables custom, CSS Grid, Flexbox, transitions
- JavaScript pur (Vanilla ES5/ES6+, IIFEs, Canvas 2D API, Intl API)
- `localStorage` — aucun backend, aucune dépendance externe, aucun npm

---

## Lancer l'application

Ouvrir `index.html` directement dans le navigateur — **aucun serveur requis**.

Pour la prévisualisation via Claude Code :
```bash
npx serve . -p 3000
```
