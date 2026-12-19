import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  Plus,
  CheckCircle2,
  Circle,
  Trash2,
  Clock,
  Tag,
  ChevronLeft,
  ChevronRight,
  Target,
} from 'lucide-react';
import { CORE_SUBJECTS } from '../utils/lawLibrary.js';
import ConfirmDialog from './ConfirmDialog.jsx';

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

function formatYmd(year, monthIndexZeroBased, day) {
  const y = String(year);
  const m = String(monthIndexZeroBased + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTodayYmd() {
  const now = new Date();
  return formatYmd(now.getFullYear(), now.getMonth(), now.getDate());
}

export default function CalendarScene({
  examTargetDate = '2027-11-13',
  setExamTargetDate,
  studyEvents = [],
  onAddEvent,
  onToggleEvent,
  onDeleteEvent,
}) {
  const todayYmd = useMemo(() => getTodayYmd(), []);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(() => todayYmd);
  const [selectedDayYmd, setSelectedDayYmd] = useState(() => todayYmd);
  const [subject, setSubject] = useState(
    CORE_SUBJECTS[0] || '土地法及相關稅法概要'
  );
  const [filterSubject, setFilterSubject] = useState('全部科目');
  const [onlySelectedDay, setOnlySelectedDay] = useState(false);
  const [pendingDeleteEvent, setPendingDeleteEvent] = useState(null);

  const [viewMonthDate, setViewMonthDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const examBadge = useMemo(
    () => computeExamDayBadge(examTargetDate),
    [examTargetDate]
  );

  const eventsByDate = useMemo(() => {
    const map = {};
    (Array.isArray(studyEvents) ? studyEvents : []).forEach((ev) => {
      const key = String(ev?.date || '').trim();
      if (!key) return;
      if (!map[key]) map[key] = [];
      map[key].push(ev);
    });
    return map;
  }, [studyEvents]);

  const calendarCells = useMemo(() => {
    const year = viewMonthDate.getFullYear();
    const month = viewMonthDate.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay(); // 0=日 ~ 6=六
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells = [];
    for (let i = 0; i < firstWeekday; i += 1) {
      cells.push({ type: 'empty', key: `empty-${year}-${month}-${i}` });
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const ymd = formatYmd(year, month, day);
      cells.push({
        type: 'day',
        key: ymd,
        day,
        ymd,
        events: eventsByDate[ymd] || [],
        isToday: ymd === todayYmd,
        isExamDay: Boolean(examTargetDate) && ymd === examTargetDate,
        isSelected: ymd === selectedDayYmd,
      });
    }

    while (cells.length % 7 !== 0) {
      const tailIdx = cells.length;
      cells.push({
        type: 'empty',
        key: `tail-${year}-${month}-${tailIdx}`,
      });
    }

    return cells;
  }, [viewMonthDate, eventsByDate, todayYmd, examTargetDate, selectedDayYmd]);

  const monthHeading = useMemo(() => {
    const y = viewMonthDate.getFullYear();
    const m = viewMonthDate.getMonth() + 1;
    return `${y} 年 ${m} 月`;
  }, [viewMonthDate]);

  const handleShiftMonth = (deltaMonths) => {
    setViewMonthDate(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + deltaMonths, 1)
    );
  };

  const handleJumpToTodayMonth = () => {
    const now = new Date();
    setViewMonthDate(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDayYmd(todayYmd);
    setDate(todayYmd);
  };

  const handleSelectCalendarDay = (ymd) => {
    setSelectedDayYmd(ymd);
    setDate(ymd);
  };

  const visibleEvents = useMemo(() => {
    const list = Array.isArray(studyEvents) ? [...studyEvents] : [];
    list.sort((a, b) => String(a?.date || '').localeCompare(String(b?.date || '')));
    return list.filter((ev) => {
      if (filterSubject !== '全部科目') {
        const evSubj = ev?.subject || '一般／跨科';
        if (evSubj !== filterSubject) return false;
      }
      if (onlySelectedDay && selectedDayYmd) {
        if (String(ev?.date || '') !== selectedDayYmd) return false;
      }
      return true;
    });
  }, [studyEvents, filterSubject, onlySelectedDay, selectedDayYmd]);

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle || typeof onAddEvent !== 'function') return;

    const targetDate = date || selectedDayYmd || examTargetDate;
    await onAddEvent({
      id: `ev-${Date.now()}`,
      title: cleanTitle,
      date: targetDate,
      subject: subject || CORE_SUBJECTS[0] || '土地法及相關稅法概要',
      done: false,
    });

    const parts = String(targetDate).split('-').map(Number);
    if (parts.length === 3 && parts.every(Number.isFinite)) {
      setViewMonthDate(new Date(parts[0], parts[1] - 1, 1));
      setSelectedDayYmd(targetDate);
    }
    setTitle('');
  };

  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];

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

        {/* 月曆檢視區塊 */}
        <div className="rounded-2xl border-2 border-amber-900/15 bg-[#fffdf8] p-3.5 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-amber-950">
                {monthHeading}
              </h2>
              {selectedDayYmd && (
                <span className="rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[11px] font-black text-amber-950">
                  已選日期：{selectedDayYmd}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleShiftMonth(-1)}
                aria-label="上個月"
                className="min-h-[34px] inline-flex items-center justify-center rounded-xl border border-amber-900/20 bg-white px-2.5 py-1 text-xs font-extrabold text-amber-950 hover:bg-amber-50 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="hidden sm:inline ml-0.5">上月</span>
              </button>

              <button
                type="button"
                onClick={handleJumpToTodayMonth}
                className="min-h-[34px] rounded-xl border border-amber-900/25 bg-amber-100/80 px-3 py-1 text-xs font-black text-amber-950 hover:bg-amber-200/80 cursor-pointer whitespace-nowrap"
              >
                今天
              </button>

              <button
                type="button"
                onClick={() => handleShiftMonth(1)}
                aria-label="下個月"
                className="min-h-[34px] inline-flex items-center justify-center rounded-xl border border-amber-900/20 bg-white px-2.5 py-1 text-xs font-extrabold text-amber-950 hover:bg-amber-50 cursor-pointer"
              >
                <span className="hidden sm:inline mr-0.5">下月</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* 星期標題 */}
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-black text-amber-900/80 pb-1">
            {weekdays.map((wd) => (
              <div key={wd} className="py-1">
                {wd}
              </div>
            ))}
          </div>

          {/* 日期格子 */}
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {calendarCells.map((cell) => {
              if (cell.type === 'empty') {
                return (
                  <div
                    key={cell.key}
                    className="min-h-[74px] sm:min-h-[96px] rounded-xl bg-stone-50/60 border border-stone-200/50"
                  />
                );
              }

              const dayEvents = cell.events || [];

              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => handleSelectCalendarDay(cell.ymd)}
                  className={`min-h-[74px] sm:min-h-[96px] rounded-xl border p-1.5 sm:p-2 text-left flex flex-col justify-between transition cursor-pointer ${
                    cell.isSelected
                      ? 'border-amber-800 bg-amber-100/60 ring-2 ring-amber-600/30'
                      : cell.isToday
                      ? 'border-amber-600 bg-amber-50/70'
                      : 'border-amber-900/10 bg-white hover:bg-amber-50/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 w-full">
                    <span
                      className={`inline-flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-full text-[11px] sm:text-xs font-black ${
                        cell.isToday
                          ? 'bg-amber-900 text-amber-50'
                          : 'text-stone-800'
                      }`}
                    >
                      {cell.day}
                    </span>

                    <div className="flex items-center gap-1">
                      {cell.isExamDay && (
                        <span
                          title="考試目標日"
                          className="inline-flex items-center gap-0.5 rounded-full bg-rose-100 border border-rose-300 px-1.5 py-0.2 text-[9px] font-black text-rose-900 whitespace-nowrap"
                        >
                          <Target className="h-2.5 w-2.5 shrink-0" />
                          <span className="hidden sm:inline">考期</span>
                        </span>
                      )}
                      {dayEvents.length > 0 && (
                        <span className="rounded-full bg-amber-200/80 px-1.5 py-0.2 text-[10px] font-black text-amber-950">
                          {dayEvents.length}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 當日行程摘要列 */}
                  <div className="mt-1 space-y-0.5 w-full overflow-hidden">
                    {dayEvents.slice(0, 2).map((ev) => (
                      <div
                        key={ev.id}
                        className={`truncate rounded px-1 py-0.5 text-[10px] font-bold leading-tight ${
                          ev.done
                            ? 'bg-emerald-100/80 text-emerald-900 line-through'
                            : 'bg-amber-100/90 text-amber-950'
                        }`}
                      >
                        {ev.subject ? `【${ev.subject.slice(0, 2)}】` : ''}
                        {ev.title}
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <div className="text-[10px] font-extrabold text-amber-800 px-0.5">
                        +{dayEvents.length - 2} 項行程
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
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
              onChange={(e) => {
                setDate(e.target.value);
                setSelectedDayYmd(e.target.value);
              }}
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

        {/* 保留完整排程清單＋科目與單日篩選 */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-black text-amber-950">
                排程清單（{visibleEvents.length} 筆）
              </span>
              {selectedDayYmd && (
                <button
                  type="button"
                  onClick={() => setOnlySelectedDay((prev) => !prev)}
                  className={`min-h-[30px] rounded-xl px-2.5 py-0.5 text-[11px] font-black transition cursor-pointer ${
                    onlySelectedDay
                      ? 'bg-amber-900 text-amber-50'
                      : 'bg-white border border-amber-900/20 text-amber-950 hover:bg-amber-50'
                  }`}
                >
                  {onlySelectedDay
                    ? `只看 ${selectedDayYmd}（點此顯示全部）`
                    : `篩選 ${selectedDayYmd}`}
                </button>
              )}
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
              目前尚無符合條件的排程，點選月曆日期或上方表單即可新增。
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
                      onClick={() => setPendingDeleteEvent(ev)}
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
      <ConfirmDialog
        open={!!pendingDeleteEvent}
        title="刪除這筆行程？"
        message={`「${pendingDeleteEvent?.title || ''}」（${pendingDeleteEvent?.date || ''}）刪除後無法復原。`}
        confirmText="確認刪除"
        cancelText="取消，保留行程"
        onCancel={() => setPendingDeleteEvent(null)}
        onConfirm={() => {
          onDeleteEvent?.(pendingDeleteEvent?.id);
          setPendingDeleteEvent(null);
        }}
      />
    </div>
  );
}
