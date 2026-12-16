import React, { useMemo } from 'react';

const LAND_TAX_BRACKETS = [
  { level: 1, maxMul: 5, rate: 0.01, diffFactor: 0 },
  { level: 2, maxMul: 10, rate: 0.015, diffFactor: 0.005 },
  { level: 3, maxMul: 15, rate: 0.025, diffFactor: 0.015 },
  { level: 4, maxMul: 20, rate: 0.035, diffFactor: 0.03 },
  { level: 5, maxMul: 25, rate: 0.045, diffFactor: 0.05 },
  { level: 6, maxMul: 999, rate: 0.055, diffFactor: 0.075 },
];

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
  const abacusCalc = useMemo(() => {
    const totalVal = Math.max(0, Number(taxableLandValue) || 0);
    const startVal = Math.max(1, Number(startingUnitValue) || 1);
    const multiple = totalVal / startVal;
    const bracket =
      LAND_TAX_BRACKETS.find((b) => multiple <= b.maxMul) ||
      LAND_TAX_BRACKETS[LAND_TAX_BRACKETS.length - 1];

    let landTaxAmount = 0;
    let landTaxNote = '';
    if (landTaxMode === 'selfUse2') {
      landTaxAmount = Math.round(totalVal * 0.002);
      landTaxNote =
        '自用住宅用地稅率 2‰（0.2%）：須都市土地未逾 3 公畝／非都市未逾 7 公畝，且有土地所有權人或其配偶、直系親屬設籍並無出租或供營業使用。';
    } else if (landTaxMode === 'special10') {
      landTaxAmount = Math.round(totalVal * 0.01);
      landTaxNote =
        '工業用地、礦業用地、私立公園、動物園、體育場所用地、寺廟教堂用地、政府興辦公共設施等特別稅率 10‰（1%），按核定使用條件課徵。';
    } else {
      landTaxAmount = Math.max(
        0,
        Math.round(totalVal * bracket.rate - startVal * bracket.diffFactor)
      );
      landTaxNote = `一般用地累進課徵（第 ${bracket.level} 級，稅率 ${(
        bracket.rate * 100
      ).toFixed(1)}%）；依法免稅之公有土地、公共設施保留地符合免稅要件者另依規定免徵。`;
    }

    const currVal = Math.max(0, Number(currentLandValue) || 0);
    const prevVal = Math.max(0, Number(prevLandValue) || 0);
    const gainAmount = Math.max(0, currVal - prevVal);
    const holdRedRate = Number(longHoldReduction) || 0;

    let baseRate = 0.2;
    let lvNote = '一般用地第 1 級稅率 20% 試算';
    if (landValueTaxMode === 'onceLife10') {
      baseRate = 0.1;
      lvNote =
        '自用住宅用地「一生一次」優惠稅率 10%（都市未逾 3 公畝／非都市未逾 7 公畝，出售前 1 年內無供營業或出租）。';
    } else if (landValueTaxMode === 'oneHouse10') {
      baseRate = 0.1;
      lvNote =
        '自用住宅用地「一生一屋」優惠稅率 10%（需曾享一生一次、持有滿 6 年、本人配偶及未成年子女於該地辦竣戶籍登記連續滿 6 年、出售前 5 年內無供營業或出租且無該自用住宅以外房屋）。';
    } else if (landValueTaxMode === 'general30') {
      baseRate = 0.3;
      lvNote = '一般用地第 2 級稅率 30% 試算';
    } else if (landValueTaxMode === 'general40') {
      baseRate = 0.4;
      lvNote = '一般用地第 3 級稅率 40% 試算';
    }

    const afterHoldFactor = Math.max(0, 1 - holdRedRate);
    const lvTaxAmount = Math.round(gainAmount * baseRate * afterHoldFactor);

    const deedVal = Math.max(0, Number(deedBaseValue) || 0);
    const deedAmount = Math.round(deedVal * (Number(deedRate) || 0));

    const sPrice = Math.max(0, Number(salePrice) || 0);
    const bCost = Math.max(0, Number(buyCost) || 0);
    const tExp = Math.max(0, Number(transferExpense) || 0);
    const taxableGain = Math.max(0, sPrice - bCost - tExp);

    let houseIncomeTax = 0;
    let taxNote = '';
    if (incomeTaxMode === 'self6y') {
      const over4m = Math.max(0, taxableGain - 4000000);
      houseIncomeTax = Math.round(over4m * 0.1);
      taxNote = `自住滿 6 年 400 萬免稅，超過部分（NT$ ${over4m.toLocaleString()}）按 10% 課徵`;
    } else {
      const rate = Number(incomeTaxMode) || 0;
      houseIncomeTax = Math.round(taxableGain * rate);
      taxNote = `按 ${(rate * 100).toFixed(0)}% 稅率課徵`;
    }

    const hVal = Math.max(0, Number(houseCurrentValue) || 0);
    const hTaxAmount = Math.round(hVal * (Number(houseTaxRate) || 0));

    const cNew = Math.max(0, Number(costNew) || 0);
    const eYears = Math.max(0, Number(elapsedYears) || 0);
    const tYears = Math.max(1, Number(totalLifeYears) || 1);
    const depreciationRatio = Math.min(1, eYears / tYears);
    const depreciatedValue = Math.round(cNew * (1 - depreciationRatio));

    const nInc = Math.max(0, Number(netIncome) || 0);
    const cRate = Math.max(0.0001, Number(capRate) || 0.0001);
    const incomeValue = Math.round(nInc / cRate);

    const cPrice = Math.max(0, Number(compPrice) || 0);
    const aFactor = Math.max(0, Number(adjFactor) || 0);
    const comparedValue = Math.round(cPrice * aFactor);

    const sVal = Math.max(0, Number(devTotalSales) || 0);
    const cDirect = Math.max(0, Number(devDirectCost) || 0);
    const mIndirect = Math.max(0, Number(devIndirectCost) || 0);
    const iRate = Math.max(0, Number(devInterestRate) || 0);
    const rProfit = Math.max(0, Number(devProfitRate) || 0);
    const landDevValue = Math.round(
      sVal / (1 + rProfit) / (1 + iRate) - (cDirect + mIndirect)
    );

    return {
      multiple: multiple.toFixed(2),
      bracket,
      landTaxAmount,
      landTaxNote,
      gainAmount,
      lvTaxAmount,
      lvNote,
      holdRedPct: (holdRedRate * 100).toFixed(0),
      deedAmount,
      taxableGain,
      houseIncomeTax,
      taxNote,
      hTaxAmount,
      depreciationRatio: (depreciationRatio * 100).toFixed(1),
      depreciatedValue,
      incomeValue,
      comparedValue,
      landDevValue,
    };
  }, [
    taxableLandValue,
    startingUnitValue,
    landTaxMode,
    currentLandValue,
    prevLandValue,
    landValueTaxMode,
    longHoldReduction,
    deedBaseValue,
    deedRate,
    salePrice,
    buyCost,
    transferExpense,
    incomeTaxMode,
    houseCurrentValue,
    houseTaxRate,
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
    <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'landTax', label: '地價稅' },
          { id: 'landValueTax', label: '土地增值稅' },
          { id: 'deedTax', label: '契稅' },
          { id: 'incomeTax', label: '房地合一稅' },
          { id: 'houseTax', label: '房屋稅 2.0' },
          { id: 'appraisal', label: '估價公式' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setAbacusTab(t.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
              abacusTab === t.id
                ? 'bg-amber-800 text-white'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {abacusTab === 'landTax' && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-stone-700">課稅模式</label>
              <select
                value={landTaxMode}
                onChange={(e) => setLandTaxMode(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              >
                <option value="progressive">一般用地累進課徵</option>
                <option value="selfUse2">自用住宅用地（2‰）</option>
                <option value="special10">特別稅率用地（10‰）</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700">
                課稅地價總額（元）
              </label>
              <input
                type="number"
                value={taxableLandValue}
                onChange={(e) => setTaxableLandValue(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700">
                累進起點地價（元）
              </label>
              <input
                type="number"
                value={startingUnitValue}
                onChange={(e) => setStartingUnitValue(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div className="rounded-2xl bg-amber-50 p-4 space-y-2">
            <div className="text-xs font-bold text-amber-900">試算應納地價稅</div>
            <div className="text-2xl font-black text-amber-950">
              NT$ {abacusCalc.landTaxAmount.toLocaleString()}
            </div>
            <div className="text-xs text-stone-600">
              起點地價倍數：{abacusCalc.multiple} 倍
            </div>
            <p className="text-xs leading-relaxed text-stone-700">
              {abacusCalc.landTaxNote}
            </p>
          </div>
        </div>
      )}

      {abacusTab === 'landValueTax' && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-stone-700">適用稅率別</label>
              <select
                value={landValueTaxMode}
                onChange={(e) => setLandValueTaxMode(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              >
                <option value="onceLife10">自用住宅一生一次（10%）</option>
                <option value="oneHouse10">自用住宅一生一屋（10%）</option>
                <option value="general20">一般用地第 1 級（20%）</option>
                <option value="general30">一般用地第 2 級（30%）</option>
                <option value="general40">一般用地第 3 級（40%）</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700">
                申報移轉現值（元）
              </label>
              <input
                type="number"
                value={currentLandValue}
                onChange={(e) => setCurrentLandValue(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700">
                前次移轉現值或原規定地價（元）
              </label>
              <input
                type="number"
                value={prevLandValue}
                onChange={(e) => setPrevLandValue(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700">
                長期持有減徵比例
              </label>
              <select
                value={longHoldReduction}
                onChange={(e) => setLongHoldReduction(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              >
                <option value="0">無減徵（0%）</option>
                <option value="0.2">持有逾 20 年減徵 20%</option>
                <option value="0.3">持有逾 30 年減徵 30%</option>
                <option value="0.4">持有逾 40 年減徵 40%</option>
              </select>
            </div>
          </div>
          <div className="rounded-2xl bg-amber-50 p-4 space-y-2">
            <div className="text-xs font-bold text-amber-900">試算土地增值稅</div>
            <div className="text-2xl font-black text-amber-950">
              NT$ {abacusCalc.lvTaxAmount.toLocaleString()}
            </div>
            <div className="text-xs text-stone-600">
              土地漲價總數額：NT$ {abacusCalc.gainAmount.toLocaleString()}（減徵{' '}
              {abacusCalc.holdRedPct}%）
            </div>
            <p className="text-xs leading-relaxed text-stone-700">{abacusCalc.lvNote}</p>
          </div>
        </div>
      )}

      {abacusTab === 'deedTax' && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-stone-700">
                契稅核定契價（元）
              </label>
              <input
                type="number"
                value={deedBaseValue}
                onChange={(e) => setDeedBaseValue(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700">契稅稅率</label>
              <select
                value={deedRate}
                onChange={(e) => setDeedRate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              >
                <option value="0.06">買賣／贈與／占有（6%）</option>
                <option value="0.04">設定典權（4%）</option>
                <option value="0.02">交換／分割（2%）</option>
              </select>
            </div>
          </div>
          <div className="rounded-2xl bg-amber-50 p-4 space-y-2">
            <div className="text-xs font-bold text-amber-900">試算應納契稅</div>
            <div className="text-2xl font-black text-amber-950">
              NT$ {abacusCalc.deedAmount.toLocaleString()}
            </div>
          </div>
        </div>
      )}

      {abacusTab === 'incomeTax' && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-stone-700">成交價額（元）</label>
              <input
                type="number"
                value={salePrice}
                onChange={(e) => setSalePrice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700">取得成本（元）</label>
              <input
                type="number"
                value={buyCost}
                onChange={(e) => setBuyCost(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700">
                移轉費用（元）
              </label>
              <input
                type="number"
                value={transferExpense}
                onChange={(e) => setTransferExpense(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700">持有期間／稅率</label>
              <select
                value={incomeTaxMode}
                onChange={(e) => setIncomeTaxMode(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              >
                <option value="0.45">持有 2 年以內（45%）</option>
                <option value="0.35">持有逾 2 年未逾 5 年（35%）</option>
                <option value="0.2">持有逾 5 年未逾 10 年（20%）</option>
                <option value="0.15">持有逾 10 年（15%）</option>
                <option value="self6y">自住滿 6 年（400 萬免稅，超額 10%）</option>
              </select>
            </div>
          </div>
          <div className="rounded-2xl bg-amber-50 p-4 space-y-2">
            <div className="text-xs font-bold text-amber-900">試算房地合一稅</div>
            <div className="text-2xl font-black text-amber-950">
              NT$ {abacusCalc.houseIncomeTax.toLocaleString()}
            </div>
            <div className="text-xs text-stone-600">
              課稅所得：NT$ {abacusCalc.taxableGain.toLocaleString()}
            </div>
            <p className="text-xs leading-relaxed text-stone-700">{abacusCalc.taxNote}</p>
          </div>
        </div>
      )}

      {abacusTab === 'houseTax' && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-stone-700">
                房屋現值（元）
              </label>
              <input
                type="number"
                value={houseCurrentValue}
                onChange={(e) => setHouseCurrentValue(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700">適用稅率</label>
              <select
                value={houseTaxRate}
                onChange={(e) => setHouseTaxRate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              >
                <option value="0.012">自住／公益出租／出租申報達租金標準（1.2%）</option>
                <option value="0.01">單一自住房屋（1.0%）</option>
                <option value="0.032">非自住一般房屋試算（3.2%）</option>
                <option value="0.048">非自住高稅率試算（4.8%）</option>
              </select>
            </div>
          </div>
          <div className="rounded-2xl bg-amber-50 p-4 space-y-2">
            <div className="text-xs font-bold text-amber-900">試算應納房屋稅</div>
            <div className="text-2xl font-black text-amber-950">
              NT$ {abacusCalc.hTaxAmount.toLocaleString()}
            </div>
          </div>
        </div>
      )}

      {abacusTab === 'appraisal' && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 rounded-2xl border border-stone-200 p-4">
            <div className="text-xs font-extrabold text-amber-900">
              成本法（建物折舊試算）
            </div>
            <input
              type="number"
              value={costNew}
              onChange={(e) => setCostNew(e.target.value)}
              placeholder="全新重建成本"
              className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={elapsedYears}
                onChange={(e) => setElapsedYears(e.target.value)}
                placeholder="經過年數"
                className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
              />
              <input
                type="number"
                value={totalLifeYears}
                onChange={(e) => setTotalLifeYears(e.target.value)}
                placeholder="經濟耐用年數"
                className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
              />
            </div>
            <div className="text-xs font-bold text-stone-800">
              折舊率：{abacusCalc.depreciationRatio}% → 試算價值：NT${' '}
              {abacusCalc.depreciatedValue.toLocaleString()}
            </div>
          </div>

          <div className="space-y-2 rounded-2xl border border-stone-200 p-4">
            <div className="text-xs font-extrabold text-amber-900">收益法（直接資本化）</div>
            <input
              type="number"
              value={netIncome}
              onChange={(e) => setNetIncome(e.target.value)}
              placeholder="年淨收益"
              className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
            />
            <input
              type="number"
              step="0.001"
              value={capRate}
              onChange={(e) => setCapRate(e.target.value)}
              placeholder="收益資本化率（如 0.025）"
              className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
            />
            <div className="text-xs font-bold text-stone-800">
              試算收益價格：NT$ {abacusCalc.incomeValue.toLocaleString()}
            </div>
          </div>

          <div className="space-y-2 rounded-2xl border border-stone-200 p-4">
            <div className="text-xs font-extrabold text-amber-900">比較法</div>
            <input
              type="number"
              value={compPrice}
              onChange={(e) => setCompPrice(e.target.value)}
              placeholder="比較標的價格"
              className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
            />
            <input
              type="number"
              step="0.01"
              value={adjFactor}
              onChange={(e) => setAdjFactor(e.target.value)}
              placeholder="總調整率（如 1.05）"
              className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
            />
            <div className="text-xs font-bold text-stone-800">
              試算比準價格：NT$ {abacusCalc.comparedValue.toLocaleString()}
            </div>
          </div>

          <div className="space-y-2 rounded-2xl border border-stone-200 p-4">
            <div className="text-xs font-extrabold text-amber-900">土地開發分析法</div>
            <input
              type="number"
              value={devTotalSales}
              onChange={(e) => setDevTotalSales(e.target.value)}
              placeholder="開發後預估總銷售金額"
              className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={devDirectCost}
                onChange={(e) => setDevDirectCost(e.target.value)}
                placeholder="直接成本"
                className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
              />
              <input
                type="number"
                value={devIndirectCost}
                onChange={(e) => setDevIndirectCost(e.target.value)}
                placeholder="間接成本"
                className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.01"
                value={devInterestRate}
                onChange={(e) => setDevInterestRate(e.target.value)}
                placeholder="資本利息率（如 0.04）"
                className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
              />
              <input
                type="number"
                step="0.01"
                value={devProfitRate}
                onChange={(e) => setDevProfitRate(e.target.value)}
                placeholder="利潤率（如 0.15）"
                className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
              />
            </div>
            <div className="text-xs font-bold text-stone-800">
              試算土地開發分析價格：NT$ {abacusCalc.landDevValue.toLocaleString()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
