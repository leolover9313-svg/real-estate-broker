// 角色分級：主管理員 / 副管理員 / 一般學員
//
// 名單存放位置（Firestore）：
//   collection: config
//   document:   admins
//   fields:
//     subAdmins: string[]   // 副管理員 email（小寫），只有主管理員可改
//     updatedAt: string     // ISO 時間，最後修改時間
//     updatedBy: string     // 最後修改者 email
//
// 主管理員名單仍以 App.jsx 既有的 ADMIN_EMAILS 常數為準（前端寫死、不可由
// 資料庫改掉，避免有人改了 config 就把自己升成主管理員）。
// 本檔的 MAIN_ADMIN_EMAILS 必須與 App.jsx 的 ADMIN_EMAILS 保持一致；
// 若 App.jsx 改了，記得同步改這裡（或呼叫時傳 mainAdminEmails 覆寫）。
//
// 權限一覽：
//   主管理員（掌門人）：發鑰、停用/恢復、改複製/截圖權限、刪鑰、看後台、
//             改副管理員名單；點數 ∞、AI 生成不限次不扣點、所有配額不限制
//   副管理員（長老）：發鑰、停用/恢復、改複製/截圖權限、看後台
//             （不可刪鑰、不可改副管理員名單）；半特權＝親傳級配額上限，
//             但點數照常計算與扣除，避免無限燒 API 成本
//   一般學員：以上皆不可
//
// 注意：前端隱藏按鈕只是「看不到」，真正的防線是 Firestore Rules
// （範本見 batch-v3/說明-A-金鑰後台.md）。Rules 沒上之前，懂技術的人
// 仍可能繞過畫面直接打資料庫，務必把 Rules 一起上。

import { doc, getDoc, setDoc } from 'firebase/firestore';

// 與 App.jsx 的 ADMIN_EMAILS 同步（主管理員）。
export const MAIN_ADMIN_EMAILS = ['leolover9313@gmail.com'];

export const ROLE_MAIN = 'main';
export const ROLE_SUB = 'sub';
export const ROLE_NONE = 'none';

export const ADMIN_CONFIG_COLLECTION = 'config';
export const ADMIN_CONFIG_DOC = 'admins';

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function normalizeEmailList(list) {
  if (!Array.isArray(list)) return [];
  return [...new Set(list.map(normalizeEmail).filter(Boolean))];
}

// 純函式：給 email 與副管理員名單，判斷角色。不打資料庫，方便測試。
export function resolveRole(email, { mainAdminEmails = MAIN_ADMIN_EMAILS, subAdminEmails = [] } = {}) {
  const em = normalizeEmail(email);
  if (!em) return ROLE_NONE;
  if (normalizeEmailList(mainAdminEmails).includes(em)) return ROLE_MAIN;
  if (normalizeEmailList(subAdminEmails).includes(em)) return ROLE_SUB;
  return ROLE_NONE;
}

// 權限判斷：can(role, 'deleteKey') 之類。
const PERMISSIONS = {
  [ROLE_MAIN]: {
    createKey: true,
    toggleKeyStatus: true,
    toggleKeyPermission: true,
    copyKey: true,
    deleteKey: true,
    viewDashboard: true,
    manageAdmins: true,
    unlimitedUsage: true, // 掌門人：點數 ∞、AI 不限次不扣點
  },
  [ROLE_SUB]: {
    createKey: true,
    toggleKeyStatus: true,
    toggleKeyPermission: true,
    copyKey: true,
    deleteKey: false, // 副管理員不可刪鑰（只能停用）
    viewDashboard: true,
    manageAdmins: false, // 副管理員不可改權限名單
    unlimitedUsage: false, // 長老半特權：親傳級配額，點數照扣
  },
  [ROLE_NONE]: {
    createKey: false,
    toggleKeyStatus: false,
    toggleKeyPermission: false,
    copyKey: false,
    deleteKey: false,
    viewDashboard: false,
    manageAdmins: false,
    unlimitedUsage: false,
  },
};

export function can(role, action) {
  return Boolean(PERMISSIONS[role]?.[action]);
}

export function permissionsFor(role) {
  return { ...(PERMISSIONS[role] || PERMISSIONS[ROLE_NONE]) };
}

// 掌門人判定：只有主管理員（ROLE_MAIN）享有無限特權。
export function isMasterRole(role) {
  return role === ROLE_MAIN;
}

// 角色 → 會員等級（給 points.js 配額用）：
//   主管理員 → 'master'（無限）
//   副管理員 → 'disciple'（親傳級配額上限，半特權）
//   一般學員 → fallback（依金鑰方案 outer/inner/disciple）
export function tierForRole(role, fallback = 'outer') {
  if (role === ROLE_MAIN) return 'master';
  if (role === ROLE_SUB) return 'disciple';
  return fallback;
}

export function roleLabel(role) {
  if (role === ROLE_MAIN) return '主管理員（掌門）';
  if (role === ROLE_SUB) return '副管理員（長老）';
  return '一般學員';
}

// 從 Firestore 讀副管理員名單。讀不到（文件不存在 / 權限不足 / 離線）
// 一律回空陣列、不丟例外，讓 App 照常運作（最差就是副管理員暫時進不去）。
export async function fetchSubAdminEmails(db) {
  if (!db) return [];
  try {
    const snap = await getDoc(doc(db, ADMIN_CONFIG_COLLECTION, ADMIN_CONFIG_DOC));
    if (!snap.exists()) return [];
    return normalizeEmailList(snap.data()?.subAdmins);
  } catch {
    return [];
  }
}

// 一次到位：讀名單 + 判斷目前登入者的角色。
export async function fetchRoleForUser(db, email, options = {}) {
  const subAdminEmails = await fetchSubAdminEmails(db);
  return {
    role: resolveRole(email, { ...options, subAdminEmails }),
    subAdminEmails,
  };
}

// 儲存副管理員名單。只有主管理員應該呼叫；前端再擋一次，
// 真正的把關靠 Firestore Rules（config/admins 只准主管理員寫）。
export async function saveSubAdminEmails(db, emails, { currentRole, currentEmail } = {}) {
  if (!db) throw new Error('尚未連上資料庫');
  if (currentRole && !can(currentRole, 'manageAdmins')) {
    throw new Error('只有主管理員可以修改副管理員名單');
  }
  const subAdminEmails = normalizeEmailList(emails).filter(
    (em) => !normalizeEmailList(MAIN_ADMIN_EMAILS).includes(em)
  );
  await setDoc(
    doc(db, ADMIN_CONFIG_COLLECTION, ADMIN_CONFIG_DOC),
    {
      subAdmins: subAdminEmails,
      updatedAt: new Date().toISOString(),
      updatedBy: normalizeEmail(currentEmail),
    },
    { merge: true }
  );
  return subAdminEmails;
}
