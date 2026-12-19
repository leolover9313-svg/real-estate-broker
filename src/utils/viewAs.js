// ============================================================
// 掌門人「外門弟子視角」副帳號切換（驗證一般使用者感受）
// ------------------------------------------------------------
// 設計：不是真的開第二個帳號，而是同一個登入身分下的一鍵視角切換。
//   掌門人視角：role='main'、tier='master'（點數 ∞、AI 不限次）
//   外門視角：  role='none'、tier='outer'（外門免費配額、付費牆照常）
// 有效身分由 App.jsx 依 viewAsOuter 狀態覆寫後往下傳，所有吃
// role/currentTier 的畫面（首頁徽章、文心劍閣、拜師入門、簽到簿、
// AI 超限視窗）自動跟著變，不必逐一改元件。
//
// 資料隔離（重點）：
// 1. 本機資料（點數錢包、講義進度、申論草稿、錯題選項順序、
//    稱號掛載/計數）：切入外門時，先把掌門人的值整包備份到
//    MASTER_LOCAL_BACKUP_KEY，再把副帳號的值（PREVIEW_LOCAL_KEY）
//    灌回各 key（沒有就清空＝全新外門弟子）；切回時反向操作。
//    所以外門視角扣的點、讀的講義、寫的草稿都不會污染掌門人資料，
//    副帳號自己的進度也會被保留，下次切入接著用。
// 2. 雲端資料（簽到、錯題、筆記、戰報曆）：App.jsx 切換時快照
//    workspace 狀態；外門期間 useAppWorkspace 的 saveUserCloudData
//    只寫本機副帳號快照（PREVIEW_WORKSPACE_KEY），完全不寫 Firestore、
//    也不寫訪客本機資料。切回掌門人還原快照。
// 3. 統計：外門期間不送 analytics（進站/登入/模組/AI 計數），
//    避免掌門人自己測試把後台流量灌水。
//
// 異常中斷保護：切換旗標存在 sessionStorage（關分頁就失效）；
// 若在外門視角直接關掉分頁，下次開站時旗標已不在、但掌門備份還在，
// recoverMasterLocalIfNeeded() 會自動把掌門本機資料還原回來。
// 若在外門視角重新整理（旗標還在），App.jsx 會跳過雲端資料套用、
// 改載入副帳號快照，掌門備份不動，切回時照常還原。
//
// 安全邊界：這是前端視角切換，給掌門人自己驗證體驗用；
// 一般學員沒有入口（按鈕只在 isMaster 時渲染），就算有人改
// sessionStorage 旗標，也只是把自己降級成外門，拿不到任何特權。
// ============================================================

export const VIEW_AS_OUTER_FLAG_KEY = 'qbro_view_as_outer_v1'; // sessionStorage
export const MASTER_LOCAL_BACKUP_KEY = 'qbro_master_local_backup_v1';
export const PREVIEW_LOCAL_KEY = 'qbro_outer_preview_local_v1';
export const PREVIEW_WORKSPACE_KEY = 'qbro_outer_preview_workspace_v1';
export const MASTER_WORKSPACE_BACKUP_KEY = 'qbro_master_workspace_backup_v1';

// 會跟著身分走的本機資料 key（切換時整包交換）。
// 音樂偏好（qbro-audio-enabled）是裝置偏好、不是帳號資料，不交換。
export const ISOLATED_LOCAL_KEYS = [
  'qbro_points_wallet_v1', // 點數錢包（餘額/兌換額度/AI 今日次數/明細）
  'checkin-points-spent-v1', // 舊版已花點數（與錢包同步回寫）
  'lecture-progress-v2', // 講義閱讀進度
  'qbro_essay_drafts_v1', // 申論草稿
  'qbro_wrong_option_orders_v1', // 雪恥選項順序
  'qbro-equipped-title', // 掛載稱號
  'qbro-title-stats-v1', // 稱號計數（答題總數/神算次數）
];

function readJson(storage, key, fallback = null) {
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(storage, key, value) {
  try {
    if (value == null) storage.removeItem(key);
    else storage.setItem(key, JSON.stringify(value));
  } catch {
    // 儲存失敗不擋切換；最差是副帳號進度沒存下來
  }
}

// 目前是否在外門視角（旗標在 sessionStorage，重新整理保留、關分頁失效）
export function isViewAsOuter() {
  try {
    return sessionStorage.getItem(VIEW_AS_OUTER_FLAG_KEY) === '1';
  } catch {
    return false;
  }
}

export function setViewAsOuterFlag(on) {
  try {
    if (on) sessionStorage.setItem(VIEW_AS_OUTER_FLAG_KEY, '1');
    else sessionStorage.removeItem(VIEW_AS_OUTER_FLAG_KEY);
  } catch {
    // 忽略
  }
}

// 把目前 ISOLATED_LOCAL_KEYS 的值整包讀出來（null＝該 key 不存在）
function snapshotLocalKeys() {
  const snap = {};
  ISOLATED_LOCAL_KEYS.forEach((key) => {
    try {
      snap[key] = localStorage.getItem(key);
    } catch {
      snap[key] = null;
    }
  });
  return snap;
}

// 把一包快照灌回各 key（null＝移除，回到全新狀態）
function applyLocalSnapshot(snap) {
  ISOLATED_LOCAL_KEYS.forEach((key) => {
    try {
      const value = snap ? snap[key] : null;
      if (value == null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      // 忽略單一 key 失敗
    }
  });
}

// 切入外門視角：備份掌門本機資料 → 灌入副帳號本機資料（首次為全新）
export function enterOuterPreviewLocal() {
  // 已有備份代表已經在外門視角（例如重新整理後重入），不要把
  // 副帳號資料誤備份成掌門資料。
  if (!readJson(localStorage, MASTER_LOCAL_BACKUP_KEY)) {
    writeJson(localStorage, MASTER_LOCAL_BACKUP_KEY, snapshotLocalKeys());
  }
  applyLocalSnapshot(readJson(localStorage, PREVIEW_LOCAL_KEY, {}));
}

// 切回掌門人：保存副帳號本機資料 → 還原掌門本機資料 → 清備份
export function exitOuterPreviewLocal() {
  writeJson(localStorage, PREVIEW_LOCAL_KEY, snapshotLocalKeys());
  const backup = readJson(localStorage, MASTER_LOCAL_BACKUP_KEY);
  if (backup) applyLocalSnapshot(backup);
  writeJson(localStorage, MASTER_LOCAL_BACKUP_KEY, null);
}

// 開站自癒：旗標不在（不在外門視角）但掌門備份還在，
// 代表上次在外門視角直接關分頁 → 先保存副帳號進度，再還原掌門資料。
// 回傳 true 表示有做還原（App 可據此提示）。
export function recoverMasterLocalIfNeeded() {
  if (isViewAsOuter()) return false;
  const backup = readJson(localStorage, MASTER_LOCAL_BACKUP_KEY);
  if (!backup) return false;
  writeJson(localStorage, PREVIEW_LOCAL_KEY, snapshotLocalKeys());
  applyLocalSnapshot(backup);
  writeJson(localStorage, MASTER_LOCAL_BACKUP_KEY, null);
  writeJson(localStorage, MASTER_WORKSPACE_BACKUP_KEY, null);
  return true;
}

// ---------- 副帳號 workspace 快照（簽到/錯題/筆記/戰報曆等） ----------
export function readPreviewWorkspace() {
  return readJson(localStorage, PREVIEW_WORKSPACE_KEY);
}

export function writePreviewWorkspace(data) {
  writeJson(localStorage, PREVIEW_WORKSPACE_KEY, data);
}

// 掌門 workspace 備份（切入時存、切回時還原；重新整理在外門視角也靠它）
export function readMasterWorkspaceBackup() {
  return readJson(localStorage, MASTER_WORKSPACE_BACKUP_KEY);
}

export function writeMasterWorkspaceBackup(data) {
  writeJson(localStorage, MASTER_WORKSPACE_BACKUP_KEY, data);
}

// 清空副帳號（回到全新外門弟子）：本機資料 + workspace 快照一起清。
// 只能在外門視角呼叫（清的是目前灌入的副帳號值與其保存區）。
export function resetOuterPreviewData() {
  writeJson(localStorage, PREVIEW_LOCAL_KEY, null);
  writeJson(localStorage, PREVIEW_WORKSPACE_KEY, null);
  applyLocalSnapshot({});
}
