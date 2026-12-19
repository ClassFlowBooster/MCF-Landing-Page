// Importe les programmes de MCF-App (app/supabase/referentiels/donnees/, YAML) dans
// l'instantané versionné donnees/programmes.json, lu par la génération du site.
// Usage : npm run importer-programmes -- <dossier donnees de MCF-App> [--rentree 2026]
// À relancer à chaque nouveau programme repéré par la veille mensuelle (MCF-App#681),
// puis `npm run generer`. Jamais lancé en CI (dépendance de développement `yaml`).
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { aujourdhui } from "../dates.mjs";
import { construire } from "./modele.mjs";

const args = process.argv.slice(2);
const dossier = args.find((a) => !a.startsWith("--"));
const i = args.indexOf("--rentree");
const rentree = i >= 0 ? Number(args[i + 1]) : 2026;
if (!dossier || !Number.isInteger(rentree)) {
  console.error("Usage : npm run importer-programmes -- <dossier donnees de MCF-App> [--rentree 2026]");
  process.exit(1);
}

const lire = (f) => parse(readFileSync(f, "utf8"));
const sansId = (liste = []) => liste.map(({ id, ...reste }) => reste);

const disciplines = lire(join(dossier, "matieres.yaml")).disciplines.map(({ code, libelle, ordre }) => ({ code, libelle, ordre }));
const programmes = [];
for (const sous of readdirSync(dossier).sort()) {
  if (!statSync(join(dossier, sous)).isDirectory()) continue;
  for (const f of readdirSync(join(dossier, sous)).filter((x) => x.endsWith(".yaml")).sort()) {
    const y = lire(join(dossier, sous, f));
    const p = y.programme;
    programmes.push({
      code: p.code, libelle: p.libelle, texte_reference: p.texte_reference, url: p.url,
      discipline: p.discipline, cycle: p.cycle, application: p.application,
      socle: y.socle ?? [], domaines: sansId(y.domaines), competences: sansId(y.competences),
      attendus_fin_cycle: sansId(y.attendus_fin_cycle), reperes_annuels: sansId(y.reperes_annuels),
    });
  }
}

const instantane = { rentree, date: aujourdhui(), disciplines, programmes };
construire(instantane); // refuse un instantané incohérent avant de l'écrire
writeFileSync("donnees/programmes.json", JSON.stringify(instantane, null, 1) + "\n");
console.log(`écrit donnees/programmes.json : ${programmes.length} programmes, rentrée ${rentree}`);
