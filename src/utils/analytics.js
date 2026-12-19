// 後台統計（analytics aggregate）
//
// 設計：不存每一筆事件，只存「每日彙總」一筆文件，讀寫都便宜、
// 後台畫圖直接讀近 7 天共 7 筆文件即可。
//
// Firestore 結構：
//   collection: analytics_daily
//   document:   2026-12-19        // 以台灣日期分桶（YYYY-MM-DD）
//   fields:
//     date: '2026-12-19'
//     visits: number              // 進站次數（同一瀏覽器分頁只算一次）
//     logins: number              // 登入成功次數（同一分頁同一帳號只算一次）
//     aiCalls: number             // AI 呼叫總次數
//     ai_<kind>: number           // AI 細分，例如 ai_library、ai_essay
//     module_<scene>: number      // 模組點擊，例如 module_library、module_practice
//     updatedAt: string           // ISO 時間
//
// 模組/AI 細分用「扁平欄位名」而不是巢狀物件，避免 setDoc merge 時
// 巢狀 map 被整包覆蓋的風險；increment() 保證多人同時寫不會互相蓋掉。
//
// 所有 track* 函式失敗一律靜默（catch 吞掉），絕不擋住學員正常使用。
// 呼叫端不用 await、不用 try/catch。

import { doc, getDoc, setDoc, increment } from 'firebase/firestore';

export const ANALYTICS_COLLECTION = 'analytics_daily';

// 已知模組（與 App.jsx 的 scene 名稱對齊）；不在清單內的名稱會被清洗後照記，
// 但後台圖表只會顯示有數字的欄位，所以新增模組不用改這裡也能記。
export const MODULE_LABELS = {
  hall: '私塾園區',
  library: '藏經閣',
  lecture: '御覽講堂',
  practice: '演武場',
  essay: '申論閣',
  wrongbook: '雪恥試煉場',
  abacus: '神算錢莊',
  notes: '隨身秘笈',
  calendar: '戰報曆',
  membership: '拜師入門',
};

// 台灣日期字串 YYYY-MM-DD（分桶用，避免 UTC 跨日把晚上算到隔天）。
export function taipeiDateKey(date = new Date()) {
  try {
    // en-CA 格式剛好是 YYYY-MM-DD
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Taipei',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

// 近 N 天的日期 key，由舊到新（後台折線圖 x 軸用）。
export function recentDateKeys(days = 7, from = new Date()) {
  const keys = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    keys.push(taipeiDateKey(new Date(from.getTime() - i * 86400000)));
  }
  return [...new Set(keys)];
}

// 欄位名清洗：只留英數與底線，避免奇怪字元讓 Firestore 欄位出問題。
function sanitizeFieldPart(value, fallback = 'other') {
  const cleaned = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return cleaned || fallback;
}

// 同一分頁只算一次的去重（進站、登入用）。sessionStorage 不可用時
// 退回記憶體 Set，至少同一次載入不重複算。
const memoryOnce = new Set();
function oncePerSession(key) {
  try {
    if (typeof sessionStorage !== 'undefined') {
      if (sessionStorage.getItem(key)) return false;
      sessionStorage.setItem(key, '1');
      return true;
    }
  } catch {
    // 落到記憶體版
  }
  if (memoryOnce.has(key)) return false;
  memoryOnce.add(key);
  return true;
}

// 核心寫入：把 {欄位: +1} 併進今天的彙總文件。失敗靜默。
async function bump(db, fields) {
  if (!db || !fields || Object.keys(fields).length === 0) return;
  try {
    const dateKey = taipeiDateKey();
    const payload = { date: dateKey, updatedAt: new Date().toISOString() };
    Object.entries(fields).forEach(([field, amount]) => {
      payload[field] = increment(amount);
    });
    await setDoc(doc(db, ANALYTICS_COLLECTION, dateKey), payload, { merge: true });
  } catch {
    // 統計失敗不影響任何功能，靜默即可（例如 Rules 未開、離線）。
  }
}

// 進站：App 載入時呼叫一次。同一分頁重新整理不重複算。
export function trackVisit(db) {
  if (!oncePerSession('qbro_analytics_visit_counted')) return Promise.resolve();
  return bump(db, { visits: 1 });
}

// 登入成功：onAuthStateChanged 拿到 user 時呼叫。
// 同一分頁同一帳號只算一次，避免重新整理就灌水。
export function trackLogin(db, uid = '') {
  const key = `qbro_analytics_login_counted_${sanitizeFieldPart(uid, 'anon')}`;
  if (!oncePerSession(key)) return Promise.resolve();
  return bump(db, { logins: 1 });
}

// 模組點擊：切換 scene 時呼叫，scene 用 App.jsx 既有名稱
// （hall / library / lecture / practice / essay / wrongbook / abacus / notes / calendar）。
export function trackModuleClick(db, scene) {
  return bump(db, { [`module_${sanitizeFieldPart(scene)}`]: 1 });
}

// AI 呼叫：呼叫 AI 前（或成功後）呼叫，kind 自訂分類
// （例如 'library' 法典解析、'essay' 申論批改、'quiz' 即時抽考）。
export function trackAiCall(db, kind = 'general') {
  return bump(db, { aiCalls: 1, [`ai_${sanitizeFieldPart(kind, 'general')}`]: 1 });
}

// 通用事件：之後想加新統計（簽到、啟用金鑰…）用這個，欄位名 event_<name>。
export function trackEvent(db, name) {
  return bump(db, { [`event_${sanitizeFieldPart(name)}`]: 1 });
}

// 後台讀取：近 N 天彙總，由舊到新；沒有文件的那天補 0，圖表不用再處理缺值。
export async function fetchAnalyticsRange(db, days = 7) {
  const keys = recentDateKeys(days);
  if (!db) return keys.map((date) => ({ date }));
  const rows = await Promise.all(
    keys.map(async (dateKey) => {
      try {
        const snap = await getDoc(doc(db, ANALYTICS_COLLECTION, dateKey));
        return snap.exists() ? { date: dateKey, ...snap.data() } : { date: dateKey };
      } catch {
        return { date: dateKey };
      }
    })
  );
  return rows;
}

// 把每日彙總整理成圖表好用的形狀（AdminDashboardModal 用，也可單獨測）。
export function summarizeAnalytics(rows = []) {
  const list = Array.isArray(rows) ? rows : [];
  const num = (row, field) => Number(row?.[field]) || 0;

  const daily = list.map((row) => ({
    date: row.date || '',
    label: String(row.date || '').slice(5).replace('-', '/'), // 12/19
    visits: num(row, 'visits'),
    logins: num(row, 'logins'),
    aiCalls: num(row, 'aiCalls'),
  }));

  const moduleTotals = {};
  const aiKindTotals = {};
  list.forEach((row) => {
    Object.entries(row || {}).forEach(([field, value]) => {
      const n = Number(value) || 0;
      if (!n) return;
      if (field.startsWith('module_')) {
        const scene = field.slice('module_'.length);
        moduleTotals[scene] = (moduleTotals[scene] || 0) + n;
      } else if (field.startsWith('ai_')) {
        const kind = field.slice('ai_'.length);
        aiKindTotals[kind] = (aiKindTotals[kind] || 0) + n;
      }
    });
  });

  return {
    daily,
    totals: {
      visits: daily.reduce((s, d) => s + d.visits, 0),
      logins: daily.reduce((s, d) => s + d.logins, 0),
      aiCalls: daily.reduce((s, d) => s + d.aiCalls, 0),
    },
    modules: Object.entries(moduleTotals)
      .map(([scene, count]) => ({ scene, label: MODULE_LABELS[scene] || scene, count }))
      .sort((a, b) => b.count - a.count),
    aiKinds: Object.entries(aiKindTotals)
      .map(([kind, count]) => ({ kind, count }))
      .sort((a, b) => b.count - a.count),
  };
}
