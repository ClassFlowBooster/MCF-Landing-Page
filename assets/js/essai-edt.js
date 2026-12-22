// Formulaire « Demander un essai » de l'emploi du temps : choix du collège dans
// l'annuaire (liste déroulante accessible), puis envoi à la fonction demande-contact.
// Lien d'entrée depuis l'app : /ecoles/emploi-du-temps/#essai&nom=<encodé>&email=<encodé>
// (le fragment n'est jamais envoyé au serveur ni aux journaux).
import { envoyer, URL_DEMANDES } from "./formulaire.js";

const MIN_CARACTERES = 3;
const DELAI_MS = 250;
const ECHEC = "L’envoi a échoué, réessayez.";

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
  const champ = (nom) => form.querySelector(`[name="${nom}"]`);
  const college = champ("college");
  const uai = champ("uai");
  const liste = form.querySelector("#essaiColleges");
  const aide = form.querySelector("[data-aide-college]");
  const erreur = form.querySelector(".form-erreur");
  const bouton = form.querySelector('[type="submit"]');
  const merci = doc.querySelector(".form-merci");

  let envoiEnCours = false;
  let minut = null;
  let rang = 0;
  let options_ = [];
  let donnees = [];
  let actif = -1;

  const majEtat = () => {
    bouton.disabled = envoiEnCours || !uai.value;
    aide.hidden = Boolean(uai.value);
  };
  const fermer = () => {
    liste.hidden = true;
    liste.replaceChildren();
    college.setAttribute("aria-expanded", "false");
    college.removeAttribute("aria-activedescendant");
    options_ = []; donnees = []; actif = -1;
  };
  const ouvrir = () => { liste.hidden = false; college.setAttribute("aria-expanded", "true"); };
  const activer = (i) => {
    actif = i;
    options_.forEach((li, k) => li.setAttribute("aria-selected", k === i ? "true" : "false"));
    if (i >= 0) college.setAttribute("aria-activedescendant", options_[i].id);
    else college.removeAttribute("aria-activedescendant");
  };
  const choisir = (c) => {
    college.value = libelle(c);
    uai.value = c.uai;
    fermer();
    majEtat();
  };
  const afficher = (colleges) => {
    liste.replaceChildren();
    options_ = []; donnees = colleges; actif = -1;
    college.removeAttribute("aria-activedescendant");
    if (colleges.length === 0) {
      const li = doc.createElement("li");
      li.className = "edt-aucun";
      li.setAttribute("role", "presentation");
      li.textContent = "Aucun collège trouvé. ";
      const a = doc.createElement("a");
      a.setAttribute("href", "/ecoles/#contact");
      a.textContent = "Écrivez-nous";
      li.appendChild(a);
      liste.appendChild(li);
    } else {
      colleges.forEach((c, i) => {
        const li = doc.createElement("li");
        li.id = `essaiColleges-${i}`;
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", "false");
        li.textContent = libelle(c);
        // mousedown : avant la perte de focus du champ, qui fermerait la liste.
        li.addEventListener("mousedown", (e) => { e.preventDefault?.(); choisir(c); });
        liste.appendChild(li);
        options_.push(li);
      });
    }
    ouvrir();
  };

  const chercher = async (texte) => {
    const mien = ++rang;
    let colleges;
    try {
      const rep = await fetchImpl(`${URL_DEMANDES}?college=${encodeURIComponent(texte)}`);
      if (!rep.ok) throw new Error("recherche");
      colleges = (await rep.json()).colleges ?? [];
    } catch {
      if (mien === rang) fermer();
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
    const n = options_.length;
    if (e.key === "ArrowDown" && n) { e.preventDefault(); activer((actif + 1) % n); }
    else if (e.key === "ArrowUp" && n) { e.preventDefault(); activer((actif - 1 + n) % n); }
    else if (e.key === "Enter" && actif >= 0) { e.preventDefault(); choisir(donnees[actif]); }
    else if (e.key === "Escape") { e.preventDefault(); rang++; fermer(); }
  });
  college.addEventListener("blur", () => { minuterie(() => { if (!liste.hidden) fermer(); }, 150); });

  const pre = lirePreremplissage(doc.location?.hash);
  if (pre.nom) champ("nom").value = pre.nom;
  if (pre.email) champ("email").value = pre.email;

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
    const r = await envoyer(corps, fetchImpl);
    envoiEnCours = false;
    majEtat();
    if (r.ok) { form.hidden = true; if (merci) merci.hidden = false; return; }
    erreur.textContent = r.message || ECHEC;
    erreur.hidden = false;
  });

  majEtat();
}

if (typeof document !== "undefined") brancherEssai();
