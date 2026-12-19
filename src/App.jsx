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
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import {
  Flame,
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
import {
  CORE_SUBJECTS,
  getDisplayArticleCount,
  buildNormalizedLawLibrary,
} from './utils/lawLibrary.js';
import {
  loadGuestLocalData,
  normalizeNotebooksWithBuiltIns,
} from './utils/notebookStorage.js';
import {
  fetchUserProfileDocWithMeta,
  activateKeyForUser,
  fetchAdminKeysList,
  createAdminKeyDoc,
  deleteAdminKeyDoc,
  toggleAdminKeyStatusDoc,
  toggleAdminKeyPermissionDoc,
} from '../services/userCloudService.js';
import { useSecurityShield } from './hooks/useSecurityShield.js';
import { useAppWorkspace } from './hooks/useAppWorkspace.js';
import AdminKeyModal from './components/AdminKeyModal.jsx';
import AdminDashboardModal from './components/AdminDashboardModal.jsx';
import WelcomeIntroModal from './components/WelcomeIntroModal.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import AppDrawer from './components/AppDrawer.jsx';
import AppHeader from './components/AppHeader.jsx';
import MobileBottomNav from './components/MobileBottomNav.jsx';
import {
  LicenseCheckingScreen,
  TrialExpiredScreen,
  LicenseGateScreen,
} from './components/GateScreens.jsx';
import HallScene from './components/HallScene.jsx';
import TitleWallScene from './components/TitleWallScene.jsx';
import EssayWritingScene from './components/EssayWritingScene.jsx';
import { collectStats, getEquippedTitle } from './utils/titles.js';
import LibraryScene from './components/LibraryScene.jsx';
import PracticeScene from './components/PracticeScene.jsx';
import EssayScene from './components/EssayScene.jsx';
import WrongBookScene from './components/WrongBookScene.jsx';
import AbacusScene from './components/AbacusScene.jsx';
import NotesScene from './components/NotesScene.jsx';
import LectureScene from './components/LectureScene.jsx';
import CalendarScene, { computeExamDayBadge } from './components/CalendarScene.jsx';
import ClassicLawGateModal from './components/ClassicLawGateModal.jsx';
import CheckInModal, { computeCheckInStats } from './components/CheckInModal.jsx';
import MembershipScene from './components/MembershipScene.jsx';
import Mascot from './components/Mascot.jsx';
import AudioToggle from './components/AudioToggle.jsx';
import { playClick } from './utils/audio.js';
import { fetchRoleForUser, saveSubAdminEmails, isMasterRole, tierForRole } from './utils/roles.js';
import { trackVisit, trackLogin, trackModuleClick } from './utils/analytics.js';
import {
  POINTS_CLOUD_FIELD,
  mergePointsWallet,
  writePointsWallet,
  redeemPoints,
  getPointsBalance,
} from './utils/points.js';
import {
  isViewAsOuter,
  setViewAsOuterFlag,
  enterOuterPreviewLocal,
  exitOuterPreviewLocal,
  recoverMasterLocalIfNeeded,
  readPreviewWorkspace,
  writePreviewWorkspace,
  readMasterWorkspaceBackup,
  writeMasterWorkspaceBackup,
  resetOuterPreviewData,
} from './utils/viewAs.js';

// 上次若在外門視角直接關分頁，開站先自動還原掌門人本機資料（見 viewAs.js）
if (typeof window !== 'undefined') recoverMasterLocalIfNeeded();

const APP_VERSION = 'v4.8.4 · 宗師登峰版';
const ADMIN_EMAILS = ['leolover9313@gmail.com'];
const MAX_TRIAL_VISITS = 5;
const TRIAL_COUNT_KEY = 'qbro_trial_visit_count_v1';
const TRIAL_SESSION_KEY = 'qbro_trial_session_counted_v1';
const FIRST_VISIT_SEEN_KEY = 'qbro_first_visit_welcome_seen_v1';
// 上次成功確認的啟用狀態快取：網路出問題時先降級進站，不擋整站
const LICENSE_CACHE_KEY = 'qbro_license_cache_v1';
function readLicenseCache(uid) {
  try {
    const raw = JSON.parse(localStorage.getItem(LICENSE_CACHE_KEY) || 'null');
    return raw && raw.uid === uid ? raw : null;
  } catch { return null; }
}
function writeLicenseCache(uid, patch) {
  try {
    localStorage.setItem(LICENSE_CACHE_KEY, JSON.stringify({ uid, savedAt: Date.now(), ...patch }));
  } catch { /* 忽略儲存例外 */ }
}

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
// 離線快取容錯：開啟 Firestore 本機持久快取，網路斷掉時讀得到上次的學員資料，
// 不再一離線就「client is offline」擋整站；不支援的環境退回一般模式。
let db;
try {
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
} catch {
  db = getFirestore(app);
}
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
    title: '神算錢莊．十二大稅費與估價試算',
    desc: '涵蓋地價稅、房屋稅 2.0、契稅、土增稅、房地合一、贈與稅、遺產稅、租賃所得與估價四大法等十二項試算。',
  },
  {
    icon: CalendarDays,
    title: '御覽講堂．四科講義精讀',
    desc: '收錄經紀法規、土地法稅法、民法、估價四科共 42 章與附錄講義，搭配眉註、滑動表格與範例題遮罩揭曉。',
  },
];

function isInAppWebView() {
  if (typeof navigator === 'undefined') return false;
  return /Line\/|FBAN|FBAV|Instagram|MicroMessenger|wv\b|WebView/i.test(
    navigator.userAgent || ''
  );
}

function readWelcomeSeenFlag(uid = '') {
  if (typeof window === 'undefined') return true;
  try {
    const key = uid ? `${FIRST_VISIT_SEEN_KEY}_${uid}` : FIRST_VISIT_SEEN_KEY;
    return localStorage.getItem(key) === '1';
  } catch {
    return true;
  }
}

function writeWelcomeSeenFlag(uid = '') {
  if (typeof window === 'undefined') return;
  try {
    const key = uid ? `${FIRST_VISIT_SEEN_KEY}_${uid}` : FIRST_VISIT_SEEN_KEY;
    localStorage.setItem(key, '1');
  } catch {
    // 忽略儲存空間例外
  }
}

function normalizeWrongRecords(rawWrongIds, rawWrongRecords) {
  const map = {};
  if (rawWrongRecords && typeof rawWrongRecords === 'object') {
    Object.entries(rawWrongRecords).forEach(([id, val]) => {
      if (val && typeof val === 'object') map[id] = { streak: Number(val.streak) || 0 };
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

  // v3 analytics：進站計數（同分頁只算一次，失敗靜默不擋使用）
  useEffect(() => {
    if (!isViewAsOuter()) trackVisit(db); // 外門視角測試不灌後台統計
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
  const [pendingDeleteNotebookId, setPendingDeleteNotebookId] = useState(null);

  const showToast = useCallback((msg) => setToastMessage(msg), []);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const t = setTimeout(() => setToastMessage(''), 2600);
    return () => clearTimeout(t);
  }, [toastMessage]);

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

  // v3 AI 每日上限：等級與超限提示視窗在下方才定義，先用 ref 傳給 workspace hook，
  // 每次 render 更新 ref，hook 呼叫時讀到的都是最新值。
  const aiTierRef = useRef('outer');
  const aiLimitHandlerRef = useRef(null);
  // 掌門人副帳號：外門弟子視角切換（只有主管理員能切，見下方 effective 身分）
  const [viewAsOuter, setViewAsOuter] = useState(() => isViewAsOuter());
  const viewAsOuterRef = useRef(viewAsOuter);
  viewAsOuterRef.current = viewAsOuter;
  const workspace = useAppWorkspace({
    db,
    user,
    defaultLaw,
    showToast,
    getAiTier: () => aiTierRef.current,
    onAiLimitBlocked: (info) => aiLimitHandlerRef.current?.(info),
    // 外門視角時 workspace 只寫本機副帳號快照，不寫雲端（資料隔離）
    isOuterPreview: () => viewAsOuterRef.current,
  });
  const workspaceRef = useRef(workspace);
  workspaceRef.current = workspace;

  // v3 角色：主管理員（ADMIN_EMAILS，前端寫死）或副管理員（config/admins 名單）。
  // 主管理員同步判定、不等資料庫；副管理員名單登入後讀取（loadUserCloudData）。
  const [fetchedRole, setFetchedRole] = useState('none');
  const [subAdminEmails, setSubAdminEmails] = useState([]);
  const isMainAdmin = useMemo(() => {
    const em = (user?.email || '').trim().toLowerCase();
    return Boolean(em) && ADMIN_EMAILS.map((x) => x.toLowerCase()).includes(em);
  }, [user]);
  const role = isMainAdmin ? 'main' : fetchedRole;
  // 外門弟子視角：只有掌門人（主管理員）能切；切入後有效身分降為
  // 一般外門學員（role='none'、tier='outer'），管理入口/無限特權全關。
  const inOuterPreview = viewAsOuter && isMainAdmin;
  const effectiveRole = inOuterPreview ? 'none' : role;
  const isAdmin = effectiveRole !== 'none';
  // 掌門人＝主管理員：點數 ∞、AI 不限次不扣點（同步判定，不等資料庫名單）
  // 外門視角中 isMaster=false，點數/AI 配額/付費牆全部照外門免費算。
  const isMaster = isMasterRole(effectiveRole);

  const {
    effectiveAllowScreenshot,
    windowBlurredForCapture,
    watermarkLabel,
  } = useSecurityShield({
    isAdmin,
    // 外門視角照一般學員：複製/截圖權限關閉、浮水印照常
    allowUserCopy: inOuterPreview ? false : allowUserCopy,
    allowUserScreenshot: inOuterPreview ? false : allowUserScreenshot,
    userEmail: inOuterPreview ? '外門弟子視角（掌門人副帳號）' : user?.email || '',
  });

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const evaluate = () => {
      if (drawerOpen) {
        setShowScrollTop(false);
        return;
      }
      const docEl = document.documentElement;
      const threshold = Math.max(240, Number(window.innerHeight) || 640);
      const y = Math.max(
        window.scrollY || 0,
        window.pageYOffset || 0,
        docEl?.scrollTop || 0,
        document.body?.scrollTop || 0
      );

      if (scrollStopTimerRef.current) clearTimeout(scrollStopTimerRef.current);
      if (y > threshold) {
        scrollStopTimerRef.current = setTimeout(() => {
          if (!drawerOpen) setShowScrollTop(true);
        }, 120);
      } else {
        setShowScrollTop(false);
      }
    };

    window.addEventListener('scroll', evaluate, { passive: true });
    document.addEventListener('scroll', evaluate, { passive: true });
    window.addEventListener('resize', evaluate, { passive: true });
    evaluate();
    return () => {
      if (scrollStopTimerRef.current) clearTimeout(scrollStopTimerRef.current);
      window.removeEventListener('scroll', evaluate);
      document.removeEventListener('scroll', evaluate);
      window.removeEventListener('resize', evaluate);
    };
  }, [drawerOpen, scene]);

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
  const [licenseError, setLicenseError] = useState('');
  // 降級進站：雲端查詢失敗時不擋整站，先以快取/外門身分進站，背景自動重試
  const [licenseDegraded, setLicenseDegraded] = useState(false);
  const [isLicenseVerified, setIsLicenseVerified] = useState(false);
  const [licensePlan, setLicensePlan] = useState('');
  const [licenseExpiresAt, setLicenseExpiresAt] = useState('');
  const [keyInput, setKeyInput] = useState('');
  const [keySubmitting, setKeySubmitting] = useState(false);
  const [keyError, setKeyError] = useState('');
  const [loginLawGateOpen, setLoginLawGateOpen] = useState(false);
  const [lawGatePassedThisSession, setLawGatePassedThisSession] = useState(false);
  const lawGatePassedRef = useRef(lawGatePassedThisSession);
  lawGatePassedRef.current = lawGatePassedThisSession;
  const [welcomeSeen, setWelcomeSeen] = useState(() => readWelcomeSeenFlag(''));
  const [introModalOpen, setIntroModalOpen] = useState(false);

  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminNoteInput, setAdminNoteInput] = useState('');
  const [adminAllowCopyInput, setAdminAllowCopyInput] = useState(false);
  const [adminAllowScreenshotInput, setAdminAllowScreenshotInput] = useState(false);
  const [adminCreating, setAdminCreating] = useState(false);
  const [adminKeysList, setAdminKeysList] = useState([]);
  const [adminDashboardOpen, setAdminDashboardOpen] = useState(false);
  const [adminLoadingList, setAdminLoadingList] = useState(false);
  // v3 AI 超限提示視窗：{ message, retry }，retry 是兌換成功後重跑原本的 AI 請求
  const [aiLimitInfo, setAiLimitInfo] = useState(null);
  const [aiLimitMsg, setAiLimitMsg] = useState('');

  const checkInStats = useMemo(
    () => computeCheckInStats(workspace.checkInDates),
    [workspace.checkInDates]
  );

  // 會員等級：掌門人（主管理員）'master' 無限；副管理員半特權 'disciple'
  // （親傳級配額上限、點數照扣）；一般學員依金鑰方案。
  const licenseTier = isLicenseVerified
    ? licensePlan.includes('親傳')
      ? 'disciple'
      : 'inner'
    : 'outer';
  const currentTier = inOuterPreview ? 'outer' : tierForRole(role, licenseTier);
  aiTierRef.current = currentTier;
  aiLimitHandlerRef.current = (info) => {
    setAiLimitMsg('');
    setAiLimitInfo(info);
  };

  const topEarnedBadge = useMemo(() => {
    if (checkInStats.streakDays >= 180)
      return { title: '半年武聖', days: 180, cls: 'bg-rose-100 text-rose-950 border-rose-500' };
    if (checkInStats.streakDays >= 30)
      return { title: '月練宗師', days: 30, cls: 'bg-emerald-100 text-emerald-950 border-emerald-600' };
    if (checkInStats.streakDays >= 7)
      return { title: '七日精進', days: 7, cls: 'bg-amber-200/90 text-amber-950 border-amber-600' };
    return null;
  }, [checkInStats.streakDays]);

  const examBadge = useMemo(
    () => computeExamDayBadge(workspace.examTargetDate),
    [workspace.examTargetDate]
  );

  const syncStatus = useMemo(
    () => (inOuterPreview ? '外門副帳號：資料隔離存本機，不同步雲端' : licenseDegraded ? '離線模式，雲端同步待重試' : user ? '已同步至個人 Firebase 雲端' : '僅存本機，清除瀏覽器資料會消失'),
    [user, licenseDegraded, inOuterPreview]
  );

  useEffect(() => {
    if (authLoading || user) return;
    try {
      if (!sessionStorage.getItem(TRIAL_SESSION_KEY)) {
        const next = (parseInt(localStorage.getItem(TRIAL_COUNT_KEY) || '0', 10) || 0) + 1;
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

  const navigateScene = (nextScene) => {
    playClick();
    if (!viewAsOuterRef.current) trackModuleClick(db, nextScene);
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
    workspaceRef.current.setAiError('');
    navigateScene('library');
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

  const loadUserCloudData = useCallback(async (currentUser) => {
    if (!currentUser) return;
    const uid = currentUser.uid;
    const ws = workspaceRef.current;
    // 外門視角中重新整理：不要把掌門雲端資料套進來（會污染副帳號、
    // 點數錢包合併也會洗掉副帳號餘額），改載入副帳號本機快照。
    if (viewAsOuterRef.current) {
      const preview = readPreviewWorkspace();
      if (preview) {
        if (Array.isArray(preview.checkInDates)) ws.setCheckInDates(preview.checkInDates);
        if (preview.qualified25Subjects) ws.setQualified25Subjects(preview.qualified25Subjects);
        if (preview.examTargetDate) ws.setExamTargetDate(preview.examTargetDate);
        if (Array.isArray(preview.studyEvents)) ws.setStudyEvents(preview.studyEvents);
        ws.setWrongRecords(normalizeWrongRecords(null, preview.wrongRecords));
        const books = normalizeNotebooksWithBuiltIns(preview.notebooks);
        ws.setNotebooks(books);
        ws.setActiveNotebookId(books.find((n) => n.id === preview.activeNotebookId)?.id || books[0].id);
      }
      setLicenseChecking(false);
      return;
    }
    // v3：讀副管理員名單算角色（讀不到就當一般學員，不擋登入）
    const roleInfo = await fetchRoleForUser(db, currentUser.email, {
      mainAdminEmails: ADMIN_EMAILS,
    }).catch(() => ({ role: 'none', subAdminEmails: [] }));
    setFetchedRole(roleInfo.role);
    setSubAdminEmails(roleInfo.subAdminEmails);
    const userIsAdmin = roleInfo.role !== 'none';

    setWelcomeSeen(readWelcomeSeenFlag(uid));
    setLicenseChecking(true);
    setLicenseError('');
    setLicenseDegraded(false);

    let timeoutId = null;
    try {
      // 服務層已含自動重試 3 次 + 離線快取退回；這裡逾時放寬到 25 秒，
      // 避免慢網路被誤判逾時（之前 10 秒連續兩次擋站的主因之一）
      const fetchPromise = fetchUserProfileDocWithMeta(db, uid);
      const timeoutPromise = new Promise((_, reject) => {
        timeoutId = setTimeout(() => {
          reject(new Error('查詢逾時（25 秒無回應）'));
        }, 25000);
      });

      const { data, fromCache } = await Promise.race([fetchPromise, timeoutPromise]);
      if (fromCache) setLicenseDegraded(true);
      if (data) {
        // v3 點數雲端同步：雲端錢包與本機合併（花掉的不復活、買入的不消失）
        if (data[POINTS_CLOUD_FIELD]) {
          try {
            writePointsWallet(mergePointsWallet(data[POINTS_CLOUD_FIELD]));
          } catch {
            // 點數合併失敗不擋登入
          }
        }
        // v3：金鑰方案/到期日（舊學員沒有這兩個欄位，照舊視為永久內門）
        setLicensePlan(typeof data.licensePlan === 'string' ? data.licensePlan : '');
        setLicenseExpiresAt(
          typeof data.licenseExpiresAt === 'string' ? data.licenseExpiresAt : ''
        );
        const licenseNotExpired =
          !data.licenseExpiresAt ||
          Number.isNaN(new Date(data.licenseExpiresAt).getTime()) ||
          new Date(data.licenseExpiresAt) > new Date();
        const verified =
          (Boolean(data.licenseActivated) && licenseNotExpired) || userIsAdmin;
        setIsLicenseVerified(verified);
        writeLicenseCache(uid, {
          verified,
          plan: typeof data.licensePlan === 'string' ? data.licensePlan : '',
          expiresAt: typeof data.licenseExpiresAt === 'string' ? data.licenseExpiresAt : '',
          allowCopy: Boolean(data.allowCopy),
          allowScreenshot: Boolean(data.allowScreenshot),
        });
        setAllowUserCopy(Boolean(data.allowCopy));
        setAllowUserScreenshot(Boolean(data.allowScreenshot));
        if (verified && !lawGatePassedRef.current) setLoginLawGateOpen(true);
        if (data.examTargetDate) ws.setExamTargetDate(data.examTargetDate);
        if (Array.isArray(data.studyEvents)) ws.setStudyEvents(data.studyEvents);
        if (Array.isArray(data.checkInDates)) ws.setCheckInDates(data.checkInDates);
        if (data.qualified25Subjects && typeof data.qualified25Subjects === 'object') {
          ws.setQualified25Subjects(data.qualified25Subjects);
        }
        ws.setWrongRecords(normalizeWrongRecords(data.wrongIds, data.wrongRecords));
        const normalizedBooks = normalizeNotebooksWithBuiltIns(
          data.notebooks,
          typeof data.note === 'string' ? data.note : ''
        );
        ws.setNotebooks(normalizedBooks);
        ws.setActiveNotebookId(
          normalizedBooks.find((n) => n.id === data.activeNotebookId)?.id ||
            normalizedBooks[0].id
        );
      } else {
        setIsLicenseVerified(userIsAdmin);
        writeLicenseCache(uid, { verified: userIsAdmin, plan: '', expiresAt: '', allowCopy: false, allowScreenshot: false });
        setAllowUserCopy(false);
        setAllowUserScreenshot(false);
        if (userIsAdmin && !lawGatePassedRef.current) setLoginLawGateOpen(true);
      }
    } catch (err) {
      // 失敗不擋整站：有上次快取就照快取身分進站；沒有快取先以外門（免費）
      // 身分進站瀏覽，付費權益等雲端確認成功才開，不會誤放。背景自動重試。
      console.error(err);
      const cache = readLicenseCache(uid);
      const cacheNotExpired =
        !cache?.expiresAt ||
        Number.isNaN(new Date(cache.expiresAt).getTime()) ||
        new Date(cache.expiresAt) > new Date();
      if (cache?.verified && cacheNotExpired) {
        setIsLicenseVerified(true);
        setLicensePlan(cache.plan || '');
        setLicenseExpiresAt(cache.expiresAt || '');
        setAllowUserCopy(Boolean(cache.allowCopy));
        setAllowUserScreenshot(Boolean(cache.allowScreenshot));
      } else {
        setIsLicenseVerified(userIsAdmin);
      }
      setLicenseDegraded(true);
      setLicenseError('');
      if (typeof window !== 'undefined') {
        const retry = () => loadUserCloudData(currentUser);
        window.addEventListener('online', retry, { once: true });
        setTimeout(() => { if (navigator.onLine) retry(); }, 30000);
      }
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      setLicenseChecking(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      setLoginBusy(false);
      setLicenseError('');
      if (currentUser) {
        if (!viewAsOuterRef.current) trackLogin(db, currentUser.uid);
        await loadUserCloudData(currentUser);
      } else {
        setFetchedRole('none');
        setLicenseDegraded(false);
        setSubAdminEmails([]);
        setLicensePlan('');
        setLicenseExpiresAt('');
        const ws = workspaceRef.current;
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
          ws.setNotebooks(normalized);
          ws.setActiveNotebookId(guestData.activeNotebookId || normalized[0].id);
          ws.setWrongRecords(normalizeWrongRecords(null, guestData.wrongRecords));
          if (guestData.examTargetDate) ws.setExamTargetDate(guestData.examTargetDate);
          if (Array.isArray(guestData.studyEvents)) ws.setStudyEvents(guestData.studyEvents);
          if (Array.isArray(guestData.checkInDates)) ws.setCheckInDates(guestData.checkInDates);
          if (guestData.qualified25Subjects && typeof guestData.qualified25Subjects === 'object') {
            ws.setQualified25Subjects(guestData.qualified25Subjects);
          }
        } else {
          const base4 = normalizeNotebooksWithBuiltIns([]);
          ws.setNotebooks(base4);
          ws.setActiveNotebookId(base4[0].id);
          ws.setWrongRecords({});
          ws.setStudyEvents([]);
          ws.setCheckInDates([]);
          ws.setQualified25Subjects({});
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
      setLicensePlan(res.plan || '');
      setLicenseExpiresAt(res.expiresAt || '');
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

  const handleCreateAdminKey = async ({ plan, expiresAt } = {}) => {
    if (!isAdmin) return;
    setAdminCreating(true);
    try {
      const code = await createAdminKeyDoc({
        db,
        note: adminNoteInput,
        allowCopy: adminAllowCopyInput,
        allowScreenshot: adminAllowScreenshotInput,
        plan: plan || '內門',
        expiresAt: expiresAt || null,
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

  // v3 刪鑰：只有主管理員（畫面也只給主管理員看刪除鈕，Rules 再擋一層）。
  // 注意：刪鑰不會取消已綁定學員的啟用狀態，要踢人請先停用。
  const handleDeleteKey = async (item) => {
    if (effectiveRole !== 'main' || !item?.id) return;
    try {
      await deleteAdminKeyDoc(db, item);
      await loadAdminKeys();
      showToast(`已刪除金鑰：${item.id}`);
    } catch (err) {
      alert(`刪除金鑰失敗：${err?.message || '請稍後再試'}`);
      throw err;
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

  const handleGoogleLogin = async () => {
    if (
      inAppBrowser &&
      window.confirm(
        '偵測到你目前使用的是 App 內建瀏覽器，Google 登入容易卡住。\n\n建議改用手機 Chrome 或 Safari 開啟（按「確定」可複製網址）。仍要嘗試在目前視窗登入請按「取消」。'
      )
    ) {
      const url = window.location.href;
      try {
        await navigator.clipboard?.writeText(url);
        alert(`已複製網址：\n${url}\n\n請貼到手機 Chrome 或 Safari 瀏覽器開啟並完成 Google 登入。`);
      } catch {
        alert(`請手動複製此網址到手機 Chrome 或 Safari 開啟：\n${url}`);
      }
      return;
    }
    setLoginBusy(true);
    let timeoutId = null;
    try {
      await setPersistence(auth, browserLocalPersistence).catch(() => {});
      const timeoutPromise = new Promise((_, reject) => {
        timeoutId = setTimeout(
          () =>
            reject(
              new Error(
                '登入視窗回應逾時，請改用手機 Chrome 或 Safari 開啟本網址登入。'
              )
            ),
          25000
        );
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
    // 外門視角中登出：先還原掌門人本機資料，避免副帳號資料留在原 key
    if (viewAsOuterRef.current) {
      exitOuterPreviewLocal();
      setViewAsOuterFlag(false);
      setViewAsOuter(false);
    }
    setLawGatePassedThisSession(false);
    setLoginLawGateOpen(false);
    setIntroModalOpen(false);
    setLicenseError('');
    await signOut(auth);
  };

  // ---------- 掌門人副帳號：外門弟子視角切換 ----------
  const snapshotWorkspaceData = () => ({
    checkInDates: workspace.checkInDates,
    qualified25Subjects: workspace.qualified25Subjects,
    examTargetDate: workspace.examTargetDate,
    studyEvents: workspace.studyEvents,
    wrongRecords: workspace.wrongRecords,
    notebooks: workspace.notebooks,
    activeNotebookId: workspace.activeNotebookId,
    selectedAnswers: workspace.selectedAnswers,
    selectedSubject: workspace.selectedSubject,
    onlyWrongMode: workspace.onlyWrongMode,
  });
  const applyWorkspaceData = (data) => {
    const d = data || {};
    workspace.setCheckInDates(Array.isArray(d.checkInDates) ? d.checkInDates : []);
    workspace.setQualified25Subjects(d.qualified25Subjects || {});
    workspace.setExamTargetDate(d.examTargetDate || '2027-11-13');
    workspace.setStudyEvents(Array.isArray(d.studyEvents) ? d.studyEvents : []);
    workspace.setWrongRecords(d.wrongRecords || {});
    const books = normalizeNotebooksWithBuiltIns(d.notebooks);
    workspace.setNotebooks(books);
    workspace.setActiveNotebookId(books.find((n) => n.id === d.activeNotebookId)?.id || books[0].id);
    workspace.setSelectedAnswers(d.selectedAnswers || {});
    if (d.selectedSubject) workspace.setSelectedSubject(d.selectedSubject);
    workspace.setOnlyWrongMode(Boolean(d.onlyWrongMode));
    workspace.setAiCache({});
    workspace.setAiError('');
  };
  const enterOuterPreview = () => {
    if (!isMainAdmin || inOuterPreview) return;
    // 1) 備份掌門 workspace + 本機資料；2) 載入副帳號（首次為全新外門）
    writeMasterWorkspaceBackup(snapshotWorkspaceData());
    enterOuterPreviewLocal();
    setViewAsOuterFlag(true);
    setViewAsOuter(true);
    applyWorkspaceData(readPreviewWorkspace());
    setAdminModalOpen(false);
    setAdminDashboardOpen(false);
    setDrawerOpen(false);
    setScene('hall');
    window.scrollTo(0, 0);
    showToast('已切換為外門弟子視角（副帳號，資料隔離）');
  };
  const exitOuterPreview = () => {
    if (!inOuterPreview) return;
    // 1) 保存副帳號進度；2) 還原掌門本機資料與 workspace
    writePreviewWorkspace({ ...snapshotWorkspaceData(), savedAt: new Date().toISOString() });
    exitOuterPreviewLocal();
    setViewAsOuterFlag(false);
    setViewAsOuter(false);
    const backup = readMasterWorkspaceBackup();
    if (backup) applyWorkspaceData(backup);
    writeMasterWorkspaceBackup(null);
    setDrawerOpen(false);
    setScene('hall');
    window.scrollTo(0, 0);
    showToast('已切回掌門人視角');
  };
  const resetOuterPreview = () => {
    if (!inOuterPreview) return;
    if (!window.confirm('確定要清空外門副帳號嗎？副帳號的簽到、錯題、筆記、點數都會歸零，回到全新外門弟子（掌門人資料不受影響）。')) return;
    resetOuterPreviewData();
    applyWorkspaceData(null);
    setScene('hall');
    showToast('外門副帳號已重置為全新狀態');
  };

  const wrongCount = Object.keys(workspace.wrongRecords).length;
  // 外門視角不跳金鑰啟用牆擋整站（外門免費本來就能逛，付費牆在拜師入門/AI 配額處呈現）
  const showLicenseGate = Boolean(user) && !inOuterPreview && !licenseChecking && !isLicenseVerified && !licenseDegraded;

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
    { key: 'writing', label: '文心劍閣', mobileLabel: '文心劍閣' },
    { key: 'essay', label: '翰林申論閣', mobileLabel: '申論閣' },
    { key: 'wrongbook', label: `雪恥試煉場(${wrongCount})`, mobileLabel: `雪恥(${wrongCount})` },
    { key: 'abacus', label: '神算錢莊', mobileLabel: '神算錢莊' },
    { key: 'lecture', label: '御覽講堂', mobileLabel: '御覽講堂' },
    { key: 'notes', label: '隨身秘笈', mobileLabel: '隨身秘笈' },
    { key: 'calendar', label: `武林戰報曆(${examBadge.label})`, mobileLabel: `戰報曆(${examBadge.label})` },
    { key: 'titles', label: '稱號牆', mobileLabel: '稱號牆' },
    // 拜師入門放列表最末端（稱號牆後）：不在學習動線中間推銷，
    // 但上方列表、首頁其他入口、抽屜個人區、點數徽章都找得到
    { key: 'membership', label: '拜師入門', mobileLabel: '拜師入門' },
  ];

  const pendingNotebookTarget = useMemo(
    () => workspace.notebooks.find((n) => n.id === pendingDeleteNotebookId) || null,
    [workspace.notebooks, pendingDeleteNotebookId]
  );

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
        <div className="fixed bottom-32 sm:bottom-20 right-4 sm:right-6 z-50 flex items-center gap-2 rounded-2xl border-2 border-emerald-700/30 bg-emerald-900 px-4 py-2.5 text-xs sm:text-sm font-black text-emerald-50 shadow-xl">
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
          className="fixed bottom-24 sm:bottom-8 right-4 sm:right-6 z-40 inline-flex items-center gap-1 rounded-full border border-amber-900/30 bg-amber-900/95 px-3 py-2 sm:px-3.5 sm:py-2.5 text-[11px] sm:text-xs font-black text-amber-50 shadow-md hover:bg-amber-950 active:scale-95 transition cursor-pointer"
        >
          <ArrowUp className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
          <span>回頂端</span>
        </button>
      )}

      <ConfirmDialog
        open={Boolean(pendingDeleteNotebookId)}
        title="刪除自訂筆記本"
        message={
          pendingNotebookTarget
            ? `確定要刪除「${pendingNotebookTarget.title}」嗎？筆記本內的紀錄將一併移除。`
            : '確定要刪除此筆記本嗎？'
        }
        confirmText="確認刪除"
        cancelText="取消"
        onCancel={() => setPendingDeleteNotebookId(null)}
        onConfirm={async () => {
          const targetId = pendingDeleteNotebookId;
          setPendingDeleteNotebookId(null);
          if (targetId) await workspace.handleDeleteNotebook(targetId);
        }}
      />

      <CheckInModal
        open={workspace.checkInModalOpen}
        onClose={() => workspace.setCheckInModalOpen(false)}
        checkInDates={workspace.checkInDates}
        qualified25Subjects={workspace.qualified25Subjects}
        onCheckInToday={workspace.handleCheckInToday}
        onMakeUpYesterday={workspace.handleMakeUpYesterday}
        onGoPractice={() => navigateScene('practice')}
        currentTier={currentTier}
      />

      <ClassicLawGateModal
        open={!showLicenseGate && !isTrialExpired && !lawGatePassedThisSession && loginLawGateOpen}
        lawLibrary={normalizedLawLibrary}
        seconds={10}
        onComplete={() => {
          setLawGatePassedThisSession(true);
          setLoginLawGateOpen(false);
          const uid = user?.uid || '';
          const seen = readWelcomeSeenFlag(uid);
          setWelcomeSeen(seen);
          if (!seen) {
            writeWelcomeSeenFlag(uid);
            setWelcomeSeen(true);
            setIntroModalOpen(true);
          }
        }}
      />

      <WelcomeIntroModal
        open={!showLicenseGate && !isTrialExpired && !loginLawGateOpen && introModalOpen}
        appVersion={APP_VERSION}
        features={APP_FEATURES}
        maxTrialVisits={MAX_TRIAL_VISITS}
        onClose={() => {
          writeWelcomeSeenFlag(user?.uid || '');
          setWelcomeSeen(true);
          setIntroModalOpen(false);
        }}
        onGoCalendar={() => {
          writeWelcomeSeenFlag(user?.uid || '');
          setWelcomeSeen(true);
          setIntroModalOpen(false);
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
        role={effectiveRole}
        subAdminEmails={subAdminEmails}
        onSaveSubAdmins={async (emails) => {
          const saved = await saveSubAdminEmails(db, emails, {
            currentRole: effectiveRole,
            currentEmail: user?.email || '',
          });
          setSubAdminEmails(saved);
          showToast('副管理員名單已儲存');
          return saved;
        }}
        onDeleteKey={handleDeleteKey}
        onOpenDashboard={() => setAdminDashboardOpen(true)}
        onCopyKey={(code) => {
          navigator.clipboard?.writeText(code);
          showToast(`已複製金鑰：${code}`);
        }}
      />

      <AdminDashboardModal open={adminDashboardOpen && isAdmin} onClose={() => setAdminDashboardOpen(false)} adminKeysList={adminKeysList} db={db} role={effectiveRole} />

      <AppDrawer
        open={drawerOpen}
        scene={scene}
        wrongCount={wrongCount}
        examBadgeLabel={examBadge.label}
        welcomeSeen={welcomeSeen}
        lawLibrary={normalizedLawLibrary}
        syncStatus={syncStatus}
        getDisplayArticleCount={getDisplayArticleCount}
        onClose={() => setDrawerOpen(false)}
        onNavigateScene={navigateScene}
        onReopenWelcome={() => {
          setDrawerOpen(false);
          setIntroModalOpen(true);
        }}
        onOpenLawDirectly={openLawDirectly}
      />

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
        onOpenCheckIn={() => workspace.setCheckInModalOpen(true)}
        onOpenAdminKeys={() => {
          setAdminModalOpen(true);
          loadAdminKeys();
        }}
        onLogin={handleGoogleLogin}
        onLogout={handleGoogleLogout}
      />

      <AudioToggle />

      {/* 視角橫幅：掌門人切換外門副帳號時全站明顯標示，避免誤以為是掌門資料 */}
      {isMainAdmin && user && (
        inOuterPreview ? (
          <div className="bg-sky-900 text-sky-50 px-3 py-2 text-center text-xs sm:text-sm font-bold flex flex-wrap items-center justify-center gap-2">
            <span>👀 目前視角：外門弟子（掌門人副帳號）・權限/點數/AI 配額照外門免費・資料隔離不影響掌門人</span>
            <button type="button" onClick={exitOuterPreview} className="min-h-[36px] rounded-full bg-amber-100 text-amber-950 px-3 py-1 text-xs font-black hover:bg-white cursor-pointer whitespace-nowrap">👑 切回掌門人</button>
            <button type="button" onClick={resetOuterPreview} className="min-h-[36px] rounded-full border border-sky-300/60 px-3 py-1 text-xs font-black hover:bg-sky-800 cursor-pointer whitespace-nowrap">重置副帳號</button>
          </div>
        ) : (
          <div className="bg-amber-100/80 text-amber-950 px-3 py-1.5 text-center text-[11px] sm:text-xs font-bold flex flex-wrap items-center justify-center gap-2">
            <span>👑 目前視角：掌門人</span>
            <button type="button" onClick={enterOuterPreview} className="min-h-[36px] rounded-full bg-sky-900 text-sky-50 px-3 py-1 text-xs font-black hover:bg-sky-800 cursor-pointer whitespace-nowrap">👀 切換外門弟子視角驗證</button>
          </div>
        )
      )}

      <main key={inOuterPreview ? 'outer-preview' : 'master'} className="flex-1 mx-auto w-full max-w-7xl px-3 sm:px-4 pt-4 sm:pt-6 pb-6">
        {licenseDegraded && user && !inOuterPreview && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs sm:text-sm font-bold text-amber-950">
            <span>網路不穩，先以離線紀錄進站，雲端同步會自動重試，不影響練功。</span>
            <button type="button" onClick={() => loadUserCloudData(user)} className="rounded-full bg-amber-900 px-3 py-1 text-xs font-black text-amber-50 cursor-pointer">重新確認</button>
          </div>
        )}
        {licenseChecking ? (
          <LicenseCheckingScreen
            error={licenseError}
            onRetry={() => user && loadUserCloudData(user)}
            onLogout={handleGoogleLogout}
          />
        ) : isTrialExpired ? (
          <TrialExpiredScreen
            maxTrialVisits={MAX_TRIAL_VISITS}
            loginBusy={loginBusy}
            onLogin={handleGoogleLogin}
          />
        ) : showLicenseGate ? (
          <LicenseGateScreen
            userEmail={user.email}
            keyInput={keyInput}
            setKeyInput={setKeyInput}
            keyError={keyError}
            keySubmitting={keySubmitting}
            onSubmit={handleActivateWithKey}
          />
        ) : (
          <>
            {scene === 'hall' && (
              <div className="mx-auto max-w-3xl px-4 pt-4">
                <button type="button" onClick={() => navigateScene('titles')} className="rounded-full bg-amber-900 text-amber-50 px-4 py-1.5 text-sm font-black cursor-pointer">
                  {getEquippedTitle(collectStats(workspace, checkInStats)).icon} {getEquippedTitle(collectStats(workspace, checkInStats)).name} · 稱號牆 ›
                </button>
              </div>
            )}
            {scene === 'writing' && (
              <EssayWritingScene
                currentTier={currentTier}
                role={effectiveRole}
                checkInDates={workspace.checkInDates}
                onQuickSaveNote={workspace.handleQuickSaveNote}
                db={inOuterPreview ? null : db}
              />
            )}
            {scene === 'titles' && <TitleWallScene stats={collectStats(workspace, checkInStats)} />}
            {scene === 'hall' && (
              <HallScene
                role={effectiveRole}
                currentTier={currentTier}
                checkInDates={workspace.checkInDates}
                normalizedLawLibrary={normalizedLawLibrary}
                lawsGroupedBySubject={lawsGroupedBySubject}
                activeHallSubject={workspace.activeHallSubject}
                setActiveHallSubject={workspace.setActiveHallSubject}
                defaultLawId={defaultLaw.id}
                syncStatus={syncStatus}
                wrongCount={wrongCount}
                onOpenLawDirectly={openLawDirectly}
                onNavigateScene={navigateScene}
                onOpenDrawer={() => setDrawerOpen(true)}
                onGoToAppraisal={() => {
                  workspace.setAbacusTab('appraisal');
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
                aiCache={workspace.aiCache}
                aiLoadingKey={workspace.aiLoadingKey}
                aiError={workspace.aiError}
                setAiError={workspace.setAiError}
                drawnQuizByKey={workspace.drawnQuizByKey}
                setDrawnQuizByKey={workspace.setDrawnQuizByKey}
                drawnAnswerByKey={workspace.drawnAnswerByKey}
                setDrawnAnswerByKey={workspace.setDrawnAnswerByKey}
                onAskMaster={workspace.handleAskMaster}
                onRedrawInstantQuiz={workspace.handleRedrawInstantQuiz}
                onQuickSaveNote={workspace.handleQuickSaveNote}
                onRecordWrongQuestion={workspace.handleRecordWrongQuestion}
              />
            )}
            {scene === 'lecture' && <LectureScene />}
            {/* 缺陷 2 修正：演武場常駐掛載、切換場景時只隱藏不卸載，
                避免計時歸零、題組重抽；計時在離開期間持續累計。 */}
            <div className={scene === 'practice' ? '' : 'hidden'}>
              <PracticeScene
                selectedSubject={workspace.selectedSubject}
                setSelectedSubject={workspace.setSelectedSubject}
                onlyWrongMode={workspace.onlyWrongMode}
                setOnlyWrongMode={workspace.setOnlyWrongMode}
                selectedAnswers={workspace.selectedAnswers}
                onClearAnswers={() => workspace.setSelectedAnswers({})}
                wrongRecords={workspace.wrongRecords}
                onSelectOption={workspace.handleSelectOption}
                onComplete25QuizScore={workspace.handleComplete25QuizScore}
              />
            </div>
            {scene === 'essay' && (
              <EssayScene
                onQuickSaveNote={workspace.handleQuickSaveNote}
                db={inOuterPreview ? null : db}
                currentTier={currentTier}
                onAiLimitBlocked={(info) => {
                  setAiLimitMsg('');
                  setAiLimitInfo(info);
                }}
              />
            )}
            {scene === 'wrongbook' && (
              <WrongBookScene
                wrongRecords={workspace.wrongRecords}
                onSelectOption={workspace.handleWrongBookSelectOption}
                onRemoveWrongQuestion={workspace.handleRemoveWrongQuestion}
                onQuickSaveNote={workspace.handleQuickSaveNote}
              />
            )}
            {scene === 'abacus' && (
              <AbacusScene
                abacusTab={workspace.abacusTab}
                setAbacusTab={workspace.setAbacusTab}
              />
            )}
            {scene === 'notes' && (
              <NotesScene
                isLoggedIn={Boolean(user)}
                noteText={workspace.noteText}
                setNoteText={workspace.setNoteText}
                notebooks={workspace.notebooks}
                activeNotebookId={workspace.activeNotebook?.id}
                setActiveNotebookId={workspace.setActiveNotebookId}
                onCreateNotebook={workspace.handleCreateNotebook}
                onDeleteNotebook={(targetId) => setPendingDeleteNotebookId(targetId)}
                onAddEntryToNotebook={workspace.handleAddEntryToNotebook}
                onDeleteEntryFromNotebook={workspace.handleDeleteEntryFromNotebook}
                wrongRecords={workspace.wrongRecords}
                syncStatus={syncStatus}
                onSaveNotes={workspace.handleManualSave}
              />
            )}
            {scene === 'calendar' && (
              <CalendarScene
                examTargetDate={workspace.examTargetDate}
                setExamTargetDate={async (nextDate) => {
                  workspace.setExamTargetDate(nextDate);
                  await workspace.saveUserCloudData(
                    workspace.notebooks,
                    workspace.wrongRecords,
                    workspace.activeNotebook?.id,
                    nextDate,
                    workspace.studyEvents
                  );
                }}
                studyEvents={workspace.studyEvents}
                onAddEvent={(ev) =>
                  workspace.updateCalendarEvents([...workspace.studyEvents, ev])
                }
                onToggleEvent={(evId) =>
                  workspace.updateCalendarEvents(
                    workspace.studyEvents.map((item) =>
                      item.id === evId ? { ...item, done: !item.done } : item
                    )
                  )
                }
                onDeleteEvent={(evId) =>
                  workspace.updateCalendarEvents(
                    workspace.studyEvents.filter((item) => item.id !== evId)
                  )
                }
              />
            )}
            {scene === 'membership' && (
              <MembershipScene
                checkInDates={workspace.checkInDates}
                currentTier={currentTier}
                role={effectiveRole}
                expiresAt={inOuterPreview ? '' : licenseExpiresAt ? licenseExpiresAt.slice(0, 10) : ''}
              />
            )}
          </>
        )}
      </main>

      {aiLimitInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-stone-950/60 backdrop-blur-[2px]">
          <div className="w-full max-w-sm rounded-3xl border-2 border-amber-900/30 bg-[#fffdf7] p-5 shadow-2xl text-center space-y-3">
            <div className="flex justify-center">
              <Mascot pose="tired" className="w-24" message="今天的 AI 次數用完了" />
            </div>
            <p className="text-sm font-bold leading-6 text-stone-800">{aiLimitInfo.message}</p>
            <p className="text-xs font-bold text-stone-500">
              {isMaster ? '👑 掌門人特權：點數 ∞，AI 不限次' : `你目前有 ${getPointsBalance(workspace.checkInDates)} 點（簽到每天 +10 點）`}
            </p>
            {aiLimitMsg && (
              <p className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-bold text-rose-800">
                {aiLimitMsg}
              </p>
            )}
            <div className="grid gap-2">
              <button
                type="button"
                className="min-h-[44px] rounded-2xl bg-amber-900 px-4 py-2.5 text-sm font-black text-amber-50 hover:bg-amber-800 cursor-pointer"
                onClick={() => {
                  const res = redeemPoints('aiAnalysis', workspace.checkInDates, null, { unlimited: isMaster });
                  if (!res.ok) {
                    setAiLimitMsg(res.message);
                    return;
                  }
                  const retry = aiLimitInfo.retry;
                  setAiLimitInfo(null);
                  showToast(res.message);
                  retry?.();
                }}
              >
                用 2 點兌換一次，繼續解析
              </button>
              <button
                type="button"
                className="min-h-[44px] rounded-2xl border border-amber-900/30 bg-white px-4 py-2.5 text-sm font-black text-amber-950 hover:bg-amber-50 cursor-pointer"
                onClick={() => {
                  setAiLimitInfo(null);
                  navigateScene('membership');
                }}
              >
                去「拜師入門」看點數與方案
              </button>
              <button
                type="button"
                className="min-h-[40px] rounded-2xl px-4 py-2 text-xs font-bold text-stone-500 hover:bg-stone-100 cursor-pointer"
                onClick={() => setAiLimitInfo(null)}
              >
                先不用，明天再來
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="border-t-2 border-amber-900/20 bg-[#efe2c6] pt-4 pb-24 sm:pb-10 px-3 sm:px-4 text-center">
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
        <MobileBottomNav
          items={mobileBottomNavItems}
          scene={scene}
          onNavigateScene={navigateScene}
        />
      )}
    </div>
  );
}
