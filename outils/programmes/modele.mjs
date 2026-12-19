// Modèle de la rubrique « Programmes officiels » (#71) : à partir de l'instantané
// donnees/programmes.json (écrit par importer.mjs), déduit pour chaque niveau les
// matières, le programme en vigueur à la rentrée de l'instantané et le suivant.
// Fonctions pures : la génération ne lit ni la date du jour ni MCF-App.

export const NIVEAUX = [
  ["tps", "tps", "TPS", "maternelle"], ["ps", "ps", "PS", "maternelle"], ["ms", "ms", "MS", "maternelle"], ["gs", "gs", "GS", "maternelle"],
  ["cp", "cp", "CP", "cycle2"], ["ce1", "ce1", "CE1", "cycle2"], ["ce2", "ce2", "CE2", "cycle2"],
  ["cm1", "cm1", "CM1", "cycle3"], ["cm2", "cm2", "CM2", "cycle3"], ["6e", "6e", "6e", "cycle3"],
  ["5e", "5e", "5e", "cycle4"], ["4e", "4e", "4e", "cycle4"], ["3e", "3e", "3e", "cycle4"],
  ["2nde", "seconde", "Seconde", "lycee"], ["1re", "premiere", "Première", "lycee"], ["tle", "terminale", "Terminale", "lycee"],
  ["2nde_pro", "seconde-pro", "Seconde pro", "lycee-pro"], ["1re_pro", "premiere-pro", "Première pro", "lycee-pro"], ["tle_pro", "terminale-pro", "Terminale pro", "lycee-pro"],
].map(([code, slug, nom, cycle]) => ({ code, slug, nom, cycle }));

export const CYCLES = [
  { code: "maternelle", titre: "Maternelle (cycle 1)" },
  { code: "cycle2", titre: "Cycle 2" },
  { code: "cycle3", titre: "Cycle 3" },
  { code: "cycle4", titre: "Collège (cycle 4)" },
  { code: "lycee", titre: "Lycée général et technologique" },
  { code: "lycee-pro", titre: "Lycée professionnel" },
].map((c) => ({ ...c, niveaux: NIVEAUX.filter((n) => n.cycle === c.code).map((n) => n.code) }));

export const slugMatiere = (code) => code.replace(/_/g, "-");
export const cheminNiveau = (n) => `/programmes/${n.slug}/`;

const enVigueur = (a, rentree) => a.rentree_debut <= rentree && (a.rentree_fin == null || a.rentree_fin >= rentree);

// Le programme vu depuis un niveau : compétences et repères de ce niveau seulement.
function pourNiveau(p, niveau) {
  const precises = p.competences.some((c) => c.niveau);
  const competences = precises ? p.competences.filter((c) => !c.niveau || c.niveau === niveau) : p.competences;
  const application = p.application.find((a) => a.niveau === niveau);
  return {
    code: p.code, libelle: p.libelle, annee: (p.code.match(/(\d{4})$/) ?? [])[1] ?? String(application.rentree_debut),
    debut: application.rentree_debut, texte: p.texte_reference, url: p.url, socle: p.socle ?? [],
    domaines: p.domaines ?? [],
    competences: competences.map(({ libelle, domaine }) => ({ libelle, domaine })),
    attendus: (p.attendus_fin_cycle ?? []).map((a) => a.libelle),
    reperes: (p.reperes_annuels ?? []).filter((r) => !r.niveau || r.niveau === niveau).map((r) => r.libelle),
  };
}

/** Construit le modèle de la rubrique. Lève une erreur si deux programmes s'appliquent au même niveau et à la même discipline. */
export function construire(instantane) {
  const { rentree, date, disciplines, programmes } = instantane;
  const disc = new Map(disciplines.map((d) => [d.code, d]));
  const niveaux = NIVEAUX.map((n) => {
    const parDisc = new Map();
    for (const p of programmes) {
      const a = p.application.find((x) => x.niveau === n.code);
      if (!a) continue;
      const m = parDisc.get(p.discipline) ?? { actuels: [], suivants: [] };
      if (enVigueur(a, rentree)) m.actuels.push(p);
      else if (a.rentree_debut > rentree) m.suivants.push(p);
      parDisc.set(p.discipline, m);
    }
    const matieres = [];
    for (const [code, { actuels, suivants }] of parDisc) {
      if (actuels.length > 1) throw new Error(`${n.nom}, ${code} : deux programmes en vigueur à la rentrée ${rentree} (${actuels.map((p) => p.code).join(", ")})`);
      const suivant = suivants.sort((x, y) => x.application.find((a) => a.niveau === n.code).rentree_debut - y.application.find((a) => a.niveau === n.code).rentree_debut)[0];
      if (!actuels.length && !suivant) continue;
      const d = disc.get(code);
      const reference = actuels[0] ?? suivant;
      // Maternelle : chaque programme a son propre intitulé (« Langage », « Activités artistiques »…).
      const libelle = n.cycle === "maternelle" ? reference.libelle.split(" — ")[0].trim() : d?.libelle ?? code;
      matieres.push({
        code, slug: slugMatiere(code), libelle, ordre: d?.ordre ?? 999, chemin: `${cheminNiveau(n)}${slugMatiere(code)}/`,
        ...(actuels[0] ? { actuel: pourNiveau(actuels[0], n.code) } : {}),
        ...(suivant ? { suivant: pourNiveau(suivant, n.code) } : {}),
      });
    }
    matieres.sort((x, y) => x.ordre - y.ordre || x.libelle.localeCompare(y.libelle, "fr"));
    return { ...n, chemin: cheminNiveau(n), matieres };
  });
  return { rentree, date, niveaux };
}

/** Index de la recherche : une ligne par compétence du programme en vigueur, [libellé, chemin, matière, niveau, code du niveau, code de la matière]. */
export const indexRecherche = (modele) =>
  modele.niveaux.flatMap((n) => n.matieres.filter((m) => m.actuel).flatMap((m) => m.actuel.competences.map((c) => [c.libelle, m.chemin, m.libelle, n.nom, n.code, m.code])));

/** Pages proposées par la recherche : [titre, chemin, sous-titre, code du niveau, code de la matière]. */
export const indexPages = (modele) => modele.niveaux.flatMap((n) => [
  [`Programmes officiels en ${n.nom}`, n.chemin, `${n.matieres.length} matières`, n.code, ""],
  ...n.matieres.map((m) => [`${m.libelle} en ${n.nom}`, m.chemin, m.actuel ? `${m.actuel.competences.length} compétences · programme ${m.actuel.annee}` : `à partir de la rentrée ${m.suivant.debut}`, n.code, m.code]),
]);

/** Chemins publics d'un modèle : page de chaque niveau qui a des matières, page de chaque matière. */
export const chemins = (modele) => modele.niveaux.flatMap((n) => (n.matieres.length ? [n.chemin, ...n.matieres.map((m) => m.chemin)] : []));

/** Compare deux instantanés : pages ajoutées et pages disparues (triées). Sert de garde-fou à l'import. */
export function comparer(ancien, nouveau) {
  const avant = new Set(chemins(construire(ancien)));
  const apres = new Set(chemins(construire(nouveau)));
  return {
    avant: avant.size, apres: apres.size,
    ajoutees: [...apres].filter((c) => !avant.has(c)).sort(),
    supprimees: [...avant].filter((c) => !apres.has(c)).sort(),
  };
}
