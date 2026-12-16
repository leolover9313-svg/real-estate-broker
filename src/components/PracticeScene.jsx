import React, { useMemo, useState, useEffect } from 'react';
import {
  Swords,
  Timer,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Shuffle,
  SlidersHorizontal,
} from 'lucide-react';
import { PRACTICE_QUESTIONS } from '../../data/questions/index.js';
import { CORE_SUBJECTS, isCorrectOption } from '../utils/lawLibrary.js';

function formatElapsedTime(totalSeconds) {
  const sec = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const remSec = sec % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(remSec).padStart(2, '0');
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export default function PracticeScene({
  selectedSubject,
  setSelectedSubject,
  onlyWrongMode,
  setOnlyWrongMode,
  selectedAnswers,
  onClearAnswers,
  wrongRecords,
  onSelectOption,
}) {
  const [selectedYear, setSelectedYear] = useState('全部年份');
  const [questionCountMode, setQuestionCountMode] = useState('25'); // '10' | '25' | '50' | 'custom'
  const [customCountInput, setCustomCountInput] = useState('15');
  const [shuffleSeed, setShuffleSeed] = useState(0);

  // 隨捲動懸浮計時器狀態
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(true);
  const [submittedScore, setSubmittedScore] = useState(null);

  useEffect(() => {
    if (!timerRunning) return undefined;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning]);

  const subjectQuestions = useMemo(() => {
    return PRACTICE_QUESTIONS.filter((q) => {
      if (selectedSubject && q.subject !== selectedSubject) return false;
      if (onlyWrongMode && !wrongRecords?.[q.id]) return false;
      return true;
    });
  }, [selectedSubject, onlyWrongMode, wrongRecords]);

  const availableYears = useMemo(() => {
    const yrs = Array.from(
      new Set(subjectQuestions.map((q) => q.year).filter(Boolean))
    );
    yrs.sort((a, b) => {
      const na = parseInt(String(a).replace(/\D/g, ''), 10) || 0;
      const nb = parseInt(String(b).replace(/\D/g, ''), 10) || 0;
      return nb - na;
    });
    return ['全部年份', ...yrs];
  }, [subjectQuestions]);

  const filteredPool = useMemo(() => {
    if (selectedYear === '全部年份') return subjectQuestions;
    return subjectQuestions.filter((q) => q.year === selectedYear);
  }, [subjectQuestions, selectedYear]);

  const targetQuestionCount = useMemo(() => {
    if (questionCountMode === 'custom') {
      const parsed = parseInt(String(customCountInput || '').replace(/\D/g, ''), 10);
      if (!Number.isFinite(parsed) || parsed < 1) return 1;
      return Math.min(parsed, filteredPool.length || parsed);
    }
    const preset = parseInt(questionCountMode, 10) || 25;
    return Math.min(preset, filteredPool.length || preset);
  }, [questionCountMode, customCountInput, filteredPool.length]);

  const activeQuestions = useMemo(() => {
    if (filteredPool.length === 0) return [];
    const copy = [...filteredPool];
    if (shuffleSeed > 0) {
      let seed = shuffleSeed * 9301 + 49297;
      const rand = () => {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
      };
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rand() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
    }
    return copy.slice(0, targetQuestionCount);
  }, [filteredPool, targetQuestionCount, shuffleSeed]);

  const answeredCount = useMemo(() => {
    return activeQuestions.filter(
      (q) => selectedAnswers[q.id] !== undefined && selectedAnswers[q.id] !== null
    ).length;
  }, [activeQuestions, selectedAnswers]);

  const correctCount = useMemo(() => {
    return activeQuestions.filter((q) => {
      const chosen = selectedAnswers[q.id];
      return chosen !== undefined && chosen !== null && isCorrectOption(q, chosen);
    }).length;
  }, [activeQuestions, selectedAnswers]);

  const handleGradeExam = () => {
    const total = activeQuestions.length || 1;
    const score = Math.round((correctCount / total) * 100);
    setTimerRunning(false);
    setSubmittedScore({
      score,
      correctCount,
      total: activeQuestions.length,
      secondsUsed: elapsedSeconds,
    });
  };

  const handleResetTimer = () => {
    setElapsedSeconds(0);
    setTimerRunning(true);
    setSubmittedScore(null);
  };

  return (
    <div className="relative space-y-4">
      {/* 隨螢幕捲動懸浮計時器 */}
      <div className="sticky top-[116px] sm:top-[124px] z-30 flex justify-end pointer-events-none">
        <div className="pointer-events-auto inline-flex flex-wrap items-center gap-2 rounded-2xl border-2 border-amber-900/35 bg-[#fffaf0]/95 px-3.5 py-2 shadow-lg backdrop-blur">
          <div className="flex items-center gap-1.5 text-amber-950">
            <Timer className={`h-4 w-4 text-rose-700 ${timerRunning ? 'animate-pulse' : ''}`} />
            <span className="text-[11px] font-extrabold text-amber-900">作答計時</span>
            <span className="font-mono text-sm sm:text-base font-black text-rose-800">
              {formatElapsedTime(elapsedSeconds)}
            </span>
          </div>

          <div className="h-4 w-px bg-amber-900/15" />

          <button
            type="button"
            onClick={() => setTimerRunning((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-1 text-[11px] font-extrabold text-amber-950 hover:bg-amber-200 cursor-pointer"
          >
            {timerRunning ? (
              <>
                <Pause className="h-3 w-3" />
                <span>暫停</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3" />
                <span>繼續</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleResetTimer}
            title="重設計時器"
            className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2 py-1 text-[11px] font-bold text-stone-700 hover:bg-stone-200 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>歸零</span>
          </button>

          <span className="hidden md:inline-block text-[11px] font-bold text-stone-600">
            進度 {answeredCount}/{activeQuestions.length}
          </span>
        </div>
      </div>

      {/* 演武練功場設定面板 */}
      <section className="rounded-2xl border-2 border-amber-900/20 bg-white p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/10 pb-3">
          <div className="flex items-center gap-2">
            <Swords className="h-5 w-5 text-amber-800" />
            <h1 className="text-base sm:text-lg font-black text-amber-950">
              演武練功場．歷屆選擇題實戰演練
            </h1>
          </div>
          <span className="text-xs font-bold text-stone-500">
            本組共 {activeQuestions.length} 題（符合篩選 {filteredPool.length} 題）
          </span>
        </div>

        {/* 1. 四大專業考科 */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-extrabold text-amber-900">1. 選擇專業考科</div>
          <div className="grid gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {CORE_SUBJECTS.map((subj) => {
              const active = selectedSubject === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => {
                    setSelectedSubject(subj);
                    setSelectedYear('全部年份');
                    setSubmittedScore(null);
                  }}
                  className={`rounded-xl border-2 px-3 py-2 text-left text-xs font-black transition cursor-pointer ${
                    active
                      ? 'border-amber-900 bg-amber-900 text-amber-50 shadow-sm'
                      : 'border-amber-900/15 bg-[#fffcf5] text-stone-900 hover:border-amber-700 hover:bg-amber-50'
                  }`}
                >
                  {subj}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. 考試年份 */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-extrabold text-amber-900">2. 選擇考試年份</div>
          <div className="flex flex-wrap gap-1.5">
            {availableYears.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => {
                  setSelectedYear(yr);
                  setSubmittedScore(null);
                }}
                className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                  selectedYear === yr
                    ? 'bg-amber-800 text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                {yr}
              </button>
            ))}
          </div>
        </div>

        {/* 3. 作答題數（10、25、50 + 自訂任意題數） */}
        <div className="space-y-2">
          <div className="text-[11px] font-extrabold text-amber-900">
            3. 選擇作答題數（支援自訂任意題數）
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: '10', label: '10 題' },
              { key: '25', label: '25 題' },
              { key: '50', label: '50 題' },
              { key: 'custom', label: '自訂題數' },
            ].map((opt) => {
              const active = questionCountMode === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    setQuestionCountMode(opt.key);
                    setSubmittedScore(null);
                  }}
                  className={`min-h-[36px] inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                    active
                      ? 'bg-amber-900 text-amber-50 shadow-sm'
                      : 'border border-amber-900/20 bg-amber-50 text-amber-950 hover:bg-amber-100'
                  }`}
                >
                  {opt.key === 'custom' && <SlidersHorizontal className="h-3.5 w-3.5" />}
                  <span>{opt.label}</span>
                </button>
              );
            })}

            {questionCountMode === 'custom' && (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-700/40 bg-[#fffaf0] px-2.5 py-1">
                <span className="text-xs font-bold text-amber-950">題數：</span>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, filteredPool.length)}
                  value={customCountInput}
                  onChange={(e) => {
                    setCustomCountInput(e.target.value);
                    setSubmittedScore(null);
                  }}
                  className="w-20 rounded-lg border border-amber-900/25 bg-white px-2 py-1 text-xs font-black text-amber-950 focus:border-amber-700 focus:outline-none"
                />
                <span className="text-[11px] text-stone-500">
                  （上限 {filteredPool.length} 題）
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 操作列 */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-amber-900/10">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShuffleSeed((s) => s + 1);
                setSubmittedScore(null);
              }}
              className="min-h-[38px] inline-flex items-center gap-1 rounded-xl border border-amber-900/25 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-950 hover:bg-amber-100 cursor-pointer"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>重新洗牌抽題</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setOnlyWrongMode((prev) => !prev);
                setSubmittedScore(null);
              }}
              className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                onlyWrongMode
                  ? 'border-rose-700 bg-rose-700 text-white'
                  : 'border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100'
              }`}
            >
              {onlyWrongMode ? '僅看錯題：已開啟' : '僅看錯題'}
            </button>

            <button
              type="button"
              onClick={() => {
                onClearAnswers();
                setSubmittedScore(null);
              }}
              className="min-h-[38px] rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-100 cursor-pointer"
            >
              清除作答紀錄
            </button>
          </div>

          <button
            type="button"
            onClick={handleGradeExam}
            className="min-h-[38px] rounded-xl bg-amber-900 px-4 py-1.5 text-xs font-extrabold text-amber-50 shadow hover:bg-amber-950 cursor-pointer"
          >
            交卷結算成績（100分制）
          </button>
        </div>

        {submittedScore && (
          <div className="rounded-2xl border-2 border-amber-700/40 bg-gradient-to-r from-amber-100/90 to-yellow-50 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-extrabold text-amber-900">
                演武成績結算
              </div>
              <div className="text-xl font-black text-amber-950">
                {submittedScore.score} 分（答對 {submittedScore.correctCount} / {submittedScore.total} 題）
              </div>
            </div>
            <div className="text-xs font-bold text-stone-700">
              本場耗時：{formatElapsedTime(submittedScore.secondsUsed)}
            </div>
          </div>
        )}
      </section>

      {/* 題目列表 */}
      {activeQuestions.length === 0 ? (
        <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-8 text-center text-xs text-stone-600">
          目前篩選條件下沒有符合的題目。
        </div>
      ) : (
        <div className="space-y-3">
          {activeQuestions.map((q, idx) => {
            const chosen = selectedAnswers[q.id];
            const hasAnswered = chosen !== undefined && chosen !== null;
            const correct = hasAnswered && isCorrectOption(q, chosen);

            return (
              <div
                key={q.id}
                className="rounded-2xl border-2 border-amber-900/15 bg-white p-4 sm:p-5 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-amber-900">
                  <span>
                    第 {idx + 1} 題 • {q.year || '歷屆'} • {q.subject}
                  </span>
                  {hasAnswered && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                        correct
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-rose-100 text-rose-900'
                      }`}
                    >
                      {correct ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>答對</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3.5 w-3.5" />
                          <span>答錯</span>
                        </>
                      )}
                    </span>
                  )}
                </div>

                <div className="text-sm font-extrabold text-stone-950 leading-relaxed">
                  {q.question}
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {(q.options || []).map((opt, optIdx) => {
                    const isSelected = chosen === optIdx;
                    const isRightOpt = isCorrectOption(q, optIdx);

                    let btnStyle =
                      'border-stone-200 bg-[#fffdf8] text-stone-800 hover:border-amber-600 hover:bg-amber-50/70';
                    if (hasAnswered) {
                      if (isRightOpt) {
                        btnStyle =
                          'border-emerald-600 bg-emerald-50 text-emerald-950 font-extrabold';
                      } else if (isSelected) {
                        btnStyle =
                          'border-rose-600 bg-rose-50 text-rose-950 font-extrabold';
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => onSelectOption(q, optIdx)}
                        className={`rounded-xl border-2 px-3.5 py-2.5 text-left text-xs leading-relaxed transition cursor-pointer ${btnStyle}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {hasAnswered && q.explanation && (
                  <div className="rounded-xl border border-amber-900/15 bg-[#fffaf0] p-3 text-xs leading-relaxed text-stone-700">
                    <span className="font-black text-amber-950">解析：</span>
                    {q.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
