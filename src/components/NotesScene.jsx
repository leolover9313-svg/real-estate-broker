import React, { useMemo, useState } from 'react';
import {
  ScrollText,
  FolderPlus,
  Trash2,
  Plus,
  Save,
  Cloud,
  HardDrive,
} from 'lucide-react';
import ConfirmDialog from './ConfirmDialog.jsx';

export default function NotesScene({
  isLoggedIn = false,
  noteText = '',
  setNoteText,
  notebooks = [],
  activeNotebookId = '',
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
  const [newSubject, setNewSubject] = useState('土地法及相關稅法概要');
  const [entryTitle, setEntryTitle] = useState('');
  const [entryBody, setEntryBody] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);

  const activeNotebook = useMemo(
    () => notebooks.find((n) => n.id === activeNotebookId) || notebooks[0] || null,
    [notebooks, activeNotebookId]
  );

  const entries = Array.isArray(activeNotebook?.entries) ? activeNotebook.entries : [];
  const wrongCount = Object.keys(wrongRecords || {}).length;

  const handleCreateBook = async (e) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    await onCreateNotebook?.({ title, subject: newSubject });
    setNewTitle('');
  };

  const handleAddEntry = async (e) => {
    e.preventDefault();
    if (!activeNotebook?.id || !entryBody.trim()) return;
    await onAddEntryToNotebook?.(activeNotebook.id, {
      title: entryTitle.trim() || '新增筆記',
      source: '隨身秘笈',
      body: entryBody.trim(),
    });
    setEntryTitle('');
    setEntryBody('');
  };

  return (
    <div className="space-y-4">
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={pendingDelete?.type === 'notebook' ? '刪除自訂筆記本' : '刪除筆記條目'}
        message={`確定要刪除「${pendingDelete?.title || ''}」嗎？此操作無法復原。`}
        confirmText="確認刪除"
        cancelText="取消"
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          const target = pendingDelete;
          setPendingDelete(null);
          if (!target) return;
          if (target.type === 'notebook') {
            await onDeleteNotebook?.(target.notebookId);
          } else if (target.type === 'entry') {
            await onDeleteEntryFromNotebook?.(target.notebookId, target.entryId);
          }
        }}
      />

      <section className="rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/10 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <ScrollText className="h-5 w-5 text-amber-800 shrink-0" />
            <h1 className="text-base sm:text-xl font-black text-amber-950 truncate">
              隨身秘笈．分科筆記與雲端同步
            </h1>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-900/15 bg-[#fffaf0] px-3 py-1 text-xs font-bold text-stone-700">
            {isLoggedIn ? (
              <Cloud className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
            ) : (
              <HardDrive className="h-3.5 w-3.5 text-amber-800 shrink-0" />
            )}
            <span>{syncStatus}</span>
            <span className="text-orange-700">｜錯題 {wrongCount}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {notebooks.map((nb) => {
            const active = nb.id === activeNotebook?.id;
            return (
              <div
                key={nb.id}
                className={`inline-flex items-center rounded-xl border text-xs font-extrabold overflow-hidden ${
                  active
                    ? 'border-amber-900 bg-amber-900 text-amber-50'
                    : 'border-amber-900/15 bg-[#fffaf0] text-stone-800'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveNotebookId?.(nb.id)}
                  className="min-h-[36px] px-3 py-1.5 text-left cursor-pointer"
                >
                  {nb.title}
                </button>
                {!nb.isBuiltIn && (
                  <button
                    type="button"
                    aria-label={`刪除筆記本 ${nb.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setPendingDelete({
                        type: 'notebook',
                        notebookId: nb.id,
                        title: nb.title || '自訂筆記本',
                      });
                    }}
                    className={`min-h-[36px] px-2.5 py-1.5 border-l cursor-pointer ${
                      active
                        ? 'border-amber-700 hover:bg-amber-950 text-amber-100'
                        : 'border-amber-900/10 hover:bg-rose-50 text-rose-700'
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <form onSubmit={handleCreateBook} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="新增自訂筆記本名稱..."
            className="flex-1 min-h-[40px] rounded-xl border border-amber-900/20 bg-[#fffdf9] px-3 py-2 text-xs"
          />
          <select
            value={newSubject}
            onChange={(e) => setNewSubject(e.target.value)}
            className="min-h-[40px] rounded-xl border border-amber-900/20 bg-white px-3 py-2 text-xs font-bold"
          >
            <option value="土地法及相關稅法概要">土地法及相關稅法概要</option>
            <option value="民法概要">民法概要</option>
            <option value="不動產經紀相關法規概要">不動產經紀相關法規概要</option>
            <option value="不動產估價概要">不動產估價概要</option>
          </select>
          <button
            type="submit"
            className="min-h-[40px] inline-flex items-center justify-center gap-1 rounded-xl bg-amber-900 px-4 py-2 text-xs font-black text-amber-50 hover:bg-amber-950 cursor-pointer shrink-0"
          >
            <FolderPlus className="h-4 w-4" />
            <span>建立筆記本</span>
          </button>
        </form>

        {activeNotebook && (
          <div className="space-y-4 pt-2 border-t border-amber-900/10">
            <form onSubmit={handleAddEntry} className="space-y-2 rounded-2xl border border-amber-900/15 bg-[#fffaf0] p-3.5">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={entryTitle}
                  onChange={(e) => setEntryTitle(e.target.value)}
                  placeholder="條目重點標題（選填）"
                  className="sm:w-60 min-h-[38px] rounded-xl border border-amber-900/20 bg-white px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={entryBody}
                  onChange={(e) => setEntryBody(e.target.value)}
                  placeholder="輸入法條記憶口訣或考點..."
                  className="flex-1 min-h-[38px] rounded-xl border border-amber-900/20 bg-white px-3 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  className="min-h-[38px] inline-flex items-center justify-center gap-1 rounded-xl bg-amber-800 px-3.5 py-1.5 text-xs font-black text-white hover:bg-amber-900 cursor-pointer shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>新增條目</span>
                </button>
              </div>
            </form>

            <div className="space-y-2">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs font-black text-amber-950">
                      {entry.title || '筆記條目'}
                    </div>
                    <p className="text-xs text-stone-700 whitespace-pre-wrap break-words">
                      {entry.body}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="刪除筆記條目"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPendingDelete({
                        type: 'entry',
                        notebookId: activeNotebook.id,
                        entryId: entry.id,
                        title: entry.title || '此筆筆記',
                      });
                    }}
                    className="rounded-lg p-1.5 text-rose-700 hover:bg-rose-50 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-amber-950">筆記本全文草稿</span>
                <button
                  type="button"
                  onClick={() => onSaveNotes?.(noteText, wrongRecords)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-1.5 text-xs font-black text-white hover:bg-emerald-900 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>儲存筆記</span>
                </button>
              </div>
              <textarea
                value={noteText}
                onChange={(e) => setNoteText?.(e.target.value)}
                rows={6}
                className="w-full rounded-2xl border border-amber-900/20 bg-white p-3 text-xs leading-relaxed focus:border-amber-700 focus:outline-none"
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
