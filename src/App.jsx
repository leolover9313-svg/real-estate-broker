import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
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
  updateDoc,
  collection,
  getDocs,
  serverTimestamp,
} from 'firebase/firestore';
import {
  Scale,
  LogIn,
  LogOut,
  Flame,
  Menu,
  X,
  KeyRound,
  ShieldCheck,
  PlusCircle,
  Ban,
  CheckCircle,
  Copy,
  Sparkles,
  BookOpen,
  Swords,
  Feather,
  Calculator,
  CalendarDays,
  CalendarCheck2,
  Award,
  ArrowRight,
  ArrowUp,
  Compass,
  ScrollText,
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
import CalendarScene, { computeExamDayBadge } from './components/CalendarScene.jsx';
import ClassicLawGateModal from './components/ClassicLawGateModal.jsx';
import CheckInModal, { computeCheckInStats } from './components/CheckInModal.jsx';

const APP_VERSION = 'v4.8.4 · 宗師登峰版';
const ADMIN_EMAILS = ['leolover9313@gmail.com'];
const MAX_TRIAL_VISITS = 5;
const TRIAL_COUNT_KEY = 'qbro_trial_visit_count_v1';
const TRIAL_SESSION_KEY = 'qbro_trial_session_counted_v1';
const GUEST_LOCAL_DATA_KEY = 'qbro_guest_local_data_v1';
const FIRST_VISIT_SEEN_KEY = 'qbro_first_visit_welcome_seen_v1';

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

const BUILT_IN_SUBJECT_NOTEBOOKS = [
  {
    id: 'nb-land',
    title: '土地法及相關稅法概要',
    subject: '土地法及相關稅法概要',
    isBuiltIn: true,
    content: '',
    entries: [],
  },
  {
    id: 'nb-civil',
    title: '民法概要',
    subject: '民法概要',
    isBuiltIn: true,
    content: '',
    entries: [],
  },
  {
    id: 'nb-broker',
    title: '不動產經紀相關法規概要',
    subject: '不動產經紀相關法規概要',
    isBuiltIn: true,
    content: '',
    entries: [],
  },
  {
    id: 'nb-appraisal',
    title: '不動產估價概要',
    subject: '不動產估價概要',
    isBuiltIn: true,
    content: '',
    entries: [],
  },
];

const APP_FEATURES = [
  {
    icon: BookOpen,
    title: '藏經閣．逐條法典與 AI 夫子',
    desc: '彙整不動產經紀人核心法規，搭配白話拆解、考點提醒與即時抽考。',
  },
  {
    icon: Swords,
    title: '演武練功場．實戰題庫演練',
    desc: '四大專業考科選擇題刷題演練，答錯自動收錄雪恥，練就考場穩定度。',
  },
  {
    icon: Feather,
    title: '翰林申論閣．四段擬答與批改',
    desc: '結構式國考擬答搭配夫子深度教學解析，支援草稿診斷與重點收錄。',
  },
  {
    icon: Flame,
    title: '雪恥試煉場．連對三關破除盲點',
    desc: '專攻歷次答錯考題，連對 3 次過關，把弱點變強項。',
  },
  {
    icon: Calculator,
    title: '神算錢莊．六大稅費與估價公式',
    desc: '涵蓋地價稅、土增稅、物價指數、契稅、房地合一重購退稅、房屋稅 2.0 與估價四大法。',
  },
  {
    icon: CalendarDays,
    title: '武林戰報曆 & 隨身秘笈雲端同步',
    desc: '支援 D-N / D+N 考期計數、月曆排程與分科筆記，登入後同步至個人雲端。',
  },
];

function isEditableElement(target) {
  if (!target || typeof target.closest !== 'function') return false;
  return Boolean(
    target.closest('input, textarea, [contenteditable="true"]')
  );
}

function isInAppWebView() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Line\/|FBAN|FBAV|Instagram|MicroMessenger|wv\b|WebView/i.test(ua);
}

function getAccountWelcomeStorageKey(uid) {
  return uid ? `${FIRST_VISIT_SEEN_KEY}_${uid}` : FIRST_VISIT_SEEN_KEY;
}

function readWelcomeSeenFlag(uid = '') {
  if (typeof window === 'undefined') return true;
  try {
    const accountKey = getAccountWelcomeStorageKey(uid);
    if (uid) {
      return localStorage.getItem(accountKey) === '1';
    }
    return localStorage.getItem(FIRST_VISIT_SEEN_KEY) === '1';
  } catch {
    return true;
  }
}

function writeWelcomeSeenFlag(uid = '') {
  if (typeof window === 'undefined') return;
  try {
    if (uid) {
      localStorage.setItem(getAccountWelcomeStorageKey(uid), '1');
    } else {
      localStorage.setItem(FIRST_VISIT_SEEN_KEY, '1');
    }
  } catch {
    // 忽略儲存空間例外
  }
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

function generateRandomKeyCode(prefix = 'QBRO') {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const randPart = (len) => {
    let out = '';
    for (let i = 0; i < len; i += 1) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  };
  return `${prefix}-${randPart(4)}-${randPart(4)}`;
}

function loadGuestLocalData() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(GUEST_LOCAL_DATA_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function persistGuestLocalData(payload) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(GUEST_LOCAL_DATA_KEY, JSON.stringify(payload));
  } catch {
    // 忽略儲存空間例外
  }
}

function inferCanonicalSubject(rawSubject = '', snippet = '') {
  const combined = `${String(rawSubject || '')} ${String(snippet || '').slice(0, 120)}`;
  if (/土地|稅|地價|增值|契稅|房屋稅|房地合一|平均地權|徵收|34-1|34條之1/.test(combined)) {
    return '土地法及相關稅法概要';
  }
  if (/民法|物權|租賃|抵押|共有|買賣|侵權|繼承|債編/.test(combined)) {
    return '民法概要';
  }
  if (/經紀|營業員|經紀人|說明書|保證金|委託|懲戒/.test(combined)) {
    return '不動產經紀相關法規概要';
  }
  if (/估價|成本法|比較法|收益法|開發分析|折舊/.test(combined)) {
    return '不動產估價概要';
  }
  return String(rawSubject || '').trim() || CORE_SUBJECTS[0] || '土地法及相關稅法概要';
}

function buildCombinedContentFromEntries(entries = []) {
  return (Array.isArray(entries) ? entries : [])
    .map((e) => {
      const head = e.title ? `【${e.title}】` : '';
      return [head, e.body || ''].filter(Boolean).join('\n');
    })
    .filter(Boolean)
    .join('\n\n---\n\n');
}

function normalizeNotebooksWithBuiltIns(rawList = [], legacyNote = '') {
  const list = Array.isArray(rawList) ? rawList : [];

  const builtIns = BUILT_IN_SUBJECT_NOTEBOOKS.map((defNb, idx) => {
    const matched =
      list.find((item) => item?.id === defNb.id) ||
      list.find((item) => item?.subject === defNb.subject) ||
      null;

    const baseContent =
      typeof matched?.content === 'string'
        ? matched.content
        : idx === 0 && typeof legacyNote === 'string'
        ? legacyNote
        : '';

    const normalizedEntries = Array.isArray(matched?.entries)
      ? matched.entries
      : baseContent.trim()
      ? baseContent
          .trim()
          .split(/\n{2,}(?=【)/)
          .map((chunk, cIdx) => ({
            id: `init-${defNb.id}-${cIdx}`,
            title: `${defNb.title} 紀錄 ${cIdx + 1}`,
            source: '既有筆記',
            body: chunk.trim(),
            createdAt: '',
          }))
          .filter((x) => x.body)
      : [];

    return {
      ...defNb,
      content:
        normalizedEntries.length > 0
          ? buildCombinedContentFromEntries(normalizedEntries)
          : baseContent,
      entries: normalizedEntries,
      isBuiltIn: true,
    };
  });

  const builtInIds = new Set(builtIns.map((b) => b.id));
  const customBooks = list
    .filter((item) => item && !item.isBuiltIn && !builtInIds.has(item.id))
    .map((item, idx) => {
      const cContent = typeof item.content === 'string' ? item.content : '';
      const cEntries = Array.isArray(item.entries)
        ? item.entries
        : cContent.trim()
        ? [
            {
              id: `custom-init-${item.id || idx}`,
              title: item.title || '自訂筆記',
              source: '自訂筆記',
              body: cContent.trim(),
              createdAt: '',
            },
          ]
        : [];
      return {
        id: item.id || `nb-custom-${Date.now()}-${idx}`,
        title: item.title || `自訂筆記 ${idx + 1}`,
        subject: item.subject || CORE_SUBJECTS[0] || '土地法及相關稅法概要',
        isBuiltIn: false,
        content:
          cEntries.length > 0
            ? buildCombinedContentFromEntries(cEntries)
            : cContent,
        entries: cEntries,
      };
    });

  return [...builtIns, ...customBooks];
}

function parseSnippetIntoEntry(snippet = '', fallbackSource = '快速收錄') {
  const clean = String(snippet || '').trim();
  const lines = clean.split('\n');
  const firstLine = String(lines[0] || '').trim();
  const hasBracketTitle = /^【.+】$/.test(firstLine);
  const title = hasBracketTitle
    ? firstLine.slice(1, -1).trim()
    : firstLine.slice(0, 36) || fallbackSource;
  const body = hasBracketTitle ? lines.slice(1).join('\n').trim() : clean;

  return {
    id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    source: fallbackSource,
    body: body || clean,
    createdAt: new Date().toISOString(),
  };
}

export default function App() {
  useEffect(() => {
    document.title = `菜鳥私塾．不動產經紀人練功房（${APP_VERSION}）`;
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
  const [toastMessage, setToastMessage] = useState('');

  const [allowUserCopy, setAllowUserCopy] = useState(false);
  const [allowUserScreenshot, setAllowUserScreenshot] = useState(false);
  const [windowBlurredForCapture, setWindowBlurredForCapture] = useState(false);

  const [showScrollTop, setShowScrollTop] = useState(false);
  const scrollStopTimerRef = useRef(null);

  const [scene, setScene] = useState('hall');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const showToast = (msg) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = setTimeout(() => {
      setToastMessage('');
    }, 2600);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const isAdmin = useMemo(() => {
    const em = (user?.email || '').trim().toLowerCase();
    return Boolean(em) && ADMIN_EMAILS.map((x) => x.toLowerCase()).includes(em);
  }, [user]);

  const effectiveAllowCopy = isAdmin || allowUserCopy;
  const effectiveAllowScreenshot = isAdmin || allowUserScreenshot;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (effectiveAllowCopy) {
      document.body.classList.add('allow-copy-mode');
    } else {
      document.body.classList.remove('allow-copy-mode');
    }
  }, [effectiveAllowCopy]);

  useEffect(() => {
    if (effectiveAllowCopy) return undefined;

    const handleContextMenu = (e) => {
      if (!isEditableElement(e.target)) {
        e.preventDefault();
      }
    };

    const handleKeyDown = (e) => {
      if (isEditableElement(e.target)) return;
      const key = String(e.key || '').toLowerCase();
      if ((e.ctrlKey || e.metaKey) && ['c', 'u', 's', 'p'].includes(key)) {
        e.preventDefault();
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [effectiveAllowCopy]);

  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') {
      return undefined;
    }
    if (effectiveAllowScreenshot) {
      setWindowBlurredForCapture(false);
      return undefined;
    }

    let clearTimer = null;
    const triggerBlur = () => {
      if (clearTimer) clearTimeout(clearTimer);
      setWindowBlurredForCapture(true);
    };
    const scheduleUnblur = () => {
      if (clearTimer) clearTimeout(clearTimer);
      clearTimer = setTimeout(() => {
        setWindowBlurredForCapture(false);
      }, 450);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        triggerBlur();
      } else {
        scheduleUnblur();
      }
    };

    window.addEventListener('blur', triggerBlur);
    window.addEventListener('focus', scheduleUnblur);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (clearTimer) clearTimeout(clearTimer);
      window.removeEventListener('blur', triggerBlur);
      window.removeEventListener('focus', scheduleUnblur);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [effectiveAllowScreenshot]);

  const evaluateScrollTopVisibility = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (drawerOpen) {
      setShowScrollTop(false);
      return;
    }
    const oneScreenThreshold = Math.max(240, Number(window.innerHeight) || 640);
    const currentScrollY =
      window.scrollY ||
      window.pageYOffset ||
      document.documentElement?.scrollTop ||
      document.body?.scrollTop ||
      0;

    setShowScrollTop(false);
    if (scrollStopTimerRef.current) {
      clearTimeout(scrollStopTimerRef.current);
    }
    if (currentScrollY > oneScreenThreshold) {
      scrollStopTimerRef.current = setTimeout(() => {
        if (drawerOpen) {
          setShowScrollTop(false);
          return;
        }
        setShowScrollTop(true);
      }, 280);
    }
  }, [drawerOpen]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onScrollOrResize = () => {
      evaluateScrollTopVisibility();
    };
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    document.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    evaluateScrollTopVisibility();
    return () => {
      if (scrollStopTimerRef.current) {
        clearTimeout(scrollStopTimerRef.current);
      }
      window.removeEventListener('scroll', onScrollOrResize);
      document.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [evaluateScrollTopVisibility, scene]);

  const scrollToTopSmooth = () => {
    if (typeof window === 'undefined') return;
    setShowScrollTop(false);
    if (scrollStopTimerRef.current) {
      clearTimeout(scrollStopTimerRef.current);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (document.documentElement) {
      document.documentElement.scrollTo?.({ top: 0, behavior: 'smooth' });
      document.documentElement.scrollTop = 0;
    }
    if (document.body) {
      document.body.scrollTo?.({ top: 0, behavior: 'smooth' });
      document.body.scrollTop = 0;
    }
  };

  const [trialVisitsUsed, setTrialVisitsUsed] = useState(() => {
    if (typeof window === 'undefined') return 0;
    try {
      const saved = parseInt(localStorage.getItem(TRIAL_COUNT_KEY) || '0', 10);
      return Number.isFinite(saved) && saved >= 0 ? saved : 0;
    } catch {
      return 0;
    }
  });

  const [licenseChecking, setLicenseChecking] = useState(false);
  const [isLicenseVerified, setIsLicenseVerified] = useState(false);
  const [keyInput, setKeyInput] = useState('');
  const [keySubmitting, setKeySubmitting] = useState(false);
  const [keyError, setKeyError] = useState('');

  const [loginLawGateOpen, setLoginLawGateOpen] = useState(false);
  const [lawGatePassedThisSession, setLawGatePassedThisSession] = useState(false);

  const [welcomeSeen, setWelcomeSeen] = useState(() => readWelcomeSeenFlag(''));
  const [introModalOpen, setIntroModalOpen] = useState(false);

  const [checkInModalOpen, setCheckInModalOpen] = useState(false);
  const [checkInDates, setCheckInDates] = useState([]);
  const [qualified25Subjects, setQualified25Subjects] = useState({});

  const checkInStats = useMemo(
    () => computeCheckInStats(checkInDates),
    [checkInDates]
  );

  const topEarnedBadge = useMemo(() => {
    if (checkInStats.streakDays >= 180) {
      return { title: '半年武聖', days: 180, cls: 'bg-rose-100 text-rose-950 border-rose-500' };
    }
    if (checkInStats.streakDays >= 30) {
      return { title: '月練宗師', days: 30, cls: 'bg-emerald-100 text-emerald-950 border-emerald-600' };
    }
    if (checkInStats.streakDays >= 7) {
      return { title: '七日精進', days: 7, cls: 'bg-amber-200/90 text-amber-950 border-amber-600' };
    }
    return null;
  }, [checkInStats.streakDays]);

  const showIntroAfterLawGateIfFirstTime = useCallback((uid = '') => {
    const alreadySeen = readWelcomeSeenFlag(uid);
    setWelcomeSeen(alreadySeen);
    if (!alreadySeen) {
      writeWelcomeSeenFlag(uid);
      setWelcomeSeen(true);
      setIntroModalOpen(true);
    }
  }, []);

  const handleCloseWelcomeModal = () => {
    writeWelcomeSeenFlag(user?.uid || '');
    setWelcomeSeen(true);
    setIntroModalOpen(false);
  };

  const handleReopenWelcomeFromMenu = () => {
    setDrawerOpen(false);
    setIntroModalOpen(true);
  };

  const [examTargetDate, setExamTargetDate] = useState('2027-11-13');
  const [studyEvents, setStudyEvents] = useState([]);
  const examBadge = useMemo(
    () => computeExamDayBadge(examTargetDate),
    [examTargetDate]
  );

  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminNoteInput, setAdminNoteInput] = useState('');
  const [adminAllowCopyInput, setAdminAllowCopyInput] = useState(false);
  const [adminAllowScreenshotInput, setAdminAllowScreenshotInput] = useState(false);
  const [adminCreating, setAdminCreating] = useState(false);
  const [adminKeysList, setAdminKeysList] = useState([]);
  const [adminLoadingList, setAdminLoadingList] = useState(false);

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
  const [notebooks, setNotebooks] = useState(() =>
    normalizeNotebooksWithBuiltIns([])
  );
  const [activeNotebookId, setActiveNotebookId] = useState(
    BUILT_IN_SUBJECT_NOTEBOOKS[0].id
  );

  const syncStatus = useMemo(() => {
    if (!user) {
      return '僅存本機，清除瀏覽器資料會消失';
    }
    return '已同步至個人 Firebase 雲端';
  }, [user]);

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
    if (authLoading || user) return;
    try {
      const alreadyCounted = sessionStorage.getItem(TRIAL_SESSION_KEY);
      if (!alreadyCounted) {
        const current = parseInt(localStorage.getItem(TRIAL_COUNT_KEY) || '0', 10) || 0;
        const next = current + 1;
        localStorage.setItem(TRIAL_COUNT_KEY, String(next));
        sessionStorage.setItem(TRIAL_SESSION_KEY, '1');
        setTrialVisitsUsed(next);
      }
    } catch {
      // 忽略瀏覽器禁用儲存例外
    }
  }, [authLoading, user]);

  const isTrialMode = !user && !authLoading;
  const trialRemaining = Math.max(0, MAX_TRIAL_VISITS - trialVisitsUsed);
  const isTrialExpired = isTrialMode && trialVisitsUsed > MAX_TRIAL_VISITS;

  const activeNotebook = useMemo(() => {
    return (
      notebooks.find((nb) => nb.id === activeNotebookId) || notebooks[0]
    );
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
    setShowScrollTop(false);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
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
    setShowScrollTop(false);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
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
        await loadUserCloudData(currentUser);
      } else {
        setIsLicenseVerified(false);
        setLoginLawGateOpen(false);
        setLawGatePassedThisSession(false);
        setLicenseChecking(false);
        setAllowUserCopy(false);
        setAllowUserScreenshot(false);

        const guestData = loadGuestLocalData();
        if (guestData) {
          const normalized = normalizeNotebooksWithBuiltIns(
            guestData.notebooks,
            guestData.note || ''
          );
          setNotebooks(normalized);
          setActiveNotebookId(guestData.activeNotebookId || normalized[0].id);
          setWrongRecords(normalizeWrongRecords(null, guestData.wrongRecords));
          if (guestData.examTargetDate) setExamTargetDate(guestData.examTargetDate);
          if (Array.isArray(guestData.studyEvents)) setStudyEvents(guestData.studyEvents);
          if (Array.isArray(guestData.checkInDates)) setCheckInDates(guestData.checkInDates);
          if (guestData.qualified25Subjects && typeof guestData.qualified25Subjects === 'object') {
            setQualified25Subjects(guestData.qualified25Subjects);
          }
        } else {
          const base4 = normalizeNotebooksWithBuiltIns([]);
          setNotebooks(base4);
          setActiveNotebookId(base4[0].id);
          setWrongRecords({});
          setStudyEvents([]);
          setCheckInDates([]);
          setQualified25Subjects({});
        }

        setWelcomeSeen(readWelcomeSeenFlag(''));
      }
    });
    return () => unsub();
  }, []);

  const loadUserCloudData = async (currentUser) => {
    const uid = currentUser.uid;
    const userIsAdmin =
      Boolean(currentUser.email) &&
      ADMIN_EMAILS.map((x) => x.toLowerCase()).includes(
        currentUser.email.trim().toLowerCase()
      );

    setWelcomeSeen(readWelcomeSeenFlag(uid));
    setLicenseChecking(true);
    try {
      const snap = await getDoc(doc(db, 'users', uid));
      if (snap.exists()) {
        const data = snap.data();
        const verified = Boolean(data.licenseActivated) || userIsAdmin;
        setIsLicenseVerified(verified);
        setAllowUserCopy(Boolean(data.allowCopy));
        setAllowUserScreenshot(Boolean(data.allowScreenshot));

        if (verified && !lawGatePassedThisSession) {
          setLoginLawGateOpen(true);
        }

        if (data.examTargetDate) {
          setExamTargetDate(data.examTargetDate);
        }
        if (Array.isArray(data.studyEvents)) {
          setStudyEvents(data.studyEvents);
        }
        if (Array.isArray(data.checkInDates)) {
          setCheckInDates(data.checkInDates);
        }
        if (data.qualified25Subjects && typeof data.qualified25Subjects === 'object') {
          setQualified25Subjects(data.qualified25Subjects);
        }

        const normalizedWrong = normalizeWrongRecords(data.wrongIds, data.wrongRecords);
        setWrongRecords(normalizedWrong);

        const normalizedBooks = normalizeNotebooksWithBuiltIns(
          data.notebooks,
          typeof data.note === 'string' ? data.note : ''
        );
        setNotebooks(normalizedBooks);
        const preferredActive =
          normalizedBooks.find((n) => n.id === data.activeNotebookId)?.id ||
          normalizedBooks[0].id;
        setActiveNotebookId(preferredActive);
      } else {
        setIsLicenseVerified(userIsAdmin);
        setAllowUserCopy(false);
        setAllowUserScreenshot(false);
        if (userIsAdmin && !lawGatePassedThisSession) {
          setLoginLawGateOpen(true);
        }
      }
    } catch (err) {
      console.error(err);
      setIsLicenseVerified(userIsAdmin);
      if (userIsAdmin && !lawGatePassedThisSession) {
        setLoginLawGateOpen(true);
      }
    } finally {
      setLicenseChecking(false);
    }
  };

  const handleActivateWithKey = async (e) => {
    e.preventDefault();
    if (!user) {
      setKeyError('請先登入 Google 帳號再啟用金鑰。');
      return;
    }
    const cleanCode = keyInput.trim().toUpperCase();
    if (!cleanCode) {
      setKeyError('請輸入有效的門派啟動金鑰。');
      return;
    }

    setKeySubmitting(true);
    setKeyError('');
    try {
      const keyRef = doc(db, 'activationKeys', cleanCode);
      const keySnap = await getDoc(keyRef);

      if (!keySnap.exists()) {
        setKeyError('查無此啟動金鑰，請確認是否輸入正確。');
        return;
      }

      const keyData = keySnap.data();
      if (keyData.status === 'revoked') {
        setKeyError('此啟動金鑰已停用，請聯繫管理員。');
        return;
      }

      if (keyData.status === 'used' && keyData.boundUid && keyData.boundUid !== user.uid) {
        setKeyError('此啟動金鑰已被其他 Google 帳號綁定使用。');
        return;
      }

      if (keyData.status === 'unused') {
        await updateDoc(keyRef, {
          status: 'used',
          boundUid: user.uid,
          boundEmail: user.email || '',
          usedAt: serverTimestamp(),
        });
      }

      const grantedCopy = Boolean(keyData.allowCopy);
      const grantedScreenshot = Boolean(keyData.allowScreenshot);

      await setDoc(
        doc(db, 'users', user.uid),
        {
          licenseActivated: true,
          activatedKey: cleanCode,
          allowCopy: grantedCopy,
          allowScreenshot: grantedScreenshot,
          activatedAt: serverTimestamp(),
          email: user.email || '',
        },
        { merge: true }
      );

      setIsLicenseVerified(true);
      setAllowUserCopy(grantedCopy);
      setAllowUserScreenshot(grantedScreenshot);

      if (!lawGatePassedThisSession) {
        setLoginLawGateOpen(true);
      }
      setKeyInput('');
      showToast('金鑰啟用成功，已開啟雲端同步');
    } catch (err) {
      console.error(err);
      setKeyError(`金鑰驗證失敗：${err?.message || '請確認 Firestore 規則與網路連線'}`);
    } finally {
      setKeySubmitting(false);
    }
  };

  const loadAdminKeys = async () => {
    if (!isAdmin) return;
    setAdminLoadingList(true);
    try {
      const snap = await getDocs(collection(db, 'activationKeys'));
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      list.sort((a, b) => String(b.id).localeCompare(String(a.id)));
      setAdminKeysList(list);
    } catch (err) {
      console.error(err);
      alert(`讀取金鑰清單失敗：${err?.message || '請確認權限'}`);
    } finally {
      setAdminLoadingList(false);
    }
  };

  const handleCreateAdminKey = async () => {
    if (!isAdmin) return;
    setAdminCreating(true);
    try {
      const code = generateRandomKeyCode('QBRO');
      await setDoc(doc(db, 'activationKeys', code), {
        code,
        status: 'unused',
        boundUid: null,
        boundEmail: null,
        allowCopy: Boolean(adminAllowCopyInput),
        allowScreenshot: Boolean(adminAllowScreenshotInput),
        note: adminNoteInput.trim() || '管理者產生金鑰',
        createdAt: serverTimestamp(),
      });
      setAdminNoteInput('');
      setAdminAllowCopyInput(false);
      setAdminAllowScreenshotInput(false);
      await loadAdminKeys();
      showToast(`已產生新金鑰：${code}`);
    } catch (err) {
      console.error(err);
      alert(`產生金鑰失敗：${err?.message || '請稍後再試'}`);
    } finally {
      setAdminCreating(false);
    }
  };

  const handleToggleKeyStatus = async (item) => {
    if (!isAdmin || !item?.id) return;
    const nextStatus = item.status === 'revoked' ? 'unused' : 'revoked';
    try {
      await updateDoc(doc(db, 'activationKeys', item.id), {
        status: nextStatus,
        ...(nextStatus === 'unused' ? { boundUid: null, boundEmail: null } : {}),
      });
      await loadAdminKeys();
    } catch (err) {
      alert(`更新狀態失敗：${err?.message || '請稍後再試'}`);
    }
  };

  const handleToggleKeyPermission = async (item, fieldName) => {
    if (!isAdmin || !item?.id || !['allowCopy', 'allowScreenshot'].includes(fieldName)) {
      return;
    }
    const nextVal = !Boolean(item[fieldName]);
    try {
      await updateDoc(doc(db, 'activationKeys', item.id), {
        [fieldName]: nextVal,
      });

      if (item.boundUid) {
        await setDoc(
          doc(db, 'users', item.boundUid),
          { [fieldName]: nextVal },
          { merge: true }
        );
        if (user?.uid === item.boundUid) {
          if (fieldName === 'allowCopy') setAllowUserCopy(nextVal);
          if (fieldName === 'allowScreenshot') setAllowUserScreenshot(nextVal);
        }
      }

      await loadAdminKeys();
      showToast(
        `${item.id}「${fieldName === 'allowCopy' ? '複製權限' : '截圖/免浮水印'}」已${
          nextVal ? '開放' : '關閉'
        }`
      );
    } catch (err) {
      alert(`更新權限失敗：${err?.message || '請稍後再試'}`);
    }
  };

  const saveUserCloudData = async (
    nextNotebooks = notebooks,
    nextWrongRecords = wrongRecords,
    nextActiveId = activeNotebook?.id || BUILT_IN_SUBJECT_NOTEBOOKS[0].id,
    nextExamDate = examTargetDate,
    nextStudyEvents = studyEvents,
    notifySuccess = false,
    nextCheckInDates = checkInDates,
    nextQualified25 = qualified25Subjects
  ) => {
    const safeBooks = normalizeNotebooksWithBuiltIns(nextNotebooks);
    const currentNb =
      safeBooks.find((n) => n.id === nextActiveId) || safeBooks[0];
    const wrongIdsArr = Object.keys(nextWrongRecords);

    if (!user) {
      persistGuestLocalData({
        notebooks: safeBooks,
        activeNotebookId: nextActiveId,
        wrongRecords: nextWrongRecords,
        examTargetDate: nextExamDate,
        studyEvents: nextStudyEvents,
        checkInDates: nextCheckInDates,
        qualified25Subjects: nextQualified25,
      });
      if (notifySuccess) {
        showToast('已儲存至本機（清除瀏覽器資料會消失）');
      }
      return;
    }

    try {
      await setDoc(
        doc(db, 'users', user.uid),
        {
          note: currentNb?.content || '',
          notebooks: safeBooks,
          activeNotebookId: nextActiveId,
          wrongIds: wrongIdsArr,
          wrongRecords: nextWrongRecords,
          examTargetDate: nextExamDate,
          studyEvents: nextStudyEvents,
          checkInDates: nextCheckInDates,
          qualified25Subjects: nextQualified25,
          updatedAt: serverTimestamp(),
          email: user.email || '',
        },
        { merge: true }
      );
      if (notifySuccess) {
        showToast('已同步至個人 Firebase 雲端');
      }
    } catch (err) {
      console.error(err);
      if (notifySuccess) {
        showToast('雲端同步失敗，請稍後再試');
      }
    }
  };

  const handleCheckInToday = async () => {
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    if (checkInDates.includes(todayStr)) return;
    const nextDates = Array.from(new Set([...checkInDates, todayStr])).sort();
    setCheckInDates(nextDates);
    await saveUserCloudData(
      notebooks,
      wrongRecords,
      activeNotebook?.id,
      examTargetDate,
      studyEvents,
      true,
      nextDates,
      qualified25Subjects
    );
    showToast(`已完成今日簽到（${todayStr}）`);
  };

  const handleMakeUpYesterday = async (yesterdayYmd) => {
    if (!yesterdayYmd) return;
    const nextDates = Array.from(new Set([...checkInDates, yesterdayYmd])).sort();
    setCheckInDates(nextDates);
    await saveUserCloudData(
      notebooks,
      wrongRecords,
      activeNotebook?.id,
      examTargetDate,
      studyEvents,
      true,
      nextDates,
      qualified25Subjects
    );
    showToast(`已完成昨日補簽（${yesterdayYmd}）`);
  };

  const handleComplete25QuizScore = async (subjectName, scoreValue) => {
    if (!subjectName) return;
    const nextQualified = {
      ...qualified25Subjects,
      [subjectName]: {
        completed25: true,
        score: Number(scoreValue) || 0,
        updatedAt: new Date().toISOString(),
      },
    };
    setQualified25Subjects(nextQualified);
    await saveUserCloudData(
      notebooks,
      wrongRecords,
      activeNotebook?.id,
      examTargetDate,
      studyEvents,
      false,
      checkInDates,
      nextQualified
    );
  };

  const handleManualSave = async (nextNote, nextWrong) => {
    const updatedNotebooks = notebooks.map((nb) => {
      if (nb.id !== activeNotebook?.id) return nb;
      if (typeof nextNote === 'string') {
        const splitEntries = nextNote
          .trim()
          .split(/\n{2,}---\n{2,}|\n{2,}(?=【)/)
          .map((chunk, i) => ({
            id: nb.entries?.[i]?.id || `manual-${nb.id}-${Date.now()}-${i}`,
            title: `${nb.title} 紀錄 ${i + 1}`,
            source: '筆記編輯',
            body: chunk.trim(),
            createdAt: nb.entries?.[i]?.createdAt || new Date().toISOString(),
          }))
          .filter((x) => x.body);
        return {
          ...nb,
          content: nextNote,
          entries: splitEntries,
        };
      }
      return {
        ...nb,
        content: buildCombinedContentFromEntries(nb.entries || []),
      };
    });

    setNotebooks(updatedNotebooks);
    await saveUserCloudData(
      updatedNotebooks,
      nextWrong || wrongRecords,
      activeNotebook?.id,
      examTargetDate,
      studyEvents,
      true
    );
  };

  const handleQuickSaveNote = async (snippet, meta = {}) => {
    const canonicalSubject = inferCanonicalSubject(meta.subject, snippet);
    const sourceLabel =
      String(snippet || '').includes('藏經閣收藏')
        ? '藏經閣收錄'
        : String(snippet || '').includes('申論練習')
        ? '申論閣收錄'
        : String(snippet || '').includes('雪恥試煉場錯題')
        ? '雪恥場收錄'
        : '快速收錄';

    const newEntry = parseSnippetIntoEntry(snippet, sourceLabel);
    const baseList = normalizeNotebooksWithBuiltIns(notebooks);
    const targetNb =
      baseList.find((n) => n.isBuiltIn && n.subject === canonicalSubject) ||
      baseList.find((n) => n.subject === canonicalSubject) ||
      baseList[0];

    const updatedNotebooks = baseList.map((nb) => {
      if (nb.id !== targetNb.id) return nb;
      const nextEntries = [newEntry, ...(Array.isArray(nb.entries) ? nb.entries : [])];
      return {
        ...nb,
        entries: nextEntries,
        content: buildCombinedContentFromEntries(nextEntries),
      };
    });

    setNotebooks(updatedNotebooks);
    setActiveNotebookId(targetNb.id);
    await saveUserCloudData(
      updatedNotebooks,
      wrongRecords,
      targetNb.id,
      examTargetDate,
      studyEvents,
      true
    );
  };

  const handleAddEntryToNotebook = async (notebookId, entryInput) => {
    const newEntry = {
      id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: entryInput?.title || '新增筆記',
      source: entryInput?.source || '手動新增',
      body: entryInput?.body || '',
      createdAt: new Date().toISOString(),
    };

    const updatedNotebooks = notebooks.map((nb) => {
      if (nb.id !== notebookId) return nb;
      const nextEntries = [newEntry, ...(Array.isArray(nb.entries) ? nb.entries : [])];
      return {
        ...nb,
        entries: nextEntries,
        content: buildCombinedContentFromEntries(nextEntries),
      };
    });

    setNotebooks(updatedNotebooks);
    await saveUserCloudData(
      updatedNotebooks,
      wrongRecords,
      notebookId,
      examTargetDate,
      studyEvents,
      true
    );
  };

  const handleDeleteEntryFromNotebook = async (notebookId, entryId) => {
    const updatedNotebooks = notebooks.map((nb) => {
      if (nb.id !== notebookId) return nb;
      const nextEntries = (Array.isArray(nb.entries) ? nb.entries : []).filter(
        (item) => item.id !== entryId
      );
      return {
        ...nb,
        entries: nextEntries,
        content: buildCombinedContentFromEntries(nextEntries),
      };
    });

    setNotebooks(updatedNotebooks);
    await saveUserCloudData(
      updatedNotebooks,
      wrongRecords,
      notebookId,
      examTargetDate,
      studyEvents,
      true
    );
  };

  const handleCreateNotebook = async ({ title, subject }) => {
    const newId = `nb-custom-${Date.now()}`;
    const created = {
      id: newId,
      title,
      subject,
      isBuiltIn: false,
      content: '',
      entries: [],
    };
    const nextList = [...notebooks, created];
    setNotebooks(nextList);
    setActiveNotebookId(newId);
    await saveUserCloudData(
      nextList,
      wrongRecords,
      newId,
      examTargetDate,
      studyEvents,
      true
    );
  };

  const handleDeleteNotebook = async (targetId) => {
    const target = notebooks.find((n) => n.id === targetId);
    if (!target || target.isBuiltIn) return;
    const filtered = notebooks.filter((n) => n.id !== targetId);
    const nextActive =
      activeNotebookId === targetId
        ? filtered[0]?.id || BUILT_IN_SUBJECT_NOTEBOOKS[0].id
        : activeNotebookId;
    setNotebooks(filtered);
    setActiveNotebookId(nextActive);
    await saveUserCloudData(
      filtered,
      wrongRecords,
      nextActive,
      examTargetDate,
      studyEvents,
      true
    );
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
    const confirmed = window.confirm(
      '確定要登出目前帳號嗎？登出後將回到訪客模式，雲端同步暫停。'
    );
    if (!confirmed) return;
    setLawGatePassedThisSession(false);
    setLoginLawGateOpen(false);
    setIntroModalOpen(false);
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
      setAiError(err?.message || '夫子暫時忙碌，請稍後再試');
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
  const showLicenseGate = Boolean(user) && !licenseChecking && !isLicenseVerified;

  const handleCompleteLawGate = () => {
    setLawGatePassedThisSession(true);
    setLoginLawGateOpen(false);
    showIntroAfterLawGateIfFirstTime(user?.uid || '');
  };

  const mobileBottomNavItems = [
    { key: 'hall', label: '私塾', Icon: Compass },
    { key: 'library', label: '藏經閣', Icon: BookOpen },
    { key: 'practice', label: '演武場', Icon: Swords },
    { key: 'wrongbook', label: '雪恥', badgeCount: wrongCount, Icon: Flame },
    { key: 'notes', label: '秘笈', Icon: ScrollText },
  ];

  const allSceneTabs = [
    { key: 'hall', label: '私塾園區', mobileLabel: '私塾園區' },
    { key: 'library', label: '藏經閣', mobileLabel: '藏經閣' },
    { key: 'practice', label: '演武練功場', mobileLabel: '演武場' },
    { key: 'essay', label: '翰林申論閣', mobileLabel: '申論閣' },
    { key: 'wrongbook', label: `雪恥試煉場(${wrongCount})`, mobileLabel: `雪恥(${wrongCount})` },
    { key: 'abacus', label: '神算錢莊', mobileLabel: '神算錢莊' },
    { key: 'notes', label: '隨身秘笈', mobileLabel: '隨身秘笈' },
    { key: 'calendar', label: `武林戰報曆(${examBadge.label})`, mobileLabel: `戰報曆(${examBadge.label})` },
  ];

  const watermarkLabel = useMemo(() => {
    const accountText = user?.email ? user.email : '訪客體驗';
    return `${accountText}・菜鳥私塾嚴禁外流`;
  }, [user?.email]);

  return (
    <div
      className={`min-h-screen flex flex-col bg-[#fbf6ea] text-stone-800 pb-24 sm:pb-0 transition-[filter] duration-150 ${
        windowBlurredForCapture && !effectiveAllowScreenshot
          ? 'blur-md select-none'
          : ''
      }`}
    >
      {!effectiveAllowScreenshot && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 overflow-hidden opacity-[0.065]"
        >
          <div className="qbro-watermark-drift grid grid-cols-2 sm:grid-cols-3 gap-12 p-6 -rotate-12 scale-110">
            {Array.from({ length: 12 }).map((_, idx) => (
              <div
                key={idx}
                className="text-xs sm:text-sm font-black tracking-wider text-amber-950 whitespace-nowrap select-none"
              >
                {watermarkLabel}
              </div>
            ))}
          </div>
        </div>
      )}

      {toastMessage && (
        <div className="fixed bottom-32 sm:bottom-20 right-3 sm:right-5 z-50 flex items-center gap-2 rounded-2xl border-2 border-emerald-700/30 bg-emerald-900 px-4 py-2.5 text-xs sm:text-sm font-black text-emerald-50 shadow-xl">
          <CheckCircle className="h-4 w-4 text-emerald-300 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {showScrollTop && !drawerOpen && (
        <button
          type="button"
          onClick={scrollToTopSmooth}
          aria-label="回頂端"
          title="回頂端"
          className="fixed bottom-24 sm:bottom-6 right-2.5 sm:right-6 z-40 inline-flex items-center gap-1 rounded-full border border-amber-900/30 bg-amber-900/95 px-2.5 py-2 sm:px-3.5 sm:py-2.5 text-[11px] sm:text-xs font-black text-amber-50 shadow-md hover:bg-amber-950 active:scale-95 transition cursor-pointer"
        >
          <ArrowUp className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
          <span>回頂端</span>
        </button>
      )}

      <CheckInModal
        open={checkInModalOpen}
        onClose={() => setCheckInModalOpen(false)}
        checkInDates={checkInDates}
        qualified25Subjects={qualified25Subjects}
        onCheckInToday={handleCheckInToday}
        onMakeUpYesterday={handleMakeUpYesterday}
      />

      <ClassicLawGateModal
        open={
          !showLicenseGate &&
          !isTrialExpired &&
          !lawGatePassedThisSession &&
          loginLawGateOpen
        }
        lawLibrary={normalizedLawLibrary}
        seconds={10}
        onComplete={handleCompleteLawGate}
      />

      {!showLicenseGate &&
        !isTrialExpired &&
        !loginLawGateOpen &&
        introModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-950/65 backdrop-blur-[2px]">
            <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl border-2 border-amber-900/35 bg-[#fffdf7] p-5 sm:p-7 shadow-2xl space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-amber-900/15 pb-3.5">
                <div className="space-y-1 min-w-0">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-0.5 text-[11px] font-black text-amber-950">
                    <Sparkles className="h-3.5 w-3.5 text-amber-800 shrink-0" />
                    <span>{APP_VERSION}</span>
                  </div>
                  <h2 className="text-lg sm:text-2xl font-black text-amber-950 leading-snug">
                    歡迎來到菜鳥私塾．不動產經紀人練功房
                  </h2>
                  <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                    專為不動產經紀人備考者打造的武林練功自修平台——把生硬法條、歷屆題庫、申論架構與稅費估價公式整合成一座可隨時登塔修煉的線上道場。
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCloseWelcomeModal}
                  className="rounded-xl p-1.5 text-stone-500 hover:bg-amber-100 hover:text-stone-900 shrink-0 cursor-pointer"
                  aria-label="關閉歡迎彈窗"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {APP_FEATURES.map((feat) => {
                  const Icon = feat.icon;
                  return (
                    <div
                      key={feat.title}
                      className="rounded-2xl border border-amber-900/15 bg-[#fffaf0] p-3.5 space-y-1"
                    >
                      <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-amber-950">
                        <Icon className="h-4 w-4 text-amber-800 shrink-0" />
                        <span>{feat.title}</span>
                      </div>
                      <p className="text-xs text-stone-600 leading-relaxed">
                        {feat.desc}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-amber-900/15 bg-amber-50/70 px-4 py-3 text-xs text-stone-700 leading-relaxed space-y-1">
                <div>
                  <strong className="text-amber-950">訪客體驗說明：</strong>
                  免登入可體驗 {MAX_TRIAL_VISITS} 次（每次新開工作階段計 1 次）；超過 {MAX_TRIAL_VISITS} 次後畫面會鎖定，僅能登入 Google 帳號並啟用金鑰繼續使用。訪客期間資料僅存本機，清除瀏覽器資料會消失；本機既有資料仍保留於瀏覽器本機中（登入後改使用個人雲端資料）。
                </div>
                <div className="hidden sm:block">
                  <strong className="text-amber-950">備考提醒：</strong>
                  本系統為考生日常自修、法條對照與試算練習工具；涉及最新修法、個案稅務核定或官方簡章，仍請以主管機關最新公告為準。
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    handleCloseWelcomeModal();
                    navigateScene('calendar');
                  }}
                  className="w-full sm:w-auto min-h-[42px] rounded-xl border border-amber-900/25 bg-white px-4 py-2 text-xs font-extrabold text-amber-950 hover:bg-amber-50 cursor-pointer"
                >
                  先看武林戰報曆
                </button>
                <button
                  type="button"
                  onClick={handleCloseWelcomeModal}
                  className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-900 px-5 py-2 text-xs sm:text-sm font-black text-amber-50 shadow hover:bg-amber-950 cursor-pointer"
                >
                  <span>開始登塔練功</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

      {adminModalOpen && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
          <div
            className="fixed inset-0 bg-stone-950/50 backdrop-blur-[1px]"
            onClick={() => setAdminModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl border-2 border-amber-900/30 bg-[#fffaf0] p-4 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-amber-900/15 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-amber-800 shrink-0" />
                <h2 className="text-base sm:text-lg font-black text-amber-950">
                  掌門金鑰管理室（管理者專屬）
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAdminModalOpen(false)}
                className="rounded-lg p-1.5 text-stone-600 hover:bg-amber-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5 rounded-2xl border border-amber-900/15 bg-white p-3.5">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={adminNoteInput}
                  onChange={(e) => setAdminNoteInput(e.target.value)}
                  placeholder="輸入學員或批次備註（選填，例如：12月團購學員）"
                  className="flex-1 min-h-[40px] rounded-xl border border-amber-900/25 bg-[#fffdf9] px-3 py-2 text-xs focus:border-amber-700 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleCreateAdminKey}
                  disabled={adminCreating}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-900 px-4 py-2 text-xs font-extrabold text-amber-50 hover:bg-amber-950 disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <PlusCircle className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap">
                    {adminCreating ? '產生中...' : '產生一組新金鑰'}
                  </span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-bold text-stone-700">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={adminAllowCopyInput}
                    onChange={(e) => setAdminAllowCopyInput(e.target.checked)}
                    className="rounded border-stone-300"
                  />
                  <span>預設開放複製權限</span>
                </label>

                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={adminAllowScreenshotInput}
                    onChange={(e) => setAdminAllowScreenshotInput(e.target.checked)}
                    className="rounded border-stone-300"
                  />
                  <span>預設開放截圖／免浮水印模糊</span>
                </label>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-stone-600">
                <span>已建立金鑰清單（共 {adminKeysList.length} 組）</span>
                <button
                  type="button"
                  onClick={loadAdminKeys}
                  className="text-amber-800 underline hover:text-amber-950 cursor-pointer whitespace-nowrap"
                >
                  {adminLoadingList ? '重新整理中...' : '重新整理清單'}
                </button>
              </div>

              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {adminKeysList.map((item) => {
                  const canCopy = Boolean(item.allowCopy);
                  const canScreen = Boolean(item.allowScreenshot);
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-amber-900/15 bg-white p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-sm font-black text-amber-950">
                            {item.id}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold whitespace-nowrap ${
                              item.status === 'unused'
                                ? 'bg-emerald-100 text-emerald-900'
                                : item.status === 'revoked'
                                ? 'bg-rose-100 text-rose-900'
                                : 'bg-amber-100 text-amber-950'
                            }`}
                          >
                            {item.status === 'unused'
                              ? '未使用'
                              : item.status === 'revoked'
                              ? '已停用'
                              : '已綁定'}
                          </span>
                        </div>
                        <div className="text-[11px] text-stone-600">
                          備註：{item.note || '—'}
                          {item.boundEmail ? ` ｜ 綁定帳號：${item.boundEmail}` : ''}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleKeyPermission(item, 'allowCopy')}
                          className={`rounded-lg border px-2 py-1 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                            canCopy
                              ? 'border-sky-400 bg-sky-50 text-sky-900'
                              : 'border-stone-200 bg-stone-50 text-stone-500'
                          }`}
                        >
                          複製：{canCopy ? '開' : '關'}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleToggleKeyPermission(item, 'allowScreenshot')
                          }
                          className={`rounded-lg border px-2 py-1 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                            canScreen
                              ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                              : 'border-stone-200 bg-stone-50 text-stone-500'
                          }`}
                        >
                          截圖：{canScreen ? '開' : '關'}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(item.id);
                            showToast(`已複製金鑰：${item.id}`);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1 text-[11px] font-bold text-stone-700 hover:bg-stone-100 cursor-pointer whitespace-nowrap"
                        >
                          <Copy className="h-3 w-3 shrink-0" />
                          <span>複製</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleKeyStatus(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-900/20 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-950 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                        >
                          {item.status === 'revoked' ? (
                            <>
                              <CheckCircle className="h-3 w-3 text-emerald-700 shrink-0" />
                              <span>恢復可用</span>
                            </>
                          ) : (
                            <>
                              <Ban className="h-3 w-3 text-rose-700 shrink-0" />
                              <span>停用</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-stone-950/40 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col justify-between border-r-2 border-amber-900/25 bg-[#fffaf0] p-4 sm:p-5 shadow-2xl overflow-y-auto">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-amber-900/15 pb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Scale className="h-5 w-5 text-amber-800 shrink-0" />
                  <span className="text-sm sm:text-base font-black text-amber-950 truncate">
                    菜鳥私塾．園區導覽
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-lg p-1.5 text-stone-600 hover:bg-amber-100 shrink-0"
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
                  { key: 'calendar', label: `📅 武林戰報曆（${examBadge.label}）` },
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

              <button
                type="button"
                onClick={handleReopenWelcomeFromMenu}
                className="min-h-[38px] w-full rounded-xl border border-amber-900/20 bg-amber-100/80 px-3 py-2 text-center text-xs font-black text-amber-950 hover:bg-amber-200/80 cursor-pointer"
              >
                重看 App 介紹{welcomeSeen ? '（已看過）' : ''}
              </button>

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
                      className="min-h-[40px] flex w-full items-center justify-between gap-2 rounded-xl border border-amber-900/10 bg-white px-3 py-2 text-left text-xs hover:border-amber-700 hover:bg-amber-50"
                    >
                      <span className="font-bold text-stone-900">{law.name}</span>
                      <span className="text-[11px] font-bold text-amber-800 shrink-0 whitespace-nowrap">
                        共 {getDisplayArticleCount(law)} 條次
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

      {isTrialMode && !isTrialExpired && (
        <div className="bg-amber-900 text-amber-50 px-3 py-1.5 text-center text-[11px] sm:text-xs font-bold flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1 leading-snug">
            <Sparkles className="h-3.5 w-3.5 text-amber-300 shrink-0" />
            <span>
              訪客體驗第 {Math.min(trialVisitsUsed, MAX_TRIAL_VISITS)} / {MAX_TRIAL_VISITS} 次（剩餘 {trialRemaining} 次，用完即鎖定需登入啟用金鑰；僅存本機，清除瀏覽器資料會消失）
            </span>
          </span>
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="rounded-full bg-amber-100 text-amber-950 px-2.5 py-0.5 text-[11px] font-black hover:bg-white cursor-pointer whitespace-nowrap"
          >
            登入並啟用金鑰
          </button>
        </div>
      )}

      <header className="sticky top-0 z-40 border-b-2 border-amber-900/20 bg-[#f7edd6]/95 shadow-2xs backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-2.5 sm:px-4 py-2 sm:py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="開啟園區導覽選單"
                className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border border-amber-900/20 bg-white text-amber-950 shadow-2xs hover:bg-amber-50 cursor-pointer"
              >
                <Menu className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>

              <button
                type="button"
                onClick={() => navigateScene('hall')}
                className="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer"
              >
                <div className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-amber-900/80 bg-gradient-to-br from-amber-500 to-amber-700 text-white shadow-xs">
                  <Scale className="h-4 w-4 sm:h-6 sm:w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm sm:text-lg font-extrabold tracking-tight text-amber-950 leading-tight">
                      菜鳥私塾．不動產經紀人練功房
                    </span>
                    <span className="hidden sm:inline-block rounded-full bg-amber-900/10 px-2.5 py-0.5 text-xs font-semibold text-amber-900 whitespace-nowrap shrink-0">
                      {APP_VERSION}
                    </span>
                  </div>
                  <p className="hidden sm:block truncate text-xs text-stone-600">
                    全國法規資料庫逐條原文 × 隔壁專業房仲夫子解說 × {syncStatus}
                  </p>
                </div>
              </button>
            </div>

            <div className="hidden sm:flex items-center gap-1.5 shrink-0">
              {topEarnedBadge && (
                <button
                  type="button"
                  onClick={() => setCheckInModalOpen(true)}
                  title={`連續簽到已達 ${checkInStats.streakDays} 天，獲得「${topEarnedBadge.title}」徽章`}
                  className={`hidden md:inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-black shadow-2xs transition cursor-pointer whitespace-nowrap shrink-0 ${topEarnedBadge.cls}`}
                >
                  <Award className="h-3.5 w-3.5 shrink-0" />
                  <span>{topEarnedBadge.title}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setCheckInModalOpen(true)}
                title="開啟簽到簿、累積天數與補簽"
                className="min-h-[36px] inline-flex items-center justify-center gap-1 rounded-xl border border-emerald-700/40 bg-emerald-50 px-2.5 py-1 text-xs font-black text-emerald-950 hover:bg-emerald-100 transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <CalendarCheck2 className="h-3.5 w-3.5 text-emerald-800 shrink-0" />
                <span>簽到:{checkInStats.totalDays}天</span>
              </button>

              <button
                type="button"
                onClick={() => navigateScene('calendar')}
                title="查看武林戰報曆與考試倒數／正數"
                className="min-h-[36px] inline-flex items-center justify-center rounded-xl border border-amber-700/40 bg-amber-100/90 px-2.5 py-1 text-xs font-black text-amber-950 hover:bg-amber-200 transition cursor-pointer whitespace-nowrap shrink-0"
              >
                {examBadge.label}
              </button>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setAdminModalOpen(true);
                    loadAdminKeys();
                  }}
                  className="min-h-[36px] inline-flex items-center justify-center gap-1 rounded-xl border border-amber-700 bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-950 hover:bg-amber-200 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <KeyRound className="h-3.5 w-3.5 text-amber-800 shrink-0" />
                  <span>金鑰管理</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => navigateScene('wrongbook')}
                title="點擊進入雪恥試煉場（錯題本）"
                className="pointer-events-auto min-h-[36px] inline-flex items-center justify-center gap-1 rounded-xl border border-orange-400 bg-orange-50 px-2.5 py-1 text-xs font-extrabold text-orange-800 hover:bg-orange-100 active:scale-[0.98] transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <Flame className="h-3.5 w-3.5 shrink-0" />
                <span>錯題:{wrongCount}</span>
              </button>

              {authLoading ? (
                <span className="text-[11px] text-stone-500 whitespace-nowrap">驗證中</span>
              ) : user ? (
                <button
                  type="button"
                  onClick={handleGoogleLogout}
                  title={`已登入：${user.displayName || user.email}（點此登出）`}
                  className="min-h-[36px] inline-flex items-center justify-center gap-1 rounded-xl border border-stone-300 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" />
                  <span>登出</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={loginBusy}
                  className="min-h-[36px] inline-flex items-center justify-center gap-1 rounded-xl bg-amber-800 px-3 py-1 text-xs font-bold text-white shadow-sm hover:bg-amber-900 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5 shrink-0" />
                  <span>{loginBusy ? '登入中' : '登入'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="sm:hidden flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setCheckInModalOpen(true)}
                title="開啟簽到簿、累積天數與補簽"
                className="min-h-[32px] inline-flex items-center justify-center gap-1 rounded-xl border border-emerald-700/40 bg-emerald-50 px-2.5 py-1 text-[11px] font-black text-emerald-950 hover:bg-emerald-100 transition cursor-pointer whitespace-nowrap"
              >
                <CalendarCheck2 className="h-3.5 w-3.5 text-emerald-800 shrink-0" />
                <span>簽到:{checkInStats.totalDays}天</span>
              </button>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setAdminModalOpen(true);
                    loadAdminKeys();
                  }}
                  className="min-h-[32px] inline-flex items-center justify-center gap-1 rounded-xl border border-amber-700/40 bg-amber-100 px-2.5 py-1 text-[11px] font-black text-amber-950 hover:bg-amber-200 cursor-pointer whitespace-nowrap"
                >
                  <KeyRound className="h-3.5 w-3.5 text-amber-800 shrink-0" />
                  <span>金鑰管理</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => navigateScene('wrongbook')}
                title="點擊進入雪恥試煉場（錯題本）"
                className="min-h-[32px] inline-flex items-center justify-center gap-1 rounded-xl border border-orange-400 bg-orange-50 px-2.5 py-1 text-[11px] font-black text-orange-800 hover:bg-orange-100 active:scale-[0.98] transition cursor-pointer whitespace-nowrap"
              >
                <Flame className="h-3.5 w-3.5 shrink-0" />
                <span>錯題:{wrongCount}</span>
              </button>
            </div>

            {authLoading ? (
              <span className="text-[11px] text-stone-500 whitespace-nowrap">驗證中</span>
            ) : user ? (
              <button
                type="button"
                onClick={handleGoogleLogout}
                title={`已登入：${user.displayName || user.email}（點此登出）`}
                className="min-h-[32px] inline-flex items-center justify-center gap-1 rounded-xl border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-bold text-stone-700 hover:bg-stone-100 whitespace-nowrap cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" />
                <span>登出</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loginBusy}
                className="min-h-[32px] inline-flex items-center justify-center gap-1 rounded-xl bg-amber-800 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm hover:bg-amber-900 disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5 shrink-0" />
                <span>{loginBusy ? '登入中' : '登入'}</span>
              </button>
            )}
          </div>

          <nav
            aria-label="手機全功能選單"
            className="sm:hidden grid grid-cols-4 gap-1.5 pt-0.5"
          >
            {allSceneTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => navigateScene(tab.key)}
                className={`min-h-[34px] w-full rounded-xl px-1 py-1 text-[10px] leading-tight font-extrabold transition cursor-pointer whitespace-nowrap ${
                  scene === tab.key
                    ? 'bg-amber-800 text-amber-50 shadow-2xs'
                    : 'bg-white/85 text-amber-950/90 border border-amber-900/15 hover:bg-amber-900/10'
                }`}
              >
                {tab.mobileLabel || tab.label}
              </button>
            ))}
          </nav>

          <nav className="hidden sm:flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {allSceneTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => navigateScene(tab.key)}
                className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold transition ${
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

      <main className="flex-1 mx-auto w-full max-w-7xl px-3 sm:px-4 pt-4 sm:pt-6 pb-6">
        {licenseChecking ? (
          <div className="mx-auto max-w-md rounded-3xl border-2 border-amber-900/20 bg-white p-8 text-center shadow-sm">
            <div className="text-sm font-extrabold text-amber-950">
              正在確認帳號啟用狀態...
            </div>
          </div>
        ) : isTrialExpired ? (
          <div className="mx-auto max-w-lg rounded-3xl border-2 border-amber-900/30 bg-[#fffdf8] p-6 sm:p-8 shadow-lg space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 border border-amber-900/20">
              <KeyRound className="h-6 w-6 text-amber-800" />
            </div>
            <h1 className="text-lg sm:text-xl font-black text-amber-950">
              訪客免費體驗（{MAX_TRIAL_VISITS} 次）已用完，功能已鎖定
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed space-y-1">
              <span className="block">
                訪客體驗次數已達 {MAX_TRIAL_VISITS} 次上限，目前無法操作練功功能；請先登入 Google 帳號並輸入專屬啟動金鑰繼續使用。
              </span>
              <span className="block text-stone-500 text-xs">
                說明：訪客期間僅存本機（清除瀏覽器資料會消失）；既有本機資料仍保留於瀏覽器本機中，登入後則改為讀取與同步個人雲端資料。
              </span>
            </p>
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loginBusy}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-900 px-4 py-2.5 text-sm font-black text-amber-50 shadow hover:bg-amber-950 disabled:opacity-60 cursor-pointer"
            >
              <LogIn className="h-4 w-4" />
              <span>{loginBusy ? '登入中...' : '登入 Google 帳號並啟用金鑰'}</span>
            </button>
          </div>
        ) : showLicenseGate ? (
          <div className="mx-auto max-w-lg rounded-3xl border-2 border-amber-900/30 bg-[#fffdf8] p-5 sm:p-8 shadow-lg space-y-4">
            <div className="flex items-center gap-2.5 text-amber-950">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 border border-amber-900/20 shrink-0">
                <KeyRound className="h-5 w-5 text-amber-800" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-black">菜鳥私塾．首次啟動金鑰驗證</h1>
                <p className="text-xs text-stone-600 break-all">
                  目前登入帳號：{user.email}
                </p>
              </div>
            </div>

            <form onSubmit={handleActivateWithKey} className="space-y-3">
              <label className="block space-y-1 text-xs font-extrabold text-amber-950">
                <span>請輸入你的專屬啟動金鑰</span>
                <input
                  type="text"
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder="例如：QBRO-TEST-8888"
                  className="w-full rounded-xl border-2 border-amber-900/25 bg-white px-3.5 py-2.5 font-mono text-sm font-bold uppercase focus:border-amber-700 focus:outline-none"
                />
              </label>

              {keyError && (
                <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-900">
                  {keyError}
                </div>
              )}

              <button
                type="submit"
                disabled={keySubmitting}
                className="w-full min-h-[42px] rounded-xl bg-amber-900 py-2.5 text-xs font-black text-amber-50 shadow hover:bg-amber-950 disabled:opacity-50 cursor-pointer"
              >
                {keySubmitting ? '驗證與綁定中...' : '驗證金鑰並進入菜鳥私塾'}
              </button>
            </form>
          </div>
        ) : (
          <>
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
                onComplete25QuizScore={handleComplete25QuizScore}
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
                isLoggedIn={Boolean(user)}
                noteText={noteText}
                setNoteText={setNoteText}
                notebooks={notebooks}
                activeNotebookId={activeNotebook?.id}
                setActiveNotebookId={setActiveNotebookId}
                onCreateNotebook={handleCreateNotebook}
                onDeleteNotebook={handleDeleteNotebook}
                onAddEntryToNotebook={handleAddEntryToNotebook}
                onDeleteEntryFromNotebook={handleDeleteEntryFromNotebook}
                wrongRecords={wrongRecords}
                syncStatus={syncStatus}
                onSaveNotes={handleManualSave}
              />
            )}

            {scene === 'calendar' && (
              <CalendarScene
                examTargetDate={examTargetDate}
                setExamTargetDate={async (nextDate) => {
                  setExamTargetDate(nextDate);
                  await saveUserCloudData(
                    notebooks,
                    wrongRecords,
                    activeNotebook?.id,
                    nextDate,
                    studyEvents
                  );
                }}
                studyEvents={studyEvents}
                onAddEvent={async (ev) => {
                  const nextList = [...studyEvents, ev];
                  setStudyEvents(nextList);
                  await saveUserCloudData(
                    notebooks,
                    wrongRecords,
                    activeNotebook?.id,
                    examTargetDate,
                    nextList
                  );
                }}
                onToggleEvent={async (evId) => {
                  const nextList = studyEvents.map((item) =>
                    item.id === evId ? { ...item, done: !item.done } : item
                  );
                  setStudyEvents(nextList);
                  await saveUserCloudData(
                    notebooks,
                    wrongRecords,
                    activeNotebook?.id,
                    examTargetDate,
                    nextList
                  );
                }}
                onDeleteEvent={async (evId) => {
                  const nextList = studyEvents.filter((item) => item.id !== evId);
                  setStudyEvents(nextList);
                  await saveUserCloudData(
                    notebooks,
                    wrongRecords,
                    activeNotebook?.id,
                    examTargetDate,
                    nextList
                  );
                }}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t-2 border-amber-900/20 bg-[#efe2c6] py-4 px-3 sm:px-4 text-center">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-amber-950">
          <div className="font-black flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5">
            <span className="whitespace-nowrap">菜鳥私塾．不動產經紀人練功房</span>
            <span className="rounded-md bg-amber-900/10 px-2 py-0.5 text-[10px] font-extrabold text-amber-900 whitespace-nowrap">
              {APP_VERSION}
            </span>
            <span className="hidden sm:inline">|</span>
            <span className="whitespace-nowrap">
              作者：<span className="text-amber-800 whitespace-nowrap">見習菜鳥不動產經紀人Q哥</span>
            </span>
          </div>
          <div className="font-bold text-rose-900 bg-rose-50/90 border border-rose-200 rounded-full px-3 py-1 whitespace-nowrap">
            © 版權所有・非經作者同意禁止翻錄重製或商用散布
          </div>
        </div>
      </footer>

      {!isTrialExpired && !showLicenseGate && (
        <nav
          aria-label="手機底部導覽列"
          className="sm:hidden fixed bottom-0 inset-x-0 z-40 border-t-2 border-amber-900/25 bg-[#fffdf7]/98 backdrop-blur px-1.5 py-1.5 shadow-[0_-4px_12px_rgba(120,53,15,0.08)]"
        >
          <div className="grid grid-cols-5 gap-1">
            {mobileBottomNavItems.map(({ key, label, badgeCount, Icon }) => {
              const active = scene === key;
              const hasBadge = typeof badgeCount === 'number';
              const isNonZeroBadge = hasBadge && badgeCount > 0;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => navigateScene(key)}
                  className={`relative flex w-full min-w-0 flex-col items-center justify-center rounded-xl py-1 px-0.5 text-[10px] leading-tight font-black transition cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-amber-900 text-amber-50 shadow-2xs'
                      : 'text-amber-950/85 hover:bg-amber-100/80'
                  }`}
                >
                  <div className="relative inline-flex items-center justify-center mb-0.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    {hasBadge && (
                      <span
                        className={`ml-1 rounded-full px-1.5 py-0.2 text-[9px] font-black leading-none ${
                          active
                            ? isNonZeroBadge
                              ? 'bg-orange-400 text-stone-950'
                              : 'bg-amber-800 text-amber-200'
                            : isNonZeroBadge
                            ? 'bg-orange-600 text-white'
                            : 'bg-stone-200/90 text-stone-600'
                        }`}
                      >
                        {badgeCount}
                      </span>
                    )}
                  </div>
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
