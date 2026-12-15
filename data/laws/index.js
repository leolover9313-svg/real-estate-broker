import * as generalMod from './civilGeneral.js';
import * as obligationsMod from './civilObligations.js';
import * as propertyMod from './civilProperty.js';
import * as familyMod from './civilFamily.js';
import * as successionMod from './civilSuccession.js';
import * as landMod from './landAct.js';
import * as landTaxMod from './landTaxAct.js';

const pickLaw = (mod, fallbackId, fallbackName) => {
  const candidate =
    mod.LAND_TAX_ACT ||
    mod.LAND_ACT ||
    mod.CIVIL_GENERAL ||
    mod.CIVIL_OBLIGATIONS ||
    mod.CIVIL_PROPERTY ||
    mod.CIVIL_FAMILY ||
    mod.CIVIL_SUCCESSION ||
    mod.landTaxAct ||
    mod.landAct ||
    mod.civilGeneral ||
    mod.civilObligations ||
    mod.civilProperty ||
    mod.civilFamily ||
    mod.civilSuccession ||
    mod.default ||
    Object.values(mod).find((v) => v && typeof v === 'object' && Array.isArray(v.articles));
  if (candidate) return candidate;
  return { id: fallbackId, name: fallbackName, articles: [] };
};

export const civilGeneral = pickLaw(generalMod, 'civil-general', '民法總則');
export const civilObligations = pickLaw(obligationsMod, 'civil-obligations', '民法債編');
export const civilProperty = pickLaw(propertyMod, 'civil-property', '民法物權');
export const civilFamily = pickLaw(familyMod, 'civil-family', '民法親屬');
export const civilSuccession = pickLaw(successionMod, 'civil-succession', '民法繼承');
export const landAct = pickLaw(landMod, 'land-act', '土地法');
export const landTaxAct = pickLaw(landTaxMod, 'land-tax-act', '土地稅法');

export const allLaws = [
  civilGeneral,
  civilObligations,
  civilProperty,
  civilFamily,
  civilSuccession,
  landAct,
  landTaxAct,
];
