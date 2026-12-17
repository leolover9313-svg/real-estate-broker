import React, { useState } from 'react';
import {
  ScrollText,
  Save,
  Plus,
  Trash2,
  HardDrive,
  CloudCheck,
} from 'lucide-react';
import { CORE_SUBJECTS } from '../utils/lawLibrary.js';

export default function NotesScene({
  isLoggedIn = false,
  noteText,
  setNoteText,
  notebooks = [],
  activeNotebookId,
  setActiveNotebookId,
  onCreateNotebook,
  onDeleteNotebook,
  syncStatus,
  onSaveNotes,
}) {
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState(
    CORE_SUBJECTS[0] || '土地法及相關稅法概要'
  );
  const [saving, setSaving] = useState(false);

  const resolvedStatus =
    syncStatus ||
    (isLoggedIn
      ? '已同步至個人 Firebase 雲端'
      : '僅存本機，清除瀏覽器資料會消失');

  const saveButtonLabel = isLoggedIn ? '儲存至雲端' : '儲存至本機';

  const handleSaveClick = async () => {
    if (saving || typeof onSaveNotes !== 'function') return;
    setSaving(true);
    try {
      await onSaveNotes(noteText);
    } finally {
      setSaving(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title || typeof onCreateNotebook !== 'function') return;
    await onCreateNotebook({ title, subject: newSubject });
    setNewTitle('');
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-amber-900/10 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <ScrollText className="h-5 w-5 text-amber-800 shrink-0" />
            <h1 className="text-base sm:text-xl font-black text-amber-950 truncate">
              隨身秘笈．分科修煉筆記
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-extrabold border ${
                isLoggedIn
                  ? 'bg-emerald-50 text-emerald-950 border-emerald-300'
                  : 'bg-amber-50 text-amber-950 border-amber-300'
              }`}
            >
              {isLoggedIn ? (
                <CloudCheck className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
              ) : (
                <HardDrive className="h-3.5 w-3.5 text-amber-800 shrink-0" />
              )}
              <span>{resolvedStatus}</span>
            </span>

            <button
              type="button"
              onClick={handleSaveClick}
              disabled={saving}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-amber-900 px-4 py-1.5 text-xs font-black text-amber-50 hover:bg-amber-950 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Save className="h-3.5 w-3.5 shrink-0" />
              <span>{saving ? '儲存中...' : saveButtonLabel}</span>
            </button>
          </div>
        </div>

        {/* 筆記本切換列 */}
        {notebooks.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {notebooks.map((nb) => {
              const active = nb.id === activeNotebookId;
              return (
                <div
                  key={nb.id}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                    active
                      ? 'bg-amber-900 text-amber-50 border-amber-900'
                      : 'bg-[#fffaf0] text-amber-950 border-amber-900/15 hover:bg-amber-100/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveNotebookId?.(nb.id)}
                    className="cursor-pointer"
                  >
                    {nb.title}
                  </button>
                  {notebooks.length > 1 && typeof onDeleteNotebook === 'function' && (
                    <button
                      type="button"
                      onClick={() => onDeleteNotebook(nb.id)}
                      aria-label={`刪除 ${nb.title}`}
                      className={`ml-1 rounded p-0.5 cursor-pointer ${
                        active
                          ? 'text-amber-200 hover:text-white'
                          : 'text-stone-400 hover:text-rose-700'
                      }`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* 新增自訂秘笈分頁 */}
        {typeof onCreateNotebook === 'function' && (
          <form
            onSubmit={handleCreate}
            className="flex flex-col sm:flex-row gap-2 rounded-2xl bg-[#fffdf8] border border-amber-900/10 p-3"
          >
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="新增秘笈標題（例如：土增稅易混整理）"
              className="flex-1 min-h-[36px] rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold focus:border-amber-700 focus:outline-none"
            />
            <select
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              className="min-h-[36px] rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-800 focus:border-amber-700 focus:outline-none"
            >
              {CORE_SUBJECTS.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="min-h-[36px] inline-flex items-center justify-center gap-1 rounded-xl border border-amber-900/25 bg-amber-100 px-3 py-1.5 text-xs font-black text-amber-950 hover:bg-amber-200 cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span>新增秘笈</span>
            </button>
          </form>
        )}

        {/* 筆記編輯區 */}
        <textarea
          value={noteText}
          onChange={(e) => setNoteText?.(e.target.value)}
          rows={12}
          placeholder="在這裡整理法條記憶口訣、稅費公式與申論架構..."
          className="w-full rounded-2xl border-2 border-amber-900/15 bg-[#fffdf9] p-4 text-sm leading-7 text-stone-800 focus:border-amber-700 focus:outline-none"
        />
      </section>
    </div>
  );
}
