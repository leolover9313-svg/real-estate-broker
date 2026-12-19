import React, { useState } from 'react';
import Mascot from './Mascot.jsx';
import LineCommunityCard from './LineCommunityCard.jsx';
import {
  POINTS_PRICING_DRAFT,
  usePointsWallet,
} from '../utils/points.js';
import {
  BookOpen,
  Check,
  ChevronDown,
  Coins,
  Crown,
  KeyRound,
  Minus,
  ScrollText,
  Sparkles,
  Sprout,
  Zap,
} from 'lucide-react';

// ============================================================
// 拜師入門（購買頁）— 可購買版（LINE Pay Money 手動收、確認到帳發金鑰）
// App.jsx 用法：<MembershipScene checkInDates={workspace.checkInDates}
//   currentTier={currentTier} expiresAt={expiresAt} />
// currentTier：'outer' 外門（預設）｜'inner' 內門｜'disciple' 親傳；
// 還沒接會員等級時不傳，頁面以「外門」呈現，不會誤導使用者已付費。
// ------------------------------------------------------------
// 定價已定案。所有價格集中在下面這個 PRICING 物件，
// 要改價格只改這裡，頁面文案會自動跟著算（例如「一天不到 X 元」）。
// 付款方式：LINE Pay Money 手動收，確認到帳才發啟用金鑰。
// 不會跳出假的付款畫面；聯絡走 LINE 社群。之後接金流時把 handleCta 換掉即可。
// ============================================================
export const PRICING = {
  // 內門年租（主推）
  innerYearPrice: 699, // 元 / 年
  innerDays: 365,
  // 親傳年租
  discipleYearPrice: 1299, // 元 / 年
  discipleDays: 365,
  // 儲值點數（速通）
  pointsPackPrice: 100, // 元
  pointsPackAmount: 120, // 點（100 元送 20 點）
  pointsPackBonus: 20, // 贈送點數
  // 兌換扣點以 utils/points.js 為唯一來源（AI 2／範文 20／申論 20）；
  // 講義改重要度分級（基礎 20／重要 40／核心必考 50，見 lectureTiers.js），到講堂依章節解鎖，這裡只顯示不兌換
  pointsCosts: [
    { key: 'lectureChapter', label: '講義一章（★20／★★40／★★★50 點）', points: null },
    { key: 'aiAnalysis', label: 'AI 解析一次', points: POINTS_PRICING_DRAFT.redeemItems.aiAnalysis.points },
    { key: 'essayReview', label: '申論批改一次', points: POINTS_PRICING_DRAFT.redeemItems.essayReview.points },
    { key: 'writingAi', label: '文心劍閣 AI 範文一次', points: POINTS_PRICING_DRAFT.redeemItems.writingAi.points },
  ],
  // 聯絡取得金鑰的方式（之後填上 LINE / 信箱 / 表單連結，留空就只顯示說明文字）
  contactUrl: 'https://line.me/ti/g2/RpfhrpP-LB9-VpztPYgVGdyR5Fm1RhD9oWr60g',
  contactLabel: '到 LINE 社群聯絡掌門人',
};

const TIERS = [
  {
    id: 'outer',
    name: '外門弟子',
    tagline: '免費，而且真的能用來備考',
    icon: Sprout,
    price: () => '免費',
    priceNote: '不用綁卡、不用試用倒數',
    features: [
      { label: '選擇題演武練習', included: true },
      { label: '錯題本（雪恥）累積與複習', included: true },
      { label: '自己的筆記、簽到紀錄', included: true },
      { label: '法條藏經閣查詢', included: true },
      { label: '神算錢莊試算工具', included: true },
      { label: '四科講義每科前三章免費（其餘章節點數解鎖）', included: true },
      { label: `AI 解析每日 ${POINTS_PRICING_DRAFT.aiDailyLimit.outer} 次（超限可用點數兌換）`, included: true },
      { label: '申論批改（親傳專屬）', included: false },
    ],
    cta: '免費使用中',
    ctaKind: 'current',
  },
  {
    id: 'inner',
    name: '內門弟子',
    tagline: '認真備考一年，這一層就夠',
    icon: BookOpen,
    recommended: true,
    price: () => `NT$${PRICING.innerYearPrice.toLocaleString()}`,
    priceNote: () =>
      `一年 ${PRICING.innerDays} 天，平均一天約 NT$${(PRICING.innerYearPrice / PRICING.innerDays).toFixed(1)}，不到 2 元`,
    features: [
      { label: '外門的全部功能', included: true },
      { label: '四科講義完整章節＋閱讀進度', included: true },
      { label: `AI 解析每日 ${POINTS_PRICING_DRAFT.aiDailyLimit.inner} 次（超限可用點數兌換）`, included: true },
      { label: '錯題本、筆記、簽到雲端同步', included: true },
      { label: '申論批改（親傳專屬）', included: false },
    ],
    cta: 'LINE Pay Money 購買・聯絡掌門人',
    ctaKind: 'key',
  },
  {
    id: 'disciple',
    name: '親傳弟子',
    tagline: '連申論都有人幫你看',
    icon: Crown,
    price: () => `NT$${PRICING.discipleYearPrice.toLocaleString()}`,
    priceNote: () =>
      `一年 ${PRICING.discipleDays} 天，平均一天約 NT$${(PRICING.discipleYearPrice / PRICING.discipleDays).toFixed(1)}`,
    features: [
      { label: '內門的全部功能', included: true },
      { label: '申論批改（寫完有人看、給建議）', included: true },
      { label: '新講義、新功能優先使用', included: true },
    ],
    cta: 'LINE Pay Money 購買・聯絡掌門人',
    ctaKind: 'key',
  },
];

const FAQS = [
  {
    q: '買了之後可以用多久？到期日怎麼算？',
    a: '年租從你輸入啟用金鑰的那天開始算，往後 365 天。啟用後頁面上會直接顯示你的到期日，不用自己記、也不用猜。',
  },
  {
    q: '會不會自動續訂、偷偷扣款？',
    a: '不會。我們沒有綁自動續訂，也不會在你不知情的時候扣款。到期之後回到外門（免費）功能，你累積的錯題本、筆記和講義進度都還在，不會被刪掉；想再升級，自己決定就好。',
  },
  {
    q: '儲值點數會過期嗎？',
    a: '不會。點數買了就是你的，沒用完就一直放著，明年考試前再用也可以。年租到期也不影響點數餘額。',
  },
  {
    q: '年租和儲值點數，我該選哪個？',
    a: '打算認真讀一整年、講義一章一章看的，選年租最划算；如果考試快到了，只想速通某幾章講義、臨時多看幾次 AI 解析或申論批改，用點數就好，不用為了急用買一整年。AI 解析外門每天免費 5 次、內門每天 20 次，超過的次數可以用點數兌換，不會直接把你擋在門外。',
  },
  {
    q: '現在要怎麼買？怎麼付款？',
    a: '先到 LINE 社群聯絡掌門人確認方案與金額，再用 LINE Pay Money 付款；掌門人確認到帳後會傳啟用金鑰給你，輸入就能開通。還沒聯絡確認前請不要先付款。',
  },
  {
    q: '簽到累積的點數可以做什麼？',
    a: '每天簽到 +10 點，連續 7 天再 +70、30 天 +300。點數可以兌換 AI 解析（2 點一次）、文心劍閣 AI 範文（20 點一次）、講義章節（依重要度分級：基礎 20、重要 40、核心必考 50 點一章，每科前三章免費）、申論批改（20 點一次），也可以用 50 點補簽昨天。兌換到的次數會存在你的點數錢包裡，用掉才扣次數。',
  },
  {
    q: '買了不適合，可以退款嗎？',
    a: '啟用金鑰還沒輸入使用前，都可以全額退款，聯絡掌門人處理就好。金鑰已經啟用開通後，因為內容已經可以使用，原則上不退款；但如果遇到我們這邊的技術問題導致無法使用，會補償使用天數或退款，不會讓你白花錢。儲值點數未使用前也可退款，已兌換使用的點數不退。',
  },
  {
    q: '免費版會不會被故意做得很難用，逼我付費？',
    a: '不會，這是我們一開始就講好的原則：免費版要真的能拿來備考。付費買的是講義、AI 解析和批改這些「加深」的功能，不是把免費功能鎖起來再賣回給你。',
  },
];

function TierCard({ tier, onCta, notice, isCurrent = false }) {
  const Icon = tier.icon;
  const priceNote = typeof tier.priceNote === 'function' ? tier.priceNote() : tier.priceNote;
  return (
    <section
      className={`relative flex min-w-0 flex-col rounded-3xl border p-5 sm:p-6 ${
        tier.recommended
          ? 'border-amber-500 bg-amber-50 shadow-lg shadow-amber-900/10 ring-1 ring-amber-400'
          : 'border-amber-900/15 bg-white'
      }`}
    >
      {tier.recommended && (
        <span className="absolute -top-3 left-5 inline-flex items-center gap-1 rounded-full bg-amber-900 px-3 py-1 text-xs font-black text-amber-50">
          <Sparkles className="h-3.5 w-3.5" />
          大多數考生選這一層
        </span>
      )}
      <div className="flex items-center gap-2.5">
        <span
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
            tier.recommended ? 'bg-amber-900 text-amber-50' : 'bg-amber-100 text-amber-900'
          }`}
        >
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h3 className="text-lg font-black text-amber-950">{tier.name}</h3>
          <p className="text-sm text-stone-600">{tier.tagline}</p>
        </div>
      </div>

      <div className="mt-4">
        <span className="text-3xl font-black text-amber-950">{tier.price()}</span>
        {tier.id !== 'outer' && <span className="ml-1 text-sm font-bold text-stone-500">/ 年</span>}
        <p className="mt-1 text-sm leading-6 text-stone-600">{priceNote}</p>
      </div>

      <ul className="mt-4 flex-1 space-y-2.5">
        {tier.features.map((f) => (
          <li key={f.label} className="flex items-start gap-2 text-[15px] leading-6">
            {f.included ? (
              <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <Minus className="mt-1 h-4 w-4 shrink-0 text-stone-300" />
            )}
            <span className={f.included ? 'text-stone-800' : 'text-stone-400'}>{f.label}</span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => onCta(tier)}
        disabled={isCurrent || tier.ctaKind === 'current'}
        className={`mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-black ${
          isCurrent || tier.ctaKind === 'current'
            ? 'cursor-default bg-stone-100 text-stone-500'
            : tier.recommended
              ? 'cursor-pointer bg-amber-900 text-amber-50 hover:bg-amber-800'
              : 'cursor-pointer border border-amber-900/30 bg-white text-amber-950 hover:bg-amber-50'
        }`}
      >
        {!isCurrent && tier.ctaKind === 'key' && <KeyRound className="h-4 w-4 shrink-0" />}
        {isCurrent ? '你目前的等級' : tier.cta}
      </button>
      {notice && tier.ctaKind === 'key' && (
        <p className="mt-3 rounded-2xl bg-white/80 p-3 text-sm leading-6 text-stone-700">{notice}</p>
      )}
    </section>
  );
}

export default function MembershipScene({
  onContact,
  checkInDates = [],
  currentTier = 'outer',
  expiresAt = '',
  role = 'none',
} = {}) {
  const [noticeTier, setNoticeTier] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);
  const [redeemMsg, setRedeemMsg] = useState('');
  const { wallet, balance, quota, redeem, unlimited } = usePointsWallet(checkInDates, currentTier);
  const isMaster = role === 'main' || unlimited;
  const tierName = { outer: '外門弟子', inner: '內門弟子', disciple: '親傳弟子', master: '掌門人' }[currentTier] || '外門弟子';

  const handleRedeem = (item) => {
    const res = redeem(item.key);
    setRedeemMsg(res.message);
  };

  const handleCta = (tier) => {
    if (tier.ctaKind !== 'key') return;
    if (typeof onContact === 'function') {
      onContact(tier.id);
      return;
    }
    if (PRICING.contactUrl) {
      window.open(PRICING.contactUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    // 尚未接金流、也還沒填聯絡方式：誠實說明，不假裝能付款
    setNoticeTier((prev) => (prev === tier.id ? null : tier.id));
  };

  const noticeText =
    '購買步驟：1) 到 LINE 社群聯絡掌門人，說你要買的方案；2) 用 LINE Pay Money 付款；3) 掌門人確認到帳後，傳啟用金鑰給你；4) 在私塾輸入啟用金鑰，立刻生效。還沒聯絡確認前請不要先付款，我們確認到帳才發鑰，不會先收錢讓你等。';

  return (
    <div className="mx-auto w-full max-w-5xl min-w-0 px-4 py-6 sm:px-6 sm:py-10">
      {/* ---------- 頁首 ---------- */}
      <header className="text-center">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-900">
          <ScrollText className="h-3.5 w-3.5" />
          正式開放・無自動續訂
        </p>
        <h2 className="mt-3 text-2xl font-black text-amber-950 sm:text-3xl">拜師入門</h2>
        <p className="mx-auto mt-3 max-w-2xl text-[15px] leading-7 text-stone-700 sm:text-base sm:leading-8">
          先說清楚：免費版就真的能拿來備考，我們不會把功能故意鎖起來逼你付費。
          你在這裡累積的錯題本、筆記、講義進度和簽到紀錄，都是你自己的功夫，
          付費只是讓你練得更深——不會有彈窗催你、不會有假折扣、也不會自動續訂偷扣款。
        </p>
      </header>

      {/* ---------- 點數錢包 ---------- */}
      <section className="mx-auto mt-8 flex max-w-2xl items-center gap-4 rounded-3xl border border-amber-900/15 bg-white p-4 sm:p-5">
        <div className="hidden shrink-0 sm:block"><Mascot pose="checkin" className="w-16" /></div>
        <div className="min-w-0 flex-1 text-left">
          <p className="text-sm font-black text-amber-950">
            你目前是{tierName}
            {expiresAt ? `（到期日 ${expiresAt}）` : ''}
          </p>
          <p className="mt-1 text-2xl font-black text-amber-950">
            {isMaster ? '∞ 掌門人' : `${balance.toLocaleString()} 點`}
            <span className="ml-2 align-middle text-sm font-bold text-stone-500">
              晨練點數錢包
            </span>
          </p>
          <p className="mt-1 text-sm leading-6 text-stone-600">
            {isMaster
              ? '👑 掌門人特權：點數無限、AI 解析與範文不限次、不扣點，所有配額不限制。'
              : `每日簽到 +10 點，連續 7 天 +70、30 天 +300。今日 AI 解析已用 ${quota.usedToday}／${quota.limit} 次${quota.credits > 0 ? `，另有兌換額度 ${quota.credits} 次` : ''}。`}
            已兌換未用：講義 {wallet.credits.lectureChapter} 章、AI 解析 {wallet.credits.aiAnalysis} 次、申論批改 {wallet.credits.essayReview} 次、文心劍閣 AI 範文 {wallet.credits.writingAi || 0} 次。
          </p>
          {Array.isArray(wallet.ledger) && wallet.ledger.length > 0 && (
            <div className="mt-3 rounded-2xl bg-amber-50 border border-amber-200 px-3 py-2.5">
              <p className="text-xs font-black text-amber-950">最近點數紀錄</p>
              <ul className="mt-1 space-y-1">
                {[...wallet.ledger].slice(-5).reverse().map((entry) => (
                  <li key={entry.id} className="flex items-center justify-between gap-2 text-xs font-bold text-stone-700">
                    <span className="min-w-0 truncate">{String(entry.at || '').slice(0, 10)}．{entry.label}</span>
                    <span className={entry.delta < 0 ? 'shrink-0 text-rose-700' : 'shrink-0 text-emerald-700'}>
                      {entry.delta > 0 ? `+${entry.delta}` : entry.delta} 點
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* ---------- 三層對照 ---------- */}
      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3 md:items-stretch">
        {TIERS.map((tier) => (
          <TierCard
            key={tier.id}
            tier={tier}
            isCurrent={currentTier === tier.id}
            onCta={handleCta}
            notice={noticeTier === tier.id ? noticeText : null}
          />
        ))}
      </div>

      <p className="mt-4 text-center text-sm leading-6 text-stone-500">
        價格就是上面這樣，不玩假折扣。已經用金鑰開通的人，
        不會因為之後調價被追收差額；到期不自動續訂，要不要續你自己決定。
      </p>

      {/* ---------- 武林茶館 LINE 社群（內門福利之一） ---------- */}
      <LineCommunityCard
        className="mt-8"
        checkInDates={checkInDates}
        currentTier={currentTier}
        role={role}
      />

      {/* ---------- 儲值點數（速通） ---------- */}
      <section className="mt-10 rounded-3xl border border-amber-900/15 bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-900">
            <Coins className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-lg font-black text-amber-950">儲值點數・速通專用</h3>
            <p className="text-sm text-stone-600">考試快到了、只想補幾章？不用買一整年。</p>
          </div>
        </div>

        <p className="mt-4 text-[15px] leading-7 text-stone-700">
          NT${PRICING.pointsPackPrice.toLocaleString()} 儲值送 {PRICING.pointsPackBonus} 點、共 {PRICING.pointsPackAmount} 點，
          用多少扣多少，<strong className="font-black text-amber-950">點數不過期</strong>，
          沒用完就留著下次用。
        </p>

        <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {PRICING.pointsCosts.map((c) => (
            <li
              key={c.key}
              className="flex items-center justify-between gap-2 rounded-2xl bg-amber-50 px-4 py-3"
            >
              <span className="text-[15px] font-bold text-stone-800">{c.label}</span>
              <button
                type="button"
                onClick={() => c.points != null && handleRedeem(c)}
                disabled={isMaster || c.points == null || balance < c.points}
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-sm font-black ${
                  isMaster
                    ? 'cursor-default bg-amber-400 text-amber-950'
                    : c.points == null
                      ? 'cursor-default bg-amber-100 text-amber-900'
                      : balance >= c.points
                        ? 'cursor-pointer bg-amber-900 text-amber-50 hover:bg-amber-800'
                        : 'cursor-not-allowed bg-stone-200 text-stone-400'
                }`}
              >
                <Zap className="h-4 w-4" />
                {isMaster ? '∞ 掌門人免扣點' : c.points == null ? '到講堂依章節解鎖' : `${c.points} 點兌換`}
              </button>
            </li>
          ))}
        </ul>

        {redeemMsg && (
          <p className="mt-4 rounded-2xl bg-emerald-50 p-3 text-sm leading-6 text-emerald-900">{redeemMsg}</p>
        )}
        <p className="mt-3 text-sm leading-6 text-stone-500">
          {isMaster
            ? '掌門人不用兌換也不用儲值：所有功能直接無限使用，不扣任何點數。'
            : '上面是「用你已有的點數兌換」，按下去會直接扣點、把次數存進錢包；點數不夠時按鈕會反灰。想買更多點數（儲值）請看下面的人工轉帳說明。'}
        </p>
        <button
          type="button"
          onClick={() => handleCta({ id: 'points', ctaKind: 'key' })}
          className="mt-5 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-amber-900/30 bg-white px-4 py-3 text-sm font-black text-amber-950 hover:bg-amber-50 sm:w-auto sm:px-6"
        >
          <KeyRound className="h-4 w-4 shrink-0" />
          LINE Pay Money 儲值・聯絡掌門人
        </button>
        {noticeTier === 'points' && (
          <p className="mt-3 rounded-2xl bg-amber-50 p-3 text-sm leading-6 text-stone-700">
            {noticeText}
          </p>
        )}
      </section>

      {/* ---------- 購買步驟 ---------- */}
      <section className="mt-10 rounded-3xl border border-amber-900/15 bg-amber-50 p-5 sm:p-6">
        <h3 className="text-lg font-black text-amber-950">怎麼買？四步驟就好</h3>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-[15px] leading-7 text-stone-700">
          <li>到 LINE 社群聯絡掌門人，說你要買內門、親傳還是儲值點數。</li>
          <li>用 LINE Pay Money 付款（內門 NT$699／年、親傳 NT$1,299／年、儲值 NT$100 共 120 點）。</li>
          <li>掌門人確認到帳後，傳啟用金鑰給你——確認到帳才發鑰，不先收錢讓你等。</li>
          <li>在私塾輸入啟用金鑰，立刻生效。無自動續訂，到期自己決定要不要續。</li>
        </ol>
        <a href={PRICING.contactUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-[48px] items-center justify-center rounded-2xl bg-emerald-600 px-6 py-3 text-sm font-black text-white hover:bg-emerald-500">
          {PRICING.contactLabel}
        </a>
        <p className="mt-3 text-sm leading-6 text-stone-500">還沒聯絡確認前請不要先付款。金鑰未啟用前可全額退款，細節看下方常見問題。</p>
      </section>

      {/* ---------- 常見問題 ---------- */}
      <section className="mt-10">
        <h3 className="text-lg font-black text-amber-950">常見問題</h3>
        <div className="mt-4 space-y-3">
          {FAQS.map((faq, i) => {
            const open = openFaq === i;
            return (
              <div key={faq.q} className="rounded-2xl border border-amber-900/15 bg-white">
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? -1 : i)}
                  className="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left"
                >
                  <span className="min-w-0 text-[15px] font-black text-stone-800">{faq.q}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-amber-900 transition-transform ${open ? 'rotate-180' : ''}`}
                  />
                </button>
                {open && (
                  <p className="px-4 pb-4 text-[15px] leading-7 text-stone-700">{faq.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <p className="mt-10 text-center text-sm leading-6 text-stone-500">
        不確定要不要升級？先用免費版把錯題本累積起來，覺得「少了講義好可惜」的那天，
        再回來這一頁就好。我們不催你。
      </p>
    </div>
  );
}
