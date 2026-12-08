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

// 你的 Firebase 設定
const firebaseConfig = {
  apiKey: 'AIzaSyCMVznz5Xe9Te2q53lUYpOV1109KlH8pOg',
  authDomain: 'real-estate-broker-b8021.firebaseapp.com',
  projectId: 'real-estate-broker-b8021',
  storageBucket: 'real-estate-broker-b8021.firebasestorage.app',
  messagingSenderId: '550602173239',
  appId: '1:550602173239:web:667d55966a46f7f26988b2',
  measurementId: 'G-XQXJ32LZ2W',
};

let app = null;
let auth = null;
let db = null;
let firebaseInitError = '';

try {
  app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
} catch (err) {
  firebaseInitError = err?.message || 'Firebase 初始化失敗';
}

const googleProvider = new GoogleAuthProvider();

const LAWS_14 = [
  {
    id: 'civil-code',
    category: '民法概要',
    name: '民法',
    lawUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=B0000001',
    summary: '不動產買賣、租賃、抵押權、地上權與物權公示原則之核心法源。',
    keyArticles: [
      {
        art: '第 758 條（不動產物權變動之登記生效要件）',
        plain: '房子或土地要買賣、設定抵押權，光簽契約還不夠，一定要去地政事務所辦「登記」才算正式生效；沒登記前，原則上不發生所有權或物權變動。',
        caseStudy: '甲把透天厝賣給乙並簽好買賣契約、也交了屋，但還沒辦過戶登記，甲又偷偷把同一棟房子賣給丙並完成登記。依民法第758條，丙才是合法所有權人，乙只能向甲追究違約或損害賠償。',
      },
      {
        art: '第 425 條（買賣不破租賃）',
        plain: '房東把正在出租中的房子賣給別人，租約不會因此作廢，新房東要繼續當房東履行原本的租約。',
        caseStudy: '房東與租客簽了三年租約並已入住，一年後房東把房子賣給新買主。新買主不能用「我剛買下房子要自住」為由立刻趕走租客，必須受原租約拘束（除非符合法律例外情形）。',
      },
    ],
  },
  {
    id: 'land-act',
    category: '土地法與土地稅法概要',
    name: '土地法',
    lawUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060001',
    summary: '規範地籍測量、土地登記、共有土地處分、土地使用限制與租用規定。',
    keyArticles: [
      {
        art: '第 34 條之 1（共有土地或建築改良物之處分與優先購買權）',
        plain: '幾個人一起持有一塊地或一棟房，不需要全體點頭才能賣或設定地上權；只要「共有人過半數且其應有部分合計過半數」或「應有部分合計逾三分之二（人數不計）」同意就可以處分。',
        caseStudy: '一塊共有地由 A（持分 4/10）、B（持分 3/10）、C（持分 3/10）共有。A 與 B 兩人合計人數過半（2/3）且持分達 7/10（過半），即可依法處分整筆共有地，但事前應通知 C 並注意其優先購買權與對價補償規定。',
      },
    ],
  },
  {
    id: 'land-tax-act',
    category: '土地法與土地稅法概要',
    name: '土地稅法',
    lawUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=G0340003',
    summary: '涵蓋地價稅、土地增值稅與田賦之稅率、自用住宅優惠及重購退稅。',
    keyArticles: [
      {
        art: '第 9 條與第 17 條（自用住宅用地地價稅優惠）',
        plain: '符合自用住宅用地條件（地上建物屬土地所有權人或其配偶、直系親屬所有，辦竣戶籍登記，無出租或供營業使用，且都市土地不逾3公畝、非都市土地不逾7公畝），地價稅可享千分之二的優惠稅率。',
        caseStudy: '屋主將戶籍遷入自有房屋且無出租營業，但未在每年開徵 40 日前（9月22日前）提出申請，當年地價稅仍會按一般用地稅率課徵，須於期限前申請才能自當年起適用優惠稅率。',
      },
    ],
  },
  {
    id: 'house-tax-act',
    category: '土地法與土地稅法概要',
    name: '房屋稅條例',
    lawUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=G0340083',
    summary: '規範附著於土地之各種房屋及增加該房屋使用價值之建築物課徵房屋稅。',
    keyArticles: [
      {
        art: '第 5 條與第 15 條（房屋使用情形變更申報與免徵／減徵）',
        plain: '房屋是住家、營業用還是非住家非營業用，稅率不同；如果使用情形改變，要在期限內申報，才能按有利稅率核課。',
        caseStudy: '原本作為工作室使用的房屋，改為單純自住使用，應注意申報期限以利適用較低之住家用稅率。',
      },
    ],
  },
  {
    id: 'deed-tax-act',
    category: '土地法與土地稅法概要',
    name: '契稅條例',
    lawUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=G0340095',
    summary: '規範不動產買賣、承典、交換、贈與、分割或因占有而取得所有權之契稅課徵。',
    keyArticles: [
      {
        art: '第 2 條與第 16 條（契稅課徵範圍與申報期限）',
        plain: '在尚未實施契稅地區以外的不動產移轉，買賣、贈與、交換、分割、承典或占有取得房屋時，要依法申報繳納契稅（注意：土地移轉課土地增值稅，房屋移轉則涉及契稅）。',
        caseStudy: '買賣共有房屋辦理分割，各人取得價值與原應有部分相當者，依規定免徵契稅；若有價值差額則就差額部分課徵。',
      },
    ],
  },
  {
    id: 'equalization-land-rights',
    category: '土地法與土地稅法概要',
    name: '平均地權條例',
    lawUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060034',
    summary: '規範規定地價、照價收買、漲價歸公、市地重劃與預售屋及新建成屋買賣管理。',
    keyArticles: [
      {
        art: '第 47 條之 3 與第 81 條之 2（實價登錄申報與預售屋換約限制）',
        plain: '不動產買賣成交案件，權利人及義務人應於買賣移轉登記申請時一併申報登錄資訊；預售屋或新建成屋買賣契約，除符合法定例外情形外，不得讓與或轉售第三人。',
        caseStudy: '簽訂預售屋買賣契約後，若非因配偶、直系血親、二親等內旁系血親或重大變故等法定情形，私下轉讓契約給他人，將面臨行政裁罰與契約轉讓效力限制。',
      },
    ],
  },
  {
    id: 'land-expropriation-act',
    category: '土地法與土地稅法概要',
    name: '土地徵收條例',
    lawUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0070019',
    summary: '規範國家因公益需要徵收私有土地之程序、補償標準、撤銷或廢止徵收及區段徵收。',
    keyArticles: [
      {
        art: '第 30 條（徵收補償地價標準）',
        plain: '被徵收的土地，原則上應按照徵收當期的「市價」補償其地價；市地重劃或區段徵收也有對應的抵價地或補償機制。',
        caseStudy: '政府因闢建道路徵收私有農地，地價補償係以徵收當期市價為準，地主如對補償價額有異議，可依法定救濟程序提出異議或複估。',
      },
    ],
  },
  {
    id: 'regional-plan-act',
    category: '土地利用法規',
    name: '區域計畫法',
    lawUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0070031',
    summary: '促進土地及天然資源之保育利用，人口及產業活動之合理分布，並劃定非都市土地使用分區。',
    keyArticles: [
      {
        art: '第 15 條與第 21 條（非都市土地分區編定與違反使用管制處罰）',
        plain: '非都市土地劃定特定農業區、一般農業區、工業區等使用分區，並編定各種使用地；沒照核定用途使用，會被罰鍰、限期改正、停止使用或恢復原狀。',
        caseStudy: '在特定農業區的農牧用地上擅自違規填土興建工廠或營業設施，主管機關可依法裁處罰鍰並命限期恢復原狀。',
      },
    ],
  },
  {
    id: 'urban-plan-act',
    category: '土地利用法規',
    name: '都市計畫法',
    lawUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0070001',
    summary: '改善都市居民生活環境，並促進市鎮有計畫之均衡發展，涵蓋土地使用分區管制與公共設施保留地。',
    keyArticles: [
      {
        art: '第 32 條至第 41 條（土地使用分區管制與建蔽率、容積率）',
        plain: '都市計畫區內會劃分住宅區、商業區、工業區等，每一種分區都有自己的建蔽率、容積率與可使用項目限制，買地蓋屋前一定要查分區使用管制。',
        caseStudy: '某筆土地位於都市計畫住宅區，想開設大型製造工廠或特定高污染行業，可能因違反住宅區土地使用分區管制而無法核准。',
      },
    ],
  },
  {
    id: 'non-urban-land-use-rules',
    category: '土地利用法規',
    name: '非都市土地使用管制規則',
    lawUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060044',
    summary: '明定非都市土地各使用分區與各種使用地容許作何種使用及建蔽率、容積率上限。',
    keyArticles: [
      {
        art: '第 6 條與附表一（容許使用項目及建蔽率、容積率）',
        plain: '同一塊地就算都是「甲種建築用地」，在不同使用分區內能容許的項目和建蔽率、容積率也不同，需對照附表一檢核。',
        caseStudy: '經紀人帶看非都市土地時，不能只看「建地」二字就以為什麼都能蓋，必須查明使用分區、使用地類別及容許使用條件。',
      },
    ],
  },
  {
    id: 'broker-management-act',
    category: '不動產經紀相關法規',
    name: '不動產經紀業管理條例',
    lawUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060053',
    summary: '規範經紀業許可、營業保證金、經紀人員資格、說明書簽章、廣告真實與不動產說明書。',
    keyArticles: [
      {
        art: '第 21 條與第 22 條（廣告真實義務與不動產說明書應記載及簽章）',
        plain: '經紀業刊登廣告及銷售內容應與事實相符，並註明經紀業名稱；不動產說明書於提供解說前應經「經紀人」簽章，且買賣雙方在招標或訂定契約時應由經紀人簽章。',
        caseStudy: '銷售人員拿著未經不動產經紀人簽章的不動產說明書向買方解說，或廣告面積灌水與實際不符，都可能觸犯本條例並受主管機關懲戒或罰鍰。',
      },
    ],
  },
  {
    id: 'fair-trade-act',
    category: '不動產經紀相關法規',
    name: '公平交易法',
    lawUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=J0150002',
    summary: '維護交易秩序與消費者利益，確保自由與公平競爭，禁止虛偽不實或引人錯誤之表示或表徵。',
    keyArticles: [
      {
        art: '第 21 條（事業不得為虛偽不實或引人錯誤之表示或表徵）',
        plain: '建案或經紀業在廣告、DM、樣品屋或網路貼文上，對房屋價格、數量、內容、用途、位置或可合法使用範圍不能誇大不實。',
        caseStudy: '建商把不能作住宅使用的夾層、法定空地或防空避難室裝潢成樣品屋並宣稱可作居室使用，足以引起一般消費者錯誤認知，即有違反公平交易法第21條之虞。',
      },
    ],
  },
  {
    id: 'consumer-protection-act',
    category: '不動產經紀相關法規',
    name: '消費者保護法',
    lawUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=J0170001',
    summary: '保護消費者權益，規範定型化契約條款審閱期、定型化契約應記載及不得記載事項。',
    keyArticles: [
      {
        art: '第 11 條之 1 與第 12 條（契約審閱期與定型化契約平等互惠原則）',
        plain: '企業經營者與消費者訂立定型化契約前，應給予消費者合理審閱期間（例如預售屋買賣契約審閱期不得少於五日）；違反誠信原則對消費者顯失公平者，該條款無效。',
        caseStudy: '買方在預售屋現場被要求「不簽約就不退訂金」或「當場放棄審閱期才能保留戶別」，可能侵害消費者審閱權與定型化契約保障。',
      },
    ],
  },
  {
    id: 'valuation-rules',
    category: '不動產估價技術規則',
    name: '不動產估價技術規則',
    lawUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060058',
    summary: '規範不動產估價三大基本方法：比較法、收益法、成本法（含折舊計算與價格日期）。',
    keyArticles: [
      {
        art: '第 18 條至第 69 條（比較法、收益法、成本法運用要點）',
        plain: '比較法看附近成交案例做個別與區域因素調整；收益法看未來淨收益與收益資本化率折現；成本法看重建或重置成本扣掉累積折舊加上土地價格。',
        caseStudy: '評估具穩定租金收入的商用店面時，常搭配「收益法」推算收益價格；評估老舊透天或特殊建物時，則會檢視「成本法」的累積折舊與「比較法」的實例調整。',
      },
    ],
  },
];

const PRACTICE_QUESTIONS = [
  {
    id: 'q1',
    lawName: '民法',
    question: '甲將所有之 A 地出賣於乙，並已交付土地，但尚未辦理所有權移轉登記。下列敘述何者正確？',
    options: [
      '乙已取得 A 地所有權',
      '甲乙間之買賣契約有效，但乙尚未取得 A 地所有權',
      '買賣契約因未登記而無效',
      '乙可不經登記直接對抗第三人',
    ],
    answerIndex: 1,
    explanation: '不動產物權之移轉須經登記始生效力（民法第758條），但債權契約（買賣契約）不以登記為生效要件，故契約有效，惟乙尚未取得所有權。',
  },
  {
    id: 'q2',
    lawName: '不動產經紀業管理條例',
    question: '不動產說明書於提供解說前，應由下列何者簽章？',
    options: [
      '僅由不動產經紀營業員簽章即可',
      '僅由地政士簽章即可',
      '由不動產經紀人簽章',
      '僅由委託人簽章即可',
    ],
    answerIndex: 2,
    explanation: '依不動產經紀業管理條例第22條規定，不動產說明書應經經紀人簽章。',
  },
  {
    id: 'q3',
    lawName: '土地稅法',
    question: '自用住宅用地之地價稅優惠稅率為多少？',
    options: [
      '千分之二',
      '千分之十',
      '百分之二',
      '千分之十五',
    ],
    answerIndex: 0,
    explanation: '符合自用住宅用地要件者，其地價稅按千分之二課徵（土地稅法第17條）。',
  },
  {
    id: 'q4',
    lawName: '土地法',
    question: '共有土地依土地法第34條之1第1項規定處分時，下列何種同意比例符合法定門檻？',
    options: [
      '共有人過半數，但其應有部分合計未過半數',
      '共有人未過半數，且其應有部分合計為二分之一',
      '應有部分合計逾三分之二（其共有人數不予計算）',
      '須全體共有人一致同意',
    ],
    answerIndex: 2,
    explanation: '土地法第34條之1第1項規定，處分共有土地應以共有人過半數且其應有部分合計過半數，或應有部分合計逾三分之二者為之，其共有人數不予計算。',
  },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('laws'); // 'laws' | 'quiz' | 'notes'
  const [selectedCategory, setSelectedCategory] = useState('全部');
  const [searchText, setSearchText] = useState('');
  const [selectedLawId, setSelectedLawId] = useState(LAWS_14[0].id);

  // 測驗狀態
  const [qIndex, setQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [wrongIds, setWrongIds] = useState([]);
  const [streakDays, setStreakDays] = useState(1);

  // 雲端筆記狀態
  const [personalNote, setPersonalNote] = useState('');
  const [saveStatus, setSaveStatus] = useState('');

  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      if (currentUser && db) {
        try {
          const ref = doc(db, 'users', currentUser.uid, 'studyData', 'profile');
          const snap = await getDoc(ref);
          if (snap.exists()) {
            const data = snap.data();
            if (Array.isArray(data.wrongIds)) setWrongIds(data.wrongIds);
            if (typeof data.streakDays === 'number') setStreakDays(data.streakDays);
            if (typeof data.personalNote === 'string') setPersonalNote(data.personalNote);
          }
        } catch (e) {
          console.error('讀取雲端紀錄失敗:', e);
        }
      }
    });
    return () => unsub();
  }, []);

  const syncStudyData = async (nextWrongIds, nextNote, nextStreak = streakDays) => {
    if (!user || !db) return;
    try {
      setSaveStatus('儲存中...');
      const ref = doc(db, 'users', user.uid, 'studyData', 'profile');
      await setDoc(
        ref,
        {
          wrongIds: nextWrongIds,
          personalNote: nextNote,
          streakDays: nextStreak,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      setSaveStatus('已同步至個人 Firebase 雲端');
      setTimeout(() => setSaveStatus(''), 2500);
    } catch (e) {
      setSaveStatus('雲端同步失敗（請確認 Firestore 規則）');
    }
  };

  const handleGoogleLogin = async () => {
    if (!auth) return;
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (e) {
      alert('Google 登入未完成：' + (e?.message || '請確認 Firebase 已授權此網域'));
    }
  };

  const handleLogout = async () => {
    if (!auth) return;
    await signOut(auth);
  };

  const categories = useMemo(() => {
    const set = new Set(LAWS_14.map((l) => l.category));
    return ['全部', ...Array.from(set)];
  }, []);

  const filteredLaws = useMemo(() => {
    return LAWS_14.filter((law) => {
      const matchCat = selectedCategory === '全部' || law.category === selectedCategory;
      const kw = searchText.trim().toLowerCase();
      if (!kw) return matchCat;
      const inName = law.name.toLowerCase().includes(kw) || law.summary.toLowerCase().includes(kw);
      const inArt = law.keyArticles.some(
        (a) =>
          a.art.toLowerCase().includes(kw) ||
          a.plain.toLowerCase().includes(kw) ||
          a.caseStudy.toLowerCase().includes(kw)
      );
      return matchCat && (inName || inArt);
    });
  }, [selectedCategory, searchText]);

  const activeLaw = useMemo(() => {
    return filteredLaws.find((l) => l.id === selectedLawId) || filteredLaws[0] || LAWS_14[0];
  }, [filteredLaws, selectedLawId]);

  const currentQuestion = PRACTICE_QUESTIONS[qIndex];

  const handleChooseOption = (idx) => {
    if (selectedOption !== null) return;
    setSelectedOption(idx);
    if (idx !== currentQuestion.answerIndex) {
      const updated = Array.from(new Set([...wrongIds, currentQuestion.id]));
      setWrongIds(updated);
      syncStudyData(updated, personalNote);
    }
  };

  const handleNextQuestion = () => {
    setSelectedOption(null);
    setQIndex((prev) => (prev + 1) % PRACTICE_QUESTIONS.length);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {firebaseInitError && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>雲端初始化提示：{firebaseInitError}（法規與練習題仍可正常瀏覽）</span>
        </div>
      )}

      {/* 頂部導覽列 */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold">
              房
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">不動產經紀人備考練功房</h1>
              <p className="text-xs text-slate-500">14 大考試法規白話解說・案例解析・雲端錯題筆記</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 text-xs bg-orange-50 text-orange-700 px-3 py-1.5 rounded-full border border-orange-200">
              <Flame className="w-3.5 h-3.5" />
              <span>錯題數：{wrongIds.length} 題</span>
            </div>

            {authLoading ? (
              <span className="text-xs text-slate-400">載入中...</span>
            ) : user ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-700 bg-slate-100 px-3 py-1.5 rounded-full">
                  {user.displayName || user.email}
                </span>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  登出
                </button>
              </div>
            ) : (
              <button
                onClick={handleGoogleLogin}
                className="inline-flex items-center gap-1.5 text-xs font-medium bg-indigo-600 text-white px-3.5 py-2 rounded-lg hover:bg-indigo-700 transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                Google 登入存雲端
              </button>
            )}
          </div>
        </div>

        {/* 功能分頁 */}
        <div className="max-w-6xl mx-auto px-4 flex gap-2 border-t border-slate-100">
          <button
            onClick={() => setActiveTab('laws')}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition ${
              activeTab === 'laws'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Scale className="w-4 h-4" />
            14 大法規白話館
          </button>
          <button
            onClick={() => setActiveTab('quiz')}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition ${
              activeTab === 'quiz'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Award className="w-4 h-4" />
            實戰題庫與錯題本
          </button>
          <button
            onClick={() => setActiveTab('notes')}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition ${
              activeTab === 'notes'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4" />
            個人考前筆記
          </button>
        </div>
      </header>

      {/* 主內容區 */}
      <main className="max-w-6xl mx-auto px-4 py-6">
        {activeTab === 'laws' && (
          <div className="space-y-5">
            {/* 搜尋與科目篩選 */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="搜尋法規名稱、條文關鍵字（例如：登記、自用住宅、廣告、共有、容積率）..."
                  className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`text-xs px-3 py-1.5 rounded-full border transition ${
                      selectedCategory === cat
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* 左右雙欄：14 大法規清單 + 白話與案例詳情 */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <aside className="lg:col-span-4 space-y-2">
                {filteredLaws.map((law) => {
                  const isSelected = activeLaw?.id === law.id;
                  return (
                    <button
                      key={law.id}
                      onClick={() => setSelectedLawId(law.id)}
                      className={`w-full text-left p-3.5 rounded-xl border transition ${
                        isSelected
                          ? 'bg-indigo-50 border-indigo-400 shadow-xs'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-[11px] font-medium text-indigo-600 mb-0.5">{law.category}</div>
                      <div className="font-bold text-slate-900">{law.name}</div>
                      <div className="text-xs text-slate-500 line-clamp-2 mt-1">{law.summary}</div>
                    </button>
                  );
                })}
              </aside>

              <section className="lg:col-span-8 space-y-4">
                {activeLaw && (
                  <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                      <div>
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700">
                          {activeLaw.category}
                        </span>
                        <h2 className="text-2xl font-bold text-slate-900 mt-2">{activeLaw.name}</h2>
                        <p className="text-sm text-slate-600 mt-1">{activeLaw.summary}</p>
                      </div>
                      <a
                        href={activeLaw.lawUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-2 rounded-lg transition"
                      >
                        <span>全國法規資料庫全文</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>

                    <div className="space-y-4">
                      {activeLaw.keyArticles.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5"
                        >
                          <div className="font-bold text-slate-900 flex items-center gap-2">
                            <BookOpen className="w-4 h-4 text-indigo-600 shrink-0" />
                            <span>{item.art}</span>
                          </div>
                          <div className="text-sm text-slate-800 leading-relaxed">
                            <span className="font-semibold text-emerald-700 mr-1.5">[白話拆解]</span>
                            {item.plain}
                          </div>
                          <div className="text-sm text-slate-700 bg-white p-3 rounded-lg border border-slate-200/70 leading-relaxed">
                            <span className="font-semibold text-amber-700 mr-1.5 inline-flex items-center gap-1">
                              <Sparkles className="w-3.5 h-3.5" />
                              實務／考題案例：
                            </span>
                            {item.caseStudy}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {activeTab === 'quiz' && (
          <div className="max-w-3xl mx-auto space-y-5">
            <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md">
                  所屬法規：{currentQuestion.lawName}
                </span>
                <span>
                  第 {qIndex + 1} / {PRACTICE_QUESTIONS.length} 題
                </span>
              </div>

              <h2 className="text-lg font-bold text-slate-900 leading-snug">
                {currentQuestion.question}
              </h2>

              <div className="space-y-2.5">
                {currentQuestion.options.map((opt, idx) => {
                  const isPicked = selectedOption === idx;
                  const isRight = idx === currentQuestion.answerIndex;
                  let btnClass = 'bg-white border-slate-200 hover:bg-slate-50 text-slate-800';
                  if (selectedOption !== null) {
                    if (isRight) {
                      btnClass = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-medium';
                    } else if (isPicked) {
                      btnClass = 'bg-rose-50 border-rose-500 text-rose-900';
                    }
                  }
                  return (
                    <button
                      key={idx}
                      onClick={() => handleChooseOption(idx)}
                      className={`w-full text-left p-3.5 rounded-xl border text-sm transition flex items-center justify-between ${btnClass}`}
                    >
                      <span>
                        {String.fromCharCode(65 + idx)}. {opt}
                      </span>
                      {selectedOption !== null && isRight && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null && (
                <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 text-sm text-slate-800 space-y-2">
                  <div className="font-bold text-indigo-900">解析說明</div>
                  <p className="leading-relaxed">{currentQuestion.explanation}</p>
                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={handleNextQuestion}
                      className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 transition"
                    >
                      下一題
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200">
              <h3 className="text-sm font-bold text-slate-900 mb-2">
                錯題紀錄（目前共 {wrongIds.length} 題）
              </h3>
              {wrongIds.length === 0 ? (
                <p className="text-xs text-slate-500">目前尚無錯題，繼續保持！</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {wrongIds.map((wid) => {
                    const q = PRACTICE_QUESTIONS.find((item) => item.id === wid);
                    return (
                      <span
                        key={wid}
                        className="text-xs bg-rose-50 text-rose-700 border border-rose-200 px-2.5 py-1 rounded-full"
                      >
                        {q ? `${q.lawName}：${q.question.slice(0, 14)}...` : wid}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'notes' && (
          <div className="max-w-3xl mx-auto bg-white p-6 rounded-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">個人考前筆記</h2>
                <p className="text-xs text-slate-500">
                  {user
                    ? '已登入 Google 帳號，筆記可同步儲存至個人 Firebase 雲端'
                    : '尚未登入 Google 帳號，登入後可將筆記永久存至雲端'}
                </p>
              </div>
              {saveStatus && <span className="text-xs text-indigo-600 font-medium">{saveStatus}</span>}
            </div>

            <textarea
              rows={10}
              value={personalNote}
              onChange={(e) => setPersonalNote(e.target.value)}
              placeholder="在這裡寫下你的法條記憶口訣、稅率重點或易混淆觀念..."
              className="w-full p-3.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />

            <div className="flex justify-end">
              <button
                onClick={() => syncStudyData(wrongIds, personalNote)}
                disabled={!user}
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:bg-slate-300 transition"
              >
                {user ? '儲存筆記至雲端' : '請先登入 Google 帳號'}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
