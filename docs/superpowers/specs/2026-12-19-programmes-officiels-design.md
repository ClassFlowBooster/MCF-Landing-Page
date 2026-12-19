# Rubrique « Programmes officiels » : design

Ticket : MCF-Landing-Page#71. Décisions de Joseph du 19/12/2026, prises sur la maquette cliquable
(https://claude.ai/artifact/SH8trtqQnbCMQkTn1qUTS3) et notées dans le ticket.

## Ce que voit le visiteur

- **`/programmes/`, l'accueil** : un fil d'Ariane, un titre (« Les programmes officiels, niveau par niveau »), un chapô sans « Gratuit, sans compte », puis :
  - le bouton de recherche ;
  - « Choisissez un niveau » : 6 cartes de cycle (maternelle, cycle 2, cycle 3, collège, lycée général et technologique, lycée professionnel), chacune avec des pastilles de niveau ;
  - « Ce qui change à la rentrée N+1 » : la liste des programmes de niveau qui changent ;
  - un appel vers l'app.
- **`/programmes/<niveau>/`, une page par niveau** (19 pages) : une carte par matière, avec le nombre de compétences et l'année du programme. Les cartes portent un badge « Nouveau programme AAAA à la rentrée N+1 » ou « Programme récent (rentrée AAAA) ».
- **`/programmes/<niveau>/<matiere>/`, une page par matière** (257 pages), titrée « Programme de <matière> en <niveau> ». On y trouve :
  - un sommaire latéral ;
  - un encadré Source : texte de référence, lien vers le BO, mention de la Licence Ouverte etalab 2.0 et date des données ;
  - un bandeau si un nouveau programme est déjà publié ;
  - les boutons Imprimer et Copier la liste ;
  - les attendus de fin de cycle et les repères annuels du niveau, dans des blocs repliables, **seulement s'il y en a** ;
  - les compétences par domaine, sous-domaines compris ;
  - un appel vers l'app.

  Une matière qui n'arrive qu'à la rentrée suivante (Histoire en CE1, par exemple) a sa page : elle montre ce programme avec le bandeau « s'applique à partir de la rentrée AAAA ». Une matière qui change montre le programme en vigueur, avec en bas le nouveau programme dans un bloc repliable.
- **Maternelle** : le nom de la matière est l'intitulé du programme lui-même (« Langage », « Mathématiques », « Activités artistiques »…), et non le nom de la discipline de l'élémentaire.
- **Recherche** : elle fonctionne comme `RechercheSurimpression` de l'app.
  - Elle s'ouvre par un clic sur le bouton, ou par ⌘K / Ctrl+K ou « / ». Aucun raccourci n'est écrit à l'écran.
  - Barre de 56 px avec contour corail et halo, ✕, voile, panneau blanc de rayon 20.
  - Deux groupes : Pages (toutes, une ligne par classe), puis Compétences (une ligne par classe, 30 au plus).
  - Le pied affiche seulement un compteur.
  - ↑ et ↓ déplacent la ligne active, Entrée ouvre la page, Échap ou un clic sur le voile ferment.
  - L'index se charge à la première ouverture.
- **Navigation** : un lien « Programmes officiels » dans la barre de l'espace Enseignants et dans son menu mobile (rubrique `programmes`).

## Données

- **Source** : les YAML de MCF-App, `app/supabase/referentiels/donnees/`, branche `feat/681-lycee-app` tant qu'elle n'est pas sur main.
- **Copie versionnée** dans ce dépôt, `donnees/programmes.json` : un instantané réduit aux champs utiles, avec `rentree` (rentrée en cours) et `date` (date de l'import).
  - On la produit avec `npm run importer-programmes -- <dossier donnees>`. Le script s'appuie sur la dépendance de développement `yaml` et n'est jamais lancé en CI.
  - La génération ne lit que le JSON. Elle ne dépend ni de MCF-App, ni d'un réseau, ni de la date du jour, ce qui garantit des pages reproductibles.
- **Rentrée en cours** : la valeur `rentree` de l'instantané. La veille mensuelle de MCF-App#681 la met à jour au moment de l'import.
- **Programme en vigueur** pour un niveau : celui dont `rentree_debut ≤ rentree` et dont `rentree_fin` est vide ou `≥ rentree`.
- **Programme suivant** : le plus proche dont `rentree_debut > rentree`.
- **Deux programmes en vigueur** pour le même couple (niveau, discipline) : c'est une erreur de génération, jamais un choix silencieux.
- **Compétences d'une page** : celles du niveau. Si le programme ne précise de niveau pour aucune compétence, on les prend toutes.
- **Repères** : ceux du niveau ou sans niveau. Les attendus sont tous ceux du programme.
- **Adresses (slugs)** :
  - niveaux : `tps ps ms gs cp ce1 ce2 cm1 cm2 6e 5e 4e 3e seconde premiere terminale seconde-pro premiere-pro terminale-pro` ;
  - matières : le code de discipline, avec `_` remplacé par `-` (`francais`, `mathematiques`, `spe-maths`…).
- **Recherche** : `generer.mjs` écrit l'index dans `/programmes/recherche.json`, sous forme de lignes `[libellé, chemin de la page, matière, niveau]` (programme en vigueur seulement).

## Référencement

- Chaque page a sa balise canonical et son entrée dans le sitemap. IndexNow suit automatiquement, puisque les pages passent par `PAGES`.
- Données structurées :
  - `BreadcrumbList` sur toutes les pages ;
  - `LearningResource` sur les pages matière (`name`, `educationalLevel`, `about`, `isBasedOn`, avec l'URL du BO, et `license` etalab 2.0).
- Titre : « Programme de <matière> en <niveau> (<année>) — MyClassFlow ». La description est générée : nombre de compétences, domaines, source.
- `llms.txt` : une section « Programmes officiels » avec l'accueil et les 19 niveaux.

## Droit de reprise (validé, ticket)

Les compétences sont reprises sans reformulation. Chaque page cite le texte, le BO et la date. Aucune illustration de tiers n'est reprise.

## Charte

`MCF-Pilotage/plugins/mcf/references/design.md`, sections Couleurs, Typographie, Formes (rayons 14 pour les cartes, 20 pour la recherche, pilule pour ce qui se clique, 4 pour les étiquettes), Composants signature (recherche en surimpression). Le site garde son vouvoiement. Les classes CSS portent le préfixe `prog-`, car `.n`, `.t`, `.deux` et `.bandeau` existent déjà dans `base.css`.

## Hors champ

Les pages de comparaison entre programmes, les fiches par compétence et l'export PDF. La PR #70 (mentions « programmes officiels intégrés ») reste séparée : elle pourra pointer vers `/programmes/`.

## Relecture design (mcf:mcf-design, critique)

| Référence | Endroit | Écart | Correction |
|---|---|---|---|
| IA-06 | `.prog-source`, toutes les pages matière | bordure gauche corail sur l'encadré Source | corrigé : contour complet, fond neutre `paper-2`, rayon 14 (charte § Formes) |
| charte § Formes | `.prog-source`, `.prog-bandeau` | rayons 10 et coins asymétriques sur des encadrés | corrigé : rayon 14 (carte) |
| IA-02 (exception) | recherche en surimpression | halo corail autour de la barre | exception prévue par la charte (focus de la recherche en surimpression), valeurs reprises de `RechercheSurimpression` |
| charte § Vue d'ensemble (tutoiement) | textes de la rubrique | vouvoiement | écart voulu : le site vitrine vouvoie partout, le tutoiement vaut pour l'app |

Pastilles de couleur : seulement devant les noms de matière (charte § Couleurs, couleurs de matière). Petits libellés en majuscules (« Sommaire », « Pages ») : permis pour nommer une section d'un écran dense (charte § Typographie). Le contrôle des jetons (`verifier-charte-jetons.mjs`) ne s'applique pas ici : la PR ne touche aucun fichier de jetons de MCF-App.

**Verdict : conforme** une fois les deux corrections faites.
