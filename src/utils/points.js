// ============================================================
// 點數錢包 + AI 每日次數上限（v3 批次 B）
// ------------------------------------------------------------
// 設計原則（誠實版）：
// 1. 簽到得點「沿用 v2 推算」，不改既有使用者餘額：
//    累積簽到天數 × 10 點；目前連續簽到達 7 天 +70、達 30 天 +300
//    （與 CheckInModal.jsx 的 computeCheckInPoints + 連續獎勵完全相同）。
//    注意 v2 的已知特性：連續獎勵是看「目前」連續天數，斷簽後獎勵會消失，
//    餘額可能因此變少。這是沿用舊算法的結果，要改規則請先想好補償方式。
// 2. 已花點數相容 v2：v2 把補簽花的點數存在 localStorage 的
//    'checkin-points-spent-v1'。本檔第一次讀取時會把那個數字搬進新錢包，
//    之後所有扣點都寫新錢包，同時回寫舊 key，讓還沒更新的 CheckInModal
//    看到的餘額不會跳動。兩邊取較大值，避免任何一邊被清掉就「復活」點數。
// 3. 儲存：localStorage 為主；雲端同步用 serialize/merge 兩個函式，
//    把錢包塞進既有使用者文件的一個欄位（pointsWallet）即可，
//    合併策略見 mergePointsWallet。整合片段見《說明-B-收費點數插畫.md》。
// 4. ⚠️ 安全邊界：這是純前端錢包，點數與 AI 次數都存在使用者自己的
//    瀏覽器裡，懂技術的人可以改。收費前置階段（人工轉帳＋金鑰）可以先用，
//    但「儲值點數正式販售」前，餘額必須搬到伺服器端（Firestore 規則／
//    Cloud Functions 驗證），不能只靠這支檔案。AI 上限同理：它擋的是
//    一般使用者誤用與成本失控，不是防作弊牆。
// ============================================================
import { useCallback, useEffect, useMemo, useState } from 'react';

// ---------- 草案價格（未拍板，改數字只改這裡） ----------
export const POINTS_PRICING_DRAFT = {
  // 兌換項目：key 是程式用的代號，label 給使用者看，points 是扣幾點
  redeemItems: {
    aiAnalysis: { label: 'AI 解析一次', points: 2 },
    // 講義已改重要度分級定價（基礎 20／重要 40／核心必考 50，見 lectureTiers.js），
    // 在講堂依章節直接扣點（unlockLectureChapterWithPoints）；這裡的 30 是舊制
    // 「兌換一次解鎖額度」的價格，僅供既有額度相容，不再新售。
    lectureChapter: { label: '講義章節一章', points: 30 },
    essayReview: { label: '申論批改一次', points: 20 },
    writingAi: { label: 'AI 生成範文一次', points: 20 },
    makeupCheckIn: { label: '補簽昨日', points: 50 },
  },
  // AI 每日免費次數上限（草案）：外門 5 次、內門（含親傳）20 次，
  // 超過之後可用點數兌換（aiAnalysis 2 點一次）。
  // master＝掌門人（主管理員）：無限，不計次、不扣點
  aiDailyLimit: { outer: 5, inner: 20, disciple: 20, master: Infinity },
  // 文心劍閣 AI 生成範文每日免費次數（字數多、成本高，獨立計數）：外門2/內門5/親傳10，超限20點兌換一次
  writingAiDailyLimit: { outer: 2, inner: 5, disciple: 10, master: Infinity },
};

export const POINTS_WALLET_KEY = 'qbro_points_wallet_v1';
export const LEGACY_SPENT_KEY = 'checkin-points-spent-v1'; // v2 CheckInModal 用的 key
export const POINTS_CLOUD_FIELD = 'pointsWallet'; // 塞進既有使用者文件的欄位名
export const POINTS_CHANGED_EVENT = 'qbro-points-changed'; // 同分頁扣點/入點即時通知各畫面更新餘額

// ---------- 掌門人特權 ----------
// tier 'master' 只由 roles.js 的主管理員（ROLE_MAIN）映射而來（tierForRole）。
// 副管理員映射 'disciple'（親傳級配額上限、點數照扣），不無限。
export const MASTER_TIER = 'master';
export function isUnlimitedTier(tier) {
  return tier === MASTER_TIER;
}
// 餘額顯示：掌門人一律「∞ 掌門人」，不顯示實際數字
export function formatPointsBalance(balance, tier) {
  return isUnlimitedTier(tier) ? '∞ 掌門人' : `${Number(balance || 0).toLocaleString()} 點`;
}

const MAX_LEDGER = 200; // 明細只留最近 200 筆，避免 localStorage 無限長大

// ---------- 小工具 ----------
function todayYmd(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function safeNumber(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

function readLegacySpent() {
  try {
    return safeNumber(localStorage.getItem(LEGACY_SPENT_KEY));
  } catch {
    return 0;
  }
}

function emptyWallet() {
  return {
    version: 1,
    spent: 0, // 累計花掉的點數（簽到得點 + 購買點數 - spent = 餘額）
    purchased: 0, // 累計買入／人工發放的點數
    credits: { aiAnalysis: 0, lectureChapter: 0, essayReview: 0, writingAi: 0 }, // 已兌換、尚未使用的次數
    unlockedLectureChapters: [], // 已用點數或次數解鎖的講義章節 id
    aiUsage: { date: todayYmd(), count: 0 }, // 今日已用 AI 次數（免費額度內）
    writingAiUsage: { date: todayYmd(), count: 0 }, // 文心劍閣 AI 範文今日已用次數
    ledger: [], // 明細：{ id, at, kind, label, delta }
    updatedAt: 0,
  };
}

function normalizeWallet(raw) {
  const base = emptyWallet();
  if (!raw || typeof raw !== 'object') return base;
  const credits = raw.credits && typeof raw.credits === 'object' ? raw.credits : {};
  const aiUsage = raw.aiUsage && typeof raw.aiUsage === 'object' ? raw.aiUsage : {};
  return {
    version: 1,
    spent: safeNumber(raw.spent),
    purchased: safeNumber(raw.purchased),
    credits: {
      aiAnalysis: safeNumber(credits.aiAnalysis),
      lectureChapter: safeNumber(credits.lectureChapter),
      essayReview: safeNumber(credits.essayReview),
      writingAi: safeNumber(credits.writingAi),
    },
    unlockedLectureChapters: Array.isArray(raw.unlockedLectureChapters)
      ? [...new Set(raw.unlockedLectureChapters.map(String))]
      : [],
    aiUsage: {
      date: /^\d{4}-\d{2}-\d{2}$/.test(aiUsage.date || '') ? aiUsage.date : todayYmd(),
      count: safeNumber(aiUsage.count),
    },
    writingAiUsage: {
      date: /^\d{4}-\d{2}-\d{2}$/.test((raw.writingAiUsage||{}).date || '') ? raw.writingAiUsage.date : todayYmd(),
      count: safeNumber((raw.writingAiUsage||{}).count),
    },
    ledger: Array.isArray(raw.ledger) ? raw.ledger.slice(-MAX_LEDGER) : [],
    updatedAt: safeNumber(raw.updatedAt),
  };
}

// ---------- 簽到得點（沿用 v2） ----------
export function computeStreakDays(checkInDates = []) {
  const set = new Set(
    (Array.isArray(checkInDates) ? checkInDates : []).filter((s) =>
      /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))
    )
  );
  const cursor = new Date();
  if (!set.has(todayYmd(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (set.has(todayYmd(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

// 與 v2 CheckInModal 完全相同：天數×10，連續 7 天 +70、30 天 +300（不疊加）
export function computeEarnedPoints(checkInDates = []) {
  const days = new Set((Array.isArray(checkInDates) ? checkInDates : []).filter(Boolean)).size;
  const streak = computeStreakDays(checkInDates);
  return days * 10 + (streak >= 30 ? 300 : streak >= 7 ? 70 : 0);
}

// ---------- 錢包讀寫 ----------
export function readPointsWallet() {
  let wallet = emptyWallet();
  try {
    const raw = localStorage.getItem(POINTS_WALLET_KEY);
    if (raw) wallet = normalizeWallet(JSON.parse(raw));
  } catch {
    wallet = emptyWallet();
  }
  // 相容 v2：已花點數取新舊兩邊較大值，舊紀錄不會被新錢包洗掉
  wallet.spent = Math.max(wallet.spent, readLegacySpent());
  return wallet;
}

export function writePointsWallet(wallet) {
  const next = normalizeWallet(wallet);
  next.updatedAt = Date.now();
  try {
    localStorage.setItem(POINTS_WALLET_KEY, JSON.stringify(next));
    // 回寫 v2 的 key，讓尚未更新的 CheckInModal 餘額一致
    localStorage.setItem(LEGACY_SPENT_KEY, String(next.spent));
  } catch {
    // 儲存失敗（無痕模式／空間滿）不擋功能，餘額以記憶體為準
  }
  // storage 事件只通知「其他分頁」，同分頁的餘額顯示要靠這個自訂事件即時更新
  try { window.dispatchEvent(new CustomEvent(POINTS_CHANGED_EVENT)); } catch {}
  return next;
}

export function getPointsBalance(checkInDates = [], wallet = readPointsWallet(), { unlimited = false } = {}) {
  if (unlimited) return Infinity; // 掌門人：顯示層請用 formatPointsBalance 呈現 ∞
  const earned = computeEarnedPoints(checkInDates);
  return Math.max(0, earned + wallet.purchased - wallet.spent);
}

function pushLedger(wallet, kind, label, delta) {
  wallet.ledger = [
    ...wallet.ledger,
    {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      at: new Date().toISOString(),
      kind,
      label,
      delta,
    },
  ].slice(-MAX_LEDGER);
}

// ---------- 兌換扣點 ----------
// redeemPoints('aiAnalysis', checkInDates) → 扣 2 點，換到 1 次 AI 解析額度（credits）
// 之後真正使用時呼叫 consumeCredit('aiAnalysis') 把額度用掉。
// 例外：makeupCheckIn 不給額度，扣完直接由呼叫端執行補簽。
// 回傳 { ok, balance, cost, message }；ok=false 時不扣點。
export function redeemPoints(itemKey, checkInDates = [], walletIn = null, { unlimited = false } = {}) {
  const item = POINTS_PRICING_DRAFT.redeemItems[itemKey];
  if (!item) return { ok: false, balance: 0, cost: 0, message: '找不到這個兌換項目。' };
  // 掌門人特權：不扣點、不寫錢包、不累積兌換額度（本來就無限用）
  if (unlimited) {
    return {
      ok: true,
      unlimited: true,
      balance: Infinity,
      cost: 0,
      wallet: walletIn ? normalizeWallet(walletIn) : readPointsWallet(),
      message: `👑 掌門人特權：${item.label}免扣點。`,
    };
  }
  const wallet = walletIn ? normalizeWallet(walletIn) : readPointsWallet();
  const balance = getPointsBalance(checkInDates, wallet);
  if (balance < item.points) {
    return {
      ok: false,
      balance,
      cost: item.points,
      message: `點數不足：${item.label}需要 ${item.points} 點，你目前有 ${balance} 點。簽到可以累積點數，或到「拜師入門」看儲值方式。`,
    };
  }
  wallet.spent += item.points;
  if (itemKey in wallet.credits) wallet.credits[itemKey] += 1;
  pushLedger(wallet, 'redeem', `兌換${item.label}`, -item.points);
  const saved = writePointsWallet(wallet);
  return {
    ok: true,
    balance: getPointsBalance(checkInDates, saved),
    cost: item.points,
    wallet: saved,
    message: `已兌換${item.label}，扣 ${item.points} 點。`,
  };
}

// 用掉一次已兌換的額度（例如真的送出 AI 解析、真的打開講義章節時）
export function consumeCredit(itemKey, walletIn = null, { unlimited = false } = {}) {
  const wallet = walletIn ? normalizeWallet(walletIn) : readPointsWallet();
  if (unlimited) return { ok: true, unlimited: true, wallet }; // 掌門人不消耗額度
  if (!(itemKey in wallet.credits) || wallet.credits[itemKey] <= 0) {
    return { ok: false, wallet, message: '沒有可用的兌換額度。' };
  }
  wallet.credits[itemKey] -= 1;
  return { ok: true, wallet: writePointsWallet(wallet) };
}

// 講義章節解鎖：已解鎖直接放行；有兌換額度就用掉一次並記下章節；
// 都沒有就回 ok=false；新制分級解鎖請改用 unlockLectureChapterWithPoints。
export function unlockLectureChapter(chapterId, walletIn = null, { unlimited = false } = {}) {
  const id = String(chapterId || '');
  const wallet = walletIn ? normalizeWallet(walletIn) : readPointsWallet();
  if (!id) return { ok: false, wallet, message: '章節代號不正確。' };
  if (unlimited) return { ok: true, unlimited: true, wallet, already: true }; // 掌門人全章放行
  if (wallet.unlockedLectureChapters.includes(id)) return { ok: true, wallet, already: true };
  if (wallet.credits.lectureChapter <= 0) {
    return { ok: false, wallet, message: '尚未解鎖這一章。' };
  }
  wallet.credits.lectureChapter -= 1;
  wallet.unlockedLectureChapters = [...wallet.unlockedLectureChapters, id];
  pushLedger(wallet, 'unlock', `解鎖講義章節 ${id}`, 0);
  return { ok: true, wallet: writePointsWallet(wallet) };
}

// 講義章節分級解鎖（基礎 20／重要 40／核心必考 50 點，價格由 lectureTiers.js 決定）：
// - 已解鎖／掌門人：直接放行，不扣點
// - 有舊制解鎖額度（credits.lectureChapter）：優先用額度，不再扣點（既有權益不縮水）
// - 都沒有：檢查餘額，夠才一次完成「扣點＋記錄解鎖」，明細寫明章節與級別；
//   不夠回 ok=false 且不扣點，message 給畫面顯示。
export function unlockLectureChapterWithPoints(
  chapterId,
  cost,
  checkInDates = [],
  walletIn = null,
  { unlimited = false, tierLabel = '' } = {}
) {
  const id = String(chapterId || '');
  const points = safeNumber(cost);
  const wallet = walletIn ? normalizeWallet(walletIn) : readPointsWallet();
  if (!id || points <= 0) return { ok: false, wallet, cost: points, message: '章節代號或價格不正確。' };
  if (unlimited) return { ok: true, unlimited: true, wallet, already: true, cost: 0 };
  if (wallet.unlockedLectureChapters.includes(id)) {
    return { ok: true, wallet, already: true, cost: 0, balance: getPointsBalance(checkInDates, wallet) };
  }
  if (wallet.credits.lectureChapter > 0) {
    wallet.credits.lectureChapter -= 1;
    wallet.unlockedLectureChapters = [...wallet.unlockedLectureChapters, id];
    pushLedger(wallet, 'unlock', `解鎖講義章節 ${id}（用解鎖額度）`, 0);
    const saved = writePointsWallet(wallet);
    return {
      ok: true,
      wallet: saved,
      cost: 0,
      usedCredit: true,
      balance: getPointsBalance(checkInDates, saved),
      message: '已用解鎖額度打開這一章。',
    };
  }
  const balance = getPointsBalance(checkInDates, wallet);
  if (balance < points) {
    return {
      ok: false,
      wallet,
      cost: points,
      balance,
      message: `點數不足：這一章需要 ${points} 點，你目前有 ${balance} 點。簽到可以累積點數，或到「拜師入門」看儲值方式。`,
    };
  }
  wallet.spent += points;
  wallet.unlockedLectureChapters = [...wallet.unlockedLectureChapters, id];
  pushLedger(wallet, 'unlock', `解鎖講義章節 ${id}${tierLabel ? `（${tierLabel}）` : ''}`, -points);
  const saved = writePointsWallet(wallet);
  return {
    ok: true,
    wallet: saved,
    cost: points,
    balance: getPointsBalance(checkInDates, saved),
    message: `這一章已解鎖，扣 ${points} 點，慢慢看，不用急。`,
  };
}

// 人工發放／儲值入點（管理者確認轉帳後，或金鑰兌換點數時呼叫）
// ⚠️ 純前端發放可被竄改，正式販售前必須改伺服器端入點，見檔頭說明。
export function grantPurchasedPoints(amount, label = '儲值入點', walletIn = null) {
  const n = safeNumber(amount);
  const wallet = walletIn ? normalizeWallet(walletIn) : readPointsWallet();
  if (n <= 0) return { ok: false, wallet, message: '入點數量不正確。' };
  wallet.purchased += n;
  pushLedger(wallet, 'grant', label, n);
  return { ok: true, wallet: writePointsWallet(wallet) };
}

// ---------- AI 每日次數上限 ----------
// tier: 'outer'（外門/免費）| 'inner'（內門）| 'disciple'（親傳）
export function getAiDailyLimit(tier = 'outer') {
  return POINTS_PRICING_DRAFT.aiDailyLimit[tier] ?? POINTS_PRICING_DRAFT.aiDailyLimit.outer;
}

export function getAiQuota(tier = 'outer', walletIn = null) {
  const wallet = walletIn ? normalizeWallet(walletIn) : readPointsWallet();
  const usedToday = wallet.aiUsage.date === todayYmd() ? wallet.aiUsage.count : 0;
  const limit = getAiDailyLimit(tier);
  const unlimited = isUnlimitedTier(tier);
  return {
    tier,
    unlimited,
    limit,
    usedToday,
    remaining: unlimited ? Infinity : Math.max(0, limit - usedToday),
    credits: wallet.credits.aiAnalysis,
    overLimit: unlimited ? false : usedToday >= limit,
  };
}

// 每次送出 AI 請求「之前」呼叫：
// - 免費額度內 → 計數 +1，回 ok
// - 超限但有已兌換額度 → 用掉 1 次額度，回 ok（usedCredit: true）
// - 超限且沒額度 → 回 ok=false，message 是給使用者看的提示，
//   畫面應提供「用 2 點兌換一次」按鈕（redeemPoints('aiAnalysis', ...) 後重試）
// 注意：AI 請求失敗時不要退額度也不要重複呼叫本函式，否則會重複計數；
// 若要在失敗時退回，呼叫 refundAiUse()。
export function consumeAiUse({ tier = 'outer', walletIn = null } = {}) {
  const wallet = walletIn ? normalizeWallet(walletIn) : readPointsWallet();
  // 掌門人：不限次、不計數、不扣額度
  if (isUnlimitedTier(tier)) {
    return { ok: true, unlimited: true, usedCredit: false, wallet, quota: getAiQuota(tier, wallet), message: '' };
  }
  const today = todayYmd();
  if (wallet.aiUsage.date !== today) wallet.aiUsage = { date: today, count: 0 };
  const limit = getAiDailyLimit(tier);

  if (wallet.aiUsage.count < limit) {
    wallet.aiUsage.count += 1;
    const saved = writePointsWallet(wallet);
    return {
      ok: true,
      usedCredit: false,
      wallet: saved,
      quota: getAiQuota(tier, saved),
      message: '',
    };
  }
  if (wallet.credits.aiAnalysis > 0) {
    wallet.credits.aiAnalysis -= 1;
    const saved = writePointsWallet(wallet);
    return {
      ok: true,
      usedCredit: true,
      wallet: saved,
      quota: getAiQuota(tier, saved),
      message: '今日免費次數已用完，本次使用兌換額度。',
    };
  }
  const cost = POINTS_PRICING_DRAFT.redeemItems.aiAnalysis.points;
  return {
    ok: false,
    usedCredit: false,
    wallet,
    quota: getAiQuota(tier, wallet),
    message: `今日 AI 解析免費次數（${limit} 次）已用完。可以用 ${cost} 點兌換一次，或明天再來；簽到就能累積點數。`,
  };
}

// AI 請求失敗時退回剛扣的次數（免費額度優先退計數，額度次之由呼叫端判斷 usedCredit）
export function refundAiUse({ usedCredit = false, walletIn = null, tier = 'outer' } = {}) {
  const wallet = walletIn ? normalizeWallet(walletIn) : readPointsWallet();
  if (isUnlimitedTier(tier)) return wallet; // 掌門人沒扣過，不用退
  if (usedCredit) {
    wallet.credits.aiAnalysis += 1;
  } else if (wallet.aiUsage.date === todayYmd() && wallet.aiUsage.count > 0) {
    wallet.aiUsage.count -= 1;
  }
  return writePointsWallet(wallet);
}


// ---------- 文心劍閣 AI 生成範文每日上限（獨立計數） ----------
export function getWritingAiDailyLimit(tier = 'outer') {
  return POINTS_PRICING_DRAFT.writingAiDailyLimit[tier] ?? POINTS_PRICING_DRAFT.writingAiDailyLimit.outer;
}
export function getWritingAiQuota(tier = 'outer', walletIn = null) {
  const wallet = walletIn ? normalizeWallet(walletIn) : readPointsWallet();
  const usedToday = wallet.writingAiUsage.date === todayYmd() ? wallet.writingAiUsage.count : 0;
  const limit = getWritingAiDailyLimit(tier);
  const unlimited = isUnlimitedTier(tier);
  return { tier, unlimited, limit, usedToday, remaining: unlimited ? Infinity : Math.max(0, limit - usedToday), credits: wallet.credits.writingAi, overLimit: unlimited ? false : usedToday >= limit };
}
export function consumeWritingAiUse({ tier = 'outer', walletIn = null } = {}) {
  const wallet = walletIn ? normalizeWallet(walletIn) : readPointsWallet();
  // 掌門人：文心劍閣 AI 範文不限次、不計數、不扣點
  if (isUnlimitedTier(tier)) {
    return { ok: true, unlimited: true, usedCredit: false, wallet, quota: getWritingAiQuota(tier, wallet), message: '' };
  }
  const today = todayYmd();
  if (wallet.writingAiUsage.date !== today) wallet.writingAiUsage = { date: today, count: 0 };
  const limit = getWritingAiDailyLimit(tier);
  if (wallet.writingAiUsage.count < limit) {
    wallet.writingAiUsage.count += 1;
    const saved = writePointsWallet(wallet);
    return { ok: true, usedCredit: false, wallet: saved, quota: getWritingAiQuota(tier, saved), message: '' };
  }
  if (wallet.credits.writingAi > 0) {
    wallet.credits.writingAi -= 1;
    const saved = writePointsWallet(wallet);
    return { ok: true, usedCredit: true, wallet: saved, quota: getWritingAiQuota(tier, saved), message: '今日免費次數已用完，本次使用兌換額度。' };
  }
  const cost = POINTS_PRICING_DRAFT.redeemItems.writingAi.points;
  return { ok: false, usedCredit: false, wallet, quota: getWritingAiQuota(tier, wallet),
    message: `今日 AI 生成範文免費次數（${limit} 次）已用完。可以用 ${cost} 點兌換一次，或明天再來；簽到就能累積點數。` };
}
export function refundWritingAiUse({ usedCredit = false, walletIn = null, tier = 'outer' } = {}) {
  const wallet = walletIn ? normalizeWallet(walletIn) : readPointsWallet();
  if (isUnlimitedTier(tier)) return wallet; // 掌門人沒扣過，不用退
  if (usedCredit) wallet.credits.writingAi += 1;
  else if (wallet.writingAiUsage.date === todayYmd() && wallet.writingAiUsage.count > 0) wallet.writingAiUsage.count -= 1;
  return writePointsWallet(wallet);
}

// ---------- 雲端同步（塞進既有使用者文件） ----------
// 用法：存檔時 payload[POINTS_CLOUD_FIELD] = serializePointsWallet();
// 讀檔時 const merged = mergePointsWallet(cloudData[POINTS_CLOUD_FIELD]);
//       writePointsWallet(merged);
// 合併策略（兩台裝置都改過時不倒退）：
// - spent / purchased 取較大值（花掉的不能復活、買入的不會消失）
// - credits 取較大值、已解鎖章節取聯集
// - AI 今日次數：同日取較大值，日期較新者勝
// - 明細以 id 聯集後依時間排序，留最近 200 筆
export function serializePointsWallet(walletIn = null) {
  const wallet = walletIn ? normalizeWallet(walletIn) : readPointsWallet();
  return { ...wallet, ledger: wallet.ledger.slice(-MAX_LEDGER) };
}

export function mergePointsWallet(cloudWallet, localWalletIn = null) {
  const local = localWalletIn ? normalizeWallet(localWalletIn) : readPointsWallet();
  if (!cloudWallet || typeof cloudWallet !== 'object') return local;
  const cloud = normalizeWallet(cloudWallet);

  const ledgerById = new Map();
  [...cloud.ledger, ...local.ledger].forEach((entry) => {
    if (entry && entry.id) ledgerById.set(entry.id, entry);
  });
  const ledger = [...ledgerById.values()]
    .sort((a, b) => String(a.at).localeCompare(String(b.at)))
    .slice(-MAX_LEDGER);

  let aiUsage;
  if (cloud.aiUsage.date === local.aiUsage.date) {
    aiUsage = { date: local.aiUsage.date, count: Math.max(cloud.aiUsage.count, local.aiUsage.count) };
  } else {
    aiUsage = cloud.aiUsage.date > local.aiUsage.date ? cloud.aiUsage : local.aiUsage;
  }

  return normalizeWallet({
    version: 1,
    spent: Math.max(cloud.spent, local.spent),
    purchased: Math.max(cloud.purchased, local.purchased),
    credits: {
      aiAnalysis: Math.max(cloud.credits.aiAnalysis, local.credits.aiAnalysis),
      lectureChapter: Math.max(cloud.credits.lectureChapter, local.credits.lectureChapter),
      essayReview: Math.max(cloud.credits.essayReview, local.credits.essayReview),
      writingAi: Math.max(cloud.credits.writingAi, local.credits.writingAi),
    },
    unlockedLectureChapters: [
      ...new Set([...cloud.unlockedLectureChapters, ...local.unlockedLectureChapters]),
    ],
    aiUsage,
    writingAiUsage: cloud.writingAiUsage.date === local.writingAiUsage.date
      ? { date: local.writingAiUsage.date, count: Math.max(cloud.writingAiUsage.count, local.writingAiUsage.count) }
      : (cloud.writingAiUsage.date > local.writingAiUsage.date ? cloud.writingAiUsage : local.writingAiUsage),
    ledger,
    updatedAt: Math.max(cloud.updatedAt, local.updatedAt),
  });
}

// ---------- React hook ----------
// const { balance, wallet, redeem, quota, consumeAi } =
//   usePointsWallet(workspace.checkInDates, currentTier);
// 兌換/扣點後自動更新畫面；其他分頁改了 localStorage 也會同步過來。
export function usePointsWallet(checkInDates = [], tier = 'outer') {
  const [wallet, setWallet] = useState(readPointsWallet);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === POINTS_WALLET_KEY || e.key === LEGACY_SPENT_KEY) {
        setWallet(readPointsWallet());
      }
    };
    const onChanged = () => setWallet(readPointsWallet());
    window.addEventListener('storage', onStorage);
    window.addEventListener(POINTS_CHANGED_EVENT, onChanged);
    window.addEventListener('focus', onChanged);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(POINTS_CHANGED_EVENT, onChanged);
      window.removeEventListener('focus', onChanged);
    };
  }, []);

  const unlimited = isUnlimitedTier(tier);
  const balance = useMemo(
    () => getPointsBalance(checkInDates, wallet, { unlimited }),
    [checkInDates, wallet, unlimited]
  );
  const quota = useMemo(() => getAiQuota(tier, wallet), [tier, wallet]);

  const redeem = useCallback(
    (itemKey) => {
      const res = redeemPoints(itemKey, checkInDates, wallet, { unlimited });
      if (res.wallet) setWallet(res.wallet);
      return res;
    },
    [checkInDates, wallet, unlimited]
  );

  const consumeAi = useCallback(() => {
    const res = consumeAiUse({ tier, walletIn: wallet });
    if (res.wallet) setWallet(res.wallet);
    return res;
  }, [tier, wallet]);

  const refresh = useCallback(() => setWallet(readPointsWallet()), []);

  return { wallet, balance, quota, redeem, consumeAi, refresh, setWallet, unlimited };
}
