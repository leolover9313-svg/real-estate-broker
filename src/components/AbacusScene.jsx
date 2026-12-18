import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  Coins,
  Home,
  ShoppingBag,
  BadgeDollarSign,
  Gift,
  Layers,
} from 'lucide-react';
import { TAX_CONFIG } from '../config/taxConfig.js';
import {
  LandTaxSection,
  HouseTax2Section,
  DeedTaxSection,
  StampFeeSection,
} from './abacus/HoldingBuyingSections.jsx';
import {
  LandValueTaxSection,
  IncomeTax144Section,
  SellSummarySection,
} from './abacus/SellingSections.jsx';
import {
  GiftTaxSection,
  EstateTaxSection,
  FamilyCompareSection,
  RentalTaxSection,
  AppraisalSection,
  TaxExemptionSection,
} from './abacus/TransferOtherSections.jsx';

const CATEGORY_ICONS = {
  holding: Home,
  buying: ShoppingBag,
  selling: BadgeDollarSign,
  transfer: Gift,
  other: Layers,
};

function findCategoryKeyByTab(tab) {
  const found = TAX_CONFIG.categories.find((c) =>
    c.items.some((i) => i.key === tab)
  );
  return found ? found.key : 'holding';
}

export default function AbacusScene({
  abacusTab = 'landTax',
  setAbacusTab,
}) {
  const [activeCategory, setActiveCategory] = useState(() =>
    findCategoryKeyByTab(abacusTab)
  );

  useEffect(() => {
    const matched = findCategoryKeyByTab(abacusTab);
    setActiveCategory((prev) => (prev === matched ? prev : matched));
  }, [abacusTab]);

  const currentCategoryObj = useMemo(
    () =>
      TAX_CONFIG.categories.find((c) => c.key === activeCategory) ||
      TAX_CONFIG.categories[0],
    [activeCategory]
  );

  const handleSelectCategory = (cat) => {
    setActiveCategory(cat.key);
    if (!cat.items.some((i) => i.key === abacusTab)) {
      setAbacusTab?.(cat.items[0].key);
    }
  };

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
          {TAX_CONFIG.categories.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.key] || Layers;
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

        {/* 持有類 & 買進類 */}
        {abacusTab === 'landTax' && <LandTaxSection />}
        {abacusTab === 'houseTax2' && <HouseTax2Section />}
        {abacusTab === 'deedTax' && <DeedTaxSection />}
        {abacusTab === 'stampFee' && <StampFeeSection />}

        {/* 賣出類 */}
        {abacusTab === 'landValueTax' && <LandValueTaxSection />}
        {abacusTab === 'incomeTax144' && <IncomeTax144Section />}
        {abacusTab === 'sellSummary' && <SellSummarySection />}

        {/* 無償移轉類 & 其他 */}
        {abacusTab === 'giftTax' && <GiftTaxSection />}
        {abacusTab === 'estateTax' && <EstateTaxSection />}
        {abacusTab === 'familyCompare' && <FamilyCompareSection />}
        {abacusTab === 'rentalTax' && <RentalTaxSection />}
        {abacusTab === 'appraisal' && <AppraisalSection />}
        {abacusTab === 'exemptions' && <TaxExemptionSection />}
      </section>
    </div>
  );
}
