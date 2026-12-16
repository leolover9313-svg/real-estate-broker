import React, { useState } from 'react';
import {
  BookMarked,
  Plus,
  Trash2,
  CloudUpload,
  Sparkles,
  Send,
  FilePlus2,
} from 'lucide-react';
import { CORE_SUBJECTS } from '../utils/lawLibrary.js';
import { askMasterGemini } from '../../services/geminiService.js';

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

  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [questionInput, setQuestionInput] = useState('');
  const [aiAnswer, setAiAnswer] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  const activeNotebook =
    notebooks.find((nb) => nb.id === activeNotebookId) || notebooks[0] || null;

  const handleAddNotebook = (e) => {
    e.preventDefault();
    const title = newTitle.trim() || `${newSubject} 考前秘笈`;
    onCreateNotebook({ title, subject: newSubject });
    setNewTitle('');
  };

  const handleAskAi = async (e, presetPrompt = '') => {
    if (e) e.preventDefault();
    const query = (presetPrompt || questionInput).trim();
    if (!query) return;

    setAiPanelOpen(true);
    setAiLoading(true);
    setAiError('');
    try {
      const res = await askMasterGemini({
        lawName: activeNotebook?.subject || '不動產經紀人考試綜合提問',
        articleNum: activeNotebook?.title || '隨身秘笈',
        articleText: [
          `考生提問：${query}`,
          noteText.trim()
            ? `\n【目前秘笈筆記參考上下文】：\n${noteText.slice(0, 1500)}`
            : '',
        ].join('\n'),
      });
      setAiAnswer({ question: query, data: res });
      if (!presetPrompt) setQuestionInput('');
    } catch (err) {
      setAiError(err?.message || 'AI 夫子暫時無法連線，請稍後再試。');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAppendAiToNote = () => {
    if (!aiAnswer?.data?.plainSegments?.length) return;
    const body = aiAnswer.data.plainSegments
      .map((seg) => `【${seg.title}】\n${seg.paragraphs.join('\n')}`)
      .join('\n\n');
    const block = `--- AI 夫子解惑：${aiAnswer.question} ---\n${body}`;
    const nextText = noteText ? `${noteText}\n\n${block}` : block;
    setNoteText(nextText);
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
              <span>秘笈匣．筆記本清單（{notebooks.length}）</span>
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className="rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
            >
              {drawerOpen ? '收合秘笈' : '叫出秘笈'}
            </button>
          </div>

          {drawerOpen && (
            <div className="space-y-3 pt-1">
              <form
                onSubmit={handleAddNotebook}
                className="space-y-2 rounded-xl bg-amber-50/70 p-3 border border-amber-900/10"
              >
                <div className="text-[11px] font-extrabold text-amber-950">新增隨身秘笈</div>
                <select
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  className="min-h-[38px] w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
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
                    className="min-h-[38px] flex-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="min-h-[38px] inline-flex items-center gap-1 rounded-lg bg-amber-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-900"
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
                        className="flex-1 text-left truncate py-1"
                      >
                        <div className="truncate font-bold">{nb.title}</div>
                        <div
                          className={`text-[10px] ${
                            selected ? 'text-amber-200' : 'text-stone-500'
                          }`}
                        >
                          {nb.subject || '綜合秘笈'}
                        </div>
                      </button>
                      {notebooks.length > 1 && (
                        <button
                          type="button"
                          aria-label="刪除秘笈"
                          onClick={() => onDeleteNotebook(nb.id)}
                          className={`rounded p-1.5 ${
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

      <div className="lg:col-span-8 space-y-4">
        <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-4 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
            <div>
              <h2 className="text-base font-black text-stone-900">
                隨身秘笈．{activeNotebook ? activeNotebook.title : '個人考前筆記'}
              </h2>
              <p className="text-xs text-stone-500">{syncStatus}</p>
            </div>

            <button
              type="button"
              onClick={() => setAiPanelOpen((v) => !v)}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-indigo-700 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-indigo-800 transition cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-200" />
              {aiPanelOpen ? '收起 AI 夫子問答' : '問問題・呼出 AI 解答'}
            </button>
          </div>

          {aiPanelOpen && (
            <div className="rounded-2xl border-2 border-indigo-200 bg-indigo-50/60 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-indigo-950">
                  🧙‍♂️ AI 夫子隨身問答室（可直接發問，或請夫子幫你整理目前筆記重點）
                </span>
                {noteText.trim() && (
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={() =>
                      handleAskAi(null, '請幫我把上面這份筆記整理成考前速記表格與易錯陷阱提醒')
                    }
                    className="rounded-lg border border-indigo-300 bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-900 hover:bg-indigo-100 disabled:opacity-50"
                  >
                    幫我整理目前筆記重點
                  </button>
                )}
              </div>

              <form onSubmit={(e) => handleAskAi(e)} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={questionInput}
                  onChange={(e) => setQuestionInput(e.target.value)}
                  placeholder="輸入任何不動產法規、稅法、估價或民法問題..."
                  className="min-h-[40px] flex-1 rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={aiLoading || !questionInput.trim()}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-700 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-800 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {aiLoading ? 'AI 解答中...' : '呼出 AI 解答'}
                </button>
              </form>

              {aiError && (
                <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-semibold text-rose-900">
                  {aiError}
                </div>
              )}

              {aiAnswer?.data?.plainSegments?.length > 0 && (
                <div className="rounded-xl border border-indigo-200 bg-white p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 pb-2">
                    <span className="text-xs font-black text-indigo-950">
                      💡 針對「{aiAnswer.question}」的解答
                    </span>
                    <button
                      type="button"
                      onClick={handleAppendAiToNote}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-800 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-900"
                    >
                      <FilePlus2 className="h-3 w-3" />
                      一鍵寫入下方秘笈
                    </button>
                  </div>

                  {aiAnswer.data.plainSegments.map((seg, sIdx) => (
                    <div key={sIdx} className="space-y-1">
                      <div className="text-xs font-black text-amber-950">【{seg.title}】</div>
                      {seg.paragraphs.map((p, pIdx) => (
                        <p key={pIdx} className="text-xs leading-relaxed text-stone-800">
                          {p}
                        </p>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <textarea
            rows={12}
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="寫下容易混淆的法條、期限或考前重點；遇到不懂的地方可點右上角「問問題・呼出 AI 解答」..."
            className="w-full rounded-xl border border-stone-300 p-3 text-xs leading-relaxed focus:border-amber-700 focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onSaveNotes(noteText, wrongRecords)}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-amber-800 px-4 py-2 text-xs font-bold text-white hover:bg-amber-900"
            >
              <CloudUpload className="h-3.5 w-3.5" />
              儲存秘笈至雲端
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
