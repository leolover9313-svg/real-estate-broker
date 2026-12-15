import * as landMod from './landAct.js';
import * as landTaxMod from './landTaxAct.js';
import * as incomeTaxReMod from './incomeTaxRealEstateAct.js';
import * as equalizationMod from './equalizationAct.js';
import * as expropriationMod from './expropriationAct.js';
import * as regionalPlanMod from './regionalPlanAct.js';
import * as urbanPlanMod from './urbanPlanAct.js';
import * as nonUrbanControlMod from './nonUrbanControlRules.js';
import * as houseTaxMod from './houseTaxAct.js';
import * as deedTaxMod from './deedTaxAct.js';
import * as appraisalMod from './appraisalRules.js';
import * as generalMod from './civilGeneral.js';
import * as obligationsMod from './civilObligations.js';
import * as propertyMod from './civilProperty.js';
import * as familyMod from './civilFamily.js';
import * as successionMod from './civilSuccession.js';
import * as brokerMod from './brokerAct.js';
import * as fairTradeMod from './fairTradeAct.js';
import * as consumerProtMod from './consumerProtectionAct.js';
import * as condominiumMod from './condominiumAct.js';

const pickLaw = (mod) => {
  if (!mod) return null;
  const candidate =
    mod.LAND_ACT ||
    mod.LAND_TAX_ACT ||
    mod.INCOME_TAX_REAL_ESTATE_ACT ||
    mod.EQUALIZATION_ACT ||
    mod.EXPROPRIATION_ACT ||
    mod.REGIONAL_PLAN_ACT ||
    mod.URBAN_PLAN_ACT ||
    mod.NON_URBAN_CONTROL_RULES ||
    mod.HOUSE_TAX_ACT ||
    mod.DEED_TAX_ACT ||
    mod.APPRAISAL_RULES ||
    mod.CIVIL_GENERAL ||
    mod.CIVIL_OBLIGATIONS ||
    mod.CIVIL_PROPERTY ||
    mod.CIVIL_FAMILY ||
    mod.CIVIL_SUCCESSION ||
    mod.BROKER_ACT ||
    mod.FAIR_TRADE_ACT ||
    mod.CONSUMER_PROTECTION_ACT ||
    mod.CONDOMINIUM_ACT ||
    mod.landAct ||
    mod.landTaxAct ||
    mod.incomeTaxRealEstateAct ||
    mod.equalizationAct ||
    mod.expropriationAct ||
    mod.regionalPlanAct ||
    mod.urbanPlanAct ||
    mod.nonUrbanControlRules ||
    mod.houseTaxAct ||
    mod.deedTaxAct ||
    mod.appraisalRules ||
    mod.civilGeneral ||
    mod.civilObligations ||
    mod.civilProperty ||
    mod.civilFamily ||
    mod.civilSuccession ||
    mod.brokerAct ||
    mod.fairTradeAct ||
    mod.consumerProtectionAct ||
    mod.condominiumAct ||
    mod.default ||
    Object.values(mod).find(
      (v) => v && typeof v === 'object' && Array.isArray(v.articles)
    );
  return candidate || null;
};

export const LAND_ACT = pickLaw(landMod);
export const LAND_TAX_ACT = pickLaw(landTaxMod);
export const INCOME_TAX_REAL_ESTATE_ACT = pickLaw(incomeTaxReMod);
export const EQUALIZATION_ACT = pickLaw(equalizationMod);
export const EXPROPRIATION_ACT = pickLaw(expropriationMod);
export const REGIONAL_PLAN_ACT = pickLaw(regionalPlanMod);
export const URBAN_PLAN_ACT = pickLaw(urbanPlanMod);
export const NON_URBAN_CONTROL_RULES = pickLaw(nonUrbanControlMod);
export const HOUSE_TAX_ACT = pickLaw(houseTaxMod);
export const DEED_TAX_ACT = pickLaw(deedTaxMod);
export const APPRAISAL_RULES = pickLaw(appraisalMod);
export const CIVIL_GENERAL = pickLaw(generalMod);
export const CIVIL_OBLIGATIONS = pickLaw(obligationsMod);
export const CIVIL_PROPERTY = pickLaw(propertyMod);
export const CIVIL_FAMILY = pickLaw(familyMod);
export const CIVIL_SUCCESSION = pickLaw(successionMod);
export const BROKER_ACT = pickLaw(brokerMod);
export const FAIR_TRADE_ACT = pickLaw(fairTradeMod);
export const CONSUMER_PROTECTION_ACT = pickLaw(consumerProtMod);
export const CONDOMINIUM_ACT = pickLaw(condominiumMod);

export const allLaws = [
  LAND_ACT,
  LAND_TAX_ACT,
  INCOME_TAX_REAL_ESTATE_ACT,
  EQUALIZATION_ACT,
  EXPROPRIATION_ACT,
  REGIONAL_PLAN_ACT,
  URBAN_PLAN_ACT,
  NON_URBAN_CONTROL_RULES,
  HOUSE_TAX_ACT,
  DEED_TAX_ACT,
  APPRAISAL_RULES,
  CIVIL_GENERAL,
  CIVIL_OBLIGATIONS,
  CIVIL_PROPERTY,
  CIVIL_FAMILY,
  CIVIL_SUCCESSION,
  BROKER_ACT,
  FAIR_TRADE_ACT,
  CONSUMER_PROTECTION_ACT,
  CONDOMINIUM_ACT,
].filter(Boolean);
