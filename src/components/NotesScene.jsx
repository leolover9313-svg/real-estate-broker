import React, { useState } from 'react';
import { BookMarked, Plus, Trash2, CloudUpload } from 'lucide-react';
import { CORE_SUBJECTS } from '../utils/lawLibrary.js';

export default function NotesScene({
  noteText,
  setNoteText,
  notebooks,
  activeNotebookId,
  setActiveNotebookId,
  onCreateNotebook,
  onDeleteNotebook,
  wrongRecords,
  syncStatus,
  onSaveNotes,
}) {
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState(CORE_SUBJECTS[0]);

  const activeNotebook =
    notebooks.find((nb) => nb.id === activeNotebookId) || notebooks[0] || null;

  const handleAddNotebook = (e) => {
    e.preventDefault();
    const title = newTitle.trim() || `${newSubject} 考前筆記`;
    onCreateNotebook({ title, subject: newSubject });
    setNewTitle('');
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="lg:col-span-4 space-y-3">
        <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-black text-amber-950"
            >
              <BookMarked className="h-4 w-4 text-amber-800" />
              <span>書笈匣．筆記本清單（{notebooks.length}）</span>
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className="rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
            >
              {drawerOpen ? '收合筆記本' : '叫出筆記本'}
            </button>
          </div>

          {drawerOpen && (
            <div className="space-y-3 pt-1">
              <form onSubmit={handleAddNotebook} className="space-y-2 rounded-xl bg-amber-50/70 p-3 border border-amber-900/10">
                <div className="text-[11px] font-extrabold text-amber-950">新增筆記本</div>
                <select
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                >
                  {CORE_SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="例如：地上權與典權比較..."
                    className="flex-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-900"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    建立
                  </button>
                </div>
              </form>

              <div className="max-h-72 overflow-y-auto space-y-1.5">
                {notebooks.map((nb) => {
                  const selected = activeNotebook?.id === nb.id;
                  return (
                    <div
                      key={nb.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition ${
                        selected
                          ? 'border-amber-900 bg-amber-900 text-amber-50 font-bold'
                          : 'border-stone-200 bg-[#fffcf5] text-stone-800 hover:bg-amber-50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveNotebookId(nb.id)}
                        className="flex-1 text-left truncate"
                      >
                        <div className="truncate font-bold">{nb.title}</div>
                        <div
                          className={`text-[10px] ${
                            selected ? 'text-amber-200' : 'text-stone-500'
                          }`}
                        >
                          {nb.subject || '綜合筆記'}
                        </div>
                      </button>
                      {notebooks.length > 1 && (
                        <button
                          type="button"
                          aria-label="刪除筆記本"
                          onClick={() => onDeleteNotebook(nb.id)}
                          className={`rounded p-1 ${
                            selected
                              ? 'text-amber-200 hover:bg-amber-800'
                              : 'text-stone-400 hover:bg-rose-50 hover:text-rose-700'
                          }`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-8 rounded-2xl border-2 border-amber-900/15 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
          <div>
            <h2 className="text-base font-black text-stone-900">
              隨身書笈．{activeNotebook ? activeNotebook.title : '個人考前筆記'}
            </h2>
            <p className="text-xs text-stone-500">
              目前錯題本共 {Object.keys(wrongRecords || {}).length} 題（連對 3 次自動從錯題本移除）
            </p>
          </div>
          <span className="text-xs text-stone-500">{syncStatus}</span>
        </div>

        <textarea
          rows={10}
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          placeholder="寫下容易混淆的法條、期限或考前重點，也可於藏經書櫃抽考時一鍵收錄至此..."
          className="w-full rounded-xl border border-stone-300 p-3 text-xs leading-relaxed focus:border-amber-700 focus:outline-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSaveNotes(noteText, wrongRecords)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-800 px-4 py-2 text-xs font-bold text-white hover:bg-amber-900"
          >
            <CloudUpload className="h-3.5 w-3.5" />
            儲存筆記與錯題至雲端
          </button>
        </div>
      </div>
    </div>
  );
}
