import React, { useEffect, useState } from 'react';
import { ScrollText, Clock, ArrowRight, Sparkles, Loader2 } from 'lucide-react';
import { generateQuickLoginLawCard } from '../../services/geminiService.js';

function pickRandomArticle(lawLibrary = [], excludeKey = '') {
  const pool = [];
  lawLibrary.forEach((law) => {
    const arts = Array.isArray(law?.articles) ? law.articles : [];
    arts.forEach((art, idx) => {
      if (art?.text) {
        const key = `${law.id}_${art.num || idx}`;
        if (key !== excludeKey) {
          pool.push({
            key,
            lawName: law.name || '不動產法規',
            articleNum: art.num || `第 ${idx + 1} 條`,
            articleText: art.text,
          });
        }
      }
    });
  });

  if (pool.length === 0) {
    return {
      key: 'default-354',
      lawName: '民法',
      articleNum: '第 354 條',
      articleText:
        '物之出賣人對於買受人，應擔保其物依第三百七十三條之規定危險移轉時無滅失或減少其價值之瑕疵，亦無滅失或減少其通常效用或契約預定效用之瑕疵。',
    };
  }

  return pool[Math.floor(Math.random() * pool.length)];
}

export default function ClassicLawGateModal({
  open,
  lawLibrary = [],
  seconds = 4,
  onComplete,
}) {
  const [card, setCard] = useState(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [remaining, setRemaining] = useState(seconds);
  const [lastKey, setLastKey] = useState('');

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    const picked = pickRandomArticle(lawLibrary, lastKey);
    setLastKey(picked.key);
    setRemaining(seconds);
    setLoadingAi(true);
    setCard({
      lawTitle: `${picked.lawName} ${picked.articleNum}`,
      plain: 'AI 夫子正在為你快速抽取白話重點...',
      examTip: '請先留意條文主體與要件。',
    });

    generateQuickLoginLawCard(picked)
      .then((aiCard) => {
        if (!cancelled && aiCard) {
          setCard(aiCard);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingAi(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, seconds, lawLibrary]);

  useEffect(() => {
    if (!open || remaining <= 0) return;
    const t = setTimeout(() => {
      setRemaining((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(t);
  }, [open, remaining]);

  if (!open || !card) return null;

  const canEnter = remaining <= 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/65 backdrop-blur-[2px]">
      <div className="w-full max-w-lg rounded-3xl border-2 border-amber-900/35 bg-[#fffdf7] p-5 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-amber-900/15 pb-3">
          <div className="flex items-center gap-2 text-amber-950">
            <ScrollText className="h-5 w-5 text-amber-800 shrink-0"/>
            <span className="text-sm sm:text-base font-black">
              入塾前先啃一條．AI 經典法條過門檻
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-950 shrink-0">
            <Clock className="h-3.5 w-3.5 text-amber-800"/>
            {canEnter ? '可進入首頁' : `${remaining} 秒`}
          </span>
        </div>

        <div className="rounded-2xl border-l-4 border-amber-800 bg-amber-50/80 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-base sm:text-lg font-black text-amber-950">
              {card.lawTitle}
            </div>
            {loadingAi && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800">
                <Loader2 className="h-3.5 w-3.5 animate-spin"/>
                AI 精煉中
              </span>
            )}
          </div>

          <div className="space-y-1 text-xs sm:text-sm leading-relaxed text-stone-800">
            <div className="font-extrabold text-amber-900">白話說：</div>
            <p>{card.plain}</p>
          </div>

          <div className="rounded-xl bg-white/90 border border-amber-900/15 p-3 text-xs leading-relaxed text-stone-700">
            <span className="inline-flex items-center gap-1 font-extrabold text-sky-900 mr-1">
              <Sparkles className="h-3.5 w-3.5 text-sky-700"/>
              考場重點：
            </span>
            <span>{card.examTip}</span>
          </div>
        </div>

        <button
          type="button"
          disabled={!canEnter}
          onClick={onComplete}
          className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-black transition ${
            canEnter
              ? 'bg-amber-900 text-amber-50 hover:bg-amber-950 shadow cursor-pointer'
              : 'bg-stone-200 text-stone-500 cursor-not-allowed'
          }`}
        >
          <span>
            {canEnter
              ? '已讀完法條，進入私塾首頁'
              : `請先閱讀法條（${remaining} 秒後解鎖進入）`}
          </span>
          <ArrowRight className="h-4 w-4"/>
        </button>
      </div>
    </div>
  );
}
