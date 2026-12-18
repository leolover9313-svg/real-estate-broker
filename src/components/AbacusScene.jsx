import React, { useMemo, useState } from 'react';
import {
  Calculator,
  AlertTriangle,
  Calendar,
  Coins,
  Info,
  Home,
  ShoppingBag,
  BadgeDollarSign,
  Gift,
  Layers,
  Clock,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
} from 'lucide-react';

/**
 * 集中式稅率／免稅額／扣除額／逾期成本設定物件（每年依最新公告更新此處即可）
 */
const TAX_CONFIG = {
  effectiveYearLabel: '2026 年（民國 115 年）／2027 年（民國 116 年）新制基準',
  disclaimer: '僅供學習估算，以稅捐機關核定及最新法規為準',
  latePenalty: {
    surchargeStepDays: 3, // 每逾 3 日
    surchargeStepRate: 0.01, // 加徵 1%
    surchargeMaxRate: 0.1, // 最高 10%
    enforcementDays: 30, // 逾 30 日移送強制執行
    defaultPostalRatePercent: '1.725', // 郵政儲金一年期定存利率（可調參數）
    lawRef: '稅捐稽徵法第 20、48-1 條、所得稅法第 108-2 條、遺贈稅法第 44/45 條、契稅條例第 24 條、營業稅法第 49 條',
    incomeTax144: {
      lateFilingMin: 3000,
      lateFilingMax: 30000,
      underReportMaxMultiple: 2,
      nonFilingMaxMultiple: 3,
    },
    estateAndGift: {
      maxMultiple: 2,
    },
    deedTax: {
      stepDays: 3,
      stepRate: 0.01,
      maxAmount: 10000,
    },
    businessTax: {
      lateReturnMaxDays: 30,
      lateReturnStepDays: 2,
      lateReturnStepRate: 0.01,
      lateReturnMin: 1200,
      lateReturnMax: 12000,
      nonReturnRate: 0.3,
      nonReturnMin: 3000,
      nonReturnMax: 30000,
    },
  },
  landTax: {
    progressiveBrackets: [
      { maxMultiple: 1, rate: 0.01, deductionFactor: 0, label: '第 1 級（10‰）' },
      { maxMultiple: 6, rate: 0.015, deductionFactor: 0.005, label: '第 2 級（15‰）' },
      { maxMultiple: 11, rate: 0.025, deductionFactor: 0.065, label: '第 3 級（25‰）' },
      { maxMultiple: 16, rate: 0.035, deductionFactor: 0.175, label: '第 4 級（35‰）' },
      { maxMultiple: 21, rate: 0.045, deductionFactor: 0.335, label: '第 5 級（45‰）' },
      { maxMultiple: Infinity, rate: 0.055, deductionFactor: 0.545, label: '第 6 級（55‰）' },
    ],
    selfUseRate: 0.002,
    industryRate: 0.01,
    publicReserveRate: 0.006,
    lawRef: '土地稅法第 16、17、18、19 條',
  },
  houseTax2: {
    singleSelfUseRate: 0.01,
    selfUseRate: 0.012,
    commercialRate: 0.03,
    nonSelfUseTiers: {
      low: [0.02, 0.024, 0.028, 0.032, 0.036, 0.042, 0.048],
      high: [0.026, 0.032, 0.038, 0.044, 0.048, 0.048, 0.048],
    },
    lawRef: '房屋稅條例第 5 條（房屋稅 2.0）',
  },
  deedTax: {
    rates: {
      transfer: 0.06,
      dian: 0.04,
      exchange: 0.02,
    },
    lawRef: '契稅條例第 3 條',
  },
  stampAndFee: {
    stampRate: 0.001,
    regFeeRate: 0.001,
    lawRef: '印花稅法第 5 條、土地法第 76 條／土地登記規費收費標準',
  },
  landValueTax: {
    selfUseRate: 0.1,
    generalBrackets: [
      { maxGainMultiple: 1, rate: 0.2, deductionFactor: 0, label: '第一級 20%' },
      { maxGainMultiple: 2, rate: 0.3, deductionFactor: 0.1, label: '第二級 30%' },
      { maxGainMultiple: Infinity, rate: 0.4, deductionFactor: 0.3, label: '第三級 40%' },
    ],
    lawRef: '土地稅法第 33、34、34-1、35 條',
  },
  incomeTax144: {
    cutoffDate: '2016-01-01',
    newRates: {
      within2: 0.45,
      over2to5: 0.35,
      over5to10: 0.2,
      over10: 0.15,
      nonResidentShort: 0.45,
      nonResidentLong: 0.35,
      selfUseExemption: 4000000,
      selfUseRate: 0.1,
    },
    oldHighValueRatio: 0.2,
    lawRef: '所得稅法第 14、14-4～14-8 條',
  },
  giftTax: {
    newEffectiveDate: '2027-01-01',
    exemption2026: 2440000,
    exemption2027: 2730000,
    brackets: [
      { limit: 25000000, rate: 0.1, deduction: 0 },
      { limit: 50000000, rate: 0.15, deduction: 1250000 },
      { limit: Infinity, rate: 0.2, deduction: 3750000 },
    ],
    lawRef: '遺產及贈與稅法第 19、22 條（2027/01/01 起適用新免稅額 273 萬）',
  },
  estateTax: {
    newExemptionEffectiveDate: '2027-01-01',
    twoYearGiftLawEffectiveDate: '2026-09-13',
    exemption2026: 13330000,
    exemption2027: 14920000,
    spouseDeduction: 5530000,
    linealDescendantDeductionPerPerson: 560000,
    parentDeductionPerPerson: 1380000,
    funeralDeduction: 1380000,
    brackets: [
      { limit: 50000000, rate: 0.1, deduction: 0 },
      { limit: 100000000, rate: 0.15, deduction: 2500000 },
      { limit: Infinity, rate: 0.2, deduction: 7500000 },
    ],
    lawRef: '遺產及贈與稅法第 12-1、13、15、17、17-1、18 條（2026/09/13 起施行 2 年內贈與新法；2027/01/01 起適用新免稅額 1,492 萬）',
  },
  familyCompare: {
    lawRef: '遺產及贈與稅法第 19、22、13、17 條、契稅條例第 3 條、土地稅法第 33 條、土地登記規費收費標準',
  },
  rentalTax: {
    standardExpenseRatio: 0.43,
    publicLandlordExemptionPerUnit: 180000,
    publicLandlordExpenseRatio: 0.6,
    lawRef: '所得稅法第 14 條、住宅法第 23 條',
  },
  appraisal: {
    lawRef: '不動產估價技術規則',
  },
};

const CATEGORIES = [
  {
    key: 'holding',
    label: '持有類',
    Icon: Home,
    items: [
      { key: 'landTax', label: '1. 地價稅' },
      { key: 'houseTax2', label: '2. 房屋稅 2.0' },
    ],
  },
  {
    key: 'buying',
    label: '買進類',
    Icon: ShoppingBag,
    items: [
      { key: 'deedTax', label: '3. 契稅' },
      { key: 'stampFee', label: '4. 印花稅＋登記規費' },
    ],
  },
  {
    key: 'selling',
    label: '賣出類',
    Icon: BadgeDollarSign,
    items: [
      { key: 'landValueTax', label: '5. 土地增值稅' },
      { key: 'incomeTax144', label: '6. 房地合一／舊制稅' },
      { key: 'sellSummary', label: '7. 賣房總成本彙總' },
    ],
  },
  {
    key: 'transfer',
    label: '無償移轉類',
    Icon: Gift,
    items: [
      { key: 'giftTax', label: '8. 贈與稅' },
      { key: 'estateTax', label: '9. 遺產稅' },
      { key: 'familyCompare', label: '10. 贈與／繼承／買賣比較' },
    ],
  },
  {
    key: 'other',
    label: '其他',
    Icon: Layers,
    items: [
      { key: 'rentalTax', label: '11. 租賃所得稅' },
      { key: 'appraisal', label: '12. 估價四大法' },
    ],
  },
];

function parseStrictNonNegative(raw) {
  const cleaned = String(raw ?? '').replace(/,/g, '').trim();
  if (cleaned === '') return { valid: false, value: 0, reason: '此欄位不可空白，請輸入 0 或正數。' };
  if (cleaned === '-' || cleaned === '.') return { valid: false, value: 0, reason: '請輸入有效數字。' };
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return { valid: false, value: 0, reason: '請輸入有效數字。' };
  if (num < 0) return { valid: false, value: num, reason: '金額／數值不可為負數。' };
  return { valid: true, value: num, reason: '' };
}

function formatThousandsInput(raw) {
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

function fmtMoney(num) {
  if (!Number.isFinite(num)) return '—';
  return `${Math.round(num).toLocaleString('zh-TW')} 元`;
}

function diffDays(dueDateStr, actualDateStr) {
  if (!dueDateStr || !actualDateStr) return 0;
  const d1 = new Date(`${dueDateStr}T00:00:00`);
  const d2 = new Date(`${actualDateStr}T00:00:00`);
  if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return 0;
  const ms = d2.getTime() - d1.getTime();
  return Math.max(0, Math.floor(ms / (1000 * 60 * 60 * 24)));
}

function calcProgressiveTax(amount, brackets) {
  const safe = Math.max(0, amount);
  for (const b of brackets) {
    if (safe <= b.limit) {
      return Math.max(0, safe * b.rate - b.deduction);
    }
  }
  return 0;
}

function calcLandValueTaxCore({ currentValue, prevValue, mode, longHoldYears, isRebuy, rebuyBuyValue }) {
  const rawGain = currentValue - prevValue;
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
    const base = Math.max(1, prevValue);
    const multiple = adjustedGain / base;
    let tier = TAX_CONFIG.landValueTax.generalBrackets[0];
    if (multiple > 2) tier = TAX_CONFIG.landValueTax.generalBrackets[2];
    else if (multiple > 1) tier = TAX_CONFIG.landValueTax.generalBrackets[1];
    const deduction = prevValue * tier.deductionFactor;
    tax = Math.max(0, adjustedGain * tier.rate - deduction);
    formula = `(${fmtMoney(adjustedGain)} × ${(tier.rate * 100).toFixed(0)}%) - (${fmtMoney(prevValue)} × ${tier.deductionFactor}) = ${fmtMoney(tax)}`;
  }

  let refundEstimate = 0;
  if (isRebuy) {
    const diff = Math.max(0, rebuyBuyValue - (currentValue - tax));
    refundEstimate = Math.min(tax, diff);
  }

  return { rawGain, gain, reductionRatio, tax, refundEstimate, netTax: Math.max(0, tax - refundEstimate), formula };
}

function InputCard({
  label,
  hint,
  example,
  value,
  onChange,
  disabled = false,
  disabledNote = '',
  validation,
  suffix = '元',
  inputMode = 'decimal',
}) {
  const showError = !disabled && validation && !validation.valid;

  return (
    <div
      className={`rounded-2xl border p-3.5 space-y-1.5 min-w-0 transition ${
        disabled
          ? 'border-stone-200 bg-stone-100/90 opacity-60'
          : showError
          ? 'border-rose-400 bg-rose-50/50'
          : 'border-amber-900/15 bg-[#fffdf9]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1">
        <label className={`text-xs font-black ${disabled ? 'text-stone-500' : 'text-amber-950'}`}>
          {label}
        </label>
        {disabled && disabledNote && (
          <span className="text-[10px] font-bold text-stone-500">{disabledNote}</span>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <input
          type="text"
          inputMode={inputMode}
          disabled={disabled}
          value={formatThousandsInput(value)}
          placeholder={example ? `範例：${example}` : '0'}
          onChange={(e) => {
            const cleaned = e.target.value.replace(/[^0-9.-]/g, '');
            onChange?.(cleaned);
          }}
          className={`w-full min-w-0 min-h-[44px] rounded-xl border px-3 py-2 text-sm font-bold focus:outline-none ${
            disabled
              ? 'border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed'
              : showError
              ? 'border-rose-500 bg-white text-rose-900 focus:border-rose-600'
              : 'border-stone-300 bg-white text-stone-900 focus:border-amber-700'
          }`}
        />
        {suffix && (
          <span className="text-xs font-extrabold text-stone-600 shrink-0">{suffix}</span>
        )}
      </div>

      {hint && !disabled && (
        <div className="text-[11px] text-stone-600 leading-snug">{hint}</div>
      )}

      {showError && (
        <div className="text-xs font-black text-rose-700 flex items-center gap-1">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>{validation.reason}</span>
        </div>
      )}
    </div>
  );
}

/**
 * 如果逾期（逾期成本試算）區塊
 */
function LatePenaltyBlock({
  taxType = 'landTax',
  taxAmount = 0,
}) {
  const [open, setOpen] = useState(false);
  const [dueDate, setDueDate] = useState('2026-11-30');
  const [filingDate, setFilingDate] = useState('2026-12-20');
  const [paymentDate, setPaymentDate] = useState('2027-01-10');
  const [postalRate, setPostalRate] = useState(TAX_CONFIG.latePenalty.defaultPostalRatePercent);
  const [autoAmend, setAutoAmend] = useState(false);
  const [bizTaxMode, setBizTaxMode] = useState('none');

  const isNationalTax = ['incomeTax144', 'giftTax', 'estateTax', 'rentalTax'].includes(taxType);
  const safeTax = Math.max(0, Number(taxAmount) || 0);

  const calc = useMemo(() => {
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
      const raw = safeTax * (bSteps * cfg.lateReturnStepRate);
      bizPenalty = Math.min(cfg.lateReturnMax, Math.max(cfg.lateReturnMin, raw));
      bizText = `營業稅滯報金（逾 30 日內每逾 2 日 1%，${fmtMoney(cfg.lateReturnMin)}～${fmtMoney(cfg.lateReturnMax)}）：約 ${fmtMoney(bizPenalty)}`;
    } else if (bizTaxMode === 'nonReturn') {
      const cfg = TAX_CONFIG.latePenalty.businessTax;
      const raw = safeTax * cfg.nonReturnRate;
      bizPenalty = Math.min(cfg.nonReturnMax, Math.max(cfg.nonReturnMin, raw));
      bizText = `營業稅怠報金（逾 30 日加 30%，${fmtMoney(cfg.nonReturnMin)}～${fmtMoney(cfg.nonReturnMax)}）：約 ${fmtMoney(bizPenalty)}`;
    }

    return {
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
  }, [dueDate, filingDate, paymentDate, postalRate, autoAmend, safeTax, isNationalTax, taxType, bizTaxMode]);

  return (
    <div className="rounded-2xl border border-rose-300/80 bg-rose-50/40 overflow-hidden min-w-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between gap-2 text-left text-xs font-black text-rose-950 hover:bg-rose-100/60 cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-4 w-4 text-rose-700 shrink-0" />
          <span>如果逾期？點此試算滯納金、利息與罰則</span>
        </span>
        {open ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
      </button>

      {open && (
        <div className="p-4 pt-2 space-y-3 border-t border-rose-200/80 bg-white/90 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <label className="space-y-1 font-bold text-stone-700">
              <span>法定申報／繳納期限</span>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full min-h-[40px] rounded-xl border border-stone-300 px-2.5 font-bold" />
            </label>
            <label className="space-y-1 font-bold text-stone-700">
              <span>預計申報日</span>
              <input type="date" value={filingDate} onChange={(e) => setFilingDate(e.target.value)} className="w-full min-h-[40px] rounded-xl border border-stone-300 px-2.5 font-bold" />
            </label>
            <label className="space-y-1 font-bold text-stone-700">
              <span>預計繳納日</span>
              <input type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} className="w-full min-h-[40px] rounded-xl border border-stone-300 px-2.5 font-bold" />
            </label>
            <label className="space-y-1 font-bold text-stone-700">
              <span>郵政一年期定存利率 (%)</span>
              <input
                type="number"
                step="0.005"
                disabled={!isNationalTax}
                value={postalRate}
                onChange={(e) => setPostalRate(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-stone-300 px-2.5 font-bold disabled:bg-stone-100 disabled:text-stone-400"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 font-black text-emerald-900 cursor-pointer">
              <input type="checkbox" checked={autoAmend} onChange={(e) => setAutoAmend(e.target.checked)} />
              <span>自動補報補繳免罰（只加計利息）</span>
            </label>

            <label className="inline-flex items-center gap-1.5 font-bold text-stone-700">
              <span>營業稅滯報/怠報對照：</span>
              <select value={bizTaxMode} onChange={(e) => setBizTaxMode(e.target.value)} className="rounded-lg border border-stone-300 px-2 py-1 font-bold">
                <option value="none">不計</option>
                <option value="lateReturn">滯報金（30日內）</option>
                <option value="nonReturn">怠報金（逾30日）</option>
              </select>
            </label>
          </div>

          {calc.enforcementWarning && (
            <div className="rounded-xl border-2 border-rose-500 bg-rose-50 px-3 py-2 font-black text-rose-900 flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4 text-rose-700 shrink-0" />
              <span>繳納逾期已逾 30 日：依法將「移送強制執行」！</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="rounded-xl bg-[#fffaf0] border border-amber-900/15 p-2.5">
              <div className="text-[11px] font-bold text-stone-500">逾期天數</div>
              <div className="font-black text-amber-950">申報逾 {calc.filingLateDays} 日／繳納逾 {calc.payLateDays} 日</div>
            </div>
            <div className="rounded-xl bg-[#fffaf0] border border-amber-900/15 p-2.5">
              <div className="text-[11px] font-bold text-stone-500">滯納金（{(calc.surchargeRate * 100).toFixed(0)}%）</div>
              <div className="font-black text-rose-900">{fmtMoney(calc.surcharge)}</div>
            </div>
            <div className="rounded-xl bg-[#fffaf0] border border-amber-900/15 p-2.5">
              <div className="text-[11px] font-bold text-stone-500">
                {isNationalTax ? `國稅滯納利息（${calc.interestDays} 日）` : '地方稅滯納利息'}
              </div>
              <div className="font-black text-rose-900">{isNationalTax ? fmtMoney(calc.interest) : '不加計（0 元）'}</div>
            </div>
          </div>

          <div className="rounded-xl bg-stone-50 border border-stone-200 p-2.5 space-y-1 text-[11px] text-stone-700 leading-relaxed">
            <div className="font-black text-stone-900">額外成本參考合計：{fmtMoney(calc.totalExtra)}</div>
            <div>• {calc.filingPenaltyText}</div>
            {calc.bizText && <div>• {calc.bizText}</div>}
          </div>

          <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3 space-y-1 text-[11px] text-stone-700 leading-relaxed">
            <div className="font-black text-amber-950">白話分辨五種逾期名目：</div>
            <div><strong>滯納金</strong>：核定後「晚繳錢」加收（每逾 3 日 1%，最高 10%）。</div>
            <div><strong>滯報金</strong>：超過期限但仍在一定天數內「晚申報」的加徵。</div>
            <div><strong>怠報金</strong>：超過滯報期限仍「遲不申報」，稅局強制加徵（通常高於滯報金）。</div>
            <div><strong>罰鍰</strong>：違規漏報、未申報等行政處罰（常以漏稅額倍數計算）。</div>
            <div><strong>利息</strong>：國稅遲延繳納對時間價值的補償，按日依郵儲定存利率計算；<strong>在未經檢舉與調查前自動補報並補繳，可適用免罰只加計利息</strong>。</div>
          </div>
        </div>
      )}
    </div>
  );
}

function ResultBox({ title, mainValue, formula, lawRef, note, effectiveLabel, taxType, taxAmount }) {
  return (
    <div className="space-y-3 min-w-0">
      <div className="rounded-2xl border-2 border-amber-900/20 bg-[#fffaf0] p-4 space-y-2.5 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/90 bg-amber-50 px-3 py-1.5 text-[11px] font-black text-amber-950">
          <span className="inline-flex items-center gap-1 leading-snug break-words">
            <Calendar className="h-3.5 w-3.5 text-amber-800 shrink-0" />
            <span>{effectiveLabel || TAX_CONFIG.effectiveYearLabel}</span>
          </span>
          <span className="text-amber-900 leading-snug break-words">法條：{lawRef}</span>
        </div>

        <div className="text-base sm:text-lg font-black text-amber-950 break-words">
          {title}：{mainValue}
        </div>

        <div className="rounded-xl bg-white border border-amber-900/10 p-3 text-xs text-stone-800 space-y-1 break-words">
          <div className="font-black text-amber-900">公式代入過程：</div>
          <div className="font-mono text-[11px] sm:text-xs leading-relaxed whitespace-pre-wrap">
            {formula}
          </div>
          {note && <div className="text-stone-600 pt-1">{note}</div>}
        </div>

        <div className="flex items-start gap-1.5 text-[11px] font-bold text-stone-600">
          <Info className="h-3.5 w-3.5 text-amber-800 shrink-0 mt-0.5" />
          <span>{TAX_CONFIG.disclaimer}</span>
        </div>
      </div>

      {taxType && typeof taxAmount === 'number' && (
        <LatePenaltyBlock taxType={taxType} taxAmount={taxAmount} />
      )}
    </div>
  );
}

function ErrorNotice({ errors }) {
  if (!errors.length) return null;
  return (
    <div className="rounded-2xl border-2 border-rose-400 bg-rose-50 p-4 text-xs sm:text-sm font-black text-rose-900 space-y-1">
      <div className="flex items-center gap-1.5">
        <AlertTriangle className="h-4 w-4 text-rose-700 shrink-0" />
        <span>欄位檢核未通過，已暫停計算：</span>
      </div>
      <ul className="list-disc pl-5 text-xs font-bold space-y-0.5">
        {errors.map((err, i) => (
          <li key={i}>{err}</li>
        ))}
      </ul>
    </div>
  );
}

export default function AbacusScene({
  abacusTab = 'landTax',
  setAbacusTab,
}) {
  const [activeCategory, setActiveCategory] = useState(() => {
    const found = CATEGORIES.find((c) => c.items.some((i) => i.key === abacusTab));
    return found ? found.key : 'holding';
  });

  // 1. 地價稅
  const [landMode, setLandMode] = useState('progressive');
  const [landValue, setLandValue] = useState('10000000');
  const [startingUnit, setStartingUnit] = useState('1000000');
  const [landSelfYears, setLandSelfYears] = useState('3');

  // 2. 房屋稅 2.0
  const [houseMode, setHouseMode] = useState('singleSelfUse');
  const [houseValue, setHouseValue] = useState('2000000');
  const [houseCountyTier, setHouseCountyTier] = useState('high');
  const [nonSelfCount, setNonSelfCount] = useState('2');

  // 3. 契稅
  const [deedValue, setDeedValue] = useState('5000000');
  const [deedType, setDeedType] = useState('transfer');

  // 4. 印花稅＋登記規費
  const [stampBaseValue, setStampBaseValue] = useState('15000000');
  const [feeBaseValue, setFeeBaseValue] = useState('15000000');

  // 5. 土地增值稅
  const [lvtCurrent, setLvtCurrent] = useState('15000000');
  const [lvtPrev, setLvtPrev] = useState('10000000');
  const [lvtMode, setLvtMode] = useState('onceLife10');
  const [lvtYears, setLvtYears] = useState('5');
  const [lvtRebuy, setLvtRebuy] = useState(false);
  const [lvtRebuyValue, setLvtRebuyValue] = useState('18000000');

  // 6. 房地合一／舊制稅
  const [acquireDate, setAcquireDate] = useState('2021-03-01');
  const [salePrice, setSalePrice] = useState('18000000');
  const [buyCost, setBuyCost] = useState('12000000');
  const [transferExpense, setTransferExpense] = useState('800000');
  const [holdingBracket, setHoldingBracket] = useState('over2to5');
  const [isResident, setIsResident] = useState(true);
  const [isPreSale, setIsPreSale] = useState(false);
  const [isSelfUse144, setIsSelfUse144] = useState(false);
  const [selfUseYears144, setSelfUseYears144] = useState('6');
  const [priorLossDeduction, setPriorLossDeduction] = useState('0');
  const [rebuyRefund144, setRebuyRefund144] = useState('0');
  const [oldCalcMode, setOldCalcMode] = useState('actual');
  const [oldIncomeTaxRate, setOldIncomeTaxRate] = useState('0.2');
  const [isHighValueHouse, setIsHighValueHouse] = useState(false);

  // 7. 賣房總成本彙總（統一仲介費率以 2 代表 2%）
  const [summarySalePrice, setSummarySalePrice] = useState('18000000');
  const [summaryLvt, setSummaryLvt] = useState('450000');
  const [summaryIncomeTax, setSummaryIncomeTax] = useState('1820000');
  const [summaryBrokerRate, setSummaryBrokerRate] = useState('2');

  // 8. 贈與稅
  const [giftDate, setGiftDate] = useState('2026-12-18');
  const [giftAmount, setGiftAmount] = useState('10000000');
  const [giftDeduction, setGiftDeduction] = useState('0');

  // 9. 遺產稅
  const [estateDate, setEstateDate] = useState('2026-12-18');
  const [estateAmount, setEstateAmount] = useState('35000000');
  const [giftToSpouse2Y, setGiftToSpouse2Y] = useState('0');
  const [giftToHeirs2Y, setGiftToHeirs2Y] = useState('0');
  const [spouseOwnProperty, setSpouseOwnProperty] = useState('0');
  const [hasSpouse, setHasSpouse] = useState(true);
  const [descendantCount, setDescendantCount] = useState('2');
  const [parentCount, setParentCount] = useState('0');
  const [otherEstateDeduction, setOtherEstateDeduction] = useState('0');

  // 10. 贈與 vs 繼承 vs 買賣比較（統一仲介費率以 2 代表 2%）
  const [familyValue, setFamilyValue] = useState('20000000');
  const [familyPrevValue, setFamilyPrevValue] = useState('12000000');
  const [familyBrokerRate, setFamilyBrokerRate] = useState('2');

  // 11. 租賃所得稅（統一邊際稅率以 12 代表 12%）
  const [annualRent, setAnnualRent] = useState('360000');
  const [isPublicLandlord, setIsPublicLandlord] = useState(false);
  const [rentTaxRate, setRentTaxRate] = useState('12');

  // 12. 估價四大法
  const [costNew, setCostNew] = useState('8000000');
  const [elapsedYears, setElapsedYears] = useState('10');
  const [totalLifeYears, setTotalLifeYears] = useState('50');
  const [netIncome, setNetIncome] = useState('600000');
  const [capRate, setCapRate] = useState('0.025');
  const [compPrice, setCompPrice] = useState('12000000');
  const [adjFactor, setAdjFactor] = useState('1.05');
  const [devTotalSales, setDevTotalSales] = useState('100000000');
  const [devDirectCost, setDevDirectCost] = useState('45000000');
  const [devIndirectCost, setDevIndirectCost] = useState('8000000');
  const [devInterestRate, setDevInterestRate] = useState('0.04');
  const [devProfitRate, setDevProfitRate] = useState('0.15');

  const currentCategoryObj = useMemo(
    () => CATEGORIES.find((c) => c.key === activeCategory) || CATEGORIES[0],
    [activeCategory]
  );

  const handleSelectCategory = (cat) => {
    setActiveCategory(cat.key);
    if (!cat.items.some((i) => i.key === abacusTab)) {
      setAbacusTab?.(cat.items[0].key);
    }
  };

  // --- 各試算器計算 ---
  const landTaxResult = useMemo(() => {
    const vTv = parseStrictNonNegative(landValue);
    const vBase = landMode === 'progressive' ? parseStrictNonNegative(startingUnit) : { valid: true, value: 1000000 };
    const vYears = landMode === 'selfUse' ? parseStrictNonNegative(landSelfYears) : { valid: true, value: 0 };
    const errors = [vTv, vBase, vYears].filter((x) => !x.valid).map((x) => x.reason);
    if (errors.length) return { errors };

    const tv = vTv.value;
    if (landMode === 'selfUse') {
      const tax = tv * TAX_CONFIG.landTax.selfUseRate;
      return {
        errors: [],
        tax,
        formula: `${fmtMoney(tv)} × 2‰ (0.002) = ${fmtMoney(tax)}`,
        note: `自用住宅設籍年數：${vYears.value} 年（需符合設籍與面積限制）`,
      };
    }
    if (landMode === 'industry') {
      const tax = tv * TAX_CONFIG.landTax.industryRate;
      return { errors: [], tax, formula: `${fmtMoney(tv)} × 10‰ (0.01) = ${fmtMoney(tax)}` };
    }
    if (landMode === 'publicReserve') {
      const tax = tv * TAX_CONFIG.landTax.publicReserveRate;
      return { errors: [], tax, formula: `${fmtMoney(tv)} × 6‰ (0.006) = ${fmtMoney(tax)}` };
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
    };
  }, [landMode, landValue, startingUnit, landSelfYears]);

  const houseTaxResult = useMemo(() => {
    const vHv = parseStrictNonNegative(houseValue);
    const vCnt = houseMode === 'nonSelfUse' ? parseStrictNonNegative(nonSelfCount) : { valid: true, value: 1 };
    const errors = [vHv, vCnt].filter((x) => !x.valid).map((x) => x.reason);
    if (errors.length) return { errors };

    let rate = TAX_CONFIG.houseTax2.singleSelfUseRate;
    let label = '單一自住 1.0%';
    if (houseMode === 'selfUse') {
      rate = TAX_CONFIG.houseTax2.selfUseRate;
      label = '自住 1.2%';
    } else if (houseMode === 'commercial') {
      rate = TAX_CONFIG.houseTax2.commercialRate;
      label = '營業用 3.0%';
    } else if (houseMode === 'nonSelfUse') {
      const idx = Math.min(6, Math.max(0, Math.round(vCnt.value) - 1));
      const tiers = TAX_CONFIG.houseTax2.nonSelfUseTiers[houseCountyTier] || TAX_CONFIG.houseTax2.nonSelfUseTiers.high;
      rate = tiers[idx];
      label = `非自住全國歸戶第 ${idx + 1} 級（${houseCountyTier === 'high' ? '六都／新竹級距' : '一般縣市級距'} ${(rate * 100).toFixed(1)}%）`;
    }
    const tax = vHv.value * rate;
    return { errors: [], tax, formula: `${fmtMoney(vHv.value)} × ${(rate * 100).toFixed(1)}%（${label}）= ${fmtMoney(tax)}` };
  }, [houseMode, houseValue, houseCountyTier, nonSelfCount]);

  const deedTaxResult = useMemo(() => {
    const vBase = parseStrictNonNegative(deedValue);
    if (!vBase.valid) return { errors: [vBase.reason] };
    const rate = TAX_CONFIG.deedTax.rates[deedType] ?? 0.06;
    return { errors: [], tax: vBase.value * rate, formula: `${fmtMoney(vBase.value)} × ${(rate * 100).toFixed(0)}% = ${fmtMoney(vBase.value * rate)}` };
  }, [deedValue, deedType]);

  const stampFeeResult = useMemo(() => {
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
  }, [stampBaseValue, feeBaseValue]);

  const landValueTaxResult = useMemo(() => {
    const vCur = parseStrictNonNegative(lvtCurrent);
    const vPrev = parseStrictNonNegative(lvtPrev);
    const vYears = lvtMode === 'general' ? parseStrictNonNegative(lvtYears) : { valid: true, value: 0 };
    const vRebuy = lvtRebuy ? parseStrictNonNegative(lvtRebuyValue) : { valid: true, value: 0 };
    const errors = [vCur, vPrev, vYears, vRebuy].filter((x) => !x.valid).map((x) => x.reason);
    if (errors.length) return { errors };

    const core = calcLandValueTaxCore({
      currentValue: vCur.value,
      prevValue: vPrev.value,
      mode: lvtMode,
      longHoldYears: vYears.value,
      isRebuy: lvtRebuy,
      rebuyBuyValue: vRebuy.value,
    });
    return {
      errors: [],
      ...core,
      formula: `${core.formula}${lvtRebuy ? `；重購退稅估算 ${fmtMoney(core.refundEstimate)} → 實繳 ${fmtMoney(core.netTax)}` : ''}`,
    };
  }, [lvtCurrent, lvtPrev, lvtMode, lvtYears, lvtRebuy, lvtRebuyValue]);

  const incomeTax144Result = useMemo(() => {
    const vSale = parseStrictNonNegative(salePrice);
    const vCost = parseStrictNonNegative(buyCost);
    const vExp = parseStrictNonNegative(transferExpense);
    const vLoss = parseStrictNonNegative(priorLossDeduction);
    const vRefund = parseStrictNonNegative(rebuyRefund144);
    const vYears = isSelfUse144 ? parseStrictNonNegative(selfUseYears144) : { valid: true, value: 0 };
    const errors = [vSale, vCost, vExp, vLoss, vRefund, vYears].filter((x) => !x.valid).map((x) => x.reason);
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
      };
    }

    const netProfit = Math.max(0, rawProfit - vLoss.value);
    let tax = 0;
    let formula = '';
    if (isResident && isSelfUse144 && !isPreSale) {
      const taxable = Math.max(0, netProfit - TAX_CONFIG.incomeTax144.newRates.selfUseExemption);
      tax = taxable * TAX_CONFIG.incomeTax144.newRates.selfUseRate;
      formula = `自住 400 萬免稅：(${fmtMoney(netProfit)} - 4,000,000 元) × 10% = ${fmtMoney(tax)}`;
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
      formula: `${formula}${vRefund.value > 0 ? ` - 重購退稅 ${fmtMoney(vRefund.value)} = ${fmtMoney(finalTax)}` : ''}`,
    };
  }, [
    acquireDate,
    salePrice,
    buyCost,
    transferExpense,
    holdingBracket,
    isResident,
    isPreSale,
    isSelfUse144,
    selfUseYears144,
    priorLossDeduction,
    rebuyRefund144,
    oldCalcMode,
    oldIncomeTaxRate,
  ]);

  const sellSummaryResult = useMemo(() => {
    const vPrice = parseStrictNonNegative(summarySalePrice);
    const vLvt = parseStrictNonNegative(summaryLvt);
    const vInc = parseStrictNonNegative(summaryIncomeTax);
    const vRate = parseStrictNonNegative(summaryBrokerRate);
    const errors = [vPrice, vLvt, vInc, vRate].filter((x) => !x.valid).map((x) => x.reason);
    if (errors.length) return { errors };
    const brokerFee = vPrice.value * (vRate.value / 100);
    const totalCost = vLvt.value + vInc.value + brokerFee;
    const netProceeds = vPrice.value - totalCost;
    return {
      errors: [],
      brokerFee,
      totalCost,
      netProceeds,
      formula: [
        `仲介服務費 = ${fmtMoney(vPrice.value)} × ${vRate.value}% = ${fmtMoney(brokerFee)}`,
        `稅費與仲介總成本 = ${fmtMoney(vLvt.value)} + ${fmtMoney(vInc.value)} + ${fmtMoney(brokerFee)} = ${fmtMoney(totalCost)}`,
        `預估實拿金額 = ${fmtMoney(vPrice.value)} - ${fmtMoney(totalCost)} = ${fmtMoney(netProceeds)}`,
      ].join('\n'),
    };
  }, [summarySalePrice, summaryLvt, summaryIncomeTax, summaryBrokerRate]);

  const giftTaxResult = useMemo(() => {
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
  }, [giftDate, giftAmount, giftDeduction]);

  const estateTaxResult = useMemo(() => {
    const vAmt = parseStrictNonNegative(estateAmount);
    const vSpouse2Y = parseStrictNonNegative(giftToSpouse2Y);
    const vHeirs2Y = parseStrictNonNegative(giftToHeirs2Y);
    const vSpouseOwn = hasSpouse ? parseStrictNonNegative(spouseOwnProperty) : { valid: true, value: 0 };
    const vDesc = parseStrictNonNegative(descendantCount);
    const vParent = parseStrictNonNegative(parentCount);
    const vOther = parseStrictNonNegative(otherEstateDeduction);
    const errors = [vAmt, vSpouse2Y, vHeirs2Y, vSpouseOwn, vDesc, vParent, vOther]
      .filter((x) => !x.valid)
      .map((x) => x.reason);
    if (errors.length) return { errors };

    const is2027 = String(estateDate || '') >= TAX_CONFIG.estateTax.newExemptionEffectiveDate;
    const isTwoYearNewLaw =
      String(estateDate || '') >= TAX_CONFIG.estateTax.twoYearGiftLawEffectiveDate;

    const total2YGift = vSpouse2Y.value + vHeirs2Y.value;
    const grossEstate = vAmt.value + total2YGift;

    const spouseRemainderBase = hasSpouse ? Math.max(0, grossEstate - vSpouseOwn.value) : 0;
    const spouseRemainderDeduction = hasSpouse ? spouseRemainderBase / 2 : 0;

    const spouseDed = hasSpouse ? TAX_CONFIG.estateTax.spouseDeduction : 0;
    const descDed = vDesc.value * TAX_CONFIG.estateTax.linealDescendantDeductionPerPerson;
    const parentDed = vParent.value * TAX_CONFIG.estateTax.parentDeductionPerPerson;
    const funeralDed = TAX_CONFIG.estateTax.funeralDeduction;
    const totalDed = spouseDed + descDed + parentDed + funeralDed + spouseRemainderDeduction + vOther.value;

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
        `剩餘財產差額分配扣除額基礎(含贈與配偶) = max(0, ${fmtMoney(grossEstate)} - 配偶現存財產 ${fmtMoney(vSpouseOwn.value)}) ÷ 2 = ${fmtMoney(spouseRemainderDeduction)}`,
        `扣除總額 = ${fmtMoney(totalDed)}；適用免稅額 = ${fmtMoney(activeEx)}`,
        `課稅遺產淨額 = ${fmtMoney(activeTaxable)} → 遺產稅額 = ${fmtMoney(activeTax)}`,
        total2YGift > 0
          ? `受贈人按比例負擔稅額（${isTwoYearNewLaw ? '2026/09/13 生效新法' : '參考估算'}）：配偶 ${fmtMoney(spouseShareTax)}、其他繼承人 ${fmtMoney(heirsShareTax)}`
          : '',
      ]
        .filter(Boolean)
        .join('\n'),
    };
  }, [
    estateDate,
    estateAmount,
    giftToSpouse2Y,
    giftToHeirs2Y,
    spouseOwnProperty,
    hasSpouse,
    descendantCount,
    parentCount,
    otherEstateDeduction,
  ]);

  const familyCompareResult = useMemo(() => {
    const vVal = parseStrictNonNegative(familyValue);
    const vPrev = parseStrictNonNegative(familyPrevValue);
    const vRate = parseStrictNonNegative(familyBrokerRate);
    const errors = [vVal, vPrev, vRate].filter((x) => !x.valid).map((x) => x.reason);
    if (errors.length) return { errors };

    const regFee = vVal.value * TAX_CONFIG.stampAndFee.regFeeRate;

    const giftTaxable = Math.max(0, vVal.value - TAX_CONFIG.giftTax.exemption2026);
    const giftTax = calcProgressiveTax(giftTaxable, TAX_CONFIG.giftTax.brackets);
    const giftTotal = giftTax + regFee;

    const estateTaxable = Math.max(
      0,
      vVal.value - TAX_CONFIG.estateTax.exemption2026 - TAX_CONFIG.estateTax.funeralDeduction
    );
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
      `【贈與】課稅淨額 = ${fmtMoney(vVal.value)} - 2,440,000 = ${fmtMoney(giftTaxable)} → 贈與稅 ${fmtMoney(giftTax)} + 登記規費 (${fmtMoney(vVal.value)} × 0.1% = ${fmtMoney(regFee)}) = ${fmtMoney(giftTotal)}`,
      `【繼承】課稅淨額 = ${fmtMoney(vVal.value)} - 13,330,000 - 1,380,000 = ${fmtMoney(estateTaxable)} → 遺產稅 ${fmtMoney(estateTax)} + 登記規費 ${fmtMoney(regFee)} = ${fmtMoney(estateTotal)}`,
      `【買賣】契稅 (${fmtMoney(vVal.value)} × 6% = ${fmtMoney(deedTax)}) + 土增稅 ${fmtMoney(lvt)} + 仲介費 (${fmtMoney(vVal.value)} × ${vRate.value}% = ${fmtMoney(brokerFee)}) = ${fmtMoney(saleTotal)}`,
    ].join('\n');

    return {
      errors: [],
      giftTotal,
      estateTotal,
      saleTotal,
      deedTax,
      lvt,
      brokerFee,
      formula,
    };
  }, [familyValue, familyPrevValue, familyBrokerRate]);

  const rentalTaxResult = useMemo(() => {
    const vRent = parseStrictNonNegative(annualRent);
    const vRate = parseStrictNonNegative(rentTaxRate);
    const errors = [vRent, vRate].filter((x) => !x.valid).map((x) => x.reason);
    if (errors.length) return { errors };

    const effectiveRate = vRate.value / 100;
    if (isPublicLandlord) {
      const taxableRent = Math.max(0, vRent.value - TAX_CONFIG.rentalTax.publicLandlordExemptionPerUnit);
      const netIncomeRent = taxableRent * (1 - TAX_CONFIG.rentalTax.publicLandlordExpenseRatio);
      const tax = netIncomeRent * effectiveRate;
      return {
        errors: [],
        netIncomeRent,
        tax,
        formula: `公益出租人：(${fmtMoney(vRent.value)} - 180,000) × (1 - 60%) = ${fmtMoney(netIncomeRent)} × ${vRate.value}% = ${fmtMoney(tax)}`,
      };
    }
    const netIncomeRent = vRent.value * (1 - TAX_CONFIG.rentalTax.standardExpenseRatio);
    const tax = netIncomeRent * effectiveRate;
    return {
      errors: [],
      netIncomeRent,
      tax,
      formula: `一般租賃（必要費用 43%）：${fmtMoney(vRent.value)} × (1 - 0.43) = ${fmtMoney(netIncomeRent)} × ${vRate.value}% = ${fmtMoney(tax)}`,
    };
  }, [annualRent, isPublicLandlord, rentTaxRate]);

  const appraisalResult = useMemo(() => {
    const vCn = parseStrictNonNegative(costNew);
    const vEy = parseStrictNonNegative(elapsedYears);
    const vLy = parseStrictNonNegative(totalLifeYears);
    const vNi = parseStrictNonNegative(netIncome);
    const vCp = parseStrictNonNegative(compPrice);
    const vTs = parseStrictNonNegative(devTotalSales);
    const vDc = parseStrictNonNegative(devDirectCost);
    const vIc = parseStrictNonNegative(devIndirectCost);
    const errors = [vCn, vEy, vLy, vNi, vCp, vTs, vDc, vIc].filter((x) => !x.valid).map((x) => x.reason);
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
  }, [costNew, elapsedYears, totalLifeYears, netIncome, capRate, compPrice, adjFactor, devTotalSales, devDirectCost, devIndirectCost, devInterestRate, devProfitRate]);

  const isNew144 = String(acquireDate || '') >= TAX_CONFIG.incomeTax144.cutoffDate;

  return (
    <div className="space-y-4 w-full max-w-full min-w-0 overflow-x-hidden">
      <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/10 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <Calculator className="h-5 w-5 text-amber-800 shrink-0" />
            <h1 className="text-base sm:text-xl font-black text-amber-950 truncate">
              神算錢莊．乾坤百曉稅賦算盤
            </h1>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300 px-3 py-1 text-xs font-black text-amber-950 leading-snug break-words max-w-full">
            <Coins className="h-3.5 w-3.5 text-amber-800 shrink-0" />
            <span>{TAX_CONFIG.effectiveYearLabel}</span>
          </span>
        </div>

        {/* 5 大分類切換 */}
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => {
            const Icon = cat.Icon;
            const active = activeCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => handleSelectCategory(cat)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black transition cursor-pointer ${
                  active
                    ? 'bg-amber-900 text-amber-50 shadow-2xs'
                    : 'bg-[#fffaf0] text-amber-950 border border-amber-900/20 hover:bg-amber-100/70'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* 該分類下的試算器 Tabs */}
        <div className="flex flex-wrap gap-1.5 pb-1 border-b border-amber-900/10">
          {currentCategoryObj.items.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setAbacusTab?.(item.key)}
              className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                abacusTab === item.key
                  ? 'bg-amber-800 text-amber-50'
                  : 'bg-white text-stone-800 border border-stone-300 hover:bg-amber-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* 1. 地價稅 */}
        {abacusTab === 'landTax' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'progressive', label: '一般累進 10‰～55‰' },
                { key: 'selfUse', label: '自用 2‰' },
                { key: 'industry', label: '工業 10‰' },
                { key: 'publicReserve', label: '公設保留地 6‰' },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setLandMode(m.key)}
                  className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-black cursor-pointer ${
                    landMode === m.key ? 'bg-amber-900 text-amber-50' : 'bg-[#fffaf0] border border-amber-900/20 text-stone-800'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <InputCard label="課稅地價總額" hint="名下應稅土地申報地價合計" example="10,000,000" value={landValue} onChange={setLandValue} validation={parseStrictNonNegative(landValue)} />
              <InputCard label="累進起點地價" hint="各直轄市、縣（市）公告基準" example="1,000,000" value={startingUnit} onChange={setStartingUnit} disabled={landMode !== 'progressive'} disabledNote="僅一般累進適用" validation={parseStrictNonNegative(startingUnit)} />
              {landMode === 'selfUse' && (
                <InputCard label="設籍年數" hint="本人、配偶或直系親屬已辦竣戶籍登記" example="3" suffix="年" value={landSelfYears} onChange={setLandSelfYears} validation={parseStrictNonNegative(landSelfYears)} />
              )}
            </div>

            <ErrorNotice errors={landTaxResult.errors} />
            {!landTaxResult.errors.length && (
              <ResultBox title="預估應納地價稅" mainValue={fmtMoney(landTaxResult.tax)} formula={landTaxResult.formula} note={landTaxResult.note} lawRef={TAX_CONFIG.landTax.lawRef} taxType="landTax" taxAmount={landTaxResult.tax} />
            )}
          </div>
        )}

        {/* 2. 房屋稅 2.0 */}
        {abacusTab === 'houseTax2' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'singleSelfUse', label: '單一自住 1%' },
                { key: 'selfUse', label: '自住 1.2%' },
                { key: 'nonSelfUse', label: '非自住全國歸戶 2%～4.8%' },
                { key: 'commercial', label: '營業用 3%' },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setHouseMode(m.key)}
                  className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-black cursor-pointer ${
                    houseMode === m.key ? 'bg-amber-900 text-amber-50' : 'bg-[#fffaf0] border border-amber-900/20 text-stone-800'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <InputCard label="房屋課稅現值" hint="稅捐機關核定之房屋現值" example="2,000,000" value={houseValue} onChange={setHouseValue} validation={parseStrictNonNegative(houseValue)} />
              <div className={`rounded-2xl border p-3.5 space-y-1.5 ${houseMode !== 'nonSelfUse' ? 'bg-stone-100 opacity-60' : 'bg-[#fffdf9] border-amber-900/15'}`}>
                <label className="text-xs font-black text-amber-950">縣市級距基準</label>
                <select disabled={houseMode !== 'nonSelfUse'} value={houseCountyTier} onChange={(e) => setHouseCountyTier(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold disabled:cursor-not-allowed">
                  <option value="high">六都／新竹縣市（2.6%～4.8%）</option>
                  <option value="low">其他縣市（2.0%～4.8%）</option>
                </select>
              </div>
              <InputCard label="全國非自住戶數" hint="依全國歸戶持有戶數決定級距" example="2" suffix="戶" value={nonSelfCount} onChange={setNonSelfCount} disabled={houseMode !== 'nonSelfUse'} disabledNote="僅非自住適用" validation={parseStrictNonNegative(nonSelfCount)} />
            </div>

            <ErrorNotice errors={houseTaxResult.errors} />
            {!houseTaxResult.errors.length && (
              <ResultBox title="預估年度房屋稅" mainValue={fmtMoney(houseTaxResult.tax)} formula={houseTaxResult.formula} lawRef={TAX_CONFIG.houseTax2.lawRef} taxType="houseTax2" taxAmount={houseTaxResult.tax} />
            )}
          </div>
        )}

        {/* 3. 契稅 */}
        {abacusTab === 'deedTax' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InputCard label="契稅課稅現值" hint="以建物評定現值為準" example="5,000,000" value={deedValue} onChange={setDeedValue} validation={parseStrictNonNegative(deedValue)} />
              <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
                <label className="text-xs font-black text-amber-950">移轉類別</label>
                <select value={deedType} onChange={(e) => setDeedType(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold">
                  <option value="transfer">買賣／贈與／占有（6%）</option>
                  <option value="dian">典權（4%）</option>
                  <option value="exchange">交換／分割（2%）</option>
                </select>
              </div>
            </div>
            <ErrorNotice errors={deedTaxResult.errors} />
            {!deedTaxResult.errors.length && (
              <ResultBox title="預估應納契稅" mainValue={fmtMoney(deedTaxResult.tax)} formula={deedTaxResult.formula} lawRef={TAX_CONFIG.deedTax.lawRef} taxType="deedTax" taxAmount={deedTaxResult.tax} />
            )}
          </div>
        )}

        {/* 4. 印花稅＋登記規費 */}
        {abacusTab === 'stampFee' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InputCard label="印花稅計算基礎（土地＋建物現值）" hint="買賣移轉契約書按 0.1% 貼花" example="15,000,000" value={stampBaseValue} onChange={setStampBaseValue} validation={parseStrictNonNegative(stampBaseValue)} />
              <InputCard label="登記規費計算基礎（申報地價＋建物現值）" hint="所有權移轉登記費參考 0.1%" example="15,000,000" value={feeBaseValue} onChange={setFeeBaseValue} validation={parseStrictNonNegative(feeBaseValue)} />
            </div>
            <ErrorNotice errors={stampFeeResult.errors} />
            {!stampFeeResult.errors.length && (
              <ResultBox title="印花稅＋登記規費合計" mainValue={fmtMoney(stampFeeResult.total)} formula={stampFeeResult.formula} lawRef={TAX_CONFIG.stampAndFee.lawRef} taxType="stampFee" taxAmount={stampFeeResult.total} />
            )}
          </div>
        )}

        {/* 5. 土地增值稅 */}
        {abacusTab === 'landValueTax' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'onceLife10', label: '一生一次自用 10%' },
                { key: 'oneHouse10', label: '一生一屋自用 10%' },
                { key: 'general', label: '一般 20/30/40% 累進' },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setLvtMode(m.key)}
                  className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-black cursor-pointer ${
                    lvtMode === m.key ? 'bg-amber-900 text-amber-50' : 'bg-[#fffaf0] border border-amber-900/20 text-stone-800'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <InputCard label="申報移轉現值" example="15,000,000" value={lvtCurrent} onChange={setLvtCurrent} validation={parseStrictNonNegative(lvtCurrent)} />
              <InputCard label="原規定／前次移轉現值" example="10,000,000" value={lvtPrev} onChange={setLvtPrev} validation={parseStrictNonNegative(lvtPrev)} />
              <InputCard label="長期持有年數" hint="滿 20/30 年減徵參考" example="5" suffix="年" value={lvtYears} onChange={setLvtYears} disabled={lvtMode !== 'general'} disabledNote="自用 10% 不適用" validation={parseStrictNonNegative(lvtYears)} />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-black text-amber-950 cursor-pointer">
                <input type="checkbox" checked={lvtRebuy} onChange={(e) => setLvtRebuy(e.target.checked)} />
                <span>啟用重購退稅試算</span>
              </label>
              {lvtRebuy && (
                <div className="w-full sm:w-64">
                  <InputCard label="重購土地地價總額" example="18,000,000" value={lvtRebuyValue} onChange={setLvtRebuyValue} validation={parseStrictNonNegative(lvtRebuyValue)} />
                </div>
              )}
            </div>

            <ErrorNotice errors={landValueTaxResult.errors} />
            {!landValueTaxResult.errors.length && (
              <ResultBox title="土地增值稅（重購後實繳）" mainValue={fmtMoney(landValueTaxResult.netTax)} formula={landValueTaxResult.formula} lawRef={TAX_CONFIG.landValueTax.lawRef} taxType="landValueTax" taxAmount={landValueTaxResult.netTax} />
            )}
          </div>
        )}

        {/* 6. 房地合一／舊制稅 */}
        {abacusTab === 'incomeTax144' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
                <label className="text-xs font-black text-amber-950">取得日期（自動分新／舊制）</label>
                <input type="date" value={acquireDate} onChange={(e) => setAcquireDate(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold" />
                <div className="text-[11px] font-black text-amber-800">
                  {isNew144 ? '已自動套用：新制（105/1/1 後）' : '已自動套用：舊制（104/12/31 前）'}
                </div>
              </div>
              <InputCard label="成交價額" example="18,000,000" value={salePrice} onChange={setSalePrice} validation={parseStrictNonNegative(salePrice)} />
              <InputCard label="取得成本" example="12,000,000" value={buyCost} onChange={setBuyCost} validation={parseStrictNonNegative(buyCost)} />
              <InputCard label="可減除移轉費用" example="800,000" value={transferExpense} onChange={setTransferExpense} validation={parseStrictNonNegative(transferExpense)} />
              <InputCard label="前期交易虧損扣抵" example="0" value={priorLossDeduction} onChange={setPriorLossDeduction} disabled={!isNew144} disabledNote="舊制不適用" validation={parseStrictNonNegative(priorLossDeduction)} />
              <InputCard label="重購退稅抵減" example="0" value={rebuyRefund144} onChange={setRebuyRefund144} disabled={!isNew144} disabledNote="舊制不適用" validation={parseStrictNonNegative(rebuyRefund144)} />
            </div>

            {isNew144 ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
                  <label className="text-xs font-black text-amber-950">持有期間稅率級距</label>
                  <select value={holdingBracket} onChange={(e) => setHoldingBracket(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold">
                    <option value="within2">2 年以內（45%）</option>
                    <option value="over2to5">逾 2 年未逾 5 年（35%）</option>
                    <option value="over5to10">逾 5 年未逾 10 年（20%）</option>
                    <option value="over10">逾 10 年（15%）</option>
                  </select>
                </div>
                <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-2 text-xs font-black text-amber-950">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={isResident} onChange={(e) => setIsResident(e.target.checked)} />
                    <span>境內居住者</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={isPreSale} onChange={(e) => setIsPreSale(e.target.checked)} />
                    <span>預售屋／紅單交易</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={isSelfUse144} onChange={(e) => setIsSelfUse144(e.target.checked)} />
                    <span>自住 400 萬免稅（10%）</span>
                  </label>
                </div>
                <InputCard label="設籍並自住年數" hint="需滿 6 年始符自住優惠" example="6" suffix="年" value={selfUseYears144} onChange={setSelfUseYears144} disabled={!isSelfUse144} disabledNote="勾選自住後啟用" validation={parseStrictNonNegative(selfUseYears144)} />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
                  <label className="text-xs font-black text-amber-950">舊制算法</label>
                  <select value={oldCalcMode} onChange={(e) => setOldCalcMode(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold">
                    <option value="actual">核實申報</option>
                    <option value="deemed">設算申報（高價房屋 20% 基準）</option>
                  </select>
                </div>
                <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
                  <label className="text-xs font-black text-amber-950">綜所稅邊際稅率</label>
                  <select value={oldIncomeTaxRate} onChange={(e) => setOldIncomeTaxRate(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold">
                    <option value="0.05">5%</option>
                    <option value="0.12">12%</option>
                    <option value="0.2">20%</option>
                    <option value="0.3">30%</option>
                    <option value="0.4">40%</option>
                  </select>
                </div>
                <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 flex items-center text-xs font-black text-amber-950">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={isHighValueHouse} onChange={(e) => setIsHighValueHouse(e.target.checked)} />
                    <span>高價房屋門檻檢核</span>
                  </label>
                </div>
              </div>
            )}

            <ErrorNotice errors={incomeTax144Result.errors} />
            {!incomeTax144Result.errors.length && (
              <ResultBox title={incomeTax144Result.systemLabel} mainValue={fmtMoney(incomeTax144Result.tax)} formula={incomeTax144Result.formula} lawRef={TAX_CONFIG.incomeTax144.lawRef} taxType="incomeTax144" taxAmount={incomeTax144Result.tax} />
            )}
          </div>
        )}

        {/* 7. 賣房總成本彙總 */}
        {abacusTab === 'sellSummary' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <InputCard label="成交總價" example="18,000,000" value={summarySalePrice} onChange={setSummarySalePrice} validation={parseStrictNonNegative(summarySalePrice)} />
              <InputCard label="土地增值稅" example="450,000" value={summaryLvt} onChange={setSummaryLvt} validation={parseStrictNonNegative(summaryLvt)} />
              <InputCard label="房地合一／舊制所得稅" example="1,820,000" value={summaryIncomeTax} onChange={setSummaryIncomeTax} validation={parseStrictNonNegative(summaryIncomeTax)} />
              <InputCard label="仲介費率" hint="以 2 代表 2%" suffix="%" example="2" value={summaryBrokerRate} onChange={setSummaryBrokerRate} validation={parseStrictNonNegative(summaryBrokerRate)} />
            </div>
            <ErrorNotice errors={sellSummaryResult.errors} />
            {!sellSummaryResult.errors.length && (
              <ResultBox title="賣房預估實拿金額" mainValue={fmtMoney(sellSummaryResult.netProceeds)} formula={sellSummaryResult.formula} note={`稅費與仲介總成本：${fmtMoney(sellSummaryResult.totalCost)}`} lawRef="土地稅法、所得稅法、不動產經紀業管理條例" taxType="incomeTax144" taxAmount={sellSummaryResult.totalCost} />
            )}
          </div>
        )}

        {/* 8. 贈與稅 */}
        {abacusTab === 'giftTax' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
                <label className="text-xs font-black text-amber-950">贈與發生日期</label>
                <input type="date" value={giftDate} onChange={(e) => setGiftDate(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold" />
                <div className="text-[11px] font-black text-amber-800">
                  {giftTaxResult.is2027 ? '已自動套用：2027 新制（273 萬免稅額）' : '已自動套用：2026 以前舊制（244 萬免稅額）'}
                </div>
              </div>
              <InputCard label="本年度贈與總額" hint="2026 年 244 萬／2027 年 273 萬" example="10,000,000" value={giftAmount} onChange={setGiftAmount} validation={parseStrictNonNegative(giftAmount)} />
              <InputCard label="其他扣除額（如不計入財產）" example="0" value={giftDeduction} onChange={setGiftDeduction} validation={parseStrictNonNegative(giftDeduction)} />
            </div>

            <ErrorNotice errors={giftTaxResult.errors} />
            {!giftTaxResult.errors.length && (
              <>
                <ResultBox
                  title="預估贈與稅"
                  mainValue={fmtMoney(giftTaxResult.activeTax)}
                  formula={giftTaxResult.formula}
                  lawRef={TAX_CONFIG.giftTax.lawRef}
                  effectiveLabel={giftTaxResult.is2027 ? '2027/01/01 起新制（免稅額 273 萬）' : '2026 年以前舊制（免稅額 244 萬）'}
                  taxType="giftTax"
                  taxAmount={giftTaxResult.activeTax}
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
                    <div className="font-bold text-stone-500">2026 年以前（244 萬）</div>
                    <div className="text-sm font-black text-stone-900">{fmtMoney(giftTaxResult.tax2026)}</div>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                    <div className="font-bold text-emerald-800">2027 年起新制（273 萬）</div>
                    <div className="text-sm font-black text-emerald-950">{fmtMoney(giftTaxResult.tax2027)}</div>
                  </div>
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-3">
                    <div className="font-bold text-amber-900">新舊制差額（省稅）</div>
                    <div className="text-sm font-black text-amber-950">{fmtMoney(giftTaxResult.diff)}</div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* 9. 遺產稅 */}
        {abacusTab === 'estateTax' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
                <label className="text-xs font-black text-amber-950">繼承（死亡）發生日期</label>
                <input type="date" value={estateDate} onChange={(e) => setEstateDate(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold" />
                <div className="text-[11px] font-black text-amber-800">
                  {estateTaxResult.is2027 ? '免稅額：2027 新制 1,492 萬' : '免稅額：2026 以前 1,333 萬'}
                </div>
                <div className="text-[10px] font-bold text-stone-600">
                  {estateTaxResult.isTwoYearNewLaw ? '2年內贈與：適用 2026/09/13 新法' : '2年內贈與：尚未達新法生效日'}
                </div>
              </div>
              <InputCard label="一般遺產總額" hint="死亡時名下遺產總額" example="35,000,000" value={estateAmount} onChange={setEstateAmount} validation={parseStrictNonNegative(estateAmount)} />
              <InputCard label="其他扣除額（債務等）" example="0" value={otherEstateDeduction} onChange={setOtherEstateDeduction} validation={parseStrictNonNegative(otherEstateDeduction)} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <InputCard label="死亡前 2 年內贈與配偶" hint="併入遺產總額，並計入剩餘財產差額基礎" example="0" value={giftToSpouse2Y} onChange={setGiftToSpouse2Y} validation={parseStrictNonNegative(giftToSpouse2Y)} />
              <InputCard label="死亡前 2 年內贈與其他繼承人" hint="併入遺產總額並按比例分擔稅額" example="0" value={giftToHeirs2Y} onChange={setGiftToHeirs2Y} validation={parseStrictNonNegative(giftToHeirs2Y)} />
              <InputCard label="配偶現存婚後財產" hint="估算剩餘財產差額分配扣除額用" example="0" value={spouseOwnProperty} onChange={setSpouseOwnProperty} disabled={!hasSpouse} disabledNote="勾選有配偶時啟用" validation={parseStrictNonNegative(spouseOwnProperty)} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 flex items-center text-xs font-black text-amber-950">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={hasSpouse} onChange={(e) => setHasSpouse(e.target.checked)} />
                  <span>有配偶（配偶扣除額 553 萬元）</span>
                </label>
              </div>
              <InputCard label="直系血親卑親屬人數" hint="每人 56 萬元扣除額" example="2" suffix="人" value={descendantCount} onChange={setDescendantCount} validation={parseStrictNonNegative(descendantCount)} />
              <InputCard label="父母人數" hint="每人 138 萬元扣除額" example="0" suffix="人" value={parentCount} onChange={setParentCount} validation={parseStrictNonNegative(parentCount)} />
            </div>

            <ErrorNotice errors={estateTaxResult.errors} />
            {!estateTaxResult.errors.length && (
              <>
                <ResultBox
                  title="預估遺產稅"
                  mainValue={fmtMoney(estateTaxResult.activeTax)}
                  formula={estateTaxResult.formula}
                  lawRef={TAX_CONFIG.estateTax.lawRef}
                  effectiveLabel={
                    estateTaxResult.is2027
                      ? '2027/01/01 起新制（1,492 萬）'
                      : '2026 年以前舊制（1,333 萬）'
                  }
                  taxType="estateTax"
                  taxAmount={estateTaxResult.activeTax}
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
                    <div className="font-bold text-stone-500">2026 年以前（1,333 萬）</div>
                    <div className="text-sm font-black text-stone-900">{fmtMoney(estateTaxResult.tax2026)}</div>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                    <div className="font-bold text-emerald-800">2027 年起新制（1,492 萬）</div>
                    <div className="text-sm font-black text-emerald-950">{fmtMoney(estateTaxResult.tax2027)}</div>
                  </div>
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-3">
                    <div className="font-bold text-amber-900">新舊制差額（省稅）</div>
                    <div className="text-sm font-black text-amber-950">{fmtMoney(estateTaxResult.diff)}</div>
                  </div>
                </div>
                {estateTaxResult.total2YGift > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl border border-sky-200 bg-sky-50 p-3">
                      <div className="font-bold text-sky-900">配偶受贈按比例負擔稅額</div>
                      <div className="text-sm font-black text-sky-950">{fmtMoney(estateTaxResult.spouseShareTax)}</div>
                    </div>
                    <div className="rounded-xl border border-orange-200 bg-orange-50 p-3">
                      <div className="font-bold text-orange-900">其他繼承人受贈按比例負擔稅額</div>
                      <div className="text-sm font-black text-orange-950">{fmtMoney(estateTaxResult.heirsShareTax)}</div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* 10. 贈與 vs 繼承 vs 買賣比較 */}
        {abacusTab === 'familyCompare' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <InputCard label="標的現值／買賣價" example="20,000,000" value={familyValue} onChange={setFamilyValue} validation={parseStrictNonNegative(familyValue)} />
              <InputCard label="前次移轉現值（買賣用）" example="12,000,000" value={familyPrevValue} onChange={setFamilyPrevValue} validation={parseStrictNonNegative(familyPrevValue)} />
              <InputCard label="仲介費率（買賣用）" hint="以 2 代表 2%" suffix="%" example="2" value={familyBrokerRate} onChange={setFamilyBrokerRate} validation={parseStrictNonNegative(familyBrokerRate)} />
            </div>
            <ErrorNotice errors={familyCompareResult.errors} />
            {!familyCompareResult.errors.length && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-2xl border-2 border-amber-900/20 bg-[#fffaf0] p-4 space-y-1">
                    <div className="text-xs font-black text-amber-900">贈與過戶估算</div>
                    <div className="text-lg font-black text-amber-950">{fmtMoney(familyCompareResult.giftTotal)}</div>
                  </div>
                  <div className="rounded-2xl border-2 border-emerald-700/25 bg-emerald-50/70 p-4 space-y-1">
                    <div className="text-xs font-black text-emerald-900">繼承過戶估算</div>
                    <div className="text-lg font-black text-emerald-950">{fmtMoney(familyCompareResult.estateTotal)}</div>
                  </div>
                  <div className="rounded-2xl border-2 border-sky-700/25 bg-sky-50/70 p-4 space-y-1">
                    <div className="text-xs font-black text-sky-900">買賣過戶估算</div>
                    <div className="text-lg font-black text-sky-950">{fmtMoney(familyCompareResult.saleTotal)}</div>
                    <div className="text-[11px] text-stone-600">
                      契稅 {fmtMoney(familyCompareResult.deedTax)}＋土增 {fmtMoney(familyCompareResult.lvt)}＋仲介 {fmtMoney(familyCompareResult.brokerFee)}
                    </div>
                  </div>
                </div>
                <ResultBox
                  title="三種過戶方式稅負總覽"
                  mainValue={`贈與 ${fmtMoney(familyCompareResult.giftTotal)}／繼承 ${fmtMoney(familyCompareResult.estateTotal)}／買賣 ${fmtMoney(familyCompareResult.saleTotal)}`}
                  formula={familyCompareResult.formula}
                  lawRef={TAX_CONFIG.familyCompare.lawRef}
                  taxType="giftTax"
                  taxAmount={familyCompareResult.giftTotal}
                />
              </>
            )}
          </div>
        )}

        {/* 11. 租賃所得稅 */}
        {abacusTab === 'rentalTax' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <InputCard label="全年租金收入" example="360,000" value={annualRent} onChange={setAnnualRent} validation={parseStrictNonNegative(annualRent)} />
              <InputCard label="綜所稅邊際稅率" hint="以 12 代表 12%" suffix="%" example="12" value={rentTaxRate} onChange={setRentTaxRate} validation={parseStrictNonNegative(rentTaxRate)} />
              <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 flex items-center text-xs font-black text-amber-950">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={isPublicLandlord} onChange={(e) => setIsPublicLandlord(e.target.checked)} />
                  <span>公益出租人優惠（18萬免稅＋60%費用）</span>
                </label>
              </div>
            </div>
            <ErrorNotice errors={rentalTaxResult.errors} />
            {!rentalTaxResult.errors.length && (
              <ResultBox title="預估租賃所得稅額" mainValue={fmtMoney(rentalTaxResult.tax)} formula={rentalTaxResult.formula} lawRef={TAX_CONFIG.rentalTax.lawRef} taxType="rentalTax" taxAmount={rentalTaxResult.tax} />
            )}
          </div>
        )}

        {/* 12. 估價四大法 */}
        {abacusTab === 'appraisal' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <InputCard label="建物重置成本" example="8,000,000" value={costNew} onChange={setCostNew} validation={parseStrictNonNegative(costNew)} />
              <InputCard label="經過年數" suffix="年" example="10" value={elapsedYears} onChange={setElapsedYears} validation={parseStrictNonNegative(elapsedYears)} />
              <InputCard label="經濟耐用年數" suffix="年" example="50" value={totalLifeYears} onChange={setTotalLifeYears} validation={parseStrictNonNegative(totalLifeYears)} />
              <InputCard label="建物淨收益／年" example="600,000" value={netIncome} onChange={setNetIncome} validation={parseStrictNonNegative(netIncome)} />
              <InputCard label="比較標的價格" example="12,000,000" value={compPrice} onChange={setCompPrice} validation={parseStrictNonNegative(compPrice)} />
              <InputCard label="開發後總銷售金額" example="100,000,000" value={devTotalSales} onChange={setDevTotalSales} validation={parseStrictNonNegative(devTotalSales)} />
              <InputCard label="直接成本" example="45,000,000" value={devDirectCost} onChange={setDevDirectCost} validation={parseStrictNonNegative(devDirectCost)} />
              <InputCard label="間接成本" example="8,000,000" value={devIndirectCost} onChange={setDevIndirectCost} validation={parseStrictNonNegative(devIndirectCost)} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
                <label className="text-xs font-black text-amber-950">收益資本化率</label>
                <select value={capRate} onChange={(e) => setCapRate(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold">
                  <option value="0.02">2.0%</option>
                  <option value="0.025">2.5%</option>
                  <option value="0.03">3.0%</option>
                  <option value="0.04">4.0%</option>
                </select>
              </div>
              <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
                <label className="text-xs font-black text-amber-950">比較法調整係數</label>
                <select value={adjFactor} onChange={(e) => setAdjFactor(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold">
                  <option value="0.95">0.95（-5%）</option>
                  <option value="1">1.00（持平）</option>
                  <option value="1.05">1.05（+5%）</option>
                  <option value="1.1">1.10（+10%）</option>
                </select>
              </div>
              <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
                <label className="text-xs font-black text-amber-950">開發分析利潤率</label>
                <select value={devProfitRate} onChange={(e) => setDevProfitRate(e.target.value)} className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold">
                  <option value="0.1">10%</option>
                  <option value="0.15">15%</option>
                  <option value="0.2">20%</option>
                  <option value="0.25">25%</option>
                </select>
              </div>
            </div>

            <ErrorNotice errors={appraisalResult.errors} />
            {!appraisalResult.errors.length && (
              <ResultBox title="估價四大法試算彙整" mainValue={`成本 ${fmtMoney(appraisalResult.costValue)}`} formula={appraisalResult.formula} lawRef={TAX_CONFIG.appraisal.lawRef} />
            )}
          </div>
        )}
      </section>
    </div>
  );
}
