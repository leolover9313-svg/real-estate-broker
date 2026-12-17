import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  ChevronDown,
  ChevronUp,
  ArrowUp,
  ListFilter,
  Swords,
  Trash2,
  SlidersHorizontal,
} from 'lucide-react';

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

function formatArticleSpanHint(articles = []) {
  if (!Array.isArray(articles) || articles.length === 0) return '';
  const firstLabel = formatFullArticleLabel(articles[0]?.num);
  const lastLabel = formatFullArticleLabel(articles[articles.length - 1]?.num);
  return `條號範圍：${firstLabel} ～ ${lastLabel}（含增訂子條，故條次可能大於末條編號）`;
}

function escapeRegExp(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stripLatexAndQuoteArtifacts(raw) {
  let s = String(raw || '');
  s = s.replace(/\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '$1/$2');
  s = s.replace(/\$\$([\s\S]*?)\$\$/g, '$1');
  s = s.replace(/\$([^$\n]+)\$/g, '$1');
  s = s.replace(/\\rightarrow/g, ' → ');
  s = s.replace(/\\[a-zA-Z]+/g, '');
  s = s.replace(/[{}]/g, '');
  s = s.replace(/^\s*>\s*(?:⚠️\s*)?/gm, '');
  s = s.replace(/⚠️/g, '');
  return s;
}

function renderHighlightedText(
  text,
  {
    keyword = '',
    accentTextClass = 'text-amber-950',
    highlightBgClass = 'bg-amber-200/90 text-amber-950',
  } = {}
) {
  const normalized = stripLatexAndQuoteArtifacts(text).replace(/\s*->\s*/g, ' → ');

  const cleanKw = String(keyword || '').trim();
  if (cleanKw) {
    const regex = new RegExp(`(${escapeRegExp(cleanKw)})`, 'gi');
    const parts = normalized.split(regex);
    return parts.map((part, idx) => {
      if (!part) return null;
      if (part.toLowerCase() === cleanKw.toLowerCase()) {
        return (
          <mark
            key={idx}
            className={`rounded px-1 py-0.2 font-black ${highlightBgClass}`}
          >
            {part}
          </mark>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  }

  const tokens = normalized
    .split(/(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g)
    .filter(Boolean);

  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong
          key={idx}
          className={`font-black ${accentTextClass} bg-amber-100/85 px-1 py-0.5 rounded`}
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className={`italic font-bold ${accentTextClass}`}>
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <span
          key={idx}
          className="font-mono text-[0.9em] font-bold text-amber-950 bg-stone-100 border border-stone-300/80 rounded px-1 py-0.5"
        >
          {part.slice(1, -1)}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part.replace(/\*/g, '')}</React.Fragment>;
  });
}

function extractMatchSnippet(text, keyword, radius = 28) {
  const plain = stripLatexAndQuoteArtifacts(text).replace(/\s+/g, ' ').trim();
  if (!plain) return '';
  const kw = String(keyword || '').trim();
  if (!kw) {
    return plain.length > radius * 2 ? `${plain.slice(0, radius * 2)}…` : plain;
  }

  const lowerPlain = plain.toLowerCase();
  const lowerKw = kw.toLowerCase();
  const hitIdx = lowerPlain.indexOf(lowerKw);
  if (hitIdx < 0) {
    return plain.length > radius * 2 ? `${plain.slice(0, radius * 2)}…` : plain;
  }

  const start = Math.max(0, hitIdx - radius);
  const end = Math.min(plain.length, hitIdx + kw.length + radius);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < plain.length ? '…' : '';
  return `${prefix}${plain.slice(start, end)}${suffix}`;
}

function MarkdownBlockRenderer({
  paragraphs = [],
  isTrap = false,
  accentTextClass = 'text-amber-950',
}) {
  const lines = [];
  paragraphs.forEach((p) => {
    stripLatexAndQuoteArtifacts(p)
      .split(/\r?\n/)
      .forEach((ln) => lines.push(ln));
  });

  const elements = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = String(raw || '').trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (/^\|.+\|$/.test(trimmed)) {
      const tableLines = [];
      while (
        i < lines.length &&
        /^\|.+\|$/.test(String(lines[i] || '').trim())
      ) {
        tableLines.push(String(lines[i]).trim());
        i += 1;
      }

      const parsedRows = tableLines
        .filter((row) => !/^\|[\s:|-]+\|$/.test(row))
        .map((row) =>
          row
            .slice(1, -1)
            .split('|')
            .map((cell) => cell.trim())
        );

      if (parsedRows.length > 0) {
        const headerRow = parsedRows[0];
        const bodyRows = parsedRows.slice(1);
        elements.push(
          <div
            key={`tbl-${i}`}
            className="overflow-x-auto rounded-xl border border-amber-900/20 bg-white shadow-2xs"
          >
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className={isTrap ? 'bg-rose-100/80' : 'bg-amber-100/80'}>
                  {headerRow.map((cell, cIdx) => (
                    <th
                      key={cIdx}
                      className={`border-b border-amber-900/15 px-3 py-2 font-black whitespace-nowrap ${accentTextClass}`}
                    >
                      {renderHighlightedText(cell, { accentTextClass })}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bodyRows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className="border-b border-stone-200/70 last:border-b-0 even:bg-amber-50/30"
                  >
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="px-3 py-2 leading-relaxed text-stone-800"
                      >
                        {renderHighlightedText(cell, { accentTextClass })}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      elements.push(
        <hr
          key={`hr-${i}`}
          className={`my-3 border-t-2 border-dashed ${
            isTrap ? 'border-rose-200' : 'border-amber-900/15'
          }`}
        />
      );
      i += 1;
      continue;
    }

    if (/^#{1,4}\s+/.test(trimmed)) {
      const level = trimmed.match(/^(#{1,4})\s+/)[1].length;
      const content = trimmed.replace(/^#{1,4}\s+/, '');
      const headingSize =
        level <= 2 ? 'text-base sm:text-lg' : 'text-sm sm:text-base';
      elements.push(
        <div
          key={`h-${i}`}
          className={`pt-2 pb-1 font-black border-b ${
            isTrap ? 'border-rose-200' : 'border-stone-200'
          } ${headingSize} ${accentTextClass}`}
        >
          {renderHighlightedText(content, { accentTextClass })}
        </div>
      );
      i += 1;
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const numMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
      elements.push(
        <div
          key={`ol-${i}`}
          className="flex items-start gap-2.5 rounded-xl bg-white/95 border border-stone-200/80 px-3.5 py-2.5"
        >
          <span
            className={`inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-md px-1 text-[11px] font-black text-white shrink-0 mt-1 ${
              isTrap ? 'bg-rose-700' : 'bg-amber-800'
            }`}
          >
            {numMatch[1]}
          </span>
          <span className="flex-1 leading-7">
            {renderHighlightedText(numMatch[2], { accentTextClass })}
          </span>
        </div>
      );
      i += 1;
      continue;
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      elements.push(
        <div
          key={`ul-${i}`}
          className="flex items-start gap-2.5 rounded-xl bg-white/90 border border-stone-200/80 px-3.5 py-2.5"
        >
          <span
            className={`mt-2.5 h-2 w-2 rounded-full shrink-0 ${
              isTrap ? 'bg-rose-700' : 'bg-amber-800'
            }`}
          />
          <span className="flex-1 leading-7">
            {renderHighlightedText(trimmed.replace(/^[-*•]\s+/, ''), {
              accentTextClass,
            })}
          </span>
        </div>
      );
      i += 1;
      continue;
    }

    elements.push(
      <p
        key={`p-${i}`}
        className="rounded-xl bg-white/85 border border-stone-200/70 px-3.5 py-2.5 leading-7"
      >
        {renderHighlightedText(trimmed, { accentTextClass })}
      </p>
    );
    i += 1;
  }

  return (
    <div className="space-y-2.5 text-sm sm:text-[15px] text-stone-800">
      {elements}
    </div>
  );
}

function RichLawSegment({ segment, segIndex }) {
  const cleanBadge = stripLatexAndQuoteArtifacts(segment?.badge || '').trim();
  const cleanTitle = stripLatexAndQuoteArtifacts(segment?.title || '').trim();

  const isTrap =
    /陷阱|易錯|地雷|干擾|例外/.test(cleanBadge) ||
    /陷阱|易錯|地雷|干擾|例外/.test(cleanTitle);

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
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-black tracking-wide ${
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
          <span>{cleanBadge || (isTrap ? '考場陷阱與例外' : '白話拆解')}</span>
        </span>
      </div>

      {cleanTitle && (
        <div
          className={`rounded-r-xl px-3.5 py-2 text-sm sm:text-base font-black tracking-wide ${barClass}`}
        >
          {renderHighlightedText(cleanTitle, { accentTextClass })}
        </div>
      )}

      <MarkdownBlockRenderer
        paragraphs={paragraphs}
        isTrap={isTrap}
        accentTextClass={accentTextClass}
      />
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
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mobileToolbarOpen, setMobileToolbarOpen] = useState(false);
  const [asideScrolledDown, setAsideScrolledDown] = useState(false);
  const asideRef = useRef(null);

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

  const cleanKeyword = String(searchTerm || '').trim();

  const filteredArticles = useMemo(() => {
    const kw = cleanKeyword.toLowerCase();
    return (currentLaw?.articles || []).filter((art) => {
      if (selectedChapter !== '全部' && art.chapter !== selectedChapter) {
        return false;
      }
      if (onlySavedMode) {
        const artKey = `${currentLaw?.id}_${art.num}`;
        if (!savedAiMap[artKey]) return false;
      }
      if (kw) {
        const hay = `${art.num || ''} ${art.chapter || ''} ${
          art.text || ''
        }`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [currentLaw, selectedChapter, cleanKeyword, onlySavedMode, savedAiMap]);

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

  const totalLawArticles = (currentLaw?.articles || []).length;
  const currentLawSavedCount = useMemo(() => {
    return Object.keys(savedAiMap).filter((k) =>
      k.startsWith(`${currentLaw?.id}_`)
    ).length;
  }, [savedAiMap, currentLaw]);
  const remainingArticles = Math.max(0, totalLawArticles - currentLawSavedCount);
  const progressPercent =
    totalLawArticles > 0
      ? Math.min(100, Math.round((currentLawSavedCount / totalLawArticles) * 100))
      : 0;
  const articleSpanHint = useMemo(
    () => formatArticleSpanHint(currentLaw?.articles || []),
    [currentLaw]
  );

  useEffect(() => {
    const el = asideRef.current;
    if (!el) return undefined;
    const onAsideScroll = () => {
      setAsideScrolledDown(el.scrollTop > 160);
    };
    el.addEventListener('scroll', onAsideScroll, { passive: true });
    onAsideScroll();
    return () => el.removeEventListener('scroll', onAsideScroll);
  }, [filteredArticles.length, selectedLawId]);

  const handleScrollLibraryTop = () => {
    if (asideRef.current) {
      asideRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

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

  const handleDeleteSavedArticle = () => {
    if (!cacheKey || !savedAiMap[cacheKey]) return;
    const nextMap = { ...savedAiMap };
    delete nextMap[cacheKey];
    setSavedAiMap(nextMap);
    saveSavedLawAiMap(nextMap);
  };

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

  const handleSelectArticle = (num) => {
    setActiveArticleNum(num);
    if (setAiError) setAiError('');
    setMobileDrawerOpen(false);
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-3.5 sm:p-5 shadow-sm space-y-2.5 sm:space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-amber-900/10 pb-2.5 sm:pb-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <BookOpen className="h-5 w-5 text-amber-800 shrink-0 mt-0.5" />
            <div className="space-y-0.5 min-w-0">
              <h1 className="text-base sm:text-xl font-black text-amber-950 leading-snug break-words">
                藏經閣．逐條法典與夫子白話拆解
              </h1>
              <p className="text-[11px] font-bold text-stone-600">
                {currentLaw?.name}｜共 {totalLawArticles} 條次（含增訂子條）
              </p>
            </div>
          </div>
          {currentLaw?.mojUrl && (
            <a
              href={currentLaw.mojUrl}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1 text-xs font-extrabold text-amber-800 hover:text-amber-950 whitespace-nowrap shrink-0"
            >
              <span>全國法規資料庫原文</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </a>
          )}
        </div>

        <div className="sm:hidden flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setMobileToolbarOpen((prev) => !prev)}
            className="min-h-[34px] inline-flex items-center gap-1.5 rounded-xl border border-amber-900/25 bg-[#fffaf0] px-3 py-1.5 text-xs font-black text-amber-950 hover:bg-amber-100/70 cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-amber-800 shrink-0" />
            <span>
              {mobileToolbarOpen ? '收合搜尋與目錄' : '搜尋／法典／目錄'}
            </span>
            {mobileToolbarOpen ? (
              <ChevronUp className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 shrink-0" />
            )}
          </button>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-black text-amber-900 whitespace-nowrap">
              {activeIndex >= 0
                ? `${activeIndex + 1}/${filteredArticles.length}`
                : '0/0'}
            </span>
            <button
              type="button"
              onClick={() => handleStepArticle(-1)}
              disabled={activeIndex <= 0}
              aria-label="上一條"
              className="min-h-[34px] inline-flex items-center justify-center rounded-xl border border-amber-900/20 bg-white px-2 text-xs font-extrabold text-amber-950 disabled:opacity-40 cursor-pointer"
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
              className="min-h-[34px] inline-flex items-center justify-center rounded-xl border border-amber-900/20 bg-white px-2 text-xs font-extrabold text-amber-950 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className={`${mobileToolbarOpen ? 'block' : 'hidden'} sm:block space-y-3`}>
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
              {normalizedLawLibrary.map((law) => {
                const dynCount = (law.articles || []).length;
                return (
                  <option key={law.id} value={law.id}>
                    {law.name}（共 {dynCount} 條次，含增訂子條）
                  </option>
                );
              })}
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

          <div className="rounded-2xl border border-amber-900/20 bg-gradient-to-r from-[#fffaf0] to-[#f8ebd2]/70 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
              <div className="flex items-center gap-1.5 font-black text-amber-950">
                <Swords className="h-4 w-4 text-amber-800 shrink-0" />
                <span className="whitespace-nowrap">
                  {activeIndex >= 0
                    ? `目前第 ${activeIndex + 1} / ${filteredArticles.length} 條次`
                    : '無符合條文'}
                </span>
              </div>
              <span className="text-[11px] font-black text-amber-900 whitespace-nowrap">
                已收錄 {currentLawSavedCount} / {totalLawArticles} 條次（{progressPercent}%）
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-extrabold text-rose-800">
              <span>
                本典共 {totalLawArticles} 條次（含增訂子條），剩餘 {remainingArticles} 條次未收藏
              </span>
              {articleSpanHint && (
                <span className="text-stone-600 font-bold">{articleSpanHint}</span>
              )}
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-amber-950/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-700 to-emerald-700 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#fffaf0] border border-amber-900/15 p-2.5">
            <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
              <ListFilter className="h-4 w-4 text-amber-800 shrink-0" />
              <select
                value={activeArticle?.num || ''}
                onChange={(e) => handleSelectArticle(e.target.value)}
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
                    const snippet = cleanKeyword
                      ? ` — ${extractMatchSnippet(art.text, cleanKeyword, 14)}`
                      : '';
                    return (
                      <option key={art.num} value={art.num}>
                        {formatFullArticleLabel(art.num)}
                        {hasSaved ? ' ★已藏' : ''}
                        {snippet}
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

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen((prev) => !prev)}
                className="lg:hidden min-h-[34px] inline-flex items-center gap-1 rounded-xl border border-amber-900/25 bg-white px-2.5 py-1 text-[11px] font-black text-amber-950 hover:bg-amber-50 cursor-pointer whitespace-nowrap"
              >
                <span>條文目錄（{filteredArticles.length} 條次）</span>
                {mobileDrawerOpen ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>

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

          {mobileDrawerOpen && (
            <div className="lg:hidden max-h-64 overflow-y-auto rounded-2xl border-2 border-amber-900/20 bg-[#fffdf9] p-2.5 space-y-1.5">
              {filteredArticles.length === 0 ? (
                <div className="p-3 text-center text-xs text-stone-500">
                  無符合條文
                </div>
              ) : (
                filteredArticles.map((art) => {
                  const isActive = activeArticle?.num === art.num;
                  const hasSaved = Boolean(
                    savedAiMap[`${currentLaw?.id}_${art.num}`]
                  );
                  const fullLabel = formatFullArticleLabel(art.num);
                  const snippet = extractMatchSnippet(art.text, cleanKeyword, 24);

                  return (
                    <button
                      key={art.num}
                      type="button"
                      onClick={() => handleSelectArticle(art.num)}
                      className={`w-full text-left rounded-xl px-3 py-2 text-xs transition cursor-pointer space-y-0.5 ${
                        isActive
                          ? 'bg-amber-900 text-amber-50 font-black'
                          : 'bg-white text-stone-800 border border-amber-900/10 hover:bg-amber-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-black">{fullLabel}</span>
                        {hasSaved && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                              isActive
                                ? 'bg-emerald-300 text-emerald-950'
                                : 'bg-emerald-100 text-emerald-900'
                            }`}
                          >
                            已藏
                          </span>
                        )}
                      </div>
                      {cleanKeyword && snippet && (
                        <div
                          className={`text-[11px] leading-snug ${
                            isActive ? 'text-amber-100' : 'text-stone-600'
                          }`}
                        >
                          {renderHighlightedText(snippet, {
                            keyword: cleanKeyword,
                            highlightBgClass: isActive
                              ? 'bg-amber-300 text-amber-950'
                              : 'bg-amber-200/90 text-amber-950',
                          })}
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="hidden lg:block lg:col-span-4 relative">
          <aside
            ref={asideRef}
            className="rounded-3xl border-2 border-amber-900/15 bg-white p-3.5 shadow-sm space-y-2 max-h-[75vh] overflow-y-auto"
          >
            <div className="text-[11px] font-extrabold text-amber-900 px-1 pb-1.5 border-b border-amber-900/10 flex items-center justify-between">
              <span>符合條文（{filteredArticles.length} 條次）</span>
              <span className="text-emerald-800">
                已收藏 {currentLawSavedCount} / {totalLawArticles} 條次
              </span>
            </div>

            {filteredArticles.length === 0 ? (
              <div className="p-4 text-center text-xs text-stone-500">
                目前篩選條件下沒有符合的條文。
              </div>
            ) : (
              <div className="space-y-1.5">
                {filteredArticles.map((art) => {
                  const isActive = activeArticle?.num === art.num;
                  const hasSaved = Boolean(
                    savedAiMap[`${currentLaw?.id}_${art.num}`]
                  );
                  const fullLabel = formatFullArticleLabel(art.num);
                  const snippet = cleanKeyword
                    ? extractMatchSnippet(art.text, cleanKeyword, 26)
                    : '';

                  return (
                    <button
                      key={art.num}
                      type="button"
                      onClick={() => handleSelectArticle(art.num)}
                      className={`w-full text-left rounded-xl px-3 py-2 text-xs transition cursor-pointer space-y-0.5 ${
                        isActive
                          ? 'bg-amber-900 text-amber-50 font-black shadow-2xs'
                          : 'bg-[#fffdf8] text-stone-800 border border-amber-900/10 hover:bg-amber-50 font-bold'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate">{fullLabel}</span>
                        {hasSaved && (
                          <span
                            className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                              isActive
                                ? 'bg-emerald-300 text-emerald-950'
                                : 'bg-emerald-100 text-emerald-900'
                            }`}
                          >
                            已藏
                          </span>
                        )}
                      </div>
                      {cleanKeyword && snippet && (
                        <div
                          className={`text-[11px] leading-snug ${
                            isActive ? 'text-amber-100' : 'text-stone-600'
                          }`}
                        >
                          {renderHighlightedText(snippet, {
                            keyword: cleanKeyword,
                            highlightBgClass: isActive
                              ? 'bg-amber-300 text-amber-950'
                              : 'bg-amber-200/90 text-amber-950',
                          })}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {asideScrolledDown && (
            <button
              type="button"
              onClick={handleScrollLibraryTop}
              aria-label="回到條文清單頂部"
              title="回到條文清單頂部"
              className="absolute bottom-4 right-5 z-20 inline-flex items-center gap-1 rounded-full border border-amber-900/30 bg-amber-900 px-3 py-1.5 text-[11px] font-black text-amber-50 shadow-md hover:bg-amber-950 cursor-pointer"
            >
              <ArrowUp className="h-3.5 w-3.5 shrink-0" />
              <span>回頂部</span>
            </button>
          )}
        </div>

        <div className="lg:col-span-8 space-y-4">
          {!activeArticle ? (
            <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-8 text-center text-xs text-stone-500">
              目前篩選條件下沒有符合的條文，可切換章節或取消「只看已收藏」。
            </div>
          ) : (
            <>
              <article className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/10 pb-3">
                  <div className="space-y-0.5">
                    <div className="text-xs font-extrabold text-amber-800">
                      {currentLaw?.name}（共 {totalLawArticles} 條次，含增訂子條）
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
                  {renderHighlightedText(activeArticle.text, {
                    keyword: cleanKeyword,
                  })}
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
                          onAskMaster(
                            currentLaw,
                            activeArticle,
                            Boolean(freshAiResult)
                          )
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
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50/90 px-3 py-2 text-[11px] font-black text-amber-950">
                      <span className="inline-flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                        <span>AI 生成，請對照條文原文</span>
                      </span>
                      <span className="font-bold text-stone-600">
                        {isUsingSavedCache
                          ? '來源：已收藏秘笈快取'
                          : '來源：AI 生成'}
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
                        drawnQuiz.answerIndex === idx ||
                        drawnQuiz.answer === idx;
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
            </>
          )}
        </div>
      </div>
    </div>
  );
}
