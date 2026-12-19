// Rubrique « Programmes officiels » (#71) : accueil, une page par niveau, une page
// par niveau et par matière. Les libellés officiels sont repris tels quels, échappés.
import { CYCLES, NIVEAUX } from "../programmes/modele.mjs";
import { filAriane } from "./fiche.mjs";

export const RACINE = "/programmes/";
const echap = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;
const dateFr = (d) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));

/** « de français », « d'histoire » : la matière en minuscule initiale, avec l'élision. */
export function deMatiere(libelle) {
  const l = libelle.charAt(0).toLowerCase() + libelle.slice(1);
  return /^[aeiouyhéèêàâîôû]/i.test(l) ? `d’${l}` : `de ${l}`;
}

const prog = (m) => m.actuel ?? m.suivant;
const niveauDe = (modele, code) => modele.niveaux.find((n) => n.code === code);
const COULEURS = { francais: "#6366F1", mathematiques: "#06B6D4", questionner_monde: "#10B981", enseignements_artistiques: "#EC4899", eps: "#F59E0B", lv: "#8B5CF6" };
const point = (code) => `<span class="prog-point" style="background:${COULEURS[code] ?? "#8A8278"}" aria-hidden="true"></span>`;

const recherche = () => `<button type="button" class="prog-declencheur" data-prog-recherche aria-haspopup="dialog">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
    <span>Rechercher un niveau, une matière, une compétence…</span></button>`;

const appel = (titre) => `<aside class="prog-appel"><div><h2>${titre}</h2>
    <p>Dans MyClassFlow, vous choisissez les compétences dans la liste officielle au moment de préparer votre séance.</p></div>
    <a class="btn" href="https://app.myclassflow.fr">Essayer gratuitement</a></aside>`;

// ---------- Accueil ----------

export const titreChangements = (modele) => `Ce qui change à la rentrée ${modele.rentree + 1}`;
export const changements = (modele) =>
  modele.niveaux.flatMap((n) => n.matieres.filter((m) => m.suivant && m.suivant.debut === modele.rentree + 1).map((m) => ({ n, m })));

export function accueilProgrammes(modele) {
  const ch = changements(modele);
  return `<article class="page prog">
  ${filAriane([["Enseignants", "/enseignants/"], ["Programmes officiels", null]])}
  <h1 class="prog-h1">Les programmes officiels, niveau par niveau</h1>
  <p class="prog-chapo">Les compétences des programmes de l’Éducation nationale, de la maternelle au lycée, reprises mot pour mot des textes officiels et classées par niveau et par matière. Chaque page cite l’arrêté et le Bulletin officiel.</p>
  ${recherche()}
  <h2 class="prog-h2">Choisissez un niveau</h2>
  <div class="prog-cycles">
    ${CYCLES.map((c) => `<section class="prog-carte"><h3>${c.titre}</h3>
      <div class="prog-pastilles">${c.niveaux.map((code) => { const n = niveauDe(modele, code); return `<a class="prog-pastille" href="${n.chemin}">${n.nom}</a>`; }).join("")}</div></section>`).join("\n    ")}
  </div>
  ${ch.length ? `<h2 class="prog-h2">${titreChangements(modele)}</h2>
  <section class="prog-carte"><p class="prog-petit">${pluriel(ch.length, "programme")} de niveau changent. Chaque page montre le programme en vigueur et le nouveau.</p>
    <ul class="prog-changements">${ch.map(({ n, m }) => `<li><a href="${m.chemin}">${echap(m.libelle)} en ${n.nom}</a> : programme ${m.suivant.annee}</li>`).join("")}</ul></section>` : ""}
  ${appel("Les programmes déjà intégrés à vos fiches de préparation")}
</article>`;
}

// ---------- Page niveau ----------

function badge(modele, m) {
  if (m.suivant) return `<span class="prog-tag prog-tag--ambre">Nouveau programme ${m.suivant.annee} à la rentrée ${m.suivant.debut}</span>`;
  if (m.actuel.debut >= modele.rentree - 1) return `<span class="prog-tag prog-tag--vert">Programme récent (rentrée ${m.actuel.debut})</span>`;
  return "";
}

export function pageNiveau(modele, n) {
  return `<article class="page prog">
  ${filAriane([["Enseignants", "/enseignants/"], ["Programmes officiels", RACINE], [n.nom, null]])}
  <h1 class="prog-h1">Programmes officiels en ${n.nom}</h1>
  <p class="prog-chapo">Toutes les matières de ${n.nom}, avec le programme en vigueur à la rentrée ${modele.rentree} et, quand il est déjà publié, le prochain programme.</p>
  ${recherche()}
  <div class="prog-matieres">
    ${n.matieres.map((m) => `<a class="prog-carte prog-matiere" href="${m.chemin}">
      <h2>${point(m.code)}${echap(m.libelle)}</h2>
      <span class="prog-nb">${m.actuel ? `${pluriel(m.actuel.competences.length, "compétence")} · programme ${m.actuel.annee}` : `À partir de la rentrée ${m.suivant.debut}`}</span>
      ${badge(modele, m)}</a>`).join("\n    ")}
  </div>
  ${appel("Les programmes déjà intégrés à vos fiches de préparation")}
</article>`;
}

// ---------- Page matière ----------

/** Compétences rangées par domaine (domaines racines en h2, sous-domaines en h3). */
export function arbre(p, prefixe = "") {
  const enfants = new Map();
  for (const d of p.domaines) enfants.set(d.parent ?? "", [...(enfants.get(d.parent ?? "") ?? []), d]);
  const parDomaine = new Map();
  const orphelines = [];
  const connus = new Set(p.domaines.map((d) => d.code));
  for (const c of p.competences) {
    if (c.domaine && connus.has(c.domaine)) parDomaine.set(c.domaine, [...(parDomaine.get(c.domaine) ?? []), c.libelle]);
    else orphelines.push(c.libelle);
  }
  const compte = (code) => (parDomaine.get(code)?.length ?? 0) + (enfants.get(code) ?? []).reduce((s, e) => s + compte(e.code), 0);
  const liste = (l) => (l?.length ? `<ul class="prog-comp">${l.map((t) => `<li>${echap(t)}</li>`).join("")}</ul>` : "");
  const rendu = (parent, prof) => (enfants.get(parent) ?? []).filter((d) => compte(d.code)).map((d) => (prof === 0
    ? `<section class="prog-domaine" id="${echap(prefixe + d.code)}"><h2>${echap(d.libelle)} <span class="prog-petit">${compte(d.code)}</span></h2>${liste(parDomaine.get(d.code))}${rendu(d.code, 1)}</section>`
    : `<h3 class="prog-sdom${prof > 1 ? " prog-sdom--n2" : ""}">${echap(d.libelle)}</h3>${liste(parDomaine.get(d.code))}${rendu(d.code, prof + 1)}`)).join("");
  const racines = (enfants.get("") ?? []).filter((d) => compte(d.code));
  const html = rendu("", 0) + (orphelines.length ? `<section class="prog-domaine" id="${prefixe}competences">${racines.length ? "<h2>Autres compétences</h2>" : ""}${liste(orphelines)}</section>` : "");
  const sommaire = racines.map((d) => `<a href="#${echap(prefixe + d.code)}">${echap(d.libelle)}</a>`).join("") + (orphelines.length && racines.length ? `<a href="#${prefixe}competences">Autres compétences</a>` : "");
  return { html, sommaire };
}

const blocs = (p, n) => [
  p.reperes.length ? `<details class="prog-plus" open><summary>Repères annuels de ${n.nom} (${p.reperes.length})</summary>${p.reperes.map((r) => `<p>${echap(r)}</p>`).join("")}</details>` : "",
  p.attendus.length ? `<details class="prog-plus"><summary>Attendus de fin de cycle (${p.attendus.length})</summary><ul>${p.attendus.map((r) => `<li>${echap(r)}</li>`).join("")}</ul></details>` : "",
].join("");

// Lien vers le texte officiel : seulement une adresse https (donnée importée, jamais un javascript:).
const lienOfficiel = (url) => (/^https:\/\//.test(url) ? ` <a href="${echap(url)}" target="_blank" rel="noopener">Lire le texte officiel</a>` : "");
const source = (p, modele, id = "source") => `<div class="prog-source" id="${id}"><b>Source :</b> ${echap(p.texte)}.${lienOfficiel(p.url)}
    <span class="prog-petit">Compétences reprises sans modification (Licence Ouverte etalab 2.0). Données du ${dateFr(modele.date)}.${p.socle.length ? ` Domaines du socle : ${p.socle.map(echap).join(", ")}.` : ""}</span></div>`;

export const titreMatiere = (n, m) => `Programme ${deMatiere(m.libelle)} en ${n.nom}`;

export function pageMatiere(modele, n, m) {
  const p = prog(m);
  const a = arbre(p);
  const aVenir = !m.actuel;
  const bandeau = aVenir
    ? `<div class="prog-bandeau"><b>Ce programme s’applique à partir de la rentrée ${p.debut}.</b> Il est déjà publié au Bulletin officiel.</div>`
    : m.suivant ? `<div class="prog-bandeau"><b>Nouveau programme à la rentrée ${m.suivant.debut}.</b> En ${n.nom}, le programme ${m.suivant.annee} (${pluriel(m.suivant.competences.length, "compétence")}) remplacera celui-ci. <a href="#nouveau-programme">Voir le nouveau programme</a></div>` : "";
  const nouveau = m.actuel && m.suivant ? (() => { const s = arbre(m.suivant, "suivant-"); return `<details class="prog-plus prog-nouveau" id="nouveau-programme"><summary>Le programme de la rentrée ${m.suivant.debut} (${pluriel(m.suivant.competences.length, "compétence")})</summary>${source(m.suivant, modele, "suivant-source")}${blocs(m.suivant, n)}${s.html}</details>`; })() : "";
  const autres = n.matieres.filter((x) => x.code !== m.code);
  return `<article class="page prog prog-page">
  <aside class="prog-sommaire" aria-label="Sommaire">
    <p class="prog-st">Sommaire</p>${a.sommaire}${p.reperes.length || p.attendus.length ? `<a href="#reperes">Repères et attendus</a>` : ""}<a href="#source">Source officielle</a>
    ${autres.length ? `<p class="prog-st">Autres matières en ${n.nom}</p>${autres.map((x) => `<a href="${x.chemin}">${echap(x.libelle)}</a>`).join("")}` : ""}
  </aside>
  <div class="prog-contenu">
  ${filAriane([["Enseignants", "/enseignants/"], ["Programmes officiels", RACINE], [n.nom, n.chemin], [echap(m.libelle), null]])}
  <h1 class="prog-h1">${echap(titreMatiere(n, m))}</h1>
  <p class="prog-chapo">${pluriel(p.competences.length, "compétence")} à travailler en ${n.nom}, classées par domaine, telles qu’elles figurent dans le programme officiel ${aVenir ? `qui s’applique à la rentrée ${p.debut}` : `en vigueur à la rentrée ${modele.rentree}`}.</p>
  ${recherche()}
  ${source(p, modele)}
  ${bandeau}
  <div class="prog-outils"><button type="button" class="prog-bouton" data-prog-imprimer>Imprimer</button><button type="button" class="prog-bouton" data-prog-copier>Copier la liste</button><span class="prog-petit" data-prog-message role="status"></span></div>
  ${blocs(p, n) ? `<div id="reperes">${blocs(p, n)}</div>` : ""}
  <div data-prog-liste>${a.html}</div>
  ${nouveau}
  ${autres.length ? `<nav class="prog-autres" aria-label="Autres matières en ${n.nom}"><h2>Autres matières en ${n.nom}</h2><div class="prog-pastilles">${autres.map((x) => `<a class="prog-pastille" href="${x.chemin}">${echap(x.libelle)}</a>`).join("")}</div></nav>` : ""}
  ${appel(`Ces compétences ${deMatiere(m.libelle)} en ${n.nom}, directement dans vos fiches de préparation`)}
  </div>
</article>`;
}

// ---------- Entrées de PAGES ----------

const domainesCites = (p) => p.domaines.filter((d) => !d.parent).slice(0, 3).map((d) => d.libelle).join(", ");

export function pagesProgrammes(modele) {
  const base = { espace: "enseignants", rubrique: "programmes", scripts: ["programmes.js"] };
  return [
    { ...base, chemin: RACINE, titre: "Programmes officiels de la maternelle au lycée — MyClassFlow",
      description: "Les compétences des programmes officiels de l’Éducation nationale, niveau par niveau et matière par matière, reprises mot pour mot avec leur source au Bulletin officiel.",
      corps: accueilProgrammes(modele) },
    ...modele.niveaux.flatMap((n) => [
      { ...base, chemin: n.chemin, titre: `Programmes officiels en ${n.nom}, toutes les matières — MyClassFlow`,
        description: `Les programmes officiels de ${n.nom} matière par matière : ${n.matieres.slice(0, 4).map((m) => m.libelle.toLowerCase()).join(", ")}… avec le nombre de compétences et les nouveaux programmes.`,
        corps: pageNiveau(modele, n) },
      ...n.matieres.map((m) => {
        const p = prog(m);
        const dom = domainesCites(p);
        return { ...base, chemin: m.chemin, titre: `${titreMatiere(n, m)} (${p.annee}) — MyClassFlow`,
          description: `Les ${pluriel(p.competences.length, "compétence")} du programme officiel ${deMatiere(m.libelle)} en ${n.nom}${dom ? `, classées par domaine : ${dom}` : ""}. Source : ${p.texte}.`,
          corps: pageMatiere(modele, n, m), programme: { niveau: n, matiere: m } };
      }),
    ]),
  ];
}

export { NIVEAUX };
