import React, { useMemo, useState } from 'react';
import {
  FileText,
  Sparkles,
  RefreshCw,
  GraduationCap,
  BookmarkPlus,
  Send,
  PenTool,
} from 'lucide-react';
import { ESSAY_QUESTIONS } from '../../data/essayQuestions.js';
import { CORE_SUBJECTS } from '../utils/lawLibrary.js';
import { askEssayMasterGemini, askMasterGemini } from '../../services/geminiService.js';

/**
 * 將字串中的 **粗體** 轉為真正的 <strong> 元素，並支援「關鍵字：」自動強調
 */
function renderInlineBold(text, accentClass = 'text-amber-950 font-extrabold') {
  const raw = String(text || '');
  if (!raw) return null;

  const parts = raw.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      const inner = part.slice(2, -2);
      return (
        <strong key={idx} className={`${accentClass} font-black`}>
          {inner}
        </strong>
      );
    }

    const cleanPart = part.replace(/\*\*/g, '');
    // 若開頭是「xxx：」或「xxx:」且長度適中，順便做輕量標註
    const colonMatch = cleanPart.match(/^([^：:]{2,14}[：:])(.*)$/);
    if (colonMatch && idx === 0 && !raw.includes('**')) {
      return (
        <React.Fragment key={idx}>
          <span className={`${accentClass} font-bold`}>{colonMatch[1]}</span>
          <span>{colonMatch[2]}</span>
        </React.Fragment>
      );
    }

    return <React.Fragment key={idx}>{cleanPart}</React.Fragment>;
  });
}

/**
 * 將申論擬答或教學解析文字拆分為明確段落，依層級加上明顯標註與粗細體
 */
function StructuredEssayBlock({ content, variant = 'answer' }) {
  const blocks = useMemo(() => {
    const cleaned = String(content || '')
      .replace(/\r\n/g, '\n')
      .trim();
    if (!cleaned) return [];

    return cleaned
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const plainForMatch = line.replace(/\*\*/g, '').trim();

        // 一級大標：一、... 二、... 三、... 四、... 或 第X部分...
        if (/^(?:[一二三四五六七八九十]+、|第[一二三四五六七八九十]+部分)/.test(plainForMatch)) {
          return { type: 'major', line };
        }
        // 二級小標：（一）... （二）...
        if (/^（[一二三四五六七八九十]+）/.test(plainForMatch)) {
          return { type: 'sub', line };
        }
        // 三級要點／編號：1. ... 2. ... 或 【...】
        if (/^(?:\d+[.、]|【[^】]+】)/.test(plainForMatch)) {
          return { type: 'point', line };
        }
        return { type: 'body', line };
      });
  }, [content]);

  if (blocks.length === 0) return null;

  const isAnswer = variant === 'answer';

  return (
    <div className="space-y-3">
      {blocks.map((b, i) => {
        if (b.type === 'major') {
          return (
            <div
              key={i}
              className={`mt-3 first:mt-0 flex items-center gap-2 rounded-xl border-l-4 px-3.5 py-2 text-sm font-black ${
                isAnswer
                  ? 'border-amber-800 bg-amber-100/80 text-amber-950'
                  : 'border-indigo-700 bg-indigo-100/80 text-indigo-950'
              }`}
            >
              <span>{renderInlineBold(b.line, isAnswer ? 'text-amber-950' : 'text-indigo-950')}</span>
            </div>
          );
        }

        if (b.type === 'sub') {
          return (
            <div
              key={i}
              className={`pl-2 sm:pl-3 pt-1 text-xs sm:text-sm font-extrabold ${
                isAnswer ? 'text-amber-900' : 'text-indigo-900'
              }`}
            >
              {renderInlineBold(b.line, isAnswer ? 'text-amber-950' : 'text-indigo-950')}
            </div>
          );
        }

        if (b.type === 'point') {
          return (
            <div
              key={i}
              className="pl-3 sm:pl-5 text-xs sm:text-sm leading-relaxed text-stone-800"
            >
              {renderInlineBold(b.line, isAnswer ? 'text-amber-950' : 'text-indigo-950')}
            </div>
          );
        }

        return (
          <p
            key={i}
            className="pl-1 sm:pl-2 text-xs sm:text-sm leading-[1.85] text-stone-800"
          >
            {renderInlineBold(b.line, isAnswer ? 'text-amber-950' : 'text-indigo-950')}
          </p>
        );
      })}
    </div>
  );
}

export default function EssayScene({ onQuickSaveNote }) {
  const [selectedSubject, setSelectedSubject] = useState(CORE_SUBJECTS[0]);
  const [selectedYear, setSelectedYear] = useState('全部年份');

  const [draftMap, setDraftMap] = useState({});
  const [essayAiMap, setEssayAiMap] = useState({});
  const [loadingId, setLoadingId] = useState('');

  const [followUpId, setFollowUpId] = useState('');
  const [followUpText, setFollowUpText] = useState('');
  const [followUpResultMap, setFollowUpResultMap] = useState({});
  const [followUpLoadingId, setFollowUpLoadingId] = useState('');

  const subjectEssays = useMemo(() => {
    return ESSAY_QUESTIONS.filter((q) => q.subject === selectedSubject);
  }, [selectedSubject]);

  const availableYears = useMemo(() => {
    const yrs = Array.from(new Set(subjectEssays.map((q) => q.year).filter(Boolean)));
    yrs.sort((a, b) => {
      const na = parseInt(String(a).replace(/\D/g, ''), 10) || 0;
      const nb = parseInt(String(b).replace(/\D/g, ''), 10) || 0;
      return nb - na;
    });
    return ['全部年份', ...yrs];
  }, [subjectEssays]);

  const visibleEssays = useMemo(() => {
    if (selectedYear === '全部年份') return subjectEssays;
    return subjectEssays.filter((q) => q.year === selectedYear);
  }, [subjectEssays, selectedYear]);

  const handleGenerateEssaySolution = async (q, forceRetry = false) => {
    if (!q) return;
    if (essayAiMap[q.id]?.data && !forceRetry) return;

    setLoadingId(q.id);
    try {
      const res = await askEssayMasterGemini({
        year: q.year,
        subject: q.subject,
        questionNum: q.questionNum,
        questionText: q.question,
        userDraft: draftMap[q.id] || '',
      });
      setEssayAiMap((prev) => ({ ...prev, [q.id]: { data: res } }));
    } catch (err) {
      setEssayAiMap((prev) => ({
        ...prev,
        [q.id]: { error: err?.message || 'AI 夫子暫時無法連線，請稍後再試。' },
      }));
    } finally {
      setLoadingId('');
    }
  };

  const handleFollowUp = async (e, q) => {
    e.preventDefault();
    const query = followUpText.trim();
    if (!q || !query) return;

    setFollowUpLoadingId(q.id);
    try {
      const prevAns = essayAiMap[q.id]?.data?.structuredAnswer || '';
      const res = await askMasterGemini({
        lawName: `${q.year} ${q.subject} ${q.questionNum}（申論追問）`,
        articleNum: '申論深究',
        articleText: [
          `申論題目：${q.question}`,
          prevAns ? `已生成擬答摘要：${prevAns.slice(0, 800)}` : '',
          `考生追問問題：${query}`,
        ].join('\n'),
      });
      setFollowUpResultMap((prev) => ({
        ...prev,
        [q.id]: { question: query, data: res },
      }));
      setFollowUpText('');
    } catch (err) {
      setFollowUpResultMap((prev) => ({
        ...prev,
        [q.id]: { question: query, error: err?.message || '追問失敗，請稍後再試' },
      }));
    } finally {
      setFollowUpLoadingId('');
    }
  };

  const handleSaveEssayToSecretBook = async (q) => {
    const aiData = essayAiMap[q.id]?.data;
    if (!aiData || typeof onQuickSaveNote !== 'function') return;

    const cleanAnswer = String(aiData.structuredAnswer || '').replace(/\*\*/g, '');
    const cleanAnalysis = String(aiData.teachingAnalysis || '').replace(/\*\*/g, '');

    const snippet = [
      `【翰林申論擬答｜${q.year} ${q.subject} ${q.questionNum}】`,
      `題目：${q.question}`,
      `\n▼ 國考結構式擬答：\n${cleanAnswer}`,
      `\n▼ 夫子教學解析：\n${cleanAnalysis}`,
    ].join('\n');

    await onQuickSaveNote(snippet, { subject: q.subject });
    alert(`已收錄至「${q.subject}」隨身秘笈！`);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-4 sm:p-5 shadow-sm space-y-4">
        <div className="border-b border-amber-900/10 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base sm:text-lg font-black text-amber-950">
              翰林申論閣．國家考試結構式申論演練
            </h2>
            <span className="rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-xs font-extrabold text-amber-950">
              三段論法擬答 ＋ 夫子獨立教學解析
            </span>
          </div>
          <p className="text-xs text-stone-600 mt-0.5">
            申論題庫採「破題結論 → 法條要件 → 涵攝說理 → 綜整結論」國考標準架構生成詳解，並在詳解下方另設獨立教學解析區
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-extrabold text-amber-900">1. 選擇四大專業考科</div>
          <div className="grid gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {CORE_SUBJECTS.map((subj) => {
              const active = selectedSubject === subj;
              const cnt = ESSAY_QUESTIONS.filter((q) => q.subject === subj).length;
              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => {
                    setSelectedSubject(subj);
                    setSelectedYear('全部年份');
                  }}
                  className={`rounded-xl border-2 px-3 py-2.5 text-left transition ${
                    active
                      ? 'border-amber-900 bg-amber-900 text-amber-50 shadow-sm'
                      : 'border-amber-900/15 bg-[#fffcf5] text-stone-900 hover:border-amber-700 hover:bg-amber-50'
                  }`}
                >
                  <div className="text-xs font-black">{subj}</div>
                  <div
                    className={`text-[11px] mt-0.5 ${
                      active ? 'text-amber-200' : 'text-stone-500'
                    }`}
                  >
                    收錄申論 {cnt} 題
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-extrabold text-amber-900">2. 選擇考試年份</div>
          <div className="flex flex-wrap gap-1.5">
            {availableYears.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setSelectedYear(yr)}
                className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-bold transition ${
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
      </div>

      {visibleEssays.length === 0 ? (
        <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-8 text-center text-xs text-stone-600">
          此篩選條件下尚無申論題，可於 data/essayQuestions.js 繼續新增歷屆申論題目。
        </div>
      ) : (
        visibleEssays.map((q) => {
          const state = essayAiMap[q.id];
          const isLoading = loadingId === q.id;
          const isAsking = followUpId === q.id;
          const fState = followUpResultMap[q.id];

          return (
            <div
              key={q.id}
              className="rounded-2xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-4"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-amber-900">
                  <span>
                    {q.year} • {q.subject} • {q.questionNum}
                  </span>
                  {state?.data?.usedModel && (
                    <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] text-amber-950">
                      解題模型：{state.data.usedModel}
                    </span>
                  )}
                </div>
                <div className="rounded-xl bg-[#fffaf0] border border-amber-900/15 p-4 text-sm font-extrabold text-stone-950 leading-relaxed">
                  {q.question}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="inline-flex items-center gap-1.5 text-xs font-extrabold text-stone-700">
                  <PenTool className="h-3.5 w-3.5 text-amber-800" />
                  <span>考生擬答草稿區（選填：寫下大綱或法條，AI 會一併幫你診斷批改）</span>
                </label>
                <textarea
                  rows={4}
                  value={draftMap[q.id] || ''}
                  onChange={(e) =>
                    setDraftMap((prev) => ({ ...prev, [q.id]: e.target.value }))
                  }
                  placeholder="可先試寫破題方向、法條條號或結論，也可直接留白點擊下方呼出國考結構式詳解..."
                  className="w-full rounded-xl border border-stone-300 p-3 text-xs leading-relaxed focus:border-amber-700 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleGenerateEssaySolution(q, Boolean(state?.data || state?.error))
                  }
                  disabled={isLoading}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-amber-900 px-4 py-2 text-xs font-extrabold text-amber-50 shadow-sm hover:bg-amber-950 disabled:opacity-50 cursor-pointer"
                >
                  {state?.data ? (
                    <RefreshCw className="h-3.5 w-3.5" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  )}
                  {isLoading
                    ? 'AI 夫子撰寫國考結構式詳解中...'
                    : state?.data
                    ? '重新生成國考結構式詳解'
                    : '呼出 AI 國考結構式詳解'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFollowUpId(isAsking ? '' : q.id);
                    setFollowUpText('');
                  }}
                  className="min-h-[40px] inline-flex items-center gap-1 rounded-xl border border-indigo-300 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-950 hover:bg-indigo-100"
                >
                  <Send className="h-3.5 w-3.5 text-indigo-700" />
                  {isAsking ? '收起追問框' : '針對此題追問 AI'}
                </button>

                {state?.data && (
                  <button
                    type="button"
                    onClick={() => handleSaveEssayToSecretBook(q)}
                    className="min-h-[40px] inline-flex items-center gap-1 rounded-xl border border-amber-400 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    收錄隨身秘笈
                  </button>
                )}
              </div>

              {state?.error && (
                <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-semibold text-rose-900">
                  {state.error}
                </div>
              )}

              {/* 區塊一：國家考試申論結構式擬答詳解 */}
              {state?.data?.structuredAnswer && (
                <div className="rounded-2xl border-2 border-amber-800/25 bg-[#fffcf5] p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/15 pb-2.5">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-amber-900" />
                      <h3 className="text-sm font-black text-amber-950">
                        📜 國家考試申論結構式擬答詳解
                      </h3>
                    </div>
                    <span className="rounded-full bg-amber-900/10 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                      {q.year} {q.subject}（{q.questionNum}）
                    </span>
                  </div>
                  <StructuredEssayBlock content={state.data.structuredAnswer} variant="answer" />
                </div>
              )}

              {/* 區塊二：獨立另設的「AI 夫子教學解析」區塊 */}
              {state?.data?.teachingAnalysis && (
                <div className="rounded-2xl border-2 border-indigo-300 bg-indigo-50/70 p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-200 pb-2.5">
                    <div className="flex items-center gap-2">
                      <GraduationCap className="h-4 w-4 text-indigo-800" />
                      <h3 className="text-sm font-black text-indigo-950">
                        🎓 AI 夫子教學解析（考點定位・給分關鍵字・失分陷阱）
                      </h3>
                    </div>
                    <span className="rounded-full bg-indigo-200/80 px-2.5 py-0.5 text-[11px] font-bold text-indigo-950">
                      夫子重點拆解
                    </span>
                  </div>
                  <StructuredEssayBlock content={state.data.teachingAnalysis} variant="analysis" />
                </div>
              )}

              {isAsking && (
                <form
                  onSubmit={(e) => handleFollowUp(e, q)}
                  className="rounded-xl border border-indigo-200 bg-white p-3 space-y-2"
                >
                  <div className="text-xs font-extrabold text-indigo-950">
                    對這題的法條要件或申論寫法有疑問？直接向 AI 夫子追問：
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={followUpText}
                      onChange={(e) => setFollowUpText(e.target.value)}
                      placeholder="例如：如果題目改成丙是善意不知情，結論會怎麼變？"
                      className="min-h-[38px] flex-1 rounded-lg border border-indigo-200 px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={followUpLoadingId === q.id || !followUpText.trim()}
                      className="min-h-[38px] inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-indigo-800 disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {followUpLoadingId === q.id ? '解答中...' : '送出追問'}
                    </button>
                  </div>
                </form>
              )}

              {fState?.error && (
                <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-semibold text-rose-900">
                  {fState.error}
                </div>
              )}

              {fState?.data?.plainSegments?.length > 0 && (
                <div className="rounded-xl border border-indigo-200 bg-white p-4 space-y-2">
                  <div className="text-xs font-black text-indigo-950">
                    💬 針對「{fState.question}」的補充解答：
                  </div>
                  {fState.data.plainSegments.map((seg, sIdx) => (
                    <div key={sIdx} className="space-y-1">
                      {seg.paragraphs.map((p, pIdx) => (
                        <p key={pIdx} className="text-xs leading-relaxed text-stone-800">
                          {renderInlineBold(p, 'text-indigo-950')}
                        </p>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
