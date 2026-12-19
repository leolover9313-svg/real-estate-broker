import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  X,
  PlusCircle,
  Copy,
  CheckCircle,
  Ban,
  Trash2,
  Search,
} from 'lucide-react';
import { can, roleLabel, ROLE_MAIN } from '../utils/roles.js';

// 掌門金鑰管理室 v3：卡片式列表、狀態顏色、搜尋/篩選、批量勾選、
// 方案/到期日、主/副管理員權限分級。
//
// 與既有 App.jsx 相容：原本的 props 全部保留、語意不變。
// 新增的都是「選填」props，App 還沒接時畫面照常運作、只是少了對應功能：
//   role              'main' | 'sub'（預設 'main'，相容舊版只有主管理員能開）
//   onCreateKey       現在會多收到一個參數 { plan, expiresAt, durationDays }；
//                     舊版 handleCreateAdminKey 忽略參數也不會壞，但要把
//                     plan/expiresAt 真的寫進 Firestore，App 需把參數往下傳給
//                     createAdminKeyDoc（接法見 說明-A-金鑰後台.md）。
//   onDeleteKey       (item) => Promise；沒接時刪除鈕停用並提示需接線。
//   subAdminEmails    string[]，副管理員名單（主管理員才看得到編輯區）
//   onSaveSubAdmins   (emails) => Promise；沒接時編輯區只顯示名單不可存。
//
// 金鑰文件欄位（沿用既有，不改名）：
//   id（金鑰碼）、status（'unused' | 'revoked' | 其他=已綁定）、note、
//   boundEmail、allowCopy、allowScreenshot、plan、expiresAt（ISO 字串，可缺）

const DAY_MS = 86400000;
const EXPIRING_SOON_DAYS = 30;

const DURATION_OPTIONS = [
  { value: '0', label: '永久（不設到期）' },
  { value: '30', label: '30 天' },
  { value: '90', label: '90 天' },
  { value: '180', label: '180 天（半年）' },
  { value: '365', label: '365 天（一年）' },
];

// 狀態推導：到期/即將到期以 expiresAt 為準，優先於綁定狀態顯示，
// 因為「快到期要提醒續約」比「已綁定」更需要被看見。停用最優先。
export function deriveKeyState(item, now = new Date()) {
  if (item?.status === 'revoked') {
    return { key: 'revoked', label: '已停用', badge: 'bg-rose-600 text-white', bar: 'bg-rose-600' };
  }
  const expires = item?.expiresAt ? new Date(item.expiresAt) : null;
  if (expires && !Number.isNaN(expires.getTime())) {
    if (expires <= now) {
      return { key: 'expired', label: '已到期', badge: 'bg-red-100 text-red-800', bar: 'bg-red-500' };
    }
    if (expires.getTime() - now.getTime() <= EXPIRING_SOON_DAYS * DAY_MS) {
      return { key: 'expiring', label: '即將到期', badge: 'bg-yellow-100 text-yellow-900', bar: 'bg-yellow-400' };
    }
  }
  if (item?.status === 'unused') {
    return { key: 'unused', label: '未使用', badge: 'bg-stone-200 text-stone-600', bar: 'bg-stone-300' };
  }
  return { key: 'active', label: '啟用中', badge: 'bg-emerald-100 text-emerald-900', bar: 'bg-emerald-500' };
}

const STATUS_FILTERS = [
  { value: 'all', label: '全部狀態' },
  { value: 'active', label: '啟用中' },
  { value: 'unused', label: '未使用' },
  { value: 'expiring', label: '即將到期' },
  { value: 'expired', label: '已到期' },
  { value: 'revoked', label: '已停用' },
];

function BigSwitch({ label, checked, onChange, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2 min-h-[44px] rounded-2xl border border-amber-900/20 bg-white px-3 py-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <span className={`relative h-7 w-12 rounded-full transition shrink-0 ${checked ? 'bg-emerald-500' : 'bg-stone-300'}`}>
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
      </span>
      <span className="text-xs font-black text-stone-800 whitespace-nowrap">
        {label}：{checked ? '開' : '關'}
      </span>
    </button>
  );
}

export default function AdminKeyModal({
  open = false,
  onClose,
  adminNoteInput = '',
  setAdminNoteInput,
  adminAllowCopyInput = false,
  setAdminAllowCopyInput,
  adminAllowScreenshotInput = false,
  setAdminAllowScreenshotInput,
  adminCreating = false,
  onCreateKey,
  adminKeysList = [],
  adminLoadingList = false,
  onRefreshKeys,
  onToggleKeyPermission,
  onToggleKeyStatus,
  onCopyKey,
  onOpenDashboard,
  // v3 新增（選填）
  role = ROLE_MAIN,
  onDeleteKey,
  subAdminEmails = [],
  onSaveSubAdmins,
}) {
  const [copiedId, setCopiedId] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [planFilter, setPlanFilter] = useState('all');
  const [selected, setSelected] = useState(() => new Set());
  const [planInput, setPlanInput] = useState('內門');
  const [durationInput, setDurationInput] = useState('0');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkMessage, setBulkMessage] = useState('');
  // 兩段式確認（不用原生 confirm，App 內建瀏覽器裡它常常沒反應）
  const [pendingConfirm, setPendingConfirm] = useState(null); // { type, items }
  const [subAdminDraft, setSubAdminDraft] = useState('');
  const [subAdminSaving, setSubAdminSaving] = useState(false);
  const [subAdminMessage, setSubAdminMessage] = useState('');
  // 開啟金鑰室時把現有名單帶進編輯框，避免只加一人卻把舊名單整份洗掉
  useEffect(() => {
    if (open) setSubAdminDraft((subAdminEmails || []).join('\n'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const list = Array.isArray(adminKeysList) ? adminKeysList : [];
  const now = useMemo(() => new Date(), [open, list.length]);

  const planOptions = useMemo(() => {
    const plans = [...new Set(list.map((k) => k.plan || '內門（預設）'))];
    return plans.sort();
  }, [list]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return list.filter((item) => {
      const state = deriveKeyState(item, now);
      if (statusFilter !== 'all' && state.key !== statusFilter) return false;
      if (planFilter !== 'all' && (item.plan || '內門（預設）') !== planFilter) return false;
      if (!q) return true;
      const haystack = [item.id, item.note, item.boundEmail, item.plan]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [list, search, statusFilter, planFilter, now]);

  const counts = useMemo(() => {
    const c = { active: 0, unused: 0, expiring: 0, expired: 0, revoked: 0 };
    list.forEach((item) => {
      c[deriveKeyState(item, now).key] += 1;
    });
    return c;
  }, [list, now]);

  if (!open) return null;

  const canDelete = can(role, 'deleteKey');
  const canManageAdmins = can(role, 'manageAdmins');
  const selectedItems = list.filter((item) => selected.has(item.id));
  const allFilteredSelected =
    filtered.length > 0 && filtered.every((item) => selected.has(item.id));

  const toggleSelect = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllFiltered = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) filtered.forEach((item) => next.delete(item.id));
      else filtered.forEach((item) => next.add(item.id));
      return next;
    });
  };

  const copyText = async (text, idForFeedback) => {
    try {
      await navigator.clipboard?.writeText(text);
    } catch {
      // 剪貼簿被擋時仍交給 onCopyKey（App 端有 toast）
    }
    onCopyKey?.(text);
    setCopiedId(idForFeedback);
    setTimeout(() => setCopiedId(''), 2000);
  };

  const handleCreate = () => {
    const durationDays = Number(durationInput) || 0;
    const expiresAt =
      durationDays > 0 ? new Date(Date.now() + durationDays * DAY_MS).toISOString() : null;
    // 舊版 onCreateKey 不吃參數也能跑；新版 App 把這包傳給 createAdminKeyDoc
    // 寫入 plan / expiresAt 欄位。
    onCreateKey?.({ plan: planInput.trim() || '內門', expiresAt, durationDays });
  };

  const runBulk = async (type, items) => {
    setBulkBusy(true);
    setBulkMessage('');
    let done = 0;
    let failed = 0;
    // 逐筆跑既有單筆函式（App 端每筆會重新整理清單），不假設有批量 API。
    for (const item of items) {
      try {
        if (type === 'disable') await onToggleKeyStatus?.(item);
        if (type === 'delete') await onDeleteKey?.(item);
        done += 1;
      } catch {
        failed += 1;
      }
    }
    setBulkBusy(false);
    setPendingConfirm(null);
    setSelected(new Set());
    setBulkMessage(
      failed
        ? `完成 ${done} 筆、失敗 ${failed} 筆，請重新整理確認。`
        : `已完成 ${done} 筆。`
    );
    onRefreshKeys?.();
  };

  const handleBulkCopy = () => {
    if (!selectedItems.length) return;
    copyText(selectedItems.map((item) => item.id).join('\n'), '__bulk__');
    setBulkMessage(`已複製 ${selectedItems.length} 組金鑰（一行一組）。`);
  };

  const handleSaveSubAdmins = async () => {
    if (!onSaveSubAdmins) return;
    const emails = subAdminDraft
      .split(/[\s,;，；]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    setSubAdminSaving(true);
    setSubAdminMessage('');
    try {
      await onSaveSubAdmins(emails);
      setSubAdminMessage(`已儲存副管理員名單（${emails.length} 人）。`);
    } catch (err) {
      setSubAdminMessage(`儲存失敗：${err?.message || '請確認權限'}`);
    } finally {
      setSubAdminSaving(false);
    }
  };

  const inputCls =
    'min-h-[40px] rounded-xl border border-amber-900/25 bg-[#fffdf9] px-3 py-2 text-xs focus:border-amber-700 focus:outline-none';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-stone-950/50 backdrop-blur-[1px]" onClick={onClose} />
      <div className="relative z-10 w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-3xl border-2 border-amber-900/30 bg-[#fffaf0] p-4 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-center gap-2 border-b border-amber-900/15 pb-3 flex-wrap">
          <ShieldCheck className="h-5 w-5 text-amber-800 shrink-0" />
          <h2 className="text-base sm:text-lg font-black text-amber-950">掌門金鑰管理室</h2>
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-950 whitespace-nowrap">
            {roleLabel(role)}
          </span>
          <div className="ml-auto flex items-center gap-1.5">
            {onOpenDashboard && can(role, 'viewDashboard') && (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="rounded-xl bg-amber-900 px-3 py-1.5 text-xs font-black text-amber-50 cursor-pointer whitespace-nowrap"
              >
                📊 後台總覽
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="關閉"
              className="rounded-lg p-1.5 text-stone-600 hover:bg-amber-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 發鑰區 */}
        <div className="space-y-2.5 rounded-2xl border border-amber-900/15 bg-white p-3.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={adminNoteInput}
              onChange={(e) => setAdminNoteInput?.(e.target.value)}
              placeholder="輸入學員或批次備註（選填，例如：12月團購學員）"
              className={`flex-1 ${inputCls}`}
            />
            <button
              type="button"
              onClick={handleCreate}
              disabled={adminCreating || !can(role, 'createKey')}
              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-900 px-4 py-2 text-xs font-extrabold text-amber-50 hover:bg-amber-950 disabled:opacity-50 cursor-pointer shrink-0"
            >
              <PlusCircle className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap">{adminCreating ? '產生中...' : '產生一組新金鑰'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <div className="flex flex-col gap-1 text-[11px] font-black text-stone-600">
              方案
              <div className="flex flex-wrap gap-1.5">
                {['外門','內門','親傳','試用','團購'].map(plan => (
                  <button key={plan} type="button" onClick={() => setPlanInput(plan)}
                    className={`min-h-[40px] rounded-xl px-3.5 py-2 text-sm font-black cursor-pointer ${planInput === plan ? 'bg-amber-900 text-amber-50' : 'bg-white border border-amber-900/25 text-stone-700'}`}>
                    {plan}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-1 text-[11px] font-black text-stone-600">
              有效期
              <div className="flex flex-wrap gap-1.5">
                {DURATION_OPTIONS.map(opt => (
                  <button key={opt.value} type="button" onClick={() => setDurationInput(opt.value)}
                    className={`min-h-[40px] rounded-xl px-3.5 py-2 text-sm font-black cursor-pointer ${String(durationInput) === String(opt.value) ? 'bg-amber-900 text-amber-50' : 'bg-white border border-amber-900/25 text-stone-700'}`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <BigSwitch
                label="開放複製"
                checked={adminAllowCopyInput}
                onChange={(v) => setAdminAllowCopyInput?.(v)}
              />
              <BigSwitch
                label="開放截圖"
                checked={adminAllowScreenshotInput}
                onChange={(v) => setAdminAllowScreenshotInput?.(v)}
              />
            </div>
          </div>
          <p className="text-[11px] text-stone-500">
            新金鑰會帶上上面選的方案與到期日；到期後狀態自動變紅，方便提醒續約。
          </p>
        </div>

        {/* 副管理員名單（只有主管理員看得到） */}
        {canManageAdmins && (
          <details className="rounded-2xl border border-amber-900/15 bg-white p-3.5">
            <summary className="text-xs font-black text-amber-950 cursor-pointer">
              副管理員名單（目前 {subAdminEmails.length} 人）— 可發鑰、看後台，不可刪鑰、不可改名單
            </summary>
            <div className="mt-2.5 space-y-2">
              <div className="text-[11px] text-stone-600 break-all">
                目前名單：{subAdminEmails.length ? subAdminEmails.join('、') : '（尚無副管理員）'}
              </div>
              <textarea
                value={subAdminDraft}
                onChange={(e) => setSubAdminDraft(e.target.value)}
                placeholder={'輸入副管理員的 Google 信箱，一行一個（儲存後整份取代舊名單）\n例：helper@gmail.com'}
                rows={3}
                className={`w-full ${inputCls}`}
              />
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleSaveSubAdmins}
                  disabled={subAdminSaving || !onSaveSubAdmins}
                  className="min-h-[40px] rounded-xl bg-amber-900 px-4 py-2 text-xs font-extrabold text-amber-50 disabled:opacity-50 cursor-pointer"
                >
                  {subAdminSaving ? '儲存中...' : '儲存副管理員名單'}
                </button>
                {!onSaveSubAdmins && (
                  <span className="text-[11px] font-bold text-rose-700">
                    App 尚未接 onSaveSubAdmins，先照說明檔接線才能存。
                  </span>
                )}
                {subAdminMessage && (
                  <span className="text-[11px] font-bold text-stone-700">{subAdminMessage}</span>
                )}
              </div>
            </div>
          </details>
        )}

        {/* 搜尋 / 篩選 */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-stone-600">
            <span>
              金鑰清單（共 {list.length} 組：啟用 {counts.active}、未用 {counts.unused}、
              即將到期 {counts.expiring}、已到期 {counts.expired}、停用 {counts.revoked}）
            </span>
            <button
              type="button"
              onClick={onRefreshKeys}
              className="ml-auto text-amber-800 underline hover:text-amber-950 cursor-pointer whitespace-nowrap"
            >
              {adminLoadingList ? '重新整理中...' : '重新整理清單'}
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <label className="relative flex-1">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-stone-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="搜尋金鑰碼 / 備註 / 綁定信箱 / 方案"
                className={`w-full pl-8 ${inputCls}`}
              />
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={`${inputCls} cursor-pointer`}
              aria-label="依狀態篩選"
            >
              {STATUS_FILTERS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <select
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value)}
              className={`${inputCls} cursor-pointer`}
              aria-label="依方案篩選"
            >
              <option value="all">全部方案</option>
              {planOptions.map((plan) => (
                <option key={plan} value={plan}>
                  {plan}
                </option>
              ))}
            </select>
          </div>

          {/* 批量操作列 */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-dashed border-amber-900/25 bg-white px-3 py-2 text-xs">
            <label className="inline-flex items-center gap-1.5 font-black text-stone-700 cursor-pointer min-h-[36px]">
              <input
                type="checkbox"
                checked={allFilteredSelected}
                onChange={toggleSelectAllFiltered}
                className="h-4 w-4 accent-amber-900"
              />
              全選目前篩選（{filtered.length}）
            </label>
            <span className="font-bold text-stone-500">已勾 {selectedItems.length} 組</span>
            <div className="ml-auto flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={!selectedItems.length || bulkBusy}
                onClick={handleBulkCopy}
                className="rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1.5 font-bold text-stone-700 disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                {copiedId === '__bulk__' ? '✓ 已複製' : '批量複製'}
              </button>
              <button
                type="button"
                disabled={!selectedItems.length || bulkBusy}
                onClick={() =>
                  setPendingConfirm({
                    type: 'disable',
                    items: selectedItems.filter((item) => item.status !== 'revoked'),
                  })
                }
                className="rounded-lg border border-amber-900/25 bg-amber-50 px-2.5 py-1.5 font-bold text-amber-950 disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                批量停用
              </button>
              {canDelete && (
                <button
                  type="button"
                  disabled={!selectedItems.length || bulkBusy || !onDeleteKey}
                  title={onDeleteKey ? '' : 'App 尚未接 onDeleteKey，接線後才能刪'}
                  onClick={() => setPendingConfirm({ type: 'delete', items: selectedItems })}
                  className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 font-bold text-rose-800 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                >
                  批量刪除
                </button>
              )}
            </div>
            {bulkMessage && <div className="w-full text-[11px] font-bold text-stone-600">{bulkMessage}</div>}
            {canDelete && !onDeleteKey && (
              <div className="w-full text-[11px] font-bold text-rose-700">
                刪除功能需 App 接上 onDeleteKey（見說明檔），接線前刪除鈕停用；停用功能可正常用。
              </div>
            )}
          </div>

          {/* 兩段式確認 */}
          {pendingConfirm && (
            <div className="rounded-2xl border-2 border-rose-300 bg-rose-50 p-3 text-xs space-y-2">
              <div className="font-black text-rose-900">
                {pendingConfirm.type === 'delete'
                  ? `確定要刪除這 ${pendingConfirm.items.length} 組金鑰嗎？刪掉就救不回來。注意：已綁定學員目前的啟用狀態不會自動取消，要徹底停用請先按「停用」。`
                  : `確定要停用這 ${pendingConfirm.items.length} 組金鑰嗎？停用後可再恢復。`}
              </div>
              <div className="font-mono text-[11px] text-stone-600 break-all max-h-16 overflow-y-auto">
                {pendingConfirm.items.map((item) => item.id).join('、') || '（沒有可停用的金鑰，勾選的都已停用）'}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={bulkBusy || pendingConfirm.items.length === 0}
                  onClick={() => runBulk(pendingConfirm.type, pendingConfirm.items)}
                  className="min-h-[40px] rounded-xl bg-rose-700 px-4 py-2 font-extrabold text-white disabled:opacity-40 cursor-pointer"
                >
                  {bulkBusy ? '處理中...' : '確定，照做'}
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => setPendingConfirm(null)}
                  className="min-h-[40px] rounded-xl border border-stone-300 bg-white px-4 py-2 font-extrabold text-stone-700 cursor-pointer"
                >
                  取消
                </button>
              </div>
            </div>
          )}

          {/* 卡片列表 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 max-h-[46vh] overflow-y-auto pr-1">
            {filtered.map((item) => {
              const state = deriveKeyState(item, now);
              const canCopy = Boolean(item.allowCopy);
              const canScreen = Boolean(item.allowScreenshot);
              const checked = selected.has(item.id);
              return (
                <div
                  key={item.id}
                  className={`relative overflow-hidden rounded-2xl border bg-white p-3 pl-4 text-xs space-y-2 ${
                    checked ? 'border-amber-700 ring-1 ring-amber-700/40' : 'border-amber-900/15'
                  }`}
                >
                  <span className={`absolute left-0 top-0 bottom-0 w-1.5 ${state.bar}`} aria-hidden="true" />
                  <div className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSelect(item.id)}
                      aria-label={`勾選金鑰 ${item.id}`}
                      className="mt-1 h-4 w-4 shrink-0 accent-amber-900 cursor-pointer"
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-sm font-black text-amber-950 break-all">{item.id}</span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold whitespace-nowrap ${state.badge}`}>
                          {state.label}
                        </span>
                      </div>
                      <div className="text-[11px] text-stone-600 break-all">
                        備註：{item.note || '—'}
                        {item.boundEmail ? ` ｜ 綁定：${item.boundEmail}` : ' ｜ 尚未綁定'}
                      </div>
                      <div className="text-[11px] font-bold text-stone-600">
                        方案：{item.plan || '內門（預設）'} ｜ 到期：
                        {item.expiresAt ? String(item.expiresAt).slice(0, 10) : '未設定（永久）'}
                        {state.key === 'expired' && ' ⚠️ 已到期'}
                        {state.key === 'expiring' && ' ⏰ 30 天內到期'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => onToggleKeyPermission?.(item, 'allowCopy')}
                      className={`rounded-xl border-2 px-3 py-2 min-h-[40px] text-xs font-black cursor-pointer whitespace-nowrap ${
                        canCopy ? 'border-sky-400 bg-sky-50 text-sky-900' : 'border-stone-200 bg-stone-50 text-stone-500'
                      }`}
                    >
                      複製：{canCopy ? '開' : '關'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleKeyPermission?.(item, 'allowScreenshot')}
                      className={`rounded-xl border-2 px-3 py-2 min-h-[40px] text-xs font-black cursor-pointer whitespace-nowrap ${
                        canScreen ? 'border-emerald-400 bg-emerald-50 text-emerald-900' : 'border-stone-200 bg-stone-50 text-stone-500'
                      }`}
                    >
                      截圖：{canScreen ? '開' : '關'}
                    </button>
                    <button
                      type="button"
                      onClick={() => copyText(item.id, item.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-2 min-h-[40px] text-[11px] font-bold text-stone-700 hover:bg-stone-100 cursor-pointer whitespace-nowrap"
                    >
                      <Copy className="h-3 w-3 shrink-0" />
                      <span>{copiedId === item.id ? '✓ 已複製' : '複製金鑰'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleKeyStatus?.(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-900/20 bg-amber-50 px-2.5 py-2 min-h-[40px] text-[11px] font-bold text-amber-950 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                    >
                      {item.status === 'revoked' ? (
                        <>
                          <CheckCircle className="h-3 w-3 text-emerald-700 shrink-0" />
                          <span>恢復可用</span>
                        </>
                      ) : (
                        <>
                          <Ban className="h-3 w-3 text-rose-700 shrink-0" />
                          <span>停用</span>
                        </>
                      )}
                    </button>
                    {canDelete && (
                      <button
                        type="button"
                        disabled={!onDeleteKey}
                        title={onDeleteKey ? '刪除這組金鑰' : 'App 尚未接 onDeleteKey'}
                        onClick={() => setPendingConfirm({ type: 'delete', items: [item] })}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-2 min-h-[40px] text-[11px] font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="h-3 w-3 shrink-0" />
                        <span>刪除</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {filtered.length === 0 && (
              <div className="col-span-full rounded-2xl border border-dashed border-amber-900/25 bg-white p-6 text-center text-xs font-bold text-stone-500">
                {list.length === 0
                  ? '還沒有任何金鑰，先在上面產生一組吧。'
                  : '沒有符合搜尋/篩選條件的金鑰，換個關鍵字或把篩選改回「全部」。'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
