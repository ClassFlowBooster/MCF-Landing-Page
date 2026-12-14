// Morceaux de HTML partagés par plusieurs pages.
import { economieParrainage, euros } from "../../assets/js/tarifs.js";

/** Sélecteur de durée (deux pastilles) et bascule Par mois / Par an. */
export function controles(engagement, sousEngagement, sousSans) {
  return `<div class="controls">
    <div class="dur" role="group" aria-label="Durée d'engagement">
      <button type="button" class="on" aria-pressed="true" data-v="eng"><span class="best">★ Meilleur prix</span>${engagement}<span class="sub">${sousEngagement}</span></button>
      <button type="button" aria-pressed="false" data-v="0">Sans engagement<span class="sub">${sousSans}</span></button>
    </div>
    <div class="seg" role="group" aria-label="Période d'affichage des prix"><button type="button" class="on" aria-pressed="true" data-v="m">Par mois</button><button type="button" aria-pressed="false" data-v="a">Par an</button></div>
  </div>`;
}

// Économie avec le lien de parrainage pendant l'offre de Noël (MCF-App#557), sous le prix d'une carte
// payante : cachée, montrée du 15/12/2026 au 6/1/2027 par assets/js/offre-noel.js. Montants de tarifs.js.
export function economieNoel(type) {
  const e = economieParrainage(type);
  const periode = type === "enseignant" ? "la 1<sup>re</sup> année" : "sur 6 mois";
  return `<div class="eco" data-offre-noel hidden><strong>Jusqu’à ${e.avec} € économisés ${periode} avec le lien de parrainage d’un inscrit</strong>Avec engagement : ${euros(e.remise)} de remise, plus le 1<sup>er</sup> mois offert (${euros(e.moisOffert)}) jusqu’au 6 janvier. Sans engagement : ${e.sans} € économisés.</div>`;
}
