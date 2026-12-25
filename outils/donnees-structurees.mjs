// Données structurées (JSON-LD, schema.org) lues par les moteurs de recherche.
// Les prix viennent de assets/js/tarifs.js : seulement ceux affichés sur la page.
import { offreEnseignant, offreAdapter, PLANCHER_ECOLE } from "../assets/js/tarifs.js";
import { QUESTIONS_PARENTS } from "./corps/accueil-parents.mjs";
import { FICHES } from "./corps/fiches/index.mjs";
import { adresseFiche, arianeFiche, ARIANE_FONCTIONNALITES } from "./corps/fiche.mjs";
import { EVENEMENTS } from "./corps/evenements.mjs";
import { MODELE } from "./programmes/donnees.mjs";
import { titreMatiere } from "./corps/programmes.mjs";

export const SITE = "https://myclassflow.fr";

// Fondateurs, présentés dans la section Équipe des accueils (outils/corps/sections.mjs).
const FONDATEURS = [
  { "@type": "Person", "@id": `${SITE}/#joseph-solier`, name: "Joseph Solier", url: `${SITE}/enseignants/#equipe`, jobTitle: "Ingénieur en cybersécurité" },
  { "@type": "Person", "@id": `${SITE}/#benoist-de-montgrand`, name: "Benoist de Montgrand", url: `${SITE}/enseignants/#equipe`, jobTitle: "Expert en intelligence artificielle" },
];

// Description reprise de llms.txt : elle distingue MyClassFlow des produits au nom voisin.
const DESCRIPTION = "MyClassFlow est une application pour les enseignants, les écoles et les familles. Elle adapte les exercices et les leçons selon les critères pédagogiques cochés pour chaque élève et réunit la gestion de classe : fiches de préparation, cahier journal, emploi du temps, fiches élèves et tâches.";

const ORGANISATION = {
  "@type": "Organization",
  "@id": `${SITE}/#organisation`,
  name: "MyClassFlow",
  url: `${SITE}/`,
  logo: `${SITE}/assets/img/apple-touch-icon.png`,
  description: DESCRIPTION,
  founder: FONDATEURS,
  // Fiche Google Business Profile : relie l'organisation à sa fiche (panneau de marque).
  sameAs: ["https://maps.google.com/?cid=7891755452802418178"],
};

const SITE_WEB = { "@type": "WebSite", "@id": `${SITE}/#site`, name: "MyClassFlow", url: `${SITE}/`, inLanguage: "fr-FR", description: DESCRIPTION, publisher: { "@id": ORGANISATION["@id"] } };

const AUTEURS_FICHES = FONDATEURS;

const articleFiche = (f) => ({
  "@type": "Article",
  headline: f.h1,
  image: `${SITE}/assets/img/${f.carte.fichier}`,
  author: AUTEURS_FICHES,
  publisher: { "@id": ORGANISATION["@id"] },
  datePublished: f.datePublication,
  dateModified: f.dateModification,
});

const prix = (v) => v.toFixed(2);
const offre = (name, price, description) => ({ "@type": "Offer", name, price: prix(price), priceCurrency: "EUR", ...(description ? { description } : {}) });

const application = (name, url, offers) => ({
  "@type": "SoftwareApplication",
  name,
  url,
  applicationCategory: "EducationalApplication",
  operatingSystem: "Web, Windows, macOS, Android, iOS",
  inLanguage: "fr",
  publisher: { "@id": ORGANISATION["@id"] },
  ...(offers.length ? { offers } : {}),
});

const OFFRES_ENSEIGNANT = [
  offre("Gratuit", 0, "Gestion de classe et 3 adaptations offertes."),
  offre("Abonnement enseignant", offreEnseignant(false).prix, "Par mois, TTC, sans engagement."),
  offre("Abonnement enseignant avec engagement d'un an", offreEnseignant(true).prix, offreEnseignant(true).renvoi),
];

// Seul le prix plancher (« dès 9,99 € ») est affiché en toutes lettres sur les pages
// Écoles : le plein tarif n'apparaît que dans le calculateur.
const OFFRE_ECOLE = {
  "@type": "AggregateOffer",
  name: "Abonnement établissement",
  lowPrice: prix(PLANCHER_ECOLE),
  priceCurrency: "EUR",
  description: "Par enseignant et par mois, TTC : le prix baisse dès 5 enseignants.",
};

const OFFRES_FAMILLE = [
  offre("Essai gratuit", 0, "3 adaptations, sans carte bancaire."),
  ...["essentiel", "illimite"].flatMap((f) => {
    const nom = f === "essentiel" ? "Essentiel" : "Illimité";
    return [
      offre(nom, offreAdapter(f, false).prix, "Par mois, TTC, sans engagement, pour tous les enfants du foyer."),
      offre(`${nom} avec engagement de 6 mois`, offreAdapter(f, true).prix, offreAdapter(f, true).renvoi),
    ];
  }),
];

const APP = (offers) => ({ "@id": `${SITE}/#application`, ...application("MyClassFlow", "https://app.myclassflow.fr", offers), description: DESCRIPTION });
// Fiche d'un outil gratuit : seule l'offre gratuite y est affichée. Une fiche
// d'outil de l'abonnement ne montre aucun prix (lien vers les tarifs) : pas d'offre.
const appFiche = (f) => APP(f.k === "free" ? [OFFRES_ENSEIGNANT[0]] : []);
const FAMILLE = application("MyClassFlow Famille", "https://app.myclassflow.fr/famille/", OFFRES_FAMILLE);

// Texte brut d'une réponse : sans balises ni entités.
const brut = (html) => html.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

const faq = (questions) => ({
  "@type": "FAQPage",
  mainEntity: questions.map(([q, r]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: brut(r) } })),
});

// Fil d'Ariane : le dernier élément est la page même (sans lien à l'écran).
const ariane = (elements, chemin) => ({
  "@type": "BreadcrumbList",
  itemListElement: elements.map(([name, href], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE}${href ?? chemin}` })),
});

const evenementStructure = (evenement) => ({
  "@type": "Event",
  name: evenement.nom,
  startDate: "2026-11-14T09:00:00+01:00",
  endDate: "2026-11-14T14:00:00+01:00",
  eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
  eventStatus: "https://schema.org/EventScheduled",
  location: {
    "@type": "Place",
    name: evenement.lieu,
    address: {
      "@type": "PostalAddress",
      streetAddress: "28 boulevard Gambetta",
      postalCode: "94130",
      addressLocality: "Nogent-sur-Marne",
      addressCountry: "FR",
    },
  },
});

// Rubrique Programmes officiels (#71) : fil d'Ariane partout, ressource éducative sur les pages matière.
const ARIANE_PROGRAMMES = [["Enseignants", "/enseignants/"], ["Programmes officiels", "/programmes/"]];
const ressourceProgramme = (n, m) => {
  const p = m.actuel ?? m.suivant;
  return {
    "@type": "LearningResource",
    name: titreMatiere(n, m),
    inLanguage: "fr-FR",
    educationalLevel: n.nom,
    about: m.libelle,
    learningResourceType: "Programme scolaire",
    isBasedOn: { "@type": "CreativeWork", name: p.texte, url: p.url },
    license: "https://www.etalab.gouv.fr/licence-ouverte-open-licence/",
    publisher: { "@id": ORGANISATION["@id"] },
  };
};
const PROGRAMMES = {
  "/programmes/": [ariane([["Enseignants", "/enseignants/"], ["Programmes officiels", null]], "/programmes/")],
  ...Object.fromEntries(MODELE.niveaux.flatMap((n) => [
    [n.chemin, [ariane([...ARIANE_PROGRAMMES, [n.nom, null]], n.chemin)]],
    ...n.matieres.map((m) => [m.chemin, [ariane([...ARIANE_PROGRAMMES, [n.nom, n.chemin], [m.libelle, null]], m.chemin), ressourceProgramme(n, m)]]),
  ])),
};

const PAR_PAGE = {
  // L'accueil n'affiche aucun prix, seulement des outils « Gratuit » : l'offre gratuite seule.
  "/": [ORGANISATION, SITE_WEB, APP([OFFRES_ENSEIGNANT[0]])],
  "/enseignants/": [APP(OFFRES_ENSEIGNANT)],
  "/enseignants/tarifs/": [APP(OFFRES_ENSEIGNANT)],
  "/ecoles/": [APP([OFFRE_ECOLE])],
  "/ecoles/tarifs/": [APP([OFFRE_ECOLE])],
  "/parents-enfants/": [FAMILLE, faq(QUESTIONS_PARENTS)],
  "/parents-enfants/tarifs/": [FAMILLE],
  "/enseignants/fonctionnalites/": [ariane(ARIANE_FONCTIONNALITES, "/enseignants/fonctionnalites/")],
  "/evenements/forum-avenirs-2026/": [evenementStructure(EVENEMENTS.find((evenement) => evenement.slug === "forum-avenirs-2026"))],
  ...Object.fromEntries(FICHES.map((f) => [adresseFiche(f), [ariane(arianeFiche(f), adresseFiche(f)), articleFiche(f), appFiche(f), faq(f.questions)]])),
  ...PROGRAMMES,
};

/** Balise <script type="application/ld+json"> de la page, ou "" si elle n'en a pas. */
export function donneesStructurees(chemin) {
  const objets = PAR_PAGE[chemin];
  if (!objets) return "";
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": objets }).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">${json}</script>\n`;
}
