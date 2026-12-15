import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import {
  Scale,
  LogIn,
  LogOut,
  ExternalLink,
  Search,
  Flame,
  Shuffle,
  Sparkles,
  CheckCircle2,
  RefreshCw,
  BookOpen,
  Menu,
  X,
} from 'lucide-react';
import { BROKER_ACT } from '../data/laws/brokerAct.js';
import { FAIR_TRADE_ACT } from '../data/laws/fairTradeAct.js';
import { CONSUMER_PROTECTION_ACT } from '../data/laws/consumerProtectionAct.js';
import { CONDOMINIUM_ACT } from '../data/laws/condominiumAct.js';
import { HOUSE_TAX_ACT } from '../data/laws/houseTaxAct.js';
import { DEED_TAX_ACT } from '../data/laws/deedTaxAct.js';
import { EQUALIZATION_ACT } from '../data/laws/equalizationAct.js';
import { EXPROPRIATION_ACT } from '../data/laws/expropriationAct.js';
import { REGIONAL_PLAN_ACT } from '../data/laws/regionalPlanAct.js';
import { URBAN_PLAN_ACT } from '../data/laws/urbanPlanAct.js';
import { NON_URBAN_CONTROL_RULES } from '../data/laws/nonUrbanControlRules.js';
import { INCOME_TAX_REAL_ESTATE_ACT } from '../data/laws/incomeTaxRealEstateAct.js';
import { APPRAISAL_RULES } from '../data/laws/appraisalRules.js';
import { allLaws } from '../data/laws/index.js';
import { askMasterGemini } from '../services/geminiService.js';

const firebaseConfig = {
  apiKey: 'AIzaSyCMVznz5Xe9Te2q53lUYpOV1109KlH8pOg',
  authDomain: 'real-estate-broker-b8021.firebaseapp.com',
  projectId: 'real-estate-broker-b8021',
  storageBucket: 'real-estate-broker-b8021.firebasestorage.app',
  messagingSenderId: '550602173239',
  appId: '1:550602173239:web:667d55966a46f7f26988b2',
  measurementId: 'G-XQXJ32LZ2W',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

const CORE_SUBJECTS = [
  '土地法及相關稅法概要',
  '民法概要',
  '不動產經紀相關法規概要',
  '不動產估價概要',
];

const isLandActLaw = (lawObj) =>
  lawObj?.id === 'land-act' ||
  lawObj?.id === 'landAct' ||
  String(lawObj?.name || '') === '土地法';

const isLandTaxActLaw = (lawObj) =>
  lawObj?.id === 'land-tax-act' ||
  lawObj?.id === 'landTaxAct' ||
  String(lawObj?.name || '') === '土地稅法';

const isIncomeTaxReLaw = (lawObj) =>
  lawObj?.id === 'income-tax-real-estate-act' ||
  lawObj?.id === 'incomeTaxRealEstateAct' ||
  String(lawObj?.name || '').includes('房地合一稅');

const isEqualizationActLaw = (lawObj) =>
  lawObj?.id === 'equalization-act' ||
  lawObj?.id === 'equalizationAct' ||
  String(lawObj?.name || '').includes('平均地權條例');

const isExpropriationActLaw = (lawObj) =>
  lawObj?.id === 'expropriation-act' ||
  lawObj?.id === 'expropriationAct' ||
  String(lawObj?.name || '').includes('土地徵收條例');

const isRegionalPlanActLaw = (lawObj) =>
  lawObj?.id === 'regional-plan-act' ||
  lawObj?.id === 'regionalPlanAct' ||
  String(lawObj?.name || '').includes('區域計畫法');

const isUrbanPlanActLaw = (lawObj) =>
  lawObj?.id === 'urban-plan-act' ||
  lawObj?.id === 'urbanPlanAct' ||
  String(lawObj?.name || '').includes('都市計畫法');

const isNonUrbanControlLaw = (lawObj) =>
  lawObj?.id === 'non-urban-control-rules' ||
  lawObj?.id === 'nonUrbanControlRules' ||
  String(lawObj?.name || '').includes('非都市土地使用管制規則');

const isHouseTaxActLaw = (lawObj) =>
  lawObj?.id === 'house-tax-act' ||
  lawObj?.id === 'houseTaxAct' ||
  String(lawObj?.name || '').includes('房屋稅條例');

const isDeedTaxActLaw = (lawObj) =>
  lawObj?.id === 'deed-tax-act' ||
  lawObj?.id === 'deedTaxAct' ||
  String(lawObj?.name || '').includes('契稅條例');

const isAppraisalRulesLaw = (lawObj) =>
  lawObj?.id === 'appraisal-rules' ||
  lawObj?.id === 'appraisalRules' ||
  String(lawObj?.name || '').includes('不動產估價技術規則');

const isCivilGeneralLaw = (lawObj) =>
  lawObj?.id === 'civil-general' ||
  lawObj?.id === 'civilGeneral' ||
  String(lawObj?.name || '').includes('民法總則');

const isCivilObligationsLaw = (lawObj) =>
  lawObj?.id === 'civil-obligations' ||
  lawObj?.id === 'civilObligations' ||
  String(lawObj?.name || '').includes('民法債編');

const isBrokerActLaw = (lawObj) =>
  lawObj?.id === 'broker-act' ||
  lawObj?.id === 'brokerAct' ||
  String(lawObj?.name || '').includes('不動產經紀業管理條例');

const isFairTradeActLaw = (lawObj) =>
  lawObj?.id === 'fair-trade-act' ||
  lawObj?.id === 'fairTradeAct' ||
  String(lawObj?.name || '').includes('公平交易法');

const isConsumerProtectionLaw = (lawObj) =>
  lawObj?.id === 'consumer-protection-act' ||
  lawObj?.id === 'consumerProtectionAct' ||
  String(lawObj?.name || '').includes('消費者保護法');

const isCondominiumActLaw = (lawObj) =>
  lawObj?.id === 'condominium-act' ||
  lawObj?.id === 'condominiumAct' ||
  String(lawObj?.name || '').includes('公寓大廈管理條例');

const resolveSubjectName = (lawObj, fallbackCat) => {
  const combined = `${lawObj?.category || ''} ${fallbackCat || ''} ${lawObj?.name || ''}`;
  if (combined.includes('估價')) return '不動產估價概要';
  if (
    combined.includes('經紀') ||
    combined.includes('公平交易') ||
    combined.includes('消費者保護') ||
    combined.includes('公寓大廈')
  ) {
    return '不動產經紀相關法規概要';
  }
  if (combined.includes('民法')) return '民法概要';
  return '土地法及相關稅法概要';
};

const getDisplayArticleCount = (lawObj) => {
  if (!lawObj || !Array.isArray(lawObj.articles)) return 0;
  if (isLandActLaw(lawObj)) return 247;
  if (isLandTaxActLaw(lawObj)) return 59;
  if (isEqualizationActLaw(lawObj)) return 87;
  if (isExpropriationActLaw(lawObj)) return 63;
  if (isRegionalPlanActLaw(lawObj)) return 24;
  if (isUrbanPlanActLaw(lawObj)) return 87;
  if (isNonUrbanControlLaw(lawObj)) return 59;
  if (isHouseTaxActLaw(lawObj)) return 25;
  if (isDeedTaxActLaw(lawObj)) return 33;
  if (isAppraisalRulesLaw(lawObj)) return 134;
  if (isCivilGeneralLaw(lawObj)) return 152;
  if (isBrokerActLaw(lawObj)) return 40;
  if (isFairTradeActLaw(lawObj)) return 50;
  if (isConsumerProtectionLaw(lawObj)) return 64;
  if (isCondominiumActLaw(lawObj)) return 63;
  return lawObj.articles.length;
};

function buildNormalizedLawLibrary() {
  const list = [];
  const seenIds = new Set();

  const pushLaw = (lawObj, fallbackCategory, fallbackUrl, fallbackDesc) => {
    if (!lawObj || !Array.isArray(lawObj.articles) || lawObj.articles.length === 0) return;
    const id = lawObj.id || lawObj.name;
    if (seenIds.has(id)) return;
    seenIds.add(id);

    const displayCount = getDisplayArticleCount(lawObj);
    const subjectCategory = resolveSubjectName(lawObj, fallbackCategory);
    let resolvedDesc = lawObj.description || fallbackDesc;

    if (isLandActLaw(lawObj)) {
      resolvedDesc =
        '依全國法規資料庫收錄《土地法》完整條文（第 1 條至第 247 條），支援章節篩選、全文搜尋與 AI 夫子拆解。';
    } else if (isLandTaxActLaw(lawObj)) {
      resolvedDesc = `依全國法規資料庫收錄《土地稅法》（共 ${displayCount} 條），涵蓋地價稅、田賦與土地增值稅。`;
    } else if (isIncomeTaxReLaw(lawObj)) {
      resolvedDesc =
        lawObj.description ||
        `收錄《所得稅法》房地合一稅條文與申報作業要點，歸類於土地法及相關稅法概要。`;
    } else if (isEqualizationActLaw(lawObj)) {
      resolvedDesc = `依全國法規資料庫收錄《平均地權條例》（第 1 條至第 87 條），涵蓋規定地價、照價徵稅、漲價歸公、實價登錄、區段徵收與市地重劃。`;
    } else if (isExpropriationActLaw(lawObj)) {
      resolvedDesc = `依全國法規資料庫收錄《土地徵收條例》（第 1 條至第 63 條），涵蓋徵收公益性、徵收程序、補償標準、區段徵收與撤銷廢止。`;
    } else if (isRegionalPlanActLaw(lawObj)) {
      resolvedDesc = `依全國法規資料庫收錄《區域計畫法》（第 1 條至第 24 條），涵蓋區域計畫擬定核定、通盤檢討、非都市土地使用分區管制與開發許可。`;
    } else if (isUrbanPlanActLaw(lawObj)) {
      resolvedDesc = `依全國法規資料庫收錄《都市計畫法》（第 1 條至第 87 條），涵蓋主要計畫與細部計畫、通盤檢討、土地使用分區管制與公共設施保留地。`;
    } else if (isNonUrbanControlLaw(lawObj)) {
      resolvedDesc = `依全國法規資料庫收錄《非都市土地使用管制規則》（第 1 條至第 59 條），涵蓋使用分區與使用地編定、容許使用、建蔽率容積率與變更編定。`;
    } else if (isHouseTaxActLaw(lawObj)) {
      resolvedDesc = `依全國法規資料庫收錄《房屋稅條例》（第 1 條至第 25 條），涵蓋房屋稅 2.0 差別稅率、納稅義務基準日與減免規定。`;
    } else if (isDeedTaxActLaw(lawObj)) {
      resolvedDesc = `依全國法規資料庫收錄《契稅條例》（第 1 條至第 33 條），涵蓋六大契稅稅率、信託免課與申報罰則。`;
    } else if (isAppraisalRulesLaw(lawObj)) {
      resolvedDesc = `依全國法規資料庫收錄《不動產估價技術規則》（第 1 條至第 134 條），涵蓋估價程序、比較法、收益法、成本法、土地開發分析法、宗地與房地估價及權利變換公式。`;
    } else if (isFairTradeActLaw(lawObj)) {
      resolvedDesc = `依全國法規資料庫收錄《公平交易法》（第 1 條至第 50 條），涵蓋限制競爭、不公平競爭與廣告責任。`;
    } else if (isConsumerProtectionLaw(lawObj)) {
      resolvedDesc = `依全國法規資料庫收錄《消費者保護法》（第 1 條至第 64 條），涵蓋定型化契約審閱期、特種交易解除權與消費爭議處理。`;
    } else if (isCondominiumActLaw(lawObj)) {
      resolvedDesc = `依全國法規資料庫收錄《公寓大廈管理條例》（第 1 條至第 63 條），涵蓋專有與共用部分、住戶權利義務、規約會議與管理組織。`;
    } else if (isCivilObligationsLaw(lawObj)) {
      resolvedDesc = `依全國法規資料庫收錄《民法》債編條文（共 ${lawObj.articles.length} 條），支援章節篩選、全文搜尋與 AI 夫子拆解。`;
    } else if (!resolvedDesc) {
      resolvedDesc = `收錄 ${lawObj.name || id}（共 ${displayCount} 條），依全國法規資料庫基準整理。`;
    }

    list.push({
      id,
      category: subjectCategory,
      name: lawObj.name || id,
      mojUrl: lawObj.mojUrl || fallbackUrl,
      description: resolvedDesc,
      articles: lawObj.articles,
    });
  };

  if (Array.isArray(allLaws)) {
    allLaws.forEach((item) => {
      const isCivil =
        String(item?.id || '').includes('civil') || String(item?.name || '').includes('民法');
      const isBroker =
        isBrokerActLaw(item) ||
        isFairTradeActLaw(item) ||
        isConsumerProtectionLaw(item) ||
        isCondominiumActLaw(item);
      const isAppraisal = isAppraisalRulesLaw(item);
      const isLandTax = isLandTaxActLaw(item);
      const isIncomeRe = isIncomeTaxReLaw(item);
      const isEqualization = isEqualizationActLaw(item);
      const isExpropriation = isExpropriationActLaw(item);
      const isRegional = isRegionalPlanActLaw(item);
      const isUrban = isUrbanPlanActLaw(item);
      const isNonUrban = isNonUrbanControlLaw(item);

      let url = 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060001';
      if (isCivil) url = 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=B0000001';
      else if (isAppraisal) url = 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060056';
      else if (isFairTradeActLaw(item)) url = 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=J0150002';
      else if (isConsumerProtectionLaw(item)) url = 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=J0170001';
      else if (isCondominiumActLaw(item)) url = 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0070118';
      else if (isBrokerActLaw(item)) url = 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060053';
      else if (isLandTax) url = 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060003';
      else if (isIncomeRe) url = 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=G0340003';
      else if (isEqualization) url = 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060034';
      else if (isExpropriation) url = 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060057';
      else if (isRegional) url = 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0070001';
      else if (isUrban) url = 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0070009';
      else if (isNonUrban) url = 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060005';

      pushLaw(
        item,
        isCivil
          ? '民法概要'
          : isAppraisal
          ? '不動產估價概要'
          : isBroker
          ? '不動產經紀相關法規概要'
          : '土地法及相關稅法概要',
        url
      );
    });
  }

  if (APPRAISAL_RULES) {
    pushLaw(
      APPRAISAL_RULES,
      '不動產估價概要',
      'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060056'
    );
  }

  if (BROKER_ACT) {
    pushLaw(
      BROKER_ACT,
      '不動產經紀相關法規概要',
      'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060053'
    );
  }

  if (FAIR_TRADE_ACT) {
    pushLaw(
      FAIR_TRADE_ACT,
      '不動產經紀相關法規概要',
      'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=J0150002'
    );
  }

  if (CONSUMER_PROTECTION_ACT) {
    pushLaw(
      CONSUMER_PROTECTION_ACT,
      '不動產經紀相關法規概要',
      'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=J0170001'
    );
  }

  if (CONDOMINIUM_ACT) {
    pushLaw(
      CONDOMINIUM_ACT,
      '不動產經紀相關法規概要',
      'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0070118'
    );
  }

  if (INCOME_TAX_REAL_ESTATE_ACT) {
    pushLaw(
      INCOME_TAX_REAL_ESTATE_ACT,
      '土地法及相關稅法概要',
      'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=G0340003'
    );
  }

  if (EQUALIZATION_ACT) {
    pushLaw(
      EQUALIZATION_ACT,
      '土地法及相關稅法概要',
      'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060034'
    );
  }

  if (EXPROPRIATION_ACT) {
    pushLaw(
      EXPROPRIATION_ACT,
      '土地法及相關稅法概要',
      'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060057'
    );
  }

  if (REGIONAL_PLAN_ACT) {
    pushLaw(
      REGIONAL_PLAN_ACT,
      '土地法及相關稅法概要',
      'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0070001'
    );
  }

  if (URBAN_PLAN_ACT) {
    pushLaw(
      URBAN_PLAN_ACT,
      '土地法及相關稅法概要',
      'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0070009'
    );
  }

  if (NON_URBAN_CONTROL_RULES) {
    pushLaw(
      NON_URBAN_CONTROL_RULES,
      '土地法及相關稅法概要',
      'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060005'
    );
  }

  if (HOUSE_TAX_ACT) {
    pushLaw(
      HOUSE_TAX_ACT,
      '土地法及相關稅法概要',
      'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=G0340102'
    );
  }

  if (DEED_TAX_ACT) {
    pushLaw(
      DEED_TAX_ACT,
      '土地法及相關稅法概要',
      'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=G0340105'
    );
  }

  return list;
}

const normalizedLawLibrary = buildNormalizedLawLibrary();

function parseSmartLawBlocks(articleText) {
  if (!articleText) return [];
  const rawParagraphs = String(articleText)
    .split('\n')
    .map((p) => p.trim())
    .filter(Boolean);

  const topParagraphIndexes = [];
  rawParagraphs.forEach((line, idx) => {
    const isSubClause = /^[一二三四五六七八九十]+、/.test(line);
    const isSubItem = /^（[一二三四五六七八九十]+）/.test(line);
    if (!isSubClause && !isSubItem) {
      topParagraphIndexes.push(idx);
    }
  });

  const hasMultipleParagraphs = topParagraphIndexes.length > 1;
  let paragraphSeq = 0;

  return rawParagraphs.map((line) => {
    const isSubClause = /^[一二三四五六七八九十]+、/.test(line);
    const isSubItem = /^（[一二三四五六七八九十]+）/.test(line);

    if (isSubItem) {
      return { type: 'subItem', label: '', content: line };
    }
    if (isSubClause) {
      return { type: 'subClause', label: '', content: line };
    }

    paragraphSeq += 1;
    return {
      type: 'paragraph',
      label: hasMultipleParagraphs ? `第 ${paragraphSeq} 項` : '',
      content: line,
    };
  });
}

const EXAM_SUBJECTS = [
  '全部考科',
  '土地法及相關稅法概要',
  '民法概要',
  '不動產經紀相關法規概要',
  '不動產估價概要',
];

const PRACTICE_QUESTIONS = [
  {
    id: 'ap-114-25',
    year: '114年',
    subject: '不動產估價概要',
    lawName: '不動產估價技術規則',
    articleKey: '第 25 條',
    question:
      '依《不動產估價技術規則》第 25 條規定，比較法試算價格調整運算過程中，區域因素、個別因素或任一單獨項目價格調整率大於多少？或總調整率大於多少時，原則應排除該比較標的適用？',
    options: [
      '任一單獨項目大於 15%，或總調整率大於 30%',
      '任一單獨項目大於 10%，或總調整率大於 20%',
      '任一單獨項目大於 20%，或總調整率大於 30%',
      '任一單獨項目大於 15%，或總調整率大於 25%',
    ],
    answerIndex: 0,
    explanation:
      '依《不動產估價技術規則》第 25 條規定，區域因素調整、個別因素調整或任一單獨項目價格調整率大於 15%，或總調整率大於 30% 時，原則應排除該比較標的適用。',
  },
  {
    id: 'ap-113-81',
    year: '113年',
    subject: '不動產估價概要',
    lawName: '不動產估價技術規則',
    articleKey: '第 81 條',
    question:
      '依《不動產估價技術規則》第 81 條規定，土地開發分析法價格 V 之計算公式為何？',
    options: [
      'V ＝ S ÷ (1 + R) ÷ (1 + i) － (C + M)',
      'V ＝ S × (1 + R) × (1 + i) ＋ (C + M)',
      'V ＝ [ S － (C + M) ] × (1 + R) × (1 + i)',
      'V ＝ S ÷ (1 + i) － (C + M) × (1 + R)',
    ],
    answerIndex: 0,
    explanation:
      '依《不動產估價技術規則》第 81 條規定，土地開發分析價格 V ＝ 開發後預期總銷售金額 S ÷ (1 + 利潤率 R) ÷ (1 + 資本利息綜合利率 i) － (直接成本 C ＋ 間接成本 M)。',
  },
  {
    id: 'ft-113-21',
    year: '113年',
    subject: '不動產經紀相關法規概要',
    lawName: '公平交易法',
    articleKey: '第 21 條',
    question:
      '依《公平交易法》第 21 條規定，事業不得在商品或廣告上，對於與商品或服務相關而足以影響交易決定之事項為虛偽不實或引人錯誤之表示。若廣告代理業明知或可得而知廣告有引人錯誤之虞仍製作設計，應負何種責任？',
    options: [
      '與廣告主負連帶損害賠償責任',
      '僅由廣告主自負責任，廣告代理業免責',
      '僅須退還設計費，不負損害賠償責任',
      '僅受行政罰鍰，無民事損害賠償責任',
    ],
    answerIndex: 0,
    explanation:
      '依《公平交易法》第 21 條第 5 項規定，廣告代理業在明知或可得而知情形下，仍製作或設計有引人錯誤之廣告，與廣告主負連帶損害賠償責任。',
  },
  {
    id: 'cp-114-11-1',
    year: '114年',
    subject: '不動產經紀相關法規概要',
    lawName: '消費者保護法',
    articleKey: '第 11-1 條',
    question:
      '依《消費者保護法》第 11-1 條規定，企業經營者與消費者訂立定型化契約前，原則上應有幾日以內之合理期間供消費者審閱全部條款內容？',
    options: ['七日以內', '十五日以內', '三十日以內', '六十日以內'],
    answerIndex: 2,
    explanation:
      '依《消費者保護法》第 11-1 條第 1 項規定，企業經營者與消費者訂立定型化契約前，應有三十日以內之合理期間供消費者審閱全部條款內容。',
  },
  {
    id: 'ca-114-57',
    year: '114年',
    subject: '不動產經紀相關法規概要',
    lawName: '公寓大廈管理條例',
    articleKey: '第 57 條',
    question:
      '依《公寓大廈管理條例》第 57 條規定，起造人應於管理委員會成立或管理負責人推選或指定後幾日內，會同點交共用部分、約定共用部分及其附屬設施設備？',
    options: ['五日內', '七日內', '十五日內', '三十日內'],
    answerIndex: 1,
    explanation:
      '依《公寓大廈管理條例》第 57 條第 1 項規定，起造人應於管理委員會成立或管理負責人推選或指定後七日內，會同點交共用部分、約定共用部分與其附屬設施設備。',
  },
  {
    id: 'it-114-4-5',
    year: '114年',
    subject: '土地法及相關稅法概要',
    lawName: '所得稅法（房地合一稅與申報要點專節）',
    articleKey: '第 4-5 條',
    question:
      '依《所得稅法》第 4-5 條規定，個人與其配偶及未成年子女符合自住房屋、土地免稅要件者，其免稅所得額上限為何？超過部分依規定按多少稅率課徵？',
    options: [
      '免稅所得額不超過 400 萬元為限；超過部分按 10% 課徵',
      '免稅所得額不超過 600 萬元為限；超過部分按 15% 課徵',
      '免稅所得額不超過 400 萬元為限；超過部分按 20% 課徵',
      '免稅所得額不超過 300 萬元為限；超過部分按 10% 課徵',
    ],
    answerIndex: 0,
    explanation:
      '依《所得稅法》第 4-5 條第 1 項第 1 款但書及第 14-4 條第 3 項第 1 款第 8 目，自住房地符合設籍、持有並居住連續滿 6 年等要件者，免稅所得額以 400 萬元為限，超過部分按 10% 課徵。',
  },
  {
    id: 'lt-111-7a',
    year: '111年',
    subject: '土地法及相關稅法概要',
    lawName: '土地法',
    articleKey: '第 34-1 條',
    question:
      '依《土地法》第 34-1 條規定，共有土地處分、變更或設定地上權、農育權、不動產役權或典權，應如何行之？',
    options: [
      '須經全體共有人一致同意',
      '以共有人過半數及其應有部分合計過半數之同意行之；但應有部分合計逾三分之二者，其人數不予計算',
      '僅須共有人過半數同意即可，不計應有部分',
      '僅須應有部分逾二分之一即可，不計人數',
    ],
    answerIndex: 1,
    explanation:
      '依《土地法》第 34-1 條第 1 項規定，採「雙過半」（人數與應有部分皆過半）或「應有部分逾三分之二（人數不計）」。',
  },
  {
    id: 'cv-113-9',
    year: '113年',
    subject: '民法概要',
    lawName: '民法',
    articleKey: '第 758 條',
    question:
      '依《民法》規定，關於不動產物權之移轉或設定，下列敘述何者正確？',
    options: [
      '僅須當事人口頭約定即生效力',
      '應以書面為之，非經登記，不生效力',
      '只要交付房屋鑰匙即取得所有權',
      '公證後即可免辦登記取得所有權',
    ],
    answerIndex: 1,
    explanation:
      '依《民法》第 758 條與第 760 條規定，不動產物權依法律行為取得、設定、喪失及變更者，應以書面為之，非經登記，不生效力。',
  },
  {
    id: 'br-115-12',
    year: '115年',
    subject: '不動產經紀相關法規概要',
    lawName: '不動產經紀業管理條例',
    articleKey: '第 19 條',
    question:
      '經紀業或經紀人員違反規定收取差價或其他報酬者，依《不動產經紀業管理條例》應如何處理？',
    options: [
      '僅處申誡一次，免退還差價',
      '已收取之差價或其他報酬，應於加計利息後加倍返還支付人',
      '僅沒入營業保證金，不須返還',
      '由委託人自行向法院提起刑事自訴即可，無行政責任',
    ],
    answerIndex: 1,
    explanation:
      '依《不動產經紀業管理條例》第 19 條第 2 項規定，已收取之差價或其他報酬，應於加計利息後加倍返還支付人。',
  },
];

function normalizeArtNum(numStr) {
  return String(numStr || '').replace(/\s+/g, '').trim();
}

function pickRealPastExamQuiz({ lawName, articleNum, seed = 0 }) {
  const targetNorm = normalizeArtNum(articleNum);

  const exactMatches = PRACTICE_QUESTIONS.filter(
    (q) =>
      normalizeArtNum(q.articleKey) === targetNorm &&
      (!lawName ||
        String(q.lawName || '').includes(lawName) ||
        String(lawName || '').includes(q.lawName || ''))
  );
  if (exactMatches.length > 0) {
    return exactMatches[seed % exactMatches.length];
  }

  const sameLawMatches = PRACTICE_QUESTIONS.filter(
    (q) =>
      lawName &&
      (String(q.lawName || '').includes(lawName) ||
        String(lawName || '').includes(q.lawName || ''))
  );
  if (sameLawMatches.length > 0) {
    return sameLawMatches[seed % sameLawMatches.length];
  }

  const targetSubject = resolveSubjectName({ name: lawName });
  const sameSubjectMatches = PRACTICE_QUESTIONS.filter(
    (q) => q.subject === targetSubject
  );
  if (sameSubjectMatches.length > 0) {
    return sameSubjectMatches[seed % sameSubjectMatches.length];
  }

  return PRACTICE_QUESTIONS[seed % PRACTICE_QUESTIONS.length];
}

const LAND_TAX_BRACKETS = [
  { level: 1, maxMul: 5, rate: 0.01, diffFactor: 0 },
  { level: 2, maxMul: 10, rate: 0.015, diffFactor: 0.005 },
  { level: 3, maxMul: 15, rate: 0.025, diffFactor: 0.015 },
  { level: 4, maxMul: 20, rate: 0.035, diffFactor: 0.03 },
  { level: 5, maxMul: 25, rate: 0.045, diffFactor: 0.05 },
  { level: 6, maxMul: 999, rate: 0.055, diffFactor: 0.075 },
];

export default function App() {
  useEffect(() => {
    const prodHost = 'real-estate-broker-swart.vercel.app';
    const { hostname, pathname, search, hash } = window.location;
    const isLocal = hostname === 'localhost' || hostname === '127.0.0.1';
    if (!isLocal && hostname !== prodHost && hostname.endsWith('.vercel.app')) {
      window.location.replace(`https://${prodHost}${pathname}${search}${hash}`);
    }
  }, []);

  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [scene, setScene] = useState('hall');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeHallSubject, setActiveHallSubject] = useState('不動產估價概要');

  const defaultLaw = normalizedLawLibrary[0] || {
    id: 'fallback-law',
    category: '土地法及相關稅法概要',
    name: '法規資料庫',
    mojUrl: 'https://law.moj.gov.tw/Index.aspx',
    description: '依全國法規資料庫基準整理。',
    articles: [],
  };
  const [selectedLawId, setSelectedLawId] = useState(defaultLaw.id);
  const [selectedChapter, setSelectedChapter] = useState('全部');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeArticleNum, setActiveArticleNum] = useState(
    defaultLaw.articles[0]?.num || ''
  );

  const [aiCache, setAiCache] = useState({});
  const [aiLoadingKey, setAiLoadingKey] = useState('');
  const [aiError, setAiError] = useState('');

  const [drawnQuizByKey, setDrawnQuizByKey] = useState({});
  const [drawnAnswerByKey, setDrawnAnswerByKey] = useState({});
  const [drawSeedByKey, setDrawSeedByKey] = useState({});

  const [selectedSubject, setSelectedSubject] = useState('全部考科');
  const [onlyWrongMode, setOnlyWrongMode] = useState(false);
  const [shuffledOrder, setShuffledOrder] = useState([]);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [wrongIds, setWrongIds] = useState([]);
  const [noteText, setNoteText] = useState('');
  const [syncStatus, setSyncStatus] = useState('尚未同步');

  const [abacusTab, setAbacusTab] = useState('landTax');
  const [landTaxMode, setLandTaxMode] = useState('progressive');
  const [taxableLandValue, setTaxableLandValue] = useState('10000000');
  const [startingUnitValue, setStartingUnitValue] = useState('1000000');

  const [currentLandValue, setCurrentLandValue] = useState('15000000');
  const [prevLandValue, setPrevLandValue] = useState('10000000');
  const [landValueTaxMode, setLandValueTaxMode] = useState('onceLife10');
  const [longHoldReduction, setLongHoldReduction] = useState('0');

  const [deedBaseValue, setDeedBaseValue] = useState('5000000');
  const [deedRate, setDeedRate] = useState('0.06');

  const [salePrice, setSalePrice] = useState('18000000');
  const [buyCost, setBuyCost] = useState('12000000');
  const [transferExpense, setTransferExpense] = useState('800000');
  const [incomeTaxMode, setIncomeTaxMode] = useState('0.35');

  const [houseCurrentValue, setHouseCurrentValue] = useState('2000000');
  const [houseTaxRate, setHouseTaxRate] = useState('0.032');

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

  const navigateScene = (nextScene) => {
    setScene(nextScene);
    setDrawerOpen(false);
  };

  const openLawDirectly = (lawId) => {
    const targetLaw =
      normalizedLawLibrary.find((l) => l.id === lawId) || defaultLaw;
    setSelectedLawId(targetLaw.id);
    setSelectedChapter('全部');
    setSearchTerm('');
    setActiveArticleNum(targetLaw.articles[0]?.num || '');
    setAiError('');
    setScene('library');
    setDrawerOpen(false);
  };

  const lawsGroupedBySubject = useMemo(() => {
    const map = {};
    CORE_SUBJECTS.forEach((subj) => {
      map[subj] = [];
    });
    normalizedLawLibrary.forEach((law) => {
      const subj = CORE_SUBJECTS.includes(law.category)
        ? law.category
        : '土地法及相關稅法概要';
      map[subj].push(law);
    });
    return map;
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      if (currentUser) {
        await loadUserCloudData(currentUser.uid);
      } else {
        setNoteText('');
        setWrongIds([]);
        setSyncStatus('未登入（登入後可同步至雲端）');
      }
    });
    return () => unsub();
  }, []);

  const loadUserCloudData = async (uid) => {
    try {
      setSyncStatus('讀取雲端中...');
      const snap = await getDoc(doc(db, 'users', uid));
      if (snap.exists()) {
        const data = snap.data();
        if (typeof data.note === 'string') setNoteText(data.note);
        if (Array.isArray(data.wrongIds)) setWrongIds(data.wrongIds);
      }
      setSyncStatus('已同步至個人 Firebase 雲端');
    } catch (err) {
      console.error(err);
      setSyncStatus('雲端同步失敗（請確認 Firestore 規則）');
    }
  };

  const saveUserCloudData = async (nextNote = noteText, nextWrongIds = wrongIds) => {
    if (!user) {
      alert('請先點擊右上角「Google 登入存雲端」再儲存！');
      return;
    }
    try {
      setSyncStatus('儲存至雲端中...');
      await setDoc(
        doc(db, 'users', user.uid),
        {
          note: nextNote,
          wrongIds: nextWrongIds,
          updatedAt: serverTimestamp(),
          email: user.email || '',
        },
        { merge: true }
      );
      setSyncStatus('已同步至個人 Firebase 雲端');
    } catch (err) {
      console.error(err);
      setSyncStatus('雲端同步失敗（請確認 Firestore 規則）');
    }
  };

  const handleGoogleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      if (err?.code === 'auth/popup-blocked' || err?.code === 'auth/network-request-failed') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirErr) {
          alert(`Google 登入未完成：${redirErr.message}`);
          return;
        }
      }
      alert(`Google 登入未完成：${err.message}`);
    }
  };

  const handleGoogleLogout = async () => {
    await signOut(auth);
  };

  const currentLaw =
    normalizedLawLibrary.find((l) => l.id === selectedLawId) || defaultLaw;

  const chapters = useMemo(() => {
    const set = new Set(currentLaw.articles.map((a) => a.chapter).filter(Boolean));
    return ['全部', ...Array.from(set)];
  }, [currentLaw]);

  const filteredArticles = useMemo(() => {
    return currentLaw.articles.filter((art) => {
      const matchChapter = selectedChapter === '全部' || art.chapter === selectedChapter;
      const q = searchTerm.trim();
      const matchSearch =
        !q ||
        (art.num && art.num.includes(q)) ||
        (art.text && art.text.includes(q)) ||
        (art.chapter && art.chapter.includes(q));
      return matchChapter && matchSearch;
    });
  }, [currentLaw, selectedChapter, searchTerm]);

  const activeArticle = useMemo(() => {
    return (
      currentLaw.articles.find((a) => a.num === activeArticleNum) ||
      filteredArticles[0] ||
      currentLaw.articles[0]
    );
  }, [currentLaw, activeArticleNum, filteredArticles]);

  const smartArticleBlocks = useMemo(() => {
    return parseSmartLawBlocks(activeArticle?.text);
  }, [activeArticle]);

  const handleAskMaster = async (article, forceRefresh = false) => {
    if (!article) return;
    const cacheKey = `${currentLaw.id}_${article.num}`;
    setAiError('');

    const nextSeed = (drawSeedByKey[cacheKey] || 0) + 1;
    setDrawSeedByKey((prev) => ({ ...prev, [cacheKey]: nextSeed }));
    const realQ = pickRealPastExamQuiz({
      lawName: currentLaw.name,
      articleNum: article.num,
      seed: nextSeed,
    });
    setDrawnQuizByKey((prev) => ({ ...prev, [cacheKey]: realQ }));
    setDrawnAnswerByKey((prev) => {
      const next = { ...prev };
      delete next[cacheKey];
      return next;
    });

    if (aiCache[cacheKey] && !forceRefresh) return;

    setAiLoadingKey(cacheKey);
    try {
      const aiResult = await askMasterGemini({
        lawName: currentLaw.name,
        articleNum: article.num,
        articleText: article.text,
      });
      setAiCache((prev) => ({ ...prev, [cacheKey]: aiResult }));
    } catch (err) {
      setAiError(err?.message || 'AI 夫子目前無法連線，請確認 VITE_GEMINI_API_KEY 後再試。');
    } finally {
      setAiLoadingKey('');
    }
  };

  const handleRedrawInstantQuiz = (cacheKey, article) => {
    if (!cacheKey || !article) return;
    const prevSeed = drawSeedByKey[cacheKey] || 0;
    const nextSeed = prevSeed + 1;
    setDrawSeedByKey((prev) => ({ ...prev, [cacheKey]: nextSeed }));
    const nextQ = pickRealPastExamQuiz({
      lawName: currentLaw.name,
      articleNum: article.num,
      seed: nextSeed,
    });
    setDrawnQuizByKey((prev) => ({ ...prev, [cacheKey]: nextQ }));
    setDrawnAnswerByKey((prev) => {
      const next = { ...prev };
      delete next[cacheKey];
      return next;
    });
  };

  const handleShuffleQuestions = () => {
    const ids = PRACTICE_QUESTIONS.map((q) => q.id);
    for (let i = ids.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setShuffledOrder(ids);
  };

  const visibleQuestions = useMemo(() => {
    const baseList =
      shuffledOrder.length === PRACTICE_QUESTIONS.length
        ? shuffledOrder
            .map((id) => PRACTICE_QUESTIONS.find((q) => q.id === id))
            .filter(Boolean)
        : PRACTICE_QUESTIONS;

    return baseList.filter((q) => {
      const matchSubject =
        selectedSubject === '全部考科' || q.subject === selectedSubject;
      const matchWrong = !onlyWrongMode || wrongIds.includes(q.id);
      return matchSubject && matchWrong;
    });
  }, [selectedSubject, onlyWrongMode, wrongIds, shuffledOrder]);

  const handleSelectOption = async (question, optIdx) => {
    setSelectedAnswers((prev) => ({ ...prev, [question.id]: optIdx }));
    const isCorrect = optIdx === question.answerIndex;
    const nextWrong = isCorrect
      ? wrongIds.filter((id) => id !== question.id)
      : Array.from(new Set([...wrongIds, question.id]));
    setWrongIds(nextWrong);
    if (user) {
      await saveUserCloudData(noteText, nextWrong);
    }
  };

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

  const currentCacheKey = activeArticle ? `${currentLaw.id}_${activeArticle.num}` : '';
  const currentAiResult = currentCacheKey ? aiCache[currentCacheKey] : null;
  const isCurrentLoading = aiLoadingKey === currentCacheKey;
  const activeDrawnQuiz = currentCacheKey ? drawnQuizByKey[currentCacheKey] : null;
  const chosenDrawnIdx = currentCacheKey ? drawnAnswerByKey[currentCacheKey] : undefined;

  return (
    <div className="min-h-screen bg-[#fbf6ea] text-stone-800">
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-stone-950/40 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col justify-between border-r-2 border-amber-900/25 bg-[#fffaf0] p-5 shadow-2xl overflow-y-auto">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-amber-900/15 pb-3">
                <div className="flex items-center gap-2">
                  <Scale className="h-5 w-5 text-amber-800" />
                  <span className="text-base font-black text-amber-950">青雲私塾．側拉選單</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-lg p-1.5 text-stone-600 hover:bg-amber-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-extrabold text-amber-800">練功大廳與工具</div>
                {[
                  { key: 'hall', label: '🏮 私塾大廳' },
                  { key: 'library', label: '📚 藏經書櫃' },
                  { key: 'practice', label: '⚔️ 演武練功場' },
                  { key: 'abacus', label: '🧮 算盤帳房' },
                  { key: 'notes', label: '📝 隨身書笈' },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => navigateScene(item.key)}
                    className={`w-full rounded-xl px-3.5 py-2 text-left text-xs font-extrabold transition ${
                      scene === item.key
                        ? 'bg-amber-900 text-amber-50'
                        : 'bg-white text-stone-800 hover:bg-amber-100/70 border border-amber-900/10'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-extrabold text-amber-800">
                  直達典籍（共 {normalizedLawLibrary.length} 部）
                </div>
                <div className="space-y-1">
                  {normalizedLawLibrary.map((law) => (
                    <button
                      key={law.id}
                      type="button"
                      onClick={() => openLawDirectly(law.id)}
                      className="flex w-full items-center justify-between rounded-xl border border-amber-900/10 bg-white px-3 py-2 text-left text-xs hover:border-amber-700 hover:bg-amber-50"
                    >
                      <span className="font-bold text-stone-900">{law.name}</span>
                      <span className="text-[11px] font-bold text-amber-800">
                        {getDisplayArticleCount(law)} 條
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-amber-900/15 text-[11px] text-stone-500">
              {syncStatus}
            </div>
          </aside>
        </div>
      )}

      <header className="sticky top-0 z-30 border-b-2 border-amber-900/20 bg-[#f5ebd6]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="開啟側拉選單"
              className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-amber-900/25 bg-white text-amber-950 shadow-sm hover:bg-amber-50"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button onClick={() => navigateScene('hall')} className="flex items-center gap-3 text-left">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-amber-900 bg-amber-500 text-white shadow-sm">
                <Scale className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-extrabold text-amber-950">
                    青雲私塾．不動產經紀人練功房
                  </span>
                  <span className="rounded-full bg-amber-900/10 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                    卡通私塾版
                  </span>
                </div>
                <p className="text-xs text-stone-600">
                  全國法規資料庫逐條原文 × 隔壁專業房仲夫子解說 × 雲端錯題筆記
                </p>
              </div>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl bg-amber-900/5 p-1">
              {[
                { key: 'hall', label: '私塾大廳' },
                { key: 'library', label: '藏經書櫃' },
                { key: 'practice', label: '演武練功場' },
                { key: 'abacus', label: '算盤帳房' },
                { key: 'notes', label: '隨身書笈' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => navigateScene(tab.key)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                    scene === tab.key
                      ? 'bg-amber-800 text-amber-50 shadow-sm'
                      : 'text-amber-950/80 hover:bg-amber-900/10'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <span className="inline-flex items-center gap-1 rounded-xl border border-orange-300 bg-orange-50 px-2.5 py-1.5 text-xs font-bold text-orange-800">
              <Flame className="h-3.5 w-3.5" />
              錯題：{wrongIds.length}
            </span>

            {authLoading ? (
              <span className="text-xs text-stone-500">驗證中...</span>
            ) : user ? (
              <div className="flex items-center gap-2">
                <span className="rounded-xl border border-amber-900/20 bg-white px-3 py-1.5 text-xs font-bold text-amber-950">
                  {user.displayName || user.email}
                </span>
                <button
                  onClick={handleGoogleLogout}
                  className="inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  登出
                </button>
              </div>
            ) : (
              <button
                onClick={handleGoogleLogin}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-800 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-amber-900"
              >
                <LogIn className="h-3.5 w-3.5" />
                Google 登入存雲端
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">
        {scene === 'hall' && (
          <div className="space-y-5">
            <section className="relative overflow-hidden rounded-3xl border-2 border-amber-900/25 bg-gradient-to-br from-[#fff7e6] via-[#f9ead0] to-[#eed7b0] p-6 md:p-8 shadow-sm">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-900/20 bg-white/80 px-3 py-1 text-xs font-bold text-amber-900">
                  <span>🏮 卡通私塾開課啦</span>
                  <span>•</span>
                  <span>已收錄：{normalizedLawLibrary.length} 部法典／編章</span>
                </div>
                <h1 className="text-2xl md:text-3xl font-black text-amber-950 leading-snug">
                  歡迎來到青雲私塾，依專業科目挑典籍、再聽夫子開講
                </h1>
                <p className="text-sm text-stone-700 leading-relaxed">
                  下方將各部法規歸納於四大「專業科目」底下，點選法規即可直達條文；每條法文皆依體例智慧標註項、款、目分段，並可請隔壁專業房仲夫子深度拆解公式與條文、推演情境與抽考真題。
                </p>
                <div className="pt-2 flex flex-wrap gap-3">
                  <button
                    onClick={() => openLawDirectly(defaultLaw.id)}
                    className="rounded-2xl bg-amber-900 px-5 py-2.5 text-sm font-bold text-amber-50 shadow hover:bg-amber-950 transition"
                  >
                    📚 進入藏經書櫃
                  </button>
                  <button
                    onClick={() => setDrawerOpen(true)}
                    className="rounded-2xl border-2 border-amber-900/30 bg-white px-5 py-2.5 text-sm font-bold text-amber-950 hover:bg-amber-50 transition"
                  >
                    ☰ 展開側拉式選單
                  </button>
                </div>
              </div>
            </section>

            <section className="rounded-3xl border-2 border-amber-900/20 bg-white p-5 md:p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/10 pb-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-amber-800" />
                  <h2 className="text-base font-black text-amber-950">
                    藏經書櫃．專業科目與法規典籍
                  </h2>
                </div>
                <span className="text-xs font-bold text-stone-500">
                  點選專業科目查看所屬法規，再點法規直接開讀
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {CORE_SUBJECTS.map((subj) => {
                  const count = (lawsGroupedBySubject[subj] || []).length;
                  const active = activeHallSubject === subj;
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => setActiveHallSubject(subj)}
                      className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                        active
                          ? 'bg-amber-900 text-amber-50 shadow-sm'
                          : 'bg-amber-50 text-amber-950 border border-amber-900/15 hover:bg-amber-100'
                      }`}
                    >
                      {subj}（{count}）
                    </button>
                  );
                })}
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {(lawsGroupedBySubject[activeHallSubject] || []).map((law) => (
                  <button
                    key={law.id}
                    type="button"
                    onClick={() => openLawDirectly(law.id)}
                    className="group flex flex-col justify-between rounded-2xl border-2 border-amber-900/15 bg-[#fffcf5] p-4 text-left transition hover:-translate-y-0.5 hover:border-amber-700 hover:bg-amber-50/70 shadow-sm"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                          {activeHallSubject}
                        </span>
                        <span className="text-xs font-extrabold text-amber-800">
                          {getDisplayArticleCount(law)} 條
                        </span>
                      </div>
                      <div className="text-sm font-black text-stone-950 group-hover:text-amber-900">
                        {law.name}
                      </div>
                      <p className="line-clamp-2 text-xs text-stone-600 leading-relaxed">
                        {law.description}
                      </p>
                    </div>
                    <div className="mt-3 text-xs font-extrabold text-amber-800">
                      翻閱 {law.name} →
                    </div>
                  </button>
                ))}

                {activeHallSubject === '不動產估價概要' && (
                  <button
                    type="button"
                    onClick={() => {
                      setAbacusTab('appraisal');
                      navigateScene('abacus');
                    }}
                    className="group flex flex-col justify-between rounded-2xl border-2 border-dashed border-amber-700/40 bg-amber-50/40 p-4 text-left transition hover:bg-amber-50"
                  >
                    <div className="space-y-1.5">
                      <span className="rounded-md bg-amber-200/70 px-2 py-0.5 text-[11px] font-bold text-amber-950">
                        估價公式演練
                      </span>
                      <div className="text-sm font-black text-stone-950">
                        成本法、收益法、比較法與土地開發分析法試算
                      </div>
                      <p className="text-xs text-stone-600 leading-relaxed">
                        直接進入算盤帳房「估價公式」分頁，快速演練折舊率、資本化率與開發分析公式。
                      </p>
                    </div>
                    <div className="mt-3 text-xs font-extrabold text-amber-900">
                      前往估價試算 →
                    </div>
                  </button>
                )}
              </div>
            </section>

            <section className="space-y-3">
              {[
                {
                  key: 'practice',
                  badge: '演武場',
                  title: '演武練功場（分科考古題 ＋ 隨機洗牌 ＋ 雲端錯題）',
                  desc: '依考科篩選歷屆考古題，支援隨機出題與錯題複習，答錯自動記錄至個人雲端。',
                  cta: '開始練功 →',
                },
                {
                  key: 'abacus',
                  badge: '算盤房',
                  title: '算盤帳房（六大稅費與估價公式）',
                  desc: '涵蓋地價稅、土地增值稅、契稅、房地合一稅、房屋稅 2.0 與估價公式。',
                  cta: '撥打算盤 →',
                },
                {
                  key: 'notes',
                  badge: '書笈閣',
                  title: '隨身書笈（個人考前筆記）',
                  desc: `雲端狀態：${syncStatus}。隨時寫下易混淆法條、口訣與考前叮嚀。`,
                  cta: '打開書笈 →',
                },
              ].map((bar) => (
                <div
                  key={bar.key}
                  onClick={() => navigateScene(bar.key)}
                  className="cursor-pointer rounded-2xl border-2 border-amber-900/20 bg-gradient-to-r from-[#fff8ea] to-[#f7e7c8] px-5 py-4 shadow-sm transition hover:border-amber-700/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-white/90 border border-amber-900/15 px-2.5 py-0.5 text-xs font-extrabold text-amber-900">
                        {bar.badge}
                      </span>
                      <h3 className="text-sm md:text-base font-black text-amber-950">
                        {bar.title}
                      </h3>
                    </div>
                    <p className="text-xs text-stone-700 leading-relaxed">{bar.desc}</p>
                  </div>
                  <span className="shrink-0 self-start sm:self-center rounded-xl bg-amber-900 px-4 py-2 text-xs font-bold text-amber-50">
                    {bar.cta}
                  </span>
                </div>
              ))}
            </section>
          </div>
        )}

        {scene === 'library' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <aside className="lg:col-span-5 space-y-4">
              <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-4 shadow-sm space-y-3">
                <label className="block text-xs font-extrabold text-amber-950">
                  選擇法典／編章
                </label>
                <select
                  value={currentLaw.id}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    const nextLaw =
                      normalizedLawLibrary.find((l) => l.id === nextId) || defaultLaw;
                    setSelectedLawId(nextLaw.id);
                    setSelectedChapter('全部');
                    setSearchTerm('');
                    setActiveArticleNum(nextLaw.articles[0]?.num || '');
                    setAiError('');
                  }}
                  className="w-full rounded-xl border border-amber-900/25 bg-amber-50/60 px-3 py-2 text-xs font-bold text-amber-950 focus:border-amber-700 focus:bg-white focus:outline-none"
                >
                  {normalizedLawLibrary.map((law) => (
                    <option key={law.id} value={law.id}>
                      {law.name}（{getDisplayArticleCount(law)} 條）
                    </option>
                  ))}
                </select>

                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
                    {currentLaw.category}
                  </span>
                  <a
                    href={currentLaw.mojUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:underline"
                  >
                    全國法規資料庫
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <h2 className="text-lg font-black text-stone-900">{currentLaw.name}</h2>
                <p className="text-xs text-stone-600 leading-relaxed">{currentLaw.description}</p>

                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="搜尋條號或關鍵字..."
                    className="w-full rounded-xl border border-stone-300 bg-stone-50 py-2 pl-9 pr-3 text-xs focus:border-amber-700 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                  {chapters.map((ch) => (
                    <button
                      key={ch}
                      onClick={() => setSelectedChapter(ch)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                        selectedChapter === ch
                          ? 'bg-amber-800 text-white'
                          : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                      }`}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </div>

              <div className="max-h-[460px] overflow-y-auto rounded-2xl border-2 border-amber-900/15 bg-white p-2 shadow-sm space-y-1">
                {filteredArticles.map((art, idx) => {
                  const isSelected = activeArticle?.num === art.num;
                  return (
                    <button
                      key={`${art.num}-${idx}`}
                      onClick={() => {
                        setActiveArticleNum(art.num);
                        setAiError('');
                      }}
                      className={`w-full rounded-xl px-3 py-2 text-left text-xs transition ${
                        isSelected
                          ? 'bg-amber-800 text-white font-bold'
                          : 'hover:bg-amber-50 text-stone-800'
                      }`}
                    >
                      <div className="font-bold">{art.num}</div>
                      <div
                        className={`line-clamp-1 text-[11px] ${
                          isSelected ? 'text-amber-100' : 'text-stone-500'
                        }`}
                      >
                        {art.text}
                      </div>
                    </button>
                  );
                })}
                {filteredArticles.length === 0 && (
                  <div className="p-6 text-center text-xs text-stone-500">
                    找不到符合條件的法條，請換個關鍵字或切回「全部」。
                  </div>
                )}
              </div>
            </aside>

            <section className="lg:col-span-7 space-y-4">
              {activeArticle ? (
                <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-6 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                    <div>
                      <span className="text-xs font-bold text-amber-800">
                        {currentLaw.name}・{activeArticle.chapter}
                      </span>
                      <h3 className="text-xl font-black text-stone-950">{activeArticle.num}</h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {currentAiResult && (
                        <button
                          type="button"
                          onClick={() => handleAskMaster(activeArticle, true)}
                          disabled={isCurrentLoading}
                          className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          重新請 AI 生成
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleAskMaster(activeArticle, false)}
                        disabled={isCurrentLoading}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-800 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-900 disabled:opacity-50"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        {isCurrentLoading
                          ? 'AI 夫子深度拆解中...'
                          : currentAiResult
                          ? '抽考一題真題'
                          : '請夫子白話解說與情境'}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5 rounded-xl border border-stone-200/80 bg-stone-50/60 p-4">
                    {smartArticleBlocks.map((blk, bIdx) => {
                      if (blk.type === 'subItem') {
                        return (
                          <div
                            key={bIdx}
                            className="pl-7 text-xs leading-relaxed text-stone-700"
                          >
                            {blk.content}
                          </div>
                        );
                      }
                      if (blk.type === 'subClause') {
                        return (
                          <div
                            key={bIdx}
                            className="pl-3.5 text-sm font-medium leading-relaxed text-stone-800"
                          >
                            {blk.content}
                          </div>
                        );
                      }
                      return (
                        <div
                          key={bIdx}
                          className="text-sm leading-relaxed text-stone-900"
                        >
                          {blk.label && (
                            <span className="mr-1.5 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-extrabold text-amber-950">
                              {blk.label}
                            </span>
                          )}
                          <span>{blk.content}</span>
                        </div>
                      );
                    })}
                  </div>

                  {aiError && (
                    <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-semibold text-rose-900">
                      {aiError}
                    </div>
                  )}

                  {(currentAiResult || activeDrawnQuiz) && (
                    <div className="space-y-4 rounded-2xl border-2 border-amber-900/20 bg-[#fffaf0] p-4">
                      {currentAiResult?.plainSegments?.length > 0 && (
                        <div className="rounded-xl bg-white p-4 border border-amber-200 space-y-3">
                          <div className="flex items-center justify-between border-b border-amber-100 pb-2">
                            <span className="text-xs font-black text-amber-950">
                              🏡 接地氣白話拆解（隔壁專業房仲／經紀人開講）
                            </span>
                            <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                              Gemini AI 深度解析
                            </span>
                          </div>

                          <div className="space-y-3">
                            {currentAiResult.plainSegments.map((seg, sIdx) => (
                              <div
                                key={sIdx}
                                className="rounded-xl border border-stone-200/80 bg-stone-50/70 p-3 space-y-1.5"
                              >
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={`rounded-md border px-2 py-0.5 text-[11px] font-extrabold ${seg.badgeClass}`}
                                  >
                                    {seg.badge}
                                  </span>
                                  <span className="text-xs font-black text-indigo-900">
                                    【{seg.title}】
                                  </span>
                                </div>
                                <div className="space-y-1.5">
                                  {seg.paragraphs.map((para, pIdx) => (
                                    <p
                                      key={pIdx}
                                      className="text-xs leading-relaxed text-stone-800"
                                    >
                                      {para}
                                    </p>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {(currentAiResult?.practicalParagraphs?.length > 0 ||
                        currentAiResult?.simulatedParagraphs?.length > 0) && (
                        <div className="rounded-xl bg-white p-4 border border-emerald-200 space-y-3">
                          <div className="flex items-center justify-between border-b border-emerald-100 pb-2">
                            <span className="text-xs font-black text-emerald-950">
                              🎬 情境模擬教學（實務面 × 模擬情境面）
                            </span>
                            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
                              雙向推演
                            </span>
                          </div>

                          <div className="space-y-3">
                            {currentAiResult.practicalParagraphs?.length > 0 && (
                              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 space-y-1.5">
                                <div className="text-xs font-black text-emerald-900">
                                  📌 實務面：遇到法條問題現場怎麼解？
                                </div>
                                <div className="space-y-1.5">
                                  {currentAiResult.practicalParagraphs.map((para, pIdx) => (
                                    <p
                                      key={pIdx}
                                      className="text-xs leading-relaxed text-stone-800"
                                    >
                                      {para}
                                    </p>
                                  ))}
                                </div>
                              </div>
                            )}

                            {currentAiResult.simulatedParagraphs?.length > 0 && (
                              <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3 space-y-1.5">
                                <div className="text-xs font-black text-rose-900">
                                  🎭 模擬情境面：案例故事拆題與解題推演
                                </div>
                                <div className="space-y-1.5">
                                  {currentAiResult.simulatedParagraphs.map((para, pIdx) => (
                                    <p
                                      key={pIdx}
                                      className="text-xs leading-relaxed text-stone-800"
                                    >
                                      {para}
                                    </p>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {activeDrawnQuiz && (
                        <div className="rounded-xl bg-indigo-50/70 p-4 border border-indigo-200 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5 text-xs font-black text-indigo-950">
                              <CheckCircle2 className="h-4 w-4 text-indigo-700" />
                              <span>
                                即時考古題演練（{activeDrawnQuiz.lawName}・
                                {activeDrawnQuiz.articleKey} • {activeDrawnQuiz.year}）
                              </span>
                              <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-indigo-800 border border-indigo-200">
                                歷屆真題抽考・不記錯題
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleRedrawInstantQuiz(currentCacheKey, activeArticle)
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-indigo-300 bg-white px-2.5 py-1 text-[11px] font-extrabold text-indigo-900 hover:bg-indigo-100 transition cursor-pointer"
                            >
                              <RefreshCw className="h-3 w-3" />
                              換一題抽考
                            </button>
                          </div>

                          <p className="text-xs font-extrabold text-stone-900 leading-relaxed">
                            {activeDrawnQuiz.question}
                          </p>

                          <div className="grid gap-1.5">
                            {activeDrawnQuiz.options.map((opt, idx) => {
                              const picked = chosenDrawnIdx === idx;
                              const isCorrect = activeDrawnQuiz.answerIndex === idx;
                              let cls =
                                'border-indigo-200 bg-white text-stone-800 hover:bg-indigo-50/70';
                              if (chosenDrawnIdx !== undefined) {
                                if (isCorrect) {
                                  cls =
                                    'border-emerald-500 bg-emerald-50 text-emerald-950 font-bold';
                                } else if (picked) {
                                  cls = 'border-rose-400 bg-rose-50 text-rose-900';
                                }
                              }
                              return (
                                <button
                                  type="button"
                                  key={idx}
                                  onClick={() =>
                                    setDrawnAnswerByKey((prev) => ({
                                      ...prev,
                                      [currentCacheKey]: idx,
                                    }))
                                  }
                                  className={`rounded-lg border px-3 py-2 text-left text-xs transition ${cls}`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>

                          {chosenDrawnIdx !== undefined && (
                            <div className="rounded-lg bg-white p-3 text-xs leading-relaxed text-stone-800 border border-indigo-200 space-y-1">
                              <span className="font-black text-indigo-950">💡 考點解析：</span>
                              <span>{activeDrawnQuiz.explanation}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : null}
            </section>
          </div>
        )}

        {scene === 'practice' && (
          <div className="space-y-4">
            <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-4 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-black text-amber-950">
                    演武練功場（歷屆考點分科與隨機刷題）
                  </h2>
                  <p className="text-xs text-stone-600">
                    目前顯示 {visibleQuestions.length} 題（總收錄 {PRACTICE_QUESTIONS.length} 題，涵蓋近十年命題重點）
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setOnlyWrongMode((v) => !v)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      onlyWrongMode
                        ? 'border-orange-500 bg-orange-100 text-orange-950'
                        : 'border-stone-300 bg-stone-50 text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    {onlyWrongMode ? `僅看錯題（${wrongIds.length}）` : '全部題目'}
                  </button>
                  <button
                    onClick={handleShuffleQuestions}
                    className="inline-flex items-center gap-1 rounded-xl bg-amber-800 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-900"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    隨機出題洗牌
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {EXAM_SUBJECTS.map((subj) => (
                  <button
                    key={subj}
                    onClick={() => setSelectedSubject(subj)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      selectedSubject === subj
                        ? 'bg-amber-900 text-amber-50'
                        : 'bg-amber-50 text-amber-950 hover:bg-amber-100'
                    }`}
                  >
                    {subj}
                  </button>
                ))}
              </div>
            </div>

            {visibleQuestions.map((q, qIdx) => {
              const chosen = selectedAnswers[q.id];
              return (
                <div
                  key={q.id}
                  className="rounded-2xl border-2 border-amber-900/15 bg-white p-5 shadow-sm space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-amber-800">
                    <span>
                      第 {qIdx + 1} 題 • {q.year} • {q.subject}
                    </span>
                    <span className="rounded-md bg-amber-100 px-2 py-0.5 text-amber-950">
                      {q.lawName}・{q.articleKey}
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-stone-900 leading-relaxed">
                    {q.question}
                  </h3>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt, idx) => {
                      const isPicked = chosen === idx;
                      const isRight = q.answerIndex === idx;
                      let style =
                        'border-stone-200 bg-stone-50 text-stone-800 hover:bg-amber-50';
                      if (chosen !== undefined) {
                        if (isRight) {
                          style = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold';
                        } else if (isPicked) {
                          style = 'border-rose-400 bg-rose-50 text-rose-900';
                        }
                      }
                      return (
                        <button
                          key={idx}
                          onClick={() => handleSelectOption(q, idx)}
                          className={`rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${style}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {chosen !== undefined && (
                    <div className="rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-stone-700">
                      <span className="font-bold text-amber-950">解析：</span>
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}

            {visibleQuestions.length === 0 && (
              <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-8 text-center text-xs text-stone-600">
                目前篩選條件下沒有題目（若啟用「僅看錯題」，表示此考科目前無錯題紀錄）。
              </div>
            )}
          </div>
        )}

        {scene === 'abacus' && (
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
        )}

        {scene === 'notes' && (
          <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-stone-900">隨身書笈（個人考前筆記）</h2>
              <span className="text-xs text-stone-500">{syncStatus}</span>
            </div>
            <textarea
              rows={8}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="寫下容易混淆的法條、期限或考前重點..."
              className="w-full rounded-xl border border-stone-300 p-3 text-xs leading-relaxed focus:border-amber-700 focus:outline-none"
            />
            <button
              onClick={() => saveUserCloudData(noteText, wrongIds)}
              className="rounded-xl bg-amber-800 px-4 py-2 text-xs font-bold text-white hover:bg-amber-900"
            >
              儲存筆記至雲端
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
