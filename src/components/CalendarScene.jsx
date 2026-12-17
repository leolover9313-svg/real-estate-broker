import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  Plus,
  CheckCircle2,
  Circle,
  Trash2,
  Clock,
  Tag,
} from 'lucide-react';
import { CORE_SUBJECTS } from '../utils/lawLibrary.js';

export function computeExamDayBadge(targetDateStr) {
  if (!targetDateStr) {
    return { label: '未設考期', diffDays: null, isPast: false };
  }
  const parts = String(targetDateStr).split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return { label: '考期未定', diffDays: null, isPast: false };
  }

  const now = new Date();
  const todayMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );
  const targetMidnight = new Date(parts[0], parts[1] - 1, parts[2]);
  const msPerDay = 24 * 60 * 60 * 1000;
  const diffDays = Math.round(
    (targetMidnight.getTime() - todayMidnight.getTime()) / msPerDay
  );

  if (diffDays > 0) {
    return { label: `D-${diffDays}`, diffDays, isPast: false };
  }
  if (diffDays === 0) {
    return { label: 'D-DAY', diffDays: 0, isPast: false };
  }
  return {
    label: `D+${Math.abs(diffDays)}`,
    diffDays,
    isPast: true,
  };
}

export default function CalendarScene({
  examTargetDate = '2027-11-13',
  setExamTargetDate,
  studyEvents = [],
  onAddEvent,
  onToggleEvent,
  onDeleteEvent,
}) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  });
  const [subject, setSubject] = useState(
    CORE_SUBJECTS[0] || '土地法及相關稅法概要'
  );
  const [filterSubject, setFilterSubject] = useState('全部科目');

  const examBadge = useMemo(
    () => computeExamDayBadge(examTargetDate),
    [examTargetDate]
  );

  const visibleEvents = useMemo(() => {
    const list = Array.isArray(studyEvents) ? [...studyEvents] : [];
    list.sort((a, b) => String(a?.date || '').localeCompare(String(b?.date || '')));
    if (filterSubject === '全部科目') return list;
    return list.filter((ev) => (ev?.subject || '一般／跨科') === filterSubject);
  }, [studyEvents, filterSubject]);

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle || typeof onAddEvent !== 'function') return;

    await onAddEvent({
      id: `ev-${Date.now()}`,
      title: cleanTitle,
      date: date || examTargetDate,
      subject: subject || CORE_SUBJECTS[0] || '土地法及相關稅法概要',
      done: false,
    });
    setTitle('');
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/10 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <CalendarDays className="h-5 w-5 text-amber-800 shrink-0" />
            <h1 className="text-base sm:text-xl font-black text-amber-950 truncate">
              武林戰報曆．考期倒數與讀書排程
            </h1>
          </div>

          <span className="rounded-full bg-amber-900 px-3.5 py-1 text-xs font-black text-amber-50 whitespace-nowrap">
            {examBadge.label}
          </span>
        </div>

        {/* 考試目標日設定 + 考選部公告提醒 */}
        <div className="rounded-2xl border border-amber-900/20 bg-[#fffaf0] p-4 space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <label
              htmlFor="exam-target-date"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black text-amber-950 shrink-0"
            >
              <Clock className="h-4 w-4 text-amber-800 shrink-0" />
              <span>考試目標日：</span>
            </label>
            <input
              id="exam-target-date"
              type="date"
              value={examTargetDate}
              onChange={(e) => setExamTargetDate?.(e.target.value)}
              className="min-h-[38px] rounded-xl border border-amber-900/25 bg-white px-3 py-1.5 text-xs sm:text-sm font-bold text-stone-900 focus:border-amber-700 focus:outline-none"
            />
            <span className="text-xs font-bold text-amber-900/85">
              預估日期，以考選部公告為準
            </span>
          </div>
        </div>

        {/* 新增讀書／練功行程表單 */}
        <form
          onSubmit={handleCreateEvent}
          className="rounded-2xl border border-amber-900/15 bg-[#fffdf8] p-4 space-y-3"
        >
          <div className="text-xs font-black text-amber-950">新增備考行程</div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-label="行程日期"
              className="min-h-[40px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs sm:text-sm font-bold text-stone-900 focus:border-amber-700 focus:outline-none"
            />

            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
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
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="輸入行程內容（例如：土增稅重購退稅演練）"
              className="sm:col-span-2 min-h-[40px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs sm:text-sm focus:border-amber-700 focus:outline-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-amber-900 px-4 py-2 text-xs font-black text-amber-50 hover:bg-amber-950 cursor-pointer"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>新增行程</span>
            </button>
          </div>
        </form>

        {/* 科目篩選與行程列 */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-black text-amber-950">
              已排定行程（{visibleEvents.length} 筆）
            </div>
            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              aria-label="篩選科目"
              className="min-h-[34px] rounded-xl border border-amber-900/20 bg-white px-3 py-1 text-xs font-extrabold text-amber-950 focus:border-amber-700 focus:outline-none"
            >
              <option value="全部科目">全部科目</option>
              {CORE_SUBJECTS.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
              <option value="一般／跨科">一般／跨科</option>
            </select>
          </div>

          {visibleEvents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-amber-900/20 bg-[#fffdf8] p-6 text-center text-xs text-stone-500">
              目前尚無排定行程，上方輸入日期、科目與內容即可新增。
            </div>
          ) : (
            <div className="space-y-2">
              {visibleEvents.map((ev) => {
                const eventSubject = ev?.subject || '一般／跨科';
                const isDone = Boolean(ev?.done);

                return (
                  <div
                    key={ev.id}
                    className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 transition ${
                      isDone
                        ? 'border-emerald-300/70 bg-emerald-50/50'
                        : 'border-amber-900/15 bg-[#fffdf9]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onToggleEvent?.(ev.id)}
                        aria-label={isDone ? '標記為未完成' : '標記為已完成'}
                        className="mt-0.5 text-amber-800 hover:text-amber-950 shrink-0 cursor-pointer"
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                        ) : (
                          <Circle className="h-5 w-5 text-amber-700" />
                        )}
                      </button>

                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                          <span className="rounded-md bg-stone-100 px-2 py-0.5 text-stone-700 font-mono">
                            {ev.date || '未定日期'}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-amber-950 font-black">
                            <Tag className="h-3 w-3 text-amber-800 shrink-0" />
                            <span>{eventSubject}</span>
                          </span>
                        </div>

                        <div
                          className={`text-sm font-bold leading-snug break-words ${
                            isDone
                              ? 'line-through text-stone-400'
                              : 'text-stone-900'
                          }`}
                        >
                          {ev.title}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteEvent?.(ev.id)}
                      aria-label="刪除行程"
                      className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-700 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
