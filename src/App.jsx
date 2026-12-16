import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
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
  Flame,
  Menu,
  X,
} from 'lucide-react';
import { askMasterGemini } from '../services/geminiService.js';
import {
  CORE_SUBJECTS,
  isCorrectOption,
  getDisplayArticleCount,
  buildNormalizedLawLibrary,
  pickRealPastExamQuiz,
} from './utils/lawLibrary.js';
import HallScene from './components/HallScene.jsx';
import LibraryScene from './components/LibraryScene.jsx';
import PracticeScene from './components/PracticeScene.jsx';
import EssayScene from './components/EssayScene.jsx';
import WrongBookScene from './components/WrongBookScene.jsx';
import AbacusScene from './components/AbacusScene.jsx';
import NotesScene from './components/NotesScene.jsx';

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
googleProvider.setCustomParameters({ prompt: 'select_account' });

const normalizedLawLibrary = buildNormalizedLawLibrary();

const DEFAULT_NOTEBOOKS = [
  { id: 'nb-land', title: '土地法及相關稅法概要', subject: '土地法及相關稅法概要', content: '' },
  { id: 'nb-civil', title: '民法概要', subject: '民法概要', content: '' },
  { id: 'nb-broker', title: '不動產經紀相關法規概要', subject: '不動產經紀相關法規概要', content: '' },
  { id: 'nb-appraisal', title: '不動產估價概要', subject: '不動產估價概要', content: '' },
];

function isInAppWebView() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Line\/|FBAN|FBAV|Instagram|MicroMessenger|wv\b|WebView/i.test(ua);
}

function normalizeWrongRecords(rawWrongIds, rawWrongRecords) {
  const map = {};
  if (rawWrongRecords && typeof rawWrongRecords === 'object') {
    Object.entries(rawWrongRecords).forEach(([id, val]) => {
      if (val && typeof val === 'object') {
        map[id] = { streak: Number(val.streak) || 0 };
      }
    });
  }
  if (Array.isArray(rawWrongIds)) {
    rawWrongIds.forEach((id) => {
      if (id && !map[id]) {
        map[id] = { streak: 0 };
      }
    });
  }
  return map;
}

export default function App() {
  useEffect(() => {
    document.title = '菜鳥私塾．不動產經紀人練功房';
    const prodHost = 'real-estate-broker-swart.vercel.app';
    const { hostname, pathname, search, hash } = window.location;
    const isLocal = hostname === 'localhost' || hostname === '127.0.0.1';
    if (!isLocal && hostname !== prodHost && hostname.endsWith('.vercel.app')) {
      window.location.replace(`https://${prodHost}${pathname}${search}${hash}`);
    }
  }, []);

  useEffect(() => {
    setPersistence(auth, browserLocalPersistence).catch(() => {
      setPersistence(auth, browserSessionPersistence).catch(() => {});
    });
  }, []);

  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginBusy, setLoginBusy] = useState(false);
  const [inAppBrowser] = useState(() => isInAppWebView());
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

  const [selectedSubject, setSelectedSubject] = useState('土地法及相關稅法概要');
  const [onlyWrongMode, setOnlyWrongMode] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [wrongRecords, setWrongRecords] = useState({});
  const [notebooks, setNotebooks] = useState(DEFAULT_NOTEBOOKS);
  const [activeNotebookId, setActiveNotebookId] = useState(DEFAULT_NOTEBOOKS[0].id);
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

  const activeNotebook = useMemo(() => {
    return notebooks.find((nb) => nb.id === activeNotebookId) || notebooks[0];
  }, [notebooks, activeNotebookId]);

  const noteText = activeNotebook?.content || '';

  const setNoteText = (nextContent) => {
    setNotebooks((prev) =>
      prev.map((nb) =>
        nb.id === activeNotebook?.id ? { ...nb, content: nextContent } : nb
      )
    );
  };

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
      setLoginBusy(false);
      if (currentUser) {
        await loadUserCloudData(currentUser.uid);
      } else {
        setNotebooks(DEFAULT_NOTEBOOKS);
        setActiveNotebookId(DEFAULT_NOTEBOOKS[0].id);
        setWrongRecords({});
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
        const normalizedWrong = normalizeWrongRecords(data.wrongIds, data.wrongRecords);
        setWrongRecords(normalizedWrong);

        if (Array.isArray(data.notebooks) && data.notebooks.length > 0) {
          setNotebooks(data.notebooks);
          setActiveNotebookId(data.activeNotebookId || data.notebooks[0].id);
        } else if (typeof data.note === 'string') {
          const migrated = DEFAULT_NOTEBOOKS.map((nb, i) =>
            i === 0 ? { ...nb, content: data.note } : nb
          );
          setNotebooks(migrated);
          setActiveNotebookId(migrated[0].id);
        }
      }
      setSyncStatus('已同步至個人 Firebase 雲端');
    } catch (err) {
      console.error(err);
      setSyncStatus('雲端同步失敗（請確認 Firestore 規則）');
    }
  };

  const saveUserCloudData = async (
    nextNotebooks = notebooks,
    nextWrongRecords = wrongRecords,
    nextActiveId = activeNotebook?.id || DEFAULT_NOTEBOOKS[0].id
  ) => {
    const currentNb =
      nextNotebooks.find((n) => n.id === nextActiveId) || nextNotebooks[0];
    const wrongIdsArr = Object.keys(nextWrongRecords);

    if (!user) {
      setSyncStatus('已更新本機暫存（登入後可同步至雲端）');
      return;
    }
    try {
      setSyncStatus('儲存至雲端中...');
      await setDoc(
        doc(db, 'users', user.uid),
        {
          note: currentNb?.content || '',
          notebooks: nextNotebooks,
          activeNotebookId: nextActiveId,
          wrongIds: wrongIdsArr,
          wrongRecords: nextWrongRecords,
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

  const handleManualSave = async (nextNote, nextWrong) => {
    if (!user) {
      alert('請先點擊右上角「登入」再儲存！');
      return;
    }
    await saveUserCloudData(notebooks, nextWrong || wrongRecords, activeNotebook?.id);
  };

  const handleQuickSaveNote = async (snippet, meta = {}) => {
    const targetNb =
      (meta.subject && notebooks.find((n) => n.subject === meta.subject)) ||
      activeNotebook ||
      notebooks[0];

    const updatedNotebooks = notebooks.map((nb) => {
      if (nb.id !== targetNb?.id) return nb;
      const prev = nb.content ? `${nb.content}\n\n` : '';
      return {
        ...nb,
        content: `${prev}${snippet}`,
      };
    });
    setNotebooks(updatedNotebooks);
    await saveUserCloudData(updatedNotebooks, wrongRecords, targetNb?.id);
  };

  const handleCreateNotebook = async ({ title, subject }) => {
    const newId = `nb-${Date.now()}`;
    const created = { id: newId, title, subject, content: '' };
    const nextList = [created, ...notebooks];
    setNotebooks(nextList);
    setActiveNotebookId(newId);
    await saveUserCloudData(nextList, wrongRecords, newId);
  };

  const handleDeleteNotebook = async (targetId) => {
    if (notebooks.length <= 1) return;
    const filtered = notebooks.filter((n) => n.id !== targetId);
    const nextActive =
      activeNotebookId === targetId ? filtered[0].id : activeNotebookId;
    setNotebooks(filtered);
    setActiveNotebookId(nextActive);
    await saveUserCloudData(filtered, wrongRecords, nextActive);
  };

  const copyCurrentUrlGuide = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard?.writeText(url);
      alert(
        `已複製網址：\n${url}\n\n請貼到手機 Chrome 或 Safari 瀏覽器開啟並完成 Google 登入。`
      );
    } catch {
      alert(
        `請手動複製此網址到手機 Chrome 或 Safari 開啟：\n${url}`
      );
    }
  };

  const handleGoogleLogin = async () => {
    if (inAppBrowser) {
      const proceed = window.confirm(
        '偵測到你目前使用的是 App 內建瀏覽器，Google 登入選完帳號後容易卡住。\n\n建議改用手機 Chrome 或 Safari 開啟（按「確定」可複製網址）。仍要嘗試在目前視窗登入請按「取消」。'
      );
      if (proceed) {
        await copyCurrentUrlGuide();
        return;
      }
    }

    setLoginBusy(true);
    let timeoutId = null;
    try {
      await setPersistence(auth, browserLocalPersistence).catch(() => {});
      const popupPromise = signInWithPopup(auth, googleProvider);
      const timeoutPromise = new Promise((_, reject) => {
        timeoutId = setTimeout(() => {
          reject(
            new Error(
              '登入視窗回應逾時。若你已選完帳號仍卡住，請改用手機 Chrome 或 Safari 開啟本網址登入。'
            )
          );
        }, 25000);
      });
      await Promise.race([popupPromise, timeoutPromise]);
    } catch (err) {
      if (err?.code === 'auth/popup-closed-by-user') {
        return;
      }
      if (err?.code === 'auth/popup-blocked') {
        alert(
          '瀏覽器已阻擋登入彈窗。請在設定中允許彈窗，或改用手機 Chrome / Safari 開啟本網址。'
        );
        return;
      }
      alert(`Google 登入未完成：${err?.message || '請改用外部瀏覽器再試一次'}`);
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      setLoginBusy(false);
    }
  };

  const handleGoogleLogout = async () => {
    await signOut(auth);
  };

  const handleAskMaster = async (lawObj, article, forceRefresh = false) => {
    if (!article) return;
    const targetLaw = lawObj || defaultLaw;
    const cacheKey = `${targetLaw.id}_${article.num}`;
    setAiError('');

    const nextSeed = (drawSeedByKey[cacheKey] || 0) + 1;
    setDrawSeedByKey((prev) => ({ ...prev, [cacheKey]: nextSeed }));
    const realQ = pickRealPastExamQuiz({
      lawName: targetLaw.name,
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
        lawName: targetLaw.name,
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

  const handleRedrawInstantQuiz = (cacheKey, lawObj, article) => {
    if (!cacheKey || !article) return;
    const targetLaw = lawObj || defaultLaw;
    const prevSeed = drawSeedByKey[cacheKey] || 0;
    const nextSeed = prevSeed + 1;
    setDrawSeedByKey((prev) => ({ ...prev, [cacheKey]: nextSeed }));
    const nextQ = pickRealPastExamQuiz({
      lawName: targetLaw.name,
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

  const handleRecordWrongQuestion = async (questionId) => {
    if (!questionId) return;
    const nextWrong = {
      ...wrongRecords,
      [questionId]: { streak: 0 },
    };
    setWrongRecords(nextWrong);
    await saveUserCloudData(notebooks, nextWrong, activeNotebook?.id);
  };

  const handleRemoveWrongQuestion = async (questionId) => {
    if (!questionId) return;
    const nextWrong = { ...wrongRecords };
    delete nextWrong[questionId];
    setWrongRecords(nextWrong);
    await saveUserCloudData(notebooks, nextWrong, activeNotebook?.id);
  };

  const handleSelectOption = async (question, optIdx) => {
    setSelectedAnswers((prev) => ({ ...prev, [question.id]: optIdx }));
    const correct = isCorrectOption(question, optIdx);
    const existing = wrongRecords[question.id];
    const nextWrong = { ...wrongRecords };

    if (correct) {
      if (existing) {
        const nextStreak = (existing.streak || 0) + 1;
        if (nextStreak >= 3) {
          delete nextWrong[question.id];
        } else {
          nextWrong[question.id] = { streak: nextStreak };
        }
      }
    } else {
      nextWrong[question.id] = { streak: 0 };
    }

    setWrongRecords(nextWrong);
    await saveUserCloudData(notebooks, nextWrong, activeNotebook?.id);
  };

  const wrongCount = Object.keys(wrongRecords).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#fbf6ea] text-stone-800">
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
                  <span className="text-base font-black text-amber-950">菜鳥私塾．園區導覽</span>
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
                <div className="text-[11px] font-extrabold text-amber-800">練功園區殿堂</div>
                {[
                  { key: 'hall', label: '🏮 私塾園區地圖' },
                  { key: 'library', label: '📚 藏經閣' },
                  { key: 'practice', label: '⚔️ 演武練功場' },
                  { key: 'essay', label: '✍️ 翰林申論閣' },
                  { key: 'wrongbook', label: `🔥 雪恥試煉場（錯題 ${wrongCount}）` },
                  { key: 'abacus', label: '🧮 神算錢莊' },
                  { key: 'notes', label: '📜 隨身秘笈' },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => navigateScene(item.key)}
                    className={`min-h-[40px] w-full rounded-xl px-3.5 py-2 text-left text-xs font-extrabold transition ${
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
                      className="min-h-[40px] flex w-full items-center justify-between rounded-xl border border-amber-900/10 bg-white px-3 py-2 text-left text-xs hover:border-amber-700 hover:bg-amber-50"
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

      <header className="sticky top-0 z-40 border-b-2 border-amber-900/20 bg-[#f5ebd6]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-3 sm:px-4 py-2.5 sm:py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="開啟園區導覽選單"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-amber-900/25 bg-white text-amber-950 shadow-sm hover:bg-amber-50"
              >
                <Menu className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => navigateScene('hall')}
                className="flex items-center gap-2.5 text-left min-w-0"
              >
                <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-amber-900 bg-amber-500 text-white shadow-sm">
                  <Scale className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm sm:text-lg font-extrabold text-amber-950">
                      菜鳥私塾．不動產經紀人練功房
                    </span>
                    <span className="hidden md:inline-block rounded-full bg-amber-900/10 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                      立體園區版
                    </span>
                  </div>
                  <p className="hidden sm:block truncate text-xs text-stone-600">
                    全國法規資料庫逐條原文 × 隔壁專業房仲夫子解說 × 雲端錯題筆記
                  </p>
                </div>
              </button>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => navigateScene('wrongbook')}
                title="點擊進入雪恥試煉場（錯題本）"
                className="pointer-events-auto min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-orange-400 bg-orange-50 px-2.5 py-1.5 text-xs font-extrabold text-orange-800 hover:bg-orange-100 active:scale-[0.98] transition cursor-pointer"
              >
                <Flame className="h-3.5 w-3.5" />
                錯題：{wrongCount}
              </button>

              {authLoading ? (
                <span className="text-xs text-stone-500">驗證中...</span>
              ) : user ? (
                <div className="flex items-center gap-1.5">
                  <span className="hidden sm:inline-block max-w-[110px] truncate rounded-xl border border-amber-900/20 bg-white px-2.5 py-1.5 text-xs font-bold text-amber-950">
                    {user.displayName || user.email}
                  </span>
                  <button
                    type="button"
                    onClick={handleGoogleLogout}
                    className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">登出</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={loginBusy}
                  className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-amber-800 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-amber-900 disabled:opacity-60"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>{loginBusy ? '登入中...' : '登入'}</span>
                </button>
              )}
            </div>
          </div>

          <nav className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {[
              { key: 'hall', label: '私塾園區' },
              { key: 'library', label: '藏經閣' },
              { key: 'practice', label: '演武練功場' },
              { key: 'essay', label: '翰林申論閣' },
              { key: 'wrongbook', label: `雪恥試煉場(${wrongCount})` },
              { key: 'abacus', label: '神算錢莊' },
              { key: 'notes', label: '隨身秘笈' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => navigateScene(tab.key)}
                className={`min-h-[36px] shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  scene === tab.key
                    ? 'bg-amber-800 text-amber-50 shadow-sm'
                    : 'bg-white/70 text-amber-950/85 hover:bg-amber-900/10'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl px-3 sm:px-4 py-5 sm:py-6">
        {scene === 'hall' && (
          <HallScene
            normalizedLawLibrary={normalizedLawLibrary}
            lawsGroupedBySubject={lawsGroupedBySubject}
            activeHallSubject={activeHallSubject}
            setActiveHallSubject={setActiveHallSubject}
            defaultLawId={defaultLaw.id}
            syncStatus={syncStatus}
            wrongCount={wrongCount}
            onOpenLawDirectly={openLawDirectly}
            onNavigateScene={navigateScene}
            onOpenDrawer={() => setDrawerOpen(true)}
            onGoToAppraisal={() => {
              setAbacusTab('appraisal');
              navigateScene('abacus');
            }}
          />
        )}

        {scene === 'library' && (
          <LibraryScene
            normalizedLawLibrary={normalizedLawLibrary}
            defaultLaw={defaultLaw}
            selectedLawId={selectedLawId}
            setSelectedLawId={setSelectedLawId}
            selectedChapter={selectedChapter}
            setSelectedChapter={setSelectedChapter}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            activeArticleNum={activeArticleNum}
            setActiveArticleNum={setActiveArticleNum}
            aiCache={aiCache}
            aiLoadingKey={aiLoadingKey}
            aiError={aiError}
            setAiError={setAiError}
            drawnQuizByKey={drawnQuizByKey}
            setDrawnQuizByKey={setDrawnQuizByKey}
            drawnAnswerByKey={drawnAnswerByKey}
            setDrawnAnswerByKey={setDrawnAnswerByKey}
            onAskMaster={handleAskMaster}
            onRedrawInstantQuiz={handleRedrawInstantQuiz}
            onQuickSaveNote={handleQuickSaveNote}
            onRecordWrongQuestion={handleRecordWrongQuestion}
          />
        )}

        {scene === 'practice' && (
          <PracticeScene
            selectedSubject={selectedSubject}
            setSelectedSubject={setSelectedSubject}
            onlyWrongMode={onlyWrongMode}
            setOnlyWrongMode={setOnlyWrongMode}
            selectedAnswers={selectedAnswers}
            onClearAnswers={() => setSelectedAnswers({})}
            wrongRecords={wrongRecords}
            onSelectOption={handleSelectOption}
          />
        )}

        {scene === 'essay' && (
          <EssayScene onQuickSaveNote={handleQuickSaveNote} />
        )}

        {scene === 'wrongbook' && (
          <WrongBookScene
            wrongRecords={wrongRecords}
            onSelectOption={handleSelectOption}
            onRemoveWrongQuestion={handleRemoveWrongQuestion}
            onQuickSaveNote={handleQuickSaveNote}
          />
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
          <NotesScene
            noteText={noteText}
            setNoteText={setNoteText}
            notebooks={notebooks}
            activeNotebookId={activeNotebook?.id}
            setActiveNotebookId={setActiveNotebookId}
            onCreateNotebook={handleCreateNotebook}
            onDeleteNotebook={handleDeleteNotebook}
            wrongRecords={wrongRecords}
            syncStatus={syncStatus}
            onSaveNotes={handleManualSave}
          />
        )}
      </main>

      <footer className="border-t-2 border-amber-900/20 bg-[#efe2c6] py-4 px-3 sm:px-4 text-center">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-amber-950">
          <div className="font-black">
            菜鳥私塾．不動產經紀人練功房 ｜ 作者：<span className="text-amber-800">見習菜鳥經紀人Q哥</span>
          </div>
          <div className="font-bold text-rose-900 bg-rose-50/90 border border-rose-200 rounded-full px-3 py-1">
            © 版權所有・非經作者同意禁止翻錄重製或商用散布
          </div>
        </div>
      </footer>
    </div>
  );
}
