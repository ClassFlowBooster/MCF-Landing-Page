// Offre de Noël du parrainage (MCF-App#557, CGV rubrique 11) : du 15 décembre 2026 au 6 janvier 2027
// inclus, à l'heure de Paris. Le site est statique : le bandeau et les économies sont dans la page,
// cachés (hidden), et ce script les montre pendant l'offre, avec le nombre de jours restants.
// Aperçu hors période : ?offre=1 (allume) ou ?offre=0 (éteint), retenu pour l'onglet.

export const DEBUT = "2026-12-15";
export const FIN = "2027-01-06";

/** Date du jour à Paris, au format AAAA-MM-JJ. */
function jourParis(date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

/** Vrai du 15/12/2026 au 6/1/2027 inclus (heure de Paris). Faux si Intl est en panne. */
export function estPeriodeOffre(date = new Date()) {
  try {
    const j = jourParis(date);
    return j >= DEBUT && j <= FIN;
  } catch (e) { return false; }
}

/** Jours restants, jour courant compris (1 le 6 janvier). */
export function joursRestants(date = new Date()) {
  const jour = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
  return Math.round((jour(FIN) - jour(jourParis(date))) / 864e5) + 1;
}

/** ?offre=1 → true, ?offre=0 → false, sinon null. */
export function forcage(recherche = "") {
  const v = new URLSearchParams(recherche).get("offre");
  return v === "1" ? true : v === "0" ? false : null;
}

/** Forçage de l'adresse, puis celui retenu pour l'onglet ("1"/"0"), puis la date. */
export function actif({ date = new Date(), recherche = "", memoire = null } = {}) {
  const f = forcage(recherche);
  if (f !== null) return f;
  if (memoire === "1" || memoire === "0") return memoire === "1";
  return estPeriodeOffre(date);
}

function memoireOnglet(valeur) {
  try {
    if (valeur !== undefined) sessionStorage.setItem("offre", valeur);
    return sessionStorage.getItem("offre");
  } catch (e) { return null; }
}

function appliquer() {
  const f = forcage(location.search);
  if (f !== null) memoireOnglet(f ? "1" : "0");
  if (!actif({ recherche: location.search, memoire: memoireOnglet() })) return;
  const n = Math.max(1, joursRestants());
  for (const el of document.querySelectorAll("[data-jours]")) el.textContent = String(n);
  for (const el of document.querySelectorAll("[data-jours-libelle]")) el.textContent = n === 1 ? "dernier jour" : "jours";
  for (const el of document.querySelectorAll("[data-offre-noel]")) el.hidden = false;
}

if (typeof document !== "undefined") appliquer();
