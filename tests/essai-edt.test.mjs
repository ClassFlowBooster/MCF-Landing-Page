import { test } from "node:test";
import assert from "node:assert/strict";
import { construireEssai, lirePreremplissage, brancherEssai, urlDemandes, URL_DEMANDES_TEST } from "../assets/js/essai-edt.js";
import { URL_DEMANDES } from "../assets/js/formulaire.js";

// ---- DOM factice minimal (pas de jsdom dans le dépôt) ----
class El {
  constructor(tag, attrs = {}) {
    this.tagName = tag.toUpperCase(); this.attrs = { ...attrs }; this.children = []; this.parent = null;
    this.listeners = {}; this.value = attrs.value ?? ""; this.hidden = "hidden" in attrs; this.disabled = "disabled" in attrs;
    this._texte = ""; this.href = attrs.href ?? "";
  }
  get id() { return this.attrs.id ?? ""; }
  set id(v) { this.attrs.id = v; }
  get className() { return this.attrs.class ?? ""; }
  set className(v) { this.attrs.class = v; }
  get textContent() { return this._texte + this.children.map((c) => c.textContent).join(""); }
  set textContent(v) { this._texte = String(v); this.children = []; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  appendChild(c) { c.parent = this; this.children.push(c); return c; }
  replaceChildren(...cs) { this.children = []; this._texte = ""; cs.forEach((c) => this.appendChild(c)); }
  addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }
  focus() { this.focuse = (this.focuse ?? 0) + 1; }
  scrollIntoView() { this.defile = (this.defile ?? 0) + 1; }
  checkValidity() { return true; }
  reportValidity() { return true; }
  correspond(sel) {
    const [, tag, reste] = sel.match(/^([a-z]*)(.*)$/);
    if (tag && this.tagName !== tag.toUpperCase()) return false;
    for (const m of reste.matchAll(/#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/g)) {
      if (m[1] && this.id !== m[1]) return false;
      if (m[2] && !this.className.split(/\s+/).includes(m[2])) return false;
      if (m[3] && !(m[3] in this.attrs && (m[4] === undefined || this.attrs[m[3]] === m[4]))) return false;
    }
    return true;
  }
  tous(sel, acc = []) { for (const c of this.children) { if (c.correspond(sel)) acc.push(c); c.tous(sel, acc); } return acc; }
  querySelector(sel) { return this.tous(sel)[0] ?? null; }
  querySelectorAll(sel) { return this.tous(sel); }
  async dispatch(type, evt = {}) {
    const e = { type, target: this, preventDefault() { this.defaut = true; }, ...evt };
    for (const f of this.listeners[type] ?? []) await f(e);
    return e;
  }
}

function construireDom() {
  const form = new El("form", { "data-essai-edt": "" });
  const college = new El("input", { id: "essaiCollege", name: "college", role: "combobox", "aria-expanded": "false" });
  const uai = new El("input", { name: "uai", type: "hidden" });
  const liste = new El("ul", { id: "essaiColleges", role: "listbox", hidden: "" });
  const aide = new El("p", { "data-aide-college": "" }); aide.textContent = "Choisissez votre collège dans la liste.";
  const statut = new El("p", { "data-statut-college": "", role: "status", hidden: "" });
  const nom = new El("input", { name: "nom" });
  const fonction = new El("input", { name: "fonction" });
  const email = new El("input", { name: "email", type: "email" });
  const message = new El("textarea", { name: "message" });
  const piege = new El("input", { name: "site_web" });
  const erreur = new El("p", { class: "form-erreur", hidden: "" });
  const bouton = new El("button", { type: "submit", disabled: "" });
  [college, uai, liste, statut, aide, nom, fonction, email, message, piege, erreur, bouton].forEach((c) => form.appendChild(c));
  const merci = new El("div", { class: "form-merci", hidden: "" });
  const body = new El("body");
  body.appendChild(form); body.appendChild(merci);
  const doc = { body, querySelector: (s) => body.querySelector(s), querySelectorAll: (s) => body.querySelectorAll(s),
    createElement: (t) => new El(t), getElementById: (id) => body.querySelector(`#${id}`), location: { hash: "" } };
  return { doc, form, college, uai, liste, statut, aide, nom, fonction, email, message, piege, erreur, bouton, merci };
}

const JEAN_MOULIN = { uai: "0690001A", nom: "Collège Jean-Moulin", ville: "Lyon", code_postal: "69001" };
const reponse = (colleges) => new Response(JSON.stringify({ colleges }), { status: 200 });

function minuteries() {
  const taches = [];
  return {
    setTimeout: (f, ms) => { taches.push({ f, ms }); return taches.length - 1; },
    clearTimeout: (h) => { if (taches[h]) taches[h].f = null; },
    async tick() { for (const t of taches.splice(0)) await t.f?.(); },
    taches,
  };
}
const attendre = () => new Promise((r) => setImmediate(r));

async function taper(d, m, texte) {
  d.college.value = texte;
  await d.college.dispatch("input");
  await m.tick(); await attendre();
}

test("construireEssai : type et espace", () => {
  const c = construireEssai({ uai: "0690001A", nom: "Claire", fonction: "Principale", email: "c@ac-lyon.fr", message: "", site_web: "" });
  assert.equal(c.type, "essai_edt");
  assert.equal(c.espace, "ecoles");
  assert.equal(c.uai, "0690001A");
  assert.equal(c.site_web, "");
});

test("lirePreremplissage : fragment #essai", () => {
  assert.deepEqual(lirePreremplissage("#essai&nom=Claire%20Martin&email=claire%40ac-lyon.fr"),
    { nom: "Claire Martin", email: "claire@ac-lyon.fr" });
});

test("lirePreremplissage : autre fragment ou vide → {}", () => {
  assert.deepEqual(lirePreremplissage("#autre"), {});
  assert.deepEqual(lirePreremplissage(""), {});
  assert.deepEqual(lirePreremplissage("#essai"), {});
});

test("préremplissage appliqué aux champs nom et e-mail", () => {
  const d = construireDom(); d.doc.location.hash = "#essai&nom=Claire%20Martin&email=claire%40ac-lyon.fr";
  brancherEssai(d.doc, { fetchImpl: () => reponse([]), history: { replaceState() {} }, ...minuteries() });
  assert.equal(d.nom.value, "Claire Martin");
  assert.equal(d.email.value, "claire@ac-lyon.fr");
});

test("bouton désactivé tant qu'aucun collège n'est choisi", async () => {
  const d = construireDom(); const m = minuteries();
  brancherEssai(d.doc, { fetchImpl: () => reponse([JEAN_MOULIN]), ...m });
  assert.equal(d.bouton.disabled, true);
  assert.equal(d.aide.hidden, false);
  await taper(d, m, "Jean");
  assert.equal(d.bouton.disabled, true);
  assert.equal(d.college.getAttribute("aria-expanded"), "true");
  const options = d.liste.querySelectorAll('[role="option"]');
  assert.equal(options.length, 1);
  assert.equal(options[0].textContent, "Collège Jean-Moulin — Lyon — 0690001A");
  await options[0].dispatch("mousedown");
  assert.equal(d.uai.value, "0690001A");
  assert.equal(d.bouton.disabled, false);
  assert.equal(d.aide.hidden, true);
  assert.equal(d.college.getAttribute("aria-expanded"), "false");
});

test("recherche : 3 caractères minimum, délai de 250 ms, URL du contrat", async () => {
  const d = construireDom(); const m = minuteries(); const appels = [];
  brancherEssai(d.doc, { fetchImpl: (u) => { appels.push(u); return reponse([]); }, ...m });
  await taper(d, m, "Je");
  assert.equal(appels.length, 0);
  d.college.value = "Jean M"; await d.college.dispatch("input");
  assert.ok(m.taches.some((t) => t.ms === 250));
  await m.tick(); await attendre();
  assert.deepEqual(appels, [`${URL_DEMANDES}?college=${encodeURIComponent("Jean M")}`]);
});

test("choix puis frappe → UAI effacé, bouton désactivé", async () => {
  const d = construireDom(); const m = minuteries();
  brancherEssai(d.doc, { fetchImpl: () => reponse([JEAN_MOULIN]), ...m });
  await taper(d, m, "Jean");
  await d.liste.querySelector('[role="option"]').dispatch("mousedown");
  assert.equal(d.uai.value, "0690001A");
  d.college.value = "Collège Jean-Moulinx"; await d.college.dispatch("input");
  assert.equal(d.uai.value, "");
  assert.equal(d.bouton.disabled, true);
  assert.equal(d.aide.hidden, false);
});

test("« zzzz » → statut « Aucun collège trouvé. » + lien Écrivez-nous hors du listbox", async () => {
  const d = construireDom(); const m = minuteries();
  brancherEssai(d.doc, { fetchImpl: () => reponse([]), ...m });
  await taper(d, m, "zzzz");
  assert.equal(d.statut.hidden, false);
  assert.ok(d.statut.textContent.includes("Aucun collège trouvé."));
  const lien = d.statut.querySelector("a");
  assert.equal(lien.textContent, "Écrivez-nous, nous ouvrons l’accès à la main.");
  assert.equal(lien.getAttribute("href"), "/ecoles/#contact");
  assert.equal(d.aide.hidden, true, "l'aide « Choisissez… » contredirait le message : masquée");
  assert.equal(d.liste.hidden, true);
  assert.equal(d.liste.children.length, 0);
  assert.equal(d.college.getAttribute("aria-expanded"), "false");
});

test("un mousedown dans la liste ne fait pas perdre le focus au champ", async () => {
  const d = construireDom(); const m = minuteries();
  brancherEssai(d.doc, { fetchImpl: () => reponse([JEAN_MOULIN]), ...m });
  const e = await d.liste.dispatch("mousedown");
  assert.equal(e.defaut, true);
});

test("choix pendant une recherche en vol : la liste ne se rouvre pas", async () => {
  const d = construireDom(); const m = minuteries(); const attentes = [];
  const fetchImpl = () => new Promise((res) => attentes.push(res));
  brancherEssai(d.doc, { fetchImpl, ...m });
  d.college.value = "Jean"; await d.college.dispatch("input"); await m.tick(); await attendre();
  attentes[0](reponse([JEAN_MOULIN])); await attendre(); await attendre();
  d.college.value = "Jeanx"; await d.college.dispatch("input"); await m.tick(); await attendre(); // recherche 2 en vol
  d.college.value = "Jeanxy"; await d.college.dispatch("input"); // minuterie armée
  await d.liste.querySelector('[role="option"]')?.dispatch("mousedown");
  attentes[1]?.(reponse([JEAN_MOULIN])); await attendre(); await attendre();
  await m.tick(); await attendre();
  assert.equal(attentes.length, 2, "la minuterie armée ne lance plus de recherche");
  assert.equal(d.uai.value, "0690001A");
  assert.equal(d.liste.hidden, true);
  assert.equal(d.college.getAttribute("aria-expanded"), "false");
});

test("blur : le statut « Aucun collège trouvé » et son lien restent affichés", async () => {
  const d = construireDom(); const m = minuteries();
  brancherEssai(d.doc, { fetchImpl: () => reponse([]), ...m });
  await taper(d, m, "zzzz");
  await d.college.dispatch("blur"); await m.tick();
  assert.equal(d.statut.hidden, false);
  assert.equal(d.statut.querySelector("a").textContent, "Écrivez-nous, nous ouvrons l’accès à la main.");
  await taper(d, m, "zzzzz"); // la frappe suivante renouvelle le statut
  assert.equal(d.statut.querySelector("a").textContent, "Écrivez-nous, nous ouvrons l’accès à la main.");
  d.college.value = "zz"; await d.college.dispatch("input");
  assert.equal(d.statut.hidden, true);
  assert.equal(d.aide.hidden, false, "statut effacé : l'aide revient");
});

test("blur : le statut d'échec de recherche reste affiché", async () => {
  const d = construireDom(); const m = minuteries();
  brancherEssai(d.doc, { fetchImpl: () => Promise.reject(new TypeError("x")), ...m });
  await taper(d, m, "Jean");
  await d.college.dispatch("blur"); await m.tick();
  assert.ok(d.statut.textContent.includes("La recherche est indisponible"));
  assert.ok(d.statut.querySelector("a"));
});

test("blur : le focus revenu dans les 150 ms ne ferme rien", async () => {
  const d = construireDom(); const m = minuteries();
  brancherEssai(d.doc, { fetchImpl: () => reponse([JEAN_MOULIN]), ...m });
  await taper(d, m, "Jean");
  await d.college.dispatch("blur");
  await d.college.dispatch("focus");
  await m.tick();
  assert.equal(d.liste.hidden, false);
  assert.equal(d.liste.querySelectorAll('[role="option"]').length, 1);
});

test("blur : une recherche en vol ne rouvre pas la liste", async () => {
  const d = construireDom(); const m = minuteries(); const attentes = [];
  brancherEssai(d.doc, { fetchImpl: () => new Promise((res) => attentes.push(res)), ...m });
  d.college.value = "Jean"; await d.college.dispatch("input"); await m.tick(); await attendre();
  await d.college.dispatch("blur"); await m.tick();
  attentes[0](reponse([JEAN_MOULIN])); await attendre(); await attendre();
  assert.equal(d.liste.hidden, true);
  assert.equal(d.college.getAttribute("aria-expanded"), "false");
});

for (const [nom, f] of [
  ["réseau coupé", () => Promise.reject(new TypeError("Failed to fetch"))],
  ["réponse 500", () => Promise.resolve(new Response("{}", { status: 500 }))],
  ["réponse sans tableau", () => Promise.resolve(new Response('{"colleges":null}', { status: 200 }))],
]) {
  test(`recherche échouée (${nom}) : message sur place`, async () => {
    const d = construireDom(); const m = minuteries();
    brancherEssai(d.doc, { fetchImpl: f, ...m });
    await taper(d, m, "Jean");
    assert.equal(d.statut.hidden, false);
    assert.ok(d.statut.textContent.includes("La recherche est indisponible, réessayez."));
    assert.equal(d.liste.hidden, true);
    assert.equal(d.aide.hidden, true, "l'aide est masquée tant que l'échec est affiché");
  });
}

test("arrivée depuis l'app : focus sur le collège, défilement, URL nettoyée", () => {
  const d = construireDom(); d.doc.location.hash = "#essai&nom=Claire%20Martin&email=claire%40ac-lyon.fr";
  const appels = [];
  d.form.scrollIntoView = function () { appels.push("defile"); };
  d.college.focus = function () { appels.push("focus"); };
  brancherEssai(d.doc, { fetchImpl: () => reponse([]), history: { replaceState: (...a) => appels.push(a) }, ...minuteries() });
  assert.deepEqual(appels, ["defile", "focus", [null, "", "#essai"]]);
});

test("pas d'arrivée par #essai : ni focus ni replaceState", () => {
  const d = construireDom(); const appels = [];
  d.college.focus = () => appels.push("focus");
  brancherEssai(d.doc, { fetchImpl: () => reponse([]), history: { replaceState: () => appels.push("rs") }, ...minuteries() });
  assert.deepEqual(appels, []);
});

test("réponses dans le désordre : la dernière gagne", async () => {
  const d = construireDom(); const m = minuteries(); const attentes = [];
  const fetchImpl = () => new Promise((res) => attentes.push(res));
  brancherEssai(d.doc, { fetchImpl, ...m });
  d.college.value = "Jean"; await d.college.dispatch("input"); await m.tick(); await attendre();
  d.college.value = "Jean-Mou"; await d.college.dispatch("input"); await m.tick(); await attendre();
  assert.equal(attentes.length, 2);
  attentes[1](reponse([JEAN_MOULIN])); await attendre();
  attentes[0](reponse([{ uai: "0010001A", nom: "Collège Ancien", ville: "Bourg", code_postal: "01000" }])); await attendre(); await attendre();
  const options = d.liste.querySelectorAll('[role="option"]');
  assert.equal(options.length, 1);
  assert.ok(options[0].textContent.includes("Jean-Moulin"));
});

test("clavier : flèches, aria-activedescendant, Entrée, Échap", async () => {
  const d = construireDom(); const m = minuteries();
  const deux = [JEAN_MOULIN, { uai: "0690002B", nom: "Collège Pasteur", ville: "Lyon", code_postal: "69002" }];
  brancherEssai(d.doc, { fetchImpl: () => reponse(deux), ...m });
  await taper(d, m, "Lyon");
  await d.college.dispatch("keydown", { key: "ArrowDown" });
  const options = d.liste.querySelectorAll('[role="option"]');
  assert.equal(d.college.getAttribute("aria-activedescendant"), options[0].id);
  await d.college.dispatch("keydown", { key: "ArrowDown" });
  assert.equal(d.college.getAttribute("aria-activedescendant"), options[1].id);
  assert.equal(options[1].getAttribute("aria-selected"), "true");
  await d.college.dispatch("keydown", { key: "ArrowUp" });
  assert.equal(d.college.getAttribute("aria-activedescendant"), options[0].id);
  const entree = await d.college.dispatch("keydown", { key: "Enter" });
  assert.equal(entree.defaut, true);
  assert.equal(d.uai.value, "0690001A");
  assert.equal(d.liste.hidden, true);
  await taper(d, m, "Lyon");
  await d.college.dispatch("keydown", { key: "Escape" });
  assert.equal(d.liste.hidden, true);
  assert.equal(d.college.getAttribute("aria-expanded"), "false");
});

async function pret(d, m, fetchImpl) {
  brancherEssai(d.doc, { fetchImpl, ...m });
  await taper(d, m, "Jean");
  await d.liste.querySelector('[role="option"]').dispatch("mousedown");
  d.nom.value = "Claire Martin"; d.fonction.value = "Principale"; d.email.value = "claire@ac-lyon.fr";
}

test("double clic : un seul POST", async () => {
  const d = construireDom(); const m = minuteries(); const posts = []; let fin;
  await pret(d, m, (u, o) => {
    if (o?.method === "POST") { posts.push(JSON.parse(o.body)); return new Promise((r) => { fin = r; }); }
    return reponse([JEAN_MOULIN]);
  });
  const a = d.form.dispatch("submit");
  const b = d.form.dispatch("submit");
  await attendre();
  assert.equal(d.bouton.disabled, true);
  fin(new Response('{"ok":true}', { status: 201 }));
  await Promise.all([a, b]);
  assert.equal(posts.length, 1);
  assert.equal(posts[0].type, "essai_edt");
  assert.equal(posts[0].espace, "ecoles");
  assert.equal(posts[0].uai, "0690001A");
  assert.equal(posts[0].nom, "Claire Martin");
  assert.equal(posts[0].site_web, "");
  assert.equal(d.form.hidden, true);
  assert.equal(d.merci.hidden, false);
});

test("échec réseau : champs conservés, message affiché, bouton réactivé", async () => {
  const d = construireDom(); const m = minuteries();
  await pret(d, m, (u, o) => (o?.method === "POST" ? Promise.reject(new TypeError("Failed to fetch")) : reponse([JEAN_MOULIN])));
  await d.form.dispatch("submit");
  assert.equal(d.nom.value, "Claire Martin");
  assert.equal(d.email.value, "claire@ac-lyon.fr");
  assert.equal(d.uai.value, "0690001A");
  assert.equal(d.erreur.hidden, false);
  assert.equal(d.erreur.textContent, "Envoi impossible : vérifiez votre connexion et réessayez.");
  assert.equal(d.bouton.disabled, false);
  assert.equal(d.form.hidden, false);
});

test("échec de la fonction : son message", async () => {
  const d = construireDom(); const m = minuteries();
  await pret(d, m, (u, o) => (o?.method === "POST"
    ? new Response(JSON.stringify({ error: { code: "x", message: "Établissement inconnu." } }), { status: 400 })
    : reponse([JEAN_MOULIN])));
  await d.form.dispatch("submit");
  assert.equal(d.erreur.textContent, "Établissement inconnu.");
});

test("envoi sans UAI : aucun POST", async () => {
  const d = construireDom(); const m = minuteries(); let posts = 0;
  brancherEssai(d.doc, { fetchImpl: () => { posts++; return reponse([]); }, ...m });
  await d.form.dispatch("submit");
  assert.equal(posts, 0);
});

test("urlDemandes : fonction de test en local, prod partout ailleurs", () => {
  assert.equal(URL_DEMANDES_TEST, "https://xjaixtlxfvnkzvalqvau.supabase.co/functions/v1/demande-contact");
  assert.equal(urlDemandes("localhost"), URL_DEMANDES_TEST);
  assert.equal(urlDemandes("127.0.0.1"), URL_DEMANDES_TEST);
  for (const h of ["myclassflow.fr", "www.myclassflow.fr", "localhost.evil.fr", "", undefined]) {
    assert.equal(urlDemandes(h), URL_DEMANDES);
  }
});
