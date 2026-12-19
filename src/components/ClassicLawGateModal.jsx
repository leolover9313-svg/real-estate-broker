import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ShieldAlert,
  BookOpen,
  Sparkles,
  CheckCircle2,
  Lock,
  AlertTriangle,
  HelpCircle,
  Lightbulb,
} from 'lucide-react';
import { generateQuickLoginLawCard } from '../../services/geminiService.js';

// 已刪除／空白條文不得抽中（與 lawLibrary.isDeletedOrEmptyArticle 同條件，雙層防護）
function isDeletedOrEmptyText(text) {
  const t = String(text ?? '').replace(/[\s　]/g, '').trim();
  if (!t) return true;
  return /^[（(]?刪除[）)]?[。.]?$/.test(t);
}

function pickRandomArticle(lawLibrary = [], avoidKey = '', nonce = 0) {
  const list = Array.isArray(lawLibrary) ? lawLibrary : [];
  // 抽題池先剔除已刪除／空白條文，再抽
  const lawsWithArticles = list
    .map((law) => ({
      ...law,
      articles: (Array.isArray(law?.articles) ? law.articles : []).filter(
        (a) => !isDeletedOrEmptyText(a?.text)
      ),
    }))
    .filter((law) => law.articles.length > 0);
  if (lawsWithArticles.length === 0) {
    return {
      key: 'fallback',
      lawName: '不動產相關法規',
      articleNum: '核心條文',
      articleText:
        '不動產交易涉及重大財產權益，從業與應試皆應精準掌握法定要件、期間計算與例外規定，切勿僅憑印象推論。',
    };
  }

  let chosenLaw = null;
  let chosenArt = null;
  let chosenKey = '';

  for (let attempt = 0; attempt < 12; attempt += 1) {
    const entropy =
      Math.floor(Math.random() * 1000000) +
      Date.now() +
      nonce * 7919 +
      attempt * 104729;
    const lawIdx = Math.abs(entropy) % lawsWithArticles.length;
    const law = lawsWithArticles[lawIdx];
    const artIdx =
      Math.abs(Math.floor(entropy / 97) + attempt * 13) % law.articles.length;
    const art = law.articles[artIdx];
    const candidateKey = `${law.id || law.name}__${art?.num ?? artIdx}`;

    chosenLaw = law;
    chosenArt = art;
    chosenKey = candidateKey;

    if (!avoidKey || candidateKey !== avoidKey) {
      break;
    }
  }

  const rawNum = String(chosenArt?.num || '').trim();
  const formattedNum = rawNum
    ? /^第.+條/.test(rawNum)
      ? rawNum
      : `第 ${rawNum} 條`
    : '法條原文';

  return {
    key: chosenKey,
    lawName: chosenLaw?.name || '不動產相關法規',
    articleNum: formattedNum,
    articleText: String(chosenArt?.text || '').trim(),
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
  const [drawNonce, setDrawNonce] = useState(0);
  const [aiCard, setAiCard] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const lastArticleKeyRef = useRef('');

  // 每次開啟關卡時產生新隨機種子，並避開與上一條重複
  useEffect(() => {
    if (!open) {
      setRemaining(totalSeconds);
      return undefined;
    }

    setDrawNonce((n) => n + 1);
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

  const featured = useMemo(() => {
    if (!open) {
      return {
        key: '',
        lawName: '不動產相關法規',
        articleNum: '核心條文',
        articleText: '',
      };
    }
    return pickRandomArticle(lawLibrary, lastArticleKeyRef.current, drawNonce);
  }, [open, lawLibrary, drawNonce]);

  useEffect(() => {
    if (open && featured?.key) {
      lastArticleKeyRef.current = featured.key;
    }
  }, [open, featured?.key]);

  // 載入 AI 白話拆解（重點、迷思、考試陷阱）
  useEffect(() => {
    if (!open || !featured?.articleText) return undefined;

    let cancelled = false;
    setAiLoading(true);

    generateQuickLoginLawCard({
      lawName: featured.lawName,
      articleNum: featured.articleNum,
      articleText: featured.articleText,
    })
      .then((res) => {
        if (cancelled) return;
        if (res) {
          setAiCard({
            lawTitle:
              res.lawTitle || `${featured.lawName} ${featured.articleNum}`.trim(),
            plain: res.plain || '',
            myth: res.myth || '',
            examTip: res.examTip || '',
          });
        }
      })
      .catch(() => {
        // 由 service 內建智慧解析備援處理
      })
      .finally(() => {
        if (!cancelled) {
          setAiLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, featured.key, featured.lawName, featured.articleNum, featured.articleText]);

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
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border-2 border-amber-900/40 bg-[#fffdf7] p-5 sm:p-7 shadow-2xl space-y-4">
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
              先看原條文，再掌握重點、迷思與考試陷阱；倒數 {totalSeconds} 秒結束後才能繼續前行。
            </p>
          </div>

          <div className="shrink-0 rounded-2xl border-2 border-amber-900/25 bg-amber-900 px-3.5 py-2 text-center text-amber-50 min-w-[78px]">
            <div className="text-[10px] font-bold text-amber-200">悟道倒數</div>
            <div className="font-mono text-xl font-black leading-tight">
              {isCountdownFinished ? '完成' : `${remaining}s`}
            </div>
          </div>
        </div>

        {/* 1. 原條文區塊 */}
        <div className="rounded-2xl border-2 border-amber-900/20 bg-[#fffaf0] p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black text-amber-900">
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 text-amber-800 shrink-0" />
              <span>原條文｜{featured.lawName}</span>
            </span>
            <span className="rounded-full bg-amber-200/80 px-2.5 py-0.5 text-amber-950">
              {featured.articleNum}
            </span>
          </div>

          <div className="rounded-xl border-l-4 border-amber-900 border border-amber-900/10 bg-white p-3 text-xs sm:text-sm leading-7 font-semibold text-stone-900 whitespace-pre-line break-words">
            {featured.articleText || '請對照法規原文研讀本條要件與例外。'}
          </div>
        </div>

        {/* 2. AI 白話拆解：重點、迷思、考試陷阱 */}
        <div className="rounded-2xl border-2 border-sky-900/20 bg-gradient-to-b from-sky-50/70 to-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 border border-sky-300 px-3 py-0.5 text-[11px] font-black text-sky-950">
              <Sparkles className="h-3.5 w-3.5 text-sky-800 shrink-0" />
              <span>夫子白話拆解：重點．迷思．陷阱</span>
            </span>
            <span className="text-[11px] font-bold text-stone-500">
              {aiLoading ? '夫子拆解中…' : '考前防雷重點'}
            </span>
          </div>

          <div className="rounded-xl bg-white border border-sky-900/10 p-3 space-y-1">
            <div className="inline-flex items-center gap-1 text-xs font-black text-sky-950">
              <Lightbulb className="h-3.5 w-3.5 text-amber-600 shrink-0" />
              <span>核心重點提示</span>
            </div>
            <div className="text-xs sm:text-sm leading-relaxed text-stone-800 whitespace-pre-line break-words">
              {aiCard?.plain || '夫子正在整理本條關鍵要件與數字指標…'}
            </div>
          </div>

          {aiCard?.myth && (
            <div className="rounded-xl bg-amber-50/80 border border-amber-200 p-3 space-y-1">
              <div className="inline-flex items-center gap-1 text-xs font-black text-amber-950">
                <HelpCircle className="h-3.5 w-3.5 text-amber-800 shrink-0" />
                <span>常見備考迷思</span>
              </div>
              <div className="text-xs leading-relaxed text-stone-800 whitespace-pre-line break-words">
                {aiCard.myth}
              </div>
            </div>
          )}

          {aiCard?.examTip && (
            <div className="rounded-xl border border-rose-200 bg-rose-50/85 p-3 space-y-1">
              <div className="inline-flex items-center gap-1 text-xs font-black text-rose-950">
                <AlertTriangle className="h-3.5 w-3.5 text-rose-700 shrink-0" />
                <span>考試陷阱與例外提醒</span>
              </div>
              <div className="text-xs leading-relaxed font-semibold text-rose-950 whitespace-pre-line break-words">
                {aiCard.examTip}
              </div>
            </div>
          )}
        </div>

        {/* 底部鎖定與解鎖按鈕（倒數未結束嚴格禁止跳過） */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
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
                <span>尚餘 {remaining} 秒，倒數結束前不得跳過</span>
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
