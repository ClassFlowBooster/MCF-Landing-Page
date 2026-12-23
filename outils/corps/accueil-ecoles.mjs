// Accueil de l'espace Écoles.
import { COCHE, FLECHE, comparateur, FAMILLES, douleur, confiance, HEBERGE, RGPD, carteConfiance, formulaireContact, ICONES, EQUIPE } from "./sections.mjs";
import { castorDe } from "./castors.mjs";

const benefice = (ic, titre, texte) =>
  `<article class="persona"><span class="persona-ic">${ICONES[ic]}</span><h3>${titre}</h3><p>${texte}</p></article>`;

const persona = (extrait, titre, texte, pied) =>
  `<article class="persona avec-extrait"><div class="extrait" aria-hidden="true">${extrait}</div><h3>${titre}</h3><p>${texte}</p><div class="persona-foot">${COCHE} ${pied}</div></article>`;

// Extraits de l'app (illustratifs) en tête des cartes « Pour qui ».
const EXTRAIT_PROF = `<div class="mini"><div class="mini-t"><i></i>Ma semaine · CM1</div><div class="mini-kpi"><div><b>14</b><span>supports adaptés</span></div><div><b>2 h 10</b><span>de temps gagné</span></div></div><div class="mini-barre"><i></i></div></div>`;
const EXTRAIT_ECOLE = `<div class="mini"><div class="mini-t"><i></i>L'équipe · 4 classes</div><div class="mini-classes">${[["CP", 2], ["CE1", 1], ["CE2", 2], ["CM1", 3]].map(([c, n]) => `<div>${c}<em>${"<i></i>".repeat(n)}</em></div>`).join("")}</div><div class="mini-note">Une même démarche d'adaptation, dans chaque classe</div></div>`;
const EXTRAIT_FORMATION = `<div class="mini"><div class="mini-t"><i></i>Parcours · prise en main</div><div class="mini-modules"><div><b>✓</b>Cocher les critères pédagogiques</div><div><b>✓</b>Adapter un support</div><div><b class="a-faire">3</b>Imprimer les copies</div></div></div>`;

export default `<div class="acc">
  <section class="section hero">
    <div class="wrap hero-grid">
      <div class="hero-copy">
        <div class="hero-badge"><span class="pill">Écoles</span><span>Une démarche commune, <b>dans chaque classe</b></span></div>
        <h1 class="h-display">L'école inclusive, <em>outillée</em> pour toute l'équipe</h1>
        <p class="llede">Une même démarche d'adaptation dans chaque classe, des élèves mieux accompagnés, une seule facture pour l'établissement.</p>
        <div class="hero-actions">
          <a class="lbtn lbtn-primary lbtn-lg" href="/ecoles/tarifs/#devis">Calculer mon devis ${FLECHE}</a>
          <a class="lbtn lbtn-ghost lbtn-lg" href="#contact">Prendre rendez-vous</a>
        </div>
        <div class="hero-reassure"><span>${COCHE} Hébergé en France</span><span>${COCHE} Conforme RGPD</span><span>${COCHE} Devis sous 48 h</span></div>
      </div>
      <div class="hero-demo">
        ${comparateur()}
        ${castorDe("ecoles", "castor-hero", 230)}
      </div>
    </div>
  </section>

  ${FAMILLES}

  <section class="section problem">
    <div class="wrap problem-grid">
      <div>
        <span class="eyebrow">Le constat</span>
        <h2 class="h-section" style="margin:16px 0 18px;">Les aménagements sont prévus. <span class="serif-em text-coral">Sur les supports, chacun les applique par ses propres moyens.</span></h2>
        <p class="llede">MyClassFlow les rend homogènes d'une classe à l'autre. Sans outil commun, chaque enseignant réinvente ses adaptations et l'équipe perd la vue d'ensemble.</p>
      </div>
      <div class="pain-list">
        ${douleur("lignes", "Hétérogène", "D'une classe à l'autre, chacun adapte à sa manière.")}
        ${douleur("alerte", "Dispersé", "Chacun refait ses documents dans ses propres fichiers, avec ses propres outils.")}
        ${douleur("horloge", "Épuisant", "Adapter chaque support à la main prend des heures chaque semaine.")}
      </div>
    </div>
  </section>

  <section class="section who" style="background:linear-gradient(180deg,var(--paper),var(--paper-2))">
    <div class="wrap">
      <div class="sec-head center">
        <span class="eyebrow center">Ce que votre école obtient</span>
        <h2 class="h-section">Une équipe outillée, des élèves mieux accompagnés</h2>
        <p class="llede">Tous les <a class="lien-fiche" href="/programmes/">programmes officiels</a>, de la maternelle au lycée, suivis chaque mois au Journal officiel.</p>
      </div>
      <div class="who-grid quatre">
        ${benefice("equipe", "Toute l'équipe équipée", "Chaque enseignant adapte ses supports en quelques secondes.")}
        ${benefice("facture", "Une facture unique", "Au nom de l'établissement, pour tous les enseignants.")}
        ${benefice("cible", "Des adaptations homogènes", "Les mêmes critères pédagogiques pour toute l'équipe.")}
        ${benefice("diplome", "Une prise en main accompagnée", "Nous présentons MyClassFlow à votre équipe.")}
      </div>
    </div>
  </section>

  <section class="section who" id="pour-qui">
    <div class="wrap">
      <div class="sec-head center">
        <span class="eyebrow center">Pour qui</span>
        <h2 class="h-section">Au service de l'école inclusive</h2>
        <p class="llede">De la salle de classe à l'institution, MyClassFlow accompagne tous ceux qui font vivre l'inclusion au quotidien.</p>
      </div>
      <div class="who-grid">
        ${persona(EXTRAIT_PROF, "Professeurs des écoles", "Cycles 2 et 3. Un gain de temps concret chaque semaine et des supports adaptés sans expertise préalable — pour enseigner à toute la classe, vraiment.", "Gain de temps au quotidien")}
        ${persona(EXTRAIT_ECOLE, "Écoles &amp; réseaux inclusifs", "Une démarche d'adaptation homogène et outillée sur tout l'établissement, et des pratiques partagées entre collègues.", "Une politique inclusive concrète")}
        ${persona(EXTRAIT_FORMATION, "Instituts de formation &amp; rectorats", "Un appui à la formation des enseignants (INSPÉ) et à la mission d'inclusion&nbsp;: un outil aligné sur le cadre de l'école inclusive, pour passer de la théorie à la pratique en classe.", "Aligné sur la mission d'inclusion")}
      </div>
    </div>
  </section>

  <section class="section apercu" id="tarifs" style="padding-top:0">
    <div class="wrap">
      <div class="offer">
        <span class="badge vert">Pour toute l'équipe</span>
        <div class="price" style="margin-top:10px">Dès 9,99 € <small>TTC / enseignant / mois</small></div>
        <div class="fine" style="min-height:0">Dès 5 enseignants, le prix baisse pour chacun.</div>
        <a class="btn" href="/ecoles/tarifs/#devis">Calculer mon devis</a>
      </div>
    </div>
  </section>

  <section class="section who" aria-labelledby="edt-college" style="padding-top:0">
    <div class="wrap">
      <div class="sec-head center"><h2 class="h-section" id="edt-college">Vous dirigez un collège ?</h2>
        <p class="llede">MyClassFlow calcule aussi l’emploi du temps de votre collège : vous saisissez horaires, classes, enseignants, cours et règles, puis vous l’ajustez à la main. Essai d’un mois, ouvert par notre équipe.</p></div>
      <p class="centre"><a class="lien-suite" href="/ecoles/emploi-du-temps/">Découvrir l’emploi du temps →</a></p>
    </div>
  </section>

  <section class="section who" aria-labelledby="ressources-enseignants">
    <div class="wrap">
      <div class="sec-head center"><span class="eyebrow center">Pour vos enseignants</span><h2 class="h-section" id="ressources-enseignants">Des ressources à découvrir</h2></div>
      <p class="centre"><a class="lien-suite" href="/enseignants/fonctionnalites/adaptation-des-supports/">Adaptation des supports →</a> · <a class="lien-suite" href="/enseignants/fonctionnalites/fiches-eleves/">Fiches élèves →</a> · <a class="lien-suite" href="/enseignants/fonctionnalites/">Toutes les fonctionnalités →</a></p>
    </div>
  </section>

  ${confiance([HEBERGE, RGPD, carteConfiance("equipe", "Conçu avec des enseignants",
    "Chaque fonctionnalité est imaginée et testée avec des professeurs des écoles. L'outil suit les pratiques réelles des équipes.")],
  { texte: "Les informations sur les élèves doivent être protégées. MyClassFlow est conçu pour cela, dès le premier jour.",
    note: "MyClassFlow évolue avec les retours des enseignants et des directions qui l'utilisent." })}


  ${EQUIPE}

  <section class="section final" id="contact">
    <div class="wrap final-grid">
      <div>
        <span class="eyebrow center" style="color:var(--coral-300)">Prendre rendez-vous</span>
        <h2 style="margin-top:16px;">Équipez votre équipe dès cette année</h2>
        <p class="llede">Calculez votre devis en ligne, ou écrivez-nous : nous vous présentons MyClassFlow et répondons à vos questions sur les données et le déploiement.</p>
        <ul class="final-points">
          <li>${COCHE} Devis envoyé sous 48 h</li>
          <li>${COCHE} Une seule facture, au nom de l'établissement</li>
          <li>${COCHE} Présentation de MyClassFlow à votre équipe</li>
        </ul>
        <a class="lbtn lbtn-primary lbtn-lg" href="/ecoles/tarifs/#devis">Recevoir mon devis ${FLECHE}</a>
      </div>
      <div>
        ${formulaireContact({ titre: "Parlons de votre établissement", sous: "Réponse sous 48&nbsp;h ouvrées.", message: "Vos disponibilités pour un rendez-vous, vos questions…" })}
      </div>
    </div>
  </section>
</div>`;
