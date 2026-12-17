import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Search,
  Sparkles,
  BookmarkPlus,
  CheckCircle2,
  RefreshCw,
  ExternalLink,
  AlertTriangle,
  Shuffle,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  ListFilter,
  Swords,
  Trash2,
} from 'lucide-react';
import { getDisplayArticleCount } from '../utils/lawLibrary.js';

const SAVED_AI_STORAGE_KEY = 'qbro_saved_law_ai_v1';

function loadSavedLawAiMap() {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(SAVED_AI_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveSavedLawAiMap(map) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SAVED_AI_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // 忽略儲存空間上限例外
  }
}

function formatFullArticleLabel(rawNum) {
  const s = String(rawNum || '').trim();
  if (!s) return '未標示條號';
  if (/^第.+條/.test(s)) return s;
  return `第 ${s} 條`;
}

function renderInlineHighlight(text, accentTextClass = 'text-amber-950') {
  const normalized = String(text || '')
    .replace(/\$\s*\\rightarrow\s*\$/g, ' → ')
    .replace(/\\rightarrow/g, ' → ')
    .replace(/\s*->\s*/g, ' → ');

  const tokens = normalized.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong
          key={idx}
          className={`font-black ${accentTextClass} bg-amber-100/80 px-1 py-0.5 rounded`}
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function RichLawSegment({ segment, segIndex }) {
  const isTrap =
    /陷阱|易錯|地雷|干擾/.test(segment?.badge || '') ||
    /陷阱|易錯|地雷|干擾/.test(segment?.title || '');

  const barClass = isTrap
    ? 'border-l-4 border-rose-700 bg-rose-50/90 text-rose-950'
    : segIndex === 0
    ? 'border-l-4 border-amber-800 bg-amber-100/80 text-amber-950'
    : 'border-l-4 border-sky-700 bg-sky-100/80 text-sky-950';

  const cardBorderClass = isTrap
    ? 'border-rose-200 bg-gradient-to-b from-rose-50/50 to-white'
    : segIndex === 0
    ? 'border-amber-900/20 bg-gradient-to-b from-[#fffdf7] to-[#fbf3e2]'
    : 'border-sky-900/20 bg-gradient-to-b from-sky-50/50 to-white';

  const accentTextClass = isTrap
    ? 'text-rose-950'
    : segIndex === 0
    ? 'text-amber-950'
    : 'text-sky-950';

  const paragraphs = Array.isArray(segment?.paragraphs)
    ? segment.paragraphs
    : [];

  return (
    <div
      className={`rounded-2xl border-2 p-4 sm:p-5 space-y-3 shadow-2xs ${cardBorderClass}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-black ${
            segment?.badgeClass ||
            (isTrap
              ? 'bg-rose-100 text-rose-950 border-rose-300'
              : 'bg-amber-100 text-amber-950 border-amber-300')
          }`}
        >
          {isTrap ? (
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>{segment?.badge || (isTrap ? '考場陷阱' : '白話拆解')}</span>
        </span>
      </div>

      {segment?.title && (
        <div
          className={`rounded-r-xl px-3.5 py-2 text-sm sm:text-base font-black tracking-wide ${barClass}`}
        >
          {renderInlineHighlight(segment.title, accentTextClass)}
        </div>
      )}

      <div className="space-y-2.5 text-sm sm:text-[15px] leading-7 text-stone-800">
        {paragraphs.map((line, i) => {
          const trimmed = String(line || '').trim();
          if (!trimmed) return null;

          if (/^#{1,4}\s+/.test(trimmed)) {
            return (
              <div
                key={i}
                className={`pt-1 text-sm sm:text-base font-black border-b border-stone-200 pb-1 ${accentTextClass}`}
              >
                {renderInlineHighlight(
                  trimmed.replace(/^#{1,4}\s+/, ''),
                  accentTextClass
                )}
              </div>
            );
          }

          if (/^[-*•]\s+/.test(trimmed)) {
            return (
              <div
                key={i}
                className="flex items-start gap-2.5 rounded-xl bg-white/90 border border-stone-200/80 px-3.5 py-2.5"
              >
                <span
                  className={`mt-2.5 h-2 w-2 rounded-full shrink-0 ${
                    isTrap ? 'bg-rose-700' : 'bg-amber-800'
                  }`}
                />
                <span className="flex-1 leading-7">
                  {renderInlineHighlight(
                    trimmed.replace(/^[-*•]\s+/, ''),
                    accentTextClass
                  )}
                </span>
              </div>
            );
          }

          return (
            <p
              key={i}
              className="rounded-xl bg-white/85 border border-stone-200/70 px-3.5 py-2.5 leading-7"
            >
              {renderInlineHighlight(trimmed, accentTextClass)}
            </p>
          );
        })}
      </div>
    </div>
  );
}

export default function LibraryScene({
  normalizedLawLibrary,
  defaultLaw,
  selectedLawId,
  setSelectedLawId,
  selectedChapter,
  setSelectedChapter,
  searchTerm,
  setSearchTerm,
  activeArticleNum,
  setActiveArticleNum,
  aiCache,
  aiLoadingKey,
  aiError,
  setAiError,
  drawnQuizByKey,
  drawnAnswerByKey,
  setDrawnAnswerByKey,
  onAskMaster,
  onRedrawInstantQuiz,
  onQuickSaveNote,
  onRecordWrongQuestion,
}) {
  const [savedAiMap, setSavedAiMap] = useState(loadSavedLawAiMap);
  const [savedNoticeKey, setSavedNoticeKey] = useState('');
  const [onlySavedMode, setOnlySavedMode] = useState(false);

  useEffect(() => {
    setSavedAiMap(loadSavedLawAiMap());
  }, []);

  const currentLaw = useMemo(() => {
    return (
      normalizedLawLibrary.find((l) => l.id === selectedLawId) ||
      defaultLaw ||
      normalizedLawLibrary[0]
    );
  }, [normalizedLawLibrary, selectedLawId, defaultLaw]);

  const chapters = useMemo(() => {
    const set = new Set(['全部']);
    (currentLaw?.articles || []).forEach((art) => {
      if (art?.chapter) set.add(art.chapter);
    });
    return Array.from(set);
  }, [currentLaw]);

  const filteredArticles = useMemo(() => {
    const kw = String(searchTerm || '').trim().toLowerCase();
    return (currentLaw?.articles || []).filter((art) => {
      if (selectedChapter !== '全部' && art.chapter !== selectedChapter) {
        return false;
      }
      if (onlySavedMode) {
        const artKey = `${currentLaw?.id}_${art.num}`;
        if (!savedAiMap[artKey]) return false;
      }
      if (kw) {
        const hay = `${art.num || ''} ${art.chapter || ''} ${art.text || ''}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [currentLaw, selectedChapter, searchTerm, onlySavedMode, savedAiMap]);

  const activeIndex = useMemo(() => {
    if (!filteredArticles.length) return -1;
    const found = filteredArticles.findIndex((a) => a.num === activeArticleNum);
    return found >= 0 ? found : 0;
  }, [filteredArticles, activeArticleNum]);

  const activeArticle =
    activeIndex >= 0 ? filteredArticles[activeIndex] : null;

  const cacheKey = activeArticle
    ? `${currentLaw?.id}_${activeArticle.num}`
    : '';

  const savedAiResult = cacheKey ? savedAiMap[cacheKey] : null;
  const freshAiResult = cacheKey ? aiCache[cacheKey] : null;
  const displayedAiResult = freshAiResult || savedAiResult || null;
  const isUsingSavedCache = Boolean(savedAiResult && !freshAiResult);
  const isLoading = Boolean(cacheKey && aiLoadingKey === cacheKey);

  const drawnQuiz = cacheKey ? drawnQuizByKey[cacheKey] : null;
  const selectedQuizOpt = cacheKey ? drawnAnswerByKey[cacheKey] : undefined;

  const currentLawSavedCount = useMemo(() => {
    return Object.keys(savedAiMap).filter((k) =>
      k.startsWith(`${currentLaw?.id}_`)
    ).length;
  }, [savedAiMap, currentLaw]);

  const totalLawArticles = (currentLaw?.articles || []).length;
  const remainingArticles = Math.max(0, totalLawArticles - currentLawSavedCount);
  const progressPercent =
    totalLawArticles > 0
      ? Math.min(100, Math.round((currentLawSavedCount / totalLawArticles) * 100))
      : 0;

  const handleSaveAiToNotesAndCache = async () => {
    if (!currentLaw || !activeArticle || !displayedAiResult || !cacheKey) return;

    const nextMap = {
      ...savedAiMap,
      [cacheKey]: {
        ...displayedAiResult,
        savedAt: new Date().toISOString(),
        lawName: currentLaw.name,
        articleNum: activeArticle.num,
      },
    };
    setSavedAiMap(nextMap);
    saveSavedLawAiMap(nextMap);

    if (typeof onQuickSaveNote === 'function') {
      const segmentText = (displayedAiResult.plainSegments || [])
        .map((seg) => {
          const body = (seg.paragraphs || []).join('\n');
          return `〔${seg.title || seg.badge || '重點'}〕\n${body}`;
        })
        .join('\n\n');

      const snippet = [
        `【藏經閣收藏｜${currentLaw.name} ${activeArticle.num}】`,
        `條文原文：${activeArticle.text}`,
        segmentText,
      ]
        .filter(Boolean)
        .join('\n\n');

      await onQuickSaveNote(snippet, { subject: currentLaw.category });
    }

    setSavedNoticeKey(cacheKey);
    setTimeout(() => setSavedNoticeKey(''), 2500);
  };

  // 手動刪除單一條文的已收藏解析
  const handleDeleteSavedArticle = () => {
    if (!cacheKey || !savedAiMap[cacheKey]) return;
    const nextMap = { ...savedAiMap };
    delete nextMap[cacheKey];
    setSavedAiMap(nextMap);
    saveSavedLawAiMap(nextMap);
  };

  // 手動清除目前這部法規的所有收藏解析
  const handleClearCurrentLawSaved = () => {
    if (!currentLaw?.id || currentLawSavedCount === 0) return;
    const prefix = `${currentLaw.id}_`;
    const nextMap = {};
    Object.entries(savedAiMap).forEach(([k, v]) => {
      if (!k.startsWith(prefix)) {
        nextMap[k] = v;
      }
    });
    setSavedAiMap(nextMap);
    saveSavedLawAiMap(nextMap);
  };

  const handleStepArticle = (delta) => {
    if (!filteredArticles.length || activeIndex < 0) return;
    const nextIdx = activeIndex + delta;
    if (nextIdx >= 0 && nextIdx < filteredArticles.length) {
      setActiveArticleNum(filteredArticles[nextIdx].num);
      if (setAiError) setAiError('');
    }
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-amber-900/10 pb-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <BookOpen className="h-5 w-5 text-amber-800 shrink-0 mt-0.5" />
            <h1 className="text-base sm:text-xl font-black text-amber-950 leading-snug break-words">
              藏經閣．逐條法典與夫子白話拆解
            </h1>
          </div>
          {currentLaw?.mojUrl && (
            <a
              href={currentLaw.mojUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-800 hover:text-amber-950 whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <span>全國法規資料庫原文</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            value={selectedLawId}
            onChange={(e) => {
              const nextId = e.target.value;
              setSelectedLawId(nextId);
              setSelectedChapter('全部');
              setSearchTerm('');
              setOnlySavedMode(false);
              const target = normalizedLawLibrary.find((l) => l.id === nextId);
              setActiveArticleNum(target?.articles?.[0]?.num || '');
              if (setAiError) setAiError('');
            }}
            className="min-h-[40px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs sm:text-sm font-bold text-stone-900 focus:border-amber-700 focus:outline-none"
          >
            {normalizedLawLibrary.map((law) => (
              <option key={law.id} value={law.id}>
                {law.name}（{getDisplayArticleCount(law)} 條）
              </option>
            ))}
          </select>

          <select
            value={selectedChapter}
            onChange={(e) => setSelectedChapter(e.target.value)}
            className="min-h-[40px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-stone-800 focus:border-amber-700 focus:outline-none"
          >
            {chapters.map((ch) => (
              <option key={ch} value={ch}>
                {ch === '全部' ? '全部章節' : ch}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="搜尋條號或關鍵字（如：優先購買）"
              className="w-full min-h-[40px] rounded-xl border border-stone-300 bg-white pl-9 pr-3 py-2 text-xs sm:text-sm focus:border-amber-700 focus:outline-none"
            />
          </div>
        </div>

        {/* 國考修煉壓力條 */}
        <div className="rounded-2xl border border-amber-900/20 bg-gradient-to-r from-[#fffaf0] to-[#f8ebd2]/70 p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
            <div className="flex items-center gap-1.5 font-black text-amber-950">
              <Swords className="h-4 w-4 text-amber-800 shrink-0" />
              <span className="whitespace-nowrap">
                {activeIndex >= 0
                  ? `正啃第 ${activeIndex + 1} / ${filteredArticles.length} 條`
                  : '無符合條文'}
              </span>
            </div>
            <span className="text-[11px] font-black text-amber-900 whitespace-nowrap">
              已收錄 {currentLawSavedCount} / {totalLawArticles} 條（{progressPercent}%）
            </span>
          </div>

          <div className="text-[11px] font-extrabold text-rose-800">
            本典剩餘 {remainingArticles} 條未收藏
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-amber-950/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-700 to-emerald-700 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* 精簡條號跳轉列 */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#fffaf0] border border-amber-900/15 p-2.5">
          <div className="flex items-center gap-1.5 flex-1 min-w-[210px]">
            <ListFilter className="h-4 w-4 text-amber-800 shrink-0" />
            <select
              value={activeArticle?.num || ''}
              onChange={(e) => {
                setActiveArticleNum(e.target.value);
                if (setAiError) setAiError('');
              }}
              aria-label="快速跳轉條號"
              className="flex-1 min-h-[36px] rounded-xl border border-amber-900/20 bg-white px-2.5 py-1 text-xs font-black text-amber-950 focus:border-amber-700 focus:outline-none"
            >
              {filteredArticles.length === 0 ? (
                <option value="">無符合條文</option>
              ) : (
                filteredArticles.map((art) => {
                  const hasSaved = Boolean(
                    savedAiMap[`${currentLaw?.id}_${art.num}`]
                  );
                  return (
                    <option key={art.num} value={art.num}>
                      {formatFullArticleLabel(art.num)} {hasSaved ? '★已藏' : ''}
                    </option>
                  );
                })
              )}
            </select>

            <button
              type="button"
              onClick={() => handleStepArticle(-1)}
              disabled={activeIndex <= 0}
              aria-label="上一條"
              className="min-h-[36px] inline-flex items-center justify-center rounded-xl border border-amber-900/20 bg-white px-2 text-xs font-extrabold text-amber-950 hover:bg-amber-100/60 disabled:opacity-40 cursor-pointer shrink-0"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => handleStepArticle(1)}
              disabled={
                activeIndex < 0 || activeIndex >= filteredArticles.length - 1
              }
              aria-label="下一條"
              className="min-h-[36px] inline-flex items-center justify-center rounded-xl border border-amber-900/20 bg-white px-2 text-xs font-extrabold text-amber-950 hover:bg-amber-100/60 disabled:opacity-40 cursor-pointer shrink-0"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOnlySavedMode((prev) => !prev)}
              className={`min-h-[34px] rounded-xl px-2.5 py-1 text-[11px] font-black transition cursor-pointer whitespace-nowrap ${
                onlySavedMode
                  ? 'bg-emerald-800 text-emerald-50'
                  : 'bg-emerald-50 text-emerald-950 border border-emerald-700/25 hover:bg-emerald-100'
              }`}
            >
              只看已收藏（{currentLawSavedCount}）
            </button>

            {onlySavedMode && currentLawSavedCount > 0 && (
              <button
                type="button"
                onClick={handleClearCurrentLawSaved}
                className="min-h-[34px] inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-2.5 py-1 text-[11px] font-black text-rose-900 hover:bg-rose-100 cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" />
                <span>清除本典收藏</span>
              </button>
            )}
          </div>
        </div>

        {/* 完整「第 X 條」快選格 */}
        {filteredArticles.length > 0 && (
          <div className="max-h-32 overflow-y-auto rounded-2xl border border-amber-900/10 bg-[#fffdf9] p-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-1.5">
              {filteredArticles.map((art) => {
                const isActive = activeArticle?.num === art.num;
                const hasSaved = Boolean(
                  savedAiMap[`${currentLaw?.id}_${art.num}`]
                );
                const fullLabel = formatFullArticleLabel(art.num);
                return (
                  <button
                    key={art.num}
                    type="button"
                    onClick={() => {
                      setActiveArticleNum(art.num);
                      if (setAiError) setAiError('');
                    }}
                    className={`min-h-[34px] rounded-lg px-2 py-1 text-[11px] sm:text-xs font-extrabold truncate transition cursor-pointer ${
                      isActive
                        ? 'bg-amber-900 text-amber-50 shadow-2xs font-black'
                        : hasSaved
                        ? 'bg-emerald-100/90 text-emerald-950 border border-emerald-700/30 hover:bg-emerald-200/70'
                        : 'bg-white text-stone-800 border border-amber-900/15 hover:bg-amber-50'
                    }`}
                    title={fullLabel}
                  >
                    {fullLabel}
                    {hasSaved && !isActive ? ' ★' : ''}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* 條文原文與 AI 拆解 */}
      {!activeArticle ? (
        <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-8 text-center text-xs text-stone-500">
          目前篩選條件下沒有符合的條文，可切換章節或取消「只看已收藏」。
        </div>
      ) : (
        <div className="space-y-4">
          <article className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/10 pb-3">
              <div className="space-y-0.5">
                <div className="text-xs font-extrabold text-amber-800">
                  {currentLaw?.name}{' '}
                  {activeArticle.chapter ? `｜ ${activeArticle.chapter}` : ''}
                </div>
                <h2 className="text-lg sm:text-xl font-black text-amber-950">
                  {formatFullArticleLabel(activeArticle.num)}
                </h2>
              </div>

              {savedAiResult && (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 border border-emerald-300 px-3 py-1 text-[11px] font-black text-emerald-950">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-800 shrink-0" />
                    <span>已收藏解析・免消耗 Token</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleDeleteSavedArticle}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-50 px-2.5 py-1 text-[11px] font-black text-rose-900 hover:bg-rose-100 cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5 shrink-0" />
                    <span>刪除收藏</span>
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-2xl border-l-4 border-amber-900 bg-[#fffdf7] border border-amber-900/15 p-4 text-sm sm:text-base font-semibold leading-8 text-stone-900 whitespace-pre-line break-words">
              {activeArticle.text}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              {isUsingSavedCache ? (
                <>
                  <button
                    type="button"
                    onClick={handleSaveAiToNotesAndCache}
                    className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-black text-emerald-50 hover:bg-emerald-900 cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>
                      {savedNoticeKey === cacheKey
                        ? '已再次同步至隨身秘笈！'
                        : '已優先載入收藏解析（點此再存一份筆記）'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onAskMaster(currentLaw, activeArticle, true)}
                    disabled={isLoading}
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-900/25 bg-white px-4 py-2 text-xs font-extrabold text-stone-700 hover:bg-amber-50 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isLoading ? 'animate-spin' : ''
                      }`}
                    />
                    <span>{isLoading ? '生成中...' : '重跑 AI 覆蓋（耗 Token）'}</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      onAskMaster(currentLaw, activeArticle, Boolean(freshAiResult))
                    }
                    disabled={isLoading}
                    className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-900 to-amber-800 px-4 py-2.5 text-xs sm:text-sm font-black text-amber-50 shadow hover:brightness-110 disabled:opacity-60 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin shrink-0" />
                        <span>夫子正在白話拆解與準備情境...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 text-amber-300 shrink-0" />
                        <span>
                          {freshAiResult
                            ? '重新請夫子白話解說與情境'
                            : '請夫子白話解說與情境'}
                        </span>
                      </>
                    )}
                  </button>

                  {displayedAiResult && (
                    <button
                      type="button"
                      onClick={handleSaveAiToNotesAndCache}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-emerald-700/40 bg-emerald-50 px-4 py-2.5 text-xs font-black text-emerald-950 hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
                    >
                      {savedNoticeKey === cacheKey ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                          <span>已收納並快取！</span>
                        </>
                      ) : (
                        <>
                          <BookmarkPlus className="h-4 w-4 text-emerald-800 shrink-0" />
                          <span>收納進隨身秘笈（下次免 AI）</span>
                        </>
                      )}
                    </button>
                  )}
                </>
              )}
            </div>

            {aiError && (
              <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-bold text-rose-900">
                {aiError}
              </div>
            )}

            {displayedAiResult && (
              <div className="space-y-3.5 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-stone-500">
                  <span>
                    {isUsingSavedCache
                      ? '來源：已收藏秘笈快取（未消耗本次 API Token）'
                      : `來源：AI 夫子即時解析（模型：${displayedAiResult.usedModel || 'Gemini'}）`}
                  </span>
                </div>

                {(displayedAiResult.plainSegments || []).map((seg, idx) => (
                  <RichLawSegment key={idx} segment={seg} segIndex={idx} />
                ))}
              </div>
            )}
          </article>

          {drawnQuiz && (
            <section className="rounded-2xl sm:rounded-3xl border-2 border-sky-900/20 bg-gradient-to-b from-sky-50/70 to-white p-4 sm:p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs sm:text-sm font-black text-sky-950">
                  隨堂歷屆試題抽考
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onRedrawInstantQuiz(cacheKey, currentLaw, activeArticle)
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-900/20 bg-white px-2.5 py-1 text-xs font-bold text-sky-900 hover:bg-sky-50 cursor-pointer"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>換一題</span>
                </button>
              </div>

              <div className="text-xs sm:text-sm font-bold text-stone-900 leading-relaxed">
                {drawnQuiz.question}
              </div>

              <div className="space-y-1.5">
                {(drawnQuiz.options || []).map((opt, idx) => {
                  const chosen = selectedQuizOpt === idx;
                  const isAns =
                    drawnQuiz.answerIndex === idx || drawnQuiz.answer === idx;
                  const showResult = selectedQuizOpt !== undefined;

                  let btnStyle =
                    'border-stone-200 bg-white text-stone-800 hover:bg-sky-50';
                  if (showResult) {
                    if (isAns) {
                      btnStyle =
                        'border-emerald-600 bg-emerald-50 text-emerald-950 font-black';
                    } else if (chosen && !isAns) {
                      btnStyle =
                        'border-rose-500 bg-rose-50 text-rose-950 font-bold';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setDrawnAnswerByKey((prev) => ({
                          ...prev,
                          [cacheKey]: idx,
                        }));
                        if (!isAns && onRecordWrongQuestion && drawnQuiz.id) {
                          onRecordWrongQuestion(drawnQuiz.id);
                        }
                      }}
                      className={`w-full text-left rounded-xl border-2 px-3.5 py-2.5 text-xs sm:text-sm transition cursor-pointer ${btnStyle}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
