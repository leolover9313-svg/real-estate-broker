import { LAND_ACT } from './landAct.js';
import { LAND_TAX_ACT } from './landTaxAct.js';
import { HOUSE_TAX_ACT } from './houseTaxAct.js';
import { DEED_TAX_ACT } from './deedTaxAct.js';
import { CIVIL_GENERAL } from './civilGeneral.js';
import { CIVIL_OBLIGATIONS } from './civilObligations.js';
import { CIVIL_PROPERTY } from './civilProperty.js';
import { CIVIL_FAMILY } from './civilFamily.js';
import { CIVIL_SUCCESSION } from './civilSuccession.js';
import { BROKER_ACT } from './brokerAct.js';

export const allLaws = [
  LAND_ACT,
  LAND_TAX_ACT,
  HOUSE_TAX_ACT,
  DEED_TAX_ACT,
  CIVIL_GENERAL,
  CIVIL_OBLIGATIONS,
  CIVIL_PROPERTY,
  CIVIL_FAMILY,
  CIVIL_SUCCESSION,
  BROKER_ACT,
].filter(Boolean);

export {
  LAND_ACT,
  LAND_TAX_ACT,
  HOUSE_TAX_ACT,
  DEED_TAX_ACT,
  CIVIL_GENERAL,
  CIVIL_OBLIGATIONS,
  CIVIL_PROPERTY,
  CIVIL_FAMILY,
  CIVIL_SUCCESSION,
  BROKER_ACT,
};
