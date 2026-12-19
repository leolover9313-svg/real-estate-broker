import { BROKER_ACT } from '../../data/laws/brokerAct.js';
import { FAIR_TRADE_ACT } from '../../data/laws/fairTradeAct.js';
import { CONSUMER_PROTECTION_ACT } from '../../data/laws/consumerProtectionAct.js';
import { CONDOMINIUM_ACT } from '../../data/laws/condominiumAct.js';
import { HOUSE_TAX_ACT } from '../../data/laws/houseTaxAct.js';
import { DEED_TAX_ACT } from '../../data/laws/deedTaxAct.js';
import { EQUALIZATION_ACT } from '../../data/laws/equalizationAct.js';
import { EXPROPRIATION_ACT } from '../../data/laws/expropriationAct.js';
import { REGIONAL_PLAN_ACT } from '../../data/laws/regionalPlanAct.js';
import { URBAN_PLAN_ACT } from '../../data/laws/urbanPlanAct.js';
import { NON_URBAN_CONTROL_RULES } from '../../data/laws/nonUrbanControlRules.js';
import { INCOME_TAX_REAL_ESTATE_ACT } from '../../data/laws/incomeTaxRealEstateAct.js';
import { APPRAISAL_RULES } from '../../data/laws/appraisalRules.js';
import { allLaws } from '../../data/laws/index.js';
import { PRACTICE_QUESTIONS } from '../../data/questions/index.js';

// 已刪除／空白條文判定：內容僅為「（刪除）」「刪除」「(刪除)」或空白者，
// 不得進入任何抽題池（入塾悟道、每日條文等），正規化法典時直接排除。
export const isDeletedOrEmptyArticle = (article) => {
  const text = String(article?.text ?? article ?? '')
    .replace(/[\s　]/g, '')
    .trim();
  if (!text) return true;
  return /^[（(]?刪除[）)]?[。.]?$/.test(text);
};

export const CORE_SUBJECTS = [
  '土地法及相關稅法概要',
  '民法概要',
  '不動產經紀相關法規概要',
  '不動產估價概要',
];

export const EXAM_SUBJECTS = [
  '全部考科',
  '土地法及相關稅法概要',
  '民法概要',
  '不動產經紀相關法規概要',
  '不動產估價概要',
];

export const isCorrectOption = (question, idx) => {
  if (!question) return false;
  if (Array.isArray(question.acceptedAnswers) && question.acceptedAnswers.length > 0) {
    return question.acceptedAnswers.includes(idx);
  }
  return question.answerIndex === idx;
};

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

export const resolveSubjectName = (lawObj, fallbackCat) => {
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

export const getDisplayArticleCount = (lawObj) => {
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

export function buildNormalizedLawLibrary() {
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
        '收錄《所得稅法》房地合一稅條文與申報作業要點，歸類於土地法及相關稅法概要。';
    } else if (isEqualizationActLaw(lawObj)) {
      resolvedDesc =
        '依全國法規資料庫收錄《平均地權條例》（第 1 條至第 87 條），涵蓋規定地價、照價徵稅、漲價歸公、實價登錄、區段徵收與市地重劃。';
    } else if (isExpropriationActLaw(lawObj)) {
      resolvedDesc =
        '依全國法規資料庫收錄《土地徵收條例》（第 1 條至第 63 條），涵蓋徵收公益性、徵收程序、補償標準、區段徵收與撤銷廢止。';
    } else if (isRegionalPlanActLaw(lawObj)) {
      resolvedDesc =
        '依全國法規資料庫收錄《區域計畫法》（第 1 條至第 24 條），涵蓋區域計畫擬定核定、通盤檢討、非都市土地使用分區管制與開發許可。';
    } else if (isUrbanPlanActLaw(lawObj)) {
      resolvedDesc =
        '依全國法規資料庫收錄《都市計畫法》（第 1 條至第 87 條），涵蓋主要計畫與細部計畫、通盤檢討、土地使用分區管制與公共設施保留地。';
    } else if (isNonUrbanControlLaw(lawObj)) {
      resolvedDesc =
        '依全國法規資料庫收錄《非都市土地使用管制規則》（第 1 條至第 59 條），涵蓋使用分區與使用地編定、容許使用、建蔽率容積率與變更編定。';
    } else if (isHouseTaxActLaw(lawObj)) {
      resolvedDesc =
        '依全國法規資料庫收錄《房屋稅條例》（第 1 條至第 25 條），涵蓋房屋稅 2.0 差別稅率、納稅義務基準日與減免規定。';
    } else if (isDeedTaxActLaw(lawObj)) {
      resolvedDesc =
        '依全國法規資料庫收錄《契稅條例》（第 1 條至第 33 條），涵蓋六大契稅稅率、信託免課與申報罰則。';
    } else if (isAppraisalRulesLaw(lawObj)) {
      resolvedDesc =
        '依全國法規資料庫收錄《不動產估價技術規則》（第 1 條至第 134 條），涵蓋估價程序、比較法、收益法、成本法、土地開發分析法、宗地與房地估價及權利變換公式。';
    } else if (isFairTradeActLaw(lawObj)) {
      resolvedDesc =
        '依全國法規資料庫收錄《公平交易法》（第 1 條至第 50 條），涵蓋限制競爭、不公平競爭與廣告責任。';
    } else if (isConsumerProtectionLaw(lawObj)) {
      resolvedDesc =
        '依全國法規資料庫收錄《消費者保護法》（第 1 條至第 64 條），涵蓋定型化契約審閱期、特種交易解除權與消費爭議處理。';
    } else if (isCondominiumActLaw(lawObj)) {
      resolvedDesc =
        '依全國法規資料庫收錄《公寓大廈管理條例》（第 1 條至第 63 條），涵蓋專有與共用部分、住戶權利義務、規約會議與管理組織。';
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
      // 排除已刪除／空白條文，避免抽題抽到「（刪除）」
      articles: lawObj.articles.filter((a) => !isDeletedOrEmptyArticle(a)),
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

export function parseSmartLawBlocks(articleText) {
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

function normalizeArtNum(numStr) {
  return String(numStr || '').replace(/\s+/g, '').trim();
}

export function pickRealPastExamQuiz({ lawName, articleNum, seed = 0 }) {
  if (!Array.isArray(PRACTICE_QUESTIONS) || PRACTICE_QUESTIONS.length === 0) {
    return null;
  }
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
