/**
 * 集中式稅率／免稅額／扣除額／逾期成本設定物件
 * 每年依最新公告更新此檔即可，不需散改各計算函式。
 */
export const TAX_CONFIG = {
  effectiveYearLabel: '2026 年（民國 115 年）／2027 年（民國 116 年）新制基準',
  disclaimer: '僅供學習估算，以稅捐機關核定及最新法規為準',

  categories: [
    {
      key: 'holding',
      label: '持有類',
      items: [
        { key: 'landTax', label: '1. 地價稅' },
        { key: 'houseTax2', label: '2. 房屋稅 2.0' },
      ],
    },
    {
      key: 'buying',
      label: '買進類',
      items: [
        { key: 'deedTax', label: '3. 契稅' },
        { key: 'stampFee', label: '4. 印花稅＋登記規費' },
      ],
    },
    {
      key: 'selling',
      label: '賣出類',
      items: [
        { key: 'landValueTax', label: '5. 土地增值稅' },
        { key: 'incomeTax144', label: '6. 房地合一／舊制稅' },
        { key: 'sellSummary', label: '7. 賣房總成本彙總' },
      ],
    },
    {
      key: 'transfer',
      label: '無償移轉類',
      items: [
        { key: 'giftTax', label: '8. 贈與稅' },
        { key: 'estateTax', label: '9. 遺產稅' },
        { key: 'familyCompare', label: '10. 贈與／繼承／買賣比較' },
      ],
    },
    {
      key: 'other',
      label: '其他',
      items: [
        { key: 'rentalTax', label: '11. 租賃所得稅' },
        { key: 'appraisal', label: '12. 估價四大法' },
        { key: 'exemptions', label: '13. 減免／不課徵／免徵' },
      ],
    },
  ],

  newTownReduction: {
    // 取得使用執照後第 1～5 年減免比例（第 6 年起為 0）
    ratesByYear: {
      1: 1.0,
      2: 0.8,
      3: 0.6,
      4: 0.4,
      5: 0.2,
    },
    notice:
      '新市鎮特定區內建築物興建完成後，房屋稅、地價稅及買賣契稅適用 5 年遞減減免；第 6 年起恢復全額課徵（需依當地稅捐機關公告及申請規定為準）。',
    lawRef: '新市鎮開發條例第 25 條',
  },

  latePenalty: {
    surchargeStepDays: 3,
    surchargeStepRate: 0.01,
    surchargeMaxRate: 0.1,
    enforcementDays: 30,
    defaultPostalRatePercent: '1.725',
    autoAmendNote:
      '未經檢舉、未經稅捐稽徵機關或財政部指定之調查人員進行調查前，自動補報並補繳稅款者，可適用免罰只加計利息。',
    lawRef:
      '稅捐稽徵法第 20、48-1 條、所得稅法第 108-2 條、遺贈稅法第 44/45 條、契稅條例第 24 條、營業稅法第 49 條',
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
    nationalSelfUseNotice:
      '自用住宅用地「全國限 1 處」（含本人、配偶及未成年子女合計；符合規定者至多 2 處例外），面積以都市 3 公畝、非都市 7 公畝為限；農業用地作農業使用免徵地價稅。',
    lawRef: '土地稅法第 16、17、18、19、22 條',
  },

  houseTax2: {
    singleSelfUseRate: 0.01,
    selfUseRate: 0.012,
    rentalOrPublicRate: 0.015,
    commercialRate: 0.03,
    nonSelfUseTiers: {
      low: [0.02, 0.024, 0.028, 0.032, 0.036, 0.042, 0.048],
      high: [0.026, 0.032, 0.038, 0.044, 0.048, 0.048, 0.048],
    },
    notice:
      '全國單一自住 1% 須符合房屋現值門檻；自住 1.2% 以全國 3 戶為限；出租申報／公益出租人 1.5% 及建商餘屋、囤房稅 2.0 差別稅率依各縣市自治條例與最新公告為準。',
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
    notice:
      '繼承取得之土地，其前次移轉現值以「繼承開始時該土地之公告現值」重算；重購退稅須留意 5 年列管及面積限制；一生一次／一生一屋自用須符合設籍與持有年限。',
    lawRef: '土地稅法第 31、33、34、34-1、35 條',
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
      involuntaryTransfer: 0.2,
      selfUseExemption: 4000000,
      selfUseRate: 0.1,
    },
    oldHighValueRatio: 0.2,
    notice:
      '繼承／受贈取得可依規定合併計算持有期間；重購退稅採「小換大按比例退、大換小不退」；非自願移轉適用 20% 稅率；舊制高價房屋門檻與核定標準依財政部公告為準。',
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
    notice:
      '農地農用、公共設施保留地免計入遺產總額等特殊扣除／免徵項目，實務仍以稅捐機關核定為準。',
    lawRef:
      '遺產及贈與稅法第 12-1、13、15、17、17-1、18 條（2026/09/13 起施行 2 年內贈與新法；2027/01/01 起適用新免稅額 1,492 萬）',
  },

  familyCompare: {
    lawRef:
      '遺產及贈與稅法第 19、22、13、17 條、契稅條例第 3 條、土地稅法第 33 條、土地登記規費收費標準',
  },

  rentalTax: {
    standardExpenseRatio: 0.43,
    publicLandlordExemptionPerUnit: 180000,
    publicLandlordExpenseRatio: 0.6,
    notice: '租金扣繳、二代健保補充保費門檻與公益出租人申報資格，請以最新公告為準。',
    lawRef: '所得稅法第 14 條、住宅法第 23 條',
  },

  appraisal: {
    lawRef: '不動產估價技術規則',
  },
};
