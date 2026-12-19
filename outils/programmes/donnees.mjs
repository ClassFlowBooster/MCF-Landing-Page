// Modèle de la rubrique, construit une fois à partir de l'instantané versionné.
import { readFileSync } from "node:fs";
import { construire } from "./modele.mjs";

export const MODELE = construire(JSON.parse(readFileSync(new URL("../../donnees/programmes.json", import.meta.url), "utf8")));
