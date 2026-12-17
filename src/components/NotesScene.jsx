import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollText,
  Save,
  Plus,
  Trash2,
  BookOpen,
  AlertCircle,
  AlertTriangle,
  Lock,
  CheckCircle2,
  FilePlus2,
  Layers,
  AlignLeft,
} from 'lucide-react';
import { CORE_SUBJECTS } from '../utils/lawLibrary.js';

const DELETE_COUNTDOWN_SECONDS = 5;

function formatEntryTime(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}/${m}/${day} ${hh}:${mm}`;
}

export default function NotesScene({
  isLoggedIn = false,
  noteText = '',
  setNoteText,
  notebooks = [],
  activeNotebookId,
  setActiveNotebookId,
  onCreateNotebook,
  onDeleteNotebook,
  onAddEntryToNotebook,
  onDeleteEntryFromNotebook,
  wrongRecords = {},
  syncStatus = '',
  onSaveNotes,
}) {
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState(
    CORE_SUBJECTS[0] || '土地法及相關稅法概要'
  );
  const [creating, setCreating] = useState(false);

  const [quickEntryTitle, setQuickEntryTitle] = useState('');
  const [quickEntryBody, setQuickEntryBody] = useState('');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'raw'

  // 自訂筆記刪除確認彈窗 + 倒數狀態
  const [pendingDeleteNotebook, setPendingDeleteNotebook] = useState(null);
  const [deleteCountdown, setDeleteCountdown] = useState(DELETE_COUNTDOWN_SECONDS);

  useEffect(() => {
    if (!pendingDeleteNotebook) {
      setDeleteCountdown(DELETE_COUNTDOWN_SECONDS);
      return undefined;
    }

    setDeleteCountdown(DELETE_COUNTDOWN_SECONDS);
    const timer = setInterval(() => {
      setDeleteCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [pendingDeleteNotebook]);

  const activeNotebook = useMemo(() => {
    return (
      notebooks.find((nb) => nb.id === activeNotebookId) ||
      notebooks[0] || {
        id: 'nb-land',
        title: '土地法及相關稅法概要',
        subject: '土地法及相關稅法概要',
        isBuiltIn: true,
        content: '',
        entries: [],
      }
    );
  }, [notebooks, activeNotebookId]);

  const entries = useMemo(() => {
    if (Array.isArray(activeNotebook?.entries) && activeNotebook.entries.length > 0) {
      return activeNotebook.entries;
    }
    const raw = String(activeNotebook?.content || '').trim();
    if (!raw) return [];
    return raw
      .split(/\n{2,}(?=【)/)
      .map((chunk, idx) => ({
        id: `legacy-${activeNotebook.id}-${idx}`,
        title: `既有紀錄 ${idx + 1}`,
        source: '歷史筆記',
        body: chunk.trim(),
        createdAt: '',
      }))
      .filter((item) => item.body);
  }, [activeNotebook]);

  const wrongCount = Object.keys(wrongRecords || {}).length;
  const isDeleteReady = Boolean(pendingDeleteNotebook) && deleteCountdown <= 0;

  const handleCreateCustomNotebook = async (e) => {
    e.preventDefault();
    const clean = newTitle.trim();
    if (!clean || typeof onCreateNotebook !== 'function') return;
    setCreating(true);
    try {
      await onCreateNotebook({
        title: clean,
        subject: newSubject || CORE_SUBJECTS[0] || '土地法及相關稅法概要',
        isBuiltIn: false,
      });
      setNewTitle('');
    } finally {
      setCreating(false);
    }
  };

  const handleOpenDeleteModal = (e, nb) => {
    e.stopPropagation();
    if (nb?.isBuiltIn) return;
    setPendingDeleteNotebook(nb);
  };

  const handleConfirmDeleteCustomNotebook = async () => {
    if (!isDeleteReady || !pendingDeleteNotebook) return;
    const target = pendingDeleteNotebook;
    setPendingDeleteNotebook(null);
    if (typeof onDeleteNotebook === 'function') {
      await onDeleteNotebook(target.id);
    }
  };

  const handleAddSingleEntry = async (e) => {
    e.preventDefault();
    const cleanBody = quickEntryBody.trim();
    if (!cleanBody || !activeNotebook?.id) return;
    const cleanTitle =
      quickEntryTitle.trim() || `${activeNotebook.title} 筆記（${entries.length + 1}）`;

    if (typeof onAddEntryToNotebook === 'function') {
      await onAddEntryToNotebook(activeNotebook.id, {
        title: cleanTitle,
        source: '手動新增',
        body: cleanBody,
      });
    } else if (typeof setNoteText === 'function') {
      const stamp = `【${cleanTitle}】\n${cleanBody}`;
      const nextRaw = noteText.trim() ? `${noteText.trim()}\n\n---\n\n${stamp}` : stamp;
      setNoteText(nextRaw);
    }

    setQuickEntryTitle('');
    setQuickEntryBody('');
  };

  const handleDeleteEntry = async (entryId) => {
    if (!activeNotebook?.id || !entryId) return;
    const ok = window.confirm('確定要刪除這筆筆記內容嗎？');
    if (!ok) return;
    if (typeof onDeleteEntryFromNotebook === 'function') {
      await onDeleteEntryFromNotebook(activeNotebook.id, entryId);
    }
  };

  return (
    <div className="space-y-4">
      {/* 自訂筆記刪除明顯提醒 + 倒數彈窗 */}
      {pendingDeleteNotebook && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-custom-nb-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-950/70 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-md rounded-3xl border-2 border-rose-700/40 bg-[#fffdf9] p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-100 border border-rose-300 text-rose-800">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div className="space-y-1 min-w-0">
                <div className="text-[11px] font-black text-rose-700">
                  高風險刪除提醒（倒數 {deleteCountdown} 秒後解鎖）
                </div>
                <h2
                  id="delete-custom-nb-title"
                  className="text-base sm:text-lg font-black text-stone-900 leading-snug"
                >
                  確定刪除自訂筆記本「{pendingDeleteNotebook.title}」？
                </h2>
              </div>
            </div>

            <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-3.5 text-xs leading-relaxed text-rose-950 space-y-1">
              <div className="font-black">注意：刪除後無法復原！</div>
              <div>
                此筆記本內的{' '}
                <strong>
                  {(pendingDeleteNotebook.entries || []).length} 筆分開筆記
                </strong>{' '}
                與整本內容將一併移除。內建 4 大科目筆記本受系統保護，不會被刪除。
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPendingDeleteNotebook(null)}
                className="min-h-[40px] rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-extrabold text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                保留，取消刪除
              </button>

              <button
                type="button"
                disabled={!isDeleteReady}
                onClick={handleConfirmDeleteCustomNotebook}
                className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black transition ${
                  isDeleteReady
                    ? 'bg-rose-700 text-white shadow hover:bg-rose-800 cursor-pointer'
                    : 'bg-stone-200 text-stone-400 cursor-not-allowed'
                }`}
              >
                {isDeleteReady ? (
                  <>
                    <Trash2 className="h-3.5 w-3.5 shrink-0" />
                    <span>確認永久刪除</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                    <span>請等待倒數（{deleteCountdown}s）</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/10 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <ScrollText className="h-5 w-5 text-amber-800 shrink-0" />
            <h1 className="text-base sm:text-xl font-black text-amber-950 truncate">
              隨身秘笈．四大科目＋自訂筆記本
            </h1>
          </div>

          <span className="rounded-full bg-amber-100 border border-amber-300 px-3 py-1 text-[11px] font-black text-amber-950 whitespace-nowrap">
            {isLoggedIn ? '已同步至個人雲端' : '僅存本機'}
          </span>
        </div>

        {/* 新增自訂筆記本 */}
        <form
          onSubmit={handleCreateCustomNotebook}
          className="rounded-2xl border border-amber-900/15 bg-[#fffdf8] p-3.5 sm:p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-1">
            <span className="text-xs font-black text-amber-950">
              新增自訂筆記本（可隨時刪除，內建 4 科固定保留）
            </span>
            <span className="text-[11px] font-bold text-stone-500">
              藏經閣／申論閣／雪恥場收錄會自動歸入對應科目
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              aria-label="選擇關聯科目"
              className="min-h-[40px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs sm:text-sm font-bold text-stone-900 focus:border-amber-700 focus:outline-none"
            >
              {CORE_SUBJECTS.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
              <option value="一般／跨科">一般／跨科</option>
            </select>

            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="輸入自訂筆記名稱（例如：考前衝刺重點）"
              className="min-h-[40px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs sm:text-sm focus:border-amber-700 focus:outline-none"
            />

            <button
              type="submit"
              disabled={creating || !newTitle.trim()}
              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-900 px-4 py-2 text-xs font-black text-amber-50 hover:bg-amber-950 disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>{creating ? '建立中...' : '新增自訂筆記'}</span>
            </button>
          </div>
        </form>

        {/* 筆記本清單：內建 4 科不可刪除；自訂筆記可點垃圾桶觸發倒數確認刪除 */}
        <div className="space-y-2">
          <div className="text-xs font-black text-amber-950">
            筆記本清單（共 {notebooks.length} 本，含 4 大內建科目）
          </div>
          <div className="flex flex-wrap gap-2">
            {notebooks.map((nb) => {
              const isActive = nb.id === activeNotebook?.id;
              const nbEntryCount = Array.isArray(nb.entries) ? nb.entries.length : 0;

              return (
                <div
                  key={nb.id}
                  onClick={() => setActiveNotebookId?.(nb.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveNotebookId?.(nb.id);
                    }
                  }}
                  className={`inline-flex items-center rounded-2xl border-2 pl-3.5 ${
                    nb.isBuiltIn ? 'pr-3.5' : 'pr-1'
                  } text-xs font-extrabold transition cursor-pointer ${
                    isActive
                      ? 'border-amber-900 bg-amber-900 text-amber-50 shadow-sm'
                      : 'border-amber-900/20 bg-[#fffaf0] text-amber-950 hover:bg-amber-100/70'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5 mr-1.5 shrink-0" />
                  <span className="py-2 max-w-[180px] sm:max-w-none truncate">
                    {nb.title}
                  </span>
                  <span
                    className={`ml-1.5 rounded-full px-1.5 py-0.2 text-[10px] font-black ${
                      isActive
                        ? 'bg-amber-800 text-amber-100'
                        : 'bg-amber-200/70 text-amber-900'
                    }`}
                  >
                    {nbEntryCount} 則
                  </span>

                  {!nb.isBuiltIn && (
                    <button
                      type="button"
                      onClick={(e) => handleOpenDeleteModal(e, nb)}
                      aria-label={`刪除自訂筆記 ${nb.title}`}
                      title={`刪除自訂筆記 ${nb.title}`}
                      className={`ml-1 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl transition cursor-pointer shrink-0 ${
                        isActive
                          ? 'text-amber-200 hover:bg-amber-800 hover:text-white'
                          : 'text-stone-400 hover:bg-rose-50 hover:text-rose-700'
                      }`}
                    >
                      <Trash2 className="h-4 w-4 shrink-0" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 單筆筆記新增表單（每一筆獨立分開，不會跟舊筆記揪雜在一起） */}
        <form
          onSubmit={handleAddSingleEntry}
          className="rounded-2xl border border-amber-900/15 bg-[#fffdf8] p-4 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-black text-amber-950">
              <FilePlus2 className="h-4 w-4 text-amber-800 shrink-0" />
              <span>新增一筆獨立筆記至「{activeNotebook?.title}」</span>
            </div>
            <span className="text-[11px] font-bold text-stone-500">
              每筆獨立成篇，方便日後逐條翻閱
            </span>
          </div>

          <input
            type="text"
            value={quickEntryTitle}
            onChange={(e) => setQuickEntryTitle(e.target.value)}
            placeholder="本筆標題（選填，例如：土地稅法第 34 條自用住宅要件）"
            className="w-full min-h-[38px] rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs sm:text-sm font-bold text-stone-900 focus:border-amber-700 focus:outline-none"
          />

          <textarea
            value={quickEntryBody}
            onChange={(e) => setQuickEntryBody(e.target.value)}
            rows={3}
            placeholder="輸入本筆重點內容，送出後會獨立新增一則卡片，與先前筆記清楚分開..."
            className="w-full rounded-xl border border-stone-300 bg-white p-3 text-xs sm:text-sm leading-relaxed text-stone-800 focus:border-amber-700 focus:outline-none"
          />

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!quickEntryBody.trim()}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-amber-800 px-4 py-1.5 text-xs font-black text-amber-50 hover:bg-amber-900 disabled:opacity-45 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span>加入獨立筆記</span>
            </button>
          </div>
        </form>

        {/* 檢視模式切換：逐筆分開卡片 vs 整本彙整檢視 */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs sm:text-sm font-black text-amber-950">
              目前筆記本：{activeNotebook?.title}（共 {entries.length} 筆獨立內容）
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`min-h-[34px] inline-flex items-center gap-1 rounded-xl px-3 py-1 text-xs font-black cursor-pointer ${
                  viewMode === 'cards'
                    ? 'bg-amber-900 text-amber-50'
                    : 'bg-white border border-amber-900/20 text-amber-950 hover:bg-amber-50'
                }`}
              >
                <Layers className="h-3.5 w-3.5 shrink-0" />
                <span>逐筆分開檢視</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('raw')}
                className={`min-h-[34px] inline-flex items-center gap-1 rounded-xl px-3 py-1 text-xs font-black cursor-pointer ${
                  viewMode === 'raw'
                    ? 'bg-amber-900 text-amber-50'
                    : 'bg-white border border-amber-900/20 text-amber-950 hover:bg-amber-50'
                }`}
              >
                <AlignLeft className="h-3.5 w-3.5 shrink-0" />
                <span>整本文字編輯</span>
              </button>
            </div>
          </div>

          {viewMode === 'cards' ? (
            entries.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-amber-900/20 bg-[#fffdf8] p-8 text-center text-xs text-stone-500">
                這本筆記本目前尚無分開收錄的筆記。你可以從上方新增一筆，或到「藏經閣／申論閣／雪恥場」點選收錄，系統會自動分筆歸入本科目。
              </div>
            ) : (
              <div className="space-y-3">
                {entries.map((entry, idx) => {
                  const timeLabel = formatEntryTime(entry.createdAt);
                  return (
                    <article
                      key={entry.id || `${activeNotebook.id}-${idx}`}
                      className="rounded-2xl border-2 border-amber-900/15 bg-[#fffdf9] p-4 space-y-2.5 shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2 border-b border-amber-900/10 pb-2">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                            <span className="rounded-full bg-amber-900 px-2.5 py-0.5 text-amber-50 font-black">
                              第 {idx + 1} 筆
                            </span>
                            {entry.source && (
                              <span className="rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-amber-950 font-black">
                                {entry.source}
                              </span>
                            )}
                            {timeLabel && (
                              <span className="text-stone-500 font-mono">
                                {timeLabel}
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm font-black text-stone-900 break-words">
                            {entry.title || `筆記條目 ${idx + 1}`}
                          </h3>
                        </div>

                        {typeof onDeleteEntryFromNotebook === 'function' && entry.id && (
                          <button
                            type="button"
                            onClick={() => handleDeleteEntry(entry.id)}
                            aria-label={`刪除第 ${idx + 1} 筆筆記`}
                            title="刪除此筆筆記"
                            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl text-stone-400 hover:bg-rose-50 hover:text-rose-700 cursor-pointer shrink-0"
                          >
                            <Trash2 className="h-4 w-4 shrink-0" />
                          </button>
                        )}
                      </div>

                      <div className="text-xs sm:text-sm leading-7 text-stone-800 whitespace-pre-line break-words">
                        {entry.body}
                      </div>
                    </article>
                  );
                })}
              </div>
            )
          ) : (
            <textarea
              id="notes-textarea"
              value={noteText}
              onChange={(e) => setNoteText?.(e.target.value)}
              rows={12}
              placeholder="在這裡記錄法條重點、申論架構或易錯考點..."
              className="w-full rounded-2xl border-2 border-amber-900/20 bg-[#fffdf9] p-4 text-sm leading-7 text-stone-800 focus:border-amber-700 focus:outline-none"
            />
          )}

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-2 border-t border-amber-900/10">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-stone-500">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>
                錯題數：{wrongCount} 題 ｜ {syncStatus}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onSaveNotes?.(noteText, wrongRecords)}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-900 px-5 py-2 text-xs sm:text-sm font-black text-amber-50 shadow hover:bg-amber-950 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
              <Save className="h-4 w-4 shrink-0" />
              <span>儲存筆記</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
