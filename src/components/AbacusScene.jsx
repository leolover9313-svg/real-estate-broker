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
import { PRACTICE_QUESTIONS } from '../data/questions/index.js';
import { askMasterGemini } from '../services/geminiService.js';
import {
  CORE_SUBJECTS,
  EXAM_SUBJECTS,
  isCorrectOption,
  getDisplayArticleCount,
  buildNormalizedLawLibrary,
  parseSmartLawBlocks,
  pickRealPastExamQuiz,
} from './utils/lawLibrary.js';
import AbacusScene from './components/AbacusScene.jsx';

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

const normalizedLawLibrary = buildNormalizedLawLibrary();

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
  const [activeHallSubject, setActiveHallSubject] = useState('土地法及相關稅法概要');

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
    const pool = PRACTICE_QUESTIONS.filter((q) => {
      const matchSubject =
        selectedSubject === '全部考科' || q.subject === selectedSubject;
      const matchWrong = !onlyWrongMode || wrongIds.includes(q.id);
      return matchSubject && matchWrong;
    });
    const ids = pool.map((q) => q.id);
    for (let i = ids.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setShuffledOrder(ids);
  };

  const visibleQuestions = useMemo(() => {
    const baseList = PRACTICE_QUESTIONS.filter((q) => {
      const matchSubject =
        selectedSubject === '全部考科' || q.subject === selectedSubject;
      const matchWrong = !onlyWrongMode || wrongIds.includes(q.id);
      return matchSubject && matchWrong;
    });

    if (shuffledOrder.length > 0) {
      const orderMap = new Map(shuffledOrder.map((id, idx) => [id, idx]));
      return [...baseList].sort((a, b) => {
        const ia = orderMap.has(a.id) ? orderMap.get(a.id) : 99999;
        const ib = orderMap.has(b.id) ? orderMap.get(b.id) : 99999;
        return ia - ib;
      });
    }

    return baseList;
  }, [selectedSubject, onlyWrongMode, wrongIds, shuffledOrder]);

  const handleSelectOption = async (question, optIdx) => {
    setSelectedAnswers((prev) => ({ ...prev, [question.id]: optIdx }));
    const correct = isCorrectOption(question, optIdx);
    const nextWrong = correct
      ? wrongIds.filter((id) => id !== question.id)
      : Array.from(new Set([...wrongIds, question.id]));
    setWrongIds(nextWrong);
    if (user) {
      await saveUserCloudData(noteText, nextWrong);
    }
  };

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
                  title: `演武練功場（分科考古題 ＋ 隨機洗牌 ＋ 雲端錯題，已收錄 ${PRACTICE_QUESTIONS.length} 題）`,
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
                              const isCorrect = isCorrectOption(activeDrawnQuiz, idx);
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
                    目前顯示 {visibleQuestions.length} 題（總收錄 {PRACTICE_QUESTIONS.length} 題）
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
                    onClick={() => {
                      setSelectedSubject(subj);
                      setShuffledOrder([]);
                    }}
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
                      const isRight = isCorrectOption(q, idx);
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
          <AbacusScene
            abacusTab={abacusTab}
            setAbacusTab={setAbacusTab}
            landTaxMode={landTaxMode}
            setLandTaxMode={setLandTaxMode}
            taxableLandValue={taxableLandValue}
            setTaxableLandValue={setTaxableLandValue}
            startingUnitValue={startingUnitValue}
            setStartingUnitValue={setStartingUnitValue}
            currentLandValue={currentLandValue}
            setCurrentLandValue={setCurrentLandValue}
            prevLandValue={prevLandValue}
            setPrevLandValue={setPrevLandValue}
            landValueTaxMode={landValueTaxMode}
            setLandValueTaxMode={setLandValueTaxMode}
            longHoldReduction={longHoldReduction}
            setLongHoldReduction={setLongHoldReduction}
            deedBaseValue={deedBaseValue}
            setDeedBaseValue={setDeedBaseValue}
            deedRate={deedRate}
            setDeedRate={setDeedRate}
            salePrice={salePrice}
            setSalePrice={setSalePrice}
            buyCost={buyCost}
            setBuyCost={setBuyCost}
            transferExpense={transferExpense}
            setTransferExpense={setTransferExpense}
            incomeTaxMode={incomeTaxMode}
            setIncomeTaxMode={setIncomeTaxMode}
            houseCurrentValue={houseCurrentValue}
            setHouseCurrentValue={setHouseCurrentValue}
            houseTaxRate={houseTaxRate}
            setHouseTaxRate={setHouseTaxRate}
            costNew={costNew}
            setCostNew={setCostNew}
            elapsedYears={elapsedYears}
            setElapsedYears={setElapsedYears}
            totalLifeYears={totalLifeYears}
            setTotalLifeYears={setTotalLifeYears}
            netIncome={netIncome}
            setNetIncome={setNetIncome}
            capRate={capRate}
            setCapRate={setCapRate}
            compPrice={compPrice}
            setCompPrice={setCompPrice}
            adjFactor={adjFactor}
            setAdjFactor={setAdjFactor}
            devTotalSales={devTotalSales}
            setDevTotalSales={setDevTotalSales}
            devDirectCost={devDirectCost}
            setDevDirectCost={setDevDirectCost}
            devIndirectCost={devIndirectCost}
            setDevIndirectCost={setDevIndirectCost}
            devInterestRate={devInterestRate}
            setDevInterestRate={setDevInterestRate}
            devProfitRate={devProfitRate}
            setDevProfitRate={setDevProfitRate}
          />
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
