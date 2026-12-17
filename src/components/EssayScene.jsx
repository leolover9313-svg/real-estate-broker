import React, { useMemo, useState } from 'react';
import {
  Feather,
  Sparkles,
  GraduationCap,
  BookmarkPlus,
  RefreshCw,
  CheckCircle2,
  BookOpen,
  ChevronDown,
  ChevronUp,
  PenLine,
} from 'lucide-react';
import { ESSAY_QUESTIONS } from '../../data/essayQuestions.js';
import { CORE_SUBJECTS } from '../utils/lawLibrary.js';
import { askEssayMasterGemini } from '../../services/geminiService.js';

/**
 * 將行內 **粗體** 與箭頭符號轉換為 React 節點（避免出現原始 ** 或 $\rightarrow$）
 */
function renderInlineFormatted(text, accentClass = 'text-amber-950') {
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
          className={`font-black ${accentClass} bg-amber-100/70 px-1 py-0.5 rounded`}
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * 國考申論與夫子解析專用富排版元件：
 * 將標題、分隔線、條列與重點文字轉為有條棒、顏色與階層的閱讀版面
 */
function RichEssayContent({ content, theme = 'answer' }) {
  const isTutor = theme === 'tutor';
  const rawLines = String(content || '').split('\n');

  const blocks = [];
  let currentList = null;

  const flushList = () => {
    if (currentList && currentList.items.length > 0) {
      blocks.push(currentList);
      currentList = null;
    }
  };

  rawLines.forEach((rawLine) => {
    const line = rawLine.trim();

    if (!line) {
      flushList();
      return;
    }

    // 水平分隔線 ---
    if (/^-{3,}$/.test(line)) {
      flushList();
      blocks.push({ type: 'divider' });
      return;
    }

    // 夫子叮嚀特別高亮框
    if (/^(夫子叮嚀|【夫子叮嚀】)[:：]?/.test(line)) {
      flushList();
      blocks.push({
        type: 'callouts',
        text: line.replace(/^(夫子叮嚀|【夫子叮嚀】)[:：]?\s*/, ''),
      });
      return;
    }

    // 主標題（### ... 或 一、... 二、... 三、... 四、... 或 【1. ...】）
    if (
      /^#{1,4}\s+/.test(line) ||
      /^[一二三四五六七八九十]+、/.test(line) ||
      /^【\d+\.\s*[^】]+】/.test(line)
    ) {
      flushList();
      const cleanedTitle = line
        .replace(/^#{1,4}\s+/, '')
        .replace(/^\*\*|\*\*$/g, '');
      blocks.push({
        type: 'heading',
        text: cleanedTitle,
      });
      return;
    }

    // 子標題或獨立粗體行（例如 **1. 物之瑕疵...**）
    if (/^\*\*[^*]+\*\*[:：]?$/.test(line)) {
      flushList();
      blocks.push({
        type: 'subheading',
        text: line.replace(/^\*\*|\*\*[:：]?$/g, ''),
      });
      return;
    }

    // 無序清單（- 或 * 開頭）
    if (/^[-*•]\s+/.test(line)) {
      const itemText = line.replace(/^[-*•]\s+/, '');
      if (!currentList || currentList.kind !== 'ul') {
        flushList();
        currentList = { type: 'list', kind: 'ul', items: [] };
      }
      currentList.items.push(itemText);
      return;
    }

    // 有序清單（1. 2. 等開頭，排除長段落句子）
    if (/^\d+[.)、]\s+/.test(line) && line.length < 140) {
      const itemText = line.replace(/^\d+[.)、]\s+/, '');
      if (!currentList || currentList.kind !== 'ol') {
        flushList();
        currentList = { type: 'list', kind: 'ol', items: [] };
      }
      currentList.items.push(itemText);
      return;
    }

    // 一般段落
    flushList();
    blocks.push({
      type: 'paragraph',
      text: line,
    });
  });

  flushList();

  const headingBarClass = isTutor
    ? 'border-l-4 border-sky-700 bg-sky-100/80 text-sky-950'
    : 'border-l-4 border-amber-800 bg-amber-100/80 text-amber-950';

  const boldAccentClass = isTutor ? 'text-sky-950' : 'text-amber-950';

  return (
    <div className="space-y-3.5 text-sm sm:text-[15px] leading-7 text-stone-800">
      {blocks.map((block, idx) => {
        if (block.type === 'divider') {
          return (
            <hr
              key={idx}
              className="my-4 border-0 h-[1px] bg-gradient-to-r from-transparent via-amber-900/25 to-transparent"
            />
          );
        }

        if (block.type === 'heading') {
          return (
            <div
              key={idx}
              className={`rounded-r-xl px-3.5 py-2 text-base sm:text-[17px] font-black tracking-wide shadow-2xs ${headingBarClass}`}
            >
              {renderInlineFormatted(block.text, boldAccentClass)}
            </div>
          );
        }

        if (block.type === 'subheading') {
          return (
            <div
              key={idx}
              className={`pt-1 text-sm sm:text-base font-extrabold flex items-center gap-2 ${boldAccentClass}`}
            >
              <span
                className={`inline-block h-2 w-2 rounded-full shrink-0 ${
                  isTutor ? 'bg-sky-700' : 'bg-amber-800'
                }`}
              />
              <span>{block.text}</span>
            </div>
          );
        }

        if (block.type === 'list' && block.kind === 'ol') {
          return (
            <ol
              key={idx}
              className="list-decimal pl-6 space-y-2 rounded-xl bg-white/90 border border-stone-200/80 p-3.5"
            >
              {block.items.map((item, i) => (
                <li key={i} className="pl-1 leading-7">
                  {renderInlineFormatted(item, boldAccentClass)}
                </li>
              ))}
            </ol>
          );
        }

        if (block.type === 'list') {
          return (
            <ul
              key={idx}
              className="space-y-2 rounded-xl bg-white/90 border border-stone-200/80 p-3.5"
            >
              {block.items.map((item, i) => (
                <li key={i} className="flex items-start gap-2.5 leading-7">
                  <span
                    className={`mt-2.5 h-1.5 w-1.5 rounded-full shrink-0 ${
                      isTutor ? 'bg-sky-700' : 'bg-amber-800'
                    }`}
                  />
                  <span className="flex-1">
                    {renderInlineFormatted(item, boldAccentClass)}
                  </span>
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'callouts') {
          return (
            <div
              key={idx}
              className="rounded-2xl border-l-4 border-emerald-700 bg-emerald-50/90 px-4 py-3 text-emerald-950 shadow-2xs"
            >
              <div className="text-xs font-black uppercase tracking-wider text-emerald-800 mb-1">
                夫子考前叮嚀
              </div>
              <div className="font-semibold leading-7">
                {renderInlineFormatted(block.text, 'text-emerald-950')}
              </div>
            </div>
          );
        }

        return (
          <p
            key={idx}
            className="rounded-xl bg-white/75 px-3.5 py-2.5 border border-amber-900/10 leading-7"
          >
            {renderInlineFormatted(block.text, boldAccentClass)}
          </p>
        );
      })}
    </div>
  );
}

export default function EssayScene({ onQuickSaveNote }) {
  const [selectedSubject, setSelectedSubject] = useState('全部考科');
  const [selectedYear, setSelectedYear] = useState('全部年份');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [expandedQuestionId, setExpandedQuestionId] = useState(
    ESSAY_QUESTIONS[0]?.id || ''
  );

  const [draftById, setDraftById] = useState({});
  const [showDraftInputById, setShowDraftInputById] = useState({});

  const [aiEssayById, setAiEssayById] = useState({});
  const [loadingId, setLoadingId] = useState('');
  const [errorById, setErrorById] = useState({});

  const [savedNoticeId, setSavedNoticeId] = useState('');

  const availableYears = useMemo(() => {
    const yrs = Array.from(
      new Set(ESSAY_QUESTIONS.map((q) => q.year).filter(Boolean))
    );
    yrs.sort((a, b) => {
      const na = parseInt(String(a).replace(/\D/g, ''), 10) || 0;
      const nb = parseInt(String(b).replace(/\D/g, ''), 10) || 0;
      return nb - na;
    });
    return ['全部年份', ...yrs];
  }, []);

  const filteredQuestions = useMemo(() => {
    const kw = searchKeyword.trim().toLowerCase();
    return ESSAY_QUESTIONS.filter((q) => {
      if (selectedSubject !== '全部考科' && q.subject !== selectedSubject) {
        return false;
      }
      if (selectedYear !== '全部年份' && q.year !== selectedYear) {
        return false;
      }
      if (kw) {
        const hay = `${q.subject || ''} ${q.year || ''} ${q.question || ''} ${q.answer || ''}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [selectedSubject, selectedYear, searchKeyword]);

  const handleRunEssayAi = async (q, qIndex, force = false) => {
    if (!q?.id) return;
    if (aiEssayById[q.id] && !aiEssayById[q.id].streaming && !force) return;

    setLoadingId(q.id);
    setErrorById((prev) => ({ ...prev, [q.id]: '' }));

    try {
      const finalRes = await askEssayMasterGemini({
        year: q.year || '',
        subject: q.subject || '',
        questionNum: q.questionNum || `第 ${qIndex + 1} 題`,
        questionText: q.question || '',
        userDraft: draftById[q.id] || '',
        onProgress: (partial) => {
          setAiEssayById((prev) => ({
            ...prev,
            [q.id]: partial,
          }));
        },
      });

      setAiEssayById((prev) => ({
        ...prev,
        [q.id]: finalRes,
      }));
    } catch (err) {
      setErrorById((prev) => ({
        ...prev,
        [q.id]: err?.message || '申論 AI 夫子暫時無法連線，請稍後再試。',
      }));
    } finally {
      setLoadingId('');
    }
  };

  const handleSaveToNotes = async (q) => {
    if (!onQuickSaveNote) return;
    const aiRes = aiEssayById[q.id];

    const parts = [
      `【申論題｜${q.year || '歷屆'}｜${q.subject}】`,
      `題目：${q.question}`,
    ];

    if (aiRes?.structuredAnswer) {
      parts.push(`〔國考結構式擬答〕\n${aiRes.structuredAnswer}`);
    } else if (q.answer) {
      parts.push(`〔參考擬答〕\n${q.answer}`);
    }

    if (aiRes?.teachingAnalysis) {
      parts.push(`〔AI 夫子教學解析〕\n${aiRes.teachingAnalysis}`);
    }

    await onQuickSaveNote(parts.join('\n\n'), { subject: q.subject });
    setSavedNoticeId(q.id);
    setTimeout(() => setSavedNoticeId(''), 2500);
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-amber-900/10 pb-3">
          <div className="flex items-center gap-2">
            <Feather className="h-5 w-5 shrink-0 text-amber-800" />
            <h1 className="text-base sm:text-xl font-black text-amber-950 leading-snug">
              翰林申論閣．歷屆申論與國考結構式詳解
            </h1>
          </div>
          <span className="text-xs font-bold text-stone-500">
            共篩選出 {filteredQuestions.length} 題申論題
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-extrabold text-amber-900">1. 篩選專業考科</div>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5 sm:gap-2">
            {['全部考科', ...CORE_SUBJECTS].map((subj) => {
              const active = selectedSubject === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSelectedSubject(subj)}
                  className={`min-h-[38px] rounded-xl px-3 py-2 text-left sm:text-center text-xs font-extrabold leading-tight transition cursor-pointer ${
                    active
                      ? 'bg-amber-900 text-amber-50 shadow-sm'
                      : 'border border-amber-900/15 bg-[#fffcf5] text-stone-800 hover:bg-amber-50'
                  }`}
                >
                  {subj}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <div className="text-[11px] font-extrabold text-amber-900">2. 篩選年份</div>
            <div className="flex flex-wrap gap-1.5">
              {availableYears.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setSelectedYear(yr)}
                  className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                    selectedYear === yr
                      ? 'bg-amber-800 text-white'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-extrabold text-amber-900">3. 題目關鍵字搜尋</div>
            <input
              type="text"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder="輸入法條或關鍵字（如：優先購買權、房地合一）"
              className="w-full min-h-[38px] rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs sm:text-sm focus:border-amber-700 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {filteredQuestions.length === 0 ? (
        <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-8 text-center text-xs text-stone-600">
          目前篩選條件下沒有符合的申論題。
        </div>
      ) : (
        <div className="space-y-4">
          {filteredQuestions.map((q, idx) => {
            const isExpanded = expandedQuestionId === q.id;
            const aiRes = aiEssayById[q.id];
            const isLoading = loadingId === q.id;
            const errMsg = errorById[q.id];
            const draftOpen = Boolean(showDraftInputById[q.id]);

            return (
              <article
                key={q.id}
                className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/15 bg-white p-4 sm:p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-lg bg-amber-900 px-2.5 py-1 text-[11px] font-black text-amber-50">
                      第 {idx + 1} 題
                    </span>
                    <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-[11px] font-extrabold text-amber-950">
                      {q.year || '歷屆'}
                    </span>
                    <span className="rounded-lg border border-amber-900/15 bg-[#fffaf0] px-2.5 py-1 text-[11px] font-bold text-stone-700">
                      {q.subject}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedQuestionId(isExpanded ? '' : q.id)
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-bold text-stone-700 hover:bg-stone-200 cursor-pointer"
                  >
                    <span>{isExpanded ? '收合' : '展開作答'}</span>
                    {isExpanded ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                <div className="rounded-2xl border-l-4 border-amber-900 border border-amber-900/15 bg-[#fffdf8] p-3.5 sm:p-4 text-sm sm:text-base font-extrabold text-stone-950 leading-7 break-words whitespace-pre-line">
                  {q.question}
                </div>

                {isExpanded && (
                  <div className="space-y-4 pt-1">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleRunEssayAi(q, idx, Boolean(aiRes))}
                        disabled={isLoading}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-900 to-amber-800 px-3.5 py-2.5 text-xs font-black text-amber-50 shadow-sm hover:brightness-110 disabled:opacity-60 cursor-pointer"
                      >
                        {isLoading ? (
                          <>
                            <RefreshCw className="h-4 w-4 animate-spin" />
                            <span>AI 國考詳解＋夫子解析生成中...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-4 w-4 text-amber-300" />
                            <span>
                              {aiRes
                                ? '重新生成 AI 國考結構式詳解'
                                : '呼出 AI 國考結構式詳解'}
                            </span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setShowDraftInputById((prev) => ({
                            ...prev,
                            [q.id]: !prev[q.id],
                          }))
                        }
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-sky-800/30 bg-sky-50 px-3.5 py-2.5 text-xs font-black text-sky-950 hover:bg-sky-100 cursor-pointer"
                      >
                        <PenLine className="h-4 w-4 text-sky-800" />
                        <span>
                          {draftOpen ? '收合自擬練筆草稿' : '寫草稿請 AI 夫子批改診斷'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSaveToNotes(q)}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-900/25 bg-[#fffaf0] px-3.5 py-2.5 text-xs font-extrabold text-amber-950 hover:bg-amber-100 cursor-pointer"
                      >
                        {savedNoticeId === q.id ? (
                          <>
                            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                            <span className="text-emerald-900">已存入隨身秘笈！</span>
                          </>
                        ) : (
                          <>
                            <BookmarkPlus className="h-4 w-4 text-amber-800" />
                            <span>收錄至隨身秘笈</span>
                          </>
                        )}
                      </button>
                    </div>

                    {draftOpen && (
                      <div className="rounded-2xl border border-sky-900/20 bg-sky-50/60 p-3.5 space-y-2">
                        <div className="text-xs font-extrabold text-sky-950">
                          輸入你的申論大綱或擬答草稿（再點「呼出 AI 國考結構式詳解」，夫子會一併診斷你的草稿）：
                        </div>
                        <textarea
                          rows={4}
                          value={draftById[q.id] || ''}
                          onChange={(e) =>
                            setDraftById((prev) => ({
                              ...prev,
                              [q.id]: e.target.value,
                            }))
                          }
                          placeholder="例如：一、依土地法第34條之1規定，共有人出賣其應有部分時，他共有人得以同一價格共同或單獨優先承購..."
                          className="w-full rounded-xl border border-sky-900/20 bg-white p-3 text-xs sm:text-sm leading-6 focus:border-sky-700 focus:outline-none"
                        />
                      </div>
                    )}

                    {errMsg && (
                      <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-bold text-rose-900">
                        {errMsg}
                      </div>
                    )}

                    {aiRes && (
                      <div className="space-y-5">
                        {/* 國考高分結構式擬答 */}
                        <div className="rounded-2xl border-2 border-amber-800/30 bg-gradient-to-b from-[#fffdf7] to-[#fbf2de] p-4 sm:p-6 shadow-xs space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-amber-900/15 pb-3">
                            <div className="flex items-center gap-2 text-base sm:text-lg font-black text-amber-950">
                              <span className="h-5 w-1.5 rounded-full bg-amber-800" />
                              <BookOpen className="h-4 w-4 text-amber-800" />
                              <span>國考高分結構式擬答（四段論法完整詳解）</span>
                            </div>
                            <span className="rounded-full bg-amber-900/10 px-3 py-1 text-[11px] font-extrabold text-amber-950">
                              {aiRes.streaming
                                ? `即時撰寫中（${aiRes.usedModel || 'AI'}）...`
                                : `模型：${aiRes.usedModel || 'AI 夫子'}`}
                            </span>
                          </div>

                          <RichEssayContent
                            content={aiRes.structuredAnswer}
                            theme="answer"
                          />
                        </div>

                        {/* AI 夫子深度教學解析 */}
                        <div className="rounded-2xl border-2 border-sky-800/30 bg-gradient-to-b from-sky-50/90 to-white p-4 sm:p-6 shadow-xs space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-sky-900/15 pb-3">
                            <div className="flex items-center gap-2 text-base sm:text-lg font-black text-sky-950">
                              <span className="h-5 w-1.5 rounded-full bg-sky-700" />
                              <GraduationCap className="h-5 w-5 text-sky-800" />
                              <span>AI 夫子深度教學解析（審題引導 × 給分關鍵 × 扣分地雷）</span>
                            </div>
                            <span className="rounded-full bg-sky-100 px-3 py-1 text-[11px] font-extrabold text-sky-900">
                              夫子重點拆解
                            </span>
                          </div>

                          <RichEssayContent
                            content={aiRes.teachingAnalysis}
                            theme="tutor"
                          />
                        </div>
                      </div>
                    )}

                    {!aiRes && q.answer && (
                      <details className="rounded-xl border border-stone-200 bg-stone-50/80 p-3 text-xs leading-relaxed text-stone-700">
                        <summary className="cursor-pointer font-extrabold text-stone-800">
                          檢視題庫內建基礎參考要點（建議點擊上方「呼出 AI 國考結構式詳解」取得完整四段論法與夫子解析）
                        </summary>
                        <div className="mt-2 pt-2 border-t border-stone-200 whitespace-pre-line break-words leading-6">
                          {q.answer}
                        </div>
                      </details>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
