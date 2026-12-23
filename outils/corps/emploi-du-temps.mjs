// Vitrine de l'outil emploi du temps des collèges (EDT MyClassFlow, lot L8) et formulaire
// « Demander un essai » (envoyé par assets/js/essai-edt.js à la fonction demande-contact).
import { COCHE } from "./sections.mjs";

// Grille d'illustration : une semaine type de 6e, matières du programme du collège.
// Purement décorative (aria-hidden), sans nom d'enseignant ni de collège.
const MATIERES = {
  fr: "Français", ma: "Maths", hg: "Hist.-géo.", an: "Anglais",
  sv: "SVT", ep: "EPS", ar: "Arts plast.", te: "Techno.",
};
// Hist.-géo. et SVT ont la même couleur de matière dans la charte (subj-questionner) : pas de point
// de couleur, le libellé seul porte la matière.
const SEMAINE = [
  ["Lundi", "Lun.", ["fr", "ma", "hg", "an"]],
  ["Mardi", "Mar.", ["ma", "sv", "ep", "ep"]],
  ["Mercredi", "Mer.", ["an", "fr", "te", null]],
  ["Jeudi", "Jeu.", ["hg", "ma", "fr", "ar"]],
  ["Vendredi", "Ven.", ["sv", "an", "ma", "fr"]],
];
const HEURES = ["8 h", "9 h", "10 h 15", "11 h 15"];

const cellule = (code) => code
  ? `<div class="edt-c">${MATIERES[code]}</div>`
  : `<div class="edt-c edt-vide"></div>`;

const GRILLE = `<figure class="edt-grille" aria-hidden="true">
          <div class="edt-entete"><b>6e A</b><span>Semaine type</span></div>
          <div class="edt-table">
            <div></div>${SEMAINE.map(([long, court]) => `<div class="edt-j"><span class="edt-j-long">${long}</span><span class="edt-j-court">${court}</span></div>`).join("")}
            ${HEURES.map((h, i) => `<div class="edt-h">${h}</div>${SEMAINE.map(([, , cours]) => cellule(cours[i])).join("")}`).join("\n            ")}
          </div>
        </figure>`;

const ETAPES = [
  ["Les horaires", "Jours de la semaine, créneaux et heures de début et de fin, demi-journées libérées."],
  ["Les classes et les groupes", "Vos divisions, les regroupements et les groupes de langues ou d’options."],
  ["Les matières et les enseignants", "Chaque enseignant avec les créneaux où il n’est pas disponible."],
  ["Les cours", "Qui enseigne quoi, à quel public, combien d’heures, en semaine A ou B, à l’année ou par semestre."],
  ["Vos règles", "Les obligations à respecter et les souhaits à satisfaire au mieux, chacun avec son importance."],
];

const FAIT = [
  ["Un calcul qui respecte vos règles", "MyClassFlow vérifie d’abord que les heures demandées tiennent dans les disponibilités, puis calcule une grille qui respecte toutes les obligations. Le bilan vous dit quels souhaits n’ont pas pu être satisfaits, et pourquoi."],
  ["La main sur le résultat", "Déplacez un cours à la souris : les créneaux impossibles sont grisés. Épinglez ce qui vous convient, puis relancez le calcul autour de vos choix."],
  ["Plusieurs scénarios", "Dupliquez une version pour essayer une autre organisation, et comparez-les côte à côte avant de choisir."],
  ["Prêt à distribuer", "Imprimez l’emploi du temps de chaque classe et de chaque enseignant."],
];

const formulaire = `<form class="form edt-form" id="essai" data-essai-edt novalidate>
          <h3>Demander un essai</h3>
          <p class="form-sub">Nous ouvrons votre accès et vous envoyons le lien par e-mail.</p>
          <div class="edt-college">
            <label class="edt-label" for="essaiCollege">Votre collège</label>
            <input class="in" id="essaiCollege" name="college" required autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="essaiColleges" aria-describedby="essaiAide" placeholder="Nom, ville ou code UAI">
            <input type="hidden" name="uai">
            <ul class="edt-suggestions" id="essaiColleges" role="listbox" hidden></ul>
            <p class="edt-aide edt-statut" data-statut-college role="status" aria-live="polite" hidden></p>
            <p class="edt-aide" id="essaiAide" data-aide-college>Choisissez votre collège dans la liste.</p>
          </div>
          <div class="edt-champ">
            <label class="edt-label" for="essaiNom">Votre nom</label>
            <input class="in" id="essaiNom" name="nom" required maxlength="120" autocomplete="name">
          </div>
          <div class="edt-champ">
            <label class="edt-label" for="essaiFonction">Votre fonction</label>
            <input class="in" id="essaiFonction" name="fonction" required maxlength="120" autocomplete="organization-title" placeholder="Principal, principale adjointe…">
          </div>
          <div class="edt-champ">
            <label class="edt-label" for="essaiEmail">Votre e-mail</label>
            <input class="in" id="essaiEmail" type="email" name="email" required maxlength="254" autocomplete="email">
          </div>
          <div class="edt-champ">
            <label class="edt-label" for="essaiMessage">Une précision (facultatif)</label>
            <textarea class="in" id="essaiMessage" name="message" maxlength="4000"></textarea>
          </div>
          <input class="piege" name="site_web" tabindex="-1" autocomplete="off" aria-hidden="true">
          <p class="form-erreur" role="alert" hidden></p>
          <button class="lbtn lbtn-primary lbtn-lg lbtn-block" type="submit" disabled>Demander un essai</button>
          <p class="form-rgpd">Vos coordonnées servent uniquement à traiter votre demande d’essai. Elles sont conservées 3 ans après notre dernier échange.</p>
        </form>
        <div class="form-merci" hidden role="status"><b>Merci, nous revenons vers vous rapidement.</b> Vous recevrez le lien d’accès par e-mail.</div>`;

export default `<div class="acc edt">
  <section class="section hero edt-hero">
    <div class="wrap hero-grid">
      <div class="hero-copy">
        <h1 class="h-display">L’emploi du temps de votre collège, calculé pour vous</h1>
        <p class="llede">Vous saisissez les horaires, les classes, les enseignants, les cours et vos règles. MyClassFlow calcule une grille qui respecte vos contraintes, puis vous l’ajustez à la main.</p>
        <div class="hero-actions">
          <a class="lbtn lbtn-primary lbtn-lg" href="#essai">Demander un essai</a>
          <a class="lbtn lbtn-ghost lbtn-lg" href="#saisie">Ce que vous saisissez</a>
        </div>
        <div class="hero-reassure"><span>${COCHE} Hébergé en France</span><span>${COCHE} Aucune donnée d’élève</span><span>${COCHE} Essai d’un mois, complet</span></div>
      </div>
      <div class="hero-demo">
        ${GRILLE}
      </div>
    </div>
  </section>

  <section class="section edt-saisie" id="saisie">
    <div class="wrap edt-deux">
      <div>
        <h2 class="h-section">Cinq étapes de saisie, un guide à chaque écran</h2>
        <p class="llede">Rien à importer, rien à installer : tout se fait dans votre navigateur, sur ordinateur. Un guide pas à pas vous accompagne de la première saisie à la grille imprimée.</p>
      </div>
      <ol class="edt-etapes">
        ${ETAPES.map(([t, p]) => `<li><h3>${t}</h3><p>${p}</p></li>`).join("\n        ")}
      </ol>
    </div>
  </section>

  <section class="section edt-fait">
    <div class="wrap">
      <h2 class="h-section">Ce que fait l’outil</h2>
      <dl class="edt-liste">
        ${FAIT.map(([t, p]) => `<div><dt>${t}</dt><dd>${p}</dd></div>`).join("\n        ")}
      </dl>
    </div>
  </section>

  <section class="section final" id="demande">
    <div class="wrap final-grid">
      <div>
        <h2>Essayez-le sur votre collège</h2>
        <p class="llede">L’essai dure un mois et donne accès à tout l’outil. Vous en êtes le responsable et pouvez inviter vos adjoints à travailler avec vous.</p>
        <ul class="final-points">
          <li>${COCHE} Accès ouvert par notre équipe, sans paiement en ligne</li>
          <li>${COCHE} Les noms et disponibilités de vos enseignants ne sont visibles que de votre équipe de direction</li>
          <li>${COCHE} Pour la suite, un devis au nom du collège</li>
        </ul>
      </div>
      <div>
        ${formulaire}
      </div>
    </div>
  </section>
</div>`;
