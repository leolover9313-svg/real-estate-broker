import React, { useMemo, useState } from 'react';
import { ShieldCheck, Info } from 'lucide-react';
import { TAX_CONFIG } from '../../config/taxConfig.js';
import {
  parseStrictNonNegative,
  fmtMoney,
  calcGiftTax,
  calcEstateTax,
  calcFamilyCompare,
  calcRentalTax,
  calcAppraisalFourMethods,
} from '../../utils/taxCalculators.js';
import {
  InputCard,
  ErrorNotice,
  ResultBox,
  TaxSpecialRulesPanel,
} from './AbacusShared.jsx';

const EXEMPTION_ROWS = [
  {
    tax: '房屋稅、地價稅、契稅',
    type: '減免（新市鎮）',
    detail:
      '新市鎮特定區內建築物興建完成（取得使照）後，第 1 年免徵、第 2 年減 80%、第 3 年減 60%、第 4 年減 40%、第 5 年減 20%，第 6 年起全額課徵。',
    law: '新市鎮開發條例第 25 條',
  },
  {
    tax: '土地增值稅',
    type: '得申請不課徵',
    detail:
      '① 作農業使用之農業用地移轉與自然人。② 配偶相互贈與之土地（再移轉予第三人時，以第一次贈與前原規定地價或前次移轉現值為原地價）。',
    law: '土地稅法第 39-2、28-2 條',
  },
  {
    tax: '土地增值稅',
    type: '免徵',
    detail:
      '① 公共設施保留地在尚未被徵收前之移轉。② 因繼承而移轉之土地（日後再移轉以前次現值改按繼承開始時公告現值重算）。③ 各級政府出售或受贈之公/私有土地。',
    law: '土地稅法第 39、28 條',
  },
  {
    tax: '地價稅',
    type: '免徵',
    detail:
      '① 農業用地作農業使用（目前停徵田賦）。② 無償供公眾通行之道路土地、符合規定之騎樓走廊地等。',
    law: '土地稅法第 22 條、減免規則第 9、10 條',
  },
  {
    tax: '房屋稅',
    type: '免徵',
    detail:
      '① 住家用房屋現值在 10 萬元以下（房屋稅 2.0 增訂全國限 3 戶且須為自然人持有）。② 專供祭祀用之宗祠、宗教團體寺院教堂等。',
    law: '房屋稅條例第 15 條',
  },
  {
    tax: '遺產稅／贈與稅',
    type: '不計入總額',
    detail:
      '① 作農業使用之農業用地及其地上農作物（5 年列管繼續農用）。② 公共設施保留地因繼承或配偶／直系血親間贈與移轉。③ 捐贈各級政府或公益慈善機關之財產。',
    law: '遺贈稅法第 17、20 條、都計法第 50-1 條',
  },
  {
    tax: '契稅',
    type: '免徵',
    detail:
      '各級政府機關、地方自治團體、公立學校取得之非營業用不動產，以及因繼承取得之房屋。',
    law: '契稅條例第 14 條',
  },
];

export function GiftTaxSection() {
  const [giftDate, setGiftDate] = useState('2026-12-18');
  const [giftAmount, setGiftAmount] = useState('10000000');
  const [giftDeduction, setGiftDeduction] = useState('0');

  const result = useMemo(
    () => calcGiftTax({ giftDate, giftAmount, giftDeduction }),
    [giftDate, giftAmount, giftDeduction]
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
          <label className="text-xs font-black text-amber-950">贈與發生日期</label>
          <input
            type="date"
            value={giftDate}
            onChange={(e) => setGiftDate(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold"
          />
          <div className="text-[11px] font-black text-amber-800">
            {result.is2027
              ? '已自動套用：2027 新制（273 萬免稅額）'
              : '已自動套用：2026 以前舊制（244 萬免稅額）'}
          </div>
        </div>
        <InputCard
          label="本年度贈與總額"
          hint="2026 年 244 萬／2027 年 273 萬"
          example="10,000,000"
          value={giftAmount}
          onChange={setGiftAmount}
          validation={parseStrictNonNegative(giftAmount)}
        />
        <InputCard
          label="其他扣除額（如不計入財產）"
          example="0"
          value={giftDeduction}
          onChange={setGiftDeduction}
          validation={parseStrictNonNegative(giftDeduction)}
        />
      </div>

      <TaxSpecialRulesPanel
        nonTaxableItems={[
          '農地農用、公設保留地等符合要件得不計入贈與總額',
          '捐贈各級政府或公立機關財產不計入',
        ]}
        exemptItems={['年度免稅額（2026 年 244 萬／2027 年 273 萬）']}
        riskItems={['同年度多次贈與合併計稅；配偶贈與另涉土增稅不課徵']}
        lawRef={TAX_CONFIG.giftTax.lawRef}
      />

      <ErrorNotice errors={result.errors} />
      {!result.errors.length && (
        <>
          <ResultBox
            title="預估贈與稅"
            mainValue={fmtMoney(result.activeTax)}
            formula={result.formula}
            lawRef={TAX_CONFIG.giftTax.lawRef}
            effectiveLabel={
              result.is2027
                ? '2027/01/01 起新制（免稅額 273 萬）'
                : '2026 年以前舊制（免稅額 244 萬）'
            }
            taxType="giftTax"
            taxAmount={result.activeTax}
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
              <div className="font-bold text-stone-500">2026 年以前（244 萬）</div>
              <div className="text-sm font-black text-stone-900">
                {fmtMoney(result.tax2026)}
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <div className="font-bold text-emerald-800">2027 年起新制（273 萬）</div>
              <div className="text-sm font-black text-emerald-950">
                {fmtMoney(result.tax2027)}
              </div>
            </div>
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3">
              <div className="font-bold text-amber-900">新舊制差額（省稅）</div>
              <div className="text-sm font-black text-amber-950">
                {fmtMoney(result.diff)}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function EstateTaxSection() {
  const [estateDate, setEstateDate] = useState('2026-12-18');
  const [estateAmount, setEstateAmount] = useState('35000000');
  const [giftToSpouse2Y, setGiftToSpouse2Y] = useState('0');
  const [giftToHeirs2Y, setGiftToHeirs2Y] = useState('0');
  const [spouseRemainderClaim, setSpouseRemainderClaim] = useState('0');
  const [funeralExpense, setFuneralExpense] = useState('1380000');
  const [hasSpouse, setHasSpouse] = useState(true);
  const [descendantCount, setDescendantCount] = useState('2');
  const [parentCount, setParentCount] = useState('0');
  const [otherEstateDeduction, setOtherEstateDeduction] = useState('0');

  const result = useMemo(
    () =>
      calcEstateTax({
        estateDate,
        estateAmount,
        giftToSpouse2Y,
        giftToHeirs2Y,
        spouseRemainderClaim,
      funeralExpense,
        hasSpouse,
        descendantCount,
        parentCount,
        otherEstateDeduction,
      }),
    [
      estateDate,
      estateAmount,
      giftToSpouse2Y,
      giftToHeirs2Y,
      spouseRemainderClaim,
      funeralExpense,
      hasSpouse,
      descendantCount,
      parentCount,
      otherEstateDeduction,
    ]
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
          <label className="text-xs font-black text-amber-950">繼承（死亡）發生日期</label>
          <input
            type="date"
            value={estateDate}
            onChange={(e) => setEstateDate(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold"
          />
          <div className="text-[11px] font-black text-amber-800">
            {result.is2027
              ? '免稅額：2027 新制 1,492 萬'
              : '免稅額：2026 以前 1,333 萬'}
          </div>
          <div className="text-[10px] font-bold text-stone-600">
            {result.isTwoYearNewLaw
              ? '2年內贈與：適用 2026/09/13 新法'
              : '2年內贈與：尚未達新法生效日'}
          </div>
        </div>
        <InputCard
          label="一般遺產總額"
          hint="死亡時名下遺產總額"
          example="35,000,000"
          value={estateAmount}
          onChange={setEstateAmount}
          validation={parseStrictNonNegative(estateAmount)}
        />
        <InputCard
          label="其他扣除額（債務等）"
          example="0"
          value={otherEstateDeduction}
          onChange={setOtherEstateDeduction}
          validation={parseStrictNonNegative(otherEstateDeduction)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <InputCard
          label="死亡前 2 年內贈與配偶"
          hint="併入遺產總額，並計入剩餘財產差額基礎"
          example="0"
          value={giftToSpouse2Y}
          onChange={setGiftToSpouse2Y}
          validation={parseStrictNonNegative(giftToSpouse2Y)}
        />
        <InputCard
          label="死亡前 2 年內贈與其他繼承人"
          hint="併入遺產總額並按比例分擔稅額"
          example="0"
          value={giftToHeirs2Y}
          onChange={setGiftToHeirs2Y}
          validation={parseStrictNonNegative(giftToHeirs2Y)}
        />
        <InputCard
          label="剩餘財產差額分配扣除額"
          hint="自行填申報金額，預設 0，不自動估算"
          example="0"
          value={spouseRemainderClaim}
          onChange={setSpouseRemainderClaim}
          disabled={!hasSpouse}
          disabledNote="勾選有配偶時啟用"
          validation={parseStrictNonNegative(spouseRemainderClaim)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 flex items-center text-xs font-black text-amber-950">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={hasSpouse}
              onChange={(e) => setHasSpouse(e.target.checked)}
            />
            <span>有配偶（配偶扣除額 553 萬元）</span>
          </label>
        </div>
        <InputCard
          label="直系血親卑親屬人數"
          hint="每人 56 萬元扣除額"
          example="2"
          suffix="人"
          value={descendantCount}
          onChange={setDescendantCount}
          validation={parseStrictNonNegative(descendantCount)}
        />
        <InputCard
          label="父母人數"
          hint="每人 138 萬元扣除額"
          example="0"
          suffix="人"
          value={parentCount}
          onChange={setParentCount}
          validation={parseStrictNonNegative(parentCount)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <InputCard
          label="喪葬費扣除額"
          hint="法定扣除額 138 萬元為上限"
          example="1,380,000"
          value={funeralExpense}
          onChange={setFuneralExpense}
          validation={parseStrictNonNegative(funeralExpense)}
        />
      </div>

      <TaxSpecialRulesPanel
        nonTaxableItems={[
          '農地農用（5 年列管）、公設保留地不計入遺產總額',
        ]}
        exemptItems={['免稅額（2026 年 1,333 萬／2027 年 1,492 萬）']}
        riskItems={[
          '死亡前 2 年內贈與併計並按比例分擔稅額',
          '剩餘財產差額分配需於期限內申報與移轉',
        ]}
        lawRef={TAX_CONFIG.estateTax.lawRef}
      />

      <ErrorNotice errors={result.errors} />
      {!result.errors.length && (
        <>
          <ResultBox
            title="預估遺產稅"
            mainValue={fmtMoney(result.activeTax)}
            formula={result.formula}
            note={result.note}
            lawRef={TAX_CONFIG.estateTax.lawRef}
            effectiveLabel={
              result.is2027
                ? '2027/01/01 起新制（1,492 萬）'
                : '2026 年以前舊制（1,333 萬）'
            }
            taxType="estateTax"
            taxAmount={result.activeTax}
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
              <div className="font-bold text-stone-500">2026 年以前（1,333 萬）</div>
              <div className="text-sm font-black text-stone-900">
                {fmtMoney(result.tax2026)}
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <div className="font-bold text-emerald-800">2027 年起新制（1,492 萬）</div>
              <div className="text-sm font-black text-emerald-950">
                {fmtMoney(result.tax2027)}
              </div>
            </div>
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3">
              <div className="font-bold text-amber-900">新舊制差額（省稅）</div>
              <div className="text-sm font-black text-amber-950">
                {fmtMoney(result.diff)}
              </div>
            </div>
          </div>
          {result.total2YGift > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-sky-200 bg-sky-50 p-3">
                <div className="font-bold text-sky-900">配偶受贈按比例負擔稅額</div>
                <div className="text-sm font-black text-sky-950">
                  {fmtMoney(result.spouseShareTax)}
                </div>
              </div>
              <div className="rounded-xl border border-orange-200 bg-orange-50 p-3">
                <div className="font-bold text-orange-900">
                  其他繼承人受贈按比例負擔稅額
                </div>
                <div className="text-sm font-black text-orange-950">
                  {fmtMoney(result.heirsShareTax)}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function FamilyCompareSection() {
  const [compareDate, setCompareDate] = useState('2026-12-18');
  const [familyValue, setFamilyValue] = useState('20000000');
  const [familyPrevValue, setFamilyPrevValue] = useState('12000000');
  const [familyBrokerRate, setFamilyBrokerRate] = useState('2');

  const result = useMemo(
    () =>
      calcFamilyCompare({
        compareDate,
        familyValue,
        familyPrevValue,
        familyBrokerRate,
      }),
    [compareDate, familyValue, familyPrevValue, familyBrokerRate]
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
          <label className="text-xs font-black text-amber-950">基準年度日期</label>
          <input
            type="date"
            value={compareDate}
            onChange={(e) => setCompareDate(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold"
          />
          <div className="text-[11px] font-black text-amber-800">
            {result.is2027 ? '2027 新制免稅額' : '2026 以前免稅額'}
          </div>
        </div>
        <InputCard
          label="標的現值／買賣價"
          example="20,000,000"
          value={familyValue}
          onChange={setFamilyValue}
          validation={parseStrictNonNegative(familyValue)}
        />
        <InputCard
          label="前次移轉現值（買賣用）"
          example="12,000,000"
          value={familyPrevValue}
          onChange={setFamilyPrevValue}
          validation={parseStrictNonNegative(familyPrevValue)}
        />
        <InputCard
          label="仲介費率（買賣用）"
          hint="以 2 代表 2%"
          suffix="%"
          example="2"
          value={familyBrokerRate}
          onChange={setFamilyBrokerRate}
          validation={parseStrictNonNegative(familyBrokerRate)}
        />
      </div>

      <TaxSpecialRulesPanel
        nonTaxableItems={['農地農用／配偶贈與不課徵可大幅改變三方稅負']}
        exemptItems={['繼承免徵土增稅；新市鎮減免可降低買賣契稅']}
        riskItems={['移轉省稅但未來出售房地合一稅持有期間與成本認定需一併評估']}
        lawRef={TAX_CONFIG.familyCompare.lawRef}
      />

      <ErrorNotice errors={result.errors} />
      {!result.errors.length && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border-2 border-amber-900/20 bg-[#fffaf0] p-4 space-y-1">
              <div className="text-xs font-black text-amber-900">贈與過戶估算</div>
              <div className="text-lg font-black text-amber-950">
                {fmtMoney(result.giftTotal)}
              </div>
            </div>
            <div className="rounded-2xl border-2 border-emerald-700/25 bg-emerald-50/70 p-4 space-y-1">
              <div className="text-xs font-black text-emerald-900">繼承過戶估算</div>
              <div className="text-lg font-black text-emerald-950">
                {fmtMoney(result.estateTotal)}
              </div>
            </div>
            <div className="rounded-2xl border-2 border-sky-700/25 bg-sky-50/70 p-4 space-y-1">
              <div className="text-xs font-black text-sky-900">買賣過戶估算</div>
              <div className="text-lg font-black text-sky-950">
                {fmtMoney(result.saleTotal)}
              </div>
              <div className="text-[11px] text-stone-600">
                契稅 {fmtMoney(result.deedTax)}＋土增 {fmtMoney(result.lvt)}＋仲介{' '}
                {fmtMoney(result.brokerFee)}
              </div>
            </div>
          </div>
          <ResultBox
            title="三種過戶方式稅負總覽"
            mainValue={`贈與 ${fmtMoney(result.giftTotal)}／繼承 ${fmtMoney(
              result.estateTotal
            )}／買賣 ${fmtMoney(result.saleTotal)}`}
            formula={result.formula}
            lawRef={TAX_CONFIG.familyCompare.lawRef}
            taxType="giftTax"
            taxAmount={result.giftTotal}
          />
        </>
      )}
    </div>
  );
}

export function RentalTaxSection() {
  const [annualRent, setAnnualRent] = useState('360000');
  const [isPublicLandlord, setIsPublicLandlord] = useState(false);
  const [rentTaxRate, setRentTaxRate] = useState('12');

  const result = useMemo(
    () => calcRentalTax({ annualRent, isPublicLandlord, rentTaxRate }),
    [annualRent, isPublicLandlord, rentTaxRate]
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <InputCard
          label="全年租金收入"
          example="360,000"
          value={annualRent}
          onChange={setAnnualRent}
          validation={parseStrictNonNegative(annualRent)}
        />
        <InputCard
          label="綜所稅邊際稅率"
          hint="以 12 代表 12%"
          suffix="%"
          example="12"
          value={rentTaxRate}
          onChange={setRentTaxRate}
          validation={parseStrictNonNegative(rentTaxRate)}
        />
        <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 flex items-center text-xs font-black text-amber-950">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isPublicLandlord}
              onChange={(e) => setIsPublicLandlord(e.target.checked)}
            />
            <span>公益出租人優惠（18萬免稅＋60%費用）</span>
          </label>
        </div>
      </div>

      <TaxSpecialRulesPanel
        nonTaxableItems={['公益出租人每屋每月免稅額度優惠']}
        exemptItems={['包租代管／公益出租符合資格可享費用減除']}
        riskItems={['漏報租賃所得恐補稅加罰；注意扣繳與補充保費門檻']}
        lawRef={TAX_CONFIG.rentalTax.lawRef}
      />

      <ErrorNotice errors={result.errors} />
      {!result.errors.length && (
        <ResultBox
          title="預估租賃所得稅額"
          mainValue={fmtMoney(result.tax)}
          formula={result.formula}
          note={result.note}
          lawRef={TAX_CONFIG.rentalTax.lawRef}
          taxType="rentalTax"
          taxAmount={result.tax}
        />
      )}
    </div>
  );
}

export function AppraisalSection() {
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

  const result = useMemo(
    () =>
      calcAppraisalFourMethods({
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
      }),
    [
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
    ]
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <InputCard
          label="建物重置成本"
          example="8,000,000"
          value={costNew}
          onChange={setCostNew}
          validation={parseStrictNonNegative(costNew)}
        />
        <InputCard
          label="經過年數"
          suffix="年"
          example="10"
          value={elapsedYears}
          onChange={setElapsedYears}
          validation={parseStrictNonNegative(elapsedYears)}
        />
        <InputCard
          label="經濟耐用年數"
          suffix="年"
          example="50"
          value={totalLifeYears}
          onChange={setTotalLifeYears}
          validation={parseStrictNonNegative(totalLifeYears)}
        />
        <InputCard
          label="建物淨收益／年"
          example="600,000"
          value={netIncome}
          onChange={setNetIncome}
          validation={parseStrictNonNegative(netIncome)}
        />
        <InputCard
          label="比較標的價格"
          example="12,000,000"
          value={compPrice}
          onChange={setCompPrice}
          validation={parseStrictNonNegative(compPrice)}
        />
        <InputCard
          label="開發後總銷售金額"
          example="100,000,000"
          value={devTotalSales}
          onChange={setDevTotalSales}
          validation={parseStrictNonNegative(devTotalSales)}
        />
        <InputCard
          label="直接成本"
          example="45,000,000"
          value={devDirectCost}
          onChange={setDevDirectCost}
          validation={parseStrictNonNegative(devDirectCost)}
        />
        <InputCard
          label="間接成本"
          example="8,000,000"
          value={devIndirectCost}
          onChange={setDevIndirectCost}
          validation={parseStrictNonNegative(devIndirectCost)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
          <label className="text-xs font-black text-amber-950">收益資本化率</label>
          <select
            value={capRate}
            onChange={(e) => setCapRate(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold"
          >
            <option value="0.02">2.0%</option>
            <option value="0.025">2.5%</option>
            <option value="0.03">3.0%</option>
            <option value="0.04">4.0%</option>
          </select>
        </div>
        <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
          <label className="text-xs font-black text-amber-950">比較法調整係數</label>
          <select
            value={adjFactor}
            onChange={(e) => setAdjFactor(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold"
          >
            <option value="0.95">0.95（-5%）</option>
            <option value="1">1.00（持平）</option>
            <option value="1.05">1.05（+5%）</option>
            <option value="1.1">1.10（+10%）</option>
          </select>
        </div>
        <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
          <label className="text-xs font-black text-amber-950">開發分析利潤率</label>
          <select
            value={devProfitRate}
            onChange={(e) => setDevProfitRate(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold"
          >
            <option value="0.1">10%</option>
            <option value="0.15">15%</option>
            <option value="0.2">20%</option>
            <option value="0.25">25%</option>
          </select>
        </div>
      </div>

      <TaxSpecialRulesPanel
        nonTaxableItems={['估價結果非稅捐機關課稅基準']}
        exemptItems={['各類減免須依對應稅法另行申請']}
        riskItems={['公告現值與市場行情落差大，試算僅供參考']}
        lawRef={TAX_CONFIG.appraisal.lawRef}
      />

      <ErrorNotice errors={result.errors} />
      {!result.errors.length && (
        <ResultBox
          title="估價四大法試算彙整"
          mainValue={`成本 ${fmtMoney(result.costValue)}`}
          formula={result.formula}
          lawRef={TAX_CONFIG.appraisal.lawRef}
        />
      )}
    </div>
  );
}

export function TaxExemptionSection() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm font-black text-amber-950">
        <ShieldCheck className="h-5 w-5 text-emerald-700 shrink-0" />
        <span>新市鎮減免＆得申請不課徵／免徵態樣總覽</span>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-amber-900/20 bg-white">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="bg-amber-100/80 text-amber-950">
              <th className="border-b border-amber-900/15 px-3 py-2.5 font-black whitespace-nowrap">
                稅目
              </th>
              <th className="border-b border-amber-900/15 px-3 py-2.5 font-black whitespace-nowrap">
                態樣
              </th>
              <th className="border-b border-amber-900/15 px-3 py-2.5 font-black">
                適用條件／重點摘要
              </th>
              <th className="border-b border-amber-900/15 px-3 py-2.5 font-black whitespace-nowrap">
                法規依據
              </th>
            </tr>
          </thead>
          <tbody>
            {EXEMPTION_ROWS.map((row, idx) => (
              <tr
                key={idx}
                className="border-b border-stone-200/70 last:border-b-0 even:bg-amber-50/30"
              >
                <td className="px-3 py-2.5 font-black text-amber-950 align-top whitespace-nowrap">
                  {row.tax}
                </td>
                <td className="px-3 py-2.5 align-top whitespace-nowrap">
                  <span className="inline-flex rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-black text-emerald-900">
                    {row.type}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-stone-700 leading-relaxed align-top">
                  {row.detail}
                </td>
                <td className="px-3 py-2.5 text-stone-600 font-bold align-top whitespace-nowrap">
                  {row.law}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-start gap-1.5 rounded-xl bg-amber-50/80 border border-amber-200 px-3 py-2 text-[11px] font-bold text-stone-600">
        <Info className="h-3.5 w-3.5 text-amber-800 shrink-0 mt-0.5" />
        <span>
          {TAX_CONFIG.disclaimer}；實際案件須檢附農用證明、都市計畫土地使用分區證明等文件，依稅捐機關核定為準。
        </span>
      </div>
    </div>
  );
}
