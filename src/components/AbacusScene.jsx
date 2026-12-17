import React, { useMemo, useState } from 'react';
import {
  Calculator,
  Landmark,
  Home,
  TrendingUp,
  Building2,
  RefreshCw,
  Info,
  AlertTriangle,
} from 'lucide-react';

function parseNum(val, fallback = 0) {
  const n = Number(String(val ?? '').replace(/,/g, '').trim());
  return Number.isFinite(n) ? n : fallback;
}

function formatTwd(num) {
  const rounded = Math.round(Number.isFinite(num) ? num : 0);
  return `NT$ ${rounded.toLocaleString('zh-Hant-TW')}`;
}

export default function AbacusScene({
  abacusTab,
  setAbacusTab,
  landTaxMode,
  setLandTaxMode,
  taxableLandValue,
  setTaxableLandValue,
  startingUnitValue,
  setStartingUnitValue,
  currentLandValue,
  setCurrentLandValue,
  prevLandValue,
  setPrevLandValue,
  landValueTaxMode,
  setLandValueTaxMode,
  longHoldReduction,
  setLongHoldReduction,
  deedBaseValue,
  setDeedBaseValue,
  deedRate,
  setDeedRate,
  salePrice,
  setSalePrice,
  buyCost,
  setBuyCost,
  transferExpense,
  setTransferExpense,
  incomeTaxMode,
  setIncomeTaxMode,
  houseCurrentValue,
  setHouseCurrentValue,
  houseTaxRate,
  setHouseTaxRate,
  costNew,
  setCostNew,
  elapsedYears,
  setElapsedYears,
  totalLifeYears,
  setTotalLifeYears,
  netIncome,
  setNetIncome,
  capRate,
  setCapRate,
  compPrice,
  setCompPrice,
  adjFactor,
  setAdjFactor,
  devTotalSales,
  setDevTotalSales,
  devDirectCost,
  setDevDirectCost,
  devIndirectCost,
  setDevIndirectCost,
  devInterestRate,
  setDevInterestRate,
  devProfitRate,
  setDevProfitRate,
}) {
  // 土地增值稅擴充狀態：物價指數（預設 100）與移轉／取得情境
  const [cpiIndex, setCpiIndex] = useState('100');
  const [landValueCase, setLandValueCase] = useState('normal'); // normal | inherited | spouseGift | agriNonTax

  // 房地合一重購退稅擴充狀態
  const [rebuyPrice, setRebuyPrice] = useState('22000000');
  const [paidRealtorTax, setPaidRealtorTax] = useState('');
  const [withinTwoYears, setWithinTwoYears] = useState('yes'); // yes | no

  const tabs = [
    { key: 'landTax', label: '地價稅', icon: Landmark },
    { key: 'landValueTax', label: '土地增值稅', icon: TrendingUp },
    { key: 'deedTax', label: '契稅', icon: Home },
    { key: 'incomeTax', label: '房地合一＋重購退稅', icon: Calculator },
    { key: 'houseTax', label: '房屋稅 2.0', icon: Building2 },
    { key: 'appraisal', label: '估價四大法', icon: Calculator },
  ];

  // 1. 地價稅試算
  const landTaxResult = useMemo(() => {
    const val = Math.max(0, parseNum(taxableLandValue));
    const unit = Math.max(1, parseNum(startingUnitValue, 1000000));

    if (landTaxMode === 'selfUse') {
      return {
        tax: val * 0.002,
        rateLabel: '2‰（自用住宅用地）',
        note: '需符合設籍、無出租／營業、都市不逾 300㎡／非都市不逾 700㎡、一處為限，且於開徵 40 日前（9/22 前）申請。',
      };
    }

    if (landTaxMode === 'publicBuilding') {
      return {
        tax: val * 0.006,
        rateLabel: '6‰（公共設施保留地仍作建築使用）',
        note: '公共設施保留地在保留期間仍為建築使用者，按 6‰ 計徵（自用住宅用地仍按 2‰）。',
      };
    }

    if (landTaxMode === 'publicExempt') {
      return {
        tax: 0,
        rateLabel: '免徵（公共設施保留地未作使用且隔離）',
        note: '公共設施保留地在保留期間未作任何使用，並與使用中之土地隔離者，免徵地價稅。',
      };
    }

    // 一般用地累進稅率（10‰ ~ 55‰）
    const multiples = val / unit;
    let tax = 0;
    let topRate = '10‰';

    if (multiples <= 5) {
      tax = val * 0.01;
      topRate = '10‰';
    } else if (multiples <= 10) {
      tax = unit * 5 * 0.01 + (val - unit * 5) * 0.015;
      topRate = '15‰';
    } else if (multiples <= 15) {
      tax =
        unit * 5 * 0.01 +
        unit * 5 * 0.015 +
        (val - unit * 10) * 0.025;
      topRate = '25‰';
    } else if (multiples <= 20) {
      tax =
        unit * 5 * 0.01 +
        unit * 5 * 0.015 +
        unit * 5 * 0.025 +
        (val - unit * 15) * 0.035;
      topRate = '35‰';
    } else if (multiples <= 25) {
      tax =
        unit * 5 * 0.01 +
        unit * 5 * 0.015 +
        unit * 5 * 0.025 +
        unit * 5 * 0.035 +
        (val - unit * 20) * 0.045;
      topRate = '45‰';
    } else {
      tax =
        unit * 5 * 0.01 +
        unit * 5 * 0.015 +
        unit * 5 * 0.025 +
        unit * 5 * 0.035 +
        unit * 5 * 0.045 +
        (val - unit * 25) * 0.055;
      topRate = '55‰';
    }

    return {
      tax,
      rateLabel: `一般累進（最高適用 ${topRate}，約 ${multiples.toFixed(1)} 倍起跳地價）`,
      note: '一般用地採累進稅率 10‰ 至 55‰；若符合自用住宅或公設保留地條件，可切換上方模式試算。',
    };
  }, [landTaxMode, taxableLandValue, startingUnitValue]);

  // 2. 土地增值稅試算（含物價指數調整、繼承重算與不課徵情境）
  const landValueTaxResult = useMemo(() => {
    const curr = Math.max(0, parseNum(currentLandValue));
    const prev = Math.max(0, parseNum(prevLandValue));
    const cpi = Math.max(1, parseNum(cpiIndex, 100));
    const reductionRate = Math.min(
      0.5,
      Math.max(0, parseNum(longHoldReduction, 0))
    );

    // 若選擇「繼承後再出售」，前次現值以繼承時重新起算，先前漲價歸零
    const effectivePrev = landValueCase === 'inherited' ? prev : prev;
    const adjustedPrev = effectivePrev * (cpi / 100);
    const rawGain = Math.max(0, curr - adjustedPrev);
    const netGain = rawGain * (1 - reductionRate);

    if (landValueCase === 'spouseGift') {
      return {
        adjustedPrev,
        gain: rawGain,
        tax: 0,
        statusBadge: '得申請不課徵（暫緩課稅）',
        note: '配偶相互贈與土地得申請不課徵土增稅；但未來再移轉第三人時，需追溯至原前次移轉現值計算漲價總數額。',
      };
    }

    if (landValueCase === 'agriNonTax') {
      return {
        adjustedPrev,
        gain: rawGain,
        tax: 0,
        statusBadge: '得申請不課徵（農地作農業使用）',
        note: '作農業使用之農業用地移轉自然人得申請不課徵；若未依規定作農業使用或遭違規使用，可能面臨追繳或列管。',
      };
    }

    let tax = 0;
    let rateText = '一般稅率（20% / 30% / 40%）';

    if (landValueTaxMode === 'selfUse10') {
      tax = netGain * 0.1;
      rateText = '一生一次自用住宅用地優惠稅率（10%）';
    } else if (landValueTaxMode === 'onceLife10') {
      tax = netGain * 0.1;
      rateText = '一生一屋自用住宅用地優惠稅率（10%）';
    } else {
      // 簡化一般累進估算示意
      if (adjustedPrev > 0) {
        const multiple = netGain / adjustedPrev;
        if (multiple < 1) {
          tax = netGain * 0.2;
          rateText = '一般用地稅率（漲價倍數未達 1 倍，20%）';
        } else if (multiple < 2) {
          tax = adjustedPrev * 0.2 + (netGain - adjustedPrev) * 0.3;
          rateText = '一般用地稅率（漲價倍數 1～2 倍，20%／30%）';
        } else {
          tax =
            adjustedPrev * 0.2 +
            adjustedPrev * 0.3 +
            (netGain - adjustedPrev * 2) * 0.4;
          rateText = '一般用地稅率（漲價倍數逾 2 倍，20%／30%／40%）';
        }
      } else {
        tax = netGain * 0.2;
      }
    }

    return {
      adjustedPrev,
      gain: netGain,
      tax,
      statusBadge: rateText,
      note:
        landValueCase === 'inherited'
          ? '【繼承後再售出】因繼承移轉已免徵土增稅，本次以繼承時公告現值為起點重新計算漲價；另提醒：物價指數調整屬土地增值稅法定機制，舊制財產交易所得則屬房屋所得稅範疇。'
          : '物價指數調整為土地增值稅計算機制（前次現值 × 物價指數 ÷ 100）；若為房屋出售之「舊制財產交易所得」，則依房屋評定現值或實際成本核實認定，兩者不要混淆。',
    };
  }, [
    currentLandValue,
    prevLandValue,
    cpiIndex,
    landValueCase,
    landValueTaxMode,
    longHoldReduction,
  ]);

  // 3. 契稅試算
  const deedTaxResult = useMemo(() => {
    const base = Math.max(0, parseNum(deedBaseValue));
    const rate = Math.max(0, parseNum(deedRate, 0.06));
    return base * rate;
  }, [deedBaseValue, deedRate]);

  // 4. 房地合一稅＋重購退稅試算
  const incomeTaxResult = useMemo(() => {
    const sale = Math.max(0, parseNum(salePrice));
    const buy = Math.max(0, parseNum(buyCost));
    const exp = Math.max(0, parseNum(transferExpense));
    const rate = Math.max(0, parseNum(incomeTaxMode, 0.35));

    const gain = Math.max(0, sale - buy - exp);
    const estimatedTax = gain * rate;
    const baseTaxForRefund =
      String(paidRealtorTax ?? '').trim() !== ''
        ? Math.max(0, parseNum(paidRealtorTax))
        : estimatedTax;

    const rebuy = Math.max(0, parseNum(rebuyPrice));
    const isSmallToLarge = sale > 0 && rebuy >= sale;
    const ratio = sale > 0 ? Math.min(1, rebuy / sale) : 0;

    let refundAmount = 0;
    let rebuyModeLabel = '';

    if (withinTwoYears === 'no') {
      refundAmount = 0;
      rebuyModeLabel = '逾 2 年期間（原則不符合重購退稅／扣抵時限）';
    } else if (sale <= 0 || rebuy <= 0) {
      refundAmount = 0;
      rebuyModeLabel = '請輸入出售價額與重購價額';
    } else if (isSmallToLarge) {
      refundAmount = baseTaxForRefund;
      rebuyModeLabel = '小換大（重購價額 ≥ 出售價額）→ 可全額退稅／扣抵';
    } else {
      refundAmount = baseTaxForRefund * ratio;
      rebuyModeLabel = `大換小（重購價額 ＜ 出售價額）→ 按比例（${(
        ratio * 100
      ).toFixed(1)}%）退稅／扣抵`;
    }

    return {
      gain,
      estimatedTax,
      baseTaxForRefund,
      refundAmount,
      netAfterRefund: Math.max(0, baseTaxForRefund - refundAmount),
      rebuyModeLabel,
    };
  }, [
    salePrice,
    buyCost,
    transferExpense,
    incomeTaxMode,
    paidRealtorTax,
    rebuyPrice,
    withinTwoYears,
  ]);

  // 5. 房屋稅試算
  const houseTaxResult = useMemo(() => {
    const val = Math.max(0, parseNum(houseCurrentValue));
    const rate = Math.max(0, parseNum(houseTaxRate, 0.032));
    return val * rate;
  }, [houseCurrentValue, houseTaxRate]);

  // 6. 估價四大法試算
  const appraisalResult = useMemo(() => {
    const cNew = Math.max(0, parseNum(costNew));
    const elapsed = Math.max(0, parseNum(elapsedYears));
    const life = Math.max(1, parseNum(totalLifeYears, 50));
    const costValue = cNew * Math.max(0, 1 - elapsed / life);

    const inc = Math.max(0, parseNum(netIncome));
    const r = Math.max(0.0001, parseNum(capRate, 0.025));
    const incomeValue = inc / r;

    const comp = Math.max(0, parseNum(compPrice));
    const adj = Math.max(0, parseNum(adjFactor, 1));
    const compValue = comp * adj;

    const totalSales = Math.max(0, parseNum(devTotalSales));
    const directCost = Math.max(0, parseNum(devDirectCost));
    const indirectCost = Math.max(0, parseNum(devIndirectCost));
    const intRate = Math.max(0, parseNum(devInterestRate));
    const profRate = Math.max(0, parseNum(devProfitRate));
    const denom = 1 + intRate + profRate;
    const landDevValue =
      denom > 0 ? (totalSales - directCost - indirectCost) / denom : 0;

    return {
      costValue,
      incomeValue,
      compValue,
      landDevValue,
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

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 頂部標題與分頁切換 */}
      <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-amber-900/10 pb-3">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-amber-800 shrink-0" />
            <h1 className="text-base sm:text-xl font-black text-amber-950">
              神算錢莊．稅費與估價試算
            </h1>
          </div>
          <span className="text-xs font-semibold text-stone-500">
            國考考點與實務試算參考（實際核定依稅捐稽徵機關為準）
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = abacusTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setAbacusTab(t.key)}
                className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-extrabold transition cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-amber-900 text-amber-50 shadow-sm'
                    : 'bg-[#fffaf0] text-amber-950 border border-amber-900/15 hover:bg-amber-100/70'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 1. 地價稅 */}
      {abacusTab === 'landTax' && (
        <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-4">
          <h2 className="text-base sm:text-lg font-black text-amber-950">
            地價稅試算（一般用地／自用住宅／公共設施保留地）
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {[
              { k: 'progressive', l: '一般用地累進（10‰~55‰）' },
              { k: 'selfUse', l: '自用住宅用地（2‰）' },
              { k: 'publicBuilding', l: '公設保留地．建築使用（6‰）' },
              { k: 'publicExempt', l: '公設保留地．未用且隔離（免徵）' },
            ].map((m) => (
              <button
                key={m.k}
                type="button"
                onClick={() => setLandTaxMode(m.k)}
                className={`min-h-[38px] rounded-xl px-3 py-2 text-xs font-extrabold transition cursor-pointer ${
                  landTaxMode === m.k
                    ? 'bg-amber-900 text-amber-50'
                    : 'bg-[#fffaf0] text-stone-800 border border-amber-900/15 hover:bg-amber-100/60'
                }`}
              >
                {m.l}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-xs font-extrabold text-amber-950">
              <span>申報地價總額（元）</span>
              <input
                type="number"
                value={taxableLandValue}
                onChange={(e) => setTaxableLandValue(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-stone-300 px-3 py-2 text-sm font-bold"
              />
            </label>

            <label className="space-y-1 text-xs font-extrabold text-amber-950">
              <span>直轄市或縣（市）起始地價（元，一般累進用）</span>
              <input
                type="number"
                value={startingUnitValue}
                onChange={(e) => setStartingUnitValue(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-stone-300 px-3 py-2 text-sm font-bold"
              />
            </label>
          </div>

          <div className="rounded-2xl border-l-4 border-amber-800 bg-amber-50/80 p-4 space-y-2">
            <div className="text-xs font-extrabold text-amber-900">
              {landTaxResult.rateLabel}
            </div>
            <div className="text-xl sm:text-2xl font-black text-amber-950">
              預估應納地價稅：{formatTwd(landTaxResult.tax)}
            </div>
            <p className="text-xs leading-relaxed text-stone-700 flex items-start gap-1.5">
              <Info className="h-4 w-4 text-amber-800 shrink-0 mt-0.5" />
              <span>{landTaxResult.note}</span>
            </p>
          </div>
        </section>
      )}

      {/* 2. 土地增值稅 */}
      {abacusTab === 'landValueTax' && (
        <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-4">
          <h2 className="text-base sm:text-lg font-black text-amber-950">
            土地增值稅試算（含物價指數調整、繼承重算與不課徵態樣）
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {[
              { k: 'normal', l: '一般買賣移轉' },
              { k: 'inherited', l: '繼承後再出售（漲價歸零重算）' },
              { k: 'spouseGift', l: '配偶相互贈與（得申請不課徵）' },
              { k: 'agriNonTax', l: '作農業使用農地（得申請不課徵）' },
            ].map((c) => (
              <button
                key={c.k}
                type="button"
                onClick={() => setLandValueCase(c.k)}
                className={`min-h-[38px] rounded-xl px-3 py-2 text-xs font-extrabold transition cursor-pointer ${
                  landValueCase === c.k
                    ? 'bg-amber-900 text-amber-50'
                    : 'bg-[#fffaf0] text-stone-800 border border-amber-900/15 hover:bg-amber-100/60'
                }`}
              >
                {c.l}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="space-y-1 text-xs font-extrabold text-amber-950">
              <span>
                {landValueCase === 'inherited'
                  ? '繼承時公告現值／前次現值（元）'
                  : '前次移轉現值（元）'}
              </span>
              <input
                type="number"
                value={prevLandValue}
                onChange={(e) => setPrevLandValue(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-stone-300 px-3 py-2 text-sm font-bold"
              />
            </label>

            <label className="space-y-1 text-xs font-extrabold text-amber-950">
              <span>物價指數（CPI 基準，預設 100）</span>
              <input
                type="number"
                step="0.1"
                value={cpiIndex}
                onChange={(e) => setCpiIndex(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-stone-300 px-3 py-2 text-sm font-bold"
              />
            </label>

            <label className="space-y-1 text-xs font-extrabold text-amber-950">
              <span>本次申報移轉現值（元）</span>
              <input
                type="number"
                value={currentLandValue}
                onChange={(e) => setCurrentLandValue(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-stone-300 px-3 py-2 text-sm font-bold"
              />
            </label>

            <label className="space-y-1 text-xs font-extrabold text-amber-950">
              <span>稅率／優惠模式</span>
              <select
                value={landValueTaxMode}
                onChange={(e) => setLandValueTaxMode(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-stone-300 px-3 py-2 text-xs sm:text-sm font-bold bg-white"
              >
                <option value="progressive">一般稅率（20%/30%/40%）</option>
                <option value="selfUse10">自用住宅一生一次（10%）</option>
                <option value="onceLife10">自用住宅一生一屋（10%）</option>
              </select>
            </label>
          </div>

          <div className="rounded-2xl border-l-4 border-amber-800 bg-amber-50/80 p-4 space-y-2">
            <div className="text-xs font-extrabold text-amber-900">
              {landValueTaxResult.statusBadge}｜物價調整後前次現值：
              {formatTwd(landValueTaxResult.adjustedPrev)}
            </div>
            <div className="text-xl sm:text-2xl font-black text-amber-950">
              預估土地增值稅：{formatTwd(landValueTaxResult.tax)}
            </div>
            <p className="text-xs leading-relaxed text-stone-700 flex items-start gap-1.5">
              <Info className="h-4 w-4 text-amber-800 shrink-0 mt-0.5" />
              <span>{landValueTaxResult.note}</span>
            </p>
          </div>
        </section>
      )}

      {/* 3. 契稅 */}
      {abacusTab === 'deedTax' && (
        <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-4">
          <h2 className="text-base sm:text-lg font-black text-amber-950">
            契稅試算
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-xs font-extrabold text-amber-950">
              <span>契價／房屋評定標準價格（元）</span>
              <input
                type="number"
                value={deedBaseValue}
                onChange={(e) => setDeedBaseValue(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-stone-300 px-3 py-2 text-sm font-bold"
              />
            </label>

            <label className="space-y-1 text-xs font-extrabold text-amber-950">
              <span>契稅稅率</span>
              <select
                value={deedRate}
                onChange={(e) => setDeedRate(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-stone-300 px-3 py-2 text-xs sm:text-sm font-bold bg-white"
              >
                <option value="0.06">買賣／贈與／占有取得（6%）</option>
                <option value="0.04">設定典權（4%）</option>
                <option value="0.02">交換／分割／因建造取得（2%）</option>
              </select>
            </label>
          </div>

          <div className="rounded-2xl border-l-4 border-amber-800 bg-amber-50/80 p-4">
            <div className="text-xl sm:text-2xl font-black text-amber-950">
              預估應納契稅：{formatTwd(deedTaxResult)}
            </div>
          </div>
        </section>
      )}

      {/* 4. 房地合一稅＋重購退稅 */}
      {abacusTab === 'incomeTax' && (
        <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-5">
          <h2 className="text-base sm:text-lg font-black text-amber-950">
            房地合一稅與重購退稅／扣抵試算
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="space-y-1 text-xs font-extrabold text-amber-950">
              <span>出售房地價額（元）</span>
              <input
                type="number"
                value={salePrice}
                onChange={(e) => setSalePrice(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-stone-300 px-3 py-2 text-sm font-bold"
              />
            </label>

            <label className="space-y-1 text-xs font-extrabold text-amber-950">
              <span>取得房地成本（元）</span>
              <input
                type="number"
                value={buyCost}
                onChange={(e) => setBuyCost(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-stone-300 px-3 py-2 text-sm font-bold"
              />
            </label>

            <label className="space-y-1 text-xs font-extrabold text-amber-950">
              <span>移轉費用（元）</span>
              <input
                type="number"
                value={transferExpense}
                onChange={(e) => setTransferExpense(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-stone-300 px-3 py-2 text-sm font-bold"
              />
            </label>

            <label className="space-y-1 text-xs font-extrabold text-amber-950">
              <span>適用稅率</span>
              <select
                value={incomeTaxMode}
                onChange={(e) => setIncomeTaxMode(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-stone-300 px-3 py-2 text-xs sm:text-sm font-bold bg-white"
              >
                <option value="0.45">持有 2 年以內（45%）</option>
                <option value="0.35">持有逾 2 年～5 年以內（35%）</option>
                <option value="0.20">持有逾 5 年～10 年以內（20%）</option>
                <option value="0.15">持有逾 10 年（15%）</option>
                <option value="0.10">自住房地優惠稅率（10%）</option>
              </select>
            </label>
          </div>

          <div className="rounded-2xl border-l-4 border-amber-800 bg-amber-50/80 p-4 space-y-1">
            <div className="text-xs font-bold text-stone-700">
              課稅所得：{formatTwd(incomeTaxResult.gain)}
            </div>
            <div className="text-xl sm:text-2xl font-black text-amber-950">
              預估房地合一稅額：{formatTwd(incomeTaxResult.estimatedTax)}
            </div>
          </div>

          {/* 重購退稅（大換小 / 小換大 / 2年內 / 5年內列管） */}
          <div className="rounded-2xl border-2 border-sky-800/20 bg-sky-50/60 p-4 sm:p-5 space-y-4">
            <div className="text-sm sm:text-base font-black text-sky-950">
              重購退稅／扣抵試算（小換大全退、大換小按比例）
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1 text-xs font-extrabold text-sky-950">
                <span>重購新房地價額（元）</span>
                <input
                  type="number"
                  value={rebuyPrice}
                  onChange={(e) => setRebuyPrice(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-sky-900/20 bg-white px-3 py-2 text-sm font-bold"
                />
              </label>

              <label className="space-y-1 text-xs font-extrabold text-sky-950">
                <span>已繳納房地合一稅額（留空則用上方試算稅額）</span>
                <input
                  type="number"
                  value={paidRealtorTax}
                  onChange={(e) => setPaidRealtorTax(e.target.value)}
                  placeholder={String(Math.round(incomeTaxResult.estimatedTax))}
                  className="w-full min-h-[40px] rounded-xl border border-sky-900/20 bg-white px-3 py-2 text-sm font-bold"
                />
              </label>

              <label className="space-y-1 text-xs font-extrabold text-sky-950">
                <span>買賣移轉登記是否在 2 年內？</span>
                <select
                  value={withinTwoYears}
                  onChange={(e) => setWithinTwoYears(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-sky-900/20 bg-white px-3 py-2 text-xs sm:text-sm font-bold"
                >
                  <option value="yes">是（2 年內完成重購）</option>
                  <option value="no">否（超過 2 年）</option>
                </select>
              </label>
            </div>

            <div className="rounded-xl bg-white border border-sky-900/15 p-3.5 space-y-1.5">
              <div className="text-xs font-extrabold text-sky-900">
                {incomeTaxResult.rebuyModeLabel}
              </div>
              <div className="text-lg sm:text-xl font-black text-sky-950">
                預估可退（扣抵）稅額：{formatTwd(incomeTaxResult.refundAmount)}
              </div>
              <div className="text-xs font-bold text-stone-700">
                退稅後淨稅負：{formatTwd(incomeTaxResult.netAfterRefund)}
              </div>
              <p className="text-xs leading-relaxed text-stone-600 pt-1 flex items-start gap-1.5">
                <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  重購退稅須符合自住設籍與無出租／營業要件，且重購新房地自重購日起{' '}
                  <strong>5 年內</strong>不得改作其他用途或再行移轉，否則將追繳原退還或扣抵稅額。
                </span>
              </p>
            </div>
          </div>
        </section>
      )}

      {/* 5. 房屋稅 2.0 */}
      {abacusTab === 'houseTax' && (
        <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-4">
          <h2 className="text-base sm:text-lg font-black text-amber-950">
            房屋稅 2.0 試算（含 1.5% 級距、減收 5 成與免徵說明）
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-xs font-extrabold text-amber-950">
              <span>房屋現值（元）</span>
              <input
                type="number"
                value={houseCurrentValue}
                onChange={(e) => setHouseCurrentValue(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-stone-300 px-3 py-2 text-sm font-bold"
              />
            </label>

            <label className="space-y-1 text-xs font-extrabold text-amber-950">
              <span>房屋稅率</span>
              <select
                value={houseTaxRate}
                onChange={(e) => setHouseTaxRate(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-stone-300 px-3 py-2 text-xs sm:text-sm font-bold bg-white"
              >
                <option value="0.01">全國單一自住（1.0%）</option>
                <option value="0.012">一般自住住家用（1.2%）</option>
                <option value="0.015">非自住住家用．共有／出租達標準等級距（1.5%）</option>
                <option value="0.02">建商待銷售房屋／特定非自住級距（2.0%）</option>
                <option value="0.032">非自住住家用高稅率級距（3.2%）</option>
                <option value="0.048">非自住住家用最高稅率級距（4.8%）</option>
                <option value="0.03">營業用房屋（3.0%）</option>
              </select>
            </label>
          </div>

          <div className="rounded-2xl border-l-4 border-amber-800 bg-amber-50/80 p-4 space-y-2">
            <div className="text-xl sm:text-2xl font-black text-amber-950">
              預估應納房屋稅：{formatTwd(houseTaxResult)}
            </div>
            <div className="text-xs leading-relaxed text-stone-700 space-y-1">
              <p>
                <strong>1.5% 級距重點：</strong>房屋稅 2.0 仍有 1.5% 稅率，常見於非自住住家用中「繼承取得共有房屋」或「出租並申報租賃所得達租金標準」等特定級距。
              </p>
              <p>
                <strong>減收 5 成（減半徵收）：</strong>合法登記之工廠供直接生產使用之自有房屋、受重大災害毀損面積占整棟 3 成以上不及 5 成等態樣。
              </p>
              <p>
                <strong>免徵態樣：</strong>住家房屋現值在 10 萬元以下者（自然人全國以 3 戶為限）、受重大災害毀損占整棟 5 成以上等態樣。
              </p>
            </div>
          </div>
        </section>
      )}

      {/* 6. 估價四大法 */}
      {abacusTab === 'appraisal' && (
        <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-5">
          <h2 className="text-base sm:text-lg font-black text-amber-950">
            不動產估價四大法快速試算
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 成本法 */}
            <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf8] p-4 space-y-2.5">
              <div className="text-sm font-black text-amber-950">
                1. 成本法（直線折舊示意）
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <label className="space-y-1 font-bold">
                  <span>全新重建成本</span>
                  <input
                    type="number"
                    value={costNew}
                    onChange={(e) => setCostNew(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-2 py-1.5"
                  />
                </label>
                <label className="space-y-1 font-bold">
                  <span>經過年數</span>
                  <input
                    type="number"
                    value={elapsedYears}
                    onChange={(e) => setElapsedYears(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-2 py-1.5"
                  />
                </label>
                <label className="space-y-1 font-bold">
                  <span>經濟耐用年數</span>
                  <input
                    type="number"
                    value={totalLifeYears}
                    onChange={(e) => setTotalLifeYears(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-2 py-1.5"
                  />
                </label>
              </div>
              <div className="text-sm font-black text-amber-900">
                試算價格：{formatTwd(appraisalResult.costValue)}
              </div>
            </div>

            {/* 收益法 */}
            <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf8] p-4 space-y-2.5">
              <div className="text-sm font-black text-amber-950">
                2. 收益法（直接資本化）
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="space-y-1 font-bold">
                  <span>年淨收益（元）</span>
                  <input
                    type="number"
                    value={netIncome}
                    onChange={(e) => setNetIncome(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-2 py-1.5"
                  />
                </label>
                <label className="space-y-1 font-bold">
                  <span>收益資本化率（如 0.025）</span>
                  <input
                    type="number"
                    step="0.001"
                    value={capRate}
                    onChange={(e) => setCapRate(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-2 py-1.5"
                  />
                </label>
              </div>
              <div className="text-sm font-black text-amber-900">
                試算價格：{formatTwd(appraisalResult.incomeValue)}
              </div>
            </div>

            {/* 比較法 */}
            <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf8] p-4 space-y-2.5">
              <div className="text-sm font-black text-amber-950">
                3. 比較法（調整後價格示意）
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="space-y-1 font-bold">
                  <span>比較標的價格（元）</span>
                  <input
                    type="number"
                    value={compPrice}
                    onChange={(e) => setCompPrice(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-2 py-1.5"
                  />
                </label>
                <label className="space-y-1 font-bold">
                  <span>總調整係數（如 1.05）</span>
                  <input
                    type="number"
                    step="0.01"
                    value={adjFactor}
                    onChange={(e) => setAdjFactor(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-2 py-1.5"
                  />
                </label>
              </div>
              <div className="text-sm font-black text-amber-900">
                試算價格：{formatTwd(appraisalResult.compValue)}
              </div>
            </div>

            {/* 土地開發分析法 */}
            <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf8] p-4 space-y-2.5">
              <div className="text-sm font-black text-amber-950">
                4. 土地開發分析法（逆算土地價格示意）
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                <label className="space-y-1 font-bold">
                  <span>開發後總銷售金額</span>
                  <input
                    type="number"
                    value={devTotalSales}
                    onChange={(e) => setDevTotalSales(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-2 py-1.5"
                  />
                </label>
                <label className="space-y-1 font-bold">
                  <span>直接成本</span>
                  <input
                    type="number"
                    value={devDirectCost}
                    onChange={(e) => setDevDirectCost(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-2 py-1.5"
                  />
                </label>
                <label className="space-y-1 font-bold">
                  <span>間接成本</span>
                  <input
                    type="number"
                    value={devIndirectCost}
                    onChange={(e) => setDevIndirectCost(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-2 py-1.5"
                  />
                </label>
                <label className="space-y-1 font-bold">
                  <span>資本利息率</span>
                  <input
                    type="number"
                    step="0.005"
                    value={devInterestRate}
                    onChange={(e) => setDevInterestRate(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-2 py-1.5"
                  />
                </label>
                <label className="space-y-1 font-bold">
                  <span>開發利潤率</span>
                  <input
                    type="number"
                    step="0.01"
                    value={devProfitRate}
                    onChange={(e) => setDevProfitRate(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-2 py-1.5"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setCostNew('8000000');
                    setElapsedYears('10');
                    setTotalLifeYears('50');
                    setNetIncome('600000');
                    setCapRate('0.025');
                    setCompPrice('12000000');
                    setAdjFactor('1.05');
                  }}
                  className="self-end min-h-[32px] inline-flex items-center justify-center gap-1 rounded-lg border border-amber-900/20 bg-white px-2 py-1 font-bold text-amber-950 hover:bg-amber-50 cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>重設範例</span>
                </button>
              </div>
              <div className="text-sm font-black text-amber-900">
                試算土地價格：{formatTwd(appraisalResult.landDevValue)}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
