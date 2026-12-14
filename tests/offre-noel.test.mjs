import { test } from "node:test";
import assert from "node:assert/strict";
import { estPeriodeOffre, joursRestants, forcage, actif, DEBUT, FIN } from "../assets/js/offre-noel.js";

// Instants donnés en UTC : la règle se lit à l'heure de Paris (UTC+1 en hiver).
const t = (iso) => new Date(iso);

test("offre de Noël du parrainage : du 15/12/2026 au 6/1/2027 inclus, une seule fois", () => {
  assert.equal(DEBUT, "2026-12-15");
  assert.equal(FIN, "2027-01-06");
  assert.equal(estPeriodeOffre(t("2026-12-14T12:00:00Z")), false);
  assert.equal(estPeriodeOffre(t("2026-12-15T12:00:00Z")), true);
  assert.equal(estPeriodeOffre(t("2026-12-31T12:00:00Z")), true);
  assert.equal(estPeriodeOffre(t("2027-01-06T12:00:00Z")), true);
  assert.equal(estPeriodeOffre(t("2027-01-07T12:00:00Z")), false);
  assert.equal(estPeriodeOffre(t("2027-12-20T12:00:00Z")), false);
});

test("bornes à l'heure de Paris, pas en UTC", () => {
  assert.equal(estPeriodeOffre(t("2026-12-14T22:59:00Z")), false); // 14/12 23h59 à Paris
  assert.equal(estPeriodeOffre(t("2026-12-14T23:00:00Z")), true); // 15/12 0h00 à Paris
  assert.equal(estPeriodeOffre(t("2027-01-06T22:59:00Z")), true); // 6/1 23h59 à Paris
  assert.equal(estPeriodeOffre(t("2027-01-06T23:00:00Z")), false); // 7/1 0h00 à Paris
});

test("jours restants, jour courant compris : 23 le 15/12, 1 le 6/1", () => {
  assert.equal(joursRestants(t("2026-12-15T08:00:00Z")), 23);
  assert.equal(joursRestants(t("2026-12-31T23:30:00Z")), 6); // 1/1 0h30 à Paris
  assert.equal(joursRestants(t("2027-01-06T20:00:00Z")), 1);
});

test("forçage pour l'aperçu : ?offre=1 allume, ?offre=0 éteint, sinon la date", () => {
  assert.equal(forcage("?offre=1"), true);
  assert.equal(forcage("?a=b&offre=0"), false);
  assert.equal(forcage("?offre=oui"), null);
  assert.equal(actif({ date: t("2027-06-15T12:00:00Z"), recherche: "?offre=1" }), true);
  assert.equal(actif({ date: t("2026-12-20T12:00:00Z"), recherche: "?offre=0" }), false);
  assert.equal(actif({ date: t("2026-12-20T12:00:00Z") }), true);
  assert.equal(actif({ date: t("2027-06-15T12:00:00Z"), memoire: "1" }), true);
});
