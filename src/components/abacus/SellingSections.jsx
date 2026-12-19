import React, { useMemo, useState } from 'react';
import { TAX_CONFIG } from '../../config/taxConfig.js';
import {
  parseStrictNonNegative,
  fmtMoney,
  calcLandValueTax,
  calcIncomeTax144,
  calcSellSummary,
} from '../../utils/taxCalculators.js';
import {
  InputCard,
  ErrorNotice,
  ResultBox,
  TaxSpecialRulesPanel,
} from './AbacusShared.jsx';

export function LandValueTaxSection() {
  const [lvtCurrent, setLvtCurrent] = useState('15000000');
  const [lvtPrev, setLvtPrev] = useState('10000000');
  const [isInherited, setIsInherited] = useState(false);
  const [inheritedBaseValue, setInheritedBaseValue] = useState('12000000');
  const [lvtMode, setLvtMode] = useState('onceLife10');
  const [lvtYears, setLvtYears] = useState('5');
  const [lvtRebuy, setLvtRebuy] = useState(false);
  const [lvtRebuyValue, setLvtRebuyValue] = useState('18000000');

  const result = useMemo(
    () =>
      calcLandValueTax({
        lvtCurrent,
        lvtPrev,
        isInherited,
        inheritedBaseValue,
        lvtMode,
        lvtYears,
        lvtRebuy,
        lvtRebuyValue,
      }),
    [
      lvtCurrent,
      lvtPrev,
      isInherited,
      inheritedBaseValue,
      lvtMode,
      lvtYears,
      lvtRebuy,
      lvtRebuyValue,
    ]
  );

  return (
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
              lvtMode === m.key
                ? 'bg-amber-900 text-amber-50'
                : 'bg-[#fffaf0] border border-amber-900/20 text-stone-800'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs font-black text-amber-950">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={isInherited}
            onChange={(e) => setIsInherited(e.target.checked)}
          />
          <span>繼承取得土地（重算前次移轉現值）</span>
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={lvtRebuy}
            onChange={(e) => setLvtRebuy(e.target.checked)}
          />
          <span>啟用重購退稅試算</span>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <InputCard
          label="申報移轉現值"
          hint="移轉時公告土地現值"
          example="15,000,000"
          value={lvtCurrent}
          onChange={setLvtCurrent}
          validation={parseStrictNonNegative(lvtCurrent)}
        />
        {!isInherited ? (
          <InputCard
            label="原規定／前次移轉現值"
            hint="上次取得時之移轉現值"
            example="10,000,000"
            value={lvtPrev}
            onChange={setLvtPrev}
            validation={parseStrictNonNegative(lvtPrev)}
          />
        ) : (
          <InputCard
            label="繼承開始時公告現值"
            hint="依土地稅法第 31 條重算前次現值"
            example="12,000,000"
            value={inheritedBaseValue}
            onChange={setInheritedBaseValue}
            validation={parseStrictNonNegative(inheritedBaseValue)}
          />
        )}
        <InputCard
          label="長期持有年數"
          hint="滿 20/30 年減徵參考"
          example="5"
          suffix="年"
          value={lvtYears}
          onChange={setLvtYears}
          disabled={lvtMode !== 'general'}
          disabledNote="自用 10% 不適用"
          validation={parseStrictNonNegative(lvtYears)}
        />
      </div>

      {lvtRebuy && (
        <div className="w-full sm:w-72">
          <InputCard
            label="重購土地地價總額"
            hint="新購土地之移轉現值（需留意 5 年列管）"
            example="18,000,000"
            value={lvtRebuyValue}
            onChange={setLvtRebuyValue}
            validation={parseStrictNonNegative(lvtRebuyValue)}
          />
        </div>
      )}

      <TaxSpecialRulesPanel
        nonTaxableItems={[
          '農地農用移轉與自然人得申請不課徵',
          '配偶相互贈與土地得申請不課徵',
        ]}
        exemptItems={[
          '繼承移轉免徵土增稅（前次現值重算）',
          '公設保留地尚未被徵收前移轉免徵',
        ]}
        riskItems={[
          '重購退稅後 5 年內改作他途或再移轉會追繳',
          '一生一次／一生一屋需符合設籍與持有年限',
        ]}
        lawRef={TAX_CONFIG.landValueTax.lawRef}
      />

      <ErrorNotice errors={result.errors} />
      {!result.errors.length && (
        <ResultBox
          title="土地增值稅（重購後實繳）"
          mainValue={fmtMoney(result.netTax)}
          formula={result.formula}
          note={result.note}
          lawRef={TAX_CONFIG.landValueTax.lawRef}
          taxType="landValueTax"
          taxAmount={result.netTax}
        />
      )}
    </div>
  );
}

export function IncomeTax144Section() {
  const [acquireDate, setAcquireDate] = useState('2021-03-01');
  const [saleDate, setSaleDate] = useState('2026-12-18');
  const [salePrice, setSalePrice] = useState('18000000');
  const [buyCost, setBuyCost] = useState('12000000');
  const [transferExpense, setTransferExpense] = useState('800000');
  const [isResident, setIsResident] = useState(true);
  const [isPreSale, setIsPreSale] = useState(false);
  const [isInvoluntary, setIsInvoluntary] = useState(false);
  const [isSelfUse144, setIsSelfUse144] = useState(false);
  const [selfUseYears144, setSelfUseYears144] = useState('6');
  const [priorLossDeduction, setPriorLossDeduction] = useState('0');
  const [rebuyRefund144, setRebuyRefund144] = useState('0');
  const [oldCalcMode, setOldCalcMode] = useState('actual');
  const [oldIncomeTaxRate, setOldIncomeTaxRate] = useState('0.2');

  const isNew144 = String(acquireDate || '') >= TAX_CONFIG.incomeTax144.cutoffDate;

  // 缺陷 4 修正：依取得日與出售日自動計算持有期間並選稅率級距。
  const holdingInfo = useMemo(() => {
    const a = new Date(`${acquireDate}T00:00:00`);
    const s = new Date(`${saleDate}T00:00:00`);
    if (Number.isNaN(a.getTime()) || Number.isNaN(s.getTime()) || s < a) {
      return { valid: false, years: 0, bracket: 'within2', label: '日期有誤：出售日不可早於取得日' };
    }
    let years = s.getFullYear() - a.getFullYear();
    const anniv = new Date(a);
    anniv.setFullYear(a.getFullYear() + years);
    if (s < anniv) years -= 1;
    const plusYears = (n) => { const d = new Date(a); d.setFullYear(a.getFullYear() + n); return d; };
    const bracket =
      s <= plusYears(2) ? 'within2' : s <= plusYears(5) ? 'over2to5' : s <= plusYears(10) ? 'over5to10' : 'over10';
    const rateLabel = { within2: '45%', over2to5: '35%', over5to10: '20%', over10: '15%' }[bracket];
    return { valid: true, years, bracket, label: `持有約 ${years} 年，自動套用 ${rateLabel}` };
  }, [acquireDate, saleDate]);
  const holdingBracket = holdingInfo.bracket;

  const result = useMemo(
    () =>
      calcIncomeTax144({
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
      }),
    [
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
    ]
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
          <label className="text-xs font-black text-amber-950">
            取得日期（自動分新／舊制）
          </label>
          <input
            type="date"
            value={acquireDate}
            onChange={(e) => setAcquireDate(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold"
          />
          <div className="text-[11px] font-black text-amber-800">
            {isNew144
              ? '已自動套用：新制（105/1/1 後）'
              : '已自動套用：舊制（104/12/31 前）'}
          </div>
        </div>
        <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
          <label className="text-xs font-black text-amber-950">
            出售日期（自動算持有期間）
          </label>
          <input
            type="date"
            value={saleDate}
            onChange={(e) => setSaleDate(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold"
          />
          <div className="text-[11px] font-black text-amber-800">{holdingInfo.label}</div>
        </div>
        <InputCard
          label="成交價額"
          example="18,000,000"
          value={salePrice}
          onChange={setSalePrice}
          validation={parseStrictNonNegative(salePrice)}
        />
        <InputCard
          label="取得成本"
          example="12,000,000"
          value={buyCost}
          onChange={setBuyCost}
          validation={parseStrictNonNegative(buyCost)}
        />
        <InputCard
          label="可減除移轉費用"
          hint="仲介費、廣告費、代書費等"
          example="800,000"
          value={transferExpense}
          onChange={setTransferExpense}
          validation={parseStrictNonNegative(transferExpense)}
        />
        <InputCard
          label="前期交易虧損扣抵"
          hint="3 年內房地合一交易損失"
          example="0"
          value={priorLossDeduction}
          onChange={setPriorLossDeduction}
          disabled={!isNew144}
          disabledNote="舊制不適用"
          validation={parseStrictNonNegative(priorLossDeduction)}
        />
        <InputCard
          label="重購退稅抵減"
          hint="小換大按比例退、大換小不退"
          example="0"
          value={rebuyRefund144}
          onChange={setRebuyRefund144}
          disabled={!isNew144}
          disabledNote="舊制不適用"
          validation={parseStrictNonNegative(rebuyRefund144)}
        />
      </div>

      {isNew144 ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
            <label className="text-xs font-black text-amber-950">持有期間稅率級距（自動）</label>
            <div className="w-full min-h-[44px] flex items-center rounded-xl border border-amber-900/20 bg-amber-50 px-3 text-sm font-black text-amber-950">
              {{ within2: '2 年以內（45%）', over2to5: '逾 2 年未逾 5 年（35%）', over5to10: '逾 5 年未逾 10 年（20%）', over10: '逾 10 年（15%）' }[holdingBracket]}
            </div>
            <div className="text-[11px] font-bold text-stone-600">依取得日與出售日自動判定，不需手選</div>
          </div>
          <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-2 text-xs font-black text-amber-950">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isResident}
                onChange={(e) => setIsResident(e.target.checked)}
              />
              <span>境內居住者</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isPreSale}
                onChange={(e) => setIsPreSale(e.target.checked)}
              />
              <span>預售屋／紅單交易</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isInvoluntary}
                onChange={(e) => setIsInvoluntary(e.target.checked)}
              />
              <span>非自願移轉（20%）</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isSelfUse144}
                onChange={(e) => setIsSelfUse144(e.target.checked)}
              />
              <span>自住 400 萬免稅（10%）</span>
            </label>
          </div>
          <InputCard
            label="設籍並自住年數"
            hint="需滿 6 年始符自住優惠"
            example="6"
            suffix="年"
            value={selfUseYears144}
            onChange={setSelfUseYears144}
            disabled={!isSelfUse144}
            disabledNote="勾選自住後啟用"
            validation={parseStrictNonNegative(selfUseYears144)}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
            <label className="text-xs font-black text-amber-950">舊制算法</label>
            <select
              value={oldCalcMode}
              onChange={(e) => setOldCalcMode(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold"
            >
              <option value="actual">核實申報</option>
              <option value="deemed">設算申報（高價房屋 20% 基準）</option>
            </select>
          </div>
          <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
            <label className="text-xs font-black text-amber-950">綜所稅邊際稅率</label>
            <select
              value={oldIncomeTaxRate}
              onChange={(e) => setOldIncomeTaxRate(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold"
            >
              <option value="0.05">5%</option>
              <option value="0.12">12%</option>
              <option value="0.2">20%</option>
              <option value="0.3">30%</option>
              <option value="0.4">40%</option>
            </select>
          </div>
        </div>
      )}

      <TaxSpecialRulesPanel
        nonTaxableItems={['自住 400 萬免稅額、重購退稅（小換大按比例退）']}
        exemptItems={['符合排富與自住條件之重購抵減']}
        riskItems={[
          '登記完成次日起 30 日內須申報',
          '重購後 5 年內改作他途或出售恐追繳稅款',
        ]}
        lawRef={TAX_CONFIG.incomeTax144.lawRef}
      />

      <ErrorNotice errors={result.errors} />
      {!result.errors.length && (
        <ResultBox
          title={result.systemLabel}
          mainValue={fmtMoney(result.tax)}
          formula={result.formula}
          note={result.note}
          lawRef={TAX_CONFIG.incomeTax144.lawRef}
          taxType="incomeTax144"
          taxAmount={result.tax}
        />
      )}
    </div>
  );
}

export function SellSummarySection() {
  const [summarySalePrice, setSummarySalePrice] = useState('18000000');
  const [summaryLvt, setSummaryLvt] = useState('450000');
  const [summaryIncomeTax, setSummaryIncomeTax] = useState('1820000');
  const [summaryBrokerRate, setSummaryBrokerRate] = useState('2');
  const [summaryMiscFee, setSummaryMiscFee] = useState('30000');

  const result = useMemo(
    () =>
      calcSellSummary({
        summarySalePrice,
        summaryLvt,
        summaryIncomeTax,
        summaryBrokerRate,
        summaryMiscFee,
      }),
    [
      summarySalePrice,
      summaryLvt,
      summaryIncomeTax,
      summaryBrokerRate,
      summaryMiscFee,
    ]
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <InputCard
          label="成交總價"
          example="18,000,000"
          value={summarySalePrice}
          onChange={setSummarySalePrice}
          validation={parseStrictNonNegative(summarySalePrice)}
        />
        <InputCard
          label="土地增值稅"
          example="450,000"
          value={summaryLvt}
          onChange={setSummaryLvt}
          validation={parseStrictNonNegative(summaryLvt)}
        />
        <InputCard
          label="房地合一／舊制所得稅"
          example="1,820,000"
          value={summaryIncomeTax}
          onChange={setSummaryIncomeTax}
          validation={parseStrictNonNegative(summaryIncomeTax)}
        />
        <InputCard
          label="仲介費率"
          hint="以 2 代表 2%"
          suffix="%"
          example="2"
          value={summaryBrokerRate}
          onChange={setSummaryBrokerRate}
          validation={parseStrictNonNegative(summaryBrokerRate)}
        />
        <InputCard
          label="代書／塗銷／雜項"
          hint="塗銷設定、履保等費用"
          example="30,000"
          value={summaryMiscFee}
          onChange={setSummaryMiscFee}
          validation={parseStrictNonNegative(summaryMiscFee)}
        />
      </div>

      <TaxSpecialRulesPanel
        nonTaxableItems={['農地農用／配偶贈與不課徵可使土增稅項降為 0']}
        exemptItems={['新市鎮減免與重購退稅可降低實際現金流出']}
        riskItems={['房貸提前清償違約金、交屋保留款未列入會影響實拿']}
        lawRef="土地稅法、所得稅法、不動產經紀業管理條例"
      />

      <ErrorNotice errors={result.errors} />
      {!result.errors.length && (
        <ResultBox
          title="賣房預估實拿金額"
          mainValue={fmtMoney(result.netProceeds)}
          formula={result.formula}
          note={`稅費與仲介總成本：${fmtMoney(result.totalCost)}`}
          lawRef="土地稅法、所得稅法、不動產經紀業管理條例"
          taxType="incomeTax144"
          taxAmount={result.totalCost}
        />
      )}
    </div>
  );
}
