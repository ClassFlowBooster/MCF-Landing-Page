# Rubrique « Programmes officiels » : plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal :** générer `/programmes/`, 19 pages niveau et 257 pages matière à partir d'un instantané JSON des programmes de MCF-App, avec une recherche en surimpression.

**Architecture :** l'import YAML → `donnees/programmes.json` se fait à la main, avec la dépendance de dev `yaml`. Un modèle pur (`outils/programmes/modele.mjs`) en déduit niveaux, matières et pages. Les corps HTML (`outils/corps/programmes.mjs`) s'ajoutent à `PAGES`. Le script client `assets/js/programmes.js` porte la recherche, l'impression et la copie.

**Tech :** Node 22, ESM, `node --test`, aucun framework. **Spec :** `docs/superpowers/specs/2026-12-19-programmes-officiels-design.md`.

## Global Constraints

- **Génération reproductible** : aucune lecture de date ni de MCF-App pendant `npm run generer` ; `tests/pages-generees.test.mjs` doit rester vert.
- **Textes officiels** : chaque libellé est repris tel quel, échappé (`&`, `<`, `"`) et jamais reformulé.
- **CSS** : préfixe `prog-` pour toutes les nouvelles classes ; pas de couleur hors des variables de `base.css` et des jetons de la charte.
- **Ton** : vouvoiement (ton du site) ; aucune mention « Gratuit, sans compte » dans le chapô de la rubrique.
- **Hors ligne** : `donnees/` ne doit pas être servi (`.dockerignore`) ; `programmes/recherche.json` l'est.

## Review Focus

1. **Deux programmes en vigueur** pour un même couple (niveau, discipline) : la génération échoue avec un message qui cite les deux codes (test, tâche 1).
2. **Programme sans domaine** (programmes 2020 résumés) ou compétence dont le domaine est inconnu : les compétences s'affichent quand même sous « Compétences », sans titre vide (test, tâche 2).
3. **Libellé contenant `<`, `&` ou `"`** : la page reste valide et le texte s'affiche à l'identique (test, tâche 2).
4. **Recherche sans résultat, requête d'une lettre, accents (« ecrire » trouve « Écrire »)** : message clair, aucune erreur (test, tâche 4).
5. **Matière qui n'arrive qu'à la rentrée suivante**, ou niveau sans aucun programme en vigueur : la page existe, avec un bandeau, et le compteur ne dit jamais « undefined » (test, tâche 2).

---

### Tâche 1 : instantané et modèle

**Fichiers :** créer `outils/programmes/importer.mjs`, `outils/programmes/modele.mjs`, `donnees/programmes.json`, `tests/programmes-modele.test.mjs` ; modifier `package.json` (devDependency `yaml`, script `importer-programmes`) et `.dockerignore` (`donnees`).

**Interfaces produites (modele.mjs) :**
- `NIVEAUX` : `[{ code, slug, nom, cycle }]`, dans l'ordre de la spec ; `CYCLES` : `[{ titre, niveaux: [code] }]`.
- `slugMatiere(code) → string`.
- `construire(instantane) → { rentree, date, niveaux: [{ ...niveau, chemin, matieres: [Matiere] }] }`, avec `Matiere = { code, slug, libelle, ordre, chemin, actuel?: Prog, suivant?: Prog }` et `Prog = { code, libelle, annee, debut, texte, url, socle, domaines, competences, attendus, reperes }`, déjà filtrés pour le niveau.
- `indexRecherche(modele) → [[libelle, chemin, matiere, niveau]]`.

**Format de l'instantané :** `{ rentree, date, disciplines: [{code, libelle, ordre}], programmes: [{ code, libelle, texte_reference, url, discipline, cycle, application, socle, domaines, competences, attendus_fin_cycle, reperes_annuels }] }`, où les domaines et compétences n'ont plus d'`id`.

- [ ] Tests (rouges d'abord) sur un petit instantané en dur dans le test :
  - le programme en vigueur et le suivant sont bien choisis pour `rentree = 2026` ;
  - la page « Éducation physique et sportive » en CE1 a `actuel` (2020) et `suivant` (2026, début 2027) ;
  - une compétence sans niveau s'applique à tous les niveaux ;
  - un repère d'un autre niveau est exclu ;
  - en maternelle, le libellé est la partie du libellé du programme avant « — » ;
  - deux programmes en vigueur font lever une erreur qui contient les deux codes ;
  - `slugMatiere("spe_maths") === "spe-maths"` ;
  - `indexRecherche` ne prend que les programmes en vigueur.
- [ ] Implémenter `modele.mjs`. Implémenter `importer.mjs` (lit `*/*.yaml` et `matieres.yaml`, `--rentree` à 2026 par défaut, `date` = jour de l'import), le lancer sur la copie extraite d'`origin/feat/681-lycee-app` et commiter le JSON.
- [ ] `npm test` sur le Pro (tests_pro), puis commit.

### Tâche 2 : pages générées

**Fichiers :** créer `outils/corps/programmes.mjs`, `tests/programmes-pages.test.mjs` ; modifier `outils/pages.mjs`, `outils/gabarits.mjs` (lien de barre et menu mobile, espace enseignants), `outils/donnees-structurees.mjs`, `outils/racine.mjs` (`llms`), `assets/css/base.css` (classes `prog-`, `@media print`).

**Interfaces :**
- Consomme `construire`, `NIVEAUX`, `CYCLES`.
- Produit `accueilProgrammes(modele)`, `pageNiveau(modele, niveau)`, `pageMatiere(modele, niveau, matiere)` (chaînes HTML) et `pagesProgrammes(modele) → [entrée de PAGES]` (`espace: "enseignants"`, `rubrique: "programmes"`, `scripts: ["programmes.js"]`).

- [ ] Tests (rouges d'abord) :
  - 277 pages, avec des chemins uniques ;
  - la page `/programmes/ce1/francais/` porte le h1 « Programme de français en CE1 », cite « BO n°41 » ou le texte réel, contient le lien BO et « etalab » ;
  - la page de maths en 4e porte le bloc « Attendus de fin de cycle (12) » et le bandeau « rentrée 2027 » ;
  - la page de français en CE1 n'a aucun bloc d'attendus ;
  - un libellé `A < B & "C"` est échappé ;
  - un programme sans domaine affiche ses compétences ;
  - le lien « Programmes officiels » apparaît dans la barre des enseignants ;
  - le JSON-LD de la page matière contient `LearningResource` et `BreadcrumbList` ;
  - aucun titre ni aucune description en double sur les 277 pages (le test existant de `generation.test.mjs` doit passer).
- [ ] Implémenter, `npm run generer`, vérifier sur un rendu local, commit (pages générées comprises).

### Tâche 3 : recherche, impression, copie

**Fichiers :** créer `assets/js/programmes.js`, `tests/programmes-recherche.test.mjs` ; modifier `outils/generer.mjs` (écrit `programmes/recherche.json`).

**Interfaces :** `programmes.js` exporte `normaliser(t)`, `chercher(index, pages, requete, max = 30) → { pages, competences, total }` et `texteListe(racine)`, et branche le DOM au chargement (garde `typeof document`).

- [ ] Tests (rouges d'abord) :
  - « tps » renvoie la page niveau TPS ;
  - « activ » renvoie toutes les pages de maternelle qui correspondent, sans limite ;
  - « ecrire » trouve « Écrire » ;
  - « x » renvoie un résultat vide sans erreur ;
  - 30 compétences au plus, avec `total` exact ;
  - `texteListe` produit les titres de domaine puis « - compétence ».
- [ ] Implémenter le comportement de la spec : surimpression, clavier, voile, ✕, chargement de l'index au premier usage, message d'échec du chargement affiché sur place. Commit.

### Tâche 4 : revue et aperçu

- [ ] Suite complète sur le Pro.
- [ ] Revue finale : relecteur Opus et Codex en second regard (`superpowers:requesting-code-review`).
- [ ] Critique `mcf:mcf-design` sur captures (accueil, niveau, matière, recherche ouverte, 375 px).
- [ ] Aperçu en ligne pour Joseph.
- [ ] PR liée à #71, rattachée par `bind_pr`.

## Recette (inventaire des contrôles)

- **Accueil :**
  - chaque pastille de niveau mène à sa page ;
  - le bloc « Ce qui change » liste des liens valides ;
  - l'appel mène à `app.myclassflow.fr`.
- **Page niveau :** chaque carte mène à sa page matière ; les badges sont cohérents avec les dates ; le fil d'Ariane fonctionne.
- **Page matière :**
  - le sommaire (ancres), le lien BO (nouvel onglet) et le bandeau « nouveau programme » qui s'ouvre ;
  - les blocs Attendus et Repères, présents seulement s'ils ont du contenu ;
  - Imprimer : un aperçu sans menu ni pied de page ;
  - Copier la liste : le presse-papiers contient la liste et une confirmation s'affiche sur place.
- **Recherche :**
  - ouverture au clic, par ⌘K et par « / » ;
  - ↑, ↓, Entrée ;
  - fermeture par Échap, par le voile et par ✕ ;
  - état vide, aucun résultat, beaucoup de résultats (« nombre »), échec du chargement de l'index (réseau coupé).
- **Téléphone, 375 px :** cartes sur une colonne, sommaire masqué, recherche lisible quand le clavier est ouvert.
- **Barre :** le lien « Programmes officiels » est actif sur la rubrique ; le menu mobile le contient.

Le site n'a aucun parcours Playwright de MCF-App : un agent neuf déroule cette recette dans Chrome sur l'aperçu.
