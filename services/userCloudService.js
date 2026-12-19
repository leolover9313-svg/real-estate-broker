import {
  doc,
  getDoc,
  getDocFromCache,
  setDoc,
  updateDoc,
  collection,
  getDocs,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { persistGuestLocalData } from '../src/utils/notebookStorage.js';

export function generateRandomKeyCode(prefix = 'QBRO') {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const randPart = (len) => {
    let out = '';
    for (let i = 0; i < len; i += 1) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  };
  return `${prefix}-${randPart(4)}-${randPart(4)}`;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 網路型暫時錯誤（離線/逾時/服務暫不可用）才重試；權限錯誤重試也沒用，直接丟
export function isTransientFirestoreError(err) {
  const code = String(err?.code || '');
  const msg = String(err?.message || '');
  return (
    ['unavailable', 'deadline-exceeded', 'resource-exhausted', 'aborted', 'internal'].includes(code) ||
    /offline|network|timeout|timed out|unavailable/i.test(msg)
  );
}

// 讀學員資料：伺服器優先，暫時錯誤自動重試 3 次（間隔遞增），
// 仍失敗就退回 Firestore 本機快取（離線快取容錯），快取也沒有才丟錯誤。
// 回傳 { data, fromCache }；data 為 null 表示雲端還沒有這位學員的資料。
export async function fetchUserProfileDocWithMeta(db, uid) {
  const ref = doc(db, 'users', uid);
  let lastErr = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const snap = await getDoc(ref);
      return { data: snap.exists() ? snap.data() : null, fromCache: Boolean(snap.metadata?.fromCache) };
    } catch (err) {
      lastErr = err;
      if (!isTransientFirestoreError(err)) break;
      if (attempt < 2) await sleep(800 * (attempt + 1) * (attempt + 1)); // 0.8s、3.2s
    }
  }
  try {
    const cached = await getDocFromCache(ref);
    if (cached.exists()) return { data: cached.data(), fromCache: true };
  } catch {
    // 快取也沒有，往下丟原始錯誤
  }
  throw lastErr || new Error('無法讀取帳號資料');
}

export async function fetchUserProfileDoc(db, uid) {
  const { data } = await fetchUserProfileDocWithMeta(db, uid);
  return data;
}

export async function activateKeyForUser({ db, user, keyCode }) {
  const cleanCode = String(keyCode || '').trim().toUpperCase();
  if (!cleanCode) {
    return { ok: false, error: '請輸入有效的門派啟動金鑰。' };
  }

  const keyRef = doc(db, 'activationKeys', cleanCode);
  const keySnap = await getDoc(keyRef);
  if (!keySnap.exists()) {
    return { ok: false, error: '查無此啟動金鑰，請確認是否輸入正確。' };
  }

  const keyData = keySnap.data();
  // v3：金鑰到期日檢查（舊金鑰沒有 expiresAt 視為永久，照舊可用）
  if (keyData.expiresAt) {
    const exp = new Date(keyData.expiresAt);
    if (!Number.isNaN(exp.getTime()) && exp <= new Date()) {
      return { ok: false, error: '此啟動金鑰已到期，請聯繫管理員續期或取得新金鑰。' };
    }
  }
  if (keyData.status === 'revoked') {
    return { ok: false, error: '此啟動金鑰已停用，請聯繫管理員。' };
  }
  if (keyData.status === 'used' && keyData.boundUid && keyData.boundUid !== user.uid) {
    return { ok: false, error: '此啟動金鑰已被其他 Google 帳號綁定使用。' };
  }

  if (keyData.status === 'unused') {
    await updateDoc(keyRef, {
      status: 'used',
      boundUid: user.uid,
      boundEmail: user.email || '',
      usedAt: serverTimestamp(),
    });
  }

  const grantedCopy = Boolean(keyData.allowCopy);
  const grantedScreenshot = Boolean(keyData.allowScreenshot);

  await setDoc(
    doc(db, 'users', user.uid),
    {
      licenseActivated: true,
      activatedKey: cleanCode,
      // v3：方案與到期日跟著學員走，App 據此顯示等級（內門/親傳）與到期日
      licensePlan: keyData.plan || '內門',
      licenseExpiresAt: keyData.expiresAt || null,
      allowCopy: grantedCopy,
      allowScreenshot: grantedScreenshot,
      activatedAt: serverTimestamp(),
      email: user.email || '',
    },
    { merge: true }
  );

  return {
    ok: true,
    cleanCode,
    grantedCopy,
    grantedScreenshot,
    plan: keyData.plan || '內門',
    expiresAt: keyData.expiresAt || null,
  };
}

export async function fetchAdminKeysList(db) {
  const snap = await getDocs(collection(db, 'activationKeys'));
  const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  list.sort((a, b) => String(b.id).localeCompare(String(a.id)));
  return list;
}

export async function createAdminKeyDoc({
  db,
  note,
  allowCopy,
  allowScreenshot,
  plan,
  expiresAt,
}) {
  const code = generateRandomKeyCode('QBRO');
  await setDoc(doc(db, 'activationKeys', code), {
    code,
    status: 'unused',
    boundUid: null,
    boundEmail: null,
    allowCopy: Boolean(allowCopy),
    allowScreenshot: Boolean(allowScreenshot),
    note: String(note || '').trim() || '管理者產生金鑰',
    // v3 方案/到期日（expiresAt 為 ISO 字串，null = 永久）
    plan: String(plan || '').trim() || '內門',
    expiresAt: expiresAt || null,
    createdAt: serverTimestamp(),
  });
  return code;
}

// v3 刪鑰（只有主管理員；Firestore Rules 也只准主管理員 delete）。
// 注意：刪鑰不會取消已綁定學員的 licenseActivated，要徹底停用請先「停用」。
export async function deleteAdminKeyDoc(db, item) {
  if (!item?.id) throw new Error('找不到要刪除的金鑰');
  await deleteDoc(doc(db, 'activationKeys', item.id));
}

export async function toggleAdminKeyStatusDoc(db, item) {
  const nextStatus = item.status === 'revoked' ? 'unused' : 'revoked';
  await updateDoc(doc(db, 'activationKeys', item.id), {
    status: nextStatus,
    ...(nextStatus === 'unused' ? { boundUid: null, boundEmail: null } : {}),
  });
}

export async function toggleAdminKeyPermissionDoc({
  db,
  item,
  fieldName,
  currentUserId,
}) {
  const nextVal = !Boolean(item[fieldName]);
  await updateDoc(doc(db, 'activationKeys', item.id), {
    [fieldName]: nextVal,
  });

  if (item.boundUid) {
    await setDoc(
      doc(db, 'users', item.boundUid),
      { [fieldName]: nextVal },
      { merge: true }
    );
  }

  return {
    nextVal,
    affectsCurrentUser: Boolean(item.boundUid && currentUserId === item.boundUid),
  };
}

export async function saveUserProgressData({
  db,
  user,
  safeBooks,
  activeId,
  wrongRecords,
  examTargetDate,
  studyEvents,
  checkInDates,
  qualified25Subjects,
  pointsWallet,
}) {
  const currentNb = safeBooks.find((n) => n.id === activeId) || safeBooks[0];
  const wrongIdsArr = Object.keys(wrongRecords);

  if (!user) {
    persistGuestLocalData({
      notebooks: safeBooks,
      activeNotebookId: activeId,
      wrongRecords,
      examTargetDate,
      studyEvents,
      checkInDates,
      qualified25Subjects,
    });
    return { mode: 'guest' };
  }

  await setDoc(
    doc(db, 'users', user.uid),
    {
      note: currentNb?.content || '',
      notebooks: safeBooks,
      activeNotebookId: activeId,
      wrongIds: wrongIdsArr,
      wrongRecords,
      examTargetDate,
      studyEvents,
      checkInDates,
      qualified25Subjects,
      // v3 點數錢包雲端同步（沒傳就不寫，不覆蓋雲端既有錢包）
      ...(pointsWallet !== undefined ? { pointsWallet } : {}),
      updatedAt: serverTimestamp(),
      email: user.email || '',
    },
    { merge: true }
  );

  return { mode: 'cloud' };
}
