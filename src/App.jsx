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
  const [selectedChapter, setSelectedChapter]
