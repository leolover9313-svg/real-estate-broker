import React, { useEffect, useMemo, useState } from 'react';
import { ShieldAlert, BookOpen, CheckCircle2, Lock } from 'lucide-react';

function pickFeaturedArticle(lawLibrary = []) {
  const list = Array.isArray(lawLibrary) ? lawLibrary : [];
  const lawsWithArticles = list.filter(
    (law) => Array.isArray(law?.articles) && law.articles.length > 0
  );
  if (lawsWithArticles.length === 0) {
    return {
      lawName: '不動產相關法規',
      articleNum: '核心條文',
      articleText:
        '不動產交易涉及重大財產權益，從業與應試皆應精準掌握法定要件、期間計算與例外規定，切勿僅憑印象推論。',
    };
  }

  const now = new Date();
  const daySeed =
    now.getFullYear() * 372 + (now.getMonth() + 1) * 31 + now.getDate();
  const law = lawsWithArticles[daySeed % lawsWithArticles.length];
  const art = law.articles[daySeed % law.articles.length];

  return {
    lawName: law.name || '不動產相關法規',
    articleNum: art.num ? `第 ${art.num} 條` : '法條原文',
    articleText: art.text || '',
  };
}

export default function ClassicLawGateModal({
  open = false,
  lawLibrary = [],
  seconds = 10,
  onComplete,
}) {
  const totalSeconds = Math.max(1, Number(seconds) || 10);
  const [remaining, setRemaining] = useState(totalSeconds);

  const featured = useMemo(
    () => pickFeaturedArticle(lawLibrary),
    [lawLibrary, open]
  );

  useEffect(() => {
    if (!open) {
      setRemaining(totalSeconds);
      return undefined;
    }

    setRemaining(totalSeconds);
    const timer = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [open, totalSeconds]);

  if (!open) return null;

  const isCountdownFinished = remaining <= 0;

  const handleFinish = () => {
    if (!isCountdownFinished) return;
    if (typeof onComplete === 'function') {
      onComplete();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="classic-law-gate-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-950/75 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border-2 border-amber-900/40 bg-[#fffdf7] p-5 sm:p-7 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-amber-900/15 pb-3.5">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-300 px-3 py-0.5 text-[11px] font-black text-amber-950">
              <ShieldAlert className="h-3.5 w-3.5 text-amber-800 shrink-0" />
              <span>倒數期間不得跳過</span>
            </div>
            <h2
              id="classic-law-gate-title"
              className="text-lg sm:text-2xl font-black text-amber-950 leading-snug"
            >
              入塾悟道．金鐘護體條文關
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              請先靜心研讀下方條文原文，倒數 {totalSeconds} 秒結束後才能解鎖進入。
            </p>
          </div>

          <div className="shrink-0 rounded-2xl border-2 border-amber-900/25 bg-amber-900 px-3.5 py-2 text-center text-amber-50 min-w-[78px]">
            <div className="text-[10px] font-bold text-amber-200">悟道倒數</div>
            <div className="font-mono text-xl font-black leading-tight">
              {isCountdownFinished ? '完成' : `${remaining}s`}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border-2 border-amber-900/20 bg-[#fffaf0] p-4 sm:p-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black text-amber-900">
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 text-amber-800 shrink-0" />
              <span>{featured.lawName}</span>
            </span>
            <span className="rounded-full bg-amber-200/80 px-2.5 py-0.5 text-amber-950">
              {featured.articleNum}
            </span>
          </div>

          <div className="rounded-xl border border-amber-900/10 bg-white p-3.5 text-sm leading-8 font-semibold text-stone-900 whitespace-pre-line break-words">
            {featured.articleText}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-600">
            {isCountdownFinished ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                <span className="text-emerald-900 font-black">
                  倒數已結束，可點擊右側按鈕繼續
                </span>
              </>
            ) : (
              <>
                <Lock className="h-4 w-4 text-amber-800 shrink-0" />
                <span>尚餘 {remaining} 秒，倒數結束前無法跳過</span>
              </>
            )}
          </div>

          <button
            type="button"
            disabled={!isCountdownFinished}
            onClick={handleFinish}
            className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl px-5 py-2 text-xs sm:text-sm font-black transition ${
              isCountdownFinished
                ? 'bg-amber-900 text-amber-50 shadow hover:bg-amber-950 cursor-pointer'
                : 'bg-stone-200 text-stone-400 cursor-not-allowed'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              {isCountdownFinished
                ? '功力已成，繼續前行'
                : `研讀中（${remaining}s）`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
