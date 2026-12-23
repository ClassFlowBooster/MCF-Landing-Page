// Formulaire « Demander un essai » de l'emploi du temps : choix du collège dans
// l'annuaire (liste déroulante accessible), puis envoi à la fonction demande-contact.
// Lien d'entrée depuis l'app : /ecoles/emploi-du-temps/#essai&nom=<encodé>&email=<encodé>
// (le fragment n'est jamais envoyé au serveur ni aux journaux).
import { envoyer, URL_DEMANDES } from "./formulaire.js";

// Recette locale : depuis localhost ou 127.0.0.1, la page parle à la fonction du
// projet de TEST ; partout ailleurs, à celle de la production.
export const URL_DEMANDES_TEST = "https://xjaixtlxfvnkzvalqvau.supabase.co/functions/v1/demande-contact";
export function urlDemandes(hostname) {
  return hostname === "localhost" || hostname === "127.0.0.1" ? URL_DEMANDES_TEST : URL_DEMANDES;
}

const MIN_CARACTERES = 3;
const DELAI_MS = 250;
const ECHEC = "L’envoi a échoué, réessayez.";
const RECHERCHE_KO = "La recherche est indisponible, réessayez.";

export function construireEssai(champs) {
  return { type: "essai_edt", espace: "ecoles", ...champs };
}

export function lirePreremplissage(hash) {
  const [ancre, ...paires] = String(hash ?? "").replace(/^#/, "").split("&");
  if (ancre !== "essai") return {};
  const p = new URLSearchParams(paires.join("&"));
  const r = {};
  for (const cle of ["nom", "email"]) if (p.get(cle)) r[cle] = p.get(cle);
  return r;
}

const libelle = (c) => `${c.nom} — ${c.ville} — ${c.uai}`;

export function brancherEssai(doc = document, options = {}) {
  const form = doc.querySelector("form[data-essai-edt]");
  if (!form) return;
  const fetchImpl = options.fetchImpl ?? ((...a) => fetch(...a));
  const minuterie = options.setTimeout ?? ((f, ms) => setTimeout(f, ms));
  const annuler = options.clearTimeout ?? ((h) => clearTimeout(h));
  const url = urlDemandes(doc.location?.hostname);
  const champ = (nom) => form.querySelector(`[name="${nom}"]`);
  const college = champ("college");
  const uai = champ("uai");
  const liste = form.querySelector("#essaiColleges");
  const statut = form.querySelector("[data-statut-college]");
  const aide = form.querySelector("[data-aide-college]");
  const erreur = form.querySelector(".form-erreur");
  const bouton = form.querySelector('[type="submit"]');
  const merci = doc.querySelector(".form-merci");

  let envoiEnCours = false;
  let minut = null;
  let minutBlur = null;
  let rang = 0;
  let optionsLi = [];
  let donnees = [];
  let actif = -1;

  const majEtat = () => {
    bouton.disabled = envoiEnCours || !uai.value;
    // L'aide cède la place à un statut avec lien (aucun résultat, échec) : elle le contredirait.
    aide.hidden = Boolean(uai.value) || (!statut.hidden && Boolean(statut.querySelector("a")));
  };
  const dire = (texte, avecLien) => {
    statut.textContent = texte;
    if (avecLien) {
      const a = doc.createElement("a");
      a.setAttribute("href", "/ecoles/#contact");
      a.textContent = "Écrivez-nous, nous ouvrons l’accès à la main.";
      statut.appendChild(a);
    }
    statut.hidden = false;
    majEtat();
  };
  // Ferme seulement la liste de suggestions ; le statut (et son lien) reste affiché.
  const fermerListe = () => {
    liste.hidden = true;
    liste.replaceChildren();
    college.setAttribute("aria-expanded", "false");
    college.removeAttribute("aria-activedescendant");
    optionsLi = []; donnees = []; actif = -1;
  };
  const fermer = () => {
    fermerListe();
    statut.hidden = true;
    statut.textContent = "";
    majEtat();
  };
  const ouvrir = () => { liste.hidden = false; college.setAttribute("aria-expanded", "true"); };
  const activer = (i) => {
    actif = i;
    optionsLi.forEach((li, k) => li.setAttribute("aria-selected", k === i ? "true" : "false"));
    if (i >= 0) college.setAttribute("aria-activedescendant", optionsLi[i].id);
    else college.removeAttribute("aria-activedescendant");
  };
  const annulerRecherche = () => {
    rang++; // une réponse déjà en vol est ignorée
    if (minut !== null) { annuler(minut); minut = null; }
  };
  const choisir = (c) => {
    annulerRecherche();
    college.value = libelle(c);
    uai.value = c.uai;
    fermer();
    majEtat();
  };
  const afficher = (colleges) => {
    liste.replaceChildren();
    optionsLi = []; donnees = colleges; actif = -1;
    college.removeAttribute("aria-activedescendant");
    if (colleges.length === 0) {
      fermer();
      dire("Aucun collège trouvé. ", true);
      return;
    }
    colleges.forEach((c, i) => {
      const li = doc.createElement("li");
      li.id = `essaiColleges-${i}`;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", "false");
      li.textContent = libelle(c);
      // mousedown : avant la perte de focus du champ, qui fermerait la liste.
      li.addEventListener("mousedown", (e) => { e.preventDefault?.(); choisir(c); });
      liste.appendChild(li);
      optionsLi.push(li);
    });
    statut.hidden = false;
    statut.textContent = colleges.length === 1 ? "1 collège proposé." : `${colleges.length} collèges proposés.`;
    ouvrir();
  };

  const chercher = async (texte) => {
    const mien = ++rang;
    let colleges;
    try {
      const rep = await fetchImpl(`${url}?college=${encodeURIComponent(texte)}`);
      if (!rep.ok) throw new Error("recherche");
      colleges = (await rep.json()).colleges;
      if (!Array.isArray(colleges)) throw new Error("réponse");
      colleges = colleges.filter((c) => c && c.uai).map((c) => ({ ...c, ville: c.ville ?? "" }));
    } catch {
      if (mien === rang) { fermer(); dire(RECHERCHE_KO, true); }
      return;
    }
    if (mien !== rang) return; // une recherche plus récente est partie : la dernière gagne
    afficher(colleges);
  };

  college.addEventListener("input", () => {
    uai.value = ""; // modifier le texte après un choix invalide le choix
    majEtat();
    if (minut !== null) annuler(minut);
    minut = null;
    const texte = college.value.trim();
    if (texte.length < MIN_CARACTERES) { rang++; fermer(); return; }
    minut = minuterie(() => { minut = null; chercher(texte); }, DELAI_MS);
  });
  college.addEventListener("keydown", (e) => {
    if (liste.hidden) return;
    const n = optionsLi.length;
    if (e.key === "ArrowDown" && n) { e.preventDefault(); activer((actif + 1) % n); }
    else if (e.key === "ArrowUp" && n) { e.preventDefault(); activer((actif - 1 + n) % n); }
    else if (e.key === "Enter" && actif >= 0) { e.preventDefault(); choisir(donnees[actif]); }
    else if (e.key === "Escape") { e.preventDefault(); rang++; fermer(); }
  });
  // mousedown dans la liste : le champ garde le focus (clic sur une option ou sur la barre de défilement).
  liste.addEventListener("mousedown", (e) => e.preventDefault());
  college.addEventListener("blur", () => {
    if (minutBlur !== null) annuler(minutBlur);
    minutBlur = minuterie(() => { minutBlur = null; annulerRecherche(); fermerListe(); if (!statut.querySelector("a")) fermer(); }, 150);
  });
  college.addEventListener("focus", () => { if (minutBlur !== null) { annuler(minutBlur); minutBlur = null; } });

  const hash = doc.location?.hash ?? "";
  const pre = lirePreremplissage(hash);
  if (pre.nom) champ("nom").value = pre.nom;
  if (pre.email) champ("email").value = pre.email;
  if (hash.startsWith("#essai&")) {
    // Le navigateur ne trouve pas d'élément nommé « essai&nom=… » : on amène nous-mêmes au formulaire.
    form.scrollIntoView?.({ block: "start" });
    college.focus?.();
    // Nom et e-mail ne restent ni dans l'URL ni dans l'historique.
    (options.history ?? globalThis.history)?.replaceState?.(null, "", "#essai");
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (envoiEnCours || !uai.value) return;
    if (!form.checkValidity()) { form.reportValidity(); return; }
    envoiEnCours = true;
    majEtat();
    erreur.hidden = true;
    const corps = construireEssai({
      uai: uai.value, nom: champ("nom").value.trim(), fonction: champ("fonction").value.trim(),
      email: champ("email").value.trim(), site_web: champ("site_web").value,
      ...(champ("message").value.trim() ? { message: champ("message").value.trim() } : {}),
    });
    const r = await envoyer(corps, fetchImpl, url);
    envoiEnCours = false;
    majEtat();
    if (r.ok) { form.hidden = true; if (merci) merci.hidden = false; return; }
    erreur.textContent = r.message || ECHEC;
    erreur.hidden = false;
  });

  majEtat();
}

if (typeof document !== "undefined") brancherEssai();
