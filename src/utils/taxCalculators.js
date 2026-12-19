import { TAX_CONFIG } from '../config/taxConfig.js';

export function parseStrictNonNegative(raw) {
  const cleaned = String(raw ?? '').replace(/,/g, '').trim();
  if (cleaned === '') {
    return { valid: false, value: 0, reason: '此欄位不可空白，請輸入 0 或正數。' };
  }
  if (cleaned === '-' || cleaned === '.') {
    return { valid: false, value: 0, reason: '請輸入有效數字。' };
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num)) {
    return { valid: false, value: 0, reason: '請輸入有效數字。' };
  }
  if (num < 0) {
    return { valid: false, value: num, reason: '金額／數值不可為負數。' };
  }
  return { valid: true, value: num, reason: '' };
}

export function formatThousandsInput(raw) {
  if (raw === '' || raw === null || raw === undefined) return '';
  const str = String(raw).replace(/,/g, '').trim();
  if (!str) return '';
  if (str === '-') return '-';
  const isNeg = str.startsWith('-');
  const body = isNeg ? str.slice(1) : str;
  const [intPart, decPart] = body.split('.');
  const formattedInt = (intPart || '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${isNeg ? '-' : ''}${formattedInt}${decPart !== undefined ? `.${decPart}` : ''}`;
}

export function fmtMoney(num) {
  if (!Number.isFinite(num)) return '—';
  return `${Math.round(num).toLocaleString('zh-TW')} 元`;
}

export function diffDays(dueDateStr, actualDateStr) {
  if (!dueDateStr || !actualDateStr) return 0;
  const d1 = new Date(`${dueDateStr}T00:00:00`);
  const d2 = new Date(`${actualDateStr}T00:00:00`);
  if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return 0;
  const ms = d2.getTime() - d1.getTime();
  return Math.max(0, Math.floor(ms / (1000 * 60 * 60 * 24)));
}

export function calcProgressiveTax(amount, brackets) {
  const safe = Math.max(0, amount);
  for (const b of brackets) {
    if (safe <= b.limit) {
      return Math.max(0, safe * b.rate - b.deduction);
    }
  }
  return 0;
}

export function applyNewTownReduction({
  baseTax = 0,
  enabled = false,
  completionYearIndex = 1,
}) {
  if (!enabled) {
    return {
      finalTax: baseTax,
      reductionRate: 0,
      reductionAmount: 0,
      label: '',
    };
  }
  const yr = Math.max(1, Math.min(6, Math.round(Number(completionYearIndex) || 1)));
  const ratesByYear = TAX_CONFIG.newTownReduction?.ratesByYear || {
    1: 1.0,
    2: 0.8,
    3: 0.6,
    4: 0.4,
    5: 0.2,
  };
  const reductionRate = ratesByYear[yr] ?? 0;
  const reductionAmount = baseTax * reductionRate;
  const finalTax = Math.max(0, baseTax - reductionAmount);
  const label =
    reductionRate > 0
      ? `新市鎮條例第 ${yr} 年減免 ${(reductionRate * 100).toFixed(0)}%（減徵 ${fmtMoney(reductionAmount)}）`
      : '新市鎮條例第 6 年起已無減免';

  return { finalTax, reductionRate, reductionAmount, label };
}

export function calcLandValueTaxCore({
  currentValue,
  prevValue,
  isInherited = false,
  inheritedBaseValue = 0,
  mode,
  longHoldYears,
  isRebuy,
  rebuyBuyValue,
}) {
  const effectivePrev = isInherited ? inheritedBaseValue : prevValue;
  const rawGain = currentValue - effectivePrev;
  const gain = Math.max(0, rawGain);

  let reductionRatio = 0;
  if (mode === 'general') {
    if (longHoldYears >= 30) reductionRatio = 0.4;
    else if (longHoldYears >= 20) reductionRatio = 0.3;
    else if (longHoldYears >= 10) reductionRatio = 0.2;
  }

  const adjustedGain = Math.max(0, gain * (1 - reductionRatio));
  let tax = 0;
  let formula = '';

  if (mode === 'onceLife10' || mode === 'oneHouse10') {
    tax = adjustedGain * TAX_CONFIG.landValueTax.selfUseRate;
    formula = `${fmtMoney(adjustedGain)} × 10% = ${fmtMoney(tax)}`;
  } else {
    const base = Math.max(1, effectivePrev);
    const multiple = adjustedGain / base;
    let tier = TAX_CONFIG.landValueTax.generalBrackets[0];
    if (multiple > 2) tier = TAX_CONFIG.landValueTax.generalBrackets[2];
    else if (multiple > 1) tier = TAX_CONFIG.landValueTax.generalBrackets[1];
    const deduction = effectivePrev * tier.deductionFactor;
    tax = Math.max(0, adjustedGain * tier.rate - deduction);
    formula = `(${fmtMoney(adjustedGain)} × ${(tier.rate * 100).toFixed(0)}%) - (${fmtMoney(effectivePrev)} × ${tier.deductionFactor}) = ${fmtMoney(tax)}`;
  }

  let refundEstimate = 0;
  if (isRebuy) {
    const diff = Math.max(0, rebuyBuyValue - (currentValue - tax));
    refundEstimate = Math.min(tax, diff);
  }

  return {
    effectivePrev,
    rawGain,
    gain,
    reductionRatio,
    tax,
    refundEstimate,
    netTax: Math.max(0, tax - refundEstimate),
    formula,
  };
}

export function calcLandTax({ landMode, landValue, startingUnit, landSelfYears }) {
  const vTv = parseStrictNonNegative(landValue);
  const vBase =
    landMode === 'progressive'
      ? parseStrictNonNegative(startingUnit)
      : { valid: true, value: 1000000 };
  const vYears =
    landMode === 'selfUse'
      ? parseStrictNonNegative(landSelfYears)
      : { valid: true, value: 0 };

  const errors = [vTv, vBase, vYears].filter((x) => !x.valid).map((x) => x.reason);
  if (errors.length) return { errors };

  const tv = vTv.value;
  if (landMode === 'selfUse') {
    const tax = tv * TAX_CONFIG.landTax.selfUseRate;
    return {
      errors: [],
      tax,
      formula: `${fmtMoney(tv)} × 2‰ (0.002) = ${fmtMoney(tax)}`,
      note: `自用住宅設籍年數：${vYears.value} 年；${TAX_CONFIG.landTax.nationalSelfUseNotice}`,
    };
  }
  if (landMode === 'industry') {
    const tax = tv * TAX_CONFIG.landTax.industryRate;
    return {
      errors: [],
      tax,
      formula: `${fmtMoney(tv)} × 10‰ (0.01) = ${fmtMoney(tax)}`,
      note: TAX_CONFIG.landTax.nationalSelfUseNotice,
    };
  }
  if (landMode === 'publicReserve') {
    const tax = tv * TAX_CONFIG.landTax.publicReserveRate;
    return {
      errors: [],
      tax,
      formula: `${fmtMoney(tv)} × 6‰ (0.006) = ${fmtMoney(tax)}`,
      note: TAX_CONFIG.landTax.nationalSelfUseNotice,
    };
  }

  const base = Math.max(1, vBase.value);
  const mult = tv / base;
  const bracket =
    TAX_CONFIG.landTax.progressiveBrackets.find((b) => mult <= b.maxMultiple) ||
    TAX_CONFIG.landTax.progressiveBrackets[5];
  const deduction = base * bracket.deductionFactor;
  const tax = Math.max(0, tv * bracket.rate - deduction);

  return {
    errors: [],
    tax,
    formula: `倍數 ${mult.toFixed(2)}（${bracket.label}）：(${fmtMoney(tv)} × ${(bracket.rate * 100).toFixed(1)}%) - (${fmtMoney(base)} × ${bracket.deductionFactor}) = ${fmtMoney(tax)}`,
    note: TAX_CONFIG.landTax.nationalSelfUseNotice,
  };
}

export function calcHouseTax2({ houseMode, houseValue, houseCountyTier, nonSelfCount }) {
  const vHv = parseStrictNonNegative(houseValue);
  const vCnt =
    houseMode === 'nonSelfUse'
      ? parseStrictNonNegative(nonSelfCount)
      : { valid: true, value: 1 };
  const errors = [vHv, vCnt].filter((x) => !x.valid).map((x) => x.reason);
  if (errors.length) return { errors };

  let rate = TAX_CONFIG.houseTax2.singleSelfUseRate;
  let label = '單一自住 1.0%';
  if (houseMode === 'selfUse') {
    rate = TAX_CONFIG.houseTax2.selfUseRate;
    label = '自住 1.2%';
  } else if (houseMode === 'rentalOrPublic') {
    rate = TAX_CONFIG.houseTax2.rentalOrPublicRate;
    label = '出租申報／公益出租 1.5%';
  } else if (houseMode === 'commercial') {
    rate = TAX_CONFIG.houseTax2.commercialRate;
    label = '營業用 3.0%';
  } else if (houseMode === 'nonSelfUse') {
    const idx = Math.min(6, Math.max(0, Math.round(vCnt.value) - 1));
    const tiers =
      TAX_CONFIG.houseTax2.nonSelfUseTiers[houseCountyTier] ||
      TAX_CONFIG.houseTax2.nonSelfUseTiers.high;
    rate = tiers[idx];
    label = `非自住全國歸戶第 ${idx + 1} 級（${
      houseCountyTier === 'high' ? '六都／新竹級距' : '一般縣市級距'
    } ${(rate * 100).toFixed(1)}%）`;
  }

  const tax = vHv.value * rate;
  return {
    errors: [],
    tax,
    formula: `${fmtMoney(vHv.value)} × ${(rate * 100).toFixed(1)}%（${label}）= ${fmtMoney(tax)}`,
    note: TAX_CONFIG.houseTax2.notice,
  };
}

export function calcDeedTax({ deedValue, deedType }) {
  const vBase = parseStrictNonNegative(deedValue);
  if (!vBase.valid) return { errors: [vBase.reason] };
  const rate = TAX_CONFIG.deedTax.rates[deedType] ?? 0.06;
  const tax = vBase.value * rate;
  return {
    errors: [],
    tax,
    formula: `${fmtMoney(vBase.value)} × ${(rate * 100).toFixed(0)}% = ${fmtMoney(tax)}`,
  };
}

export function calcStampFee({ stampBaseValue, feeBaseValue }) {
  const vStamp = parseStrictNonNegative(stampBaseValue);
  const vFee = parseStrictNonNegative(feeBaseValue);
  const errors = [vStamp, vFee].filter((x) => !x.valid).map((x) => x.reason);
  if (errors.length) return { errors };

  const stamp = vStamp.value * TAX_CONFIG.stampAndFee.stampRate;
  const regFee = vFee.value * TAX_CONFIG.stampAndFee.regFeeRate;
  return {
    errors: [],
    total: stamp + regFee,
    stamp,
    regFee,
    formula: `印花稅 (${fmtMoney(vStamp.value)} × 0.1% = ${fmtMoney(stamp)}) + 登記規費 (${fmtMoney(vFee.value)} × 0.1% = ${fmtMoney(regFee)}) = ${fmtMoney(stamp + regFee)}`,
  };
}

export function calcLandValueTax({
  lvtCurrent,
  lvtPrev,
  isInherited,
  inheritedBaseValue,
  lvtMode,
  lvtYears,
  lvtRebuy,
  lvtRebuyValue,
}) {
  const vCur = parseStrictNonNegative(lvtCurrent);
  const vPrev = !isInherited
    ? parseStrictNonNegative(lvtPrev)
    : { valid: true, value: 0 };
  const vInheritBase = isInherited
    ? parseStrictNonNegative(inheritedBaseValue)
    : { valid: true, value: 0 };
  const vYears =
    lvtMode === 'general'
      ? parseStrictNonNegative(lvtYears)
      : { valid: true, value: 0 };
  const vRebuy = lvtRebuy
    ? parseStrictNonNegative(lvtRebuyValue)
    : { valid: true, value: 0 };

  const errors = [vCur, vPrev, vInheritBase, vYears, vRebuy]
    .filter((x) => !x.valid)
    .map((x) => x.reason);
  if (errors.length) return { errors };

  const core = calcLandValueTaxCore({
    currentValue: vCur.value,
    prevValue: vPrev.value,
    isInherited,
    inheritedBaseValue: vInheritBase.value,
    mode: lvtMode,
    longHoldYears: vYears.value,
    isRebuy: lvtRebuy,
    rebuyBuyValue: vRebuy.value,
  });

  return {
    errors: [],
    ...core,
    formula: `${isInherited ? `【繼承重算前次現值 ${fmtMoney(core.effectivePrev)}】` : ''}${core.formula}${
      lvtRebuy ? `；重購退稅估算 ${fmtMoney(core.refundEstimate)} → 實繳 ${fmtMoney(core.netTax)}` : ''
    }`,
    note: TAX_CONFIG.landValueTax.notice,
  };
}

export function calcIncomeTax144({
  acquireDate,
  salePrice,
  buyCost,
  transferExpense,
  holdingBracket,
  isResident,
  isPreSale,
  isInvoluntary,
  isSelfUse144,
  selfUseYears144,
  priorLossDeduction,
  rebuyRefund144,
  oldCalcMode,
  oldIncomeTaxRate,
}) {
  const vSale = parseStrictNonNegative(salePrice);
  const vCost = parseStrictNonNegative(buyCost);
  const vExp = parseStrictNonNegative(transferExpense);
  const vLoss = parseStrictNonNegative(priorLossDeduction);
  const vRefund = parseStrictNonNegative(rebuyRefund144);
  const vYears = isSelfUse144
    ? parseStrictNonNegative(selfUseYears144)
    : { valid: true, value: 0 };

  const errors = [vSale, vCost, vExp, vLoss, vRefund, vYears]
    .filter((x) => !x.valid)
    .map((x) => x.reason);
  if (errors.length) return { errors };

  const isNewSystem = String(acquireDate || '') >= TAX_CONFIG.incomeTax144.cutoffDate;
  const rawProfit = vSale.value - vCost.value - vExp.value;

  if (!isNewSystem) {
    const taxableHouseGain =
      oldCalcMode === 'deemed'
        ? Math.max(0, vSale.value * TAX_CONFIG.incomeTax144.oldHighValueRatio * 0.06)
        : Math.max(0, rawProfit);
    const rate = Number(oldIncomeTaxRate) || 0.2;
    const tax = taxableHouseGain * rate;
    return {
      errors: [],
      systemLabel: '舊制（104/12/31 前取得，併入綜所稅）',
      tax,
      formula:
        oldCalcMode === 'deemed'
          ? `高價房屋設算：${fmtMoney(vSale.value)} × 20% × 6% × ${(rate * 100).toFixed(0)}% = ${fmtMoney(tax)}`
          : `核實所得：${fmtMoney(taxableHouseGain)} × ${(rate * 100).toFixed(0)}% = ${fmtMoney(tax)}`,
      note: TAX_CONFIG.incomeTax144.notice,
    };
  }

  const netProfit = Math.max(0, rawProfit - vLoss.value);
  let tax = 0;
  let formula = '';

  if (isResident && isSelfUse144 && !isPreSale) {
    const taxable = Math.max(0, netProfit - TAX_CONFIG.incomeTax144.newRates.selfUseExemption);
    tax = taxable * TAX_CONFIG.incomeTax144.newRates.selfUseRate;
    formula = `自住 400 萬免稅（設籍 ${vYears.value} 年）：(${fmtMoney(netProfit)} - 4,000,000 元) × 10% = ${fmtMoney(tax)}`;
  } else if (isInvoluntary) {
    const rate = TAX_CONFIG.incomeTax144.newRates.involuntaryTransfer;
    tax = netProfit * rate;
    formula = `非自願移轉（20%）：${fmtMoney(netProfit)} × 20% = ${fmtMoney(tax)}`;
  } else if (!isResident) {
    const rate =
      holdingBracket === 'within2'
        ? TAX_CONFIG.incomeTax144.newRates.nonResidentShort
        : TAX_CONFIG.incomeTax144.newRates.nonResidentLong;
    tax = netProfit * rate;
    formula = `非居住者：${fmtMoney(netProfit)} × ${(rate * 100).toFixed(0)}% = ${fmtMoney(tax)}`;
  } else {
    const rate = TAX_CONFIG.incomeTax144.newRates[holdingBracket] ?? 0.35;
    tax = netProfit * rate;
    formula = `${isPreSale ? '預售屋比照新制' : '一般新制'}：${fmtMoney(netProfit)} × ${(rate * 100).toFixed(0)}% = ${fmtMoney(tax)}`;
  }

  const finalTax = Math.max(0, tax - vRefund.value);
  return {
    errors: [],
    systemLabel: '新制（105/1/1 後取得，房地合一稅）',
    tax: finalTax,
    formula: `${formula}${
      vRefund.value > 0 ? ` - 重購退稅 ${fmtMoney(vRefund.value)} = ${fmtMoney(finalTax)}` : ''
    }`,
    note: TAX_CONFIG.incomeTax144.notice,
  };
}

export function calcSellSummary({
  summarySalePrice,
  summaryLvt,
  summaryIncomeTax,
  summaryBrokerRate,
  summaryMiscFee,
}) {
  const vPrice = parseStrictNonNegative(summarySalePrice);
  const vLvt = parseStrictNonNegative(summaryLvt);
  const vInc = parseStrictNonNegative(summaryIncomeTax);
  const vRate = parseStrictNonNegative(summaryBrokerRate);
  const vMisc = parseStrictNonNegative(summaryMiscFee);
  const errors = [vPrice, vLvt, vInc, vRate, vMisc]
    .filter((x) => !x.valid)
    .map((x) => x.reason);
  if (errors.length) return { errors };

  const brokerFee = vPrice.value * (vRate.value / 100);
  const totalCost = vLvt.value + vInc.value + brokerFee + vMisc.value;
  const netProceeds = vPrice.value - totalCost;
  return {
    errors: [],
    brokerFee,
    totalCost,
    netProceeds,
    formula: [
      `仲介服務費 = ${fmtMoney(vPrice.value)} × ${vRate.value}% = ${fmtMoney(brokerFee)}`,
      `總成本 = 土增 ${fmtMoney(vLvt.value)} + 房地合一/舊制 ${fmtMoney(vInc.value)} + 仲介 ${fmtMoney(brokerFee)} + 代書/雜項 ${fmtMoney(vMisc.value)} = ${fmtMoney(totalCost)}`,
      `預估實拿金額 = ${fmtMoney(vPrice.value)} - ${fmtMoney(totalCost)} = ${fmtMoney(netProceeds)}`,
    ].join('\n'),
  };
}

export function calcGiftTax({ giftDate, giftAmount, giftDeduction }) {
  const vAmt = parseStrictNonNegative(giftAmount);
  const vDed = parseStrictNonNegative(giftDeduction);
  const errors = [vAmt, vDed].filter((x) => !x.valid).map((x) => x.reason);
  if (errors.length) return { errors };

  const is2027 = String(giftDate || '') >= TAX_CONFIG.giftTax.newEffectiveDate;
  const ex2026 = TAX_CONFIG.giftTax.exemption2026;
  const ex2027 = TAX_CONFIG.giftTax.exemption2027;
  const taxable2026 = Math.max(0, vAmt.value - ex2026 - vDed.value);
  const taxable2027 = Math.max(0, vAmt.value - ex2027 - vDed.value);
  const tax2026 = calcProgressiveTax(taxable2026, TAX_CONFIG.giftTax.brackets);
  const tax2027 = calcProgressiveTax(taxable2027, TAX_CONFIG.giftTax.brackets);

  const activeEx = is2027 ? ex2027 : ex2026;
  const activeTaxable = is2027 ? taxable2027 : taxable2026;
  const activeTax = is2027 ? tax2027 : tax2026;

  return {
    errors: [],
    is2027,
    activeTax,
    tax2026,
    tax2027,
    diff: tax2026 - tax2027,
    formula: `適用免稅額：${fmtMoney(activeEx)}\n課稅贈與淨額 = ${fmtMoney(vAmt.value)} - ${fmtMoney(activeEx)} - ${fmtMoney(vDed.value)} = ${fmtMoney(activeTaxable)}\n累進稅額 = ${fmtMoney(activeTax)}`,
  };
}

export function calcEstateTax({
  estateDate,
  estateAmount,
  giftToSpouse2Y,
  giftToHeirs2Y,
  // 缺陷 3 修正：剩餘財產差額分配扣除額改由使用者自行填申報金額，
  // 預設 0，不再自動假設遺產一半（舊參數 spouseOwnProperty 已停用）。
  spouseRemainderClaim = '0',
  // 喪葬費：預設法定扣除額 138 萬，可填實際申報金額，上限 138 萬。
  funeralExpense,
  hasSpouse,
  descendantCount,
  parentCount,
  otherEstateDeduction,
}) {
  const vAmt = parseStrictNonNegative(estateAmount);
  const vSpouse2Y = parseStrictNonNegative(giftToSpouse2Y);
  const vHeirs2Y = parseStrictNonNegative(giftToHeirs2Y);
  const vRemainderClaim = hasSpouse
    ? parseStrictNonNegative(spouseRemainderClaim)
    : { valid: true, value: 0 };
  const vFuneral =
    funeralExpense === undefined || funeralExpense === null || funeralExpense === ''
      ? { valid: true, value: TAX_CONFIG.estateTax.funeralDeduction }
      : parseStrictNonNegative(funeralExpense);
  const vDesc = parseStrictNonNegative(descendantCount);
  const vParent = parseStrictNonNegative(parentCount);
  const vOther = parseStrictNonNegative(otherEstateDeduction);

  const errors = [vAmt, vSpouse2Y, vHeirs2Y, vRemainderClaim, vFuneral, vDesc, vParent, vOther]
    .filter((x) => !x.valid)
    .map((x) => x.reason);
  if (errors.length) return { errors };

  const is2027 = String(estateDate || '') >= TAX_CONFIG.estateTax.newExemptionEffectiveDate;
  const isTwoYearNewLaw =
    String(estateDate || '') >= TAX_CONFIG.estateTax.twoYearGiftLawEffectiveDate;

  const total2YGift = vSpouse2Y.value + vHeirs2Y.value;
  const grossEstate = vAmt.value + total2YGift;

  const spouseRemainderDeduction = hasSpouse ? vRemainderClaim.value : 0;

  const spouseDed = hasSpouse ? TAX_CONFIG.estateTax.spouseDeduction : 0;
  const descDed = vDesc.value * TAX_CONFIG.estateTax.linealDescendantDeductionPerPerson;
  const parentDed = vParent.value * TAX_CONFIG.estateTax.parentDeductionPerPerson;
  const funeralDed = Math.min(vFuneral.value, TAX_CONFIG.estateTax.funeralDeduction);
  const totalDed =
    spouseDed + descDed + parentDed + funeralDed + spouseRemainderDeduction + vOther.value;

  const ex2026 = TAX_CONFIG.estateTax.exemption2026;
  const ex2027 = TAX_CONFIG.estateTax.exemption2027;
  const taxable2026 = Math.max(0, grossEstate - ex2026 - totalDed);
  const taxable2027 = Math.max(0, grossEstate - ex2027 - totalDed);
  const tax2026 = calcProgressiveTax(taxable2026, TAX_CONFIG.estateTax.brackets);
  const tax2027 = calcProgressiveTax(taxable2027, TAX_CONFIG.estateTax.brackets);

  const activeEx = is2027 ? ex2027 : ex2026;
  const activeTaxable = is2027 ? taxable2027 : taxable2026;
  const activeTax = is2027 ? tax2027 : tax2026;

  const spouseShareTax = grossEstate > 0 ? activeTax * (vSpouse2Y.value / grossEstate) : 0;
  const heirsShareTax = grossEstate > 0 ? activeTax * (vHeirs2Y.value / grossEstate) : 0;

  return {
    errors: [],
    is2027,
    isTwoYearNewLaw,
    grossEstate,
    total2YGift,
    spouseRemainderDeduction,
    activeTax,
    tax2026,
    tax2027,
    diff: tax2026 - tax2027,
    spouseShareTax,
    heirsShareTax,
    formula: [
      `遺產總額 = 一般遺產 ${fmtMoney(vAmt.value)} + 死亡前2年內贈與(配偶 ${fmtMoney(vSpouse2Y.value)} + 繼承人 ${fmtMoney(vHeirs2Y.value)}) = ${fmtMoney(grossEstate)}`,
      `剩餘財產差額分配扣除額（自行申報，預設 0） = ${fmtMoney(spouseRemainderDeduction)}`,
      `喪葬費扣除額 = ${fmtMoney(funeralDed)}（上限 1,380,000 元）`,
      `扣除總額 = ${fmtMoney(totalDed)}；適用免稅額 = ${fmtMoney(activeEx)}`,
      `課稅遺產淨額 = ${fmtMoney(activeTaxable)} → 遺產稅額 = ${fmtMoney(activeTax)}`,
      total2YGift > 0
        ? `受贈人按比例負擔稅額（${isTwoYearNewLaw ? '2026/09/13 生效新法' : '參考估算'}）：配偶 ${fmtMoney(spouseShareTax)}、其他繼承人 ${fmtMoney(heirsShareTax)}`
        : '',
    ]
      .filter(Boolean)
      .join('\n'),
    note: TAX_CONFIG.estateTax.notice,
  };
}

export function calcFamilyCompare({
  compareDate,
  familyValue,
  familyPrevValue,
  familyBrokerRate,
}) {
  const vVal = parseStrictNonNegative(familyValue);
  const vPrev = parseStrictNonNegative(familyPrevValue);
  const vRate = parseStrictNonNegative(familyBrokerRate);
  const errors = [vVal, vPrev, vRate].filter((x) => !x.valid).map((x) => x.reason);
  if (errors.length) return { errors };

  const is2027 = String(compareDate || '') >= TAX_CONFIG.giftTax.newEffectiveDate;
  const giftEx = is2027 ? TAX_CONFIG.giftTax.exemption2027 : TAX_CONFIG.giftTax.exemption2026;
  const estateEx = is2027
    ? TAX_CONFIG.estateTax.exemption2027
    : TAX_CONFIG.estateTax.exemption2026;
  const regFee = vVal.value * TAX_CONFIG.stampAndFee.regFeeRate;

  const giftTaxable = Math.max(0, vVal.value - giftEx);
  const giftTax = calcProgressiveTax(giftTaxable, TAX_CONFIG.giftTax.brackets);
  const giftTotal = giftTax + regFee;

  const estateTaxable = Math.max(0, vVal.value - estateEx - TAX_CONFIG.estateTax.funeralDeduction);
  const estateTax = calcProgressiveTax(estateTaxable, TAX_CONFIG.estateTax.brackets);
  const estateTotal = estateTax + regFee;

  const deedTax = vVal.value * TAX_CONFIG.deedTax.rates.transfer;
  const lvt = calcLandValueTaxCore({
    currentValue: vVal.value,
    prevValue: vPrev.value,
    mode: 'general',
    longHoldYears: 0,
    isRebuy: false,
    rebuyBuyValue: 0,
  }).tax;
  const brokerFee = vVal.value * (vRate.value / 100);
  const saleTotal = deedTax + lvt + brokerFee;

  const formula = [
    `【贈與(${is2027 ? '2027制' : '2026制'})】課稅淨額 = ${fmtMoney(vVal.value)} - ${fmtMoney(giftEx)} = ${fmtMoney(giftTaxable)} → 贈與稅 ${fmtMoney(giftTax)} + 登記規費 ${fmtMoney(regFee)} = ${fmtMoney(giftTotal)}`,
    `【繼承(${is2027 ? '2027制' : '2026制'})】課稅淨額 = ${fmtMoney(vVal.value)} - ${fmtMoney(estateEx)} - 1,380,000 = ${fmtMoney(estateTaxable)} → 遺產稅 ${fmtMoney(estateTax)} + 登記規費 ${fmtMoney(regFee)} = ${fmtMoney(estateTotal)}`,
    `【買賣】契稅 ${fmtMoney(deedTax)} + 土增稅 ${fmtMoney(lvt)} + 仲介費 (${fmtMoney(vVal.value)} × ${vRate.value}% = ${fmtMoney(brokerFee)}) = ${fmtMoney(saleTotal)}`,
  ].join('\n');

  return {
    errors: [],
    is2027,
    giftTotal,
    estateTotal,
    saleTotal,
    deedTax,
    lvt,
    brokerFee,
    formula,
  };
}

export function calcRentalTax({ annualRent, isPublicLandlord, rentTaxRate }) {
  const vRent = parseStrictNonNegative(annualRent);
  const vRate = parseStrictNonNegative(rentTaxRate);
  const errors = [vRent, vRate].filter((x) => !x.valid).map((x) => x.reason);
  if (errors.length) return { errors };

  const effectiveRate = vRate.value / 100;
  if (isPublicLandlord) {
    const taxableRent = Math.max(
      0,
      vRent.value - TAX_CONFIG.rentalTax.publicLandlordExemptionPerUnit
    );
    const netIncomeRent =
      taxableRent * (1 - TAX_CONFIG.rentalTax.publicLandlordExpenseRatio);
    const tax = netIncomeRent * effectiveRate;
    return {
      errors: [],
      netIncomeRent,
      tax,
      formula: `公益出租人：(${fmtMoney(vRent.value)} - 180,000) × (1 - 60%) = ${fmtMoney(netIncomeRent)} × ${vRate.value}% = ${fmtMoney(tax)}`,
      note: TAX_CONFIG.rentalTax.notice,
    };
  }

  const netIncomeRent = vRent.value * (1 - TAX_CONFIG.rentalTax.standardExpenseRatio);
  const tax = netIncomeRent * effectiveRate;
  return {
    errors: [],
    netIncomeRent,
    tax,
    formula: `一般租賃（必要費用 43%）：${fmtMoney(vRent.value)} × (1 - 0.43) = ${fmtMoney(netIncomeRent)} × ${vRate.value}% = ${fmtMoney(tax)}`,
    note: TAX_CONFIG.rentalTax.notice,
  };
}

export function calcAppraisalFourMethods({
  costNew,
  elapsedYears,
  totalLifeYears,
  netIncome,
  capRate,
  compPrice,
  adjFactor,
  devTotalSales,
  devDirectCost,
  devIndirectCost,
  devInterestRate,
  devProfitRate,
}) {
  const vCn = parseStrictNonNegative(costNew);
  const vEy = parseStrictNonNegative(elapsedYears);
  const vLy = parseStrictNonNegative(totalLifeYears);
  const vNi = parseStrictNonNegative(netIncome);
  const vCp = parseStrictNonNegative(compPrice);
  const vTs = parseStrictNonNegative(devTotalSales);
  const vDc = parseStrictNonNegative(devDirectCost);
  const vIc = parseStrictNonNegative(devIndirectCost);

  const errors = [vCn, vEy, vLy, vNi, vCp, vTs, vDc, vIc]
    .filter((x) => !x.valid)
    .map((x) => x.reason);
  if (errors.length) return { errors };

  const life = Math.max(1, vLy.value);
  const depRatio = Math.min(1, vEy.value / life);
  const costValue = Math.max(0, vCn.value * (1 - depRatio));
  const cr = Number(capRate) || 0.025;
  const incomeValue = cr > 0 ? vNi.value / cr : 0;
  const compValue = vCp.value * (Number(adjFactor) || 1);
  const ir = Number(devInterestRate) || 0.04;
  const pr = Number(devProfitRate) || 0.15;
  const devLandValue = (vTs.value - vDc.value - vIc.value) / (1 + ir + pr);

  return {
    errors: [],
    costValue,
    incomeValue,
    compValue,
    devLandValue,
    formula: `成本 ${fmtMoney(costValue)}｜收益 ${fmtMoney(incomeValue)}｜比較 ${fmtMoney(compValue)}｜開發分析 ${fmtMoney(devLandValue)}`,
  };
}

export function calcLatePenalty({
  taxType,
  taxAmount,
  dueDate,
  filingDate,
  paymentDate,
  postalRate,
  autoAmend,
  bizTaxMode,
}) {
  const isNationalTax = ['incomeTax144', 'giftTax', 'estateTax', 'rentalTax'].includes(
    taxType
  );
  const safeTax = Math.max(0, Number(taxAmount) || 0);

  const filingLateDays = diffDays(dueDate, filingDate);
  const payLateDays = diffDays(dueDate, paymentDate);

  const steps =
    payLateDays >= TAX_CONFIG.latePenalty.surchargeStepDays
      ? Math.floor(payLateDays / TAX_CONFIG.latePenalty.surchargeStepDays)
      : 0;
  const surchargeRate = Math.min(
    TAX_CONFIG.latePenalty.surchargeMaxRate,
    steps * TAX_CONFIG.latePenalty.surchargeStepRate
  );
  const surcharge = autoAmend ? 0 : safeTax * surchargeRate;
  const enforcementWarning = payLateDays > TAX_CONFIG.latePenalty.enforcementDays;

  const interestDays = isNationalTax
    ? autoAmend
      ? payLateDays
      : Math.max(0, payLateDays - TAX_CONFIG.latePenalty.enforcementDays)
    : 0;
  const rateNum = Math.max(0, Number(postalRate) || 0) / 100;
  const interest =
    isNationalTax && interestDays > 0
      ? (safeTax + surcharge) * rateNum * (interestDays / 365)
      : 0;

  let filingPenaltyText = '本稅目無額外固定申報怠報金（以實務公告為準）。';
  let filingPenaltyAmount = 0;

  if (filingLateDays > 0 && !autoAmend) {
    if (taxType === 'incomeTax144') {
      const cfg = TAX_CONFIG.latePenalty.incomeTax144;
      filingPenaltyText = `房地合一未依限申報行為罰 ${fmtMoney(cfg.lateFilingMin)}～${fmtMoney(cfg.lateFilingMax)}；漏報 ${cfg.underReportMaxMultiple} 倍以下（最高 ${fmtMoney(safeTax * cfg.underReportMaxMultiple)}）；未申報 ${cfg.nonFilingMaxMultiple} 倍以下（最高 ${fmtMoney(safeTax * cfg.nonFilingMaxMultiple)}）。`;
      filingPenaltyAmount = cfg.lateFilingMin;
    } else if (taxType === 'estateTax' || taxType === 'giftTax') {
      const mult = TAX_CONFIG.latePenalty.estateAndGift.maxMultiple;
      filingPenaltyText = `${taxType === 'estateTax' ? '遺產稅' : '贈與稅'}未申報或漏報：處應納稅額 ${mult} 倍以下罰鍰（最高約 ${fmtMoney(safeTax * mult)}）。`;
    } else if (taxType === 'deedTax') {
      const cfg = TAX_CONFIG.latePenalty.deedTax;
      const dSteps = Math.floor(filingLateDays / cfg.stepDays);
      filingPenaltyAmount = Math.min(cfg.maxAmount, safeTax * (dSteps * cfg.stepRate));
      filingPenaltyText = `契稅逾期申報怠報金：每逾 ${cfg.stepDays} 日加 1%（最高 ${fmtMoney(cfg.maxAmount)}）→ 約 ${fmtMoney(filingPenaltyAmount)}。`;
    }
  }

  let bizPenalty = 0;
  let bizText = '';
  if (bizTaxMode === 'lateReturn') {
    const cfg = TAX_CONFIG.latePenalty.businessTax;
    const bDays = Math.min(cfg.lateReturnMaxDays, filingLateDays);
    const bSteps = Math.floor(bDays / cfg.lateReturnStepDays);
    bizPenalty = Math.min(
      cfg.lateReturnMax,
      Math.max(cfg.lateReturnMin, safeTax * (bSteps * cfg.lateReturnStepRate))
    );
    bizText = `營業稅滯報金（逾 30 日內每逾 2 日 1%，${fmtMoney(cfg.lateReturnMin)}～${fmtMoney(cfg.lateReturnMax)}）：約 ${fmtMoney(bizPenalty)}`;
  } else if (bizTaxMode === 'nonReturn') {
    const cfg = TAX_CONFIG.latePenalty.businessTax;
    bizPenalty = Math.min(
      cfg.nonReturnMax,
      Math.max(cfg.nonReturnMin, safeTax * cfg.nonReturnRate)
    );
    bizText = `營業稅怠報金（逾 30 日加 30%，${fmtMoney(cfg.nonReturnMin)}～${fmtMoney(cfg.nonReturnMax)}）：約 ${fmtMoney(bizPenalty)}`;
  }

  return {
    isNationalTax,
    filingLateDays,
    payLateDays,
    surchargeRate,
    surcharge,
    enforcementWarning,
    interestDays,
    interest,
    filingPenaltyText,
    filingPenaltyAmount,
    bizPenalty,
    bizText,
    totalExtra: surcharge + interest + filingPenaltyAmount + bizPenalty,
  };
}
