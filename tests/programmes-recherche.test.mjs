import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normaliser, chercher, texteListe } from "../assets/js/programmes.js";

const INDEX = JSON.parse(readFileSync("programmes/recherche.json", "utf8"));

test("normaliser : minuscules sans accents", () => {
  assert.equal(normaliser("Écrire À l'École"), "ecrire a l'ecole");
});

test("« tps » propose la page niveau TPS", () => {
  const r = chercher(INDEX, "tps");
  assert.equal(r.pages[0][1], "/programmes/tps/");
});

test("« petite section » trouve la page PS", () => {
  assert.ok(chercher(INDEX, "petite section").pages.some((p) => p[1] === "/programmes/ps/"));
});

test("« activ » : toutes les pages qui correspondent, sans limite", () => {
  const r = chercher(INDEX, "activ");
  const attendues = INDEX.pages.filter((p) => normaliser(p[0]).includes("activ")).length;
  assert.ok(attendues > 6);
  assert.equal(r.pages.length, attendues);
});

test("« ecrire » trouve « Écrire » ; 30 compétences au plus, total exact", () => {
  const r = chercher(INDEX, "ecrire");
  assert.ok(r.competences.some((c) => c[0].startsWith("Écrire")));
  assert.ok(r.competences.length <= 30);
  assert.equal(r.total, INDEX.competences.filter((c) => normaliser(c[0]).includes("ecrire")).length);
});

test("« fluence » : les compétences qui commencent par le mot passent avant « influence »", () => {
  const r = chercher(INDEX, "fluence");
  assert.match(normaliser(r.competences[0][0]), /(^|[^a-z])fluence/);
});

test("caractères spéciaux dans la requête : aucune erreur", () => {
  for (const q of ["(1/2", "a+b", "[x]", "c'est", "50 %"]) assert.doesNotThrow(() => chercher(INDEX, q));
});

test("plusieurs mots : tous doivent figurer", () => {
  const r = chercher(INDEX, "francais ce1");
  assert.ok(r.pages.some((p) => p[1] === "/programmes/ce1/francais/"));
  assert.ok(!r.pages.some((p) => p[1] === "/programmes/ce2/francais/"));
});

test("requête vide ou d'une lettre : aucun résultat, aucune erreur", () => {
  for (const q of ["", " ", "x"]) assert.deepEqual(chercher(INDEX, q), { pages: [], competences: [], total: 0 });
});

test("texteListe : domaines puis « - compétence »", () => {
  const faux = {
    querySelectorAll: () => [
      { tagName: "H2", textContent: "Lecture 3" , querySelector: () => ({ textContent: "3" }) },
      { tagName: "LI", textContent: "Lire" },
      { tagName: "H3", textContent: "Décoder" },
      { tagName: "LI", textContent: "Décoder des mots" },
    ],
  };
  assert.equal(texteListe(faux, "Programme de français en CE1"), "Programme de français en CE1\n\nLecture\n- Lire\n\nDécoder\n- Décoder des mots\n");
});
