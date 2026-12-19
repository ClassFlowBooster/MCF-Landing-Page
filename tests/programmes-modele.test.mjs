import { test } from "node:test";
import assert from "node:assert/strict";
import { comparer, construire, indexRecherche, slugMatiere, NIVEAUX } from "../outils/programmes/modele.mjs";

const comp = (libelle, domaine, niveau) => ({ libelle, domaine, ...(niveau ? { niveau } : {}) });
const prog = (code, discipline, cycle, application, extra = {}) => ({
  code, libelle: `${code} — Cycle`, texte_reference: `Arrêté ${code}`, url: `https://bo/${code}`,
  discipline, cycle, application, socle: [], domaines: [{ code: "d1", libelle: "Domaine 1" }],
  competences: [comp(`C ${code}`, "d1")], attendus_fin_cycle: [], reperes_annuels: [], ...extra,
});

const BASE = {
  rentree: 2026, date: "2026-12-19",
  disciplines: [{ code: "francais", libelle: "Français", ordre: 1 }, { code: "eps", libelle: "Éducation physique et sportive", ordre: 5 }, { code: "histoire", libelle: "Histoire", ordre: 8 }],
  programmes: [
    prog("eps_cycle2_2020", "eps", "cycle2", [{ niveau: "ce1", rentree_debut: 2020, rentree_fin: 2026 }]),
    prog("eps_cycle2_2026", "eps", "cycle2", [{ niveau: "ce1", rentree_debut: 2027, rentree_fin: null }]),
    prog("histoire_cycle2_2026", "histoire", "cycle2", [{ niveau: "ce1", rentree_debut: 2027 }]),
    prog("francais_cycle2_2024", "francais", "cycle2", [{ niveau: "ce1", rentree_debut: 2025 }, { niveau: "ce2", rentree_debut: 2025 }], {
      competences: [comp("Lire CE1", "d1", "ce1"), comp("Lire CE2", "d1", "ce2"), comp("Tous niveaux", "d1")],
      reperes_annuels: [{ libelle: "Repère CE1", niveau: "ce1" }, { libelle: "Repère CE2", niveau: "ce2" }],
      attendus_fin_cycle: [{ libelle: "Attendu" }],
    }),
    prog("francais_cycle1_2024", "francais", "cycle1", [{ niveau: "gs", rentree_debut: 2025 }], { libelle: "Langage — Cycle 1 (programme 2024)" }),
  ],
};

const matiere = (m, niv, code) => m.niveaux.find((n) => n.code === niv).matieres.find((x) => x.code === code);

test("NIVEAUX : 19 niveaux, slugs uniques", () => {
  assert.equal(NIVEAUX.length, 19);
  assert.equal(new Set(NIVEAUX.map((n) => n.slug)).size, 19);
  assert.equal(NIVEAUX.find((n) => n.code === "2nde_pro").slug, "seconde-pro");
});

test("programme en vigueur et programme suivant", () => {
  const m = construire(BASE);
  const eps = matiere(m, "ce1", "eps");
  assert.equal(eps.actuel.code, "eps_cycle2_2020");
  assert.equal(eps.suivant.code, "eps_cycle2_2026");
  assert.equal(eps.suivant.debut, 2027);
  assert.equal(eps.chemin, "/programmes/ce1/eps/");
  const hist = matiere(m, "ce1", "histoire");
  assert.equal(hist.actuel, undefined);
  assert.equal(hist.suivant.code, "histoire_cycle2_2026");
});

test("compétences et repères filtrés par niveau ; sans niveau = tous", () => {
  const fr = matiere(construire(BASE), "ce1", "francais").actuel;
  assert.deepEqual(fr.competences.map((c) => c.libelle), ["Lire CE1", "Tous niveaux"]);
  assert.deepEqual(fr.reperes, ["Repère CE1"]);
  assert.deepEqual(fr.attendus, ["Attendu"]);
  assert.equal(fr.annee, "2024");
});

test("maternelle : le libellé est celui du programme", () => {
  assert.equal(matiere(construire(BASE), "gs", "francais").libelle, "Langage");
  assert.equal(matiere(construire(BASE), "ce1", "francais").libelle, "Français");
});

test("deux programmes en vigueur pour un même niveau : erreur explicite", () => {
  const double = { ...BASE, programmes: [...BASE.programmes, prog("francais_cycle2_bis", "francais", "cycle2", [{ niveau: "ce1", rentree_debut: 2024 }])] };
  assert.throws(() => construire(double), /francais_cycle2_2024.*francais_cycle2_bis|francais_cycle2_bis.*francais_cycle2_2024/);
});

test("slugMatiere", () => {
  assert.equal(slugMatiere("spe_maths"), "spe-maths");
  assert.equal(slugMatiere("francais"), "francais");
});

test("indexRecherche : programmes en vigueur seulement", () => {
  const idx = indexRecherche(construire(BASE));
  assert.ok(idx.some(([l, chemin, mat, niv]) => l === "Lire CE1" && chemin === "/programmes/ce1/francais/" && mat === "Français" && niv === "CE1"));
  assert.ok(!idx.some(([l]) => l === "C eps_cycle2_2026"));
  assert.ok(!idx.some(([l]) => l === "C histoire_cycle2_2026"));
});

test("l'instantané versionné se construit sans erreur", async () => {
  const { readFileSync } = await import("node:fs");
  const m = construire(JSON.parse(readFileSync("donnees/programmes.json", "utf8")));
  assert.equal(m.niveaux.length, 19);
  const pages = m.niveaux.reduce((s, n) => s + n.matieres.length, 0);
  assert.ok(pages > 200, `${pages} pages matière`);
});

test("comparer : aucune différence sur un même instantané", () => {
  const r = comparer(BASE, BASE);
  assert.deepEqual([r.ajoutees, r.supprimees], [[], []]);
  assert.equal(r.avant, r.apres);
});

test("comparer : détecte une page disparue même si le total augmente", () => {
  const nouveau = { ...BASE, programmes: [
    ...BASE.programmes.filter((p) => p.code !== "francais_cycle1_2024"),
    prog("eps_cycle3_2020", "eps", "cycle3", [{ niveau: "cm1", rentree_debut: 2020 }]),
  ] };
  const r = comparer(BASE, nouveau);
  assert.deepEqual(r.supprimees, ["/programmes/gs/", "/programmes/gs/francais/"]);
  assert.deepEqual(r.ajoutees, ["/programmes/cm1/", "/programmes/cm1/eps/"]);
});
