import React, { useEffect, useMemo, useState } from 'react';
import {
  Swords,
  Play,
  RotateCcw,
  Timer,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { CORE_SUBJECTS, isCorrectOption } from '../utils/lawLibrary.js';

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
  // 預設不自動開始計時，須按「開始作答」才啟動
  const [isTiming, setIsTiming] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!isTiming) return undefined;
    const id = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [isTiming]);

  const globalBank = useMemo(() => {
    if (typeof window === 'undefined') return [];
    return Array.isArray(window.__QBRO_QUESTION_BANK__)
      ? window.__QBRO_QUESTION_BANK__
      : [];
  }, []);

  const filteredQuestions = useMemo(() => {
    return globalBank.filter((q) => {
      if (!q) return false;
      if (selectedSubject && q.subject && q.subject !== selectedSubject) {
        return false;
      }
      if (onlyWrongMode && !wrongRecords?.[q.id]) {
        return false;
      }
      return true;
    });
  }, [globalBank, selectedSubject, onlyWrongMode, wrongRecords]);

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
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-900/20 bg-amber-50 px-3 py-1.5 text-xs font-black text-amber-950 whitespace-nowrap">
              <Timer className="h-3.5 w-3.5 text-amber-800 shrink-0" />
              <span>計時：{formatElapsed(elapsedSeconds)}</span>
            </span>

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

            <button
              type="button"
              onClick={() => {
                setIsTiming(false);
                setElapsedSeconds(0);
                if (typeof onClearAnswers === 'function') {
                  onClearAnswers();
                }
              }}
              className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-100 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              <span>重設作答與計時</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {CORE_SUBJECTS.map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setSelectedSubject(subj)}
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

        {filteredQuestions.length === 0 ? (
          <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf8] p-6 text-center text-xs text-stone-600">
            目前篩選條件下沒有題目，或尚未載入題庫資料。
          </div>
        ) : (
          <div className="space-y-4">
            {filteredQuestions.map((q, idx) => {
              const chosenIdx = selectedAnswers?.[q.id];
              const hasAnswered = chosenIdx !== undefined;
              const isRight = hasAnswered && isCorrectOption(q, chosenIdx);

              return (
                <article
                  key={q.id || idx}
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
                          onClick={() => {
                            if (typeof onSelectOption === 'function') {
                              onSelectOption(q, optIdx);
                            }
                          }}
                          className={`w-full text-left rounded-xl border-2 px-3.5 py-2 text-xs sm:text-sm transition flex items-center justify-between gap-2 cursor-pointer ${btnStyle}`}
                        >
                          <span>{opt}</span>
                          {hasAnswered && isAns && (
                            <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                          )}
                          {hasAnswered && isChosen && !isAns && (
                            <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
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
                      {isRight ? '答對了！' : '答錯了，已記錄至雪恥試煉場。'}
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
