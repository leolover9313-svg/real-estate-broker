import React, { useMemo } from 'react';
import {
  Calculator,
  AlertTriangle,
  Calendar,
  Coins,
} from 'lucide-react';

const RATE_EFFECTIVE_YEAR_LABEL = '2026 年（民國 115 年）稅率／制度基準';

function parseNumericValue(raw) {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : 0;
  }
  const cleaned = String(raw ?? '')
    .replace(/,/g, '')
    .trim();
  if (!cleaned) return 0;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

function formatThousands(raw) {
  if (raw === '' || raw === null || raw === undefined) return '';
  const str = String(raw).replace(/,/g, '').trim();
  if (!str) return '';
  if (str === '-') return '-';

  const isNeg = str.startsWith('-');
  const body = isNeg ? str.slice(1) : str;
  const [intPart, decPart] = body.split('.');
  const formattedInt = (intPart || '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const prefix = isNeg ? '-' : '';
  return decPart !== undefined ? `${prefix}${formattedInt}.${decPart}` : `${prefix}${formattedInt}`;
}

function formatNumberDisplay(num) {
  if (!Number.isFinite(num)) return '0';
  return Math.round(num).toLocaleString('zh-TW');
}

function formatWanThousandHint(num) {
  if (!Number.isFinite(num) || num < 0) return '';
  const rounded = Math.round(num);
  if (rounded === 0) return '0 元';

  const wan = Math.floor(rounded / 10000);
  const remAfterWan = rounded % 10000;
  const qian = Math.floor(remAfterWan / 1000);
  const yuan = remAfterWan % 1000;

  const parts = [];
  if (wan > 0) parts.push(`${wan.toLocaleString('zh-TW')} 萬`);
  if (qian > 0) parts.push(`${qian} 千`);
  if (yuan > 0) parts.push(`${yuan.toLocaleString('zh-TW')} 元`);
  else if (parts.length > 0) parts.push('元');

  return `${parts.join(' ')}（${rounded.toLocaleString('zh-TW')} 元）`;
}

function MoneyField({
  label,
  value,
  onChange,
  disabled = false,
  disabledReason = '',
  placeholder = '0',
}) {
  const parsed = parseNumericValue(value);
  const isNegative = !disabled && Number.isFinite(parsed) && parsed < 0;
  const isInvalid = !disabled && value !== '' && value !== '-' && !Number.isFinite(parsed);
  const displayValue = formatThousands(value);
  const wanHint =
    !disabled && Number.isFinite(parsed) && parsed >= 0
      ? formatWanThousandHint(parsed)
      : '';

  return (
    <div
      className={`rounded-2xl border p-3.5 space-y-1.5 transition ${
        disabled
          ? 'border-stone-200 bg-stone-100/80 opacity-60'
          : isNegative || isInvalid
          ? 'border-rose-400 bg-rose-50/40'
          : 'border-amber-900/15 bg-[#fffdf9]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <label
          className={`text-xs font-black ${
            disabled ? 'text-stone-500' : 'text-amber-950'
          }`}
        >
          {label}
        </label>
        {disabled && disabledReason && (
          <span className="text-[10px] font-bold text-stone-500">
            {disabledReason}
          </span>
        )}
      </div>

      <input
        type="text"
        inputMode="decimal"
        disabled={disabled}
        value={displayValue}
        placeholder={placeholder}
        onChange={(e) => {
          const rawInput = e.target.value;
          // 允許數字、小數點與負號，移除其他字元
          const sanitized = rawInput.replace(/[^0-9.-]/g, '');
          onChange?.(sanitized);
        }}
        className={`w-full min-h-[40px] rounded-xl border px-3 py-2 text-sm font-bold focus:outline-none ${
          disabled
            ? 'border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed'
            : isNegative || isInvalid
            ? 'border-rose-500 bg-white text-rose-900 focus:border-rose-600'
            : 'border-stone-300 bg-white text-stone-900 focus:border-amber-700'
        }`}
      />

      {!disabled && wanHint && (
        <div className="text-[11px] font-bold text-amber-900/85">
          金額識別：{wanHint}
        </div>
      )}

      {isNegative && (
        <div className="text-xs font-black text-rose-700">
          金額／數值不可為負數，請輸入 0 或正數。
        </div>
      )}

      {isInvalid && (
        <div className="text-xs font-black text-rose-700">
          請輸入有效數字格式。
        </div>
      )}
    </div>
  );
}

function ResultYearBanner({ note = '' }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/90 bg-amber-50 px-3.5 py-2 text-[11px] font-black text-amber-950">
      <span className="inline-flex items-center gap-1.5">
        <Calendar className="h-3.5 w-3.5 text-amber-800 shrink-0" />
        <span>適用年度：{RATE_EFFECTIVE_YEAR_LABEL}</span>
      </span>
      {note && <span className="font-bold text-stone-600">{note}</span>}
    </div>
  );
}

export default function AbacusScene({
  abacusTab = 'landTax',
  setAbacusTab,
  landTaxMode = 'progressive',
  setLandTaxMode,
  taxableLandValue = '10000000',
  setTaxableLandValue,
  startingUnitValue = '1000000',
  setStartingUnitValue,
  currentLandValue = '15000000',
  setCurrentLandValue,
  prevLandValue = '10000000',
  setPrevLandValue,
  landValueTaxMode = 'onceLife10',
  setLandValueTaxMode,
  longHoldReduction = '0',
  setLongHoldReduction,
  deedBaseValue = '5000000',
  setDeedBaseValue,
  deedRate = '0.06',
  setDeedRate,
  salePrice = '18000000',
  setSalePrice,
  buyCost = '12000000',
  setBuyCost,
  transferExpense = '800000',
  setTransferExpense,
  incomeTaxMode = '0.35',
  setIncomeTaxMode,
  houseCurrentValue = '2000000',
  setHouseCurrentValue,
  houseTaxRate = '0.032',
  setHouseTaxRate,
  costNew = '8000000',
  setCostNew,
  elapsedYears = '10',
  setElapsedYears,
  totalLifeYears = '50',
  setTotalLifeYears,
  netIncome = '600000',
  setNetIncome,
  capRate = '0.025',
  setCapRate,
  compPrice = '12000000',
  setCompPrice,
  adjFactor = '1.05',
  setAdjFactor,
  devTotalSales = '100000000',
  setDevTotalSales,
  devDirectCost = '45000000',
  setDevDirectCost,
  devIndirectCost = '8000000',
  setDevIndirectCost,
  devInterestRate = '0.04',
  setDevInterestRate,
  devProfitRate = '0.15',
  setDevProfitRate,
}) {
  const tabs = [
    { key: 'landTax', label: '地價稅' },
    { key: 'landValueTax', label: '土地增值稅' },
    { key: 'deedTax', label: '契稅' },
    { key: 'incomeTax', label: '房地合一稅' },
    { key: 'houseTax', label: '房屋稅' },
    { key: 'appraisal', label: '估價四大法' },
  ];

  // 1. 地價稅計算
  const landTaxCalc = useMemo(() => {
    const tv = parseNumericValue(taxableLandValue);
    const base = parseNumericValue(startingUnitValue);
    const negs = [];
    if (Number.isFinite(tv) && tv < 0) negs.push('課稅地價總額');
    if (landTaxMode === 'progressive' && Number.isFinite(base) && base < 0) {
      negs.push('累進起點地價');
    }

    if (negs.length > 0) {
      return {
        error: `以下欄位不可為負數：${negs.join('、')}。請修正後再查看計算結果。`,
        tax: null,
        detail: '',
      };
    }

    const safeTv = Number.isFinite(tv) ? tv : 0;
    if (landTaxMode === 'selfUse2') {
      return {
        error: '',
        tax: safeTv * 0.002,
        detail: `自用住宅用地優惠稅率 2‰（0.2%）：${formatNumberDisplay(safeTv)} × 0.002`,
      };
    }

    const safeBase = Number.isFinite(base) && base > 0 ? base : 1000000;
    const multiples = safeTv / safeBase;
    let rate = 0.01;
    let deduction = 0;

    if (multiples > 21) {
      rate = 0.055;
      deduction = safeBase * 0.545;
    } else if (multiples > 16) {
      rate = 0.045;
      deduction = safeBase * 0.335;
    } else if (multiples > 11) {
      rate = 0.035;
      deduction = safeBase * 0.175;
    } else if (multiples > 6) {
      rate = 0.025;
      deduction = safeBase * 0.065;
    } else if (multiples > 1) {
      rate = 0.015;
      deduction = safeBase * 0.005;
    }

    const tax = Math.max(0, safeTv * rate - deduction);
    return {
      error: '',
      tax,
      detail: `累進倍數 ${multiples.toFixed(2)} 倍（累進起點地價 ${formatNumberDisplay(safeBase)} 元），適用稅率 ${(rate * 100).toFixed(1)}%，累進差額 ${formatNumberDisplay(deduction)} 元`,
    };
  }, [taxableLandValue, startingUnitValue, landTaxMode]);

  // 2. 土地增值稅計算
  const landValueTaxCalc = useMemo(() => {
    const cur = parseNumericValue(currentLandValue);
    const prev = parseNumericValue(prevLandValue);
    const red = parseNumericValue(longHoldReduction);

    const negs = [];
    if (Number.isFinite(cur) && cur < 0) negs.push('申報移轉現值');
    if (Number.isFinite(prev) && prev < 0) negs.push('原規定地價／前次移轉現值');
    if (landValueTaxMode === 'general' && Number.isFinite(red) && red < 0) {
      negs.push('長期持有減徵金額');
    }

    if (negs.length > 0) {
      return {
        error: `以下欄位不可為負數：${negs.join('、')}。請修正後再查看計算結果。`,
        gain: null,
        tax: null,
        detail: '',
      };
    }

    const safeCur = Number.isFinite(cur) ? cur : 0;
    const safePrev = Number.isFinite(prev) ? prev : 0;
    const safeRed =
      landValueTaxMode === 'general' && Number.isFinite(red) ? red : 0;

    const rawGain = safeCur - safePrev;
    const netGain = Math.max(0, rawGain - safeRed);

    let tax = 0;
    let detail = '';

    if (landValueTaxMode === 'onceLife10' || landValueTaxMode === 'oneHouse10') {
      tax = netGain * 0.1;
      detail =
        landValueTaxMode === 'onceLife10'
          ? '一生一次自用住宅用地稅率 10%'
          : '一生一屋自用住宅用地稅率 10%';
    } else {
      if (netGain <= safePrev) {
        tax = netGain * 0.2;
        detail = '一般用地第一級稅率 20%（漲價倍數未逾 1 倍）';
      } else if (netGain <= safePrev * 2) {
        tax = netGain * 0.3 - safePrev * 0.1;
        detail = '一般用地第二級稅率 30%（漲價倍數逾 1 倍未達 2 倍）';
      } else {
        tax = netGain * 0.4 - safePrev * 0.3;
        detail = '一般用地第三級稅率 40%（漲價倍數逾 2 倍）';
      }
    }

    return {
      error: '',
      gain: netGain,
      tax: Math.max(0, tax),
      detail,
    };
  }, [currentLandValue, prevLandValue, longHoldReduction, landValueTaxMode]);

  // 3. 契稅計算
  const deedTaxCalc = useMemo(() => {
    const base = parseNumericValue(deedBaseValue);
    const rate = Number(deedRate) || 0.06;
    if (Number.isFinite(base) && base < 0) {
      return {
        error: '契稅課稅現值不可為負數，請修正後再查看計算結果。',
        tax: null,
      };
    }
    const safeBase = Number.isFinite(base) ? base : 0;
    return {
      error: '',
      tax: safeBase * rate,
    };
  }, [deedBaseValue, deedRate]);

  // 4. 房地合一稅計算
  const incomeTaxCalc = useMemo(() => {
    const sp = parseNumericValue(salePrice);
    const bc = parseNumericValue(buyCost);
    const te = parseNumericValue(transferExpense);
    const rate = Number(incomeTaxMode) || 0;

    const negs = [];
    if (Number.isFinite(sp) && sp < 0) negs.push('成交價額');
    if (Number.isFinite(bc) && bc < 0) negs.push('取得成本');
    if (Number.isFinite(te) && te < 0) negs.push('可減除移轉費用');

    if (negs.length > 0) {
      return {
        error: `以下欄位不可為負數：${negs.join('、')}。請修正後再查看計算結果。`,
        profit: null,
        tax: null,
      };
    }

    const safeSp = Number.isFinite(sp) ? sp : 0;
    const safeBc = Number.isFinite(bc) ? bc : 0;
    const safeTe = Number.isFinite(te) ? te : 0;
    const profit = Math.max(0, safeSp - safeBc - safeTe);
    return {
      error: '',
      profit,
      tax: profit * rate,
    };
  }, [salePrice, buyCost, transferExpense, incomeTaxMode]);

  // 5. 房屋稅計算
  const houseTaxCalc = useMemo(() => {
    const hv = parseNumericValue(houseCurrentValue);
    const rate = Number(houseTaxRate) || 0.032;
    if (Number.isFinite(hv) && hv < 0) {
      return {
        error: '房屋現值不可為負數，請修正後再查看計算結果。',
        tax: null,
      };
    }
    const safeHv = Number.isFinite(hv) ? hv : 0;
    return {
      error: '',
      tax: safeHv * rate,
    };
  }, [houseCurrentValue, houseTaxRate]);

  // 6. 估價四大法計算
  const appraisalCalc = useMemo(() => {
    const cn = parseNumericValue(costNew);
    const ey = parseNumericValue(elapsedYears);
    const ly = parseNumericValue(totalLifeYears);
    const ni = parseNumericValue(netIncome);
    const cr = Number(capRate) || 0.025;
    const cp = parseNumericValue(compPrice);
    const af = Number(adjFactor) || 1;
    const ts = parseNumericValue(devTotalSales);
    const dc = parseNumericValue(devDirectCost);
    const ic = parseNumericValue(devIndirectCost);
    const ir = Number(devInterestRate) || 0.04;
    const pr = Number(devProfitRate) || 0.15;

    const negs = [];
    if (Number.isFinite(cn) && cn < 0) negs.push('建物重置成本');
    if (Number.isFinite(ey) && ey < 0) negs.push('經過年數');
    if (Number.isFinite(ly) && ly < 0) negs.push('經濟耐用年數');
    if (Number.isFinite(ni) && ni < 0) negs.push('淨收益');
    if (Number.isFinite(cp) && cp < 0) negs.push('比較標的價格');
    if (Number.isFinite(ts) && ts < 0) negs.push('開發後總銷售金額');
    if (Number.isFinite(dc) && dc < 0) negs.push('直接成本');
    if (Number.isFinite(ic) && ic < 0) negs.push('間接成本');

    if (negs.length > 0) {
      return {
        error: `以下欄位不可為負數：${negs.join('、')}。請修正後再查看計算結果。`,
        costValue: null,
        incomeValue: null,
        compValue: null,
        devLandValue: null,
      };
    }

    const safeCn = Number.isFinite(cn) ? cn : 0;
    const safeEy = Number.isFinite(ey) ? ey : 0;
    const safeLy = Number.isFinite(ly) && ly > 0 ? ly : 50;
    const safeNi = Number.isFinite(ni) ? ni : 0;
    const safeCp = Number.isFinite(cp) ? cp : 0;
    const safeTs = Number.isFinite(ts) ? ts : 0;
    const safeDc = Number.isFinite(dc) ? dc : 0;
    const safeIc = Number.isFinite(ic) ? ic : 0;

    const depRatio = Math.min(1, safeEy / safeLy);
    const costValue = Math.max(0, safeCn * (1 - depRatio));
    const incomeValue = cr > 0 ? safeNi / cr : 0;
    const compValue = safeCp * af;
    const devLandValue =
      (safeTs - safeDc - safeIc) / (1 + ir + pr);

    return {
      error: '',
      costValue,
      incomeValue,
      compValue,
      devLandValue,
    };
  }, [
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
  ]);

  const isProgressiveDisabled = landTaxMode !== 'progressive';
  const isLongHoldDisabled = landValueTaxMode !== 'general';

  return (
    <div className="space-y-4">
      <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/10 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <Calculator className="h-5 w-5 text-amber-800 shrink-0" />
            <h1 className="text-base sm:text-xl font-black text-amber-950 truncate">
              神算錢莊．稅費與估價公式精算
            </h1>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300 px-3 py-1 text-xs font-black text-amber-950 whitespace-nowrap">
            <Coins className="h-3.5 w-3.5 text-amber-800 shrink-0" />
            <span>{RATE_EFFECTIVE_YEAR_LABEL}</span>
          </span>
        </div>

        {/* 計算項目切換 */}
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setAbacusTab?.(t.key)}
              className={`min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                abacusTab === t.key
                  ? 'bg-amber-900 text-amber-50'
                  : 'bg-[#fffaf0] text-stone-800 border border-amber-900/15 hover:bg-amber-100/70'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 1. 地價稅 */}
        {abacusTab === 'landTax' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setLandTaxMode?.('progressive')}
                className={`min-h-[34px] rounded-xl px-3 py-1.5 text-xs font-black cursor-pointer ${
                  landTaxMode === 'progressive'
                    ? 'bg-amber-800 text-amber-50'
                    : 'bg-white border border-stone-300 text-stone-700'
                }`}
              >
                一般用地累進稅率（10‰～55‰）
              </button>
              <button
                type="button"
                onClick={() => setLandTaxMode?.('selfUse2')}
                className={`min-h-[34px] rounded-xl px-3 py-1.5 text-xs font-black cursor-pointer ${
                  landTaxMode === 'selfUse2'
                    ? 'bg-amber-800 text-amber-50'
                    : 'bg-white border border-stone-300 text-stone-700'
                }`}
              >
                自用住宅用地優惠稅率（2‰）
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <MoneyField
                label="課稅地價總額（元）"
                value={taxableLandValue}
                onChange={setTaxableLandValue}
              />
              <MoneyField
                label="累進起點地價（元）"
                value={startingUnitValue}
                onChange={setStartingUnitValue}
                disabled={isProgressiveDisabled}
                disabledReason="自用住宅 2‰ 模式不適用"
              />
            </div>

            {landTaxCalc.error ? (
              <div className="rounded-2xl border-2 border-rose-400 bg-rose-50 p-4 text-xs sm:text-sm font-black text-rose-900 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-700 shrink-0" />
                <span>{landTaxCalc.error}</span>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-amber-900/20 bg-[#fffaf0] p-4 space-y-2.5">
                <ResultYearBanner note="地方稅法規／土地稅法" />
                <div className="text-base sm:text-lg font-black text-amber-950">
                  預估應納地價稅：{formatNumberDisplay(landTaxCalc.tax)} 元
                  <span className="ml-2 text-xs font-extrabold text-amber-800">
                    （{formatWanThousandHint(landTaxCalc.tax)}）
                  </span>
                </div>
                <div className="text-xs text-stone-700">{landTaxCalc.detail}</div>
              </div>
            )}
          </div>
        )}

        {/* 2. 土地增值稅 */}
        {abacusTab === 'landValueTax' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'onceLife10', label: '一生一次自用住宅（10%）' },
                { key: 'oneHouse10', label: '一生一屋自用住宅（10%）' },
                { key: 'general', label: '一般用地累進稅率（20%～40%）' },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setLandValueTaxMode?.(m.key)}
                  className={`min-h-[34px] rounded-xl px-3 py-1.5 text-xs font-black cursor-pointer ${
                    landValueTaxMode === m.key
                      ? 'bg-amber-800 text-amber-50'
                      : 'bg-white border border-stone-300 text-stone-700'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <MoneyField
                label="申報移轉現值（元）"
                value={currentLandValue}
                onChange={setCurrentLandValue}
              />
              <MoneyField
                label="原規定地價／前次移轉現值（元）"
                value={prevLandValue}
                onChange={setPrevLandValue}
              />
              <MoneyField
                label="長期持有減徵金額（元）"
                value={longHoldReduction}
                onChange={setLongHoldReduction}
                disabled={isLongHoldDisabled}
                disabledReason="自用住宅 10% 模式不適用"
              />
            </div>

            {landValueTaxCalc.error ? (
              <div className="rounded-2xl border-2 border-rose-400 bg-rose-50 p-4 text-xs sm:text-sm font-black text-rose-900 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-700 shrink-0" />
                <span>{landValueTaxCalc.error}</span>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-amber-900/20 bg-[#fffaf0] p-4 space-y-2.5">
                <ResultYearBanner note="土地稅法第 33、34、34-1 條" />
                <div className="text-base sm:text-lg font-black text-amber-950">
                  預估土地增值稅：{formatNumberDisplay(landValueTaxCalc.tax)} 元
                  <span className="ml-2 text-xs font-extrabold text-amber-800">
                    （{formatWanThousandHint(landValueTaxCalc.tax)}）
                  </span>
                </div>
                <div className="text-xs text-stone-700">
                  漲價總數額：{formatNumberDisplay(landValueTaxCalc.gain)} 元 ｜ {landValueTaxCalc.detail}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. 契稅 */}
        {abacusTab === 'deedTax' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <MoneyField
                label="契稅課稅現值（元）"
                value={deedBaseValue}
                onChange={setDeedBaseValue}
              />
              <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
                <label className="text-xs font-black text-amber-950">
                  契稅稅率
                </label>
                <select
                  value={deedRate}
                  onChange={(e) => setDeedRate?.(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-bold text-stone-900"
                >
                  <option value="0.06">買賣／贈與／占有（6%）</option>
                  <option value="0.04">設定典權（4%）</option>
                  <option value="0.02">交換／分割／交換取得（2%）</option>
                </select>
              </div>
            </div>

            {deedTaxCalc.error ? (
              <div className="rounded-2xl border-2 border-rose-400 bg-rose-50 p-4 text-xs sm:text-sm font-black text-rose-900 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-700 shrink-0" />
                <span>{deedTaxCalc.error}</span>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-amber-900/20 bg-[#fffaf0] p-4 space-y-2.5">
                <ResultYearBanner note="契稅條例第 3 條" />
                <div className="text-base sm:text-lg font-black text-amber-950">
                  預估應納契稅：{formatNumberDisplay(deedTaxCalc.tax)} 元
                  <span className="ml-2 text-xs font-extrabold text-amber-800">
                    （{formatWanThousandHint(deedTaxCalc.tax)}）
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 4. 房地合一稅 */}
        {abacusTab === 'incomeTax' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <MoneyField
                label="成交價額（元）"
                value={salePrice}
                onChange={setSalePrice}
              />
              <MoneyField
                label="取得成本（元）"
                value={buyCost}
                onChange={setBuyCost}
              />
              <MoneyField
                label="可減除移轉費用（元）"
                value={transferExpense}
                onChange={setTransferExpense}
              />
              <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
                <label className="text-xs font-black text-amber-950">
                  適用稅率級距
                </label>
                <select
                  value={incomeTaxMode}
                  onChange={(e) => setIncomeTaxMode?.(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-bold text-stone-900"
                >
                  <option value="0.45">持有 2 年以內（45%）</option>
                  <option value="0.35">持有逾 2 年未逾 5 年（35%）</option>
                  <option value="0.20">持有逾 5 年未逾 10 年（20%）</option>
                  <option value="0.15">持有逾 10 年（15%）</option>
                </select>
              </div>
            </div>

            {incomeTaxCalc.error ? (
              <div className="rounded-2xl border-2 border-rose-400 bg-rose-50 p-4 text-xs sm:text-sm font-black text-rose-900 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-700 shrink-0" />
                <span>{incomeTaxCalc.error}</span>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-amber-900/20 bg-[#fffaf0] p-4 space-y-2.5">
                <ResultYearBanner note="所得稅法第 14-4 條" />
                <div className="text-base sm:text-lg font-black text-amber-950">
                  預估房地合一稅：{formatNumberDisplay(incomeTaxCalc.tax)} 元
                  <span className="ml-2 text-xs font-extrabold text-amber-800">
                    （{formatWanThousandHint(incomeTaxCalc.tax)}）
                  </span>
                </div>
                <div className="text-xs text-stone-700">
                  課稅所得淨額：{formatNumberDisplay(incomeTaxCalc.profit)} 元
                </div>
              </div>
            )}
          </div>
        )}

        {/* 5. 房屋稅 */}
        {abacusTab === 'houseTax' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <MoneyField
                label="房屋現值（元）"
                value={houseCurrentValue}
                onChange={setHouseCurrentValue}
              />
              <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
                <label className="text-xs font-black text-amber-950">
                  房屋稅率
                </label>
                <select
                  value={houseTaxRate}
                  onChange={(e) => setHouseTaxRate?.(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-bold text-stone-900"
                >
                  <option value="0.012">住家用自住／公益出租（1.2%）</option>
                  <option value="0.01">全國單一自住房屋現值達標（1.0%）</option>
                  <option value="0.032">非自住住家用參考稅率（3.2%）</option>
                  <option value="0.03">營業用房屋稅率（3.0%）</option>
                </select>
              </div>
            </div>

            {houseTaxCalc.error ? (
              <div className="rounded-2xl border-2 border-rose-400 bg-rose-50 p-4 text-xs sm:text-sm font-black text-rose-900 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-700 shrink-0" />
                <span>{houseTaxCalc.error}</span>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-amber-900/20 bg-[#fffaf0] p-4 space-y-2.5">
                <ResultYearBanner note="房屋稅條例第 5 條" />
                <div className="text-base sm:text-lg font-black text-amber-950">
                  預估年度房屋稅：{formatNumberDisplay(houseTaxCalc.tax)} 元
                  <span className="ml-2 text-xs font-extrabold text-amber-800">
                    （{formatWanThousandHint(houseTaxCalc.tax)}）
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 6. 估價四大法 */}
        {abacusTab === 'appraisal' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <MoneyField
                label="建物重置成本（元）"
                value={costNew}
                onChange={setCostNew}
              />
              <MoneyField
                label="經過年數（年）"
                value={elapsedYears}
                onChange={setElapsedYears}
              />
              <MoneyField
                label="經濟耐用年數（年）"
                value={totalLifeYears}
                onChange={setTotalLifeYears}
              />
              <MoneyField
                label="建物淨收益（元／年）"
                value={netIncome}
                onChange={setNetIncome}
              />
              <MoneyField
                label="比較標的價格（元）"
                value={compPrice}
                onChange={setCompPrice}
              />
              <MoneyField
                label="開發後總銷售金額（元）"
                value={devTotalSales}
                onChange={setDevTotalSales}
              />
              <MoneyField
                label="直接成本（元）"
                value={devDirectCost}
                onChange={setDevDirectCost}
              />
              <MoneyField
                label="間接成本（元）"
                value={devIndirectCost}
                onChange={setDevIndirectCost}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
                <label className="text-xs font-black text-amber-950">
                  收益資本化率
                </label>
                <select
                  value={capRate}
                  onChange={(e) => setCapRate?.(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-bold text-stone-900"
                >
                  <option value="0.02">2.0%</option>
                  <option value="0.025">2.5%</option>
                  <option value="0.03">3.0%</option>
                  <option value="0.04">4.0%</option>
                </select>
              </div>

              <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
                <label className="text-xs font-black text-amber-950">
                  比較法調整係數
                </label>
                <select
                  value={adjFactor}
                  onChange={(e) => setAdjFactor?.(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-bold text-stone-900"
                >
                  <option value="0.95">0.95（-5%）</option>
                  <option value="1">1.00（持平）</option>
                  <option value="1.05">1.05（+5%）</option>
                  <option value="1.1">1.10（+10%）</option>
                </select>
              </div>

              <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
                <label className="text-xs font-black text-amber-950">
                  開發分析利潤率
                </label>
                <select
                  value={devProfitRate}
                  onChange={(e) => setDevProfitRate?.(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-bold text-stone-900"
                >
                  <option value="0.1">10%</option>
                  <option value="0.15">15%</option>
                  <option value="0.2">20%</option>
                  <option value="0.25">25%</option>
                </select>
              </div>
            </div>

            {appraisalCalc.error ? (
              <div className="rounded-2xl border-2 border-rose-400 bg-rose-50 p-4 text-xs sm:text-sm font-black text-rose-900 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-700 shrink-0" />
                <span>{appraisalCalc.error}</span>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-amber-900/20 bg-[#fffaf0] p-4 space-y-3">
                <ResultYearBanner note="不動產估價技術規則" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                  <div className="rounded-xl bg-white border border-amber-900/10 p-3 space-y-1">
                    <div className="font-black text-amber-950">
                      成本法試算：{formatNumberDisplay(appraisalCalc.costValue)} 元
                    </div>
                    <div className="text-[11px] text-amber-800 font-bold">
                      {formatWanThousandHint(appraisalCalc.costValue)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border border-amber-900/10 p-3 space-y-1">
                    <div className="font-black text-amber-950">
                      收益法試算：{formatNumberDisplay(appraisalCalc.incomeValue)} 元
                    </div>
                    <div className="text-[11px] text-amber-800 font-bold">
                      {formatWanThousandHint(appraisalCalc.incomeValue)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border border-amber-900/10 p-3 space-y-1">
                    <div className="font-black text-amber-950">
                      比較法試算：{formatNumberDisplay(appraisalCalc.compValue)} 元
                    </div>
                    <div className="text-[11px] text-amber-800 font-bold">
                      {formatWanThousandHint(appraisalCalc.compValue)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border border-amber-900/10 p-3 space-y-1">
                    <div className="font-black text-amber-950">
                      土地開發分析法試算：{formatNumberDisplay(appraisalCalc.devLandValue)} 元
                    </div>
                    <div className="text-[11px] text-amber-800 font-bold">
                      {formatWanThousandHint(appraisalCalc.devLandValue)}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
