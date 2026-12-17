import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  Plus,
  CheckSquare,
  Square,
  Trash2,
  Flag,
} from 'lucide-react';
import { CORE_SUBJECTS } from '../utils/lawLibrary.js';

export function computeExamDayBadge(targetDateStr) {
  if (!targetDateStr) {
    return { label: '未設定考期', diffDays: null, mode: 'none' };
  }
  const parts = String(targetDateStr).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return { label: '未設定考期', diffDays: null, mode: 'none' };
  }
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const targetMidnight = new Date(parts[0], parts[1] - 1, parts[2]);
  const diffDays = Math.round(
    (targetMidnight.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays > 0) {
    return { label: `D-${diffDays}`, diffDays, mode: 'countdown' };
  }
  if (diffDays === 0) {
    return { label: 'D-DAY', diffDays: 0, mode: 'today' };
  }
  return { label: `D+${Math.abs(diffDays)}`, diffDays, mode: 'elapsed' };
}

export default function CalendarScene({
  examTargetDate,
  setExamTargetDate,
  studyEvents = [],
  onAddEvent,
  onToggleEvent,
  onDeleteEvent,
}) {
  const todayIso = useMemo(() => {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }, []);

  const [eventDate, setEventDate] = useState(todayIso);
  const [eventSubject, setEventSubject] = useState(CORE_SUBJECTS[0]);
  const [eventTitle, setEventTitle] = useState('');

  const badge = useMemo(
    () => computeExamDayBadge(examTargetDate),
    [examTargetDate]
  );

  const sortedEvents = useMemo(() => {
    return [...studyEvents].sort((a, b) =>
      String(a.date || '').localeCompare(String(b.date || ''))
    );
  }, [studyEvents]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanTitle = eventTitle.trim();
    if (!cleanTitle || !eventDate) return;
    onAddEvent({
      id: `ev-${Date.now()}`,
      date: eventDate,
      subject: eventSubject,
      title: cleanTitle,
      done: false,
    });
    setEventTitle('');
  };

  return (
    <div className="space-y-4">
      {/* 考試日 D-N / D+N 看板 */}
      <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-gradient-to-r from-[#fffdf7] to-[#f8ebd2] p-4 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-black text-amber-900">
            <Flag className="h-4 w-4 text-amber-800"/>
            <span>不動產經紀人目標日節奏計數</span>
          </div>
          <h1 className="text-lg sm:text-2xl font-black text-amber-950">
            讀書行事曆與考試倒數／正數（{badge.label}）
          </h1>
          <p className="text-xs text-stone-600">
            {badge.mode === 'countdown' && `距離目標考試日還有 ${badge.diffDays} 天，穩紮穩打衝刺！`}
            {badge.mode === 'today' && '今天就是目標考試日，沉著應戰、發揮實力！'}
            {badge.mode === 'elapsed' && `已跨越目標日 ${Math.abs(badge.diffDays)} 天（D+${Math.abs(badge.diffDays)}），可用於考後複盤或下一階段備戰。`}
            {badge.mode === 'none' && '請設定目標日期以啟用 D-N / D+N 計數。'}
          </p>
        </div>

        <label className="flex flex-col gap-1 text-xs font-extrabold text-amber-950 shrink-0">
          <span>目標考試日期</span>
          <input
            type="date"
            value={examTargetDate || ''}
            onChange={(e) => setExamTargetDate(e.target.value)}
            className="min-h-[40px] rounded-xl border-2 border-amber-900/25 bg-white px-3 py-1.5 text-xs sm:text-sm font-bold text-stone-900 focus:border-amber-700 focus:outline-none"
          />
        </label>
      </section>

      {/* 新增讀書／練功行程 */}
      <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-amber-900/10 pb-3">
          <CalendarDays className="h-5 w-5 text-amber-800"/>
          <h2 className="text-base sm:text-lg font-black text-amber-950">
            新增讀書／模考行程
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <input
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            className="min-h-[40px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs sm:text-sm font-semibold focus:border-amber-700 focus:outline-none"
          />

          <select
            value={eventSubject}
            onChange={(e) => setEventSubject(e.target.value)}
            className="min-h-[40px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs sm:text-sm font-bold focus:border-amber-700 focus:outline-none"
          >
            {CORE_SUBJECTS.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={eventTitle}
            onChange={(e) => setEventTitle(e.target.value)}
            placeholder="例如：演武練功場 50 題、申論 1 題"
            className="min-h-[40px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs sm:text-sm focus:border-amber-700 focus:outline-none"
          />

          <button
            type="submit"
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-900 px-4 py-2 text-xs font-black text-amber-50 hover:bg-amber-950 cursor-pointer"
          >
            <Plus className="h-4 w-4"/>
            <span>加入行程</span>
          </button>
        </form>
      </section>

      {/* 行程清單 */}
      <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-3">
        <div className="text-xs font-extrabold text-amber-950">
          已排定行程（共 {sortedEvents.length} 筆）
        </div>

        {sortedEvents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-amber-900/20 bg-[#fffdf8] p-6 text-center text-xs text-stone-500">
            目前還沒有讀書行程，上方輸入日期與任務即可新增並自動同步至雲端。
          </div>
        ) : (
          <div className="space-y-2">
            {sortedEvents.map((ev) => (
              <div
                key={ev.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-amber-900/15 bg-[#fffdf8] px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => onToggleEvent(ev.id)}
                    className="text-amber-900 shrink-0 cursor-pointer"
                    aria-label="切換完成狀態"
                  >
                    {ev.done ? (
                      <CheckSquare className="h-4 w-4 text-emerald-700"/>
                    ) : (
                      <Square className="h-4 w-4 text-stone-500"/>
                    )}
                  </button>

                  <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-950 shrink-0">
                    {ev.date}
                  </span>

                  <span className="hidden sm:inline-block rounded-md border border-amber-900/15 bg-white px-2 py-0.5 text-[11px] font-bold text-stone-700 shrink-0">
                    {ev.subject}
                  </span>

                  <span
                    className={`text-xs sm:text-sm font-bold break-words ${
                      ev.done ? 'line-through text-stone-400' : 'text-stone-900'
                    }`}
                  >
                    {ev.title}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteEvent(ev.id)}
                  className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-700 shrink-0 cursor-pointer"
                  aria-label="刪除行程"
                >
                  <Trash2 className="h-4 w-4"/>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
