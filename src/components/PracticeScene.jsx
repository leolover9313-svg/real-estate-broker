import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Swords,
  Play,
  RotateCcw,
  Timer,
  CheckCircle2,
  XCircle,
  ClipboardCheck,
  ListChecks,
} from 'lucide-react';
import { CORE_SUBJECTS, isCorrectOption } from '../utils/lawLibrary.js';
import * as questionBankModule from '../../data/questions/index.js';

function extractQuestionsFromModule(mod) {
  if (!mod || typeof mod !== 'object') return [];
  if (Array.isArray(mod.QUESTION_BANK)) return mod.QUESTION_BANK;
  if (Array.isArray(mod.QUESTIONS)) return mod.QUESTIONS;
  if (Array.isArray(mod.ALL_QUESTIONS)) return mod.ALL_QUESTIONS;
  if (Array.isArray(mod.default)) return mod.default;
  if (mod.default && typeof mod.default === 'object') {
    if (Array.isArray(mod.default.QUESTION_BANK)) return mod.default.QUESTION_BANK;
    if (Array.isArray(mod.default.QUESTIONS)) return mod.default.QUESTIONS;
    if (Array.isArray(mod.default.ALL_QUESTIONS)) return mod.default.ALL_QUESTIONS;
  }
  const merged = [];
  for (const val of Object.values(mod)) {
    if (Array.isArray(val) && val.length > 0 && val[0]?.question) {
      merged.push(...val);
    }
  }
  return merged;
}

const BUNDLED_QUESTION_BANK = extractQuestionsFromModule(questionBankModule);

if (
  typeof window !== 'undefined' &&
  BUNDLED_QUESTION_BANK.length > 0 &&
  (!Array.isArray(window.__QBRO_QUESTION_BANK__) ||
    window.__QBRO_QUESTION_BANK__.length === 0)
) {
  window.__QBRO_QUESTION_BANK__ = BUNDLED_QUESTION_BANK;
}

function normalizeSubjectLabel(rawSubject) {
  const s = String(rawSubject || '').trim();
  if (!s) return '';
  if (s.includes('土地') || s.includes('稅')) return '土地法及相關稅法概要';
  if (s.includes('民法')) return '民法概要';
  if (s.includes('經紀')) return '不動產經紀相關法規概要';
  if (s.includes('估價')) return '不動產估價概要';
  return s;
}

function formatElapsed(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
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
  const [isTiming, setIsTiming] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [selectedYear, setSelectedYear] = useState('全部年度');
  const [submitted, setSubmitted] = useState(false);
  const questionCardRefs = useRef({});

  useEffect(() => {
    if (!isTiming) return undefined;
    const id = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [isTiming]);

  const questionBank = useMemo(() => {
    if (BUNDLED_QUESTION_BANK.length > 0) return BUNDLED_QUESTION_BANK;
    if (
      typeof window !== 'undefined' &&
      Array.isArray(window.__QBRO_QUESTION_BANK__)
    ) {
      return window.__QBRO_QUESTION_BANK__;
    }
    return [];
  }, []);

  const yearOptions = useMemo(() => {
    const set = new Set(['全部年度']);
    questionBank.forEach((q) => {
      if (q && q.year !== undefined && q.year !== null && String(q.year).trim()) {
        set.add(String(q.year).trim());
      }
    });
    return Array.from(set);
  }, [questionBank]);

  const filteredQuestions = useMemo(() => {
    const targetSubj = normalizeSubjectLabel(selectedSubject);
    return questionBank.filter((q) => {
      if (!q) return false;
      const qSubj = normalizeSubjectLabel(q.subject);
      if (targetSubj && qSubj && qSubj !== targetSubj) {
        return false;
      }
      if (
        selectedYear !== '全部年度' &&
        String(q.year ?? '').trim() !== selectedYear
      ) {
        return false;
      }
      if (onlyWrongMode && !wrongRecords?.[q.id]) {
        return false;
      }
      return true;
    });
  }, [questionBank, selectedSubject, selectedYear, onlyWrongMode, wrongRecords]);

  const totalCount = filteredQuestions.length;

  const answeredCount = useMemo(() => {
    return filteredQuestions.reduce((acc, q, idx) => {
      const key = q?.id ?? idx;
      return selectedAnswers?.[key] !== undefined ? acc + 1 : acc;
    }, 0);
  }, [filteredQuestions, selectedAnswers]);

  const hasAnyAnswer = answeredCount > 0;

  const resetSessionState = () => {
    setIsTiming(false);
    setElapsedSeconds(0);
    setSubmitted(false);
    if (typeof onClearAnswers === 'function') {
      onClearAnswers();
    }
  };

  const handleRequestSubjectChange = (nextSubject) => {
    if (nextSubject === selectedSubject) return;
    if (hasAnyAnswer) {
      const ok = window.confirm(
        '目前已有作答紀錄，切換考科會清除作答與計時，確定切換？'
      );
      if (!ok) return;
    }
    setSelectedSubject(nextSubject);
    resetSessionState();
  };

  const handleRequestYearChange = (nextYear) => {
    if (nextYear === selectedYear) return;
    if (hasAnyAnswer) {
      const ok = window.confirm(
        '目前已有作答紀錄，切換年度會清除作答與計時，確定切換？'
      );
      if (!ok) return;
    }
    setSelectedYear(nextYear);
    resetSessionState();
  };

  const handleJumpToFirstUnanswered = () => {
    const firstIdx = filteredQuestions.findIndex((q, idx) => {
      const key = q?.id ?? idx;
      return selectedAnswers?.[key] === undefined;
    });
    if (firstIdx < 0) return;
    const targetKey = filteredQuestions[firstIdx]?.id ?? firstIdx;
    const el = questionCardRefs.current[targetKey];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleSubmitOrRestart = () => {
    if (submitted) {
      resetSessionState();
      return;
    }
    const unanswered = Math.max(0, totalCount - answeredCount);
    if (unanswered > 0) {
      const ok = window.confirm(`還有 ${unanswered} 題未答，確定交卷？`);
      if (!ok) return;
    }
    setIsTiming(false);
    setSubmitted(true);
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-amber-900/10 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <Swords className="h-5 w-5 text-amber-800 shrink-0" />
            <h1 className="text-base sm:text-xl font-black text-amber-950 truncate">
              演武練功場．實戰題庫演練
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleJumpToFirstUnanswered}
              title="點擊跳轉至第一題未作答"
              className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-amber-900/25 bg-amber-100/80 px-3 py-1.5 text-xs font-black text-amber-950 hover:bg-amber-200/80 cursor-pointer whitespace-nowrap"
            >
              <ListChecks className="h-3.5 w-3.5 text-amber-800 shrink-0" />
              <span>
                已答 {answeredCount}/{totalCount}
              </span>
            </button>

            <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-900/20 bg-amber-50 px-3 py-1.5 text-xs font-black text-amber-950 whitespace-nowrap">
              <Timer className="h-3.5 w-3.5 text-amber-800 shrink-0" />
              <span>計時：{formatElapsed(elapsedSeconds)}</span>
            </span>

            {!submitted && (
              <>
                {!isTiming ? (
                  <button
                    type="button"
                    onClick={() => setIsTiming(true)}
                    className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-amber-900 px-3.5 py-1.5 text-xs font-black text-amber-50 hover:bg-amber-950 cursor-pointer whitespace-nowrap"
                  >
                    <Play className="h-3.5 w-3.5 shrink-0" />
                    <span>開始作答</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsTiming(false)}
                    className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-amber-900/25 bg-white px-3 py-1.5 text-xs font-extrabold text-amber-950 hover:bg-amber-50 cursor-pointer whitespace-nowrap"
                  >
                    <span>暫停計時</span>
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              onClick={handleSubmitOrRestart}
              className={`min-h-[36px] inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs font-black cursor-pointer whitespace-nowrap ${
                submitted
                  ? 'bg-emerald-800 text-emerald-50 hover:bg-emerald-900'
                  : 'bg-amber-800 text-amber-50 hover:bg-amber-900'
              }`}
            >
              {submitted ? (
                <>
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                  <span>再練一輪</span>
                </>
              ) : (
                <>
                  <ClipboardCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>交卷</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                if (hasAnyAnswer && !submitted) {
                  const ok = window.confirm(
                    '確定要清除目前作答紀錄與計時嗎？'
                  );
                  if (!ok) return;
                }
                resetSessionState();
              }}
              className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-100 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              <span>重設</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {CORE_SUBJECTS.map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => handleRequestSubjectChange(subj)}
                className={`min-h-[34px] rounded-xl px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                  selectedSubject === subj
                    ? 'bg-amber-900 text-amber-50'
                    : 'bg-[#fffaf0] text-stone-800 border border-amber-900/15 hover:bg-amber-100/70'
                }`}
              >
                {subj}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedYear}
              onChange={(e) => handleRequestYearChange(e.target.value)}
              aria-label="選擇年度"
              className="min-h-[34px] rounded-xl border border-amber-900/20 bg-white px-3 py-1 text-xs font-extrabold text-amber-950 focus:border-amber-700 focus:outline-none"
            >
              {yearOptions.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setOnlyWrongMode((prev) => !prev)}
              className={`min-h-[34px] rounded-xl px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                onlyWrongMode
                  ? 'bg-orange-700 text-white'
                  : 'bg-orange-50 text-orange-900 border border-orange-300 hover:bg-orange-100'
              }`}
            >
              {onlyWrongMode ? '僅顯示錯題（已開啟）' : '僅顯示錯題'}
            </button>
          </div>
        </div>

        {submitted && (
          <div className="rounded-2xl border-2 border-emerald-700/25 bg-emerald-50/80 p-3.5 text-xs sm:text-sm font-black text-emerald-950">
            已完成本輪作答（已答 {answeredCount}/{totalCount} 題，耗時{' '}
            {formatElapsed(elapsedSeconds)}）。如需重新演練，請點上方「再練一輪」。
          </div>
        )}

        {filteredQuestions.length === 0 ? (
          <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf8] p-6 text-center text-xs text-stone-600">
            目前篩選條件下無題目，可切換考科、年度或關閉「僅顯示錯題」。
          </div>
        ) : (
          <div className="space-y-4">
            {filteredQuestions.map((q, idx) => {
              const qKey = q?.id ?? idx;
              const chosenIdx = selectedAnswers?.[qKey];
              const hasAnswered = chosenIdx !== undefined;
              const isRight = hasAnswered && isCorrectOption(q, chosenIdx);

              return (
                <article
                  key={qKey}
                  ref={(node) => {
                    questionCardRefs.current[qKey] = node;
                  }}
                  className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-4 space-y-3"
                >
                  <div className="text-xs font-black text-amber-900">
                    第 {idx + 1} 題 {q.year ? `｜ ${q.year}` : ''}
                  </div>
                  <div className="text-sm font-bold text-stone-900 leading-relaxed">
                    {q.question}
                  </div>
                  <div className="space-y-1.5">
                    {(q.options || []).map((opt, optIdx) => {
                      const optionLabel = String.fromCharCode(65 + optIdx);
                      const isChosen = chosenIdx === optIdx;
                      const isAns = isCorrectOption(q, optIdx);
                      let btnStyle =
                        'border-stone-200 bg-white text-stone-800 hover:bg-amber-50';
                      if (hasAnswered) {
                        if (isAns) {
                          btnStyle =
                            'border-emerald-600 bg-emerald-50 text-emerald-950 font-black';
                        } else if (isChosen) {
                          btnStyle =
                            'border-rose-500 bg-rose-50 text-rose-950 font-bold';
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={submitted}
                          onClick={() => {
                            if (submitted) return;
                            if (typeof onSelectOption === 'function') {
                              onSelectOption({ ...q, id: qKey }, optIdx);
                            }
                          }}
                          className={`w-full text-left rounded-xl border-2 px-3.5 py-2.5 text-xs sm:text-sm transition flex items-start justify-between gap-2 ${
                            submitted ? 'cursor-not-allowed' : 'cursor-pointer'
                          } ${btnStyle}`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[11px] font-black mt-0.5">
                              {optionLabel}
                            </span>
                            <span className="leading-relaxed">{opt}</span>
                          </div>
                          {hasAnswered && isAns && (
                            <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                          )}
                          {hasAnswered && isChosen && !isAns && (
                            <XCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {hasAnswered && (
                    <div
                      className={`text-xs font-extrabold ${
                        isRight ? 'text-emerald-800' : 'text-rose-800'
                      }`}
                    >
                      {isRight
                        ? '答對了！'
                        : '答錯了，已記錄至雪恥試煉場。'}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
