import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollText,
  Clock,
  Sparkles,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { generateQuickLoginLawCard } from '../../services/geminiService.js';

function isDeletedArticle(art) {
  if (!art || typeof art !== 'object') return true;
  const text = String(art.text || '').trim();
  const num = String(art.num || '').trim();
  const chapter = String(art.chapter || '').trim();
  if (!text) return true;
  return /\(?\s*已刪除\s*\)?/i.test(`${num} ${chapter} ${text}`);
}

function pickRandomValidLawArticle(lawLibrary) {
  const pool = [];
  if (Array.isArray(lawLibrary)) {
    lawLibrary.forEach((law) => {
      const lawName = String(law?.name || '').trim() || '不動產相關法規';
      const articles = Array.isArray(law?.articles) ? law.articles : [];
      articles.forEach((art) => {
        if (!isDeletedArticle(art)) {
          pool.push({
            lawName,
            articleNum: String(art?.num || '').trim() || '條文',
            articleText: String(art?.text || '').trim(),
          });
        }
      });
    });
  }

  if (pool.length > 0) {
    const idx = Math.floor(Math.random() * pool.length);
    return pool[idx];
  }

  return {
    lawName: '公平交易法',
    articleNum: '第 2 條',
    articleText:
      '本法所稱事業，指公司、獨資或合伙工商行號、其他提供商品或服務從事交易之人或團體。前項規定，於同業公會或其他團體視為事業。',
  };
}

export default function ClassicLawGateModal({
  open = false,
  lawLibrary = [],
  seconds = 7,
  onComplete,
}) {
  const [remaining, setRemaining] = useState(seconds);
  const [pickedArticle, setPickedArticle] = useState(null);
  const [cardData, setCardData] = useState({
    lawTitle: '',
    plain: '',
    examTip: '',
  });
  const [loadingCard, setLoadingCard] = useState(false);

  const initialDuration = useMemo(() => {
    const n = Number(seconds);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : 7;
  }, [seconds]);

  useEffect(() => {
    if (!open) return undefined;

    const chosen = pickRandomValidLawArticle(lawLibrary);
    setPickedArticle(chosen);
    setRemaining(initialDuration);

    const fallbackTitle = `${chosen.lawName} ${chosen.articleNum}`.trim();
    setCardData({
      lawTitle: fallbackTitle,
      plain: chosen.articleText,
      examTip: '請對照條文完整內容，留意法定要件、期間門檻與例外規定。',
    });

    let cancelled = false;
    setLoadingCard(true);

    generateQuickLoginLawCard({
      lawName: chosen.lawName,
      articleNum: chosen.articleNum,
      articleText: chosen.articleText,
    })
      .then((res) => {
        if (cancelled || !res) return;
        setCardData({
          lawTitle: res.lawTitle || fallbackTitle,
          plain: res.plain || chosen.articleText,
          examTip:
            res.examTip ||
            '請對照條文完整內容，留意法定要件、期間門檻與例外規定。',
        });
      })
      .catch(() => {
        // 失敗時維持完整原始法條與預設提醒
      })
      .finally(() => {
        if (!cancelled) setLoadingCard(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, lawLibrary, initialDuration]);

  useEffect(() => {
    if (!open) return undefined;
    if (remaining <= 0) return undefined;

    const timer = setInterval(() => {
      setRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [open, remaining]);

  if (!open) return null;

  const isReady = remaining <= 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-stone-950/65 backdrop-blur-[2px]">
      <div className="w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-3xl border-2 border-amber-900/25 bg-[#fffdf8] p-4 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-amber-900/15 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <ScrollText className="h-5 w-5 text-amber-800 shrink-0" />
            <h2 className="text-base sm:text-lg font-black text-amber-950 truncate">
              入塾悟道．金鐘護體條文關
            </h2>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black whitespace-nowrap shrink-0 ${
              isReady
                ? 'bg-amber-100 text-amber-950 border border-amber-300'
                : 'bg-amber-50 text-amber-900 border border-amber-200'
            }`}
          >
            {isReady ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                <span>功力已成</span>
              </>
            ) : (
              <>
                <Clock className="h-3.5 w-3.5 text-amber-800 shrink-0" />
                <span>悟道中 {remaining}s</span>
              </>
            )}
          </span>
        </div>

        <div className="rounded-2xl border-l-4 border-amber-800 bg-[#fffaf0] border border-amber-900/15 p-4 sm:p-5 space-y-3">
          <div className="text-base sm:text-lg font-black text-amber-950">
            {cardData.lawTitle ||
              (pickedArticle
                ? `${pickedArticle.lawName} ${pickedArticle.articleNum}`
                : '法規條文')}
          </div>

          {pickedArticle?.articleText && (
            <div className="rounded-xl bg-white/90 border border-amber-900/10 p-3 text-xs sm:text-sm leading-7 text-stone-800 whitespace-pre-line break-words">
              <div className="text-[11px] font-black text-amber-800 mb-1">
                條文原文：
              </div>
              {pickedArticle.articleText}
            </div>
          )}

          <div className="space-y-1 text-xs sm:text-sm leading-7 text-stone-800">
            <div className="font-black text-amber-900">
              白話說{loadingCard ? '（整理中…）' : '：'}
            </div>
            <p className="whitespace-pre-line break-words">{cardData.plain}</p>
          </div>

          {cardData.examTip && (
            <div className="rounded-2xl border border-stone-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed text-stone-700 flex items-start gap-2">
              <Sparkles className="h-4 w-4 text-sky-700 shrink-0 mt-0.5" />
              <div className="min-w-0 break-words">
                <strong className="font-black text-sky-900">考場重點：</strong>
                <span>{cardData.examTip}</span>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => onComplete?.()}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-950 px-5 py-2.5 text-sm font-black text-amber-50 shadow hover:bg-stone-900 transition cursor-pointer"
        >
          <span>已悟透此條，踏入私塾首頁</span>
          <ArrowRight className="h-4 w-4 shrink-0" />
        </button>
      </div>
    </div>
  );
}
