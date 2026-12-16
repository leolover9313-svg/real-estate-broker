import React, { useMemo, useState } from 'react';
import { Calculator, BookOpen, Info } from 'lucide-react';

function parseNum(v, fallback = 0) {
  const n = parseFloat(String(v ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? n : fallback;
}

function formatNtd(num) {
  const rounded = Math.round(Number(num) || 0);
  return `${rounded.toLocaleString('zh-TW')} 元`;
}

function FormulaBlueprint({ formulaText, symbols = [], note = '' }) {
  return (
    <div className="rounded-2xl border border-amber-900/20 bg-gradient-to-br from-[#fffdf7] to-[#fbf0d6] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-black text-amber-950">
          <BookOpen className="h-3.5 w-3.5 text-amber-800" />
          <span>標準公式結構</span>
        </span>
        <span className="rounded-md bg-amber-900/10 px-2 py-0.5 text-[11px] font-bold text-amber-900">
          國考／實務對照
        </span>
      </div>

      <div className="rounded-xl border border-amber-900/15 bg-white px-3.5 py-2.5 font-mono text-xs sm:text-sm font-extrabold text-amber-950 overflow-x-auto">
        {formulaText}
      </div>

      {symbols.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[11px] font-extrabold text-stone-700">
            符號與變數代表意義：
          </div>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {symbols.map((sym, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 rounded-lg bg-white/80 border border-amber-900/10 px-2.5 py-1.5 text-xs"
              >
                <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 font-mono font-black text-amber-950">
                  {sym.symbol}
                </span>
                <span className="text-stone-700 leading-snug">{sym.meaning}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {note && (
        <div className="flex items-start gap-1.5 rounded-lg bg-amber-100/70 px-3 py-2 text-[11px] font-semibold text-amber-950">
          <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-800" />
          <span>{note}</span>
        </div>
      )}
    </div>
  );
}

function ResultBanner({ title, mainValue, formulaBreakdown, subNote = '' }) {
  return (
    <div className="rounded-2xl border-2 border-amber-900/25 bg-[#fffaf0] p-4 space-y-2">
      <div className="text-xs font-extrabold text-amber-900">{title}</div>
      <div className="text-xl sm:text-2xl font-black text-amber-950">{mainValue}</div>
      {formulaBreakdown && (
        <div className="rounded-lg bg-white border border-amber-900/10 px-3 py-2 font-mono text-xs text-stone-700 break-words">
          代入算式：{formulaBreakdown}
        </div>
      )}
      {subNote && <div className="text-xs text-stone-600 leading-relaxed">{subNote}</div>}
    </div>
  );
}

export default function AbacusScene(props) {
  const {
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
  } = props;

  const [depreciationMethod, setDepreciationMethod] = useState('straight');
  const [residualRateInput, setResidualRateInput] = useState('0.05');
  const [newTownReduction, setNewTownReduction] = useState('0'); // 0 | 0.2 | 0.4 | 0.6 | 0.8 | 1

  const tabs = [
    { key: 'landTax', label: '地價稅' },
    { key: 'landValueTax', label: '土地增值稅' },
    { key: 'deedTax', label: '契稅' },
    { key: 'incomeTax', label: '房地合一稅' },
    { key: 'houseTax', label: '房屋稅 2.0' },
    { key: 'appraisal', label: '估價公式' },
  ];

  // 1. 地價稅（含新市鎮開發條例第 25 條興建完成後第 1～5 年減免）
  const landTaxCalc = useMemo(() => {
    const val = Math.max(0, parseNum(taxableLandValue));
    const unit = Math.max(1, parseNum(startingUnitValue, 1000000));
    const townRed = Math.min(1, Math.max(0, parseNum(newTownReduction)));

    let baseTax = 0;
    let baseDesc = '';

    if (landTaxMode === 'selfUse2') {
      baseTax = val * 0.002;
      baseDesc = `${val.toLocaleString()} × 0.002（2‰）`;
    } else {
      const multiples = val / unit;
      if (multiples <= 5) {
        baseTax = val * 0.01;
      } else if (multiples <= 10) {
        baseTax = val * 0.015 - unit * 0.025;
      } else if (multiples <= 15) {
        baseTax = val * 0.025 - unit * 0.125;
      } else if (multiples <= 20) {
        baseTax = val * 0.035 - unit * 0.275;
      } else if (multiples <= 25) {
        baseTax = val * 0.045 - unit * 0.475;
      } else {
        baseTax = val * 0.055 - unit * 0.725;
      }
      baseTax = Math.max(0, baseTax);
      baseDesc = `累進稅額（${multiples.toFixed(2)} 倍）`;
    }

    const finalTax = baseTax * (1 - townRed);
    return {
      tax: finalTax,
      breakdown:
        townRed > 0
          ? `${baseDesc} × (1 - 新市鎮減免 ${(townRed * 100).toFixed(0)}%) = ${formatNtd(finalTax)}`
          : `${baseDesc} = ${formatNtd(finalTax)}`,
    };
  }, [taxableLandValue, startingUnitValue, landTaxMode, newTownReduction]);

  // 2. 土地增值稅（長期持有減徵 20%、30%、40%）
  const landValueTaxCalc = useMemo(() => {
    const cur = Math.max(0, parseNum(currentLandValue));
    const prev = Math.max(0, parseNum(prevLandValue));
    const gain = Math.max(0, cur - prev);
    const reduction = Math.min(0.4, Math.max(0, parseNum(longHoldReduction)));
    const rate = landValueTaxMode === 'onceLife10' ? 0.1 : 0.2;
    const tax = gain * rate * (1 - reduction);
    return {
      gain,
      tax,
      breakdown: `(${cur.toLocaleString()} - ${prev.toLocaleString()}) × ${(rate * 100).toFixed(0)}% × (1 - ${(reduction * 100).toFixed(0)}%) = ${formatNtd(tax)}`,
    };
  }, [currentLandValue, prevLandValue, landValueTaxMode, longHoldReduction]);

  // 3. 契稅（買賣/贈與/占有 6%、典權 4%、交換/分割 2% + 新市鎮第 1～5 年減免）
  const deedTaxCalc = useMemo(() => {
    const base = Math.max(0, parseNum(deedBaseValue));
    const r = Math.max(0, parseNum(deedRate));
    const townRed = Math.min(1, Math.max(0, parseNum(newTownReduction)));
    const tax = base * r * (1 - townRed);
    return {
      tax,
      breakdown:
        townRed > 0
          ? `${base.toLocaleString()} × ${(r * 100).toFixed(1)}% × (1 - 新市鎮減免 ${(townRed * 100).toFixed(0)}%) = ${formatNtd(tax)}`
          : `${base.toLocaleString()} × ${(r * 100).toFixed(1)}% = ${formatNtd(tax)}`,
    };
  }, [deedBaseValue, deedRate, newTownReduction]);

  // 4. 房地合一稅
  const incomeTaxCalc = useMemo(() => {
    const sp = Math.max(0, parseNum(salePrice));
    const bc = Math.max(0, parseNum(buyCost));
    const exp = Math.max(0, parseNum(transferExpense));
    const gain = Math.max(0, sp - bc - exp);
    const rate = Math.max(0, parseNum(incomeTaxMode));
    const tax = gain * rate;
    return {
      gain,
      tax,
      breakdown: `(${sp.toLocaleString()} - ${bc.toLocaleString()} - ${exp.toLocaleString()}) × ${(rate * 100).toFixed(1)}% = ${formatNtd(tax)}`,
    };
  }, [salePrice, buyCost, transferExpense, incomeTaxMode]);

  // 5. 房屋稅 2.0（含新市鎮開發條例第 25 條興建完成後第 1～5 年減免）
  const houseTaxCalc = useMemo(() => {
    const hVal = Math.max(0, parseNum(houseCurrentValue));
    const r = Math.max(0, parseNum(houseTaxRate));
    const townRed = Math.min(1, Math.max(0, parseNum(newTownReduction)));
    const tax = hVal * r * (1 - townRed);
    return {
      tax,
      breakdown:
        townRed > 0
          ? `${hVal.toLocaleString()} × ${(r * 100).toFixed(2)}% × (1 - 新市鎮減免 ${(townRed * 100).toFixed(0)}%) = ${formatNtd(tax)}`
          : `${hVal.toLocaleString()} × ${(r * 100).toFixed(2)}% = ${formatNtd(tax)}`,
    };
  }, [houseCurrentValue, houseTaxRate, newTownReduction]);

  // 6. 估價公式
  const appraisalCalc = useMemo(() => {
    const cNew = Math.max(0, parseNum(costNew));
    const t = Math.max(0, parseNum(elapsedYears));
    const n = Math.max(1, parseNum(totalLifeYears, 50));
    const resRate = Math.min(0.95, Math.max(0, parseNum(residualRateInput, 0.05)));

    let depValue = 0;
    let depBreakdown = '';
    if (depreciationMethod === 'straight') {
      depValue = cNew * (1 - (1 - resRate) * (t / n));
      depBreakdown = `${cNew.toLocaleString()} × [1 - (1 - ${resRate}) × (${t} / ${n})] = ${formatNtd(depValue)}`;
    } else {
      const d = 1 - Math.pow(Math.max(0.0001, resRate), 1 / n);
      depValue = cNew * Math.pow(1 - d, t);
      depBreakdown = `${cNew.toLocaleString()} × (1 - ${(d * 100).toFixed(2)}%)^${t} = ${formatNtd(depValue)}`;
    }

    const inc = Math.max(0, parseNum(netIncome));
    const rCap = Math.max(0.0001, parseNum(capRate, 0.025));
    const incomeValue = inc / rCap;

    const cp = Math.max(0, parseNum(compPrice));
    const adj = Math.max(0, parseNum(adjFactor, 1));
    const compValue = cp * adj;

    const sales = Math.max(0, parseNum(devTotalSales));
    const directC = Math.max(0, parseNum(devDirectCost));
    const indirectC = Math.max(0, parseNum(devIndirectCost));
    const iRate = Math.max(0, parseNum(devInterestRate));
    const pRate = Math.max(0, parseNum(devProfitRate));
    const landDevValue =
      sales / (1 + iRate) / (1 + pRate) - directC - indirectC;

    return {
      depValue,
      depBreakdown,
      incomeValue,
      incomeBreakdown: `${inc.toLocaleString()} ÷ ${(rCap * 100).toFixed(2)}% = ${formatNtd(incomeValue)}`,
      compValue,
      compBreakdown: `${cp.toLocaleString()} × ${adj} = ${formatNtd(compValue)}`,
      landDevValue,
      landDevBreakdown: `${sales.toLocaleString()} ÷ (1 + ${iRate}) ÷ (1 + ${pRate}) - ${directC.toLocaleString()} - ${indirectC.toLocaleString()} = ${formatNtd(landDevValue)}`,
    };
  }, [
    costNew,
    elapsedYears,
    totalLifeYears,
    residualRateInput,
    depreciationMethod,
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
    <div className="space-y-5">
      <div className="rounded-3xl border-2 border-amber-900/20 bg-white p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/10 pb-3">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-amber-800" />
            <h1 className="text-lg sm:text-xl font-black text-amber-950">
              神算錢莊．稅費與估價公式精算館
            </h1>
          </div>
          <span className="text-xs font-bold text-stone-500">
            公式對照 × 符號解說 × 新市鎮優惠 × 即時試算
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setAbacusTab(t.key)}
              className={`min-h-[38px] rounded-xl px-3.5 py-2 text-xs font-extrabold transition cursor-pointer ${
                abacusTab === t.key
                  ? 'bg-amber-900 text-amber-50 shadow-sm'
                  : 'bg-amber-50 text-amber-950 border border-amber-900/15 hover:bg-amber-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 1. 地價稅 */}
        {abacusTab === 'landTax' && (
          <div className="space-y-4">
            <FormulaBlueprint
              formulaText="應納地價稅額 ＝ 課稅地價 × 適用稅率 － 累進差額（新市鎮第 1～5 年：免徵、減徵 80%、60%、40%、20%）"
              symbols={[
                { symbol: '課稅地價', meaning: '申報地價總額扣除免稅地或減免地價後之金額（元）' },
                { symbol: '累進起點地價', meaning: '各直轄市、縣（市）按不含自用住宅及工業等用地之7公畝平均地價計算之基準（元）' },
                { symbol: '適用稅率', meaning: '一般用地採 10‰～55‰ 六級累進；自用住宅用地優惠稅率為 2‰（0.002）' },
                { symbol: '新市鎮第25條減免', meaning: '新市鎮特定區內建築物興建完成後，地價稅第1年免徵，第2～5年分別減徵 80%、60%、40%、20%，第6年起不予減免' },
              ]}
              note="新市鎮開發條例第 6 條第 2 項協議價購免徵土地增值稅；第 11 條第 1 項核定前已持有徵收土地於核定至發還抵價地 5 年內繼承或配偶、直系血親贈與免徵遺贈稅；第 25 條建築物興建完成後前 5 年房屋稅、地價稅、買賣契稅逐年減免。"
            />

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="space-y-1 text-xs font-bold text-stone-700">
                <span>課稅地價（元）</span>
                <input
                  type="number"
                  value={taxableLandValue}
                  onChange={(e) => setTaxableLandValue(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-stone-700">
                <span>累進起點地價（元）</span>
                <input
                  type="number"
                  value={startingUnitValue}
                  onChange={(e) => setStartingUnitValue(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-stone-700">
                <span>用地稅率類別</span>
                <select
                  value={landTaxMode}
                  onChange={(e) => setLandTaxMode(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="progressive">一般用地（累進稅率 10‰～55‰）</option>
                  <option value="selfUse2">自用住宅用地（優惠稅率 2‰）</option>
                </select>
              </label>
              <label className="space-y-1 text-xs font-bold text-stone-700">
                <span>新市鎮開發條例 §25 減免</span>
                <select
                  value={newTownReduction}
                  onChange={(e) => setNewTownReduction(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="0">不適用／第6年起（0%）</option>
                  <option value="1">興建完成第1年（免徵 100%）</option>
                  <option value="0.8">興建完成第2年（減徵 80%）</option>
                  <option value="0.6">興建完成第3年（減徵 60%）</option>
                  <option value="0.4">興建完成第4年（減徵 40%）</option>
                  <option value="0.2">興建完成第5年（減徵 20%）</option>
                </select>
              </label>
            </div>

            <ResultBanner
              title="預估應納地價稅額"
              mainValue={formatNtd(landTaxCalc.tax)}
              formulaBreakdown={landTaxCalc.breakdown}
            />
          </div>
        )}

        {/* 2. 土地增值稅 */}
        {abacusTab === 'landValueTax' && (
          <div className="space-y-4">
            <FormulaBlueprint
              formulaText="土地增值稅 ＝ 土地漲價總數額 × 適用稅率 × (1 － 長期持有減徵比例：20% / 30% / 40%)"
              symbols={[
                { symbol: '申報移轉現值', meaning: '土地所有權移轉或設定典權時，當事人申報之土地現值（元）' },
                { symbol: '原地價', meaning: '原規定地價或前次移轉現值；配偶相互贈與不課徵再移轉時，以贈與前原地價為準' },
                { symbol: '長期持有減徵比例', meaning: '依土地稅法規定，持有土地年限超過一定年期者，分別適用 20%、30%、40% 減徵優惠' },
                { symbol: '適用稅率', meaning: '一般用地 20%～40%；一生一次自用住宅用地 10%（新市鎮徵收前協議價購成立者免徵土增稅）' },
              ]}
              note="新市鎮開發條例第 6 條第 2 項：新市鎮特定區計畫範圍內私有土地徵收前，協議價購成立者，免徵土地增值稅。"
            />

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="space-y-1 text-xs font-bold text-stone-700">
                <span>當期申報移轉現值（元）</span>
                <input
                  type="number"
                  value={currentLandValue}
                  onChange={(e) => setCurrentLandValue(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-stone-700">
                <span>前次移轉現值／原地價（元）</span>
                <input
                  type="number"
                  value={prevLandValue}
                  onChange={(e) => setPrevLandValue(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-stone-700">
                <span>稅率模式</span>
                <select
                  value={landValueTaxMode}
                  onChange={(e) => setLandValueTaxMode(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="onceLife10">自用住宅優惠稅率（10%）</option>
                  <option value="general20">一般用地基準稅率（20% 起算）</option>
                </select>
              </label>
              <label className="space-y-1 text-xs font-bold text-stone-700">
                <span>長期持有減徵比例</span>
                <select
                  value={longHoldReduction}
                  onChange={(e) => setLongHoldReduction(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="0">無減徵（0%）</option>
                  <option value="0.2">減徵 20%</option>
                  <option value="0.3">減徵 30%</option>
                  <option value="0.4">減徵 40%</option>
                </select>
              </label>
            </div>

            <ResultBanner
              title="預估土地增值稅額"
              mainValue={formatNtd(landValueTaxCalc.tax)}
              formulaBreakdown={landValueTaxCalc.breakdown}
              subNote={`漲價差額：${formatNtd(landValueTaxCalc.gain)}`}
            />
          </div>
        )}

        {/* 3. 契稅 */}
        {abacusTab === 'deedTax' && (
          <div className="space-y-4">
            <FormulaBlueprint
              formulaText="應納契稅額 ＝ 契價（核定契價） × 契稅稅率 × (1 － 新市鎮減免比例)"
              symbols={[
                { symbol: '契價', meaning: '不動產評價委員會評定之房屋標準價格（元）；但依法領買或標購公產及向法院標購拍賣之不動產者，以領買、標購價為準' },
                { symbol: '契稅稅率', meaning: '買賣、贈與、占有契稅為 6%；典權契稅為 4%；交換、分割契稅為 2%' },
                { symbol: '新市鎮第25條減免', meaning: '新市鎮特定區內建築物興建完成後，買賣契稅第1年免徵，第2～5年減徵 80%、60%、40%、20%（以一次為限，第6年起不予減免）' },
              ]}
              note="依新市鎮開發條例第 25 條第 2 項，買賣契稅減免以建築物興建完成後第一次買賣移轉為限。"
            />

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1 text-xs font-bold text-stone-700">
                <span>核定契價（元）</span>
                <input
                  type="number"
                  value={deedBaseValue}
                  onChange={(e) => setDeedBaseValue(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-stone-700">
                <span>契稅稅率</span>
                <select
                  value={deedRate}
                  onChange={(e) => setDeedRate(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="0.06">買賣／贈與／占有（6%）</option>
                  <option value="0.04">典權（4%）</option>
                  <option value="0.02">交換／分割（2%）</option>
                </select>
              </label>
              <label className="space-y-1 text-xs font-bold text-stone-700">
                <span>新市鎮開發條例 §25 減免</span>
                <select
                  value={newTownReduction}
                  onChange={(e) => setNewTownReduction(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="0">不適用／第6年起（0%）</option>
                  <option value="1">興建完成第1年（免徵 100%）</option>
                  <option value="0.8">興建完成第2年（減徵 80%）</option>
                  <option value="0.6">興建完成第3年（減徵 60%）</option>
                  <option value="0.4">興建完成第4年（減徵 40%）</option>
                  <option value="0.2">興建完成第5年（減徵 20%）</option>
                </select>
              </label>
            </div>

            <ResultBanner
              title="預估應納契稅額"
              mainValue={formatNtd(deedTaxCalc.tax)}
              formulaBreakdown={deedTaxCalc.breakdown}
            />
          </div>
        )}

        {/* 4. 房地合一稅 */}
        {abacusTab === 'incomeTax' && (
          <div className="space-y-4">
            <FormulaBlueprint
              formulaText="應納房地合一稅 ＝（房地成交價額 － 取得成本 － 移轉費用 － 依規定得減除之土地漲價總數額） × 適用稅率"
              symbols={[
                { symbol: '房地成交價額', meaning: '出售房屋、土地實際成交之總金額（元）' },
                { symbol: '取得成本', meaning: '買入時之成交價額、必要規費、印花稅、代書費、仲介費及改善增建費用（元）' },
                { symbol: '移轉費用', meaning: '本次出售支付之仲介費、廣告費、清潔費、搬運費及必要規費等（元）' },
                { symbol: '適用稅率', meaning: '依持有期間長短適用不同稅率（境內個人常見 45%、35%、20%、15%，自住房地符合條件有 400 萬免稅額與 10% 優惠稅率）' },
              ]}
              note="新市鎮特定區計畫範圍內耕地承租人因徵收領取之補償費（依新市鎮開發條例第 6 條第 3 項規定），不計入所得課稅。"
            />

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="space-y-1 text-xs font-bold text-stone-700">
                <span>出售成交價額（元）</span>
                <input
                  type="number"
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-stone-700">
                <span>取得成本（元）</span>
                <input
                  type="number"
                  value={buyCost}
                  onChange={(e) => setBuyCost(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-stone-700">
                <span>移轉費用（元）</span>
                <input
                  type="number"
                  value={transferExpense}
                  onChange={(e) => setTransferExpense(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-stone-700">
                <span>適用稅率</span>
                <select
                  value={incomeTaxMode}
                  onChange={(e) => setIncomeTaxMode(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="0.45">持有 2 年以內（45%）</option>
                  <option value="0.35">持有逾 2 年～5 年（35%）</option>
                  <option value="0.20">持有逾 5 年～10 年（20%）</option>
                  <option value="0.15">持有逾 10 年（15%）</option>
                  <option value="0.10">符合自住房地優惠條件（10%）</option>
                </select>
              </label>
            </div>

            <ResultBanner
              title="預估房地合一稅額"
              mainValue={formatNtd(incomeTaxCalc.tax)}
              formulaBreakdown={incomeTaxCalc.breakdown}
              subNote={`初步交易所得：${formatNtd(incomeTaxCalc.gain)}`}
            />
          </div>
        )}

        {/* 5. 房屋稅 2.0 */}
        {abacusTab === 'houseTax' && (
          <div className="space-y-4">
            <FormulaBlueprint
              formulaText="應納房屋稅額 ＝ 房屋現值 × 房屋稅率 × (1 － 新市鎮減免比例)"
              symbols={[
                { symbol: '房屋現值', meaning: '由直轄市、縣（市）不動產評價委員會評定之房屋標準價格扣除折舊後之現值（元）' },
                { symbol: '房屋稅率', meaning: '住家用（自住 1.2%／全國單一自住 1.0%；非自住住家用 2.0%～4.8%）；非住家用營業用 3.0%' },
                { symbol: '新市鎮第25條減免', meaning: '新市鎮特定區內建築物興建完成後，房屋稅第1年免徵，第2～5年減徵 80%、60%、40%、20%，第6年起不予減免' },
              ]}
              note="新市鎮開發條例第 25 條：建築物興建完成後，第 1 年免徵，第 2 年減徵 80%，第 3 年減徵 60%，第 4 年減徵 40%，第 5 年減徵 20%，第 6 年起不予減免。"
            />

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1 text-xs font-bold text-stone-700">
                <span>房屋現值（元）</span>
                <input
                  type="number"
                  value={houseCurrentValue}
                  onChange={(e) => setHouseCurrentValue(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-stone-700">
                <span>房屋稅率</span>
                <select
                  value={houseTaxRate}
                  onChange={(e) => setHouseTaxRate(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="0.010">全國單一自住房屋（1.0%）</option>
                  <option value="0.012">自住或公益出租人住家用（1.2%）</option>
                  <option value="0.020">非自住住家用（2.0%）</option>
                  <option value="0.032">非自住住家用（3.2%）</option>
                  <option value="0.048">非自住住家用最高級距（4.8%）</option>
                  <option value="0.030">非住家用營業用（3.0%）</option>
                </select>
              </label>
              <label className="space-y-1 text-xs font-bold text-stone-700">
                <span>新市鎮開發條例 §25 減免</span>
                <select
                  value={newTownReduction}
                  onChange={(e) => setNewTownReduction(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="0">不適用／第6年起（0%）</option>
                  <option value="1">興建完成第1年（免徵 100%）</option>
                  <option value="0.8">興建完成第2年（減徵 80%）</option>
                  <option value="0.6">興建完成第3年（減徵 60%）</option>
                  <option value="0.4">興建完成第4年（減徵 40%）</option>
                  <option value="0.2">興建完成第5年（減徵 20%）</option>
                </select>
              </label>
            </div>

            <ResultBanner
              title="預估應納房屋稅額"
              mainValue={formatNtd(houseTaxCalc.tax)}
              formulaBreakdown={houseTaxCalc.breakdown}
            />
          </div>
        )}

        {/* 6. 估價公式 */}
        {abacusTab === 'appraisal' && (
          <div className="space-y-6">
            <div className="space-y-3 border-b border-amber-900/10 pb-5">
              <h2 className="text-sm sm:text-base font-black text-amber-950">
                一、成本法：建物現在價值（等速折舊 vs. 定率折舊）
              </h2>
              <FormulaBlueprint
                formulaText={
                  depreciationMethod === 'straight'
                    ? 'V ＝ C × [ 1 － (1 － r) × (t ÷ n) ]'
                    : 'V ＝ C × (1 － d)^t   （其中 d ＝ 1 － r^(1/n)）'
                }
                symbols={[
                  { symbol: 'V', meaning: '勘估標的建物現在價值（元）' },
                  { symbol: 'C', meaning: '建物重新建造成本或重置成本（元）' },
                  { symbol: 'r', meaning: '殘餘價格率（建物達耐用年數屆滿時之殘餘價格占成本之比例，如 0.05 代表 5%）' },
                  { symbol: 't', meaning: '已經過年數（屋齡，年）' },
                  { symbol: 'n', meaning: '經濟耐用年數或總耐用年數（年）' },
                  { symbol: 'd', meaning: '定率法年折舊率（每年等比例遞減之折舊率）' },
                ]}
              />

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setDepreciationMethod('straight')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    depreciationMethod === 'straight'
                      ? 'bg-amber-800 text-white'
                      : 'bg-stone-100 text-stone-700'
                  }`}
                >
                  等速折舊法
                </button>
                <button
                  type="button"
                  onClick={() => setDepreciationMethod('declining')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    depreciationMethod === 'declining'
                      ? 'bg-amber-800 text-white'
                      : 'bg-stone-100 text-stone-700'
                  }`}
                >
                  定率折舊法
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="space-y-1 text-xs font-bold text-stone-700">
                  <span>C：重建／重置成本（元）</span>
                  <input
                    type="number"
                    value={costNew}
                    onChange={(e) => setCostNew(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="space-y-1 text-xs font-bold text-stone-700">
                  <span>t：已經過年數（年）</span>
                  <input
                    type="number"
                    value={elapsedYears}
                    onChange={(e) => setElapsedYears(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="space-y-1 text-xs font-bold text-stone-700">
                  <span>n：耐用年數（年）</span>
                  <input
                    type="number"
                    value={totalLifeYears}
                    onChange={(e) => setTotalLifeYears(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="space-y-1 text-xs font-bold text-stone-700">
                  <span>r：殘餘價格率（如 0.05）</span>
                  <input
                    type="number"
                    step="0.01"
                    value={residualRateInput}
                    onChange={(e) => setResidualRateInput(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </label>
              </div>

              <ResultBanner
                title="建物現在價值 V"
                mainValue={formatNtd(appraisalCalc.depValue)}
                formulaBreakdown={appraisalCalc.depBreakdown}
              />
            </div>

            <div className="space-y-3 border-b border-amber-900/10 pb-5">
              <h2 className="text-sm sm:text-base font-black text-amber-950">
                二、收益法：直接資本化法求取收益價格
              </h2>
              <FormulaBlueprint
                formulaText="V ＝ NO（或 a） ÷ R"
                symbols={[
                  { symbol: 'V', meaning: '收益價格（勘估標的於未來期間可產生淨收益之現值總和，元）' },
                  { symbol: 'NO（或 a）', meaning: '勘估標的之客觀淨收益（有效總收入減去必要費用後之淨收益，元／年）' },
                  { symbol: 'R', meaning: '收益資本化率（簡稱資本化率，反映投資報酬與風險之利率，如 0.025 代表 2.5%）' },
                ]}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-xs font-bold text-stone-700">
                  <span>NO：客觀淨收益（元／年）</span>
                  <input
                    type="number"
                    value={netIncome}
                    onChange={(e) => setNetIncome(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="space-y-1 text-xs font-bold text-stone-700">
                  <span>R：收益資本化率（如 0.025）</span>
                  <input
                    type="number"
                    step="0.001"
                    value={capRate}
                    onChange={(e) => setCapRate(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </label>
              </div>

              <ResultBanner
                title="收益價格 V"
                mainValue={formatNtd(appraisalCalc.incomeValue)}
                formulaBreakdown={appraisalCalc.incomeBreakdown}
              />
            </div>

            <div className="space-y-3 border-b border-amber-900/10 pb-5">
              <h2 className="text-sm sm:text-base font-black text-amber-950">
                三、比較法：比較標的價格調整求取比準價格
              </h2>
              <FormulaBlueprint
                formulaText="P ＝ P_b × (100 ÷ 100) × 區域因素調整 × 個別因素調整（簡化試算：P ＝ P_b × 綜合調整係數 k）"
                symbols={[
                  { symbol: 'P', meaning: '勘估標的之比準價格（元）' },
                  { symbol: 'P_b', meaning: '比較標的之交易價格（元）' },
                  { symbol: 'k（調整係數）', meaning: '整合情況調整、價格日期調整、區域因素調整與個別因素調整後之乘積倍數' },
                ]}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-xs font-bold text-stone-700">
                  <span>P_b：比較標的成交價（元）</span>
                  <input
                    type="number"
                    value={compPrice}
                    onChange={(e) => setCompPrice(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="space-y-1 text-xs font-bold text-stone-700">
                  <span>k：綜合調整係數（如 1.05）</span>
                  <input
                    type="number"
                    step="0.01"
                    value={adjFactor}
                    onChange={(e) => setAdjFactor(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </label>
              </div>

              <ResultBanner
                title="比準價格 P"
                mainValue={formatNtd(appraisalCalc.compValue)}
                formulaBreakdown={appraisalCalc.compBreakdown}
              />
            </div>

            <div className="space-y-3">
              <h2 className="text-sm sm:text-base font-black text-amber-950">
                四、土地開發分析法：求取土地開發分析價格
              </h2>
              <FormulaBlueprint
                formulaText="V ＝ S ÷ [ (1 ＋ R) × (1 ＋ i) ] － (C ＋ M)"
                symbols={[
                  { symbol: 'V', meaning: '土地開發分析價格（元）' },
                  { symbol: 'S', meaning: '開發或建築後預期總銷售金額（元）' },
                  { symbol: 'R', meaning: '適當之利潤率（開發或建築業者合理利潤率）' },
                  { symbol: 'i', meaning: '開發或建築期間資本之利息綜合利率' },
                  { symbol: 'C', meaning: '開發或建築所需之直接成本（營造施工、規劃設計等，元）' },
                  { symbol: 'M', meaning: '開發或建築所需之間接成本與稅捐（廣告行銷、管理、稅費等，元）' },
                ]}
                note="請留意不動產估價技術規則中資本利息計算期間與各項成本之定義，申論題寫出完整符號定義與公式即可拿到核心分數。"
              />

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <label className="space-y-1 text-xs font-bold text-stone-700">
                  <span>S：預期總銷（元）</span>
                  <input
                    type="number"
                    value={devTotalSales}
                    onChange={(e) => setDevTotalSales(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="space-y-1 text-xs font-bold text-stone-700">
                  <span>C：直接成本（元）</span>
                  <input
                    type="number"
                    value={devDirectCost}
                    onChange={(e) => setDevDirectCost(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="space-y-1 text-xs font-bold text-stone-700">
                  <span>M：間接成本（元）</span>
                  <input
                    type="number"
                    value={devIndirectCost}
                    onChange={(e) => setDevIndirectCost(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="space-y-1 text-xs font-bold text-stone-700">
                  <span>i：資本利息率（如 0.04）</span>
                  <input
                    type="number"
                    step="0.01"
                    value={devInterestRate}
                    onChange={(e) => setDevInterestRate(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="space-y-1 text-xs font-bold text-stone-700">
                  <span>R：利潤率（如 0.15）</span>
                  <input
                    type="number"
                    step="0.01"
                    value={devProfitRate}
                    onChange={(e) => setDevProfitRate(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </label>
              </div>

              <ResultBanner
                title="土地開發分析價格 V"
                mainValue={formatNtd(appraisalCalc.landDevValue)}
                formulaBreakdown={appraisalCalc.landDevBreakdown}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
