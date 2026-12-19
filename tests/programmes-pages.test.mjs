import { test } from "node:test";
import assert from "node:assert/strict";
import { PAGES } from "../outils/pages.mjs";
import { page } from "../outils/gabarits.mjs";
import { MODELE } from "../outils/programmes/donnees.mjs";
import { pageMatiere, deMatiere, arbre } from "../outils/corps/programmes.mjs";

const progs = PAGES.filter((p) => p.chemin.startsWith("/programmes/"));
const html = (chemin) => page(PAGES.find((p) => p.chemin === chemin));

test("titres : la marque une seule fois, chacun commence par son sujet", () => {
  for (const p of progs) {
    assert.equal(p.titre.match(/MyClassFlow/g).length, 1, p.chemin);
    assert.match(p.titre, /^Programmes? /, p.chemin);
  }
});

test("une page d'accueil, 19 pages niveau, une page par matière, chemins uniques", () => {
  const matieres = MODELE.niveaux.reduce((s, n) => s + n.matieres.length, 0);
  assert.equal(progs.length, 1 + 19 + matieres);
  assert.equal(new Set(progs.map((p) => p.chemin)).size, progs.length);
});

test("français CE1 : titre, source, licence, pas d'attendus", () => {
  const h = html("/programmes/ce1/francais/");
  assert.match(h, /<h1 class="prog-h1">Programme de français en CE1<\/h1>/);
  assert.match(h, /href="https:\/\/www\.education\.gouv\.fr\/bo\/[^"]+" target="_blank"/);
  assert.match(h, /etalab/);
  assert.doesNotMatch(h, /Attendus de fin de cycle/);
  assert.doesNotMatch(h, /Gratuit, sans compte/);
});

test("maths 4e : attendus repliables et bandeau du programme 2026", () => {
  const h = html("/programmes/4e/mathematiques/");
  assert.match(h, /Attendus de fin de cycle \(12\)/);
  assert.match(h, /Nouveau programme à la rentrée 2027/);
  assert.match(h, /id="nouveau-programme"/);
});

test("histoire CE1 : page du programme à venir", () => {
  const h = html("/programmes/ce1/histoire/");
  assert.match(h, /s’applique à partir de la rentrée 2027/);
});

test("maternelle : intitulés officiels", () => {
  const gs = MODELE.niveaux.find((n) => n.code === "gs");
  assert.ok(gs.matieres.some((m) => m.libelle === "Langage"));
  assert.ok(!gs.matieres.some((m) => m.libelle === "Français"));
});

test("élision et échappement", () => {
  assert.equal(deMatiere("Histoire"), "d’histoire");
  assert.equal(deMatiere("Français"), "de français");
  const n = MODELE.niveaux[5];
  const m = { code: "x", libelle: "A < B & \"C\"", chemin: "/x/", actuel: { code: "x_2024", libelle: "x", annee: "2024", debut: 2024, texte: "T", url: "https://x", socle: [], domaines: [], competences: [{ libelle: "<script>" }], attendus: [], reperes: [] } };
  const h = pageMatiere(MODELE, n, m);
  assert.ok(h.includes("A &lt; B &amp; &quot;C&quot;"));
  assert.ok(h.includes("&lt;script&gt;"));
  assert.ok(!h.includes("<script>"));
});

test("programme sans domaine : les compétences s'affichent sans titre vide", () => {
  const a = arbre({ domaines: [], competences: [{ libelle: "Un" }, { libelle: "Deux", domaine: "inconnu" }] });
  assert.match(a.html, /<li>Un<\/li><li>Deux<\/li>/);
  assert.doesNotMatch(a.html, /<h2><\/h2>|Autres compétences/);
});

test("barre des enseignants : lien « Programmes » (menu mobile : « Programmes officiels »), actif sur la rubrique", () => {
  assert.match(html("/enseignants/"), /class="nav-link" href="\/programmes\/">Programmes</);
  assert.match(html("/enseignants/"), /<a href="\/programmes\/">Programmes officiels<\/a>/); // menu mobile
  assert.match(html("/programmes/"), /class="nav-link cur" href="\/programmes\/" aria-current="page">Programmes</);
  // La barre des écoles n'a pas l'entrée (le texte de la page peut renvoyer vers la rubrique).
  assert.doesNotMatch(html("/ecoles/"), /class="nav-link[^"]*" href="\/programmes\/"|<a href="\/programmes\/">Programmes officiels<\/a>/);
});

test("mentions des programmes officiels reliées à la rubrique (maillage interne, #681)", () => {
  assert.match(html("/enseignants/"), /<a class="lien-fiche" href="\/programmes\/">Programmes officiels intégrés<\/a>/);
  assert.match(html("/enseignants/"), /Les <a class="lien-fiche" href="\/programmes\/">programmes officiels<\/a> sont déjà là/);
  assert.match(html("/ecoles/"), /Tous les <a class="lien-fiche" href="\/programmes\/">programmes officiels<\/a>/);
  assert.match(html("/enseignants/fonctionnalites/fiche-de-preparation/"), /des <a class="lien-fiche" href="\/programmes\/">programmes officiels<\/a>, déjà dans l'app/);
});

test("aucun id en double ; fil d'Ariane visible identique au JSON-LD", () => {
  for (const p of progs) {
    const h = page(p);
    const ids = [...h.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, `${p.chemin} : id en double`);
    const visible = [...h.match(/<nav class="ariane"[\s\S]*?<\/nav>/)[0].matchAll(/<li[^>]*>(?:<a [^>]*>)?([^<]*)/g)].map((m) => m[1]);
    const ld = JSON.parse(h.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])["@graph"].find((o) => o["@type"] === "BreadcrumbList");
    assert.deepEqual(visible, ld.itemListElement.map((i) => i.name.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")), p.chemin);
  }
});

test("lien officiel : seulement une adresse https", () => {
  const n = MODELE.niveaux[5];
  const m = { code: "x", libelle: "X", chemin: "/x/", actuel: { code: "x_2024", libelle: "x", annee: "2024", debut: 2024, texte: "T", url: "javascript:alert(1)", socle: [], domaines: [], competences: [{ libelle: "c" }], attendus: [], reperes: [] } };
  assert.doesNotMatch(pageMatiere(MODELE, n, m), /javascript:/);
});

test("données structurées : fil d'Ariane et ressource éducative", () => {
  const h = html("/programmes/ce1/francais/");
  assert.match(h, /"@type":"BreadcrumbList"/);
  assert.match(h, /"@type":"LearningResource"/);
  assert.match(h, /"educationalLevel":"CE1"/);
});
