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
import { getFirestore } from 'firebase/firestore';
import {
  Scale,
  LogIn,
  Flame,
  X,
  KeyRound,
  CheckCircle,
  Sparkles,
  BookOpen,
  Swords,
  Feather,
  Calculator,
  CalendarDays,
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
import {
  BUILT_IN_SUBJECT_NOTEBOOKS,
  loadGuestLocalData,
  inferCanonicalSubject,
  buildCombinedContentFromEntries,
  normalizeNotebooksWithBuiltIns,
  parseSnippetIntoEntry,
} from './utils/notebookStorage.js';
import {
  fetchUserProfileDoc,
  activateKeyForUser,
  fetchAdminKeysList,
  createAdminKeyDoc,
  toggleAdminKeyStatusDoc,
  toggleAdminKeyPermissionDoc,
  saveUserProgressData,
} from '../services/userCloudService.js';
import { useSecurityShield } from './hooks/useSecurityShield.js';
import AdminKeyModal from './components/AdminKeyModal.jsx';
import WelcomeIntroModal from './components/WelcomeIntroModal.jsx';
import AppHeader from './components/AppHeader.jsx';
import MobileBottomNav from './components/MobileBottomNav.jsx';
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
    const key = uid ? getAccountWelcomeStorageKey(uid) : FIRST_VISIT_SEEN_KEY;
    return localStorage.getItem(key) === '1';
  } catch {
    return true;
  }
}

function writeWelcomeSeenFlag(uid = '') {
  if (typeof window === 'undefined') return;
  try {
    const key = uid ? getAccountWelcomeStorageKey(uid) : FIRST_VISIT_SEEN_KEY;
    localStorage.setItem(key, '1');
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
      if (id && !map[id]) map[id] = { streak: 0 };
    });
  }
  return map;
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
  const [showScrollTop, setShowScrollTop] = useState(false);
  const scrollStopTimerRef = useRef(null);
  const [scene, setScene] = useState('hall');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const showToast = (msg) => setToastMessage(msg);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const t = setTimeout(() => setToastMessage(''), 2600);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const isAdmin = useMemo(() => {
    const em = (user?.email || '').trim().toLowerCase();
    return Boolean(em) && ADMIN_EMAILS.map((x) => x.toLowerCase()).includes(em);
  }, [user]);

  const {
    effectiveAllowScreenshot,
    windowBlurredForCapture,
    watermarkLabel,
  } = useSecurityShield({
    isAdmin,
    allowUserCopy,
    allowUserScreenshot,
    userEmail: user?.email || '',
  });

  const evaluateScrollTopVisibility = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (drawerOpen) {
      setShowScrollTop(false);
      return;
    }
    const threshold = Math.max(240, Number(window.innerHeight) || 640);
    const y =
      window.scrollY ||
      window.pageYOffset ||
      document.documentElement?.scrollTop ||
      document.body?.scrollTop ||
      0;

    setShowScrollTop(false);
    if (scrollStopTimerRef.current) clearTimeout(scrollStopTimerRef.current);
    if (y > threshold) {
      scrollStopTimerRef.current = setTimeout(() => {
        if (!drawerOpen) setShowScrollTop(true);
      }, 280);
    }
  }, [drawerOpen]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onScrollOrResize = () => evaluateScrollTopVisibility();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    document.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    evaluateScrollTopVisibility();
    return () => {
      if (scrollStopTimerRef.current) clearTimeout(scrollStopTimerRef.current);
      window.removeEventListener('scroll', onScrollOrResize);
      document.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [evaluateScrollTopVisibility, scene]);

  const scrollToTopSmooth = () => {
    if (typeof window === 'undefined') return;
    setShowScrollTop(false);
    if (scrollStopTimerRef.current) clearTimeout(scrollStopTimerRef.current);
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
  const checkInStats = useMemo(() => computeCheckInStats(checkInDates), [checkInDates]);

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

  const [examTargetDate, setExamTargetDate] = useState('2027-11-13');
  const [studyEvents, setStudyEvents] = useState([]);
  const examBadge = useMemo(() => computeExamDayBadge(examTargetDate), [examTargetDate]);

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
  const [activeArticleNum, setActiveArticleNum] = useState(defaultLaw.articles[0]?.num || '');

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
  const [notebooks, setNotebooks] = useState(() => normalizeNotebooksWithBuiltIns([]));
  const [activeNotebookId, setActiveNotebookId] = useState(BUILT_IN_SUBJECT_NOTEBOOKS[0].id);
  const [abacusTab, setAbacusTab] = useState('landTax');

  const syncStatus = useMemo(
    () => (user ? '已同步至個人 Firebase 雲端' : '僅存本機，清除瀏覽器資料會消失'),
    [user]
  );

  useEffect(() => {
    if (authLoading || user) return;
    try {
      if (!sessionStorage.getItem(TRIAL_SESSION_KEY)) {
        const current = parseInt(localStorage.getItem(TRIAL_COUNT_KEY) || '0', 10) || 0;
        const next = current + 1;
        localStorage.setItem(TRIAL_COUNT_KEY, String(next));
        sessionStorage.setItem(TRIAL_SESSION_KEY, '1');
        setTrialVisitsUsed(next);
      }
    } catch {
      // 忽略儲存例外
    }
  }, [authLoading, user]);

  const isTrialMode = !user && !authLoading;
  const trialRemaining = Math.max(0, MAX_TRIAL_VISITS - trialVisitsUsed);
  const isTrialExpired = isTrialMode && trialVisitsUsed > MAX_TRIAL_VISITS;

  const activeNotebook = useMemo(
    () => notebooks.find((nb) => nb.id === activeNotebookId) || notebooks[0],
    [notebooks, activeNotebookId]
  );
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
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  };

  const openLawDirectly = (lawId) => {
    const targetLaw = normalizedLawLibrary.find((l) => l.id === lawId) || defaultLaw;
    setSelectedLawId(targetLaw.id);
    setSelectedChapter('全部');
    setSearchTerm('');
    setActiveArticleNum(targetLaw.articles[0]?.num || '');
    setAiError('');
    setScene('library');
    setDrawerOpen(false);
    setShowScrollTop(false);
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  };

  const lawsGroupedBySubject = useMemo(() => {
    const map = {};
    CORE_SUBJECTS.forEach((subj) => { map[subj] = []; });
    normalizedLawLibrary.forEach((law) => {
      const subj = CORE_SUBJECTS.includes(law.category) ? law.category : '土地法及相關稅法概要';
      map[subj].push(law);
    });
    return map;
  }, []);

  const loadUserCloudData = useCallback(
    async (currentUser) => {
      const uid = currentUser.uid;
      const userIsAdmin =
        Boolean(currentUser.email) &&
        ADMIN_EMAILS.map((x) => x.toLowerCase()).includes(currentUser.email.trim().toLowerCase());

      setWelcomeSeen(readWelcomeSeenFlag(uid));
      setLicenseChecking(true);
      try {
        const data = await fetchUserProfileDoc(db, uid);
        if (data) {
          const verified = Boolean(data.licenseActivated) || userIsAdmin;
          setIsLicenseVerified(verified);
          setAllowUserCopy(Boolean(data.allowCopy));
          setAllowUserScreenshot(Boolean(data.allowScreenshot));
          if (verified && !lawGatePassedThisSession) setLoginLawGateOpen(true);
          if (data.examTargetDate) setExamTargetDate(data.examTargetDate);
          if (Array.isArray(data.studyEvents)) setStudyEvents(data.studyEvents);
          if (Array.isArray(data.checkInDates)) setCheckInDates(data.checkInDates);
          if (data.qualified25Subjects && typeof data.qualified25Subjects === 'object') {
            setQualified25Subjects(data.qualified25Subjects);
          }
          setWrongRecords(normalizeWrongRecords(data.wrongIds, data.wrongRecords));
          const normalizedBooks = normalizeNotebooksWithBuiltIns(
            data.notebooks,
            typeof data.note === 'string' ? data.note : ''
          );
          setNotebooks(normalizedBooks);
          setActiveNotebookId(
            normalizedBooks.find((n) => n.id === data.activeNotebookId)?.id || normalizedBooks[0].id
          );
        } else {
          setIsLicenseVerified(userIsAdmin);
          setAllowUserCopy(false);
          setAllowUserScreenshot(false);
          if (userIsAdmin && !lawGatePassedThisSession) setLoginLawGateOpen(true);
        }
      } catch (err) {
        console.error(err);
        setIsLicenseVerified(userIsAdmin);
        if (userIsAdmin && !lawGatePassedThisSession) setLoginLawGateOpen(true);
      } finally {
        setLicenseChecking(false);
      }
    },
    [lawGatePassedThisSession]
  );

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
          const normalized = normalizeNotebooksWithBuiltIns(guestData.notebooks, guestData.note || '');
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
  }, [loadUserCloudData]);

  const handleActivateWithKey = async (e) => {
    e.preventDefault();
    if (!user) return setKeyError('請先登入 Google 帳號再啟用金鑰。');
    setKeySubmitting(true);
    setKeyError('');
    try {
      const res = await activateKeyForUser({ db, user, keyCode: keyInput });
      if (!res.ok) return setKeyError(res.error);
      setIsLicenseVerified(true);
      setAllowUserCopy(res.grantedCopy);
      setAllowUserScreenshot(res.grantedScreenshot);
      if (!lawGatePassedThisSession) setLoginLawGateOpen(true);
      setKeyInput('');
      showToast('金鑰啟用成功，已開啟雲端同步');
    } catch (err) {
      setKeyError(`金鑰驗證失敗：${err?.message || '請確認 Firestore 規則與網路連線'}`);
    } finally {
      setKeySubmitting(false);
    }
  };

  const loadAdminKeys = async () => {
    if (!isAdmin) return;
    setAdminLoadingList(true);
    try {
      setAdminKeysList(await fetchAdminKeysList(db));
    } catch (err) {
      alert(`讀取金鑰清單失敗：${err?.message || '請確認權限'}`);
    } finally {
      setAdminLoadingList(false);
    }
  };

  const handleCreateAdminKey = async () => {
    if (!isAdmin) return;
    setAdminCreating(true);
    try {
      const code = await createAdminKeyDoc({
        db,
        note: adminNoteInput,
        allowCopy: adminAllowCopyInput,
        allowScreenshot: adminAllowScreenshotInput,
      });
      setAdminNoteInput('');
      setAdminAllowCopyInput(false);
      setAdminAllowScreenshotInput(false);
      await loadAdminKeys();
      showToast(`已產生新金鑰：${code}`);
    } catch (err) {
      alert(`產生金鑰失敗：${err?.message || '請稍後再試'}`);
    } finally {
      setAdminCreating(false);
    }
  };

  const handleToggleKeyStatus = async (item) => {
    if (!isAdmin || !item?.id) return;
    try {
      await toggleAdminKeyStatusDoc(db, item);
      await loadAdminKeys();
    } catch (err) {
      alert(`更新狀態失敗：${err?.message || '請稍後再試'}`);
    }
  };

  const handleToggleKeyPermission = async (item, fieldName) => {
    if (!isAdmin || !item?.id || !['allowCopy', 'allowScreenshot'].includes(fieldName)) return;
    try {
      const { nextVal, affectsCurrentUser } = await toggleAdminKeyPermissionDoc({
        db,
        item,
        fieldName,
        currentUserId: user?.uid || '',
      });
      if (affectsCurrentUser) {
        if (fieldName === 'allowCopy') setAllowUserCopy(nextVal);
        if (fieldName === 'allowScreenshot') setAllowUserScreenshot(nextVal);
      }
      await loadAdminKeys();
      showToast(
        `${item.id}「${fieldName === 'allowCopy' ? '複製權限' : '截圖/免浮水印'}」已${nextVal ? '開放' : '關閉'}`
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
    try {
      const { mode } = await saveUserProgressData({
        db,
        user,
        safeBooks,
        activeId: nextActiveId,
        wrongRecords: nextWrongRecords,
        examTargetDate: nextExamDate,
        studyEvents: nextStudyEvents,
        checkInDates: nextCheckInDates,
        qualified25Subjects: nextQualified25,
      });
      if (notifySuccess) {
        showToast(
          mode === 'cloud'
            ? '已同步至個人 Firebase 雲端'
            : '已儲存至本機（清除瀏覽器資料會消失）'
        );
      }
    } catch (err) {
      console.error(err);
      if (notifySuccess) showToast('雲端同步失敗，請稍後再試');
    }
  };

  const handleCheckInToday = async () => {
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    if (checkInDates.includes(todayStr)) return;
    const nextDates = Array.from(new Set([...checkInDates, todayStr])).sort();
    setCheckInDates(nextDates);
    await saveUserCloudData(notebooks, wrongRecords, activeNotebook?.id, examTargetDate, studyEvents, true, nextDates, qualified25Subjects);
    showToast(`已完成今日簽到（${todayStr}）`);
  };

  const handleMakeUpYesterday = async (yesterdayYmd) => {
    if (!yesterdayYmd) return;
    const nextDates = Array.from(new Set([...checkInDates, yesterdayYmd])).sort();
    setCheckInDates(nextDates);
    await saveUserCloudData(notebooks, wrongRecords, activeNotebook?.id, examTargetDate, studyEvents, true, nextDates, qualified25Subjects);
    showToast(`已完成昨日補簽（${yesterdayYmd}）`);
  };

  const handleComplete25QuizScore = async (subjectName, scoreValue) => {
    if (!subjectName) return;
    const nextQualified = {
      ...qualified25Subjects,
      [subjectName]: { completed25: true, score: Number(scoreValue) || 0, updatedAt: new Date().toISOString() },
    };
    setQualified25Subjects(nextQualified);
    await saveUserCloudData(notebooks, wrongRecords, activeNotebook?.id, examTargetDate, studyEvents, false, checkInDates, nextQualified);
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
        return { ...nb, content: nextNote, entries: splitEntries };
      }
      return { ...nb, content: buildCombinedContentFromEntries(nb.entries || []) };
    });
    setNotebooks(updatedNotebooks);
    await saveUserCloudData(updatedNotebooks, nextWrong || wrongRecords, activeNotebook?.id, examTargetDate, studyEvents, true);
  };

  const handleQuickSaveNote = async (snippet, meta = {}) => {
    const canonicalSubject = inferCanonicalSubject(meta.subject, snippet);
    const sourceLabel = String(snippet || '').includes('藏經閣收藏')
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
      return { ...nb, entries: nextEntries, content: buildCombinedContentFromEntries(nextEntries) };
    });
    setNotebooks(updatedNotebooks);
    setActiveNotebookId(targetNb.id);
    await saveUserCloudData(updatedNotebooks, wrongRecords, targetNb.id, examTargetDate, studyEvents, true);
  };

  const updateNotebookEntries = async (notebookId, updater) => {
    const updatedNotebooks = notebooks.map((nb) => {
      if (nb.id !== notebookId) return nb;
      const nextEntries = updater(Array.isArray(nb.entries) ? nb.entries : []);
      return { ...nb, entries: nextEntries, content: buildCombinedContentFromEntries(nextEntries) };
    });
    setNotebooks(updatedNotebooks);
    await saveUserCloudData(updatedNotebooks, wrongRecords, notebookId, examTargetDate, studyEvents, true);
  };

  const handleAddEntryToNotebook = (notebookId, entryInput) =>
    updateNotebookEntries(notebookId, (entries) => [
      {
        id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: entryInput?.title || '新增筆記',
        source: entryInput?.source || '手動新增',
        body: entryInput?.body || '',
        createdAt: new Date().toISOString(),
      },
      ...entries,
    ]);

  const handleDeleteEntryFromNotebook = (notebookId, entryId) =>
    updateNotebookEntries(notebookId, (entries) => entries.filter((item) => item.id !== entryId));

  const handleCreateNotebook = async ({ title, subject }) => {
    const newId = `nb-custom-${Date.now()}`;
    const nextList = [...notebooks, { id: newId, title, subject, isBuiltIn: false, content: '', entries: [] }];
    setNotebooks(nextList);
    setActiveNotebookId(newId);
    await saveUserCloudData(nextList, wrongRecords, newId, examTargetDate, studyEvents, true);
  };

  const handleDeleteNotebook = async (targetId) => {
    const target = notebooks.find((n) => n.id === targetId);
    if (!target || target.isBuiltIn) return;
    const filtered = notebooks.filter((n) => n.id !== targetId);
    const nextActive = activeNotebookId === targetId ? filtered[0]?.id || BUILT_IN_SUBJECT_NOTEBOOKS[0].id : activeNotebookId;
    setNotebooks(filtered);
    setActiveNotebookId(nextActive);
    await saveUserCloudData(filtered, wrongRecords, nextActive, examTargetDate, studyEvents, true);
  };

  const copyCurrentUrlGuide = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard?.writeText(url);
      alert(`已複製網址：\n${url}\n\n請貼到手機 Chrome 或 Safari 瀏覽器開啟並完成 Google 登入。`);
    } catch {
      alert(`請手動複製此網址到手機 Chrome 或 Safari 開啟：\n${url}`);
    }
  };

  const handleGoogleLogin = async () => {
    if (inAppBrowser && window.confirm('偵測到你目前使用的是 App 內建瀏覽器，Google 登入容易卡住。\n\n建議改用手機 Chrome 或 Safari 開啟（按「確定」可複製網址）。仍要嘗試在目前視窗登入請按「取消」。')) {
      await copyCurrentUrlGuide();
      return;
    }
    setLoginBusy(true);
    let timeoutId = null;
    try {
      await setPersistence(auth, browserLocalPersistence).catch(() => {});
      const timeoutPromise = new Promise((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error('登入視窗回應逾時，請改用手機 Chrome 或 Safari 開啟本網址登入。')), 25000);
      });
      await Promise.race([signInWithPopup(auth, googleProvider), timeoutPromise]);
    } catch (err) {
      if (err?.code === 'auth/popup-closed-by-user') return;
      if (err?.code === 'auth/popup-blocked') {
        alert('瀏覽器已阻擋登入彈窗，請允許彈窗或改用手機 Chrome / Safari 開啟。');
        return;
      }
      alert(`Google 登入未完成：${err?.message || '請改用外部瀏覽器再試一次'}`);
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      setLoginBusy(false);
    }
  };

  const handleGoogleLogout = async () => {
    if (!window.confirm('確定要登出目前帳號嗎？登出後將回到訪客模式，雲端同步暫停。')) return;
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
    setDrawnQuizByKey((prev) => ({
      ...prev,
      [cacheKey]: pickRealPastExamQuiz({ lawName: targetLaw.name, articleNum: article.num, seed: nextSeed }),
    }));
    setDrawnAnswerByKey((prev) => {
      const next = { ...prev };
      delete next[cacheKey];
      return next;
    });
    if (aiCache[cacheKey] && !forceRefresh) return;
    setAiLoadingKey(cacheKey);
    try {
      const aiResult = await askMasterGemini({ lawName: targetLaw.name, articleNum: article.num, articleText: article.text });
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
    const nextSeed = (drawSeedByKey[cacheKey] || 0) + 1;
    setDrawSeedByKey((prev) => ({ ...prev, [cacheKey]: nextSeed }));
    setDrawnQuizByKey((prev) => ({
      ...prev,
      [cacheKey]: pickRealPastExamQuiz({ lawName: targetLaw.name, articleNum: article.num, seed: nextSeed }),
    }));
    setDrawnAnswerByKey((prev) => {
      const next = { ...prev };
      delete next[cacheKey];
      return next;
    });
  };

  const handleRecordWrongQuestion = async (questionId) => {
    if (!questionId) return;
    const nextWrong = { ...wrongRecords, [questionId]: { streak: 0 } };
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
        if (nextStreak >= 3) delete nextWrong[question.id];
        else nextWrong[question.id] = { streak: nextStreak };
      }
    } else {
      nextWrong[question.id] = { streak: 0 };
    }
    setWrongRecords(nextWrong);
    await saveUserCloudData(notebooks, nextWrong, activeNotebook?.id);
  };

  const wrongCount = Object.keys(wrongRecords).length;
  const showLicenseGate = Boolean(user) && !licenseChecking && !isLicenseVerified;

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

  const updateCalendarEvents = async (nextList) => {
    setStudyEvents(nextList);
    await saveUserCloudData(notebooks, wrongRecords, activeNotebook?.id, examTargetDate, nextList);
  };

  return (
    <div
      className={`min-h-screen flex flex-col bg-[#fbf6ea] text-stone-800 pb-24 sm:pb-0 transition-[filter] duration-150 ${
        windowBlurredForCapture && !effectiveAllowScreenshot ? 'blur-md select-none' : ''
      }`}
    >
      {!effectiveAllowScreenshot && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-30 overflow-hidden opacity-[0.065]">
          <div className="qbro-watermark-drift grid grid-cols-2 sm:grid-cols-3 gap-12 p-6 -rotate-12 scale-110">
            {Array.from({ length: 12 }).map((_, idx) => (
              <div key={idx} className="text-xs sm:text-sm font-black tracking-wider text-amber-950 whitespace-nowrap select-none">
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
        open={!showLicenseGate && !isTrialExpired && !lawGatePassedThisSession && loginLawGateOpen}
        lawLibrary={normalizedLawLibrary}
        seconds={10}
        onComplete={() => {
          setLawGatePassedThisSession(true);
          setLoginLawGateOpen(false);
          showIntroAfterLawGateIfFirstTime(user?.uid || '');
        }}
      />

      <WelcomeIntroModal
        open={!showLicenseGate && !isTrialExpired && !loginLawGateOpen && introModalOpen}
        appVersion={APP_VERSION}
        features={APP_FEATURES}
        maxTrialVisits={MAX_TRIAL_VISITS}
        onClose={handleCloseWelcomeModal}
        onGoCalendar={() => {
          handleCloseWelcomeModal();
          navigateScene('calendar');
        }}
      />

      <AdminKeyModal
        open={adminModalOpen && isAdmin}
        onClose={() => setAdminModalOpen(false)}
        adminNoteInput={adminNoteInput}
        setAdminNoteInput={setAdminNoteInput}
        adminAllowCopyInput={adminAllowCopyInput}
        setAdminAllowCopyInput={setAdminAllowCopyInput}
        adminAllowScreenshotInput={adminAllowScreenshotInput}
        setAdminAllowScreenshotInput={setAdminAllowScreenshotInput}
        adminCreating={adminCreating}
        onCreateKey={handleCreateAdminKey}
        adminKeysList={adminKeysList}
        adminLoadingList={adminLoadingList}
        onRefreshKeys={loadAdminKeys}
        onToggleKeyPermission={handleToggleKeyPermission}
        onToggleKeyStatus={handleToggleKeyStatus}
        onCopyKey={(code) => {
          navigator.clipboard?.writeText(code);
          showToast(`已複製金鑰：${code}`);
        }}
      />

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-stone-950/40 backdrop-blur-[1px]" onClick={() => setDrawerOpen(false)} />
          <aside className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col justify-between border-r-2 border-amber-900/25 bg-[#fffaf0] p-4 sm:p-5 shadow-2xl overflow-y-auto">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-amber-900/15 pb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Scale className="h-5 w-5 text-amber-800 shrink-0" />
                  <span className="text-sm sm:text-base font-black text-amber-950 truncate">菜鳥私塾．園區導覽</span>
                </div>
                <button type="button" onClick={() => setDrawerOpen(false)} className="rounded-lg p-1.5 text-stone-600 hover:bg-amber-100 shrink-0">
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
                onClick={() => { setDrawerOpen(false); setIntroModalOpen(true); }}
                className="min-h-[38px] w-full rounded-xl border border-amber-900/20 bg-amber-100/80 px-3 py-2 text-center text-xs font-black text-amber-950 hover:bg-amber-200/80 cursor-pointer"
              >
                重看 App 介紹{welcomeSeen ? '（已看過）' : ''}
              </button>

              <div className="space-y-2">
                <div className="text-[11px] font-extrabold text-amber-800">直達典籍（共 {normalizedLawLibrary.length} 部）</div>
                <div className="space-y-1">
                  {normalizedLawLibrary.map((law) => (
                    <button
                      key={law.id}
                      type="button"
                      onClick={() => openLawDirectly(law.id)}
                      className="min-h-[40px] flex w-full items-center justify-between gap-2 rounded-xl border border-amber-900/10 bg-white px-3 py-2 text-left text-xs hover:border-amber-700 hover:bg-amber-50"
                    >
                      <span className="font-bold text-stone-900">{law.name}</span>
                      <span className="text-[11px] font-bold text-amber-800 shrink-0 whitespace-nowrap">共 {getDisplayArticleCount(law)} 條次</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="pt-4 border-t border-amber-900/15 text-[11px] text-stone-500">{syncStatus}</div>
          </aside>
        </div>
      )}

      {isTrialMode && !isTrialExpired && (
        <div className="bg-amber-900 text-amber-50 px-3 py-1.5 text-center text-[11px] sm:text-xs font-bold flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1 leading-snug">
            <Sparkles className="h-3.5 w-3.5 text-amber-300 shrink-0" />
            <span>訪客體驗第 {Math.min(trialVisitsUsed, MAX_TRIAL_VISITS)} / {MAX_TRIAL_VISITS} 次（剩餘 {trialRemaining} 次，用完即鎖定需登入啟用金鑰；僅存本機，清除瀏覽器資料會消失）</span>
          </span>
          <button type="button" onClick={handleGoogleLogin} className="rounded-full bg-amber-100 text-amber-950 px-2.5 py-0.5 text-[11px] font-black hover:bg-white cursor-pointer whitespace-nowrap">
            登入並啟用金鑰
          </button>
        </div>
      )}

      <AppHeader
        appVersion={APP_VERSION}
        syncStatus={syncStatus}
        scene={scene}
        allSceneTabs={allSceneTabs}
        topEarnedBadge={topEarnedBadge}
        streakDays={checkInStats.streakDays}
        checkInTotalDays={checkInStats.totalDays}
        examBadgeLabel={examBadge.label}
        isAdmin={isAdmin}
        wrongCount={wrongCount}
        authLoading={authLoading}
        user={user}
        loginBusy={loginBusy}
        onOpenDrawer={() => setDrawerOpen(true)}
        onNavigateScene={navigateScene}
        onOpenCheckIn={() => setCheckInModalOpen(true)}
        onOpenAdminKeys={() => { setAdminModalOpen(true); loadAdminKeys(); }}
        onLogin={handleGoogleLogin}
        onLogout={handleGoogleLogout}
      />

      <main className="flex-1 mx-auto w-full max-w-7xl px-3 sm:px-4 pt-4 sm:pt-6 pb-6">
        {licenseChecking ? (
          <div className="mx-auto max-w-md rounded-3xl border-2 border-amber-900/20 bg-white p-8 text-center shadow-sm">
            <div className="text-sm font-extrabold text-amber-950">正在確認帳號啟用狀態...</div>
          </div>
        ) : isTrialExpired ? (
          <div className="mx-auto max-w-lg rounded-3xl border-2 border-amber-900/30 bg-[#fffdf8] p-6 sm:p-8 shadow-lg space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 border border-amber-900/20">
              <KeyRound className="h-6 w-6 text-amber-800" />
            </div>
            <h1 className="text-lg sm:text-xl font-black text-amber-950">訪客免費體驗（{MAX_TRIAL_VISITS} 次）已用完，功能已鎖定</h1>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed space-y-1">
              <span className="block">訪客體驗次數已達 {MAX_TRIAL_VISITS} 次上限，目前無法操作練功功能；請先登入 Google 帳號並輸入專屬啟動金鑰繼續使用。</span>
              <span className="block text-stone-500 text-xs">說明：訪客期間僅存本機（清除瀏覽器資料會消失）；既有本機資料仍保留於瀏覽器本機中，登入後則改為讀取與同步個人雲端資料。</span>
            </p>
            <button type="button" onClick={handleGoogleLogin} disabled={loginBusy} className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-900 px-4 py-2.5 text-sm font-black text-amber-50 shadow hover:bg-amber-950 disabled:opacity-60 cursor-pointer">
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
                <p className="text-xs text-stone-600 break-all">目前登入帳號：{user.email}</p>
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
              {keyError && <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-900">{keyError}</div>}
              <button type="submit" disabled={keySubmitting} className="w-full min-h-[42px] rounded-xl bg-amber-900 py-2.5 text-xs font-black text-amber-50 shadow hover:bg-amber-950 disabled:opacity-50 cursor-pointer">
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
                onGoToAppraisal={() => { setAbacusTab('appraisal'); navigateScene('abacus'); }}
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
            {scene === 'essay' && <EssayScene onQuickSaveNote={handleQuickSaveNote} />}
            {scene === 'wrongbook' && (
              <WrongBookScene
                wrongRecords={wrongRecords}
                onSelectOption={handleSelectOption}
                onRemoveWrongQuestion={handleRemoveWrongQuestion}
                onQuickSaveNote={handleQuickSaveNote}
              />
            )}
            {scene === 'abacus' && <AbacusScene abacusTab={abacusTab} setAbacusTab={setAbacusTab} />}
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
                  await saveUserCloudData(notebooks, wrongRecords, activeNotebook?.id, nextDate, studyEvents);
                }}
                studyEvents={studyEvents}
                onAddEvent={(ev) => updateCalendarEvents([...studyEvents, ev])}
                onToggleEvent={(evId) => updateCalendarEvents(studyEvents.map((item) => (item.id === evId ? { ...item, done: !item.done } : item)))}
                onDeleteEvent={(evId) => updateCalendarEvents(studyEvents.filter((item) => item.id !== evId))}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t-2 border-amber-900/20 bg-[#efe2c6] py-4 px-3 sm:px-4 text-center">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-amber-950">
          <div className="font-black flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5">
            <span className="whitespace-nowrap">菜鳥私塾．不動產經紀人練功房</span>
            <span className="rounded-md bg-amber-900/10 px-2 py-0.5 text-[10px] font-extrabold text-amber-900 whitespace-nowrap">{APP_VERSION}</span>
            <span className="hidden sm:inline">|</span>
            <span className="whitespace-nowrap">作者：<span className="text-amber-800 whitespace-nowrap">見習菜鳥不動產經紀人Q哥</span></span>
          </div>
          <div className="font-bold text-rose-900 bg-rose-50/90 border border-rose-200 rounded-full px-3 py-1 whitespace-nowrap">
            © 版權所有・非經作者同意禁止翻錄重製或商用散布
          </div>
        </div>
      </footer>

      {!isTrialExpired && !showLicenseGate && (
        <MobileBottomNav items={mobileBottomNavItems} scene={scene} onNavigateScene={navigateScene} />
      )}
    </div>
  );
}
