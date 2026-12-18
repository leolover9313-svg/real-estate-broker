import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  getDocs,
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

export async function fetchUserProfileDoc(db, uid) {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? snap.data() : null;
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
    createdAt: serverTimestamp(),
  });
  return code;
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
      updatedAt: serverTimestamp(),
      email: user.email || '',
    },
    { merge: true }
  );

  return { mode: 'cloud' };
}
