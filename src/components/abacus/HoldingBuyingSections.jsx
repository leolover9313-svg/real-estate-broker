import React, { useMemo, useState } from 'react';
import { TAX_CONFIG } from '../../config/taxConfig.js';
import {
  parseStrictNonNegative,
  fmtMoney,
  calcLandTax,
  calcHouseTax2,
  calcDeedTax,
  calcStampFee,
} from '../../utils/taxCalculators.js';
import { InputCard, ErrorNotice, ResultBox } from './AbacusShared.jsx';

export function LandTaxSection() {
  const [landMode, setLandMode] = useState('progressive');
  const [landValue, setLandValue] = useState('10000000');
  const [startingUnit, setStartingUnit] = useState('1000000');
  const [landSelfYears, setLandSelfYears] = useState('3');

  const result = useMemo(
    () => calcLandTax({ landMode, landValue, startingUnit, landSelfYears }),
    [landMode, landValue, startingUnit, landSelfYears]
  );

  return (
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
              landMode === m.key
                ? 'bg-amber-900 text-amber-50'
                : 'bg-[#fffaf0] border border-amber-900/20 text-stone-800'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <InputCard
          label="課稅地價總額"
          hint="名下應稅土地申報地價合計"
          example="10,000,000"
          value={landValue}
          onChange={setLandValue}
          validation={parseStrictNonNegative(landValue)}
        />
        <InputCard
          label="累進起點地價"
          hint="各直轄市、縣（市）公告基準"
          example="1,000,000"
          value={startingUnit}
          onChange={setStartingUnit}
          disabled={landMode !== 'progressive'}
          disabledNote="僅一般累進適用"
          validation={parseStrictNonNegative(startingUnit)}
        />
        {landMode === 'selfUse' && (
          <InputCard
            label="設籍年數"
            hint="本人、配偶或直系親屬已辦竣戶籍登記"
            example="3"
            suffix="年"
            value={landSelfYears}
            onChange={setLandSelfYears}
            validation={parseStrictNonNegative(landSelfYears)}
          />
        )}
      </div>

      <ErrorNotice errors={result.errors} />
      {!result.errors.length && (
        <ResultBox
          title="預估應納地價稅"
          mainValue={fmtMoney(result.tax)}
          formula={result.formula}
          note={result.note}
          lawRef={TAX_CONFIG.landTax.lawRef}
          taxType="landTax"
          taxAmount={result.tax}
        />
      )}
    </div>
  );
}

export function HouseTax2Section() {
  const [houseMode, setHouseMode] = useState('singleSelfUse');
  const [houseValue, setHouseValue] = useState('2000000');
  const [houseCountyTier, setHouseCountyTier] = useState('high');
  const [nonSelfCount, setNonSelfCount] = useState('2');

  const result = useMemo(
    () =>
      calcHouseTax2({
        houseMode,
        houseValue,
        houseCountyTier,
        nonSelfCount,
      }),
    [houseMode, houseValue, houseCountyTier, nonSelfCount]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {[
          { key: 'singleSelfUse', label: '單一自住 1%' },
          { key: 'selfUse', label: '自住 1.2%' },
          { key: 'rentalOrPublic', label: '出租申報／公益出租 1.5%' },
          { key: 'nonSelfUse', label: '非自住全國歸戶 2%～4.8%' },
          { key: 'commercial', label: '營業用 3%' },
        ].map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => setHouseMode(m.key)}
            className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-black cursor-pointer ${
              houseMode === m.key
                ? 'bg-amber-900 text-amber-50'
                : 'bg-[#fffaf0] border border-amber-900/20 text-stone-800'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <InputCard
          label="房屋課稅現值"
          hint="稅捐機關核定之房屋現值"
          example="2,000,000"
          value={houseValue}
          onChange={setHouseValue}
          validation={parseStrictNonNegative(houseValue)}
        />
        <div
          className={`rounded-2xl border p-3.5 space-y-1.5 ${
            houseMode !== 'nonSelfUse'
              ? 'bg-stone-100 opacity-60'
              : 'bg-[#fffdf9] border-amber-900/15'
          }`}
        >
          <label className="text-xs font-black text-amber-950">縣市級距基準</label>
          <select
            disabled={houseMode !== 'nonSelfUse'}
            value={houseCountyTier}
            onChange={(e) => setHouseCountyTier(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold disabled:cursor-not-allowed"
          >
            <option value="high">六都／新竹縣市（2.6%～4.8%）</option>
            <option value="low">其他縣市（2.0%～4.8%）</option>
          </select>
        </div>
        <InputCard
          label="全國非自住戶數"
          hint="依全國歸戶持有戶數決定級距"
          example="2"
          suffix="戶"
          value={nonSelfCount}
          onChange={setNonSelfCount}
          disabled={houseMode !== 'nonSelfUse'}
          disabledNote="僅非自住適用"
          validation={parseStrictNonNegative(nonSelfCount)}
        />
      </div>

      <ErrorNotice errors={result.errors} />
      {!result.errors.length && (
        <ResultBox
          title="預估年度房屋稅"
          mainValue={fmtMoney(result.tax)}
          formula={result.formula}
          note={result.note}
          lawRef={TAX_CONFIG.houseTax2.lawRef}
          taxType="houseTax2"
          taxAmount={result.tax}
        />
      )}
    </div>
  );
}

export function DeedTaxSection() {
  const [deedValue, setDeedValue] = useState('5000000');
  const [deedType, setDeedType] = useState('transfer');

  const result = useMemo(
    () => calcDeedTax({ deedValue, deedType }),
    [deedValue, deedType]
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <InputCard
          label="契稅課稅現值"
          hint="以建物評定現值為準"
          example="5,000,000"
          value={deedValue}
          onChange={setDeedValue}
          validation={parseStrictNonNegative(deedValue)}
        />
        <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 space-y-1.5">
          <label className="text-xs font-black text-amber-950">移轉類別</label>
          <select
            value={deedType}
            onChange={(e) => setDeedType(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold"
          >
            <option value="transfer">買賣／贈與／占有（6%）</option>
            <option value="dian">典權（4%）</option>
            <option value="exchange">交換／分割（2%）</option>
          </select>
        </div>
      </div>

      <ErrorNotice errors={result.errors} />
      {!result.errors.length && (
        <ResultBox
          title="預估應納契稅"
          mainValue={fmtMoney(result.tax)}
          formula={result.formula}
          lawRef={TAX_CONFIG.deedTax.lawRef}
          taxType="deedTax"
          taxAmount={result.tax}
        />
      )}
    </div>
  );
}

export function StampFeeSection() {
  const [stampBaseValue, setStampBaseValue] = useState('15000000');
  const [feeBaseValue, setFeeBaseValue] = useState('15000000');

  const result = useMemo(
    () => calcStampFee({ stampBaseValue, feeBaseValue }),
    [stampBaseValue, feeBaseValue]
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <InputCard
          label="印花稅計算基礎（土地＋建物現值）"
          hint="買賣移轉契約書按 0.1% 貼花"
          example="15,000,000"
          value={stampBaseValue}
          onChange={setStampBaseValue}
          validation={parseStrictNonNegative(stampBaseValue)}
        />
        <InputCard
          label="登記規費計算基礎（申報地價＋建物現值）"
          hint="所有權移轉登記費參考 0.1%"
          example="15,000,000"
          value={feeBaseValue}
          onChange={setFeeBaseValue}
          validation={parseStrictNonNegative(feeBaseValue)}
        />
      </div>

      <ErrorNotice errors={result.errors} />
      {!result.errors.length && (
        <ResultBox
          title="印花稅＋登記規費合計"
          mainValue={fmtMoney(result.total)}
          formula={result.formula}
          lawRef={TAX_CONFIG.stampAndFee.lawRef}
          taxType="stampFee"
          taxAmount={result.total}
        />
      )}
    </div>
  );
}
