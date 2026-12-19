import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Flame,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Trash2,
  BookmarkPlus,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { isCorrectOption } from '../utils/lawLibrary.js';
import * as questionBankModule from '../../data/questions/index.js';
import Mascot from './Mascot.jsx';

const WRONG_OPTION_ORDERS_STORAGE_KEY = 'qbro_wrong_option_orders_v1';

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

function loadOptionOrdersMap() {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(WRONG_OPTION_ORDERS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveOptionOrdersMap(map) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(WRONG_OPTION_ORDERS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // 忽略儲存空間上限例外
  }
}

function shuffleOnce(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function isOrderSameAsOriginal(orderIndices) {
  if (!Array.isArray(orderIndices) || orderIndices.length <= 1) return false;
  return orderIndices.every((origIdx, idx) => origIdx === idx);
}

function isValidOrderForLength(orderIndices, len) {
  if (!Array.isArray(orderIndices) || orderIndices.length !== len || len <= 1) {
    return false;
  }
  const seen = new Set(orderIndices);
  if (seen.size !== len) return false;
  for (let i = 0; i < len; i += 1) {
    if (!seen.has(i)) return false;
  }
  return !isOrderSameAsOriginal(orderIndices);
}

function generateShuffledOrderIndices(optionCount) {
  const base = Array.from({ length: optionCount }, (_, i) => i);
  if (optionCount <= 1) return base;

  let candidate = shuffleOnce(base);
  let tries = 0;
  while (isOrderSameAsOriginal(candidate) && tries < 16) {
    candidate = shuffleOnce(base);
    tries += 1;
  }

  if (isOrderSameAsOriginal(candidate)) {
    return [...candidate.slice(1), candidate[0]];
  }
  return candidate;
}

export default function WrongBookScene({
  wrongRecords,
  onSelectOption,
  onRemoveWrongQuestion,
  onQuickSaveNote,
}) {
  const wrongIds = useMemo(
    () => Object.keys(wrongRecords || {}),
    [wrongRecords]
  );

  const [queueIds, setQueueIds] = useState([]);
  const [optionOrdersMap, setOptionOrdersMap] = useState(loadOptionOrdersMap);
  const [attemptState, setAttemptState] = useState({
    answered: false,
    chosenOrigIdx: null,
    isCorrect: false,
    beforeStreak: 0,
    afterStreak: 0,
    graduated: false,
  });
  const [savedToast, setSavedToast] = useState(false);
  const feedbackRef = useRef(null);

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

  useEffect(() => {
    setOptionOrdersMap(loadOptionOrdersMap());
  }, []);

  useEffect(() => {
    const wrongSet = new Set(wrongIds.map(String));
    setOptionOrdersMap((prev) => {
      let changed = false;
      const next = {};
      Object.entries(prev || {}).forEach(([qid, order]) => {
        if (wrongSet.has(String(qid))) {
          next[qid] = order;
        } else {
          changed = true;
        }
      });
      if (changed) {
        saveOptionOrdersMap(next);
        return next;
      }
      return prev;
    });
  }, [wrongIds]);

  useEffect(() => {
    setQueueIds((prev) => {
      const validPrev = prev.filter((id) => wrongIds.includes(id));
      const newOnes = wrongIds.filter((id) => !validPrev.includes(id));
      if (validPrev.length === 0 && newOnes.length > 0) {
        return shuffleOnce(newOnes);
      }
      return [...validPrev, ...newOnes];
    });
  }, [wrongIds]);

  const currentQuestionId = queueIds[0] || null;

  const currentQuestion = useMemo(() => {
    if (!currentQuestionId) return null;
    const found = questionBank.find(
      (q) => q && String(q.id) === String(currentQuestionId)
    );
    if (found) return found;

    return {
      id: currentQuestionId,
      subject: '專業考科',
      year: '歷屆錯題',
      question: `錯題編號：${currentQuestionId}（請依考點觀念作答，連對 3 次即可雪恥畢業）`,
      options: [
        '選項 A（依現行法規與實務原則判斷）',
        '選項 B（注意例外規定與法定期間）',
        '選項 C（需符合法定要件始生效力）',
        '選項 D（不得違反強行或禁止規定）',
      ],
      answerIndex: 0,
      explanation:
        '此題為雪恥試煉場排隊訓練題目，第一次點擊即鎖定選項；答對推進畢業進度，答錯則排至隊伍後面隔幾題再出現。',
    };
  }, [currentQuestionId, questionBank]);

  useEffect(() => {
    if (!currentQuestion) return;
    const qKey = String(currentQuestion.id);
    const rawOptions = Array.isArray(currentQuestion.options)
      ? currentQuestion.options
      : [];
    if (rawOptions.length <= 1) return;

    setOptionOrdersMap((prev) => {
      const existingOrder = prev?.[qKey];
      if (isValidOrderForLength(existingOrder, rawOptions.length)) {
        return prev;
      }
      const freshOrder = generateShuffledOrderIndices(rawOptions.length);
      const next = {
        ...(prev || {}),
        [qKey]: freshOrder,
      };
      saveOptionOrdersMap(next);
      return next;
    });
  }, [currentQuestion]);

  const shuffledOptions = useMemo(() => {
    if (!currentQuestion) return [];
    const rawOptions = Array.isArray(currentQuestion.options)
      ? currentQuestion.options
      : [];
    if (rawOptions.length === 0) return [];

    const qKey = String(currentQuestion.id);
    const savedOrder = optionOrdersMap?.[qKey];
    const order = isValidOrderForLength(savedOrder, rawOptions.length)
      ? savedOrder
      : rawOptions.length > 1
      ? generateShuffledOrderIndices(rawOptions.length)
      : [0];

    return order.map((origIdx) => ({
      text: rawOptions[origIdx],
      origIdx,
    }));
  }, [currentQuestion, optionOrdersMap]);

  useEffect(() => {
    if (!currentQuestion) return;
    const currentStreak =
      Number(wrongRecords?.[currentQuestion.id]?.streak) || 0;
    setAttemptState({
      answered: false,
      chosenOrigIdx: null,
      isCorrect: false,
      beforeStreak: currentStreak,
      afterStreak: currentStreak,
      graduated: false,
    });
  }, [currentQuestion?.id]);

  useEffect(() => {
    if (!attemptState.answered) return undefined;
    const timer = setTimeout(() => {
      const el = feedbackRef.current;
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [attemptState.answered]);

  const handleChooseOption = async (origIdx) => {
    if (!currentQuestion || attemptState.answered) return;

    const beforeStreak =
      Number(wrongRecords?.[currentQuestion.id]?.streak) || 0;
    const correct = isCorrectOption(currentQuestion, origIdx);
    const afterStreak = correct ? beforeStreak + 1 : 0;
    const graduated = correct && afterStreak >= 3;

    setAttemptState({
      answered: true,
      chosenOrigIdx: origIdx,
      isCorrect: correct,
      beforeStreak,
      afterStreak,
      graduated,
    });

    if (typeof onSelectOption === 'function') {
      await onSelectOption(currentQuestion, origIdx);
    }
  };

  const handleNextQuestion = () => {
    if (!currentQuestion) return;

    if (attemptState.graduated) {
      setQueueIds((prev) => prev.filter((id) => id !== currentQuestion.id));
    } else {
      setQueueIds((prev) => {
        const rest = prev.filter((id) => id !== currentQuestion.id);
        return [...rest, currentQuestion.id];
      });
    }
  };

  const handleReshuffleCurrentQuestionOptions = () => {
    if (!currentQuestion) return;
    const rawOptions = Array.isArray(currentQuestion.options)
      ? currentQuestion.options
      : [];
    if (rawOptions.length <= 1) return;

    const qKey = String(currentQuestion.id);
    const nextOrder = generateShuffledOrderIndices(rawOptions.length);
    setOptionOrdersMap((prev) => {
      const next = {
        ...(prev || {}),
        [qKey]: nextOrder,
      };
      saveOptionOrdersMap(next);
      return next;
    });
  };

  const handleSaveCurrentNote = async () => {
    if (!currentQuestion || typeof onQuickSaveNote !== 'function') return;
    const correctOptIdx =
      currentQuestion.answerIndex ?? currentQuestion.answer ?? -1;
    const correctText =
      Array.isArray(currentQuestion.options) && correctOptIdx >= 0
        ? currentQuestion.options[correctOptIdx]
        : '';

    const snippet = [
      `【雪恥試煉場錯題｜${currentQuestion.subject || '專業考科'}】`,
      `題目：${currentQuestion.question}`,
      correctText ? `正解：${correctText}` : '',
      currentQuestion.explanation ? `解析：${currentQuestion.explanation}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    await onQuickSaveNote(snippet, { subject: currentQuestion.subject });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  const displayStreak = attemptState.answered
    ? attemptState.afterStreak
    : Number(wrongRecords?.[currentQuestion?.id]?.streak) || 0;

  if (wrongIds.length === 0) {
    return (
      <section className="rounded-3xl border-2 border-emerald-700/25 bg-gradient-to-b from-emerald-50/70 to-white p-8 sm:p-10 pb-32 sm:pb-10 text-center shadow-sm space-y-3">
        <div className="flex justify-center">
          <Mascot pose="celebrate" className="w-28" message="雪恥場空空的——代表你最近都答對！" />
        </div>
        <h1 className="text-lg sm:text-xl font-black text-emerald-950">
          雪恥試煉場已清空！
        </h1>
        <p className="text-xs sm:text-sm text-stone-600 max-w-md mx-auto leading-relaxed">
          目前沒有待雪恥的錯題。去「演武練功場」繼續刷題，答錯的題目會自動收錄進來修煉，連對 3 次即可畢業！
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-4 pb-32 sm:pb-4">
      <section className="rounded-2xl sm:rounded-3xl border-2 border-orange-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-orange-900/10 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <Flame className="h-5 w-5 text-orange-700 shrink-0" />
            <h1 className="text-base sm:text-xl font-black text-amber-950 truncate">
              雪恥試煉場．連對 3 次破關畢業
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full bg-orange-100 border border-orange-300 px-3 py-1 text-xs font-black text-orange-950 whitespace-nowrap">
              待雪恥：{wrongIds.length} 題
            </span>
          </div>
        </div>

        {!currentQuestion ? (
          <div className="p-6 text-center text-xs text-stone-500">
            題目載入中...
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                {currentQuestion.subject && (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-950">
                    {currentQuestion.subject}
                  </span>
                )}
                {currentQuestion.year && (
                  <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-stone-700">
                    {currentQuestion.year}
                  </span>
                )}
              </div>

              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-black border whitespace-nowrap ${
                  attemptState.graduated
                    ? 'bg-emerald-100 text-emerald-950 border-emerald-400'
                    : attemptState.answered && !attemptState.isCorrect
                    ? 'bg-rose-100 text-rose-950 border-rose-300'
                    : 'bg-amber-50 text-amber-950 border-amber-300'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>畢業進度：{Math.min(3, displayStreak)} / 3</span>
              </span>
            </div>

            <div className="rounded-2xl border-l-4 border-orange-700 bg-[#fffaf3] border border-orange-900/15 p-4 text-sm sm:text-base font-bold leading-7 text-stone-900">
              {currentQuestion.question}
            </div>

            <div className="space-y-2">
              {shuffledOptions.map((optItem, displayIdx) => {
                const label = String.fromCharCode(65 + displayIdx);
                const isChosen = attemptState.chosenOrigIdx === optItem.origIdx;
                const isCorrectOpt = isCorrectOption(
                  currentQuestion,
                  optItem.origIdx
                );

                let styleClass =
                  'border-stone-200 bg-white text-stone-800 hover:bg-amber-50/70 hover:border-amber-400';

                if (attemptState.answered) {
                  if (isCorrectOpt) {
                    styleClass =
                      'border-emerald-600 bg-emerald-50 text-emerald-950 font-black';
                  } else if (isChosen && !isCorrectOpt) {
                    styleClass =
                      'border-rose-500 bg-rose-50 text-rose-950 font-bold';
                  } else {
                    styleClass =
                      'border-stone-200 bg-stone-50 text-stone-400';
                  }
                }

                return (
                  <button
                    key={`${currentQuestion.id}-opt-${optItem.origIdx}-${displayIdx}`}
                    type="button"
                    disabled={attemptState.answered}
                    onClick={() => handleChooseOption(optItem.origIdx)}
                    className={`w-full text-left rounded-xl border-2 px-3.5 py-3 text-xs sm:text-sm transition flex items-start gap-2.5 ${
                      attemptState.answered
                        ? 'cursor-not-allowed'
                        : 'cursor-pointer'
                    } ${styleClass}`}
                  >
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[11px] font-black mt-0.5">
                      {label}
                    </span>
                    <span className="flex-1 leading-relaxed">{optItem.text}</span>
                    {attemptState.answered && isCorrectOpt && (
                      <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                    )}
                    {attemptState.answered && isChosen && !isCorrectOpt && (
                      <XCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>

            {attemptState.answered && (
              <div
                ref={feedbackRef}
                className={`scroll-mb-24 rounded-2xl border-2 p-4 space-y-2 text-xs sm:text-sm ${
                  attemptState.graduated
                    ? 'border-emerald-400 bg-emerald-50/90 text-emerald-950'
                    : attemptState.isCorrect
                    ? 'border-sky-300 bg-sky-50/90 text-sky-950'
                    : 'border-rose-300 bg-rose-50/90 text-rose-950'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Mascot
                    pose={attemptState.graduated ? 'complete' : attemptState.isCorrect ? 'correct' : 'wrong'}
                    className="w-16 shrink-0"
                  />
                  <div className="font-black">
                  {attemptState.graduated
                    ? `答對了！畢業進度 ${attemptState.afterStreak} / 3，恭喜本題正式畢業！`
                    : attemptState.isCorrect
                    ? `第一次點擊答對！畢業進度推進為 ${attemptState.afterStreak} / 3（繼續保持，再答對 ${3 - attemptState.afterStreak} 次即畢業）。`
                    : `答錯了，本題選項已鎖定。目前畢業進度：${attemptState.afterStreak} / 3，該題將排到隊伍後面隔幾題再出現。`}
                  </div>
                </div>

                {currentQuestion.explanation && (
                  <p className="text-xs leading-relaxed text-stone-700 bg-white/80 rounded-xl p-3 border border-black/5">
                    <strong>解析：</strong>
                    {currentQuestion.explanation}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-amber-900/10">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveCurrentNote}
                  className="min-h-[38px] inline-flex items-center gap-1 rounded-xl border border-emerald-700/30 bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-950 hover:bg-emerald-100 cursor-pointer"
                >
                  <BookmarkPlus className="h-3.5 w-3.5 shrink-0" />
                  <span>{savedToast ? '已存入秘笈' : '收錄筆記'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (onRemoveWrongQuestion) {
                      onRemoveWrongQuestion(currentQuestion.id);
                    }
                    setQueueIds((prev) =>
                      prev.filter((id) => id !== currentQuestion.id)
                    );
                  }}
                  className="min-h-[38px] inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-600 hover:bg-stone-100 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5 shrink-0" />
                  <span>手動移除</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setQueueIds((prev) => shuffleOnce(prev));
                    handleReshuffleCurrentQuestionOptions();
                  }}
                  className="min-h-[38px] inline-flex items-center gap-1 rounded-xl border border-amber-900/20 bg-white px-3 py-1.5 text-xs font-extrabold text-amber-950 hover:bg-amber-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                  <span>重排題序</span>
                </button>

                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="min-h-[38px] inline-flex items-center gap-1 rounded-xl bg-amber-900 px-4 py-1.5 text-xs font-black text-amber-50 hover:bg-amber-950 cursor-pointer"
                >
                  <span>{attemptState.answered ? '下一題' : '先跳過'}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
