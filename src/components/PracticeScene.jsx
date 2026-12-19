import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Swords,
  RotateCcw,
  Timer,
  CheckCircle2,
  XCircle,
  ClipboardCheck,
  ListChecks,
  Award,
  Flame,
} from 'lucide-react';
import { CORE_SUBJECTS, isCorrectOption } from '../utils/lawLibrary.js';
import * as questionBankModule from '../../data/questions/index.js';
import ConfirmDialog from './ConfirmDialog.jsx';
import Mascot from './Mascot.jsx';
import { playCorrect, playWrong } from '../utils/audio.js';
import { getQuestionChapterInfo } from '../utils/questionChapter.js';

const QUESTION_COUNT_OPTIONS = [10, 25, 50];
const FIRST_QUESTION_READ_BONUS_SECONDS = 10;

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
  const safeSec = Math.max(0, Math.round(Number(sec) || 0));
  const m = String(Math.floor(safeSec / 60)).padStart(2, '0');
  const s = String(safeSec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function pickFixedCountQuestions(pool, count, seed) {
  if (!Array.isArray(pool) || pool.length === 0) return [];
  const limit = Math.min(count, pool.length);
  const indexed = pool.map((q, idx) => ({ q, idx }));

  const step = pool.length > 1 ? 7 : 1;
  const startOffset = (((seed * 13) % pool.length) + pool.length) % pool.length;
  const picked = [];
  const used = new Set();

  for (let i = 0; i < pool.length && picked.length < limit; i += 1) {
    const pos = (startOffset + i * step) % pool.length;
    if (!used.has(pos)) {
      used.add(pos);
      picked.push(indexed[pos].q);
    }
  }

  return picked;
}

function getWuxiaRankByAccuracy(accuracyPercent) {
  if (accuracyPercent >= 90) {
    return {
      title: '宗師登峰',
      quote: '此等功力，已可開宗立派',
      badgeClass: 'bg-amber-900 text-amber-50 border-amber-950',
      panelClass:
        'border-amber-600/50 bg-gradient-to-br from-amber-50 via-[#fffdf7] to-yellow-100/70',
      titleClass: 'text-amber-950',
    };
  }
  if (accuracyPercent >= 75) {
    return {
      title: '一流高手',
      quote: '江湖已有你的名號',
      badgeClass: 'bg-emerald-800 text-emerald-50 border-emerald-950',
      panelClass:
        'border-emerald-600/40 bg-gradient-to-br from-emerald-50 via-[#fffdf9] to-teal-50/70',
      titleClass: 'text-emerald-950',
    };
  }
  if (accuracyPercent >= 60) {
    return {
      title: '江湖俠客',
      quote: '及格邊緣，仍需苦練',
      badgeClass: 'bg-sky-800 text-sky-50 border-sky-950',
      panelClass:
        'border-sky-600/40 bg-gradient-to-br from-sky-50 via-[#fffdf9] to-amber-50/50',
      titleClass: 'text-sky-950',
    };
  }
  if (accuracyPercent >= 40) {
    return {
      title: '初入江湖',
      quote: '招式未熟，回去扎馬步',
      badgeClass: 'bg-orange-700 text-orange-50 border-orange-900',
      panelClass:
        'border-orange-500/40 bg-gradient-to-br from-orange-50 via-[#fffdf9] to-amber-50/50',
      titleClass: 'text-orange-950',
    };
  }
  return {
    title: '菜鳥本鳥',
    quote: '夫子搖頭，雪恥場見',
    badgeClass: 'bg-rose-800 text-rose-50 border-rose-950',
    panelClass:
      'border-rose-500/40 bg-gradient-to-br from-rose-50 via-[#fffdf9] to-orange-50/50',
    titleClass: 'text-rose-950',
  };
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
  onComplete25QuizScore,
  onGoWrongBook,
}) {
  const [questionCount, setQuestionCount] = useState(10);
  const [drawSeed, setDrawSeed] = useState(0);
  const [hasFirstAnswerStarted, setHasFirstAnswerStarted] = useState(false);
  const [activeSeconds, setActiveSeconds] = useState(0);
  const [selectedYear, setSelectedYear] = useState('全部年度');
  const [submitted, setSubmitted] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState(null); // { message, action }
  const questionCardRefs = useRef({});

  useEffect(() => {
    if (!hasFirstAnswerStarted || submitted) return undefined;
    const id = setInterval(() => {
      setActiveSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [hasFirstAnswerStarted, submitted]);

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

  const candidatePool = useMemo(() => {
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

  const filteredQuestions = useMemo(() => {
    return pickFixedCountQuestions(candidatePool, questionCount, drawSeed);
  }, [candidatePool, questionCount, drawSeed]);

  const totalCount = filteredQuestions.length;

  const summaryStats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    let wrong = 0;

    filteredQuestions.forEach((q, idx) => {
      const key = q?.id ?? idx;
      const chosen = selectedAnswers?.[key];
      if (chosen !== undefined) {
        answered += 1;
        if (isCorrectOption(q, chosen)) {
          correct += 1;
        } else {
          wrong += 1;
        }
      }
    });

    const unanswered = Math.max(0, totalCount - answered);
    const score =
      totalCount > 0 ? Math.round((correct / totalCount) * 1000) / 10 : 0;
    const accuracy =
      totalCount > 0 ? Math.round((correct / totalCount) * 100) : 0;
    const compensatedSeconds = hasFirstAnswerStarted
      ? activeSeconds + FIRST_QUESTION_READ_BONUS_SECONDS
      : 0;

    return {
      answered,
      unanswered,
      correct,
      wrong,
      score,
      accuracy,
      compensatedSeconds,
    };
  }, [
    filteredQuestions,
    selectedAnswers,
    totalCount,
    hasFirstAnswerStarted,
    activeSeconds,
  ]);

  const hasAnyAnswer = summaryStats.answered > 0;
  const wuxiaRank = useMemo(
    () => getWuxiaRankByAccuracy(summaryStats.accuracy),
    [summaryStats.accuracy]
  );

  const resetSessionState = ({ nextSeed = null } = {}) => {
    setHasFirstAnswerStarted(false);
    setActiveSeconds(0);
    setSubmitted(false);
    setConfirmSubmitOpen(false);
    if (typeof nextSeed === 'number') {
      setDrawSeed(nextSeed);
    }
    if (typeof onClearAnswers === 'function') {
      onClearAnswers();
    }
  };

  const handleRequestSubjectChange = (nextSubject) => {
    if (nextSubject === selectedSubject) return;
    const apply = () => { setSelectedSubject(nextSubject); resetSessionState({ nextSeed: drawSeed + 1 }); };
    if (hasAnyAnswer && !submitted) {
      setPendingConfirm({ message: '目前已有作答紀錄，切換考科會清除作答與計時，確定切換？', action: apply });
      return;
    }
    apply();
  };

  const handleRequestYearChange = (nextYear) => {
    if (nextYear === selectedYear) return;
    const apply = () => { setSelectedYear(nextYear); resetSessionState({ nextSeed: drawSeed + 1 }); };
    if (hasAnyAnswer && !submitted) {
      setPendingConfirm({ message: '目前已有作答紀錄，切換年度會清除作答與計時，確定切換？', action: apply });
      return;
    }
    apply();
  };

  const handleRequestCountChange = (nextCount) => {
    if (nextCount === questionCount) return;
    const apply = () => { setQuestionCount(nextCount); resetSessionState({ nextSeed: drawSeed + 1 }); };
    if (hasAnyAnswer && !submitted) {
      setPendingConfirm({ message: `目前已有作答紀錄，切換為 ${nextCount} 題會清除作答與計時，確定切換？`, action: apply });
      return;
    }
    apply();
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

  const finalizeSubmit = () => {
    setSubmitted(true);
    if (questionCount === 25 && totalCount >= 25 && summaryStats.unanswered === 0) {
      onComplete25QuizScore?.(selectedSubject, summaryStats.score);
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmitOrRestart = () => {
    if (submitted) {
      resetSessionState({ nextSeed: drawSeed + 1 });
      return;
    }
    if (summaryStats.unanswered > 0) {
      setConfirmSubmitOpen(true);
      return;
    }
    finalizeSubmit();
  };

  const handleOptionClick = async (q, qKey, optIdx) => {
    if (submitted) return;
    if (!hasFirstAnswerStarted) {
      setHasFirstAnswerStarted(true);
    }
    const firstAnswer = selectedAnswers?.[qKey] === undefined;
    if (typeof onSelectOption === 'function') {
      await onSelectOption({ ...q, id: qKey }, optIdx);
    }
    if (firstAnswer) {
      if (isCorrectOption(q, optIdx)) playCorrect(); else playWrong();
    }
  };

  return (
    <div className="space-y-4">
      <ConfirmDialog
        open={confirmSubmitOpen}
        title="尚未作答完畢"
        message={`還有 ${summaryStats.unanswered} 題未答，確定交卷嗎？`}
        confirmText="確定交卷"
        cancelText="繼續作答"
        danger={false}
        onCancel={() => setConfirmSubmitOpen(false)}
        onConfirm={() => {
          setConfirmSubmitOpen(false);
          finalizeSubmit();
        }}
      />

      <ConfirmDialog
        open={!!pendingConfirm}
        title="確定要這樣做嗎？"
        message={pendingConfirm?.message || ''}
        confirmText="確定"
        cancelText="取消，保留作答"
        danger={false}
        onCancel={() => setPendingConfirm(null)}
        onConfirm={() => { const a = pendingConfirm?.action; setPendingConfirm(null); a?.(); }}
      />

      <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-amber-900/10 pb-3">
          <Swords className="h-5 w-5 text-amber-800 shrink-0" />
          <h1 className="text-base sm:text-xl font-black text-amber-950 truncate">
            演武練功場．實戰題庫演練
          </h1>
        </div>

        <div className="sticky top-14 sm:top-24 z-30 rounded-2xl border-2 border-amber-900/20 bg-[#fffaf0]/95 backdrop-blur px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-xs">
          <button
            type="button"
            onClick={handleJumpToFirstUnanswered}
            title="點擊跳轉至第一題未作答"
            className="min-h-[34px] inline-flex items-center gap-1.5 rounded-xl border border-amber-900/25 bg-amber-100/90 px-2.5 py-1 text-xs font-black text-amber-950 hover:bg-amber-200/80 cursor-pointer whitespace-nowrap"
          >
            <ListChecks className="h-3.5 w-3.5 text-amber-800 shrink-0" />
            <span>
              已答 {summaryStats.answered}/{totalCount}
            </span>
          </button>

          <span
            title={
              hasFirstAnswerStarted
                ? '按下第一題首答後計時，結算總用時含 10 秒讀題補償'
                : '尚未作答，按第一題第一個選項後開始計時'
            }
            className="inline-flex items-center gap-1 rounded-xl border border-amber-900/20 bg-white px-2.5 py-1 text-xs font-black text-amber-950 whitespace-nowrap"
          >
            <Timer className="h-3.5 w-3.5 text-amber-800 shrink-0" />
            <span>
              {hasFirstAnswerStarted
                ? `${formatElapsed(activeSeconds)}（+10s）`
                : '00:00'}
            </span>
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleSubmitOrRestart}
              className={`min-h-[34px] inline-flex items-center gap-1 rounded-xl px-3 py-1 text-xs font-black cursor-pointer whitespace-nowrap ${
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
                const apply = () => resetSessionState({ nextSeed: drawSeed + 1 });
                if (hasAnyAnswer && !submitted) {
                  setPendingConfirm({ message: '確定要清除目前作答紀錄與計時嗎？', action: apply });
                  return;
                }
                apply();
              }}
              className="min-h-[34px] inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-2.5 py-1 text-xs font-bold text-stone-700 hover:bg-stone-100 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              <span>重設</span>
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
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

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-black text-amber-950 mr-1">
                本輪題數：
              </span>
              {QUESTION_COUNT_OPTIONS.map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => handleRequestCountChange(cnt)}
                  className={`min-h-[34px] rounded-xl px-3 py-1 text-xs font-black transition cursor-pointer ${
                    questionCount === cnt
                      ? 'bg-amber-800 text-amber-50 shadow-2xs'
                      : 'bg-white text-stone-800 border border-amber-900/20 hover:bg-amber-50'
                  }`}
                >
                  {cnt} 題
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
        </div>

        {submitted && (
          <div
            className={`rounded-3xl border-2 p-5 sm:p-6 space-y-5 shadow-sm ${wuxiaRank.panelClass}`}
          >
            {/* 頂列：封號標籤 + 用時 */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-black/10 px-3 py-1 text-[11px] font-black text-amber-950">
                <Flame className="h-3.5 w-3.5 text-orange-700 shrink-0" />
                <span>武林擂台．交卷封號</span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-stone-600">
                <Timer className="h-3.5 w-3.5 shrink-0" />
                用時 {formatElapsed(summaryStats.compensatedSeconds)}
                <span className="font-bold text-stone-400">（含10s補償）</span>
              </span>
            </div>

            {/* 主區：吉祥物 + 稱號評語 + 得分（手機直向堆疊、桌面三欄） */}
            <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr_auto] items-center gap-4 sm:gap-6">
              <div className="flex justify-center sm:justify-start">
                <Mascot
                  pose={summaryStats.score >= 60 ? 'celebrate' : 'thinking'}
                  className="w-28 sm:w-32 shrink-0"
                />
              </div>

              <div className="text-center sm:text-left space-y-2 min-w-0">
                <div
                  className={`text-4xl sm:text-5xl font-black tracking-tight leading-none ${wuxiaRank.titleClass}`}
                >
                  {wuxiaRank.title}
                </div>
                <div className="text-lg sm:text-xl font-black text-stone-800">
                  「{wuxiaRank.quote}」
                </div>
                <p className="inline-block rounded-2xl bg-white/80 border border-black/10 px-3.5 py-2 text-sm font-bold leading-6 text-amber-950">
                  {summaryStats.score >= 60
                    ? '這一輪打完了，功夫又進一層！'
                    : summaryStats.wrong > 0
                      ? `錯題 ${summaryStats.wrong} 題已收進雪恥場，連對三次就過關。`
                      : '這一輪先暖身，下一輪把招式打熟。'}
                </p>
              </div>

              <div className="flex sm:flex-col items-center justify-center gap-3 sm:gap-1.5 rounded-3xl bg-white/80 border border-black/10 px-5 py-4 sm:min-w-[168px]">
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-stone-500">
                  <Award className="h-4 w-4 shrink-0" />
                  本輪得分
                </span>
                <span className={`text-5xl sm:text-6xl font-black leading-none tabular-nums ${wuxiaRank.titleClass}`}>
                  {summaryStats.score}
                  <span className="text-xl sm:text-2xl font-black"> 分</span>
                </span>
                <span
                  className={`inline-flex items-center rounded-full border px-3 py-1 text-sm font-black ${wuxiaRank.badgeClass}`}
                >
                  正確率 {summaryStats.accuracy}%
                </span>
                <div
                  className="hidden sm:block w-full h-2 rounded-full bg-black/10 overflow-hidden"
                  role="progressbar"
                  aria-valuenow={summaryStats.accuracy}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="正確率"
                >
                  <div
                    className="h-full rounded-full bg-current opacity-70 transition-all"
                    style={{ width: `${Math.min(100, Math.max(0, summaryStats.accuracy))}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 統計列：答對／答錯／未答／總題數（得分與正確率已在上方醒目呈現，不重複） */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
              <div className="rounded-2xl bg-white/95 border border-black/10 px-3 py-3">
                <div className="text-[11px] font-bold text-stone-500">答對</div>
                <div className="text-xl font-black text-emerald-700 tabular-nums">
                  {summaryStats.correct} 題
                </div>
              </div>
              <div className="rounded-2xl bg-white/95 border border-black/10 px-3 py-3">
                <div className="text-[11px] font-bold text-stone-500">答錯</div>
                <div className="text-xl font-black text-rose-700 tabular-nums">
                  {summaryStats.wrong} 題
                </div>
              </div>
              <div className="rounded-2xl bg-white/95 border border-black/10 px-3 py-3">
                <div className="text-[11px] font-bold text-stone-500">未答</div>
                <div className="text-xl font-black text-stone-700 tabular-nums">
                  {summaryStats.unanswered} 題
                </div>
              </div>
              <div className="rounded-2xl bg-white/95 border border-black/10 px-3 py-3">
                <div className="text-[11px] font-bold text-stone-500">總題數</div>
                <div className="text-xl font-black text-amber-950 tabular-nums">
                  {totalCount} 題
                </div>
              </div>
            </div>

            {/* 行動按鈕：去雪恥／再戰一輪 */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              {summaryStats.wrong > 0 && typeof onGoWrongBook === 'function' && (
                <button
                  type="button"
                  onClick={onGoWrongBook}
                  className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-rose-800 px-5 py-3 text-base font-black text-rose-50 shadow-sm transition hover:bg-rose-700 active:translate-y-px cursor-pointer"
                >
                  <Flame className="h-5 w-5 shrink-0" />
                  去雪恥場清錯題（{summaryStats.wrong} 題）
                </button>
              )}
              <button
                type="button"
                onClick={() => resetSessionState({ nextSeed: drawSeed + 1 })}
                className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-800 px-5 py-3 text-base font-black text-amber-50 shadow-sm transition hover:bg-amber-700 active:translate-y-px cursor-pointer"
              >
                <RotateCcw className="h-5 w-5 shrink-0" />
                再戰一輪
              </button>
            </div>
          </div>
        )}

        {filteredQuestions.length === 0 ? (
          <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf8] p-6 text-center text-xs text-stone-600 space-y-2">
            <div className="flex justify-center">
              <Mascot pose="thinking" className="w-20" />
            </div>
            <div>目前篩選條件下無題目，可切換考科、年度或關閉「僅顯示錯題」。</div>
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
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-black text-amber-900">
                      第 {idx + 1} 題 {q.year ? `｜ ${q.year}` : ''}
                    </span>
                    {(() => {
                      const info = getQuestionChapterInfo(q);
                      if (!info) return null;
                      const cls = info.tier.stars === 3
                        ? 'bg-rose-100 text-rose-900 border-rose-300'
                        : info.tier.stars === 2
                          ? 'bg-amber-100 text-amber-950 border-amber-300'
                          : 'bg-stone-100 text-stone-700 border-stone-300';
                      return (
                        <span className={`inline-flex flex-wrap items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-extrabold ${cls}`}>
                          {info.tier.starText} {info.tier.label}・{info.title}
                          {typeof info.freq === 'number' && `・近十年約考 ${info.freq} 次`}
                        </span>
                      );
                    })()}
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
                          onClick={() => handleOptionClick(q, qKey, optIdx)}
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
                      className={`flex items-center gap-2 text-xs font-extrabold ${
                        isRight ? 'text-emerald-800' : 'text-rose-800'
                      }`}
                    >
                      <Mascot pose={isRight ? 'correct' : 'wrong'} className="w-12 shrink-0" />
                      <span>
                        {isRight
                          ? '答對了！'
                          : '答錯了，已記錄至雪恥試煉場。'}
                      </span>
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
