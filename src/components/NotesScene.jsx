import React, { useState } from 'react';
import {
  ScrollText,
  Save,
  Plus,
  Trash2,
  BookOpen,
  AlertCircle,
} from 'lucide-react';
import { CORE_SUBJECTS } from '../utils/lawLibrary.js';

export default function NotesScene({
  isLoggedIn = false,
  noteText = '',
  setNoteText,
  notebooks = [],
  activeNotebookId,
  setActiveNotebookId,
  onCreateNotebook,
  onDeleteNotebook,
  wrongRecords = {},
  syncStatus = '',
  onSaveNotes,
}) {
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState(
    CORE_SUBJECTS[0] || '土地法及相關稅法概要'
  );
  const [creating, setCreating] = useState(false);

  const activeNotebook =
    notebooks.find((nb) => nb.id === activeNotebookId) || notebooks[0];
  const wrongCount = Object.keys(wrongRecords || {}).length;

  const handleCreate = async (e) => {
    e.preventDefault();
    const clean = newTitle.trim();
    if (!clean || typeof onCreateNotebook !== 'function') return;
    setCreating(true);
    try {
      await onCreateNotebook({
        title: clean,
        subject: newSubject || CORE_SUBJECTS[0] || '土地法及相關稅法概要',
      });
      setNewTitle('');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteClick = (e, nb) => {
    e.stopPropagation();
    if (notebooks.length <= 1 || typeof onDeleteNotebook !== 'function') return;
    const confirmed = window.confirm('確定刪除此分類？');
    if (!confirmed) return;
    onDeleteNotebook(nb.id);
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/10 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <ScrollText className="h-5 w-5 text-amber-800 shrink-0" />
            <h1 className="text-base sm:text-xl font-black text-amber-950 truncate">
              隨身秘笈．分科筆記本
            </h1>
          </div>

          <span className="rounded-full bg-amber-100 border border-amber-300 px-3 py-1 text-[11px] font-black text-amber-950 whitespace-nowrap">
            {isLoggedIn ? '已同步至個人雲端' : '僅存本機'}
          </span>
        </div>

        {/* 新增筆記分類表單 */}
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-amber-900/15 bg-[#fffdf8] p-3.5 sm:p-4 space-y-3"
        >
          <div className="text-xs font-black text-amber-950">新增筆記分類</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              aria-label="選擇科目"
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
              placeholder="輸入分類名稱（例如：考前衝刺重點）"
              className="min-h-[40px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs sm:text-sm focus:border-amber-700 focus:outline-none"
            />

            <button
              type="submit"
              disabled={creating || !newTitle.trim()}
              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-900 px-4 py-2 text-xs font-black text-amber-50 hover:bg-amber-950 disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>{creating ? '建立中...' : '新增分類'}</span>
            </button>
          </div>
        </form>

        {/* 分類膠囊列：垃圾桶觸控區放大至至少 44x44px，並加上確認對話框 */}
        <div className="space-y-2">
          <div className="text-xs font-black text-amber-950">
            筆記分類（共 {notebooks.length} 本）
          </div>
          <div className="flex flex-wrap gap-2">
            {notebooks.map((nb) => {
              const isActive = nb.id === activeNotebook?.id;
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
                  className={`inline-flex items-center rounded-2xl border-2 pl-3.5 pr-1 text-xs font-extrabold transition cursor-pointer ${
                    isActive
                      ? 'border-amber-900 bg-amber-900 text-amber-50 shadow-sm'
                      : 'border-amber-900/20 bg-[#fffaf0] text-amber-950 hover:bg-amber-100/70'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5 mr-1.5 shrink-0" />
                  <span className="py-2 max-w-[180px] sm:max-w-none truncate">
                    {nb.title}
                  </span>

                  {notebooks.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => handleDeleteClick(e, nb)}
                      aria-label={`刪除分類 ${nb.title}`}
                      title={`刪除分類 ${nb.title}`}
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

        {/* 筆記編輯區 */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="notes-textarea"
              className="text-xs sm:text-sm font-black text-amber-950"
            >
              目前編輯：{activeNotebook?.title || '隨身秘笈'}
            </label>
            <span className="text-[11px] font-bold text-stone-500">
              錯題數：{wrongCount} 題 ｜ {syncStatus}
            </span>
          </div>

          <textarea
            id="notes-textarea"
            value={noteText}
            onChange={(e) => setNoteText?.(e.target.value)}
            rows={12}
            placeholder="在這裡記錄法條重點、申論架構或易錯考點..."
            className="w-full rounded-2xl border-2 border-amber-900/20 bg-[#fffdf9] p-4 text-sm leading-7 text-stone-800 focus:border-amber-700 focus:outline-none"
          />

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-stone-500">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>
                {isLoggedIn
                  ? '按下儲存後會同步至個人 Firebase 雲端。'
                  : '訪客模式下僅存本機，清除瀏覽器資料會消失。'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onSaveNotes?.(noteText, wrongRecords)}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-900 px-5 py-2 text-xs sm:text-sm font-black text-amber-50 shadow hover:bg-amber-950 cursor-pointer"
            >
              <Save className="h-4 w-4 shrink-0" />
              <span>儲存筆記</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
