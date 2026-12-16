import React, { useMemo, useState } from 'react';
import {
  Feather,
  Sparkles,
  GraduationCap,
  BookmarkPlus,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Lightbulb,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { ESSAY_QUESTIONS } from '../../data/essayQuestions.js';
import { CORE_SUBJECTS } from '../utils/lawLibrary.js';
import {
  generateStructuredEssayAnswer,
  generateEssayTutorAnalysis,
} from '../../services/geminiService.js';

export default function EssayScene({ onQuickSaveNote }) {
  const [selectedSubject, setSelectedSubject] = useState('全部考科');
  const [selectedYear, setSelectedYear] = useState('全部年份');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [expandedQuestionId, setExpandedQuestionId] = useState(
    ESSAY_QUESTIONS[0]?.id || ''
  );

  // 結構化擬答快取與狀態
  const [structuredAnswers, setStructuredAnswers] = useState({});
  const [answerLoadingId, setAnswerLoadingId] = useState('');
  const [answerErrorById, setAnswerErrorById] = useState({});

  // AI 夫子教學解析快取與狀態
  const [tutorAnalyses, setTutorAnalyses] = useState({});
  const [tutorLoadingId, setTutorLoadingId] = useState('');
  const [tutorErrorById, setTutorErrorById] = useState({});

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

  const handleGenerateStructuredAnswer = async (q, force = false) => {
    if (!q?.id) return;
    if (structuredAnswers[q.id] && !force) return;

    setAnswerLoadingId(q.id);
    setAnswerErrorById((prev) => ({ ...prev, [q.id]: '' }));
    try {
      const res = await generateStructuredEssayAnswer({
        subject: q.subject,
        year: q.year,
        question: q.question,
        referencePoints: q.answer || q.keyPoints || '',
      });
      setStructuredAnswers((prev) => ({ ...prev, [q.id]: res }));
    } catch (err) {
      setAnswerErrorById((prev) => ({
        ...prev,
        [q.id]: err?.message || 'AI 擬答產生失敗，請稍後再試。',
      }));
    } finally {
      setAnswerLoadingId('');
    }
  };

  const handleGenerateTutorAnalysis = async (q, force = false) => {
    if (!q?.id) return;
    if (tutorAnalyses[q.id] && !force) return;

    setTutorLoadingId(q.id);
    setTutorErrorById((prev) => ({ ...prev, [q.id]: '' }));
    try {
      const existing = structuredAnswers[q.id]
        ? `${structuredAnswers[q.id].issue}\n${structuredAnswers[q.id].legalBasis}`
        : q.answer || '';
      const res = await generateEssayTutorAnalysis({
        subject: q.subject,
        year: q.year,
        question: q.question,
        existingAnswer: existing,
      });
      setTutorAnalyses((prev) => ({ ...prev, [q.id]: res }));
    } catch (err) {
      setTutorErrorById((prev) => ({
        ...prev,
        [q.id]: err?.message || 'AI 夫子教學解析失敗，請稍後再試。',
      }));
    } finally {
      setTutorLoadingId('');
    }
  };

  const handleSaveToNotes = async (q) => {
    if (!onQuickSaveNote) return;
    const ans = structuredAnswers[q.id];
    const tutor = tutorAnalyses[q.id];

    const parts = [
      `【申論題｜${q.year || '歷屆'}｜${q.subject}】`,
      `題目：${q.question}`,
    ];

    if (ans) {
      parts.push(
        `〔國考結構式擬答〕\n${ans.issue}\n\n${ans.legalBasis}\n\n${ans.analysis}\n\n${ans.conclusion}`
      );
    } else if (q.answer) {
      parts.push(`〔參考擬答〕\n${q.answer}`);
    }

    if (tutor) {
      parts.push(
        `〔房仲夫子教學解析〕\n${tutor.thinkingSteps}\n\n${tutor.scoringKeywords}\n\n${tutor.commonTraps}\n\n${tutor.memoryFramework}`
      );
    }

    await onQuickSaveNote(parts.join('\n\n'), { subject: q.subject });
    setSavedNoticeId(q.id);
    setTimeout(() => setSavedNoticeId(''), 2500);
  };

  return (
    <div className="space-y-4">
      {/* 頂部篩選與說明區（手機版優化間距與換行） */}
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

        {/* 考科按鈕（手機版雙欄、桌面版橫排） */}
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

        {/* 年份與關鍵字 */}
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

      {/* 申論題卡片列表 */}
      {filteredQuestions.length === 0 ? (
        <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-8 text-center text-xs text-stone-600">
          目前篩選條件下沒有符合的申論題。
        </div>
      ) : (
        <div className="space-y-4">
          {filteredQuestions.map((q, idx) => {
            const isExpanded = expandedQuestionId === q.id;
            const ans = structuredAnswers[q.id];
            const ansLoading = answerLoadingId === q.id;
            const ansErr = answerErrorById[q.id];

            const tutor = tutorAnalyses[q.id];
            const tutorLoading = tutorLoadingId === q.id;
            const tutorErr = tutorErrorById[q.id];

            return (
              <article
                key={q.id}
                className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/15 bg-white p-4 sm:p-6 shadow-sm space-y-4"
              >
                {/* 題目標籤列 */}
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

                {/* 題幹文字（確保手機長句好讀不擠壓） */}
                <div className="rounded-2xl border border-amber-900/15 bg-[#fffdf8] p-3.5 sm:p-4 text-sm sm:text-[15px] font-extrabold text-stone-950 leading-7 break-words whitespace-pre-line">
                  {q.question}
                </div>

                {isExpanded && (
                  <div className="space-y-4 pt-1">
                    {/* 三大功能操作按鈕（手機版滿寬直排、平板以上橫排） */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleGenerateStructuredAnswer(q, Boolean(ans))}
                        disabled={ansLoading}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-900 to-amber-800 px-3.5 py-2.5 text-xs font-black text-amber-50 shadow-sm hover:brightness-110 disabled:opacity-60 cursor-pointer"
                      >
                        {ansLoading ? (
                          <>
                            <RefreshCw className="h-4 w-4 animate-spin" />
                            <span>國考四段擬答生成中...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-4 w-4 text-amber-300" />
                            <span>
                              {ans ? '重新生成國考結構式詳解' : '呼出 AI 國考結構式詳解'}
                            </span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleGenerateTutorAnalysis(q, Boolean(tutor))}
                        disabled={tutorLoading}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-sky-800/30 bg-sky-50 px-3.5 py-2.5 text-xs font-black text-sky-950 hover:bg-sky-100 disabled:opacity-60 cursor-pointer"
                      >
                        {tutorLoading ? (
                          <>
                            <RefreshCw className="h-4 w-4 animate-spin text-sky-700" />
                            <span>夫子拆解考點中...</span>
                          </>
                        ) : (
                          <>
                            <GraduationCap className="h-4 w-4 text-sky-800" />
                            <span>
                              {tutor ? '重新請教 AI 夫子解析' : 'AI 夫子深度教學解析'}
                            </span>
                          </>
                        )}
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

                    {/* 錯誤訊息提示 */}
                    {ansErr && (
                      <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-bold text-rose-900">
                        {ansErr}
                      </div>
                    )}
                    {tutorErr && (
                      <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-bold text-rose-900">
                        {tutorErr}
                      </div>
                    )}

                    {/* 區塊 A：AI 國考四段論法結構式擬答 */}
                    {ans && (
                      <div className="rounded-2xl border-2 border-amber-800/25 bg-gradient-to-b from-[#fffdf7] to-[#fbf2de] p-4 sm:p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/15 pb-2.5">
                          <div className="flex items-center gap-1.5 text-sm font-black text-amber-950">
                            <BookOpen className="h-4 w-4 text-amber-800" />
                            <span>國考高分結構式擬答（四段論法完整範本）</span>
                          </div>
                          {Array.isArray(ans.keyCitations) && ans.keyCitations.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {ans.keyCitations.map((cite, cIdx) => (
                                <span
                                  key={cIdx}
                                  className="rounded-md bg-amber-900/10 px-2 py-0.5 text-[11px] font-bold text-amber-950"
                                >
                                  {cite}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="space-y-3 text-xs sm:text-sm leading-7 text-stone-800 break-words whitespace-pre-line">
                          <div className="rounded-xl bg-white/90 border border-amber-900/10 p-3.5">
                            <div className="font-black text-amber-950 mb-1">
                              一、破題與核心爭點
                            </div>
                            <div>{ans.issue}</div>
                          </div>

                          <div className="rounded-xl bg-white/90 border border-amber-900/10 p-3.5">
                            <div className="font-black text-amber-950 mb-1">
                              二、法條依據與學理基礎
                            </div>
                            <div>{ans.legalBasis}</div>
                          </div>

                          <div className="rounded-xl bg-white/90 border border-amber-900/10 p-3.5">
                            <div className="font-black text-amber-950 mb-1">
                              三、涵攝分析與實務見解
                            </div>
                            <div>{ans.analysis}</div>
                          </div>

                          <div className="rounded-xl bg-white/90 border border-amber-900/10 p-3.5">
                            <div className="font-black text-amber-950 mb-1">
                              四、結論與答題檢核
                            </div>
                            <div>{ans.conclusion}</div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 區塊 B：AI 夫子深度教學解析 */}
                    {tutor && (
                      <div className="rounded-2xl border-2 border-sky-800/25 bg-gradient-to-b from-sky-50/90 to-white p-4 sm:p-5 space-y-3.5">
                        <div className="flex items-center gap-1.5 border-b border-sky-900/15 pb-2.5 text-sm font-black text-sky-950">
                          <GraduationCap className="h-4 w-4 text-sky-800" />
                          <span>房仲夫子手把手教學解析（破題思維 × 給分點 × 避雷針）</span>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2 text-xs sm:text-sm leading-7 text-stone-800 break-words whitespace-pre-line">
                          <div className="rounded-xl bg-white border border-sky-900/15 p-3.5">
                            <div className="flex items-center gap-1 font-black text-sky-950 mb-1">
                              <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
                              <span>夫子破題三步驟</span>
                            </div>
                            <div>{tutor.thinkingSteps}</div>
                          </div>

                          <div className="rounded-xl bg-white border border-sky-900/15 p-3.5">
                            <div className="flex items-center gap-1 font-black text-emerald-900 mb-1">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                              <span>閱卷給分關鍵字與配分</span>
                            </div>
                            <div>{tutor.scoringKeywords}</div>
                          </div>

                          <div className="rounded-xl bg-white border border-rose-900/15 p-3.5">
                            <div className="flex items-center gap-1 font-black text-rose-900 mb-1">
                              <AlertTriangle className="h-3.5 w-3.5 text-rose-700" />
                              <span>考生常見扣分地雷</span>
                            </div>
                            <div>{tutor.commonTraps}</div>
                          </div>

                          <div className="rounded-xl bg-white border border-amber-900/15 p-3.5">
                            <div className="flex items-center gap-1 font-black text-amber-950 mb-1">
                              <Sparkles className="h-3.5 w-3.5 text-amber-700" />
                              <span>考前 30 秒速記骨架</span>
                            </div>
                            <div>{tutor.memoryFramework}</div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 題庫內建參考擬答（未呼出 AI 前也可先看基礎重點） */}
                    {!ans && q.answer && (
                      <details className="rounded-xl border border-stone-200 bg-stone-50/80 p-3 text-xs leading-relaxed text-stone-700">
                        <summary className="cursor-pointer font-extrabold text-stone-800">
                          檢視題庫內建基礎參考要點（建議點擊上方「呼出 AI 國考結構式詳解」取得完整四段論法範本）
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
