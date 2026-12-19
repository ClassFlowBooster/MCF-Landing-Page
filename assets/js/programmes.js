// Rubrique Programmes officiels (#71) : recherche en surimpression (comme
// RechercheSurimpression de l'app), impression et copie de la liste.
// L'index (/programmes/recherche.json, écrit par outils/generer.mjs) se charge à la
// première ouverture : { pages: [[titre, chemin, sous-titre, code niveau, code matière]], competences: [[libellé, chemin, matière, niveau, code niveau, code matière]] }.

export const normaliser = (t) => String(t).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

// Noms complets des niveaux, pour « petite section », « sixième »…
const NOMS_LONGS = {
  tps: "toute petite section maternelle", ps: "petite section maternelle", ms: "moyenne section maternelle", gs: "grande section maternelle",
  cp: "cours preparatoire", ce1: "cours elementaire 1", ce2: "cours elementaire 2", cm1: "cours moyen 1", cm2: "cours moyen 2",
  "6e": "sixieme college", "5e": "cinquieme college", "4e": "quatrieme college", "3e": "troisieme college",
  "2nde": "seconde lycee", "1re": "premiere lycee", tle: "terminale lycee",
  "2nde_pro": "seconde professionnelle lycee pro", "1re_pro": "premiere professionnelle lycee pro", tle_pro: "terminale professionnelle lycee pro",
};

// Abréviations courantes, ajoutées au texte cherché de la matière.
const SYNONYMES = { mathematiques: "maths math", francais: "francais", eps: "sport", emc: "education civique", lv: "langues anglais", questionner_monde: "sciences" };
const contexte = (niveau, matiere) => `${niveau} ${NOMS_LONGS[niveau] ?? ""} ${matiere ?? ""} ${SYNONYMES[matiere] ?? ""}`.replace(/_/g, " ");

export const MAX_COMPETENCES = 30;

/** Pages (toutes) puis compétences (30 au plus) dont le texte contient chacun des mots ; 2 caractères au moins. */
export function chercher(index, requete, max = MAX_COMPETENCES) {
  const mots = normaliser(requete).split(/\s+/).filter(Boolean);
  if (mots.join("").length < 2) return { pages: [], competences: [], total: 0 };
  const contient = (texte) => mots.every((m) => texte.includes(m));
  const pages = index.pages.filter(([titre, , , niveau, matiere]) => contient(normaliser(`${titre} ${contexte(niveau, matiere)}`)));
  // Les compétences où chaque mot commence un mot du texte passent devant (« fluence » avant « influence »).
  const debutDeMot = (texte) => mots.every((m) => new RegExp(`(^|[^a-z0-9])${m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(texte));
  const toutes = index.competences
    .map((c) => [c, normaliser(`${c[0]} ${c[2]} ${c[3]} ${contexte(c[4], c[5])}`)]).filter(([, n]) => contient(n))
    .map(([c, n], i) => [c, debutDeMot(n) ? 0 : 1, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(([c]) => c);
  return { pages, competences: toutes.slice(0, max), total: toutes.length };
}

/** Texte de la liste affichée : titre, puis chaque domaine suivi de ses compétences. */
export function texteListe(racine, titre) {
  let texte = `${titre}\n`;
  for (const e of racine.querySelectorAll("h2, h3, li")) {
    if (e.tagName === "LI") texte += `- ${e.textContent.trim()}\n`;
    // Titre de domaine : son premier nœud, sans le compteur qui le suit.
    else texte += `\n${(e.tagName === "H2" && e.firstChild ? e.firstChild.textContent : e.textContent).trim()}\n`;
  }
  return texte;
}

// ---------- Navigateur ----------

// Adresses résolues depuis ce script (/assets/js/) : le site fonctionne aussi servi depuis un sous-dossier.
const adresse = (chemin) => new URL(`../..${chemin}`, import.meta.url).href;

const echap = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Surligne le premier mot de la requête trouvé, en repassant des indices du texte normalisé à ceux du texte d'origine. */
export function surligner(texte, requete) {
  const origine = [];
  let n = "";
  [...texte].forEach((c, i, tous) => {
    const debut = tous.slice(0, i).join("").length;
    for (const x of normaliser(c)) { n += x; origine.push(debut); }
  });
  origine.push(texte.length);
  const mot = normaliser(requete).split(/\s+/).filter(Boolean).find((m) => n.includes(m));
  if (!mot) return echap(texte);
  const i = n.indexOf(mot);
  const a = origine[i];
  const b = origine[i + mot.length] ?? texte.length;
  return `${echap(texte.slice(0, a))}<mark>${echap(texte.slice(a, b))}</mark>${echap(texte.slice(b))}`;
}

function brancher() {
  let index = null;
  let chargement = null; // une seule requête, même si la recherche est rouverte pendant le chargement
  let lignes = [];
  let active = 0;
  let ouvreur = null;

  document.body.insertAdjacentHTML("beforeend", `<div class="prog-surimp" hidden>
  <div class="prog-voile" data-fermer></div>
  <div class="prog-boite" role="dialog" aria-modal="true" aria-label="Rechercher dans les programmes officiels">
    <div class="prog-barre">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#D43F18" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
      <input type="text" enterkeyhint="go" placeholder="Rechercher un niveau, une matière, une compétence…" autocomplete="off" aria-label="Rechercher"
        role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="prog-resultats">
      <button type="button" class="prog-x" data-fermer aria-label="Fermer la recherche">✕</button>
    </div>
    <div class="prog-panneau"><div class="prog-corps"><p class="prog-vide" hidden></p><div id="prog-resultats" role="listbox" aria-label="Résultats"></div></div><div class="prog-pied" role="status"></div></div>
  </div></div>`);
  const surimp = document.querySelector(".prog-surimp");
  const champ = surimp.querySelector("input");
  const liste = surimp.querySelector("#prog-resultats");
  const vide = surimp.querySelector(".prog-vide");
  let erreur = false;
  // Message hors de la liste (seules des options vont dans un listbox).
  const montrer = (texte) => { vide.textContent = texte; vide.hidden = !texte; if (texte) { liste.innerHTML = ""; lignes = []; } champ.setAttribute("aria-expanded", String(!texte && lignes.length > 0)); champ.removeAttribute("aria-activedescendant"); };
  const pied = surimp.querySelector(".prog-pied");

  const ligne = (l, i, q) => `<a class="prog-ligne${i === active ? " on" : ""}" id="prog-option-${i}" href="${echap(adresse(l.chemin))}" data-i="${i}" role="option" aria-selected="${i === active}" tabindex="-1">
    <span class="prog-vig" aria-hidden="true">${l.vig}</span><span class="prog-txt"><span class="prog-t">${surligner(l.titre, q)}</span><span class="prog-s">${echap(l.sous)}</span></span></a>`;

  function afficher() {
    const q = champ.value;
    if (erreur) { montrer("La recherche n’a pas pu se charger. Vérifiez votre connexion, puis rouvrez-la."); pied.textContent = ""; return; }
    if (!index) { montrer("Chargement des programmes…"); pied.textContent = ""; return; }
    const r = chercher(index, q);
    lignes = [
      ...r.pages.map(([titre, chemin, sous, niveau]) => ({ titre, chemin, sous, vig: echap(niveau.replace("_pro", "").toUpperCase().slice(0, 4)) })),
      ...r.competences.map(([libelle, chemin, matiere, niveau]) => ({ titre: libelle, chemin, sous: `${matiere} · ${niveau}`, vig: "•" })),
    ];
    active = Math.min(active, Math.max(lignes.length - 1, 0));
    if (normaliser(q).replace(/\s/g, "").length < 2) {
      montrer("Tapez un niveau (« CE1 », « petite section »), une matière ou des mots d’une compétence (« fractions 4e », « fluence »).");
      pied.textContent = `${index.competences.length.toLocaleString("fr-FR")} compétences, ${index.pages.length} pages`;
      return;
    }
    if (!lignes.length) {
      montrer(`Aucun résultat pour « ${q.trim()} ».`);
      pied.textContent = "0 résultat";
      return;
    }
    const nbPages = r.pages.length;
    const groupe = (titre, id, html) => `<div role="group" aria-labelledby="${id}"><p class="prog-groupe" id="${id}" role="presentation">${titre}</p>${html}</div>`;
    liste.innerHTML = (nbPages ? groupe("Pages", "prog-g-pages", lignes.slice(0, nbPages).map((l, i) => ligne(l, i, q)).join("")) : "")
      + (r.competences.length ? groupe("Compétences", "prog-g-comp", lignes.slice(nbPages).map((l, i) => ligne(l, i + nbPages, q)).join("")) : "");
    montrer("");
    champ.setAttribute("aria-activedescendant", `prog-option-${active}`);
    pied.textContent = `${nbPages ? `${nbPages} page${nbPages > 1 ? "s" : ""} · ` : ""}${r.total} compétence${r.total > 1 ? "s" : ""}${r.total > r.competences.length ? ` (les ${r.competences.length} premières)` : ""}`;
  }

  function activer(i) {
    if (!lignes.length) return;
    active = (i + lignes.length) % lignes.length;
    liste.querySelectorAll(".prog-ligne").forEach((e) => { const on = Number(e.dataset.i) === active; e.classList.toggle("on", on); e.setAttribute("aria-selected", String(on)); });
    champ.setAttribute("aria-activedescendant", `prog-option-${active}`);
    liste.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }

  async function ouvrir() {
    if (!surimp.hidden) return;
    ouvreur = document.activeElement;
    // Le reste de la page devient inerte : Tab reste dans la recherche.
    for (const e of document.body.children) if (e !== surimp) e.inert = true;
    surimp.hidden = false;
    document.documentElement.style.overflow = "hidden";
    champ.value = "";
    active = 0;
    afficher();
    champ.focus();
    if (!index) {
      erreur = false;
      chargement ??= fetch(adresse("/programmes/recherche.json")).then((reponse) => {
        if (!reponse.ok) throw new Error(String(reponse.status));
        return reponse.json();
      });
      try {
        index = await chargement;
      } catch {
        chargement = null; // la prochaine ouverture réessaie
        erreur = true;
      }
      if (!surimp.hidden) afficher();
    }
  }

  function fermer() {
    surimp.hidden = true;
    for (const e of document.body.children) e.inert = false;
    document.documentElement.style.overflow = "";
    erreur = false;
    ouvreur?.focus?.();
  }

  champ.addEventListener("input", () => { active = 0; afficher(); });
  surimp.addEventListener("click", (e) => { if (e.target.closest("[data-fermer]")) fermer(); });
  surimp.addEventListener("mousemove", (e) => { const l = e.target.closest(".prog-ligne"); if (l && Number(l.dataset.i) !== active) activer(Number(l.dataset.i)); });
  document.addEventListener("click", (e) => { if (e.target.closest("[data-prog-recherche]")) { e.preventDefault(); ouvrir(); } });
  document.addEventListener("keydown", (e) => {
    const ouvert = !surimp.hidden;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (ouvert) fermer(); else ouvrir(); return; }
    if (!ouvert) {
      if (e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? "") && !document.activeElement?.isContentEditable) { e.preventDefault(); ouvrir(); }
      return;
    }
    if (e.key === "Escape") { e.preventDefault(); fermer(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); activer(active + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); activer(active - 1); }
    else if (e.key === "Enter" && document.activeElement === champ && lignes[active]) { e.preventDefault(); location.href = adresse(lignes[active].chemin); }
  });

  // Impression : les blocs repliés s'ouvrent le temps de l'impression.
  const repliés = () => [...document.querySelectorAll("details.prog-plus:not([open]):not(.prog-nouveau)")];
  let rouverts = [];
  addEventListener("beforeprint", () => { rouverts = repliés(); rouverts.forEach((d) => { d.open = true; }); });
  addEventListener("afterprint", () => { rouverts.forEach((d) => { d.open = false; }); rouverts = []; });
  document.querySelector("[data-prog-imprimer]")?.addEventListener("click", () => print());

  // « Voir le nouveau programme » vise un bloc replié : on l'ouvre (Safari ne le fait pas seul).
  const ouvrirCible = () => { const d = location.hash && document.getElementById(location.hash.slice(1)); if (d?.tagName === "DETAILS") d.open = true; };
  addEventListener("hashchange", ouvrirCible);
  ouvrirCible();

  const message = document.querySelector("[data-prog-message]");
  let minuteur;
  document.querySelector("[data-prog-copier]")?.addEventListener("click", async () => {
    const liste = document.querySelector("[data-prog-liste]");
    const titre = document.querySelector("h1")?.textContent.trim() ?? "";
    try {
      await navigator.clipboard.writeText(texteListe(liste, titre));
      message.textContent = "Liste copiée.";
    } catch {
      message.textContent = "La copie n’a pas fonctionné : sélectionnez la liste à la main.";
    }
    clearTimeout(minuteur);
    minuteur = setTimeout(() => { message.textContent = ""; }, 4000);
  });
}

if (typeof document !== "undefined") brancher();
