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

  // 1. 地價稅
  const [taxableLandValue, setTaxableLandValue] = useState('10000000');
  const [startingUnitValue, setStartingUnitValue] = useState('1000000');

  // 2. 土地增值稅
  const [currentLandValue, setCurrentLandValue] = useState('15000000');
  const [prevLandValue, setPrevLandValue] = useState('10000000');
  const [landValueTaxRate, setLandValueTaxRate] = useState('0.2');

  // 3. 契稅
  const [deedBaseValue, setDeedBaseValue] = useState('5000000');
  const [deedRate, setDeedRate] = useState('0.06');

  // 4. 房地合一稅（含一般持有級距、5年以下非自願20%、自住滿6年400萬免稅/超過10%）
  const [salePrice, setSalePrice] = useState('18000000');
  const [buyCost, setBuyCost] = useState('12000000');
  const [transferExpense, setTransferExpense] = useState('800000');
  const [incomeTaxMode, setIncomeTaxMode] = useState('0.35');

  // 5. 房屋稅 2.0（含全國單一自住、住家一般/囤房稅 2%~4.8% 級距、非住家營業）
  const [houseCurrentValue, setHouseCurrentValue] = useState('2000000');
  const [houseTaxRate, setHouseTaxRate] = useState('0.032');

  // 6. 不動產估價公式（成本法、收益法、比較法、土地開發分析法）
  const [costNew, setCostNew] = useState('8000000');
  const [elapsedYears, setElapsedYears] = useState('10');
  const [totalLifeYears, setTotalLifeYears] = useState('50');

  const [netIncome, setNetIncome] = useState('600000');
  const [capRate, setCapRate] = useState('0.025');

  const [compPrice, setCompPrice] = useState('12000000');
  const [adjFactor, setAdjFactor] = useState('1.05');

  // 土地開發分析法：V = S ÷ (1 + R) ÷ (1 + i) - (C + M)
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
    // 地價稅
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

    // 土地增值稅
    const currVal = Math.max(0, Number(currentLandValue) || 0);
    const prevVal = Math.max(0, Number(prevLandValue) || 0);
    const gainAmount = Math.max(0, currVal - prevVal);
    const lvTaxAmount = Math.round(gainAmount * (Number(landValueTaxRate) || 0));

    // 契稅
    const deedVal = Math.max(0, Number(deedBaseValue) || 0);
    const deedAmount = Math.round(deedVal * (Number(deedRate) || 0));

    // 房地合一稅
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

    // 房屋稅 2.0
    const hVal = Math.max(0, Number(houseCurrentValue) || 0);
    const hTaxAmount = Math.round(hVal * (Number(houseTaxRate) || 0));

    // 成本法
    const cNew = Math.max(0, Number(costNew) || 0);
    const eYears = Math.max(0, Number(elapsedYears) || 0);
    const tYears = Math.max(1, Number(totalLifeYears) || 1);
    const depreciationRatio = Math.min(1, eYears / tYears);
    const depreciatedValue = Math.round(cNew * (1 - depreciationRatio));

    // 收益法
    const nInc = Math.max(0, Number(netIncome) || 0);
    const cRate = Math.max(0.0001, Number(capRate) || 0.0001);
    const incomeValue = Math.round(nInc / cRate);

    // 比較法
    const cPrice = Math.max(0, Number(compPrice) || 0);
    const aFactor = Math.max(0, Number(adjFactor) || 0);
    const comparedValue = Math.round(cPrice * aFactor);

    // 土地開發分析法：V = S ÷ (1 + R) ÷ (1 + i) - (C + M)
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
      gainAmount,
      lvTaxAmount,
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
    currentLandValue,
    prevLandValue,
    landValueTaxRate,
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
                      想看白話拆解與考題案例？點下方按鈕請 AI 夫子講解（已生成會自動快取）。
                    </p>
                    <button
                      onClick={() => handleAskMaster(activeArticle)}
                      disabled={isCurrentLoading}
                      className="inline-flex items-center gap-2 rounded-xl bg-amber-800 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-amber-900 disabled:opacity-60"
                    >
                      <Sparkles className="h-4 w-4" />
                      {isCurrentLoading
                        ? '夫子正在研讀法條中...'
                        : currentAiResult
                        ? '已生成夫子解說（點此查看）'
                        : '請夫子白話解說與案例'}
                    </button>
                  </div>

                  {aiError && (
                    <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <div>{aiError}</div>
                    </div>
                  )}

                  {currentAiResult && (
                    <div className="grid gap-4 md:grid-cols-2 pt-2">
                      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-950">
                          <BookOpen className="h-4 w-4 text-amber-800" />
                          夫子白話拆解
                        </div>
                        <p className="whitespace-pre-line text-xs leading-relaxed text-stone-800">
                          {currentAiResult.plain}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-4 space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-teal-950">
                          <Award className="h-4 w-4 text-teal-800" />
                          考題與實務情境案例
                        </div>
                        <p className="whitespace-pre-line text-xs leading-relaxed text-stone-800">
                          {currentAiResult.caseStudy}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        )}

        {scene === 'practice' && (
          <div className="space-y-4">
            <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-black text-stone-900">⚔️ 演武練功場（實戰題庫）</h2>
              <p className="text-xs text-stone-600 mt-1">
                作答後立即顯示解析；若答錯，題目 ID 會同步存入你的個人雲端錯題本。
              </p>
            </div>

            {PRACTICE_QUESTIONS.map((q, idx) => {
              const chosen = selectedAnswers[q.id];
              const hasAnswered = chosen !== undefined;
              const isCorrect = chosen === q.answerIndex;

              return (
                <div
                  key={q.id}
                  className="rounded-2xl border-2 border-amber-900/15 bg-white p-5 shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-amber-900">
                      第 {idx + 1} 題 • {q.lawName}
                    </span>
                    {wrongIds.includes(q.id) && (
                      <span className="rounded-full bg-red-100 px-2.5 py-0.5 font-bold text-red-700">
                        錯題本收錄中
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-bold text-stone-900 leading-relaxed">{q.question}</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt, oIdx) => {
                      let style =
                        'border-stone-200 bg-stone-50 text-stone-800 hover:bg-stone-100';
                      if (hasAnswered) {
                        if (oIdx === q.answerIndex) {
                          style = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold';
                        } else if (oIdx === chosen) {
                          style = 'border-red-400 bg-red-50 text-red-800';
                        }
                      }
                      return (
                        <button
                          key={oIdx}
                          onClick={() => handleSelectOption(q, oIdx)}
                          className={`rounded-xl border p-3 text-left text-xs transition ${style}`}
                        >
                          {String.fromCharCode(65 + oIdx)}. {opt}
                        </button>
                      );
                    })}
                  </div>
                  {hasAnswered && (
                    <div className="rounded-xl bg-amber-50/80 border border-amber-900/15 p-3 text-xs text-stone-800">
                      <div className="flex items-center gap-1.5 font-bold mb-1">
                        <CheckCircle2 className="h-4 w-4 text-amber-800" />
                        {isCorrect ? '答對了！' : '再接再厲，看夫子解析：'}
                      </div>
                      <p className="leading-relaxed">{q.explanation}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {scene === 'abacus' && (
          <div className="space-y-5">
            <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-5 shadow-sm space-y-3">
              <h2 className="text-lg font-black text-stone-900">
                🧮 算盤帳房：稅費試算 × 不動產估價公式
              </h2>
              <p className="text-xs text-stone-600">
                涵蓋地價稅、土地增值稅、契稅、房地合一稅、房屋稅 2.0 與不動產估價概要核心公式，方便考前快速驗算。
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {[
                  { id: 'landTax', label: '地價稅' },
                  { id: 'landValueTax', label: '土地增值稅' },
                  { id: 'deedTax', label: '契稅' },
                  { id: 'houseIncomeTax', label: '房地合一稅' },
                  { id: 'houseTax2', label: '房屋稅 2.0' },
                  { id: 'valuation', label: '不動產估價公式' },
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setAbacusTab(item.id)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                      abacusTab === item.id
                        ? 'bg-amber-800 text-white shadow-sm'
                        : 'bg-amber-50 text-amber-950 border border-amber-900/15 hover:bg-amber-100'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {abacusTab === 'landTax' && (
              <div className="max-w-2xl rounded-2xl border-2 border-amber-900/15 bg-white p-6 shadow-sm space-y-4">
                <h3 className="text-base font-black text-stone-900">地價稅累進試算</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      課稅地價總額（元）
                    </label>
                    <input
                      type="number"
                      value={taxableLandValue}
                      onChange={(e) => setTaxableLandValue(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      累進起點地價（元）
                    </label>
                    <input
                      type="number"
                      value={startingUnitValue}
                      onChange={(e) => setStartingUnitValue(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div className="rounded-2xl bg-[#fbf6ea] border border-amber-900/20 p-4 space-y-1.5 text-sm">
                  <div>
                    超過累進起點地價倍數：<strong>{abacusCalc.multiple} 倍</strong>
                  </div>
                  <div>
                    適用級距：
                    <strong>
                      第 {abacusCalc.bracket.level} 級（稅率 {(abacusCalc.bracket.rate * 100).toFixed(1)}%）
                    </strong>
                  </div>
                  <div className="text-base font-black text-amber-950 pt-1">
                    試算應納地價稅：約 NT$ {abacusCalc.landTaxAmount.toLocaleString()} 元
                  </div>
                </div>
              </div>
            )}

            {abacusTab === 'landValueTax' && (
              <div className="max-w-2xl rounded-2xl border-2 border-amber-900/15 bg-white p-6 shadow-sm space-y-4">
                <h3 className="text-base font-black text-stone-900">土地增值稅試算</h3>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      申報移轉現值（元）
                    </label>
                    <input
                      type="number"
                      value={currentLandValue}
                      onChange={(e) => setCurrentLandValue(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      前次移轉現值／原規定地價（元）
                    </label>
                    <input
                      type="number"
                      value={prevLandValue}
                      onChange={(e) => setPrevLandValue(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      適用稅率級距
                    </label>
                    <select
                      value={landValueTaxRate}
                      onChange={(e) => setLandValueTaxRate(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="0.1">自用住宅用地（10%）</option>
                      <option value="0.2">一般用地第 1 級（20%）</option>
                      <option value="0.3">一般用地第 2 級（30%）</option>
                      <option value="0.4">一般用地第 3 級（40%）</option>
                    </select>
                  </div>
                </div>
                <div className="rounded-2xl bg-[#fbf6ea] border border-amber-900/20 p-4 space-y-1.5 text-sm">
                  <div>
                    土地漲價總數額：<strong>NT$ {abacusCalc.gainAmount.toLocaleString()} 元</strong>
                  </div>
                  <div className="text-base font-black text-amber-950 pt-1">
                    試算土地增值稅：約 NT$ {abacusCalc.lvTaxAmount.toLocaleString()} 元
                  </div>
                </div>
              </div>
            )}

            {abacusTab === 'deedTax' && (
              <div className="max-w-2xl rounded-2xl border-2 border-amber-900/15 bg-white p-6 shadow-sm space-y-4">
                <h3 className="text-base font-black text-stone-900">契稅試算（契價 × 契稅稅率）</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">契價（元）</label>
                    <input
                      type="number"
                      value={deedBaseValue}
                      onChange={(e) => setDeedBaseValue(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      移轉種類與稅率
                    </label>
                    <select
                      value={deedRate}
                      onChange={(e) => setDeedRate(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="0.06">買賣／贈與（6%）</option>
                      <option value="0.04">典權（4%）</option>
                      <option value="0.02">交換／分割／占有（2%）</option>
                    </select>
                  </div>
                </div>
                <div className="rounded-2xl bg-[#fbf6ea] border border-amber-900/20 p-4 text-base font-black text-amber-950">
                  試算應納契稅：NT$ {abacusCalc.deedAmount.toLocaleString()} 元
                </div>
              </div>
            )}

            {abacusTab === 'houseIncomeTax' && (
              <div className="max-w-2xl rounded-2xl border-2 border-amber-900/15 bg-white p-6 shadow-sm space-y-4">
                <h3 className="text-base font-black text-stone-900">房地合一稅試算</h3>
                <p className="text-xs text-stone-500">
                  公式概念：課稅所得 ＝ 成交價額 － 取得成本 － 必要移轉費用
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      成交價額（元）
                    </label>
                    <input
                      type="number"
                      value={salePrice}
                      onChange={(e) => setSalePrice(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      取得成本（元）
                    </label>
                    <input
                      type="number"
                      value={buyCost}
                      onChange={(e) => setBuyCost(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      必要移轉費用（元）
                    </label>
                    <input
                      type="number"
                      value={transferExpense}
                      onChange={(e) => setTransferExpense(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      持有期間與特殊稅率情境
                    </label>
                    <select
                      value={incomeTaxMode}
                      onChange={(e) => setIncomeTaxMode(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="0.45">持有 2 年以內（45%）</option>
                      <option value="0.35">超過 2 年未逾 5 年（35%）</option>
                      <option value="0.2">超過 5 年未逾 10 年（20%）</option>
                      <option value="0.15">超過 10 年（15%）</option>
                      <option value="0.20">特殊：5 年以下非自願因素（20%）</option>
                      <option value="self6y">特殊：自住滿 6 年 400 萬免稅（超過 10%）</option>
                    </select>
                  </div>
                </div>
                <div className="rounded-2xl bg-[#fbf6ea] border border-amber-900/20 p-4 space-y-1.5 text-sm">
                  <div>
                    試算課稅所得：<strong>NT$ {abacusCalc.taxableGain.toLocaleString()} 元</strong>
                  </div>
                  <div className="text-xs text-stone-600">{abacusCalc.taxNote}</div>
                  <div className="text-base font-black text-amber-950 pt-1">
                    試算應納房地合一稅：NT$ {abacusCalc.houseIncomeTax.toLocaleString()} 元
                  </div>
                </div>
              </div>
            )}

            {abacusTab === 'houseTax2' && (
              <div className="max-w-2xl rounded-2xl border-2 border-amber-900/15 bg-white p-6 shadow-sm space-y-4">
                <h3 className="text-base font-black text-stone-900">房屋稅 2.0 試算</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      房屋現值（元）
                    </label>
                    <input
                      type="number"
                      value={houseCurrentValue}
                      onChange={(e) => setHouseCurrentValue(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      房屋稅 2.0 稅率級距
                    </label>
                    <select
                      value={houseTaxRate}
                      onChange={(e) => setHouseTaxRate(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="0.01">住家用：全國單一自住參考（1.0%）</option>
                      <option value="0.012">住家用：一般自住／公益出租／社宅（1.2%）</option>
                      <option value="0.015">住家用：出租申報達租金標準起跳（1.5%）</option>
                      <option value="0.02">囤房稅 2.0：非自住住家用下限（2.0%）</option>
                      <option value="0.024">囤房稅 2.0：非自住／出租上限參考（2.4%）</option>
                      <option value="0.032">囤房稅 2.0：多戶非自住差別稅率參考（3.2%）</option>
                      <option value="0.038">囤房稅 2.0：多戶非自住差別稅率參考（3.8%）</option>
                      <option value="0.042">囤房稅 2.0：多戶非自住差別稅率參考（4.2%）</option>
                      <option value="0.048">囤房稅 2.0：非自住住家用法定上限（4.8%）</option>
                      <option value="0.03">非住家用：營業／私人醫院診所（3.0%）</option>
                    </select>
                  </div>
                </div>
                <div className="rounded-2xl bg-[#fbf6ea] border border-amber-900/20 p-4 text-base font-black text-amber-950">
                  試算應納房屋稅：NT$ {abacusCalc.hTaxAmount.toLocaleString()} 元
                </div>
              </div>
            )}

            {abacusTab === 'valuation' && (
              <div className="grid gap-5 md:grid-cols-2">
                <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-5 shadow-sm space-y-3">
                  <h3 className="text-sm font-black text-amber-950">成本法（直線折舊現值）</h3>
                  <p className="text-[11px] text-stone-500">
                    公式：建物現值 ＝ 重建成本 × (1 － 經過年數 ÷ 耐用年數)
                  </p>
                  <input
                    type="number"
                    value={costNew}
                    onChange={(e) => setCostNew(e.target.value)}
                    placeholder="重建成本"
                    className="w-full rounded-xl border border-stone-300 px-3 py-1.5 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      value={elapsedYears}
                      onChange={(e) => setElapsedYears(e.target.value)}
                      placeholder="經過年數"
                      className="w-full rounded-xl border border-stone-300 px-3 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      value={totalLifeYears}
                      onChange={(e) => setTotalLifeYears(e.target.value)}
                      placeholder="耐用年數"
                      className="w-full rounded-xl border border-stone-300 px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div className="rounded-xl bg-[#fbf6ea] p-3 text-xs space-y-1">
                    <div>
                      累計折舊率：<strong>{abacusCalc.depreciationRatio}%</strong>
                    </div>
                    <div className="font-black text-amber-950">
                      建物現值：NT$ {abacusCalc.depreciatedValue.toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-5 shadow-sm space-y-3">
                  <h3 className="text-sm font-black text-amber-950">收益法（收益資本化）</h3>
                  <p className="text-[11px] text-stone-500">公式：收益價格 ＝ 淨收益 ÷ 收益資本化率</p>
                  <input
                    type="number"
                    value={netIncome}
                    onChange={(e) => setNetIncome(e.target.value)}
                    placeholder="淨收益（元）"
                    className="w-full rounded-xl border border-stone-300 px-3 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    step="0.001"
                    value={capRate}
                    onChange={(e) => setCapRate(e.target.value)}
                    placeholder="資本化率（如 0.025）"
                    className="w-full rounded-xl border border-stone-300 px-3 py-1.5 text-xs"
                  />
                  <div className="rounded-xl bg-[#fbf6ea] p-3 text-xs">
                    <div className="font-black text-amber-950">
                      收益價格：NT$ {abacusCalc.incomeValue.toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-5 shadow-sm space-y-3">
                  <h3 className="text-sm font-black text-amber-950">比較法（綜合調整試算）</h3>
                  <p className="text-[11px] text-stone-500">
                    公式：試算價格 ＝ 比較標的價格 × 綜合調整率
                  </p>
                  <input
                    type="number"
                    value={compPrice}
                    onChange={(e) => setCompPrice(e.target.value)}
                    placeholder="比較標的價格（元）"
                    className="w-full rounded-xl border border-stone-300 px-3 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={adjFactor}
                    onChange={(e) => setAdjFactor(e.target.value)}
                    placeholder="綜合調整率（如 1.05）"
                    className="w-full rounded-xl border border-stone-300 px-3 py-1.5 text-xs"
                  />
                  <div className="rounded-xl bg-[#fbf6ea] p-3 text-xs">
                    <div className="font-black text-amber-950">
                      試算價格：NT$ {abacusCalc.comparedValue.toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-5 shadow-sm space-y-3">
                  <h3 className="text-sm font-black text-amber-950">
                    土地開發分析法（估價技術規則 §70）
                  </h3>
                  <p className="text-[11px] text-stone-500">
                    公式：V ＝ S ÷ (1 ＋ R) ÷ (1 ＋ i) － (C ＋ M)
                  </p>
                  <input
                    type="number"
                    value={devTotalSales}
                    onChange={(e) => setDevTotalSales(e.target.value)}
                    placeholder="預期總銷售金額 S（元）"
                    className="w-full rounded-xl border border-stone-300 px-3 py-1.5 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      value={devDirectCost}
                      onChange={(e) => setDevDirectCost(e.target.value)}
                      placeholder="直接成本 C"
                      className="w-full rounded-xl border border-stone-300 px-3 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      value={devIndirectCost}
                      onChange={(e) => setDevIndirectCost(e.target.value)}
                      placeholder="間接成本 M"
                      className="w-full rounded-xl border border-stone-300 px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step="0.005"
                      value={devInterestRate}
                      onChange={(e) => setDevInterestRate(e.target.value)}
                      placeholder="資本利息利率 i（如 0.04）"
                      className="w-full rounded-xl border border-stone-300 px-3 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      step="0.01"
                      value={devProfitRate}
                      onChange={(e) => setDevProfitRate(e.target.value)}
                      placeholder="利潤率 R（如 0.15）"
                      className="w-full rounded-xl border border-stone-300 px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div className="rounded-xl bg-[#fbf6ea] p-3 text-xs">
                    <div className="font-black text-amber-950">
                      土地開發分析價格 V：NT$ {abacusCalc.landDevValue.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {scene === 'notes' && (
          <div className="max-w-3xl rounded-2xl border-2 border-amber-900/15 bg-white p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-amber-800" />
                <h2 className="text-lg font-black text-stone-900">隨身書笈（個人考前筆記）</h2>
              </div>
              <span className="text-xs font-semibold text-stone-500">{syncStatus}</span>
            </div>

            <textarea
              rows={8}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="在這裡寫下你的法條口訣、易錯陷阱或考前重點..."
              className="w-full rounded-xl border border-stone-300 bg-stone-50 p-3.5 text-sm leading-relaxed focus:border-amber-700 focus:bg-white focus:outline-none"
            />

            <div className="flex justify-end">
              <button
                onClick={() => saveUserCloudData(noteText, wrongIds)}
                className="rounded-xl bg-amber-800 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-amber-900"
              >
                儲存筆記至雲端
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
