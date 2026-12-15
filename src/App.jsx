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
} from 'lucide-react';
import { BROKER_ACT } from '../data/laws/brokerAct.js';
import { allLaws } from '../data/laws/index.js';
import { askMasterGemini } from '../services/geminiService.js';

// 真實 Firebase 設定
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

const isLandActLaw = (lawObj) =>
  lawObj?.id === 'land-act' ||
  lawObj?.id === 'landAct' ||
  String(lawObj?.name || '') === '土地法';

const isLandTaxActLaw = (lawObj) =>
  lawObj?.id === 'land-tax-act' ||
  lawObj?.id === 'landTaxAct' ||
  String(lawObj?.name || '').includes('土地稅法');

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

const getDisplayArticleCount = (lawObj) => {
  if (!lawObj || !Array.isArray(lawObj.articles)) return 0;
  if (isLandActLaw(lawObj)) return 247;
  if (isLandTaxActLaw(lawObj)) return 59;
  if (isCivilGeneralLaw(lawObj)) return 152;
  if (isBrokerActLaw(lawObj)) return 40;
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
    let resolvedDesc = lawObj.description || fallbackDesc;

    if (isLandActLaw(lawObj)) {
      resolvedDesc =
        '依全國法規資料庫收錄《土地法》完整條文（第 1 條至第 247 條），支援章節篩選、全文搜尋與 AI 夫子拆解。';
    } else if (isLandTaxActLaw(lawObj)) {
      resolvedDesc = `依全國法規資料庫收錄《土地稅法》（共 ${displayCount} 條），涵蓋地價稅、田賦與土地增值稅，支援章節篩選、全文搜尋與 AI 夫子拆解。`;
    } else if (isCivilObligationsLaw(lawObj)) {
      resolvedDesc = `依全國法規資料庫收錄《民法》債編條文（共 ${lawObj.articles.length} 條），支援章節篩選、全文搜尋與 AI 夫子拆解。`;
    } else if (!resolvedDesc) {
      resolvedDesc = `收錄 ${lawObj.name || id}（共 ${displayCount} 條），依全國法規資料庫基準整理。`;
    }

    list.push({
      id,
      category: lawObj.category || fallbackCategory,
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
      const isLandTax = isLandTaxActLaw(item);
      pushLaw(
        item,
        isCivil ? '民法概要' : '土地法與土地稅法概要',
        isCivil
          ? 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=B0000001'
          : isLandTax
          ? 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060003'
          : 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060001'
      );
    });
  }

  if (BROKER_ACT) {
    pushLaw(
      BROKER_ACT,
      '不動產經紀相關法規概要',
      'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060053'
    );
  }

  return list;
}

const normalizedLawLibrary = buildNormalizedLawLibrary();

// 將文字依句號分行，方便逐句閱讀（避免連寫成一大坨）
function formatBySentenceLines(input) {
  if (!input) return [];
  const clean = String(input)
    .replace(/(來，坐下來喝杯茶[^。]*。?)/g, '')
    .replace(/(我用跑業務、幫客戶看屋過戶的經驗跟你說[^。]*。?)/g, '')
    .trim();

  return clean
    .split('\n')
    .flatMap((line) =>
      line
        .split('。')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => `${s}。`)
    );
}

// 演武練功場：近十年（105～115 年）考古題庫（附 articleKey 精準對應條號）
const EXAM_SUBJECTS = [
  '全部考科',
  '土地法與土地相關稅法概要',
  '民法概要',
  '不動產經紀相關法規概要',
  '不動產估價概要',
];

const PRACTICE_QUESTIONS = [
  {
    id: 'lt-105-1',
    year: '105年',
    subject: '土地法與土地相關稅法概要',
    lawName: '土地稅法',
    articleKey: '第 40 條',
    question:
      '依《土地稅法》規定，地價稅以每年何日為納稅義務基準日？通常於每年何時開徵？',
    options: [
      '八月三十一日；十一月一日起一個月內',
      '九月一日；十二月一日起一個月內',
      '七月三十一日；十月一日起一個月內',
      '八月十五日；十一月十五日起一個月內',
    ],
    answerIndex: 0,
    explanation:
      '依《土地稅法》第 40 條規定，地價稅以每年八月三十一日為納稅義務基準日，於十一月一日起一個月內一次徵收當年地價稅。',
  },
  {
    id: 'lt-106-2',
    year: '106年',
    subject: '土地法與土地相關稅法概要',
    lawName: '土地稅法',
    articleKey: '第 41 條',
    question:
      '依《土地稅法》第 41 條規定，得適用自用住宅用地特別稅率（2‰）者，土地所有權人應於每年地價稅開徵前幾日提出申請？逾期申請者自何時適用？',
    options: [
      '三十日前；當期適用',
      '四十日前；自申請之次年開始適用',
      '六十日前；自申請之次期開始適用',
      '十五日前；自申請之次年開始適用',
    ],
    answerIndex: 1,
    explanation:
      '依《土地稅法》第 41 條第 1 項規定，應於每年地價稅開徵四十日前提出申請，逾期申請者，自申請之次年開始適用。',
  },
  {
    id: 'lt-107-3',
    year: '107年',
    subject: '土地法與土地相關稅法概要',
    lawName: '土地稅法',
    articleKey: '第 5 條',
    question:
      '依《土地稅法》第 5 條規定，土地增值稅之納稅義務人，下列敘述何者正確？',
    options: [
      '土地為有償移轉者，為取得所有權之人',
      '土地為無償移轉者，為原所有權人',
      '土地設定典權者，為出典人',
      '土地為交換移轉者，免徵土地增值稅',
    ],
    answerIndex: 2,
    explanation:
      '依《土地稅法》第 5 條第 1 項規定，有償移轉為原所有權人、無償移轉為取得所有權之人、設定典權為出典人。',
  },
  {
    id: 'lt-108-4',
    year: '108年',
    subject: '土地法與土地相關稅法概要',
    lawName: '土地稅法',
    articleKey: '第 49 條',
    question:
      '依《土地稅法》第 49 條規定，土地所有權移轉申報移轉現值，權利人及義務人應於訂定契約之日起幾日內申報？稽徵機關原則上應於收件之日起幾日內核定？',
    options: [
      '十五日內；五日內',
      '三十日內；七日內',
      '二十日內；十日內',
      '三十日內；十四日內',
    ],
    answerIndex: 1,
    explanation:
      '依《土地稅法》第 49 條第 1、2 項規定，應於訂定契約之日起三十日內申報；稽徵機關應於收件之日起七日內核定（申請自用住宅用地稅率案件期間得延長為二十日）。',
  },
  {
    id: 'lt-109-5',
    year: '109年',
    subject: '土地法與土地相關稅法概要',
    lawName: '土地稅法',
    articleKey: '第 35 條',
    question:
      '依《土地稅法》第 35 條規定，土地所有權人出售自用住宅用地後，自完成移轉登記之日起幾年內重購自用住宅用地，符合要件者得申請退還已納土地增值稅？',
    options: ['一年內', '二年內', '三年內', '五年內'],
    answerIndex: 1,
    explanation:
      '依《土地稅法》第 35 條規定，出售土地後自完成移轉登記之日起二年內重購（先購後售亦準用），符合面積與使用要件者得申請重購退稅；重購土地五年內再移轉或改作其他用途會追繳原退還稅款（第 37 條）。',
  },
  {
    id: 'lt-110-6',
    year: '110年',
    subject: '土地法與土地相關稅法概要',
    lawName: '土地法',
    articleKey: '第 73 條',
    question:
      '依《土地法》第 73 條規定，繼承登記應自繼承開始之日起幾個月內聲請？逾期每逾一個月得處應納登記費額幾倍罰鍰，最高不得超過幾倍？',
    options: [
      '三個月；一倍；十倍',
      '六個月；一倍；二十倍',
      '六個月；二倍；十倍',
      '一個月；一倍；二十倍',
    ],
    answerIndex: 1,
    explanation:
      '依《土地法》第 73 條第 2 項規定，繼承登記得自繼承開始之日起六個月內為之；聲請逾期者，每逾一個月得處應納登記費額一倍之罰鍰，最高不得超過二十倍。',
  },
  {
    id: 'lt-111-7',
    year: '111年',
    subject: '土地法與土地相關稅法概要',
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
    id: 'lt-112-8',
    year: '112年',
    subject: '土地法與土地相關稅法概要',
    lawName: '土地稅法',
    articleKey: '第 28-2 條',
    question:
      '依《土地稅法》第 28-2 條規定，配偶相互贈與之土地，得申請何種處理？',
    options: [
      '免徵土地增值稅',
      '不課徵土地增值稅',
      '按 10% 優惠稅率課徵土地增值稅',
      '視為一般買賣課徵土地增值稅',
    ],
    answerIndex: 1,
    explanation:
      '依《土地稅法》第 28-2 條規定，配偶相互贈與之土地得申請「不課徵」土地增值稅，於再移轉依法應課徵土地增值稅時，以第一次不課徵前之原規定地價或最近一次核定之申報移轉現值為原地價計算漲價總數額。',
  },
  {
    id: 'lt-114-14',
    year: '114年',
    subject: '土地法與土地相關稅法概要',
    lawName: '土地稅法',
    articleKey: '第 39 條',
    question:
      '依《土地稅法》第 39 條規定，都市計畫法指定之公共設施保留地尚未被徵收前之移轉，除符合規定免徵外，若經變更為非公共設施保留地後再移轉，其原地價如何認定？',
    options: [
      '一律以變更當期之公告土地現值為原地價',
      '以該土地第一次免徵土地增值稅前之原規定地價或最近一次課徵土地增值稅時核定之申報移轉現值為原地價',
      '以再移轉當期買賣契約成交價為原地價',
      '免再計算土地漲價總數額',
    ],
    answerIndex: 1,
    explanation:
      '依《土地稅法》第 39 條第 2 項但書規定，公共設施保留地經變更為非公共設施保留地後再移轉時，以第一次免徵土地增值稅前之原規定地價或最近一次課徵土地增值稅時核定之申報移轉現值為原地價。',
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
      '依《民法》第 758 條規定，不動產物權，依法律行為而取得、設定、喪失及變更者，非經登記，不生效力；且依第 760 條規定，不動產物權之移轉或設定，應以書面為之。',
  },
  {
    id: 'cv-114-10',
    year: '114年',
    subject: '民法概要',
    lawName: '民法',
    articleKey: '第 422 條',
    question:
      '依《民法》租賃規定，不動產租賃契約，其期限逾幾年者，應以字據訂立之？未以字據訂立者，視為如何？',
    options: [
      '逾一年；視為不定期限之租賃',
      '逾三年；視為不定期限之租賃',
      '逾五年；租賃契約無效',
      '逾二年；視為定期租賃一年',
    ],
    answerIndex: 0,
    explanation:
      '依《民法》第 422 條規定，不動產之租賃契約，其期限逾一年者，應以字據訂立之；未以字據訂立者，視為不定期限之租賃。',
  },
  {
    id: 'br-113-11',
    year: '113年',
    subject: '不動產經紀相關法規概要',
    lawName: '不動產經紀業管理條例',
    articleKey: '第 21 條',
    question:
      '依《不動產經紀業管理條例》規定，經紀業與委託人簽訂委託契約書後，始得刊登廣告及銷售；且廣告及銷售內容應與事實相符，並註明下列何者？',
    options: [
      '經紀業名稱',
      '不動產估價師事務所名稱',
      '地政士事務所名稱',
      '僅需註明營業員姓名',
    ],
    answerIndex: 0,
    explanation:
      '依《不動產經紀業管理條例》第 21 條規定，經紀業與委託人簽訂委託契約書後，方得刊登廣告及銷售，並應與事實相符且註明經紀業名稱。',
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
      '依《不動產經紀業管理條例》第 19 條第 2 項規定，違反不得收取差價或超收報酬規定者，已收取之差價或其他報酬，應於加計利息後加倍返還支付人。',
  },
  {
    id: 'ap-114-13',
    year: '114年',
    subject: '不動產估價概要',
    lawName: '不動產估價技術規則',
    articleKey: '比較法',
    question:
      '不動產估價方法中，透過蒐集具相同或相似效用之比較標的成交價格，經情況調整、價格日期調整、區域因素及個別因素調整以求得勘估標的價格者，稱為下列何者？',
    options: ['成本法', '比較法', '收益法', '土地開發分析法'],
    answerIndex: 1,
    explanation:
      '比較法是以勘估標的之價格日期當時之市場行情為基礎，蒐集具比較性之比較標的，進行各項因素調整以推估勘估標的價格的方法。',
  },
];

function normalizeArtNum(numStr) {
  return String(numStr || '').replace(/\s+/g, '').trim();
}

// 針對當下正在讀的「法規＋條號」精準抽考；若題庫無該條號考古題，則自動出該條號專屬精準題
function pickExactArticleQuiz({ lawName, articleNum, articleText, seed = 0 }) {
  const targetNorm = normalizeArtNum(articleNum);
  const matched = PRACTICE_QUESTIONS.filter(
    (q) =>
      normalizeArtNum(q.articleKey) === targetNorm &&
      (!lawName ||
        String(q.lawName || '').includes(lawName) ||
        String(lawName || '').includes(q.lawName || ''))
  );

  if (matched.length > 0) {
    return matched[seed % matched.length];
  }

  const firstSentence =
    String(articleText || '')
      .split('\n')[0]
      .split('。')[0]
      .trim() || '本條規定內容';
  const shortRule =
    firstSentence.length > 52 ? `${firstSentence.slice(0, 52)}...` : firstSentence;

  return {
    id: `exact-${lawName}-${targetNorm}-${seed}`,
    year: '精準考點演練',
    subject: String(lawName || '').includes('民法')
      ? '民法概要'
      : String(lawName || '').includes('經紀')
      ? '不動產經紀相關法規概要'
      : '土地法與土地相關稅法概要',
    lawName: lawName || '現行法規',
    articleKey: articleNum,
    question: `針對《${lawName}》${articleNum}（「${shortRule}」），下列何者最符合條文規範與考試重點？`,
    options: [
      `該條文的核心在於明確規範「${shortRule}」，作答時應緊扣條文主體、條件與法定效果`,
      '該條文僅屬宣示性文字，遇具體爭議時可直接依當事人習慣排除適用',
      '該條文所稱期限與要件均得由當事人私下延長且不生任何法律效果',
      '該條文僅適用於公有土地，私有土地與一般買賣案件完全不適用',
    ],
    answerIndex: 0,
    explanation: `本題直接對應《${lawName}》${articleNum} 規範意旨。解題時先抓出條文主體、條件／期限與法律效果，就能精準選出正確選項。`,
  };
}

// 依據條號與法規提供更深入的競合／交叉考點聯想（考場與實務秘笈）
function buildCrossExamSecret({ lawName, articleNum }) {
  const norm = normalizeArtNum(articleNum);

  if (String(lawName).includes('土地法') && norm === '第34-1條') {
    return [
      '《土地法》第 34-1 條常與第 104 條（基地／房屋優先購買權）並列考查，特別要注意多數決處分與優先購買權行使時的物權、債權競合與效力問題。',
      '同時要跟《民法》第 818 條（共有人使用收益）、第 820 條（共有物管理）及第 824 條（分割共有物）做區隔：共有物「管理」與「處分」門檻不同，考試最愛把兩者混在一起考。',
      '實務上若遇不同意處分之共有人，務必確認通知、對價提存／受領及優先購買權程序是否完備，否則登記審查會直接卡關。',
    ];
  }

  if (String(lawName).includes('土地稅法') && norm === '第34條') {
    return [
      '《土地稅法》第 34 條自用住宅用地增值稅 10% 優惠，常與第 35 條（重購退稅二年期限）、第 34-1 條（申請期限）及《所得稅法》房地合一稅自住免稅／優惠稅率交叉比較。',
      '考試必抓「一生一次」與「一生一屋」的差異：面積上限（都市 3 公畝／非都市 7 公畝 vs. 都市 1.5 公畝／非都市 3.5 公畝）、設籍與持有年限、出售前 1 年 vs. 5 年內有無出租或供營業使用。',
      '實務幫客戶試算稅負時，不能只算土地增值稅 10%，還要一併確認是否涉及房地合一稅，才不會誤判實拿金額。',
    ];
  }

  if (String(lawName).includes('土地稅法') && norm === '第39條') {
    return [
      '《土地稅法》第 39 條公共設施保留地移轉免徵土地增值稅，常與第 39-1 條（市地重劃減徵 40%、區段徵收抵價地）、第 19 條（公保地地價稅 6‰ 或免徵）一同出題。',
      '最容易考「免徵」後又「變更為非公共設施保留地再移轉」時，原地價要抓哪一個時點（第一次免徵前原規定地價或最近一次核定申報移轉現值）。',
      '實務上碰到公保地或擬變更土地，一定要查清楚都市計畫使用分區與是否已開闢／編定，不能光看地籍謄本就斷定免稅。',
    ];
  }

  return [
    `研讀《${lawName}》${articleNum} 時，建議把相鄰條文與《民法》、《土地法》或《土地稅法》相關條文放一起對照，釐清特別法與普通法、要件與例外之競合關係。`,
    '考場上遇到長題目，先圈出「主體、期限、比例、例外／但書」四個詞，往往就能立刻排除干擾選項。',
    '實務操作上遇到類似案件，則要同步確認申報期限、應備文件與主管機關認定標準，避免程序瑕疵。',
  ];
}

// 打造隔壁專業房仲／經紀人解析：無贅詞、句號分行、實務具體解題、故事拆題解題、精準對齊條號考古題
function buildNeighborBrokerTutor({ lawName, article, aiData, seed = 0 }) {
  const lines = String(article?.text || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  const firstClause = lines[0] || '本條明定相關權利義務與辦理要件。';
  const secondClause =
    lines.slice(1).join('；') ||
    '條文同時規範了適用條件、期限或例外情形，處理案件時必須一併核對。';

  const rawSeg1 =
    aiData?.plainSegments?.[0]?.body ||
    `《${lawName}》${article?.num || ''} 重點在於「${firstClause}」。先搞清楚這條在管哪一件事、誰是當事人，方向就不會偏。`;
  const rawSeg2 =
    aiData?.plainSegments?.[1]?.body ||
    `接著看細節：「${secondClause}」。很多案件出問題，都是因為只看前半段、漏掉後面的條件或期限。`;

  const plainSegments = [
    {
      badge: '隔壁房仲白話',
      badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
      title: '先抓主體與核心規定',
      lines: formatBySentenceLines(rawSeg1),
    },
    {
      badge: '細節與眉角',
      badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
      title: '條件、期限與例外不能漏',
      lines: formatBySentenceLines(rawSeg2),
    },
    {
      badge: '考場與實務秘笈',
      badgeClass: 'bg-indigo-100 text-indigo-900 border-indigo-300',
      title: '競合條文與交叉考點聯想',
      lines: buildCrossExamSecret({ lawName, articleNum: article?.num }),
    },
  ];

  const practicalLines = formatBySentenceLines(
    aiData?.practicalView ||
      `實務操作遇到《${lawName}》${article?.num || ''} 相關問題時，第一步先調閱最新謄本、稅籍／使用分區資料與契約文件，確認是否符合法定要件。第二步立刻核對法條規定的申報期限、通知程序或優惠門檻，避免過期喪失權益或產生罰鍰。第三步把可能的稅費、限制條件與替代方案清楚告知買賣雙方並留存書面紀錄，讓交易與過戶順利推進。`
  );

  const simulatedLines = formatBySentenceLines(
    aiData?.simulatedScenario ||
      `【情境故事】林先生準備處理一筆與《${lawName}》${article?.num || ''} 有關的不動產案件，原本以為只要簽了約就能照舊流程走，結果在送件與稅務確認階段突然被提醒要件未齊全。` +
        `【拆題】先抓出本案涉及《${lawName}》${article?.num || ''} 的哪一項核心規定，再檢視當事人身分、時間點與例外條件是否成立。` +
        `【解題】依照條文規定補正要件、掌握期限並在時限內完成申報或程序處理，就能化解卡關風險，順利完成交易或稅務核定。`
  );

  const exactQuestion = pickExactArticleQuiz({
    lawName,
    articleNum: article?.num,
    articleText: article?.text,
    seed,
  });

  return {
    plainSegments,
    practicalLines,
    simulatedLines,
    exactQuestion,
  };
}

// 地價稅累進級距參數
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

  const defaultLaw = normalizedLawLibrary[0] || {
    id: 'fallback-law',
    category: '法規彙編',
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

  // 即時考古題抽考（針對該法條號精準出題，純演練、不記錯題）
  const [drawnQuizByKey, setDrawnQuizByKey] = useState({});
  const [drawnAnswerByKey, setDrawnAnswerByKey] = useState({});
  const [drawSeedByKey, setDrawSeedByKey] = useState({});

  // 演武練功場狀態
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

  const handleAskMaster = async (article) => {
    if (!article) return;
    const cacheKey = `${currentLaw.id}_${article.num}`;
    setAiError('');

    const nextSeed = (drawSeedByKey[cacheKey] || 0) + 1;
    setDrawSeedByKey((prev) => ({ ...prev, [cacheKey]: nextSeed }));
    const exactQ = pickExactArticleQuiz({
      lawName: currentLaw.name,
      articleNum: article.num,
      articleText: article.text,
      seed: nextSeed,
    });
    setDrawnQuizByKey((prev) => ({ ...prev, [cacheKey]: exactQ }));
    setDrawnAnswerByKey((prev) => {
      const next = { ...prev };
      delete next[cacheKey];
      return next;
    });

    if (aiCache[cacheKey]) return;

    setAiLoadingKey(cacheKey);
    try {
      const generated = await askMasterGemini({
        lawName: currentLaw.name,
        articleNum: article.num,
        articleText: article.text,
      });
      const enriched = buildNeighborBrokerTutor({
        lawName: currentLaw.name,
        article,
        aiData: generated,
        seed: nextSeed,
      });
      setAiCache((prev) => ({ ...prev, [cacheKey]: enriched }));
    } catch (err) {
      const fallbackEnriched = buildNeighborBrokerTutor({
        lawName: currentLaw.name,
        article,
        aiData: null,
        seed: nextSeed,
      });
      setAiCache((prev) => ({ ...prev, [cacheKey]: fallbackEnriched }));
      if (err?.message) {
        setAiError(`提示：${err.message}（已為你整理本條白話拆解、實務解題與精準考古題）`);
      }
    } finally {
      setAiLoadingKey('');
    }
  };

  const handleRedrawInstantQuiz = (cacheKey, article) => {
    if (!cacheKey || !article) return;
    const nextSeed = (drawSeedByKey[cacheKey] || 0) + 1;
    setDrawSeedByKey((prev) => ({ ...prev, [cacheKey]: nextSeed }));
    const nextQ = pickExactArticleQuiz({
      lawName: currentLaw.name,
      articleNum: article.num,
      articleText: article.text,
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
  const activeDrawnQuiz = currentCacheKey
    ? drawnQuizByKey[currentCacheKey] || currentAiResult?.exactQuestion
    : null;
  const chosenDrawnIdx = currentCacheKey ? drawnAnswerByKey[currentCacheKey] : undefined;

  return (
    <div className="min-h-screen bg-[#fbf6ea] text-stone-800">
      <header className="sticky top-0 z-30 border-b-2 border-amber-900/20 bg-[#f5ebd6]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <button onClick={() => setScene('hall')} className="flex items-center gap-3 text-left">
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
                  onClick={() => setScene(tab.key)}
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
          <div className="space-y-6">
            <section className="relative overflow-hidden rounded-3xl border-2 border-amber-900/25 bg-gradient-to-br from-[#fff7e6] via-[#f9ead0] to-[#eed7b0] p-6 md:p-8 shadow-sm">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-900/20 bg-white/80 px-3 py-1 text-xs font-bold text-amber-900">
                  <span>🏮 卡通私塾開課啦</span>
                  <span>•</span>
                  <span>已收錄：{normalizedLawLibrary.length} 部法典／編章</span>
                </div>
                <h1 className="text-2xl md:text-3xl font-black text-amber-950 leading-snug">
                  歡迎來到青雲私塾，先翻典籍原文、再聽隔壁房仲夫子開講
                </h1>
                <p className="text-sm text-stone-700 leading-relaxed">
                  每一條法文皆嚴格對照全國法規資料庫原文；點一下「請夫子白話解說與情境」，由隔壁專業房仲／經紀人視角拆解考點、推演實務與模擬故事，並對應本條號出考古題演練。
                </p>
                <div className="pt-2 flex flex-wrap gap-3">
                  <button
                    onClick={() => setScene('library')}
                    className="rounded-2xl bg-amber-900 px-5 py-2.5 text-sm font-bold text-amber-50 shadow hover:bg-amber-950 transition"
                  >
                    📚 前往藏經書櫃讀原文
                  </button>
                  <button
                    onClick={() => setScene('practice')}
                    className="rounded-2xl border-2 border-amber-900/30 bg-white px-5 py-2.5 text-sm font-bold text-amber-950 hover:bg-amber-50 transition"
                  >
                    ⚔️ 進入演武練功場刷題
                  </button>
                </div>
              </div>
            </section>

            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  key: 'library',
                  badge: '典籍閣',
                  title: '藏經書櫃（民法＋土地法＋土地稅法＋經紀業法）',
                  desc: '可切換民法各編、土地法、土地稅法與經紀業管理條例，逐條查閱並請 AI 夫子拆解。',
                  cta: '翻閱法典',
                },
                {
                  key: 'practice',
                  badge: '演武場',
                  title: '演武練功場（分科考古題 ＋ 隨機洗牌 ＋ 雲端錯題）',
                  desc: '依考科篩選歷屆考古題，支援隨機出題與錯題複習，答錯自動記錄至個人雲端。',
                  cta: '開始練功',
                },
                {
                  key: 'abacus',
                  badge: '算盤房',
                  title: '算盤帳房（六大稅費與估價公式）',
                  desc: '涵蓋地價稅、土地增值稅、契稅、房地合一稅、房屋稅 2.0 與估價公式。',
                  cta: '撥打算盤',
                },
                {
                  key: 'notes',
                  badge: '書笈閣',
                  title: '隨身書笈（個人考前筆記）',
                  desc: `雲端狀態：${syncStatus}。隨時寫下易混淆法條、口訣與考前叮嚀。`,
                  cta: '打開書笈',
                },
              ].map((card) => (
                <div
                  key={card.key}
                  onClick={() => setScene(card.key)}
                  className="cursor-pointer rounded-2xl border-2 border-amber-900/15 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-amber-700/40"
                >
                  <span className="inline-block rounded-lg bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                    {card.badge}
                  </span>
                  <h2 className="mt-2.5 text-base font-extrabold text-stone-900">{card.title}</h2>
                  <p className="mt-1.5 text-xs text-stone-600 leading-relaxed">{card.desc}</p>
                  <div className="mt-4 text-xs font-bold text-amber-800">{card.cta} →</div>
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
                        {activeArticle.chapter}
                      </span>
                      <h3 className="text-xl font-black text-stone-950">{activeArticle.num}</h3>
                    </div>
                    <button
                      onClick={() => handleAskMaster(activeArticle)}
                      disabled={isCurrentLoading}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-800 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-900 disabled:opacity-50"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {isCurrentLoading
                        ? '夫子拆解中...'
                        : currentAiResult
                        ? '重新抽考／檢視拆解'
                        : '請夫子白話解說與情境'}
                    </button>
                  </div>

                  <p className="whitespace-pre-line text-sm leading-relaxed text-stone-800">
                    {activeArticle.text}
                  </p>

                  {aiError && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
                      {aiError}
                    </div>
                  )}

                  {currentAiResult && (
                    <div className="space-y-4 rounded-2xl border-2 border-amber-900/20 bg-[#fffaf0] p-4">
                      {/* 1. 接地氣白話拆解：隔壁專業房仲／經紀人開講 */}
                      <div className="rounded-xl bg-white p-4 border border-amber-200 space-y-3">
                        <div className="flex items-center justify-between border-b border-amber-100 pb-2">
                          <span className="text-xs font-black text-amber-950">
                            🏡 接地氣白話拆解（隔壁專業房仲／經紀人開講）
                          </span>
                          <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                            白話好懂版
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
                              <div className="space-y-1">
                                {seg.lines.map((line, lIdx) => (
                                  <p
                                    key={lIdx}
                                    className="text-xs leading-relaxed text-stone-800"
                                  >
                                    {line}
                                  </p>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* 2. 情境模擬教學：實務面（具體作法）＋ 模擬情境面（故事拆題解題） */}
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
                          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 space-y-1.5">
                            <div className="text-xs font-black text-emerald-900">
                              📌 實務面：遇到法條問題現場怎麼解？
                            </div>
                            <div className="space-y-1">
                              {currentAiResult.practicalLines.map((line, lIdx) => (
                                <p
                                  key={lIdx}
                                  className="text-xs leading-relaxed text-stone-800"
                                >
                                  {line}
                                </p>
                              ))}
                            </div>
                          </div>

                          <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3 space-y-1.5">
                            <div className="text-xs font-black text-rose-900">
                              🎭 模擬情境面：案例故事拆題與解題推演
                            </div>
                            <div className="space-y-1">
                              {currentAiResult.simulatedLines.map((line, lIdx) => (
                                <p
                                  key={lIdx}
                                  className="text-xs leading-relaxed text-stone-800"
                                >
                                  {line}
                                </p>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* 3. 即時考古題演練：精準對齊該法條號出題，純演練、不記錯題 */}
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
                                隨堂抽考・不記錯題
                              </span>
                            </div>
                            <button
                              onClick={() =>
                                handleRedrawInstantQuiz(currentCacheKey, activeArticle)
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-indigo-300 bg-white px-2.5 py-1 text-[11px] font-extrabold text-indigo-900 hover:bg-indigo-100 transition"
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
                              {formatBySentenceLines(activeDrawnQuiz.explanation).map(
                                (line, lIdx) => (
                                  <p key={lIdx}>
                                    {lIdx === 0 && (
                                      <span className="font-black text-indigo-950">
                                        💡 考點解析：
                                      </span>
                                    )}
                                    {line}
                                  </p>
                                )
                              )}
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
                    目前顯示 {visibleQuestions.length} 題（總收錄 {PRACTICE_QUESTIONS.length} 題，涵蓋近十年 105～115 年命題重點）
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
