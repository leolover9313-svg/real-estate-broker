import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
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
  BookOpen,
  Scale,
  Sparkles,
  CheckCircle2,
  LogIn,
  LogOut,
  ExternalLink,
  Search,
  Award,
  Flame,
  FileText,
  AlertTriangle,
} from 'lucide-react';
import { BROKER_ACT } from '../data/laws/brokerAct.js';
import { askMasterGemini } from '../services/geminiService.js';

// 你的真實 Firebase 設定（請填入原本專案的數值）
const firebaseConfig = {
  apiKey: '你的_API_KEY',
  authDomain: '你的_AUTH_DOMAIN',
  projectId: '你的_PROJECT_ID',
  storageBucket: '你的_STORAGE_BUCKET',
  messagingSenderId: '你的_SENDER_ID',
  appId: '你的_APP_ID',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

const UPCOMING_LAWS = [
  { id: 'land-tax-act', name: '土地稅法' },
  { id: 'equalization-act', name: '平均地權條例' },
  { id: 'land-act', name: '土地法' },
  { id: 'civil-code', name: '民法（物權與債編）' },
  { id: 'house-tax-act', name: '房屋稅條例' },
  { id: 'deed-tax-act', name: '契稅條例' },
];

const PRACTICE_QUESTIONS = [
  {
    id: 'q1',
    lawName: '不動產經紀業管理條例',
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
      '依第 21 條規定，經紀業與委託人簽訂委託契約書後，方得刊登廣告及銷售，並應與事實相符且註明經紀業名稱。',
  },
  {
    id: 'q2',
    lawName: '不動產經紀業管理條例',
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
      '依第 19 條第 2 項規定，違反不得收取差價或超收報酬規定者，已收取之差價或其他報酬，應於加計利息後加倍返還支付人。',
  },
  {
    id: 'q3',
    lawName: '不動產經紀業管理條例',
    question:
      '非經紀業而經營仲介或代銷業務者，主管機關應禁止其營業，並處公司負責人、商號負責人或行為人多少罰鍰？',
    options: [
      '新臺幣一萬元以上五萬元以下',
      '新臺幣三萬元以上十五萬元以下',
      '新臺幣十萬元以上三十萬元以下',
      '新臺幣五十萬元以上一百萬元以下',
    ],
    answerIndex: 2,
    explanation:
      '依第 32 條第 1 項規定，非經紀業而經營仲介或代銷業務者，主管機關應禁止其營業，並處新臺幣十萬元以上三十萬元以下罰鍰。',
  },
];

// 地價稅累進級距參數
const LAND_TAX_BRACKETS = [
  { level: 1, maxMul: 5, rate: 0.01, diffFactor: 0 },
  { level: 2, maxMul: 10, rate: 0.015, diffFactor: 0.005 },
  { level: 3, maxMul: 15, rate: 0.025, diffFactor: 0.015 },
  { level: 4, maxMul: 20, rate: 0.035, diffFactor: 0.030 },
  { level: 5, maxMul: 25, rate: 0.045, diffFactor: 0.050 },
  { level: 6, maxMul: 999, rate: 0.055, diffFactor: 0.075 },
];

export default function App() {
  // 自動導向正式網址防呆機制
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

  // 視圖：'hall' | 'library' | 'practice' | 'abacus' | 'notes'
  const [scene, setScene] = useState('hall');

  // 藏經書櫃狀態
  const [selectedChapter, setSelectedChapter] = useState('全部');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeArticleNum, setActiveArticleNum] = useState('第 19 條');

  // Gemini AI 夫子快取與狀態
  const [aiCache, setAiCache] = useState({});
  const [aiLoadingKey, setAiLoadingKey] = useState('');
  const [aiError, setAiError] = useState('');

  // 演武練功場與隨身書笈狀態
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [wrongIds, setWrongIds] = useState([]);
  const [noteText, setNoteText] = useState('');
  const [syncStatus, setSyncStatus] = useState('尚未同步');

  // 算盤帳房六大模組狀態
  const [abacusTab, setAbacusTab] = useState('landTax');
  const [taxableLandValue, setTaxableLandValue] = useState('10000000');
  const [startingUnitValue, setStartingUnitValue] = useState('1000000');

  const [currentLandValue, setCurrentLandValue] = useState('15000000');
  const [prevLandValue, setPrevLandValue] = useState('10000000');
  const [landValueTaxRate, setLandValueTaxRate] = useState('0.2');

  const [deedBaseValue, setDeedBaseValue] = useState('5000000');
  const [deedRate, setDeedRate] = useState('0.06');

  const [salePrice, setSalePrice] = useState('18000000');
  const [buyCost, setBuyCost] = useState('13000000');
  const [transferExpense, setTransferExpense] = useState('800000');
  const [incomeTaxRate, setIncomeTaxRate] = useState('0.35');

  const [houseCurrentValue, setHouseCurrentValue] = useState('2000000');
  const [houseTaxRate, setHouseTaxRate] = useState('0.012');

  const [costNew, setCostNew] = useState('8000000');
  const [elapsedYears, setElapsedYears] = useState('10');
  const [totalLifeYears, setTotalLifeYears] = useState('50');
  const [netIncome, setNetIncome] = useState('600000');
  const [capRate, setCapRate] = useState('0.025');
  const [compPrice, setCompPrice] = useState('12000000');
  const [adjFactor, setAdjFactor] = useState('1.05');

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
      alert(`Google 登入未完成：${err.message}`);
    }
  };

  const handleGoogleLogout = async () => {
    await signOut(auth);
  };

  const chapters = useMemo(() => {
    const set = new Set(BROKER_ACT.articles.map((a) => a.chapter));
    return ['全部', ...Array.from(set)];
  }, []);

  const filteredArticles = useMemo(() => {
    return BROKER_ACT.articles.filter((art) => {
      const matchChapter = selectedChapter === '全部' || art.chapter === selectedChapter;
      const q = searchTerm.trim();
      const matchSearch =
        !q || art.num.includes(q) || art.text.includes(q) || art.chapter.includes(q);
      return matchChapter && matchSearch;
    });
  }, [selectedChapter, searchTerm]);

  const activeArticle = useMemo(() => {
    return (
      BROKER_ACT.articles.find((a) => a.num === activeArticleNum) ||
      filteredArticles[0] ||
      BROKER_ACT.articles[0]
    );
  }, [activeArticleNum, filteredArticles]);

  const handleAskMaster = async (article) => {
    const cacheKey = `${BROKER_ACT.id}_${article.num}`;
    setAiError('');
    if (aiCache[cacheKey]) return;

    setAiLoadingKey(cacheKey);
    try {
      const cacheDocRef = doc(db, 'lawExplanations', cacheKey);
      const cachedSnap = await getDoc(cacheDocRef);
      if (cachedSnap.exists()) {
        setAiCache((prev) => ({ ...prev, [cacheKey]: cachedSnap.data() }));
        setAiLoadingKey('');
        return;
      }

      const generated = await askMasterGemini({
        lawName: BROKER_ACT.name,
        articleNum: article.num,
        articleText: article.text,
      });
      setAiCache((prev) => ({ ...prev, [cacheKey]: generated }));

      if (user) {
        await setDoc(cacheDocRef, {
          lawName: BROKER_ACT.name,
          articleNum: article.num,
          plain: generated.plain,
          caseStudy: generated.caseStudy,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    } catch (err) {
      setAiError(err.message || '夫子目前沉思中，請稍後再試');
    } finally {
      setAiLoadingKey('');
    }
  };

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
    const landTaxAmount = Math.max(
      0,
      Math.round(totalVal * bracket.rate - startVal * bracket.diffFactor)
    );

    const currVal = Math.max(0, Number(currentLandValue) || 0);
    const prevVal = Math.max(0, Number(prevLandValue) || 0);
    const gainAmount = Math.max(0, currVal - prevVal);
    const lvTaxAmount = Math.round(gainAmount * (Number(landValueTaxRate) || 0));

    const deedVal = Math.max(0, Number(deedBaseValue) || 0);
    const deedAmount = Math.round(deedVal * (Number(deedRate) || 0));

    const sPrice = Math.max(0, Number(salePrice) || 0);
    const bCost = Math.max(0, Number(buyCost) || 0);
    const tExp = Math.max(0, Number(transferExpense) || 0);
    const taxableGain = Math.max(0, sPrice - bCost - tExp);
    const houseIncomeTax = Math.round(taxableGain * (Number(incomeTaxRate) || 0));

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

    return {
      multiple: multiple.toFixed(2),
      bracket,
      landTaxAmount,
      gainAmount,
      lvTaxAmount,
      deedAmount,
      taxableGain,
      houseIncomeTax,
      hTaxAmount,
      depreciationRatio: (depreciationRatio * 100).toFixed(1),
      depreciatedValue,
      incomeValue,
      comparedValue,
    };
  }, [
    taxableLandValue,
    startingUnitValue,
    currentLandValue,
    prevLandValue,
    landValueTaxRate,
    deedBaseValue,
    deedRate,
    salePrice,
    buyCost,
    transferExpense,
    incomeTaxRate,
    houseCurrentValue,
    houseTaxRate,
    costNew,
    elapsedYears,
    totalLifeYears,
    netIncome,
    capRate,
    compPrice,
    adjFactor,
  ]);

  const currentCacheKey = activeArticle ? `${BROKER_ACT.id}_${activeArticle.num}` : '';
  const currentAiResult = currentCacheKey ? aiCache[currentCacheKey] : null;
  const isCurrentLoading = aiLoadingKey === currentCacheKey;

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
                全國法規資料庫逐條原文 × Gemini AI 夫子即時解說 × 雲端錯題筆記
              </p>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <div className="hidden md:flex items-center gap-1 rounded-xl bg-amber-900/5 p-1">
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
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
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
              <div className="grid gap-6 md:grid-cols-12 items-center">
                <div className="md:col-span-8 space-y-3">
                  <div className="inline-flex items-center gap-2 rounded-full border border-amber-900/20 bg-white/80 px-3 py-1 text-xs font-bold text-amber-900">
                    <span>🏮 卡通私塾開課啦</span>
                    <span>•</span>
                    <span>首波完整法典：《不動產經紀業管理條例》40 條</span>
                  </div>
                  <h1 className="text-2xl md:text-3xl font-black text-amber-950 leading-snug">
                    歡迎來到青雲私塾，先翻典籍原文、再請夫子白話拆解
                  </h1>
                  <p className="text-sm text-stone-700 leading-relaxed">
                    每一條法文皆嚴格對照全國法規資料庫原文；遇到拗口法條，點一下「請夫子白話解說與案例」，Gemini AI 夫子立刻為你拆解考點與實務情境，並自動快取存進雲端。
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

                <div className="md:col-span-4 flex justify-center">
                  <svg viewBox="0 0 240 180" className="w-full max-w-[260px] drop-shadow">
                    <path
                      d="M15 62 L120 18 L225 62 Z"
                      fill="#2c4c5b"
                      stroke="#1e293b"
                      strokeWidth="3"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M10 64 Q120 52 230 64"
                      fill="none"
                      stroke="#d97706"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                    <rect
                      x="35"
                      y="64"
                      width="170"
                      height="86"
                      rx="8"
                      fill="#fffbeb"
                      stroke="#78350f"
                      strokeWidth="3"
                    />
                    <circle
                      cx="120"
                      cy="96"
                      r="16"
                      fill="#fde68a"
                      stroke="#78350f"
                      strokeWidth="2.5"
                    />
                    <rect
                      x="107"
                      y="75"
                      width="26"
                      height="9"
                      rx="3"
                      fill="#1e3a8a"
                      stroke="#78350f"
                      strokeWidth="2"
                    />
                    <circle cx="115" cy="96" r="2" fill="#1c1917" />
                    <circle cx="125" cy="96" r="2" fill="#1c1917" />
                    <path
                      d="M115 103 Q120 107 125 103"
                      fill="none"
                      stroke="#1c1917"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M100 138 Q120 112 140 138 Z"
                      fill="#0f766e"
                      stroke="#78350f"
                      strokeWidth="2.5"
                    />
                    <rect
                      x="65"
                      y="136"
                      width="110"
                      height="14"
                      rx="4"
                      fill="#b45309"
                      stroke="#78350f"
                      strokeWidth="2.5"
                    />
                    <rect
                      x="98"
                      y="128"
                      width="44"
                      height="9"
                      rx="2"
                      fill="#ffffff"
                      stroke="#78350f"
                      strokeWidth="2"
                    />
                    <rect
                      x="20"
                      y="150"
                      width="200"
                      height="12"
                      rx="6"
                      fill="#d6d3d1"
                      stroke="#57534e"
                      strokeWidth="2"
                    />
                  </svg>
                </div>
              </div>
            </section>

            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  key: 'library',
                  badge: '典籍閣',
                  title: '藏經書櫃（逐條原文 ＋ AI 夫子）',
                  desc: '《不動產經紀業管理條例》全文 40 條收錄，點選任一條文即可請 Gemini AI 夫子生成白話說明與情境案例。',
                  cta: '翻閱法典',
                },
                {
                  key: 'practice',
                  badge: '演武場',
                  title: '演武練功場（實戰題庫 ＋ 雲端錯題）',
                  desc: '隨堂測驗檢核觀念，答錯題目自動記錄至你的個人 Firebase 雲端錯題本。',
                  cta: '開始練功',
                },
                {
                  key: 'abacus',
                  badge: '算盤房',
                  title: '算盤帳房（六大稅費與估價公式）',
                  desc: '涵蓋地價稅、土地增值稅、契稅、房地合一稅、房屋稅 2.0 與不動產估價公式。',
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
            <aside className="lg:col-span-4 space-y-4">
              <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
                    {BROKER_ACT.category}
                  </span>
                  <a
                    href={BROKER_ACT.mojUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:underline"
                  >
                    全國法規資料庫
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <h2 className="text-lg font-black text-stone-900">{BROKER_ACT.name}</h2>
                <p className="text-xs text-stone-600 leading-relaxed">{BROKER_ACT.description}</p>
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="搜尋條號或關鍵字（如：廣告、差價、申報登錄）..."
                    className="w-full rounded-xl border border-stone-300 bg-stone-50 py-2 pl-9 pr-3 text-xs focus:border-amber-700 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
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
                {filteredArticles.map((art) => {
                  const isSelected = activeArticle?.num === art.num;
                  return (
                    <button
                      key={art.num}
                      onClick={() => {
                        setActiveArticleNum(art.num);
                        setAiError('');
                      }}
                      className={`w-full rounded-xl px-3 py-2.5 text-left transition ${
                        isSelected
                          ? 'bg-amber-100/90 border border-amber-800/30 text-amber-950 font-bold'
                          : 'hover:bg-stone-50 text-stone-700'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-extrabold">{art.num}</span>
                        <span className="text-[11px] text-stone-500">{art.chapter}</span>
                      </div>
                      <p className="mt-1 line-clamp-1 text-xs text-stone-600">{art.text}</p>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-dashed border-amber-900/30 bg-amber-50/60 p-4 space-y-2">
                <div className="text-xs font-extrabold text-amber-950">
                  📖 後續逐步建檔之核心法規（依全國法規資料庫）
                </div>
                <div className="space-y-1.5">
                  {UPCOMING_LAWS.map((law) => (
                    <div key={law.id} className="rounded-lg bg-white/80 px-2.5 py-1.5 text-xs">
                      <span className="font-bold text-stone-800">{law.name}</span>
                      <span className="ml-1.5 text-[11px] text-stone-500">（建檔中）</span>
                    </div>
                  ))}
                </div>
              </div>
            </aside>

            <section className="lg:col-span-8 space-y-5">
              {activeArticle && (
                <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-6 shadow-sm space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                    <div>
                      <span className="text-xs font-bold text-amber-800">{activeArticle.chapter}</span>
                      <h3 className="text-xl font-black text-stone-900">
                        {BROKER_ACT.name} {activeArticle.num}
                      </h3>
                    </div>
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-800">
                      全國法規資料庫原文
                    </span>
                  </div>

                  <div className="rounded-xl bg-[#fcfaf5] border border-amber-900/15 p-4">
                    <div className="mb-1.5 text-xs font-bold text-amber-900">【法條原文】</div>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-stone-800">
                      {activeArticle.text}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <p className="text-xs text-stone-500">
