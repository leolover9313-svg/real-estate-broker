import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signOut
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  onSnapshot
} from 'firebase/firestore';
import {
  Sparkles,
  CheckCircle2,
  XCircle,
  ExternalLink,
  RefreshCw,
  Calendar,
  Flame,
  HelpCircle,
  Bookmark,
  MessageSquareHeart,
  ChevronRight,
  Search,
  AlertTriangle,
  Lightbulb,
  Trophy,
  Home,
  Trash2,
  Plus,
  Clock,
  ShieldCheck,
  Layers,
  Cloud,
  CloudOff,
  LogIn,
  LogOut,
  UserCheck
} from 'lucide-react';

// ============================================================================
// 0. Firebase 初始化（嚴格遵循環境變數與安全初始化規範）
// ============================================================================
const firebaseConfig =
  typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

// ============================================================================
// 1. 結構化法規資料庫（嚴格標註：全國法規資料庫 https://law.moj.gov.tw）
// ============================================================================
const LAW_CATEGORIES = [
  '全部法規',
  '民法',
  '土地法',
  '土地稅法',
  '房屋稅條例',
  '契稅條例',
  '平均地權條例',
  '土地徵收條例',
  '區域計畫法',
  '都市計畫法',
  '非都市土地使用管制規則',
  '不動產經紀業管理條例',
  '公平交易法',
  '消費者保護法',
  '不動產估價技術規則'
];

const LAWS_DATA = [
  {
    id: 'law-1',
    category: '不動產經紀業管理條例',
    lawName: '不動產經紀業管理條例',
    article: '第 23 條',
    source: '全國法規資料庫（https://law.moj.gov.tw/Index.aspx）',
    searchUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060053',
    amendmentNote: '本條為經紀人核心執業義務條文，請對照全國法規資料庫確認最新施行細則與書表格式。',
    originalText:
      '經紀人員在執行業務過程中，應以不動產說明書向與委託人交易之相對人解說。前項說明書於提供解說前，應經委託人簽章。',
    plainExplanation: {
      summary: '帶看或簽約前，一定要拿「屋主（委託人）簽過名」的不動產說明書，向買方（交易相對人）完整說明屋況與產權！',
      elements: [
        '主體：執行業務的不動產經紀人員（包含經紀人與營業員）。',
        '時間點：在「執行業務過程中」，且必須在向買方（相對人）解說「之前」，先讓委託人簽章。',
        '核心文件：不動產說明書（內容包含產權、凶宅、漏水、都市計畫使用分區等）。'
      ],
      legalEffect: '若未經委託人簽章即解說，或未以說明書解說，依同條例第29條可處新台幣6萬元以上30萬元以下罰鍰。'
    },
    caseTemplates: [
      {
        title: '急著成交跳過屋主簽章',
        scenario: '營業員小陳接到一間熱門兩房委託，屋主王先生人還在國外，口頭在 LINE 說「你先帶看，說明書我下週回國再補簽」。小陳為了搶快，直接拿未經屋主簽章的不動產說明書向買方林小姐解說並收了斡旋金。',
        analysis: '小陳已違法！依不動產經紀業管理條例第23條第2項，說明書於「提供解說前」即應經委託人簽章，事後補簽無法免除未先簽章即解說之行政責任。'
      },
      {
        title: '口頭保證頂樓沒有漏水',
        scenario: '買方看屋時詢問頂樓是否有漏水紀錄，經紀人員未拿出不動產說明書解說，僅口頭拍胸脯保證「絕對沒問題，有問題我負責」。交屋後遇颱風嚴重漏水。',
        analysis: '經紀人員未依規定以不動產說明書向相對人解說，除面臨主管機關6萬至30萬元罰鍰外，經紀業與經紀人員亦須就故意或過失損害負連帶賠償責任（第26條）。'
      }
    ]
  },
  {
    id: 'law-2',
    category: '平均地權條例',
    lawName: '平均地權條例',
    article: '第 47-4 條',
    source: '全國法規資料庫（https://law.moj.gov.tw/Index.aspx）',
    searchUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060009',
    amendmentNote: '修法新增「限制預售屋及新建成屋換約轉售」重磅條文，必考重點！請留意內政部公告之例外情形。',
    originalText:
      '預售屋或新建成屋買賣契約之買受人，於簽訂買賣契約後，不得讓與或轉售買賣契約與第三人，並不得自行或委託刊登讓與或轉售廣告。但配偶、直系血親或二親等內旁系血親間之讓與或轉售；或其他中央主管機關公告得讓與或轉售之情形並經直轄市、縣（市）主管機關核准者，不在此限。',
    plainExplanation: {
      summary: '買了預售屋或新建成屋簽約後，原則上「不能轉賣契約（換約）」，也不能上網刊登轉售廣告，除非是轉給特定親屬或符合政府公告的特殊困難情形並經核准。',
      elements: [
        '適用標的：預售屋或新建成屋（領得使用執照且尚未辦竣建物所有權第一次登記）買賣契約。',
        '禁止行為：簽約後讓與/轉售契約給第三人；自行或委託刊登轉售廣告。',
        '免經核准例外：轉讓給「配偶、直系血親、二親等內旁系血親（如兄弟姊妹）」。',
        '須經核准例外：非自願離職、重大傷病、家庭變故等中央主管機關公告情形，且須向縣市政府核准（全國每2年以1戶為限）。'
      ],
      legalEffect: '違規轉售或刊登廣告者，依同條例第81-3條，按戶（棟）處新台幣50萬元以上300萬元以下罰鍰。'
    },
    caseTemplates: [
      {
        title: '幫客戶在社群貼出「平轉換約」訊息',
        scenario: '投資客張先生在簽訂預售屋買賣契約3個月後，因資金吃緊，請仲介小美在臉書社團貼文「建案A棟8樓平轉讓售，意者私訊」。',
        analysis: '張先生與受託刊登廣告的仲介小美皆觸法！第47-4條明確禁止「自行或委託刊登讓與或轉售廣告」，且平轉（無賺差價）同樣在禁止之列，將按戶處50萬至300萬元罰鍰。'
      },
      {
        title: '哥哥把預售屋契約無償轉讓給妹妹',
        scenario: '林先生簽約買了一戶預售屋，半年後決定將該預售屋買賣契約轉讓給親妹妹。兩人直接辦理契約更名，未向縣市政府申請核准。',
        analysis: '合法！妹妹屬於「二親等內旁系血親」，屬於第47-4條但書前段規定之法定例外，無須經直轄市、縣（市）主管機關核准即可讓與。'
      }
    ]
  },
  {
    id: 'law-3',
    category: '民法',
    lawName: '民法',
    article: '第 249 條',
    source: '全國法規資料庫（https://law.moj.gov.tw/Index.aspx）',
    searchUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=B0000001',
    amendmentNote: '民法債編定金效力為不動產買賣實務與考試常客，務必區分「誰可歸責」與「不可歸責」。',
    originalText:
      '定金，除當事人另有訂定外，適用左列之規定：一、契約履行時，定金應返還或作為給付之一部。二、契約因可歸責於付定金當事人之事由，致不能履行時，定金不得請求返還。三、契約因可歸責於受定金當事人之事由，致不能履行時，該當事人應加倍返還其所受之定金。四、契約因不可歸責於雙方當事人之事由，致不能履行時，定金應返還之。',
    plainExplanation: {
      summary: '買方付定金後：順利成交就抵房價；買方反悔不買，定金沒收；屋主反悔不賣，要賠買方「兩倍」定金；天災等不可抗力導致無法成交，原封不動退還定金。',
      elements: [
        '付定金方（通常為買方）違約：定金被沒收（不得請求返還）。',
        '受定金方（通常為賣方）違約：應「加倍返還」所受定金（即退還原定金 + 再賠一倍）。',
        '雙方皆無過失（如標的物因地震全毀）：定金原數返還。'
      ],
      legalEffect: '除非雙方在契約中另有特別約定（例如違約金上限），否則一律依民法第249條處理定金去留。'
    },
    caseTemplates: [
      {
        title: '簽約前夕標的物遭鄰火波及燒毀',
        scenario: '買方趙先生已支付50萬元定金購買一棟透天厝，約定下週辦理過戶。不料週末隔壁工廠發生大火延燒，導致該透天厝全毀無法居住，經鑑定火警完全是隔壁工廠疏失，買賣雙方均無過失。',
        analysis: '依民法第249條第4款，契約因「不可歸責於雙方當事人」之事由致不能履行時，賣方應將50萬元定金全數返還給趙先生，無須加倍賠償，買方也不會被沒收。'
      }
    ]
  },
  {
    id: 'law-4',
    category: '土地法',
    lawName: '土地法',
    article: '第 34-1 條',
    source: '全國法規資料庫（https://law.moj.gov.tw/Index.aspx）',
    searchUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060001',
    amendmentNote: '多數決處分共有土地核心法條，注意「人數與應有部分過半」或「應有部分逾三分之二」之門檻，以及優先購買權通知義務。',
    originalText:
      '共有土地或建築改良物，其處分、變更及設定地上權、農育權、不動產役權或典權，應以共有人過半數及其應有部分合計過半數之同意行之。但其應有部分合計逾三分之二者，其人數不予計算。共有人依前項規定為處分、變更或設定負擔時，應事先以書面通知他共有人；其不能以書面通知者，應公告之。……共有人出賣其應有部分時，他共有人得以同一價格共同或單獨優先承購。',
    plainExplanation: {
      summary: '幾個人共同持有一塊地或一間房，想賣掉整個不動產時，不用全部人點頭！只要「人數過半＋持分過半」，或是「持分超過 2/3（人數不用算）」就可以賣，但必須事先書面通知其他不同意的共有人，且其他共有人有「優先購買權」。',
      elements: [
        '多數決門檻A：共有人人數過半數（>1/2）且應有部分合計過半數（>1/2）。',
        '多數決門檻B：應有部分合計逾三分之二（>2/3，注意是「逾」不含剛好2/3），此時人數不予計算。',
        '程序義務：必須「事先」以書面通知他共有人（不能通知才公告）。',
        '優先購買權：他共有人得以同一價格優先承購（此為債權效力）。'
      ],
      legalEffect: '符合門檻並完成通知與提存等程序後，少數共有人即使不蓋章，多數共有人仍可代理全體辦理移轉登記。'
    },
    caseTemplates: [
      {
        title: '四人共有土地的處分門檻計算',
        scenario: '甲、乙、丙、丁四人共有一筆建地，應有部分分別為：甲 1/2、乙 1/6、丙 1/6、丁 1/6。現在甲與乙想把整筆土地賣給建商，丙與丁反對。',
        analysis: '甲與乙合計人數為 2/4（未過半數，因為剛好一半不算過半），且合計應有部分為 1/2 + 1/6 = 2/3（未「逾」三分之二，剛好 2/3 也不算超過）。因此甲乙兩人皆未達土地法第34-1條門檻，無法處分整筆土地！至少需再爭取丙或丁其中一人同意。'
      }
    ]
  },
  {
    id: 'law-5',
    category: '土地稅法',
    lawName: '土地稅法',
    article: '第 9 條 & 第 17 條',
    source: '全國法規資料庫（https://law.moj.gov.tw/Index.aspx）',
    searchUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=G0340089',
    amendmentNote: '地價稅「自用住宅用地」優惠稅率千分之二，請特別留意面積限制（都市3公畝、非都市7公畝）及「一處為限」的親屬設籍突破技巧。',
    originalText:
      '第9條：本法所稱自用住宅用地，指土地所有權人或其配偶、直系親屬於該地辦竣戶籍登記，且無出租或供營業用之住宅用地。\n第17條：合於左列規定之自用住宅用地，其地價稅按千分之二計徵：一、都市土地面積未超過三公畝部分。二、非都市土地面積未超過七公畝部分。……土地所有權人與其配偶及未成年之受扶養親屬，適用第一項自用住宅用地稅率繳納地價稅者，以一處為限。',
    plainExplanation: {
      summary: '地價稅一般稅率至少千分之十起跳，若符合「自用住宅用地」只要千分之二（差5倍！）。條件是：本人、配偶或直系親屬有設籍、沒出租也沒營業、都市土地3公畝（約90.75坪）內。雖然夫妻與未成年子女原則上只能算一處，但如果把「成年子女或父母」設籍在第二間房，就能突破一處限制！',
      elements: [
        '設籍人資格：土地所有權人、配偶、或「直系親屬」（含父母、祖父母、子女、孫子女，不含兄弟姊妹）。',
        '使用限制：無出租、無供營業使用，且地上建物須為本人、配偶或直系親屬所有。',
        '面積上限：都市土地 3 公畝（300平方公尺）；非都市土地 7 公畝（700平方公尺）。',
        '處數限制：本人、配偶及未成年受扶養親屬以「一處」為限（若由成年子女或父母設籍於他處，可不受一處限制）。'
      ],
      legalEffect: '須於每年地價稅開徵40日前（即9月22日前）提出申請，逾期申請者自申請之次年開始適用。'
    },
    caseTemplates: [
      {
        title: '名下有兩間房如何都適用千分之二地價稅？',
        scenario: '陳先生名下在台北市有A、B兩間住宅，皆無出租營業。陳先生與太太、就讀國中的兒子設籍在A屋；陳先生的父親（已退休）設籍在B屋，且兩屋都市土地面積合計未超過3公畝。',
        analysis: 'A、B兩屋皆可適用千分之二自用住宅用地稅率！因為陳先生夫妻及未成年兒子設籍在A屋（符合一處），而B屋由直系尊親屬（父親）辦竣戶籍登記，不受「本人、配偶及未成年受扶養親屬以一處為限」之限制。'
      }
    ]
  },
  {
    id: 'law-6',
    category: '房屋稅條例',
    lawName: '房屋稅條例',
    article: '第 5 條',
    source: '全國法規資料庫（https://law.moj.gov.tw/Index.aspx）',
    searchUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=G0340102',
    amendmentNote: '囤房稅2.0（房屋稅條例修正案）新增自住房屋「辦竣戶籍登記」要件及全國單一自住1%稅率，務必以最新條文為準！',
    originalText:
      '房屋稅依房屋現值，按下列稅率課徵之：一、住家用房屋：(一)供自住、公益出租人出租使用或以土地設定地上權之使用權房屋並供該使用權人自住使用者，為百分之一點二。但本人、配偶及未成年子女於全國僅持有一戶房屋，供自住且房屋現值在一定金額以下者，為百分之一。(二)前目以外，出租申報租賃所得達所得稅法第十四條第一項第五類規定之當地一般租金標準者或繼承取得之共有房屋，為百分之一點五至百分之二點四。(三)起造人持有使用執照所載用途為住家用之待銷售房屋，於起課房屋稅二年內，為百分之二至百分之三點六。(四)其他住家用房屋，為百分之二至百分之四點八。',
    plainExplanation: {
      summary: '房屋稅新制（囤房稅2.0）重點：1. 自住房屋現在「必須設立戶籍」才能享1.2%稅率（全國最多3戶）；2. 如果全家（本人、配偶、未成年子女）在全國只有1戶自住且現值在一定金額以下，稅率再降為 1%；3. 空屋或非自住多屋族則採全國歸戶累進重稅（2%~4.8%）。',
      elements: [
        '自住三要件：無出租或供營業 + 供本人、配偶或直系親屬實際居住並「辦竣戶籍登記」 + 本人、配偶及未成年子女全國合計3戶以內。',
        '全國單一自住優惠：僅1戶自住 + 房屋現值在地方政府公告標準以下 → 稅率 1%。',
        '非自住住家用（囤房稅）：採全國總歸戶，地方政府按戶數訂定差別稅率（2% ~ 4.8%）。'
      ],
      legalEffect: '自住房屋須於每年房屋稅開徵40日前（3月22日前）向當地主管稽徵機關申報，未辦竣戶籍登記者將被改按非自住高稅率課徵。'
    },
    caseTemplates: [
      {
        title: '買了自住屋卻忘了遷戶籍的代價',
        scenario: '王小姐婚後在桃園買了一間新成屋自住，夫妻倆實際每天住在裡面，也沒有出租，但因為懶得跑戶政事務所，兩人的戶籍仍留在台北娘家。',
        analysis: '依最新修正之房屋稅條例，自住房屋除了無出租營業、實際居住外，還必須「辦竣戶籍登記」。王小姐未遷入戶籍，該屋將無法適用1%或1.2%自住稅率，會被歸類為「其他住家用房屋」按2%至4.8%稅率課徵！'
      }
    ]
  },
  {
    id: 'law-7',
    category: '契稅條例',
    lawName: '契稅條例',
    article: '第 2 條 & 第 3 條',
    source: '全國法規資料庫（https://law.moj.gov.tw/Index.aspx）',
    searchUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=G0340104',
    amendmentNote: '注意「買賣、贈與、占有」契稅稅率為 6%，「典權」4%，「交換、分割」2%，且須在契約成立後 30 日內申報！',
    originalText:
      '第2條：不動產之買賣、承典、交換、贈與、分割或因占有而取得所有權者，均應申報繳納契稅。但在開徵土地增值稅區域之土地，免徵契稅。\n第3條：契稅稅率如下：一、買賣契稅為其契價百分之六。二、典權契稅為其契價百分之四。三、交換契稅為其契價百分之二。四、贈與契稅為其契價百分之六。五、分割契稅為其契價百分之二。六、占有契稅為其契價百分之六。',
    plainExplanation: {
      summary: '買房子過戶時，「土地」要繳土地增值稅，「房屋（建物）」則要繳契稅！買賣、贈與、占有的契稅稅率最高都是 6%，典權 4%，交換和分割只要 2%。記得要在簽約後 30 天內申報。',
      elements: [
        '課稅範圍：僅針對「房屋（不動產建物）」之移轉課徵；開徵土地增值稅區域之土地「免徵契稅」。',
        '三大稅率級距：買賣/贈與/占有（6%）、典權（4%）、交換/分割（2%）。',
        '納稅義務人：買賣契稅由「買受人」申報納稅；贈與契稅由「受贈人」申報納稅。'
      ],
      legalEffect: '納稅義務人應於不動產買賣、承典、交換、贈與及分割契約成立之日起，或因占有而依法申請為所有人之日起 30 日內，填具契稅申報書表向當地主管稽徵機關申報契稅。'
    },
    caseTemplates: [
      {
        title: '房地交易中土地與房屋稅負拆解',
        scenario: '林先生購買一戶中古公寓，土地移轉現值 300 萬元，房屋評定標準價格 100 萬元。代書向林先生說明過戶稅費。',
        analysis: '土地部分屬於開徵土地增值稅區域之土地，依契稅條例第2條但書「免徵契稅」；房屋部分則須按買賣契價（100萬元）× 6% = 6萬元繳納買賣契稅，由買受人林先生負擔。'
      }
    ]
  },
  {
    id: 'law-8',
    category: '不動產估價技術規則',
    lawName: '不動產估價技術規則',
    article: '第 14 條 & 第 18 條',
    source: '全國法規資料庫（https://law.moj.gov.tw/Index.aspx）',
    searchUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060072',
    amendmentNote: '估價三大方法（比較法、收益法、成本法）之定義與比較標的調整原則為估價概要核心考題。',
    originalText:
      '第14條：不動產估價師應兼採二種以上估價方法推算勘估標的價格。但因情況特殊不能採取二種以上方法估價並於估價報告書中敘明者，不在此限。\n第18條：比較法，指以比較標的價格為基礎，經比較、分析及調整等，以推算勘估標的價格之方法。依前項方法所求得之價格為比較價格。',
    plainExplanation: {
      summary: '估價師算房價不能只用一種方法猜，原則上要同時用「兩種以上」方法交叉驗證（除非情況特殊並在報告寫明原因）。而最常用的「比較法」，就是找附近條件類似的成交案例（比較標的），把樓層、屋齡、時間差等因素加減調整後，算出我們要估的房子價格（比較價格）。',
      elements: [
        '估價方法原則：應兼採「二種以上」估價方法（特殊情況須敘明）。',
        '三大基本方法：比較法（求比較價格）、收益法（求收益價格）、成本法（求成本價格）。',
        '比較法調整項目：情況調整、價格日期調整、區域因素調整、個別因素調整。'
      ],
      legalEffect: '若估價報告書僅採單一方法且未敘明特殊原因，即違反不動產估價技術規則規定。'
    },
    caseTemplates: [
      {
        title: '比較法中之「情況調整」判斷',
        scenario: '估價師在蒐集比較標的時，發現隔壁棟同格局房屋近期剛成交，但細查發現是「父親低價賣給兒子」的親友間特殊交易。',
        analysis: '親友間交易屬於價格偏離正常市場行情之特殊情況，若要選用為比較標的，必須先進行「情況調整」將價格修正為正常價格；若無法合理量化調整，則應予以排除不予採用。'
      }
    ]
  },
  {
    id: 'law-9',
    category: '消費者保護法',
    lawName: '消費者保護法',
    article: '第 11-1 條',
    source: '全國法規資料庫（https://law.moj.gov.tw/Index.aspx）',
    searchUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=J0170001',
    amendmentNote: '預售屋與成屋買賣定型化契約「審閱期」為必考重點，企業經營者不得以定型化契約條款使消費者拋棄審閱權！',
    originalText:
      '企業經營者與消費者訂立定型化契約前，應有三十日以內之合理期間，供消費者審閱全部條款內容。企業經營者以定型化契約條款使消費者拋棄前項權利者，無效。違反第一項規定者，其條款不構成契約之內容。但消費者得主張該條款仍構成契約之內容。',
    plainExplanation: {
      summary: '建商或仲介拿定型化契約給消費者簽名之前，必須給消費者「30天以內」的合理審閱期（例如內政部規定預售屋買賣定型化契約審閱期至少5日）。如果契約裡面偷偷寫「本人自願放棄審閱期」，這句話在法律上完全無效！',
      elements: [
        '審閱期間：訂立定型化契約「前」，應有 30 日以內之合理期間（依各行業應記載事項，不動產買賣通常為5日以上）。',
        '禁止拋棄：任何使消費者預先拋棄審閱權的定型化條款，一律「無效」。',
        '違反效果：建商未給審閱期，不利於消費者的條款「不構成契約內容」（消費者不受到拘束），但對消費者有利的條款，消費者仍可主張有效！'
      ],
      legalEffect: '保護消費者在資訊對等的情況下簽約，避免被現場銷售氣氛逼迫簽下不平等條約。'
    },
    caseTemplates: [
      {
        title: '預售屋接待中心現場要求「放棄審閱期」',
        scenario: '林小姐週末去預售屋接待中心看屋，代銷人員說「今天下訂現折20萬，但要馬上簽正式買賣契約，並在契約上勾選『已充分審閱並自願拋棄5日審閱期』」。林小姐簽約回家後發現契約對遲延交屋違約金計算極不合理。',
        analysis: '依消保法第11-1條，代銷以定型化契約條款使消費者拋棄審閱權利「無效」，且因未給予法定合理審閱期，該不合理遲延交屋條款「不構成契約之內容」，林小姐可主張依內政部公告之應記載事項計算遲延利息！'
      }
    ]
  },
  {
    id: 'law-10',
    category: '土地徵收條例',
    lawName: '土地徵收條例',
    article: '第 30 條',
    source: '全國法規資料庫（https://law.moj.gov.tw/Index.aspx）',
    searchUrl: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060034',
    amendmentNote: '被徵收土地之補償地價，已修正為按照徵收當期之「市價」補償（非公告土地現值），必考區分！',
    originalText:
      '被徵收之土地，應按照徵收當期之市價補償其地價。在都市計畫區內之公共設施保留地，應按毗鄰非公共設施保留地之平均市價補償其地價。前項市價，由直轄市、縣（市）主管機關提交地價評議委員會評定之。',
    plainExplanation: {
      summary: '政府徵收老百姓的土地，補償金不是用偏低的「公告土地現值」計算，而是要按照徵收當期的「正常市價」補償！如果是都市計畫裡的公共設施保留地（例如公園預定地），則比照旁邊非保留地的平均市價來算。',
      elements: [
        '一般被徵收土地：按徵收當期之「市價」補償地價。',
        '都市計畫區內公共設施保留地：按「毗鄰非公共設施保留地之平均市價」補償。',
        '評定機關：由直轄市、縣（市）主管機關提交「地價評議委員會」評定。'
      ],
      legalEffect: '確保被徵收人獲得相當於市場交易價值之合理補償，保障憲法財產權。'
    },
    caseTemplates: [
      {
        title: '道路拓寬徵收地價補償標準',
        scenario: '市政府為拓寬主要幹道，依法徵收陳老先生位於都市計畫區內之道路用地（公共設施保留地）。陳老先生擔心道路用地沒有交易行情，補償金會極低。',
        analysis: '依土地徵收條例第30條第1項後段，都市計畫區內之公共設施保留地，應按「毗鄰非公共設施保留地之平均市價」補償其地價，並由地價評議委員會評定，不會因本身是道路用地而被壓低補償基準。'
      }
    ]
  }
];

// ============================================================================
// 2. 案例劇場（情境案例自動產生器資料）
// ============================================================================
const CASE_GENERATOR_SCENARIOS = [
  {
    id: 'cg-1',
    topic: '買賣斡旋與定金',
    variants: [
      {
        buyer: '工程師張先生',
        seller: '退休教師李女士',
        property: '新北市板橋區三房電梯大樓（開價 2,200 萬元）',
        situation:
          '張先生透過仲介出價 2,050 萬元，並支付 10 萬元「斡旋金」。隔天李女士在斡旋書上正式簽名同意以 2,050 萬元出售，仲介隨即通知張先生。不料張先生當晚反悔，主張「我還沒簽正式買賣契約，斡旋金應該無條件退還給我！」',
        question: '如果你是承辦的不動產經紀人，以下哪項處理與法律判斷最正確？',
        options: [
          '同意張先生說法，因為尚未簽訂正式買賣契約，斡旋金必須全額無條件退還。',
          '向張先生說明：賣方已在斡旋書簽認同意，該 10 萬元已轉為「定金」，買方無故反悔不買，依民法第249條賣方得沒收該定金。',
          '要求李女士加倍返還 20 萬元給張先生以平息紛爭。',
          '將 10 萬元斡旋金直接充當仲介服務費沒收。'
        ],
        correctIndex: 1,
        explanation:
          '【法律與實務解析】依內政部不動產委託銷售定型化契約及民法第249條實務見解，當買方交付斡旋金委託仲介議價，一旦賣方於斡旋有效期間內「簽認承諾」買方出價條件時，買賣契約之重要之點已合致，該筆斡旋金即自動轉為「定金」。此時若因可歸責於付定金方（買方）之事由致不能履行，賣方得沒收定金。此外，仲介在收受斡旋金前，亦應盡告知買方得選擇使用內政部版「要約書」（免付斡旋金）之義務！',
        lawRef: '民法第 249 條、不動產經紀業管理條例第 22 條（全國法規資料庫）'
      },
      {
        buyer: '醫師娘林太太',
        seller: '建設公司高階主管陳先生',
        property: '台中市西屯區精裝修兩房（開價 1,680 萬元）',
        situation:
          '仲介帶看時，林太太表示有意願出價 1,580 萬元，但不想先拿現金出來。仲介便告訴她：「沒關係，那我們改簽內政部版『要約書』，不用付任何斡旋金。」陳先生簽認要約書後，林太太卻突然失聯拒絕簽約。',
        question: '簽署「要約書」後買方違約反悔，賣方陳先生可以怎麼主張權利？',
        options: [
          '因為沒收斡旋金，賣方完全沒有任何求償管道，只能自認倒楣。',
          '要約書簽認後即生契約成立效力，賣方得請求買方履行簽約義務，或依要約書約定請求損害賠償（通常約定為買賣總價一定比例之違約金）。',
          '仲介必須自掏腰包賠賣方 100 萬元。',
          '賣方可以直接去法院聲請把買方名下存款查封抵債。'
        ],
        correctIndex: 1,
        explanation:
          '【法律與實務解析】「要約書」雖然在議價階段無須支付現金，但同樣具有法律拘束力！一旦賣方在要約有效期限內承諾簽認，雙方意思表示即告合致，買方若無正當理由拒絕簽訂正式買賣契約，即構成債務不履行，賣方得依約請求履行或賠償損害。',
        lawRef: '民法第 153 條、內政部不動產買賣要約書範本（全國法規資料庫）'
      }
    ]
  },
  {
    id: 'cg-2',
    topic: '不動產說明書與凶宅揭露',
    variants: [
      {
        buyer: '首購族周小姐',
        seller: '投資客吳先生',
        property: '高雄市左營區屋齡 15 年大樓 7 樓',
        situation:
          '吳先生三個月前向法院拍賣標得該屋，現委託仲介出售。屋況調查表上，吳先生在「是否曾發生非自然身故（凶宅）」欄位勾選「不知悉」。然而仲介在向同棟管委會與鄰居打聽時，得知 5 年前前屋主曾於該屋主臥室燒炭身故。',
        question: '面對屋主勾選「不知悉」，但仲介已查知曾發生非自然身故，經紀人應如何處理？',
        options: [
          '既然屋主勾選不知悉，只要照屋主勾選的內容寫進不動產說明書就沒責任了。',
          '凶宅屬於重要交易資訊，經紀業負有「合理查證義務」，既已查知事實，應據實揭露於不動產說明書並向買方解說，不得隱匿。',
          '為了幫屋主賣好價錢，私下口頭跟買方暗示「風水不太好」，不要寫在書面上。',
          '只要超過 3 年就不算凶宅，無須告知買方。'
        ],
        correctIndex: 1,
        explanation:
          '【法律與實務解析】依不動產經紀業管理條例第23條、第24-2條及不動產說明書應記載及不得記載事項，建築改良物專有部分於賣方產權持有期間（以及經紀業依合理查證義務所能查知之範圍）是否曾發生兇殺、自殺、一氧化碳中毒或其他非自然死亡之情形，屬於影響交易價格與意願之重大瑕疵。經紀業不能僅以屋主勾選「不知悉」免責，既已向管委會查知，必須據實載明並解說！',
        lawRef: '不動產經紀業管理條例第 23 條、第 26 條、民法第 354 條（全國法規資料庫）'
      }
    ]
  },
  {
    id: 'cg-3',
    topic: '地價稅與納稅基準日',
    variants: [
      {
        buyer: '換屋族劉先生',
        seller: '地主黃伯伯',
        property: '台南市東區都市土地 2.5 公畝透天厝',
        situation:
          '劉先生於 115 年 10 月 1 日完成過戶取得該透天厝，隨即在 10 月 5 日將自己與配偶戶籍遷入，並於 10 月 15 日向稅捐稽徵處申請按「自用住宅用地稅率（千分之二）」課徵 115 年當年度之地價稅。',
        question: '請問 115 年當年度的地價稅，誰是納稅義務人？且當年度能否適用千分之二優惠稅率？',
        options: [
          '納稅義務人是新屋主劉先生，且 10 月已申請，115 年即可適用千分之二。',
          '地價稅以 8 月 31 日為納稅義務基準日，故 115 年納稅義務人為原屋主黃伯伯；且劉先生逾 9 月 22 日申請期限，須自次年（116 年）起才適用千分之二。',
          '由買賣雙方依持有天數分別向稅捐處繳納不同稅率。',
          '因為超過 9 月 22 日，劉先生永遠不能申請自用住宅稅率。'
        ],
        correctIndex: 1,
        explanation:
          '【法律與實務解析】依土地稅法施行細則第20條，地價稅每年徵收一次，以「8月31日」土地登記簿所載之所有權人為當年度納稅義務人（實務上買賣雙方雖會按交屋日分算稅費，但法律上納稅義務人仍是黃伯伯）。此外，依土地稅法第41條，適用特別稅率（千分之二）應於每年開徵40日前（即 9 月 22 日前）提出申請，逾期申請者自申請之次年期開始適用。',
        lawRef: '土地稅法第 17 條、第 41 條、土地稅法施行細則第 20 條（全國法規資料庫）'
      }
    ]
  },
  {
    id: 'cg-4',
    topic: '共有土地優先購買權競合',
    variants: [
      {
        buyer: '開發商大華建設',
        seller: '共有人甲（持分 1/3）',
        property: '桃園市中壢區共有農地（由甲、乙共有人及承租人丙耕作）',
        situation:
          '共有人甲未徵得另一共有人乙同意，決定將自己單獨的「應有部分 1/3」出賣給大華建設。此時另一共有人乙與該農地的三七五減租承租人丙，同時跳出來主張要以同一價格「優先購買」。',
        question: '依據土地法規定，共有人乙與承租人丙同時主張優先購買權時，誰的順位優先？',
        options: [
          '共有人乙優先（物權共有人大於承租人）。',
          '承租人丙優先（依土地法第107條耕地承租人優先購買權具物權效力，優先於共有人之債權效力優先購買權）。',
          '抽籤決定，兩人權利完全平等。',
          '大華建設出價較高，由大華建設取得，乙與丙皆無優先購買權。'
        ],
        correctIndex: 1,
        explanation:
          '【法律與實務解析】這是超級經典考點！共有土地之共有人出賣其應有部分時，他共有人依土地法第34-1條第4項有優先購買權（屬「債權效力」）；而耕地承租人依土地法第107條亦有優先購買權（屬「物權效力」）。當兩者競合時，具物權效力之「耕地承租人丙」優先於具債權效力之「他共有人乙」！',
        lawRef: '土地法第 34-1 條第 4 項、土地法第 107 條（全國法規資料庫）'
      }
    ]
  }
];

// ============================================================================
// 3. 近十年考古題彙整（105～114年精選，含擬答、擬答成因與考點講解）
// ============================================================================
const PAST_EXAMS_DATA = [
  {
    id: 'exam-114-1',
    year: '114年',
    subject: '不動產經紀相關法規概要',
    lawTag: '不動產經紀業管理條例',
    type: '選擇題',
    question:
      '依不動產經紀業管理條例規定，經紀業設立之營業處所，其經紀人設置之標準，下列敘述何者正確？',
    options: [
      '每二十名營業員應設置經紀人一人；超過二十名者，每增加二十名，應增設經紀人一人。',
      '每十名營業員應設置經紀人一人；超過十名者，每增加十名，應增設經紀人一人。',
      '每十五名營業員應設置經紀人一人；超過十五名者，每增加十五名，應增設經紀人一人。',
      '每一營業處所無論營業員人數多寡，僅需設置專任經紀人一人即可。'
    ],
    correctOption: 0,
    suggestedAnswer: '正確答案：(A) 每二十名營業員應設置經紀人一人；超過二十名者，每增加二十名，應增設經紀人一人。',
    answerOriginAndExplanation: {
      whyThisAnswer:
        '依據《不動產經紀業管理條例》第 11 條第 1 項及第 2 項明文規定：「經紀業設立之營業處所至少應置經紀人一人。但非常態營業處所，其所銷售總金額達新臺幣六億元以上，該處所至少應置專業經紀人二人。營業處所經紀營業員數每逾二十名時，應增設經紀人一人。」換言之，1～20名營業員需1位經紀人，第21名起需2位經紀人，第41名起需3位經紀人。',
      examTrap:
        '【命題陷阱剖析】\n1. 數字混淆：考生常將「20名營業員配1名經紀人」與「非常態營業處所銷售總金額達6億元置2人」混淆。\n2. 邊界值陷阱：條文寫「每『逾』二十名時增設一人」，代表剛好20名營業員時，仍然只需要1名經紀人，第21名才需要第2名！',
      relatedLaws: '不動產經紀業管理條例第 11 條（全國法規資料庫）'
    }
  },
  {
    id: 'exam-113-2',
    year: '113年',
    subject: '土地法與土地相關稅法概要',
    lawTag: '平均地權條例',
    type: '選擇題',
    question:
      '依平均地權條例規定，預售屋或新建成屋買賣契約之買受人，於簽訂買賣契約後，原則上不得讓與或轉售買賣契約與第三人。但下列何種親屬間之讓與或轉售，無須經直轄市、縣（市）主管機關核准即可為之？',
    options: [
      '表兄弟姊妹',
      '配偶、直系血親或二親等內旁系血親',
      '三親等內旁系血親（如叔伯姑舅）',
      '配偶之父母（岳父母、公婆）之兄弟姊妹'
    ],
    correctOption: 1,
    suggestedAnswer: '正確答案：(B) 配偶、直系血親或二親等內旁系血親。',
    answerOriginAndExplanation: {
      whyThisAnswer:
        '依據《平均地權條例》第 47-4 條第 1 項但書規定：「但配偶、直系血親或二親等內旁系血親間之讓與或轉售；或其他中央主管機關公告得讓與或轉售之情形並經直轄市、縣（市）主管機關核准者，不在此限。」立法理由在於考量家庭成員間財產分配或相互扶持之正當需求，無炒作疑慮，故直接排除適用。',
      examTrap:
        '【命題陷阱剖析】\n1. 親等計算陷阱：「表兄弟姊妹」為四親等旁系血親；「叔伯姑舅」為三親等旁系血親，皆不在免核准名單內！\n2. 姻親混淆：直系姻親（如公婆、岳父母）並不包含在「直系血親或二親等內旁系血親」中，考題常故意放入「三親等」或「姻親」誘導選錯。',
      relatedLaws: '平均地權條例第 47-4 條、第 81-3 條（全國法規資料庫）'
    }
  },
  {
    id: 'exam-112-3',
    year: '112年',
    subject: '民法概要',
    lawTag: '民法',
    type: '選擇題',
    question:
      '甲將其所有之A屋出售予乙，雙方已訂立買賣契約，但尚未辦理所有權移轉登記，亦未交付A屋。嗣後A屋因不可歸責於雙方當事人之事由（如強烈地震）而全毀。下列敘述何者正確？',
    options: [
      '乙仍應支付全部買賣價金予甲，因買賣契約已成立。',
      '甲免除交付及移轉A屋所有權之義務，乙亦免除支付價金之義務；若乙已先給付部分價金，得依不當得利請求返還。',
      '甲應負債務不履行之損害賠償責任。',
      '乙得請求甲加倍返還已支付之全部價金。'
    ],
    correctOption: 1,
    suggestedAnswer: '正確答案：(B) 甲免除交付及移轉A屋所有權之義務，乙亦免除支付價金之義務；若乙已先給付部分價金，得依不當得利請求返還。',
    answerOriginAndExplanation: {
      whyThisAnswer:
        '本題綜合測驗《民法》第 225 條（給付不能）、第 266 條（雙務契約之風險負擔）與第 373 條（買賣利益與危險移轉）。\n1. 依民法第373條，買賣標的物之利益及危險，自「交付」時起，均由買受人承受負擔。本題A屋「尚未交付」，危險仍由出賣人甲負擔。\n2. 依民法第225條第1項，因不可歸責於債務人甲之事由致給付不能者，甲免給付義務。\n3. 依民法第266條，雙務契約一方因不可歸責於雙方之事由致給付不能者，他方（乙）免為對待給付（免付價金）；已為給付者，得依關於不當得利之規定請求返還。',
      examTrap:
        '【命題陷阱剖析】\n關鍵字在「尚未交付」！如果題目改成「甲已將A屋交付予乙居住使用，但尚未辦理過戶登記，此時發生地震全毀」，答案就會完全逆轉——因為已交付，危險已移轉給買方乙，乙仍然要付清全額房價！',
      relatedLaws: '民法第 225 條、第 266 條、第 373 條（全國法規資料庫）'
    }
  },
  {
    id: 'exam-111-4',
    year: '111年',
    subject: '土地法與土地相關稅法概要',
    lawTag: '土地稅法',
    type: '申論題',
    question:
      '【申論題】土地所有權人出售其自用住宅用地時，得申請適用土地增值稅「一生一次」或「一生一屋」優惠稅率（10%）。請依土地稅法規定，比較「一生一次」與「一生一屋」在適用條件上的主要差異。',
    options: [],
    correctOption: -1,
    suggestedAnswer:
      '【參考擬答架構】\n一、前言：依土地稅法第34條規定，為減輕自用住宅換屋族之稅負，土地所有權人出售自用住宅用地時，享有10%優惠稅率（一般稅率為20%、30%、40%），分為「一生一次」與「一生一屋」兩制。\n\n二、兩者適用條件核心差異比較：\n1. 適用次數限制：\n   (1) 一生一次：每人一生僅限適用一次。\n   (2) 一生一屋：須先適用過「一生一次」後始得適用，但符合條件者無次數限制（換屋可重複適用）。\n2. 持有土地及設籍時間：\n   (1) 一生一次：無持有年限限制，僅須於出售前1年內無供營業或出租即可。\n   (2) 一生一屋：出售前土地所有權人需「持有該自用住宅用地6年以上」，且本人、配偶或未成年子女於該地「設有戶籍且連續滿6年」。\n3. 出售前無出租或供營業期間：\n   (1) 一生一次：出售前「1年內」無出租或供營業使用。\n   (2) 一生一屋：出售前「5年內」無出租或供營業使用。\n4. 持有房地戶數限制：\n   (1) 一生一次：無限制名下僅能有一屋（只要出售該筆符合自用即可，同日出售多處若面積未超標亦可同時適用）。\n   (2) 一生一屋：出售時土地所有權人與其配偶及未成年子女，無該自用住宅以外之房屋（包含尚未辦竣建物所有權第一次登記之房屋）。\n5. 面積上限：\n   (1) 一生一次：都市土地 3 公畝（300㎡）；非都市土地 7 公畝（700㎡）。\n   (2) 一生一屋：都市土地 1.5 公畝（150㎡）；非都市土地 3.5 公畝（350㎡）（皆為一生一次的一半）。',
    answerOriginAndExplanation: {
      whyThisAnswer:
        '【擬答成因與閱卷給分邏輯】\n土地增值稅自用住宅優惠是土地稅法申論題出現頻率最高的主題之一。閱卷老師看重考生是否能精準寫出「1年 vs 5年（無出租營業）」、「無持有年限 vs 持有與設籍滿6年」、「3/7公畝 vs 1.5/3.5公畝」以及「名下房數限制」這四大核心數字對比。採用條列式分點對照（或表格式文字架構），能讓閱卷老師在15秒內抓到所有得分關鍵字！',
      examTrap:
        '【作答常見失分點】\n1. 忘記說明「一生一屋必須先用過一生一次才能申請」。\n2. 把「設籍6年」與「無出租營業5年」的數字寫反（口訣：持有設籍 6 年，無租無營 5 年）。\n3. 忽略建物所有權歸屬（地上建物必須是土地所有權人或其配偶、直系親屬所有）。',
      relatedLaws: '土地稅法第 34 條（全國法規資料庫）'
    }
  },
  {
    id: 'exam-110-5',
    year: '110年',
    subject: '不動產估價概要',
    lawTag: '不動產估價技術規則',
    type: '選擇題',
    question:
      '依不動產估價技術規則規定，不動產估價師蒐集比較標的時，應把握之原則，下列何者錯誤？',
    options: [
      '與勘估標的位於同一供需圈之近鄰地區或類似地區。',
      '與勘估標的使用性質或使用管制相同或相近。',
      '價格日期與勘估標的之價格日期越遙遠越好，以觀察長期歷史波動。',
      '交易情況正常，或可合理量化調整為正常情況。'
    ],
    correctOption: 2,
    suggestedAnswer: '正確答案：(C) 價格日期與勘估標的之價格日期越遙遠越好，以觀察長期歷史波動。（此敘述錯誤）',
    answerOriginAndExplanation: {
      whyThisAnswer:
        '依據《不動產估價技術規則》第 19 條規定，蒐集比較標的之原則包含：1. 實例之價格形成日期與勘估標的之價格日期「接近」（而非越遙遠越好，日期越近市場條件越一致，價格日期調整誤差越小）；2. 與勘估標的位於同一供需圈之近鄰地區或類似地區；3. 使用性質或使用管制相同或相近；4. 實例價格形成情況正常，或可合理調整。',
      examTrap:
        '【命題陷阱剖析】\n本題為「選錯誤者」，(C) 選項故意將「接近」改為「越遙遠越好」，屬於常識與法條雙重判斷即可秒殺的題型，但考試緊張時容易看漏題幹最後「何者錯誤」四個字！',
      relatedLaws: '不動產估價技術規則第 19 條（全國法規資料庫）'
    }
  },
  {
    id: 'exam-109-6',
    year: '109年',
    subject: '不動產經紀相關法規概要',
    lawTag: '公平交易法',
    type: '選擇題',
    question:
      '依公平交易法規定，事業不得在商品或廣告上，或以其他使公眾得知之方法，對於與商品相關而足以影響交易決定之事項，為虛偽不實或引人錯誤之表示或表徵。下列何者屬於不動產廣告常見之「引人錯誤」違法態樣？',
    options: [
      '於廣告中清楚標示「本案為工業區土地，依法僅供廠房及相關設施使用」。',
      '將夾層屋挑高設計合法取得建築執照部分，如實繪製平面圖並標註面積。',
      '將都市計畫「乙種工業區」建案，以一般住宅裝潢照片及「溫馨三房美宅、學區第一排」作為廣告訴求，使消費者誤認得合法作住宅使用。',
      '於廣告明確揭露公設比為 34%，並列出各項公共設施項目。'
    ],
    correctOption: 2,
    suggestedAnswer: '正確答案：(C) 將都市計畫「乙種工業區」建案，以一般住宅裝潢照片及「溫馨三房美宅、學區第一排」作為廣告訴求，使消費者誤認得合法作住宅使用。',
    answerOriginAndExplanation: {
      whyThisAnswer:
        '依據《公平交易法》第 21 條及公平交易委員會對於不動產廣告案件之處理原則，工業區建案在廣告上使用一般住宅用語、配置臥室客廳居家格局圖，使一般大眾誤認該建物可合法供住宅使用（即俗稱「工業住宅」不實廣告），屬於對商品「用途」為虛偽不實或引人錯誤之表示，主管機關得限期令停止、改正並處新臺幣 5 萬元以上 2,500 萬元以下罰鍰。',
      examTrap:
        '【命題陷阱剖析】\n實務上建商常在廣告角落用極小字體加註「本案使用分區為乙種工業區」，但版面主視覺全都是家庭親子與居家裝潢，公平會實務認定「整體印象仍足以引人錯誤」者，照樣開罰！',
      relatedLaws: '公平交易法第 21 條、第 42 條（全國法規資料庫）'
    }
  }
];

// ============================================================================
// 4. 互動練習場題庫（法條找碴王：限時是非快問快答）
// ============================================================================
const TRUE_FALSE_QUIZ = [
  {
    id: 'tf-1',
    statement: '不動產經紀人員帶看時，只要屋主在電話裡口頭同意，就可以先拿尚未簽章的不動產說明書向買方解說，事後再補簽即可。',
    isTrue: false,
    explanation: '錯誤！依《不動產經紀業管理條例》第23條，不動產說明書於「提供解說前」，即應經委託人簽章，不可先解說後補簽。',
    lawTag: '不動產經紀業管理條例第23條'
  },
  {
    id: 'tf-2',
    statement: '預售屋買賣契約簽訂後，買受人想把契約無償轉讓給自己的親姐姐，無須向直轄市、縣（市）主管機關申請核准。',
    isTrue: true,
    explanation: '正確！親姐姐屬於「二親等內旁系血親」，依《平均地權條例》第47-4條但書規定，屬法定免經核准之例外情形。',
    lawTag: '平均地權條例第47-4條'
  },
  {
    id: 'tf-3',
    statement: '共有土地共有4人，甲持分 2/3，乙、丙、丁各持分 1/9。甲一人即可依土地法第34-1條規定出售整筆共有土地。',
    isTrue: false,
    explanation: '錯誤！條文規定須應有部分合計「逾」三分之二（即大於 2/3），甲剛好 2/3 未超過三分之二，且人數僅 1/4 未過半，因此無法單獨處分！',
    lawTag: '土地法第34-1條'
  },
  {
    id: 'tf-4',
    statement: '地價稅自用住宅用地優惠稅率為千分之二，若要適用當年度優惠稅率，最晚必須在每年 9 月 22 日前提出申請。',
    isTrue: true,
    explanation: '正確！依《土地稅法》第41條，應於每年地價稅開徵 40 日前（即 9 月 22 日前）提出申請，逾期則自次年開始適用。',
    lawTag: '土地稅法第41條'
  },
  {
    id: 'tf-5',
    statement: '建商與消費者簽訂預售屋買賣定型化契約時，只要消費者在契約上簽名勾選「自願放棄5日契約審閱期」，該放棄條款即生法律效力。',
    isTrue: false,
    explanation: '錯誤！依《消費者保護法》第11-1條第2項，企業經營者以定型化契約條款使消費者拋棄審閱權利者，「無效」。',
    lawTag: '消費者保護法第11-1條'
  },
  {
    id: 'tf-6',
    statement: '不動產估價師在撰寫估價報告書時，原則上應兼採二種以上估價方法推算勘估標的價格。',
    isTrue: true,
    explanation: '正確！依《不動產估價技術規則》第14條，原則上應兼採二種以上估價方法，除非情況特殊並於報告書中敘明理由。',
    lawTag: '不動產估價技術規則第14條'
  },
  {
    id: 'tf-7',
    statement: '依最新修正之房屋稅條例（囤房稅2.0），自住住家用房屋只要無出租、無營業且本人實際居住即可適用1.2%稅率，無須辦理戶籍登記。',
    isTrue: false,
    explanation: '錯誤！房屋稅條例修正後，自住房屋已新增必須「辦竣戶籍登記」之要件，未設籍將被改按非自住高稅率（2%~4.8%）課徵。',
    lawTag: '房屋稅條例第5條'
  },
  {
    id: 'tf-8',
    statement: '買賣契約成立並交付定金後，若因強烈地震（不可歸責於買賣雙方之事由）導致房屋全毀無法交屋，賣方必須加倍返還定金給買方。',
    isTrue: false,
    explanation: '錯誤！依《民法》第249條第4款，因不可歸責於雙方當事人之事由致不能履行時，定金僅「原數返還」之，無須加倍返還。',
    lawTag: '民法第249條'
  }
];

// ============================================================================
// 5. 徽章與成就系統
// ============================================================================
const BADGES_CONFIG = [
  { id: 'b-checkin', name: '早起練功生', desc: '完成首次每日教室打卡簽到', icon: '🌱', xpReq: 0 },
  { id: 'b-law', name: '全國法規通', desc: '累計達到 100 XP 練功經驗值', icon: '📜', xpReq: 100 },
  { id: 'b-case', name: '金牌經紀人', desc: '累計達到 250 XP 練功經驗值', icon: '🏆', xpReq: 250 },
  { id: 'b-master', name: '及第狀元郎', desc: '累計達到 500 XP 練功經驗值', icon: '👑', xpReq: 500 }
];

// ============================================================================
// 預設新手雲端資料結構
// ============================================================================
const DEFAULT_NOTES = [
  {
    id: 'n-1',
    tag: '土地稅法口訣',
    content: '土地增值稅一生一屋：「持有設籍 6 年、無租無營 5 年、都 1.5 非都 3.5 公畝、名下唯一一屋！」',
    date: '系統預設口訣'
  },
  {
    id: 'n-2',
    tag: '經紀業管理條例',
    content: '每 20 名營業員設 1 名經紀人（第 21 名起設 2 名）；非常態處所總銷達 6 億置 2 名專業經紀人。',
    date: '系統預設口訣'
  }
];

const DEFAULT_MOODS = [
  {
    id: 'm-1',
    userText: '非本科生看民法物權跟土地法覺得條文好多，好怕記混...',
    botReply:
      '完全理解你的感受！不動產經紀人考試範圍橫跨多部法規，非本科一開始覺得陌生非常正常。試著先看「法條白話說」了解立法背後的交易保護邏輯，每天只要弄懂 2 條核心法條＋做 3 題考古題，累積三個月實力就會大幅躍進！慢慢來，比較快 🍍✨'
  }
];

// ============================================================================
// 主應用程式元件
// ============================================================================
export default function App() {
  // 導覽分頁狀態：'classroom' | 'laws' | 'cases' | 'exams' | 'arcade' | 'myzone'
  const [activeTab, setActiveTab] = useState('classroom');

  // Firebase Auth 使用者狀態
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState('connecting'); // 'connecting' | 'synced' | 'saving' | 'error'
  const [authModalMsg, setAuthModalMsg] = useState(null);

  // 使用者雲端學習紀錄狀態（由 Firestore /artifacts/{appId}/users/{uid}/profile/main 同步）
  const [xp, setXp] = useState(60);
  const [lastCheckInDate, setLastCheckInDate] = useState('');
  const [streakDays, setStreakDays] = useState(3);
  const [wrongItems, setWrongItems] = useState([]);
  const [notes, setNotes] = useState(DEFAULT_NOTES);
  const [moodReplies, setMoodReplies] = useState(DEFAULT_MOODS);
  const [bookmarkedIds, setBookmarkedIds] = useState([]);
  const [moodInput, setMoodInput] = useState('');
  const [toastMsg, setToastMsg] = useState(null);

  // 避免初始化 snapshot 回寫循環的旗標
  const isRemoteUpdateRef = useRef(false);

  // --------------------------------------------------------------------------
  // 1. Firebase 認證初始化（優先檢查自訂 Token，否則匿名登入確保人人立即可用）
  // --------------------------------------------------------------------------
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else if (!auth.currentUser) {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Auth init error:', err);
        setSyncStatus('error');
      } finally {
        setAuthLoading(false);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // --------------------------------------------------------------------------
  // 2. 監聽當前登入者的個人雲端資料（Firestore 嚴格路徑規範）
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (!user) return;
    setSyncStatus('connecting');

    const userDocRef = doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'main');

    const unsubscribe = onSnapshot(
      userDocRef,
      (docSnap) => {
        isRemoteUpdateRef.current = true;
        if (docSnap.exists()) {
          const data = docSnap.data();
          setXp(typeof data.xp === 'number' ? data.xp : 60);
          setLastCheckInDate(data.lastCheckInDate || '');
          setStreakDays(typeof data.streakDays === 'number' ? data.streakDays : 3);
          setWrongItems(Array.isArray(data.wrongItems) ? data.wrongItems : []);
          setNotes(Array.isArray(data.notes) ? data.notes : DEFAULT_NOTES);
          setMoodReplies(Array.isArray(data.moodReplies) ? data.moodReplies : DEFAULT_MOODS);
          setBookmarkedIds(Array.isArray(data.bookmarkedIds) ? data.bookmarkedIds : []);
        } else {
          // 首次進入雲端的新帳號：建立初始檔案
          setDoc(
            userDocRef,
            {
              xp: 60,
              lastCheckInDate: '',
              streakDays: 3,
              wrongItems: [],
              notes: DEFAULT_NOTES,
              moodReplies: DEFAULT_MOODS,
              bookmarkedIds: [],
              updatedAt: new Date().toISOString()
            },
            { merge: true }
          ).catch((e) => console.error('Initial profile write error:', e));
        }
        setSyncStatus('synced');
        setTimeout(() => {
          isRemoteUpdateRef.current = false;
        }, 50);
      },
      (error) => {
        console.error('Firestore snapshot error:', error);
        setSyncStatus('error');
      }
    );

    return () => unsubscribe();
  }, [user]);

  // --------------------------------------------------------------------------
  // 3. 寫入個人雲端資料輔助函式
  // --------------------------------------------------------------------------
  const saveToCloud = async (partialData) => {
    if (!user) return;
    setSyncStatus('saving');
    try {
      const userDocRef = doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'main');
      await setDoc(
        userDocRef,
        {
          ...partialData,
          updatedAt: new Date().toISOString()
        },
        { merge: true }
      );
      setSyncStatus('synced');
    } catch (err) {
      console.error('Save to cloud failed:', err);
      setSyncStatus('error');
    }
  };

  // --------------------------------------------------------------------------
  // 4. Google 帳號登入與登出處理
  // --------------------------------------------------------------------------
  const handleGoogleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(auth, provider);
      triggerToast(`🎉 歡迎回來，${result.user.displayName || '考生'}！已切換至您的 Google 個人雲端空間`);
    } catch (error) {
      console.error('Google Sign-In Error:', error);
      // 若環境限制彈窗（例如嵌入式 iframe 網域未授權），提供友善說明Modal
      setAuthModalMsg(
        '目前預覽環境或網域尚未開啟 Google 彈窗授權（auth/unauthorized-domain）。系統已自動為您啟用「雲端訪客專屬空間」，您目前的所有打卡、錯題與筆記都會即時同步保存在您的專屬雲端 ID 中；當您將專案部署至正式網址並於 Firebase Console 加入授權網域後，即可一鍵使用 Google 帳號跨裝置登入！'
      );
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      await signInAnonymously(auth);
      triggerToast('👋 已登出 Google 帳號，目前切換為訪客雲端空間');
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  // 顯示浮動提示訊息
  const triggerToast = (text) => {
    setToastMsg(text);
    setTimeout(() => {
      setToastMsg(null);
    }, 3400);
  };

  // 增加 XP 並同步至雲端
  const addXp = (amount, reason) => {
    const nextXp = xp + amount;
    setXp(nextXp);
    saveToCloud({ xp: nextXp });
    triggerToast(`🎉 ${reason}（+${amount} XP・已存雲端）`);
  };

  // 今日是否已打卡
  const checkedInToday = lastCheckInDate === new Date().toDateString();

  // 每日打卡
  const handleDailyCheckIn = () => {
    if (checkedInToday) {
      triggerToast('✅ 今天已經完成雲端練功打卡囉！繼續加油！');
      return;
    }
    const todayStr = new Date().toDateString();
    const nextStreak = streakDays + 1;
    const nextXp = xp + 50;
    setLastCheckInDate(todayStr);
    setStreakDays(nextStreak);
    setXp(nextXp);
    saveToCloud({
      lastCheckInDate: todayStr,
      streakDays: nextStreak,
      xp: nextXp
    });
    triggerToast(`🎉 每日練功打卡成功！連續 ${nextStreak} 天（+50 XP 已同步雲端）`);
  };

  // 加入錯題本並同步雲端
  const addWrongItem = (item) => {
    setWrongItems((prev) => {
      if (prev.some((w) => w.id === item.id)) return prev;
      const updated = [{ ...item, savedAt: new Date().toLocaleDateString('zh-TW') }, ...prev];
      saveToCloud({ wrongItems: updated });
      return updated;
    });
  };

  // 移除已學會錯題
  const handleRemoveWrong = (id) => {
    const updated = wrongItems.filter((item) => item.id !== id);
    setWrongItems(updated);
    saveToCloud({ wrongItems: updated });
    triggerToast('✨ 太棒了！已從雲端錯題本移除');
  };

  // 切換收藏法條或考古題
  const toggleBookmark = (targetId, label) => {
    const exists = bookmarkedIds.includes(targetId);
    const updated = exists
      ? bookmarkedIds.filter((id) => id !== targetId)
      : [targetId, ...bookmarkedIds];
    setBookmarkedIds(updated);
    saveToCloud({ bookmarkedIds: updated });
    triggerToast(exists ? `已取消收藏「${label}」` : `⭐ 已將「${label}」存入您的雲端收藏夾`);
  };

  // 計算當前等級與已解鎖徽章
  const level = Math.floor(xp / 100) + 1;
  const unlockedBadges = useMemo(() => {
    return BADGES_CONFIG.filter((b) => {
      if (b.id === 'b-checkin') return checkedInToday || xp >= 60;
      return xp >= b.xpReq;
    });
  }, [xp, checkedInToday]);

  // 考前倒數天數（動態計算下一次11月15日專技普考）
  const daysUntilExam = useMemo(() => {
    const now = new Date();
    const targetYear = now.getFullYear();
    let examDate = new Date(targetYear, 10, 15);
    if (now > examDate) {
      examDate = new Date(targetYear + 1, 10, 15);
    }
    return Math.ceil((examDate - now) / (1000 * 60 * 60 * 24));
  }, []);

  const isGoogleUser = user && !user.isAnonymous;

  return (
    <div className="min-h-screen bg-[#F5EFE6] text-[#3E2C1C] flex flex-col font-sans selection:bg-[#F6D365] selection:text-[#3E2C1C]">
      {/* 浮動 Toast 提示 */}
      {toastMsg && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-[#2C4A3E] text-[#FDFBF7] px-5 py-3 rounded-2xl shadow-xl border-2 border-[#E8C547] flex items-center gap-2 animate-bounce max-w-[92vw]">
          <Sparkles className="w-5 h-5 text-[#E8C547] shrink-0" />
          <span className="font-bold text-xs sm:text-sm">{toastMsg}</span>
        </div>
      )}

      {/* 友善提示視窗（取代 alert） */}
      {authModalMsg && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF9] border-4 border-[#3E2C1C] rounded-3xl max-w-md w-full p-6 shadow-[0_8px_0_#3E2C1C] space-y-4">
            <div className="flex items-center gap-2 text-[#2C4A3E]">
              <Cloud className="w-6 h-6" />
              <h3 className="font-black text-lg">雲端帳號連線說明</h3>
            </div>
            <p className="text-sm text-[#4A3728] leading-relaxed">{authModalMsg}</p>
            <div className="flex justify-end">
              <button
                onClick={() => setAuthModalMsg(null)}
                className="bg-[#F8D046] border-2 border-[#3E2C1C] px-5 py-2 rounded-xl text-sm font-black shadow-[0_3px_0_#3E2C1C]"
              >
                我知道了，繼續練功！
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 頂部狀態欄：品牌招牌 + Google 帳號登入/雲端同步狀態 + 打卡 + 倒數     */}
      {/* ==================================================================== */}
      <header className="sticky top-0 z-40 bg-[#FDFBF7]/95 backdrop-blur border-b-2 border-[#D8C7B4] px-3 sm:px-6 py-2.5 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          {/* 左側品牌招牌按鈕 */}
          <button
            onClick={() => setActiveTab('classroom')}
            className="flex items-center gap-2.5 bg-[#FFFDF9] hover:bg-[#FFF5D6] border-2 border-[#3E2C1C] rounded-full px-3.5 py-1.5 shadow-[0_3px_0_#3E2C1C] active:translate-y-0.5 transition-all"
          >
            <span className="text-xl" role="img" aria-label="house">
              🏠
            </span>
            <div className="text-left">
              <h1 className="font-extrabold text-sm sm:text-base tracking-wide text-[#3E2C1C] leading-tight">
                不動產經紀人練功房
              </h1>
              <p className="text-[10px] text-[#7A624D] hidden sm:block">
                全國法規資料庫 × 個人雲端同步 × 歷屆考古
              </p>
            </div>
          </button>

          {/* 右側狀態列：等級XP、雲端帳號登入、倒數天數、每日打卡 */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
            {/* 等級與經驗值 */}
            <div className="hidden xl:flex items-center gap-2 bg-[#EFE6D8] border border-[#C8B59E] rounded-full px-3 py-1 text-xs font-bold">
              <span className="bg-[#2C4A3E] text-white px-2 py-0.5 rounded-full">Lv.{level}</span>
              <span>{xp} XP</span>
              <span className="text-[#8C735B]">|</span>
              <span className="flex items-center gap-1 text-[#C85A32]">
                <Flame className="w-3.5 h-3.5 fill-current" /> {streakDays}天
              </span>
            </div>

            {/* 雲端同步與 Google 登入狀態 */}
            {!authLoading && (
              <div className="flex items-center gap-1.5">
                {isGoogleUser ? (
                  <div className="flex items-center gap-2 bg-[#E8F4EE] border-2 border-[#2C4A3E] rounded-full pl-2 pr-2.5 py-1 text-xs font-extrabold text-[#1E4D3B]">
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName || 'User'}
                        className="w-5 h-5 rounded-full border border-[#2C4A3E]"
                      />
                    ) : (
                      <UserCheck className="w-4 h-4 text-[#2C4A3E]" />
                    )}
                    <span className="max-w-[90px] truncate">{user.displayName || '已登入考生'}</span>
                    <span
                      title="個人學習紀錄已即時同步至雲端"
                      className="text-[10px] bg-[#2C4A3E] text-white px-1.5 py-0.5 rounded-full flex items-center gap-0.5"
                    >
                      <Cloud className="w-2.5 h-2.5" />
                      {syncStatus === 'saving' ? '同步中' : '雲端已存'}
                    </span>
                    <button
                      onClick={handleLogout}
                      title="登出 Google 帳號"
                      className="text-[#7A624D] hover:text-red-600 ml-0.5"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={handleGoogleLogin}
                    className="flex items-center gap-1.5 bg-white hover:bg-[#F3F8FF] text-[#1D3557] border-2 border-[#1D3557] rounded-full px-3 py-1 text-xs font-extrabold shadow-[0_2px_0_#1D3557] active:translate-y-0.5 transition-all"
                  >
                    <LogIn className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>Google 登入存雲端</span>
                    <span
                      className={`w-2 h-2 rounded-full ${
                        syncStatus === 'synced' ? 'bg-emerald-500' : 'bg-amber-400'
                      }`}
                      title="訪客雲端空間已連線"
                    />
                  </button>
                )}
              </div>
            )}

            {/* 考前倒數小牌 */}
            <div className="hidden md:flex items-center gap-1.5 bg-[#FFF3EE] border-2 border-[#E07A5F] text-[#B84A2E] rounded-full px-3 py-1 text-xs font-extrabold">
              <Calendar className="w-3.5 h-3.5" />
              <span>倒數 {daysUntilExam} 天</span>
            </div>

            {/* 回到教室場景快捷鈕 */}
            {activeTab !== 'classroom' && (
              <button
                onClick={() => setActiveTab('classroom')}
                className="flex items-center gap-1 bg-[#E8F1EC] hover:bg-[#D4E6DC] text-[#2C4A3E] border-2 border-[#2C4A3E] rounded-full px-2.5 py-1 text-xs font-bold shadow-[0_2px_0_#2C4A3E] transition-all"
              >
                <Home className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">回教室</span>
              </button>
            )}

            {/* 今日打卡按鈕 */}
            <button
              onClick={handleDailyCheckIn}
              className={`flex items-center gap-1 border-2 border-[#3E2C1C] rounded-full px-3 py-1 text-xs sm:text-sm font-extrabold shadow-[0_3px_0_#3E2C1C] active:translate-y-0.5 transition-all ${
                checkedInToday
                  ? 'bg-[#D7E9DF] text-[#234E3A]'
                  : 'bg-[#F8D046] hover:bg-[#F5C623] text-[#3E2C1C]'
              }`}
            >
              <span>{checkedInToday ? '✅ 已打卡' : '🍍 打卡'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* ==================================================================== */}
      {/* 主內容區域：依 activeTab 切換教室場景或五大備考專區                     */}
      {/* ==================================================================== */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 pt-4 pb-28">
        {activeTab === 'classroom' && (
          <ClassroomSceneView
            onNavigate={setActiveTab}
            daysUntilExam={daysUntilExam}
            xp={xp}
            level={level}
            unlockedBadges={unlockedBadges}
            wrongCount={wrongItems.length}
            bookmarkedCount={bookmarkedIds.length}
            user={user}
            syncStatus={syncStatus}
            onGoogleLogin={handleGoogleLogin}
          />
        )}

        {activeTab === 'laws' && (
          <LawPlainHallView
            onAddXp={addXp}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={toggleBookmark}
          />
        )}

        {activeTab === 'cases' && (
          <CaseTheaterView onAddXp={addXp} onAddWrong={addWrongItem} />
        )}

        {activeTab === 'exams' && (
          <PastExamsView
            onAddXp={addXp}
            onAddWrong={addWrongItem}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={toggleBookmark}
          />
        )}

        {activeTab === 'arcade' && (
          <InteractiveArcadeView onAddXp={addXp} onAddWrong={addWrongItem} />
        )}

        {activeTab === 'myzone' && (
          <MyZoneView
            user={user}
            syncStatus={syncStatus}
            onGoogleLogin={handleGoogleLogin}
            wrongItems={wrongItems}
            onRemoveWrong={handleRemoveWrong}
            notes={notes}
            onAddNote={(tag, content) => {
              const updated = [
                { id: `n-${Date.now()}`, tag, content, date: new Date().toLocaleDateString('zh-TW') },
                ...notes
              ];
              setNotes(updated);
              saveToCloud({ notes: updated });
              triggerToast('📌 便利貼已貼上並同步至您的雲端空間！');
            }}
            onDeleteNote={(id) => {
              const updated = notes.filter((n) => n.id !== id);
              setNotes(updated);
              saveToCloud({ notes: updated });
            }}
            moodInput={moodInput}
            setMoodInput={setMoodInput}
            moodReplies={moodReplies}
            onSendMood={() => {
              if (!moodInput.trim()) return;
              const encouragingPool = [
                '考照這條路就像買賣雙方斡旋，只要堅持下去，最後一定能簽下屬於你的「及格證書」！今天已經比昨天多懂一條法規了，給自己一個大大的讚！🌟',
                '法條背了又忘是人腦的正常保護機制！試著把法條想像成「房仲帶看時會遇到的真實糾紛」，用故事記憶法會輕鬆很多喔！加油！🏠💪',
                '普考採 60 分及格制，不是跟別人搶名額，而是跟自己賽跑！你已經踏進練功房努力了，這份自律就是最強的武器！✨'
              ];
              const randomReply = encouragingPool[Math.floor(Math.random() * encouragingPool.length)];
              const updatedMoods = [
                { id: `m-${Date.now()}`, userText: moodInput.trim(), botReply: randomReply },
                ...moodReplies
              ];
              const nextXp = xp + 15;
              setMoodReplies(updatedMoods);
              setXp(nextXp);
              setMoodInput('');
              saveToCloud({ moodReplies: updatedMoods, xp: nextXp });
              triggerToast('💌 心情信件已投遞並同步雲端（+15 XP）');
            }}
            unlockedBadges={unlockedBadges}
            bookmarkedIds={bookmarkedIds}
            xp={xp}
            level={level}
          />
        )}
      </main>

      {/* ==================================================================== */}
      {/* 底部快速導覽列（參考附圖底部圓角白底道具列）                           */}
      {/* ==================================================================== */}
      <nav className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[96%] max-w-4xl bg-[#FFFDF9]/95 backdrop-blur border-2 border-[#3E2C1C] rounded-2xl sm:rounded-full px-2 py-2 shadow-[0_6px_0_#3E2C1C]">
        <div className="grid grid-cols-6 gap-1 sm:gap-2">
          <BottomNavBtn
            active={activeTab === 'classroom'}
            onClick={() => setActiveTab('classroom')}
            icon="🏫"
            label="練功教室"
            badgeColor="bg-[#F6D365]"
          />
          <BottomNavBtn
            active={activeTab === 'laws'}
            onClick={() => setActiveTab('laws')}
            icon="📜"
            label="法規白話館"
            badgeColor="bg-[#A8DADC]"
          />
          <BottomNavBtn
            active={activeTab === 'cases'}
            onClick={() => setActiveTab('cases')}
            icon="🎭"
            label="案例劇場"
            badgeColor="bg-[#F4A261]"
          />
          <BottomNavBtn
            active={activeTab === 'exams'}
            onClick={() => setActiveTab('exams')}
            icon="📝"
            label="十年考古題"
            badgeColor="bg-[#FFB4A2]"
          />
          <BottomNavBtn
            active={activeTab === 'arcade'}
            onClick={() => setActiveTab('arcade')}
            icon="🎮"
            label="互動練習場"
            badgeColor="bg-[#90BE6D]"
          />
          <BottomNavBtn
            active={activeTab === 'myzone'}
            onClick={() => setActiveTab('myzone')}
            icon="📮"
            label="我的雲端專區"
            badgeColor="bg-[#CDB4DB]"
            count={wrongItems.length}
          />
        </div>
      </nav>
    </div>
  );
}

// 底部導覽列按鈕子元件
function BottomNavBtn({ active, onClick, icon, label, badgeColor, count }) {
  return (
    <button
      onClick={onClick}
      className={`relative flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 py-1.5 px-1 sm:px-3 rounded-xl sm:rounded-full text-[11px] sm:text-xs font-extrabold transition-all ${
        active
          ? `${badgeColor} text-[#3E2C1C] border-2 border-[#3E2C1C] -translate-y-0.5 shadow-sm`
          : 'text-[#5C4633] hover:bg-[#F3EAE0]'
      }`}
    >
      <span className="text-base sm:text-lg leading-none">{icon}</span>
      <span className="truncate max-w-full">{label}</span>
      {count > 0 && (
        <span className="absolute -top-1.5 -right-1 bg-[#D64545] text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
          {count}
        </span>
      )}
    </button>
  );
}

// ============================================================================
// 視圖 0：溫馨手繪教室主場景（空間配置與可點擊物件熱區）
// ============================================================================
function ClassroomSceneView({
  onNavigate,
  daysUntilExam,
  xp,
  level,
  unlockedBadges,
  wrongCount,
  bookmarkedCount,
  user,
  syncStatus,
  onGoogleLogin
}) {
  const isGoogleUser = user && !user.isAnonymous;

  return (
    <div className="space-y-4">
      {/* 場景導引與雲端存檔狀態提示條 */}
      <div className="bg-[#FFFDF9] border-2 border-[#D8C7B4] rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-sm">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold text-[#5C4633]">
          <span className="bg-[#F8D046] text-[#3E2C1C] px-2.5 py-0.5 rounded-full border border-[#3E2C1C]">
            互動教室地圖
          </span>
          <span>點擊教室裡的書櫃、黑板、講台、遊戲機台或信箱開始練功！</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 雲端存檔狀態膠囊 */}
          <div className="inline-flex items-center gap-1.5 text-xs font-bold bg-[#F0F7FF] text-[#1D3557] px-3 py-1 rounded-full border border-[#BFDBFE]">
            {syncStatus === 'error' ? (
              <CloudOff className="w-3.5 h-3.5 text-red-500" />
            ) : (
              <Cloud className="w-3.5 h-3.5 text-[#2563EB]" />
            )}
            <span>
              {isGoogleUser
                ? `Google 雲端同步中（${user.email || user.displayName}）`
                : '訪客雲端空間已啟用'}
            </span>
            {!isGoogleUser && (
              <button
                onClick={onGoogleLogin}
                className="underline text-[#2563EB] hover:text-[#1D4ED8] ml-1"
              >
                綁定 Google 跨裝置同步
              </button>
            )}
          </div>

          <a
            href="https://law.moj.gov.tw/Index.aspx"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#2C4A3E] hover:underline bg-[#E8F1EC] px-3 py-1 rounded-full border border-[#2C4A3E]"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>全國法規資料庫</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* 手繪插畫感教室主舞台 */}
      <div className="relative bg-gradient-to-b from-[#EFE3CE] via-[#E8D7BE] to-[#C89D6C] border-4 border-[#3E2C1C] rounded-3xl p-4 sm:p-6 md:p-8 shadow-[0_8px_0_#3E2C1C] overflow-hidden">
        {/* 教室牆面裝飾標語 */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="bg-[#FFFDF9] border-2 border-[#7A5438] px-3.5 py-1 rounded-lg shadow-sm -rotate-1">
            <span className="text-xs sm:text-sm font-extrabold text-[#5C3D28]">
              📌 慢慢來，比較快・法條理解勝過死背
            </span>
          </div>

          <div className="hidden md:flex items-center gap-2 bg-[#FFFDF9] border-2 border-[#3E2C1C] px-4 py-1 rounded-full shadow-sm">
            <Clock className="w-4 h-4 text-[#C85A32]" />
            <span className="text-xs font-extrabold">
              今日練功建議：研讀 2 條白話法規 ＋ 演練 1 則案例情境
            </span>
          </div>

          <div className="bg-[#FFFDF9] border-2 border-[#7A5438] px-3.5 py-1 rounded-lg shadow-sm rotate-1">
            <span className="text-xs sm:text-sm font-extrabold text-[#5C3D28]">
              💡 錯誤是學習的好朋友（錯題自動存雲端）
            </span>
          </div>
        </div>

        {/* 教室上排核心區域：左側法規書櫃 + 中央大黑板 + 右側考前倒數布告欄 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-stretch mb-6">
          {/* 左側：法規大書櫃 */}
          <button
            onClick={() => onNavigate('laws')}
            className="lg:col-span-3 group relative bg-[#9C6644] hover:bg-[#8C5838] border-4 border-[#3E2C1C] rounded-2xl p-4 text-left shadow-[0_6px_0_#3E2C1C] hover:-translate-y-1 transition-all flex flex-col justify-between"
          >
            <div className="absolute -top-3 left-4 bg-[#A8DADC] border-2 border-[#3E2C1C] px-3 py-0.5 rounded-full text-xs font-extrabold text-[#1D3557] shadow-sm">
              📜 法規白話館
            </div>
            <div className="mt-3 space-y-2">
              <div className="bg-[#7F4F24] p-2.5 rounded-xl border-2 border-[#3E2C1C]">
                <div className="flex gap-1.5 mb-1.5">
                  <span className="h-6 flex-1 bg-[#E63946] rounded-sm border border-[#3E2C1C] text-[9px] text-white font-bold flex items-center justify-center">
                    民法
                  </span>
                  <span className="h-6 flex-1 bg-[#457B9D] rounded-sm border border-[#3E2C1C] text-[9px] text-white font-bold flex items-center justify-center">
                    土地法
                  </span>
                  <span className="h-6 flex-1 bg-[#2A9D8F] rounded-sm border border-[#3E2C1C] text-[9px] text-white font-bold flex items-center justify-center">
                    土地稅
                  </span>
                </div>
                <div className="flex gap-1.5">
                  <span className="h-6 flex-1 bg-[#E9C46A] rounded-sm border border-[#3E2C1C] text-[9px] text-[#3E2C1C] font-bold flex items-center justify-center">
                    平均地權
                  </span>
                  <span className="h-6 flex-1 bg-[#F4A261] rounded-sm border border-[#3E2C1C] text-[9px] text-[#3E2C1C] font-bold flex items-center justify-center">
                    經紀業
                  </span>
                  <span className="h-6 flex-1 bg-[#CDB4DB] rounded-sm border border-[#3E2C1C] text-[9px] text-[#3E2C1C] font-bold flex items-center justify-center">
                    估價
                  </span>
                </div>
              </div>
              <p className="text-xs text-[#FFF8F0] font-medium leading-relaxed">
                收錄14部考試法規，對照<strong className="text-[#F8D046]">全國法規資料庫</strong>，一鍵切換白話翻譯、實務案例與雲端收藏！
              </p>
            </div>
            <div className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-[#F8D046] group-hover:translate-x-1 transition-transform">
              <span>翻閱法條白話說</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </button>

          {/* 中央：經典教室大黑板 */}
          <button
            onClick={() => onNavigate('exams')}
            className="lg:col-span-6 group relative bg-[#24473A] hover:bg-[#1E3D31] border-8 border-[#8B5A2B] rounded-2xl p-5 sm:p-6 text-left shadow-[0_6px_0_#3E2C1C] hover:-translate-y-1 transition-all flex flex-col justify-between"
          >
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#FFB4A2] border-2 border-[#3E2C1C] px-4 py-0.5 rounded-full text-xs sm:text-sm font-extrabold text-[#3E2C1C] shadow-sm whitespace-nowrap">
              📝 普考專區・近十年考古題黑板
            </div>

            <div className="mt-2">
              <div className="flex items-center justify-between border-b border-white/20 pb-2 mb-3">
                <span className="text-[#F8D046] font-extrabold text-base sm:text-lg tracking-wider">
                  不動產經紀人練功房・今日重點板書
                </span>
                <span className="text-xs text-white/75 font-mono">105年 ～ 114年歷屆試題</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-white/95 text-xs sm:text-sm">
                <div className="bg-white/10 rounded-xl p-3 border border-white/15">
                  <p className="text-[#A8DADC] font-bold mb-1">📐 土地法第34-1條多數決</p>
                  <p className="font-mono text-xs leading-relaxed">
                    人數 &gt; 1/2 且 持分 &gt; 1/2
                    <br />
                    或 持分 &gt; 2/3（人數不計）
                  </p>
                </div>
                <div className="bg-white/10 rounded-xl p-3 border border-white/15">
                  <p className="text-[#F8D046] font-bold mb-1">🏠 經紀業管理條例第11條</p>
                  <p className="font-mono text-xs leading-relaxed">
                    每逾 20 名營業員 → 增設 1 名經紀人
                    <br />
                    非常態處所達 6 億 → 置 2 名專業經紀人
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-2 border-t border-white/15 flex items-center justify-between">
              <span className="text-xs text-white/80">
                含選擇題互動測驗 ＋ 申論題破題架構 ＋ 擬答成因講解
              </span>
              <span className="inline-flex items-center gap-1 bg-[#F8D046] text-[#3E2C1C] px-3 py-1 rounded-full text-xs font-extrabold group-hover:scale-105 transition-transform">
                進入十年考古題庫 <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>

          {/* 右側：考前倒數布告欄 + 獎盃榮譽榜 */}
          <div className="lg:col-span-3 flex flex-col gap-4">
            <div className="bg-[#D9A773] border-4 border-[#3E2C1C] rounded-2xl p-3.5 shadow-[0_5px_0_#3E2C1C] flex-1 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="bg-[#FFFDF9] border border-[#3E2C1C] px-2.5 py-0.5 rounded-full text-[11px] font-extrabold">
                  📅 考情布告欄
                </span>
                <span className="text-xs font-extrabold text-[#5C3D28]">及格制 60 分</span>
              </div>
              <div className="my-2 bg-[#FFFDF9] border-2 border-[#3E2C1C] rounded-xl p-2.5 text-center">
                <p className="text-[11px] font-bold text-[#7A624D]">距離不動產經紀人普考</p>
                <p className="text-3xl font-black text-[#C85A32] leading-tight">
                  {daysUntilExam} <span className="text-sm font-extrabold">天</span>
                </p>
              </div>
              <div className="flex items-center justify-between text-xs font-bold text-[#3E2C1C]">
                <span>等級：Lv.{level}</span>
                <span>收藏：{bookmarkedCount} 筆</span>
              </div>
            </div>

            <button
              onClick={() => onNavigate('myzone')}
              className="bg-[#FFFDF9] hover:bg-[#FFF6E0] border-3 border-[#3E2C1C] rounded-2xl p-3 text-left shadow-[0_4px_0_#3E2C1C] transition-all flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-extrabold text-[#3E2C1C]">🏆 雲端成就徽章</p>
                <div className="flex items-center gap-1.5 mt-1">
                  {BADGES_CONFIG.map((b) => {
                    const isUnlocked = unlockedBadges.some((ub) => ub.id === b.id);
                    return (
                      <span
                        key={b.id}
                        title={`${b.name}：${b.desc}`}
                        className={`text-lg w-7 h-7 rounded-full flex items-center justify-center border ${
                          isUnlocked
                            ? 'bg-[#F8D046] border-[#3E2C1C]'
                            : 'bg-gray-200 border-gray-300 opacity-40 grayscale'
                        }`}
                      >
                        {b.icon}
                      </span>
                    );
                  })}
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#7A624D]" />
            </button>
          </div>
        </div>

        {/* 教室下排互動區：案例劇場講台 + 互動練習機台 + 我的雲端課桌 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 pt-2">
          <button
            onClick={() => onNavigate('cases')}
            className="group relative bg-[#C68B59] hover:bg-[#B87D4B] border-4 border-[#3E2C1C] rounded-2xl p-4 text-left shadow-[0_6px_0_#3E2C1C] hover:-translate-y-1 transition-all"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="bg-[#F4A261] border-2 border-[#3E2C1C] px-3 py-0.5 rounded-full text-xs font-extrabold text-[#3E2C1C]">
                🎭 案例劇場講台
              </span>
              <span className="text-2xl">🧑‍💼</span>
            </div>
            <h3 className="font-extrabold text-base text-[#FFFDF9] mb-1">
              實務與虛擬案例自動生成器
            </h3>
            <p className="text-xs text-[#FFF5EB] leading-relaxed mb-3">
              模擬買賣斡旋、凶宅揭露、自用住宅稅率與共有土地處分現場，訓練非本科生把法條變成直覺！
            </p>
            <span className="inline-flex items-center gap-1 bg-[#FFFDF9] text-[#3E2C1C] px-3 py-1 rounded-full text-xs font-extrabold border border-[#3E2C1C]">
              抽一張案例情境卡 <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </button>

          <button
            onClick={() => onNavigate('arcade')}
            className="group relative bg-[#3D5A80] hover:bg-[#324B6C] border-4 border-[#3E2C1C] rounded-2xl p-4 text-left shadow-[0_6px_0_#3E2C1C] hover:-translate-y-1 transition-all"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="bg-[#90BE6D] border-2 border-[#3E2C1C] px-3 py-0.5 rounded-full text-xs font-extrabold text-[#3E2C1C]">
                🎮 法條找碴練習機
              </span>
              <span className="text-2xl">🕹️</span>
            </div>
            <h3 className="font-extrabold text-base text-white mb-1">
              法條是非快問快答・連擊挑戰
            </h3>
            <p className="text-xs text-blue-100 leading-relaxed mb-3">
              專抓「逾 20 名 vs 滿 20 名」、「9月22日 vs 3月22日」等考題數字陷阱，連擊賺取大量雲端 XP！
            </p>
            <span className="inline-flex items-center gap-1 bg-[#F8D046] text-[#3E2C1C] px-3 py-1 rounded-full text-xs font-extrabold border border-[#3E2C1C]">
              投幣開始闖關 <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </button>

          <button
            onClick={() => onNavigate('myzone')}
            className="group relative bg-[#E5989B] hover:bg-[#D8878A] border-4 border-[#3E2C1C] rounded-2xl p-4 text-left shadow-[0_6px_0_#3E2C1C] hover:-translate-y-1 transition-all"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="bg-[#CDB4DB] border-2 border-[#3E2C1C] px-3 py-0.5 rounded-full text-xs font-extrabold text-[#3E2C1C]">
                📮 我的雲端課桌與信箱
              </span>
              <span className="text-2xl">💌</span>
            </div>
            <h3 className="font-extrabold text-base text-[#3E2C1C] mb-1">
              雲端錯題本 × 口訣筆記 × 抒發信箱
            </h3>
            <p className="text-xs text-[#4A2C2E] leading-relaxed mb-3">
              雲端已收錄 <strong className="underline">{wrongCount} 題</strong> 待複習錯題。登入 Google 帳號後，換手機或電腦也能隨時接續讀！
            </p>
            <span className="inline-flex items-center gap-1 bg-[#FFFDF9] text-[#3E2C1C] px-3 py-1 rounded-full text-xs font-extrabold border border-[#3E2C1C]">
              打開我的雲端抽屜 <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 視圖 1：法規白話館（嚴格標註全國法規資料庫來源 + 白話解析 + 雲端收藏）
// ============================================================================
function LawPlainHallView({ onAddXp, bookmarkedIds, onToggleBookmark }) {
  const [selectedCategory, setSelectedCategory] = useState('全部法規');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLawId, setActiveLawId] = useState(LAWS_DATA[0].id);
  const [viewMode, setViewMode] = useState('plain');
  const [caseIndex, setCaseIndex] = useState(0);

  const filteredLaws = useMemo(() => {
    return LAWS_DATA.filter((item) => {
      const matchCat = selectedCategory === '全部法規' || item.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        item.lawName.toLowerCase().includes(q) ||
        item.article.toLowerCase().includes(q) ||
        item.originalText.toLowerCase().includes(q) ||
        item.plainExplanation.summary.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [selectedCategory, searchQuery]);

  const currentLaw = useMemo(() => {
    return filteredLaws.find((l) => l.id === activeLawId) || filteredLaws[0] || LAWS_DATA[0];
  }, [filteredLaws, activeLawId]);

  const isBookmarked = bookmarkedIds.includes(currentLaw.id);

  const handleNextCase = () => {
    const total = currentLaw.caseTemplates.length;
    setCaseIndex((prev) => (prev + 1) % total);
    onAddXp(10, '切換閱讀新案例情境');
  };

  return (
    <div className="space-y-4">
      <div className="bg-[#FFFDF9] border-2 border-[#3E2C1C] rounded-2xl p-4 sm:p-5 shadow-[0_4px_0_#3E2C1C]">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-[#3E2C1C] flex items-center gap-2">
              <span>📜 法規白話館</span>
              <span className="text-xs font-extrabold bg-[#A8DADC] text-[#1D3557] px-2.5 py-0.5 rounded-full border border-[#3E2C1C]">
                非本科救星
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-[#6B533E] mt-1">
              所有法條一律標註引用自<strong>全國法規資料庫</strong>，並拆解為「人話翻譯」與「實務/虛擬案例」。
            </p>
          </div>
          <a
            href="https://law.moj.gov.tw/Index.aspx"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 bg-[#2C4A3E] hover:bg-[#223A30] text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-sm transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-[#F8D046]" />
            <span>前往全國法規資料庫官網檢索</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="relative mb-3">
          <Search className="w-4 h-4 text-[#8C735B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="輸入關鍵字搜尋法規（例如：預售屋、定金、自用住宅、契稅、徵收、審閱期...）"
            className="w-full bg-[#F8F4EE] border-2 border-[#D8C7B4] focus:border-[#3E2C1C] rounded-xl pl-10 pr-4 py-2 text-sm outline-none"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1.5">
          {LAW_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setSelectedCategory(cat);
                setCaseIndex(0);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap border transition-all ${
                selectedCategory === cat
                  ? 'bg-[#3E2C1C] text-[#FFFDF9] border-[#3E2C1C]'
                  : 'bg-[#F5EFE6] text-[#5C4633] border-[#D8C7B4] hover:bg-[#EAE0D3]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filteredLaws.length === 0 ? (
        <div className="bg-[#FFFDF9] border-2 border-[#D8C7B4] rounded-2xl p-8 text-center">
          <p className="text-base font-bold text-[#5C4633] mb-2">
            目前篩選條件下尚無對應精選法條，你可以重設篩選或前往全國法規資料庫查詢完整法規。
          </p>
          <div className="flex justify-center gap-3 mt-4">
            <button
              onClick={() => {
                setSelectedCategory('全部法規');
                setSearchQuery('');
              }}
              className="bg-[#F8D046] border-2 border-[#3E2C1C] px-4 py-2 rounded-xl text-xs font-extrabold"
            >
              顯示全部精選法條
            </button>
            <a
              href="https://law.moj.gov.tw/Index.aspx"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#2C4A3E] text-white px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1"
            >
              開啟全國法規資料庫 <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 space-y-2.5 max-h-[640px] overflow-y-auto pr-1">
            {filteredLaws.map((law) => {
              const isSelected = currentLaw.id === law.id;
              const saved = bookmarkedIds.includes(law.id);
              return (
                <button
                  key={law.id}
                  onClick={() => {
                    setActiveLawId(law.id);
                    setCaseIndex(0);
                  }}
                  className={`w-full text-left p-3.5 rounded-2xl border-2 transition-all ${
                    isSelected
                      ? 'bg-[#FFF9E6] border-[#3E2C1C] shadow-[0_4px_0_#3E2C1C]'
                      : 'bg-[#FFFDF9] border-[#D8C7B4] hover:border-[#8C735B]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[11px] font-extrabold bg-[#E8F1EC] text-[#2C4A3E] px-2 py-0.5 rounded-md">
                      {law.lawName}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {saved && <span className="text-xs">⭐</span>}
                      <span className="text-xs font-black text-[#C85A32]">{law.article}</span>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-[#3E2C1C] line-clamp-2">
                    {law.plainExplanation.summary}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 bg-[#FFFDF9] border-2 border-[#3E2C1C] rounded-2xl p-4 sm:p-6 shadow-[0_5px_0_#3E2C1C]">
            <div className="border-b-2 border-dashed border-[#D8C7B4] pb-4 mb-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className="bg-[#2C4A3E] text-white text-xs sm:text-sm font-extrabold px-3 py-1 rounded-lg">
                    {currentLaw.lawName} {currentLaw.article}
                  </span>
                  <button
                    onClick={() =>
                      onToggleBookmark(currentLaw.id, `${currentLaw.lawName} ${currentLaw.article}`)
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold border transition-all ${
                      isBookmarked
                        ? 'bg-[#FFF3BF] border-[#F59F00] text-[#9A6B16]'
                        : 'bg-[#F8F4EE] border-[#D8C7B4] text-[#5C4633] hover:border-[#3E2C1C]'
                    }`}
                  >
                    <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                    <span>{isBookmarked ? '已存雲端收藏' : '加入雲端收藏'}</span>
                  </button>
                </div>

                <a
                  href={currentLaw.searchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#1D3557] bg-[#E3F2FD] hover:bg-[#BBDEFB] px-3 py-1 rounded-full border border-[#90CAF9]"
                >
                  <span>資料來源：{currentLaw.source}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="bg-[#FFF4E5] border border-[#F5C27A] rounded-xl px-3 py-2 flex items-start gap-2 text-xs text-[#7A4B12]">
                <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                <span>
                  <strong>修法與考點提醒：</strong>
                  {currentLaw.amendmentNote}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 bg-[#F2EAE0] p-1.5 rounded-xl border border-[#D8C7B4] mb-5">
              <button
                onClick={() => setViewMode('plain')}
                className={`py-2 px-2 rounded-lg text-xs sm:text-sm font-extrabold transition-all ${
                  viewMode === 'plain'
                    ? 'bg-[#F8D046] text-[#3E2C1C] border border-[#3E2C1C] shadow-sm'
                    : 'text-[#6B533E] hover:text-[#3E2C1C]'
                }`}
              >
                💡 非本科白話說
              </button>
              <button
                onClick={() => setViewMode('original')}
                className={`py-2 px-2 rounded-lg text-xs sm:text-sm font-extrabold transition-all ${
                  viewMode === 'original'
                    ? 'bg-[#A8DADC] text-[#1D3557] border border-[#3E2C1C] shadow-sm'
                    : 'text-[#6B533E] hover:text-[#3E2C1C]'
                }`}
              >
                📖 全國法規原文
              </button>
              <button
                onClick={() => setViewMode('case')}
                className={`py-2 px-2 rounded-lg text-xs sm:text-sm font-extrabold transition-all ${
                  viewMode === 'case'
                    ? 'bg-[#F4A261] text-[#3E2C1C] border border-[#3E2C1C] shadow-sm'
                    : 'text-[#6B533E] hover:text-[#3E2C1C]'
                }`}
              >
                🎭 實務/虛擬案例
              </button>
            </div>

            {viewMode === 'plain' && (
              <div className="space-y-4">
                <div className="bg-[#FFFBEB] border-2 border-[#F5D76E] rounded-2xl p-4">
                  <p className="text-xs font-extrabold text-[#9A6B16] mb-1">一句話秒懂核心精神：</p>
                  <p className="text-sm sm:text-base font-extrabold text-[#3E2C1C] leading-relaxed">
                    {currentLaw.plainExplanation.summary}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs sm:text-sm font-extrabold text-[#2C4A3E] mb-2 flex items-center gap-1.5">
                    <Layers className="w-4 h-4" />
                    <span>構成要件拆解（考試選擇題最愛挖洞的地方）：</span>
                  </h4>
                  <ul className="space-y-2">
                    {currentLaw.plainExplanation.elements.map((el, idx) => (
                      <li
                        key={idx}
                        className="bg-[#F8F4EE] border border-[#E0D4C5] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#3E2C1C] flex items-start gap-2"
                      >
                        <span className="bg-[#2C4A3E] text-white text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span>{el}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-[#FDECEC] border border-[#F5B7B1] rounded-xl p-3.5 text-xs sm:text-sm text-[#78281F]">
                  <strong>⚖️ 法律效果 / 罰則：</strong>
                  {currentLaw.plainExplanation.legalEffect}
                </div>
              </div>
            )}

            {viewMode === 'original' && (
              <div className="space-y-4">
                <div className="bg-[#F4F7F6] border-2 border-[#B8C9C3] rounded-2xl p-4 sm:p-5">
                  <div className="flex items-center justify-between text-xs text-[#4A6B5D] font-bold mb-2">
                    <span>【條文原文對照】</span>
                    <span>引用自：全國法規資料庫</span>
                  </div>
                  <p className="text-sm sm:text-base leading-loose text-[#1F2D27] font-medium whitespace-pre-line">
                    {currentLaw.originalText}
                  </p>
                </div>
                <div className="flex justify-end">
                  <button
                    onClick={() => onAddXp(15, '精讀法規原文條文')}
                    className="bg-[#2C4A3E] text-white text-xs font-extrabold px-4 py-2 rounded-xl hover:bg-[#21382F] transition-colors"
                  >
                    ✅ 我已讀懂本條原文（+15 XP）
                  </button>
                </div>
              </div>
            )}

            {viewMode === 'case' && (
              <div className="space-y-4">
                {(() => {
                  const activeCase =
                    currentLaw.caseTemplates[caseIndex % currentLaw.caseTemplates.length];
                  return (
                    <div className="bg-[#FFF7F0] border-2 border-[#F4A261] rounded-2xl p-4 sm:p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="bg-[#F4A261] text-[#3E2C1C] text-xs font-extrabold px-3 py-1 rounded-full">
                          情境案例 #{(caseIndex % currentLaw.caseTemplates.length) + 1}：{activeCase.title}
                        </span>
                        {currentLaw.caseTemplates.length > 1 && (
                          <button
                            onClick={handleNextCase}
                            className="inline-flex items-center gap-1 bg-[#FFFDF9] hover:bg-[#FDEBD0] border border-[#3E2C1C] text-xs font-extrabold px-3 py-1 rounded-full"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>切換另一則虛擬案例</span>
                          </button>
                        )}
                      </div>

                      <div className="bg-white border border-[#EED6C4] rounded-xl p-3.5">
                        <p className="text-xs font-extrabold text-[#B85D19] mb-1">【案例狀況模擬】</p>
                        <p className="text-xs sm:text-sm text-[#3E2C1C] leading-relaxed">
                          {activeCase.scenario}
                        </p>
                      </div>

                      <div className="bg-[#E8F4EE] border border-[#A3D1BC] rounded-xl p-3.5">
                        <p className="text-xs font-extrabold text-[#1E563E] mb-1">
                          【法規套用與經紀人判斷解析】
                        </p>
                        <p className="text-xs sm:text-sm text-[#1B4332] leading-relaxed">
                          {activeCase.analysis}
                        </p>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 視圖 2：案例劇場（情境案例自動產生器 + 互動抉擇測驗）
// ============================================================================
function CaseTheaterView({ onAddXp, onAddWrong }) {
  const [selectedTopicIndex, setSelectedTopicIndex] = useState(0);
  const [variantIndex, setVariantIndex] = useState(0);
  const [chosenOption, setChosenOption] = useState(null);

  const currentTopic = CASE_GENERATOR_SCENARIOS[selectedTopicIndex];
  const currentScenario = currentTopic.variants[variantIndex % currentTopic.variants.length];

  const handleGenerateRandomCase = () => {
    const nextTopicIdx = Math.floor(Math.random() * CASE_GENERATOR_SCENARIOS.length);
    const nextVarIdx = Math.floor(
      Math.random() * CASE_GENERATOR_SCENARIOS[nextTopicIdx].variants.length
    );
    setSelectedTopicIndex(nextTopicIdx);
    setVariantIndex(nextVarIdx);
    setChosenOption(null);
  };

  const handleSelectOption = (idx) => {
    if (chosenOption !== null) return;
    setChosenOption(idx);
    if (idx === currentScenario.correctIndex) {
      onAddXp(30, '案例劇場情境判斷正確！');
    } else {
      onAddWrong({
        id: `case-${currentTopic.id}-${variantIndex}`,
        type: '案例劇場實戰',
        question: `${currentScenario.situation} —— ${currentScenario.question}`,
        correctAnswer: currentScenario.options[currentScenario.correctIndex],
        explanation: currentScenario.explanation
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-[#FFFDF9] border-2 border-[#3E2C1C] rounded-2xl p-4 sm:p-5 shadow-[0_4px_0_#3E2C1C] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-[#3E2C1C] flex items-center gap-2">
            <span>🎭 案例劇場・實務情境產生器</span>
          </h2>
          <p className="text-xs sm:text-sm text-[#6B533E] mt-1">
            把生硬法條變成仲介帶看、簽約、報稅現場！如果你是經紀人，該怎麼做才不會違法？
          </p>
        </div>

        <button
          onClick={handleGenerateRandomCase}
          className="inline-flex items-center gap-2 bg-[#F4A261] hover:bg-[#EE8E42] text-[#3E2C1C] border-2 border-[#3E2C1C] px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold shadow-[0_3px_0_#3E2C1C] active:translate-y-0.5 transition-all"
        >
          <RefreshCw className="w-4 h-4" />
          <span>隨機生成新案例</span>
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {CASE_GENERATOR_SCENARIOS.map((sc, idx) => (
          <button
            key={sc.id}
            onClick={() => {
              setSelectedTopicIndex(idx);
              setVariantIndex(0);
              setChosenOption(null);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap border-2 transition-all ${
              selectedTopicIndex === idx
                ? 'bg-[#3E2C1C] text-[#FFFDF9] border-[#3E2C1C]'
                : 'bg-[#FFFDF9] text-[#5C4633] border-[#D8C7B4] hover:border-[#3E2C1C]'
            }`}
          >
            主題 {idx + 1}：{sc.topic}
          </button>
        ))}
      </div>

      <div className="bg-[#FFFDF9] border-2 border-[#3E2C1C] rounded-3xl p-4 sm:p-6 shadow-[0_6px_0_#3E2C1C] space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-[#F6EFE6] border border-[#D8C7B4] rounded-2xl p-3.5 text-xs">
          <div className="bg-white rounded-xl p-2.5 border border-[#E5D9CA]">
            <span className="text-[#8C735B] font-bold block">👤 買方 / 請求人</span>
            <span className="font-extrabold text-[#3E2C1C] text-sm">{currentScenario.buyer}</span>
          </div>
          <div className="bg-white rounded-xl p-2.5 border border-[#E5D9CA]">
            <span className="text-[#8C735B] font-bold block">🏡 賣方 / 相對人</span>
            <span className="font-extrabold text-[#3E2C1C] text-sm">{currentScenario.seller}</span>
          </div>
          <div className="bg-white rounded-xl p-2.5 border border-[#E5D9CA]">
            <span className="text-[#8C735B] font-bold block">📍 交易標的物</span>
            <span className="font-extrabold text-[#3E2C1C] text-sm">{currentScenario.property}</span>
          </div>
        </div>

        <div className="bg-[#FFF9EC] border-2 border-[#F3D28B] rounded-2xl p-4 sm:p-5">
          <span className="inline-block bg-[#F8D046] border border-[#3E2C1C] text-xs font-extrabold px-2.5 py-0.5 rounded-md mb-2">
            案情經過
          </span>
          <p className="text-sm sm:text-base text-[#3E2C1C] leading-relaxed font-medium">
            {currentScenario.situation}
          </p>
        </div>

        <div>
          <h3 className="text-sm sm:text-base font-black text-[#2C4A3E] mb-3 flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-[#C85A32]" />
            <span>{currentScenario.question}</span>
          </h3>

          <div className="space-y-2.5">
            {currentScenario.options.map((opt, idx) => {
              let btnStyle =
                'bg-[#FFFDF9] border-[#D8C7B4] hover:border-[#3E2C1C] text-[#3E2C1C]';
              if (chosenOption !== null) {
                if (idx === currentScenario.correctIndex) {
                  btnStyle = 'bg-[#D7F0E3] border-[#2C7A54] text-[#14452F] font-extrabold';
                } else if (idx === chosenOption) {
                  btnStyle = 'bg-[#FADBD8] border-[#C0392B] text-[#78281F]';
                } else {
                  btnStyle = 'bg-gray-50 border-gray-200 text-gray-400';
                }
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleSelectOption(idx)}
                  disabled={chosenOption !== null}
                  className={`w-full text-left p-3.5 rounded-2xl border-2 text-xs sm:text-sm transition-all flex items-start gap-3 ${btnStyle}`}
                >
                  <span className="font-black shrink-0">{['A', 'B', 'C', 'D'][idx]}.</span>
                  <span className="flex-1 leading-relaxed">{opt}</span>
                  {chosenOption !== null && idx === currentScenario.correctIndex && (
                    <CheckCircle2 className="w-5 h-5 text-[#2C7A54] shrink-0" />
                  )}
                  {chosenOption === idx && idx !== currentScenario.correctIndex && (
                    <XCircle className="w-5 h-5 text-[#C0392B] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {chosenOption !== null && (
          <div className="bg-[#EBF5F0] border-2 border-[#2C4A3E] rounded-2xl p-4 sm:p-5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-black text-sm text-[#2C4A3E]">
                {chosenOption === currentScenario.correctIndex
                  ? '🎉 判斷精準！具備專業經紀人水準！'
                  : '💡 差一點點！已自動收入「我的雲端錯題本」'}
              </span>
              <span className="text-xs font-bold bg-white px-2.5 py-1 rounded-full border border-[#2C4A3E] text-[#2C4A3E]">
                依據：{currentScenario.lawRef}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#1E3B2F] leading-relaxed">
              {currentScenario.explanation}
            </p>
            <div className="pt-2 flex justify-end">
              <button
                onClick={handleGenerateRandomCase}
                className="bg-[#2C4A3E] text-white text-xs font-extrabold px-4 py-2 rounded-xl hover:bg-[#1F362D]"
              >
                挑戰下一則案例 →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 視圖 3：近十年考古題解析館（含擬答、擬答成因、考點與陷阱剖析）
// ============================================================================
function PastExamsView({ onAddXp, onAddWrong, bookmarkedIds, onToggleBookmark }) {
  const [selectedYear, setSelectedYear] = useState('全部年份');
  const [selectedType, setSelectedType] = useState('全部題型');
  const [userAnswers, setUserAnswers] = useState({});
  const [revealedIds, setRevealedIds] = useState({});

  const years = ['全部年份', '114年', '113年', '112年', '111年', '110年', '109年'];
  const types = ['全部題型', '選擇題', '申論題'];

  const filteredExams = useMemo(() => {
    return PAST_EXAMS_DATA.filter((ex) => {
      const matchYear = selectedYear === '全部年份' || ex.year === selectedYear;
      const matchType = selectedType === '全部題型' || ex.type === selectedType;
      return matchYear && matchType;
    });
  }, [selectedYear, selectedType]);

  const handleChooseOption = (exam, optIdx) => {
    if (userAnswers[exam.id] !== undefined) return;
    setUserAnswers((prev) => ({ ...prev, [exam.id]: optIdx }));
    setRevealedIds((prev) => ({ ...prev, [exam.id]: true }));

    if (optIdx === exam.correctOption) {
      onAddXp(25, `答對 ${exam.year} 考古題！`);
    } else {
      onAddWrong({
        id: exam.id,
        type: `${exam.year} 考古題（${exam.lawTag}）`,
        question: exam.question,
        correctAnswer: exam.suggestedAnswer,
        explanation: exam.answerOriginAndExplanation.whyThisAnswer
      });
    }
  };

  const toggleReveal = (examId) => {
    setRevealedIds((prev) => ({ ...prev, [examId]: !prev[examId] }));
  };

  return (
    <div className="space-y-4">
      <div className="bg-[#FFFDF9] border-2 border-[#3E2C1C] rounded-2xl p-4 sm:p-5 shadow-[0_4px_0_#3E2C1C]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-[#3E2C1C]">
              📝 近十年考古題解析館（擬答 ＋ 擬答成因剖析）
            </h2>
            <p className="text-xs sm:text-sm text-[#6B533E] mt-1">
              不只告訴你答案是 A 還是 B，更拆解<strong>「命題老師為什麼這樣出」</strong>與<strong>「申論題閱卷給分架構」</strong>。
            </p>
          </div>
          <span className="bg-[#FFB4A2] border border-[#3E2C1C] text-xs font-extrabold px-3 py-1 rounded-full">
            專技普考不動產經紀人
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1.5 overflow-x-auto">
            {years.map((y) => (
              <button
                key={y}
                onClick={() => setSelectedYear(y)}
                className={`px-3 py-1 rounded-full text-xs font-extrabold border ${
                  selectedYear === y
                    ? 'bg-[#2C4A3E] text-white border-[#2C4A3E]'
                    : 'bg-[#F5EFE6] text-[#5C4633] border-[#D8C7B4]'
                }`}
              >
                {y}
              </button>
            ))}
          </div>
          <span className="text-[#D8C7B4] hidden sm:inline">|</span>
          <div className="flex gap-1.5">
            {types.map((t) => (
              <button
                key={t}
                onClick={() => setSelectedType(t)}
                className={`px-3 py-1 rounded-full text-xs font-extrabold border ${
                  selectedType === t
                    ? 'bg-[#C85A32] text-white border-[#C85A32]'
                    : 'bg-[#F5EFE6] text-[#5C4633] border-[#D8C7B4]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {filteredExams.map((exam) => {
          const picked = userAnswers[exam.id];
          const isRevealed = !!revealedIds[exam.id];
          const isBookmarked = bookmarkedIds.includes(exam.id);

          return (
            <div
              key={exam.id}
              className="bg-[#FFFDF9] border-2 border-[#3E2C1C] rounded-2xl p-4 sm:p-6 shadow-[0_5px_0_#3E2C1C] space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-[#3E2C1C] text-[#F8D046] text-xs font-extrabold px-2.5 py-0.5 rounded-md">
                    {exam.year}
                  </span>
                  <span className="bg-[#E8F1EC] text-[#2C4A3E] text-xs font-extrabold px-2.5 py-0.5 rounded-md border border-[#B7D3C4]">
                    {exam.subject}
                  </span>
                  <span className="bg-[#FFF3E0] text-[#B85D19] text-xs font-bold px-2.5 py-0.5 rounded-md">
                    #{exam.lawTag}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onToggleBookmark(exam.id, `${exam.year} ${exam.lawTag}考題`)}
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold border ${
                      isBookmarked
                        ? 'bg-[#FFF3BF] border-[#F59F00] text-[#9A6B16]'
                        : 'bg-[#F8F4EE] border-[#D8C7B4] text-[#5C4633]'
                    }`}
                  >
                    <Bookmark className={`w-3 h-3 ${isBookmarked ? 'fill-current' : ''}`} />
                    <span>{isBookmarked ? '已收藏' : '收藏'}</span>
                  </button>
                  <span
                    className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${
                      exam.type === '申論題'
                        ? 'bg-[#FCE4EC] text-[#AD1457] border-[#F48FB1]'
                        : 'bg-[#E3F2FD] text-[#1565C0] border-[#90CAF9]'
                    }`}
                  >
                    {exam.type}
                  </span>
                </div>
              </div>

              <p className="text-sm sm:text-base font-extrabold text-[#3E2C1C] leading-relaxed">
                {exam.question}
              </p>

              {exam.type === '選擇題' && (
                <div className="space-y-2">
                  {exam.options.map((opt, idx) => {
                    let style = 'bg-[#F8F4EE] border-[#D8C7B4] hover:border-[#3E2C1C]';
                    if (picked !== undefined) {
                      if (idx === exam.correctOption) {
                        style = 'bg-[#D7F0E3] border-[#2C7A54] text-[#14452F] font-extrabold';
                      } else if (idx === picked) {
                        style = 'bg-[#FADBD8] border-[#C0392B] text-[#78281F]';
                      }
                    }

                    return (
                      <button
                        key={idx}
                        onClick={() => handleChooseOption(exam, idx)}
                        disabled={picked !== undefined}
                        className={`w-full text-left p-3 rounded-xl border-2 text-xs sm:text-sm flex items-start gap-2.5 transition-all ${style}`}
                      >
                        <span className="font-black">({['A', 'B', 'C', 'D'][idx]})</span>
                        <span className="flex-1">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <button
                  onClick={() => toggleReveal(exam.id)}
                  className="inline-flex items-center gap-1.5 bg-[#F8D046] hover:bg-[#F5C623] text-[#3E2C1C] border-2 border-[#3E2C1C] px-4 py-1.5 rounded-xl text-xs font-extrabold shadow-[0_2px_0_#3E2C1C]"
                >
                  <Lightbulb className="w-4 h-4" />
                  <span>{isRevealed ? '收合擬答與成因講解' : '展開【擬答】與【擬答成因講解】'}</span>
                </button>
              </div>

              {isRevealed && (
                <div className="bg-[#F4F8F6] border-2 border-[#2C4A3E] rounded-2xl p-4 sm:p-5 space-y-3.5">
                  <div className="bg-white border border-[#B7D3C4] rounded-xl p-3.5">
                    <p className="text-xs font-black text-[#2C4A3E] mb-1">【參考擬答】</p>
                    <p className="text-xs sm:text-sm text-[#1E3B2F] font-bold whitespace-pre-line leading-relaxed">
                      {exam.suggestedAnswer}
                    </p>
                  </div>

                  <div className="bg-[#FFFDF7] border border-[#E6D5B8] rounded-xl p-3.5">
                    <p className="text-xs font-black text-[#9A6B16] mb-1">
                      【擬答成因與法理推演】
                    </p>
                    <p className="text-xs sm:text-sm text-[#3E2C1C] whitespace-pre-line leading-relaxed">
                      {exam.answerOriginAndExplanation.whyThisAnswer}
                    </p>
                  </div>

                  <div className="bg-[#FFF5F5] border border-[#F5C6CB] rounded-xl p-3.5">
                    <p className="text-xs font-black text-[#B83232] mb-1">
                      【考點陷阱與閱卷提醒】
                    </p>
                    <p className="text-xs sm:text-sm text-[#5C1D1D] whitespace-pre-line leading-relaxed">
                      {exam.answerOriginAndExplanation.examTrap}
                    </p>
                  </div>

                  <div className="text-right text-[11px] font-bold text-[#4A6B5D]">
                    法條依據：{exam.answerOriginAndExplanation.relatedLaws}（全國法規資料庫）
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 視圖 4：互動練習場（法條找碴王：是非連擊挑戰）
// ============================================================================
function InteractiveArcadeView({ onAddXp, onAddWrong }) {
  const [gameState, setGameState] = useState('ready');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [lastFeedback, setLastFeedback] = useState(null);

  const currentQuestion = TRUE_FALSE_QUIZ[currentIndex];

  const startGame = () => {
    setGameState('playing');
    setCurrentIndex(0);
    setScore(0);
    setCombo(0);
    setLastFeedback(null);
  };

  const handleAnswer = (userChoice) => {
    if (lastFeedback !== null) return;
    const isCorrect = userChoice === currentQuestion.isTrue;

    if (isCorrect) {
      const nextCombo = combo + 1;
      const earned = 20 + nextCombo * 5;
      setCombo(nextCombo);
      setScore((prev) => prev + earned);
      onAddXp(earned, `法條找碴答對！${nextCombo} 連擊`);
      setLastFeedback({
        correct: true,
        text: `⭕ 眼力太準了！${currentQuestion.explanation}`
      });
    } else {
      setCombo(0);
      onAddWrong({
        id: currentQuestion.id,
        type: `法條找碴王（${currentQuestion.lawTag}）`,
        question: currentQuestion.statement,
        correctAnswer: currentQuestion.isTrue ? '正確（O）' : '錯誤（X）',
        explanation: currentQuestion.explanation
      });
      setLastFeedback({
        correct: false,
        text: `❌ 掉進法條陷阱啦！${currentQuestion.explanation}`
      });
    }
  };

  const handleNext = () => {
    setLastFeedback(null);
    if (currentIndex + 1 < TRUE_FALSE_QUIZ.length) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setGameState('finished');
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-[#263C5A] border-4 border-[#3E2C1C] rounded-3xl p-5 sm:p-8 text-white shadow-[0_8px_0_#3E2C1C]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-white/15 pb-4 mb-6">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🕹️</span>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-[#F8D046] tracking-wide">
                法條找碴王・是非快問快答機台
              </h2>
              <p className="text-xs text-blue-200">
                專治數字陷阱、邊界條件與修法盲點！
              </p>
            </div>
          </div>

          {gameState === 'playing' && (
            <div className="flex items-center gap-3 bg-black/30 px-4 py-1.5 rounded-full border border-white/20 text-xs sm:text-sm font-extrabold">
              <span className="text-[#90BE6D]">得分：{score}</span>
              <span>|</span>
              <span className="text-[#F8D046]">🔥 {combo} 連擊</span>
            </div>
          )}
        </div>

        {gameState === 'ready' && (
          <div className="text-center py-8 space-y-5">
            <div className="text-5xl">🧐⚖️</div>
            <h3 className="text-xl sm:text-2xl font-black">
              你能看穿這 {TRUE_FALSE_QUIZ.length} 道法條敘述的真假嗎？
            </h3>
            <p className="text-xs sm:text-sm text-blue-100 max-w-md mx-auto leading-relaxed">
              每題會出現一句不動產法規實務敘述，請判斷「⭕ 完全正確」或「❌ 含有陷阱錯誤」，連擊越高獲得的雲端 XP 越多！
            </p>
            <button
              onClick={startGame}
              className="bg-[#90BE6D] hover:bg-[#7FB05B] text-[#1D2D16] border-2 border-[#3E2C1C] px-8 py-3.5 rounded-2xl text-base font-black shadow-[0_4px_0_#1D2D16] active:translate-y-0.5 transition-all"
            >
              ▶ 開始挑戰（共 {TRUE_FALSE_QUIZ.length} 題）
            </button>
          </div>
        )}

        {gameState === 'playing' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between text-xs font-bold text-blue-200">
              <span>
                第 {currentIndex + 1} / {TRUE_FALSE_QUIZ.length} 關
              </span>
              <span className="bg-white/15 px-2.5 py-0.5 rounded-full">
                考點：{currentQuestion.lawTag}
              </span>
            </div>

            <div className="bg-[#FFFDF9] text-[#3E2C1C] border-4 border-[#1B2B40] rounded-2xl p-5 sm:p-6 min-h-[140px] flex items-center justify-center text-center shadow-inner">
              <p className="text-base sm:text-lg font-extrabold leading-relaxed">
                「{currentQuestion.statement}」
              </p>
            </div>

            {lastFeedback === null ? (
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => handleAnswer(true)}
                  className="bg-[#43AA8B] hover:bg-[#389478] text-white border-2 border-[#1B2B40] py-4 rounded-2xl text-lg font-black shadow-[0_4px_0_#1B2B40] active:translate-y-0.5 transition-all"
                >
                  ⭕ 正確無誤
                </button>
                <button
                  onClick={() => handleAnswer(false)}
                  className="bg-[#F94144] hover:bg-[#E03134] text-white border-2 border-[#1B2B40] py-4 rounded-2xl text-lg font-black shadow-[0_4px_0_#1B2B40] active:translate-y-0.5 transition-all"
                >
                  ❌ 陷阱錯誤
                </button>
              </div>
            ) : (
              <div
                className={`rounded-2xl p-4 border-2 space-y-3 ${
                  lastFeedback.correct
                    ? 'bg-[#1E4D3B] border-[#90BE6D] text-white'
                    : 'bg-[#5C1D24] border-[#F4A261] text-white'
                }`}
              >
                <p className="text-xs sm:text-sm leading-relaxed font-medium">
                  {lastFeedback.text}
                </p>
                <div className="flex justify-end">
                  <button
                    onClick={handleNext}
                    className="bg-[#F8D046] text-[#3E2C1C] px-5 py-2 rounded-xl text-xs sm:text-sm font-black"
                  >
                    {currentIndex + 1 < TRUE_FALSE_QUIZ.length ? '下一關 →' : '查看結算成績 🏆'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {gameState === 'finished' && (
          <div className="text-center py-8 space-y-4">
            <Trophy className="w-16 h-16 text-[#F8D046] mx-auto" />
            <h3 className="text-2xl font-black text-[#F8D046]">闖關完成！</h3>
            <p className="text-lg font-extrabold">本次總得分：{score} 分</p>
            <p className="text-xs sm:text-sm text-blue-100">
              答錯的題目已經自動收納進「我的雲端專區 → 錯題回顧本」，換裝置登入也能隨時複習！
            </p>
            <button
              onClick={startGame}
              className="bg-[#F8D046] text-[#3E2C1C] px-6 py-3 rounded-2xl text-sm font-black shadow-[0_4px_0_#1B2B40]"
            >
              再玩一局刷高分 🔄
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 視圖 5：我的雲端專區（雲端帳號資訊 + 錯題本 + 口訣筆記便利貼 + 抒發信箱）
// ============================================================================
function MyZoneView({
  user,
  syncStatus,
  onGoogleLogin,
  wrongItems,
  onRemoveWrong,
  notes,
  onAddNote,
  onDeleteNote,
  moodInput,
  setMoodInput,
  moodReplies,
  onSendMood,
  unlockedBadges,
  bookmarkedIds,
  xp,
  level
}) {
  const [noteTag, setNoteTag] = useState('自訂考點口訣');
  const [noteContent, setNoteContent] = useState('');

  const isGoogleUser = user && !user.isAnonymous;

  const handleCreateNote = (e) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    onAddNote(noteTag.trim() || '法規筆記', noteContent.trim());
    setNoteContent('');
  };

  return (
    <div className="space-y-6">
      {/* 個人雲端帳號與練功成就面板 */}
      <div className="bg-[#FFFDF9] border-2 border-[#3E2C1C] rounded-2xl p-4 sm:p-5 shadow-[0_4px_0_#3E2C1C] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-[#3E2C1C]">
              📮 我的雲端練功課桌與抒發小天地
            </h2>
            <p className="text-xs sm:text-sm text-[#6B533E] mt-0.5">
              當前等級 <strong>Lv.{level}</strong>（累積 {xp} XP）｜已解鎖{' '}
              <strong>{unlockedBadges.length} / {BADGES_CONFIG.length}</strong> 枚徽章｜雲端收藏{' '}
              <strong>{bookmarkedIds.length}</strong> 筆
            </p>
          </div>

          {/* 雲端帳號識別卡 */}
          <div className="bg-[#F0F7FF] border-2 border-[#93C5FD] rounded-xl px-3.5 py-2 flex flex-wrap items-center gap-3">
            <div className="text-xs">
              <p className="font-black text-[#1E3A8A] flex items-center gap-1">
                <Cloud className="w-3.5 h-3.5" />
                <span>
                  {isGoogleUser
                    ? `Google 帳號：${user.displayName || user.email}`
                    : '訪客雲端空間（尚未綁定 Google）'}
                </span>
              </p>
              <p className="text-[11px] text-[#3B82F6] font-mono mt-0.5">
                雲端識別碼：{user ? user.uid : '連線中...'}（{syncStatus === 'synced' ? '已即時同步' : '同步中'}）
              </p>
            </div>
            {!isGoogleUser && (
              <button
                onClick={onGoogleLogin}
                className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold px-3 py-1.5 rounded-lg shadow-xs"
              >
                綁定 Google 帳號
              </button>
            )}
          </div>
        </div>

        {/* 徽章列 */}
        <div className="flex flex-wrap gap-2 pt-1 border-t border-[#E5D9CA]">
          {BADGES_CONFIG.map((b) => {
            const unlocked = unlockedBadges.some((ub) => ub.id === b.id);
            return (
              <div
                key={b.id}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs ${
                  unlocked
                    ? 'bg-[#FFF9DB] border-[#3E2C1C] text-[#3E2C1C] font-extrabold'
                    : 'bg-gray-100 border-gray-300 text-gray-400'
                }`}
              >
                <span className="text-base">{b.icon}</span>
                <div>
                  <p>{b.name}</p>
                  <p className="text-[10px] font-normal">{b.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 三欄主體：錯題回顧本 + 口訣筆記便利貼 + 抒發小天地 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 1. 錯題回顧本 */}
        <div className="bg-[#FFFDF9] border-2 border-[#3E2C1C] rounded-2xl p-4 shadow-[0_4px_0_#3E2C1C] flex flex-col">
          <div className="flex items-center justify-between border-b border-[#E5D9CA] pb-2.5 mb-3">
            <h3 className="font-black text-base text-[#B83232] flex items-center gap-1.5">
              <span>📕 雲端錯題回顧本</span>
            </h3>
            <span className="text-xs font-bold bg-[#FADBD8] text-[#78281F] px-2 py-0.5 rounded-full">
              {wrongItems.length} 題
            </span>
          </div>

          {wrongItems.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 text-xs text-[#8C735B]">
              <span className="text-3xl mb-2">✨</span>
              <p>目前錯題本是空的！</p>
              <p className="mt-1">答錯的題目會自動寫入您的個人雲端空間！</p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
              {wrongItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-[#FFF6F6] border border-[#F5C6CB] rounded-xl p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-[#B83232]">{item.type}</span>
                    <button
                      onClick={() => onRemoveWrong(item.id)}
                      title="我已學會，從雲端移除此錯題"
                      className="text-gray-400 hover:text-[#2C7A54] flex items-center gap-0.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>已學會</span>
                    </button>
                  </div>
                  <p className="font-bold text-[#3E2C1C]">{item.question}</p>
                  <p className="text-[#1E563E] font-extrabold">正解：{item.correctAnswer}</p>
                  <p className="text-[#5C4633] leading-relaxed">{item.explanation}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 2. 口訣與筆記便利貼 */}
        <div className="bg-[#FFFDF9] border-2 border-[#3E2C1C] rounded-2xl p-4 shadow-[0_4px_0_#3E2C1C] flex flex-col">
          <div className="flex items-center justify-between border-b border-[#E5D9CA] pb-2.5 mb-3">
            <h3 className="font-black text-base text-[#2C4A3E]">🗒️ 雲端法規口訣便利貼</h3>
            <span className="text-[11px] text-[#2563EB] font-bold">即時同步雲端</span>
          </div>

          <form onSubmit={handleCreateNote} className="space-y-2 mb-3">
            <input
              type="text"
              value={noteTag}
              onChange={(e) => setNoteTag(e.target.value)}
              placeholder="標籤（例：土地稅法數字）"
              className="w-full bg-[#F8F4EE] border border-[#D8C7B4] rounded-lg px-2.5 py-1.5 text-xs font-bold outline-none"
            />
            <textarea
              rows={2}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="寫下你的背誦口訣或易混淆重點..."
              className="w-full bg-[#FFFBEB] border border-[#E6D5B8] rounded-lg px-2.5 py-1.5 text-xs outline-none resize-none"
            />
            <button
              type="submit"
              className="w-full bg-[#F8D046] hover:bg-[#F5C623] text-[#3E2C1C] border border-[#3E2C1C] py-1.5 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>貼上新便利貼（同步雲端）</span>
            </button>
          </form>

          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
            {notes.map((n) => (
              <div
                key={n.id}
                className="bg-[#FFF9DB] border border-[#F0D97D] rounded-xl p-3 text-xs relative group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-extrabold text-[#8A6214]">#{n.tag}</span>
                  <button
                    onClick={() => onDeleteNote(n.id)}
                    className="text-gray-400 hover:text-red-500"
                    title="刪除筆記"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-[#3E2C1C] leading-relaxed whitespace-pre-line">{n.content}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 3. 抒發小天地 */}
        <div className="bg-[#FFF5F7] border-2 border-[#3E2C1C] rounded-2xl p-4 shadow-[0_4px_0_#3E2C1C] flex flex-col">
          <div className="flex items-center justify-between border-b border-[#F2C6CE] pb-2.5 mb-3">
            <h3 className="font-black text-base text-[#9E2A47] flex items-center gap-1.5">
              <MessageSquareHeart className="w-4 h-4" />
              <span>💌 考生抒發小天地</span>
            </h3>
            <span className="text-[11px] font-bold text-[#9E2A47]">練功房助教暖心回信</span>
          </div>

          <div className="space-y-2 mb-3">
            <textarea
              rows={2}
              value={moodInput}
              onChange={(e) => setMoodInput(e.target.value)}
              placeholder="上班好累還要背法條？寫下你的備考心情，投進抒發信箱..."
              className="w-full bg-white border border-[#E5A9B4] rounded-xl px-3 py-2 text-xs outline-none resize-none"
            />
            <button
              onClick={onSendMood}
              className="w-full bg-[#E5989B] hover:bg-[#D88286] text-[#3E2C1C] border border-[#3E2C1C] py-1.5 rounded-xl text-xs font-extrabold"
            >
              📮 投遞心情信件（+15 XP）
            </button>
          </div>

          <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
            {moodReplies.map((m) => (
              <div key={m.id} className="bg-white border border-[#F2C6CE] rounded-xl p-3 text-xs space-y-2">
                <p className="text-[#6B533E] bg-[#FDF2F4] p-2 rounded-lg">
                  <strong>你說：</strong>
                  {m.userText}
                </p>
                <p className="text-[#2C4A3E] leading-relaxed font-medium">
                  <strong>🍍 助教回信：</strong>
                  {m.botReply}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}