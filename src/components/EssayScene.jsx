import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Feather,
  Search,
  ChevronDown,
  ChevronUp,
  BookmarkPlus,
  BookOpen,
  FileText,
  Sparkles,
  RotateCcw,
  RefreshCw,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import { CORE_SUBJECTS } from '../utils/lawLibrary.js';
import * as essayModule from '../../data/essayQuestions.js';
import * as geminiServiceModule from '../../services/geminiService.js';

const ESSAY_DRAFTS_STORAGE_KEY = 'qbro_essay_drafts_v1';
const AI_REQUEST_TIMEOUT_MS = 28000;

function resolveEssayQuestions() {
  if (Array.isArray(essayModule?.ESSAY_QUESTIONS)) {
    return essayModule.ESSAY_QUESTIONS;
  }
  if (Array.isArray(essayModule?.default)) {
    return essayModule.default;
  }
  const firstArray = Object.values(essayModule || {}).find(Array.isArray);
  return firstArray || [];
}

const ESSAY_QUESTIONS = resolveEssayQuestions();

function resolveEssayAiCaller() {
  if (typeof geminiServiceModule?.askEssayMasterGemini === 'function') {
    return geminiServiceModule.askEssayMasterGemini;
  }
  if (typeof geminiServiceModule?.askMasterGemini === 'function') {
    return async ({ subject, year, question, mode, draftText }) => {
      const promptBody =
        mode === 'review' && draftText
          ? `請針對以下不動產經紀人申論題與考生草稿進行逐段批改、指出漏答法條與例外，並提供改寫建議：\n\n【題目】${question}\n\n【考生草稿】\n${draftText}`
          : `請針對以下不動產經紀人申論題提供精簡清晰的四段式答題架構、關鍵法源條號、例外提醒與考場陷阱（控制篇幅、重點條列）：\n\n【題目】${question}`;

      return geminiServiceModule.askMasterGemini({
        lawName: `${subject || '不動產經紀人申論題'} ${year ? `(${year})` : ''}`.trim(),
        articleNum: mode === 'review' ? '申論草稿批改' : '申論題解析',
        articleText: promptBody,
      });
    };
  }
  return null;
}

const callEssayMasterAi = resolveEssayAiCaller();

function withTimeout(promise, ms = AI_REQUEST_TIMEOUT_MS) {
  let timerId = null;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      reject(
        new Error(
          `AI 回應逾時（已等 ${Math.round(ms / 1000)} 秒）。可能是目前模型忙碌或免費額度速率限制，請稍候 10～15 秒再試一次。`
        )
      );
    }, ms);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timerId) clearTimeout(timerId);
  });
}

function formatAiResponseToText(aiRes) {
  if (!aiRes) return '';
  if (typeof aiRes === 'string') return aiRes.trim();

  const parts = [];
  if (typeof aiRes.text === 'string' && aiRes.text.trim()) {
    parts.push(aiRes.text.trim());
  }
  if (typeof aiRes.analysis === 'string' && aiRes.analysis.trim()) {
    parts.push(aiRes.analysis.trim());
  }
  if (Array.isArray(aiRes.plainSegments) && aiRes.plainSegments.length > 0) {
    aiRes.plainSegments.forEach((seg) => {
      const heading = seg?.title || seg?.badge || '';
      const body = Array.isArray(seg?.paragraphs)
        ? seg.paragraphs.join('\n')
        : '';
      const block = [heading ? `### ${heading}` : '', body]
        .filter(Boolean)
        .join('\n');
      if (block) parts.push(block);
    });
  }
  return parts.join('\n\n').trim();
}

function renderInlineFormatting(text) {
  const normalized = String(text || '')
    .replace(/\$\s*\\rightarrow\s*\$/g, ' → ')
    .replace(/\\rightarrow/g, ' → ')
    .replace(/\s*->\s*/g, ' → ');

  const tokens = normalized.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong
          key={idx}
          className="font-black text-amber-950 bg-amber-100/85 px-1 py-0.5 rounded"
        >
          {part.slice(2, -2)}
        </strong>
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
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function EssayMarkdownContent({ rawText }) {
  const lines = String(rawText || '').split(/\r?\n/);
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = String(lines[i] || '').trim();
    if (!trimmed) {
      i += 1;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(
        <hr
          key={`hr-${i}`}
          className="my-2.5 border-t-2 border-dashed border-amber-900/15"
        />
      );
      i += 1;
      continue;
    }

    if (/^>\s*/.test(trimmed)) {
      const qLines = [];
      while (i < lines.length && /^>\s*/.test(String(lines[i] || '').trim())) {
        qLines.push(String(lines[i]).trim().replace(/^>\s*/, ''));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`bq-${i}`}
          className="rounded-r-xl border-l-4 border-amber-700 bg-amber-50 px-3.5 py-2 text-xs sm:text-sm font-semibold text-amber-950 space-y-1"
        >
          {qLines.map((ql, idx) => (
            <p key={idx}>{renderInlineFormatting(ql)}</p>
          ))}
        </blockquote>
      );
      continue;
    }

    if (/^#{1,4}\s+/.test(trimmed)) {
      blocks.push(
        <div
          key={`h-${i}`}
          className="pt-1.5 pb-1 text-sm sm:text-base font-black text-amber-950 border-b border-stone-200"
        >
          {renderInlineFormatting(trimmed.replace(/^#{1,4}\s+/, ''))}
        </div>
      );
      i += 1;
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const m = trimmed.match(/^(\d+)\.\s+(.*)$/);
      blocks.push(
        <div
          key={`ol-${i}`}
          className="flex items-start gap-2 rounded-xl bg-white border border-stone-200/80 px-3 py-2 text-xs sm:text-sm"
        >
          <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-md bg-amber-800 px-1 text-[11px] font-black text-white shrink-0 mt-0.5">
            {m[1]}
          </span>
          <span className="flex-1 leading-7">{renderInlineFormatting(m[2])}</span>
        </div>
      );
      i += 1;
      continue;
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      blocks.push(
        <div
          key={`ul-${i}`}
          className="flex items-start gap-2 rounded-xl bg-white border border-stone-200/80 px-3 py-2 text-xs sm:text-sm"
        >
          <span className="mt-2.5 h-2 w-2 rounded-full bg-amber-800 shrink-0" />
          <span className="flex-1 leading-7">
            {renderInlineFormatting(trimmed.replace(/^[-*•]\s+/, ''))}
          </span>
        </div>
      );
      i += 1;
      continue;
    }

    blocks.push(
      <p
        key={`p-${i}`}
        className="rounded-xl bg-white/90 border border-stone-200/70 px-3.5 py-2 text-xs sm:text-sm leading-7 text-stone-800"
      >
        {renderInlineFormatting(trimmed)}
      </p>
    );
    i += 1;
  }

  return <div className="space-y-2">{blocks}</div>;
}

function loadDraftsMap() {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(ESSAY_DRAFTS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveDraftsMap(map) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ESSAY_DRAFTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // 忽略儲存空間上限例外
  }
}

function buildStaticOutline(question) {
  if (question?.outline && typeof question.outline === 'object') {
    return {
      issue: question.outline.issue || '本題核心法律爭點與要件適用範圍',
      statutes:
        Array.isArray(question.outline.statutes) &&
        question.outline.statutes.length > 0
          ? question.outline.statutes
          : ['請對照考科相關法規條號'],
      fourSteps:
        Array.isArray(question.outline.fourSteps) &&
        question.outline.fourSteps.length === 4
          ? question.outline.fourSteps
          : [
              '第一段（爭點與前提）：點出題幹核心爭點、當事人法律關係與適用前提。',
              '第二段（法源與要件）：援引相關法規條號，拆解構成要件、期間或比例門檻。',
              '第三段（涵攝與例外）：將題幹事實代入要件分析，並補充例外情形、但書或易混陷阱。',
              '第四段（結論與實務）：給出明確結論，並點出不動產實務或稅費／權利行使注意事項。',
            ],
    };
  }

  const subj = String(question?.subject || '');
  const titleText = String(question?.question || question?.title || '');

  if (subj.includes('民法')) {
    return {
      issue:
        titleText ||
        '法律行為效力、物權變動要件、契約瑕疵或請求權基礎之成立與例外。',
      statutes: [
        '民法第 71 條、第 76 條、第 758 條、第 759 條',
        '民法第 184 條、第 227 條、第 348 條、第 425 條（視題意對應）',
      ],
      fourSteps: [
        '第一段（爭點與前提）：界定當事人間法律關係（買賣、租賃、共有、擔保或侵權）及爭點所在。',
        '第二段（法源與要件）：列明對應民法條號與構成要件，特別留意登記生效、書面或法定期間。',
        '第三段（涵攝與例外）：逐一涵攝題幹事實，說明是否有善意受讓、買賣不破租賃或但書例外。',
        '第四段（結論與實務）：總結法律效果與救濟／履行方向，並提醒實務常見爭議點。',
      ],
    };
  }

  if (subj.includes('土地') || subj.includes('稅')) {
    return {
      issue:
        titleText ||
        '土地權利行使、共有處分、重劃／徵收程序或土地稅費計算與減免適用。',
      statutes: [
        '土地法第 34 條之 1、第 104 條、平均地權條例、土地稅法',
        '土地稅法第 9 條、第 33 條、第 34 條、所得稅法房地合一稅相關條文',
      ],
      fourSteps: [
        '第一段（爭點與前提）：確認標的物性質（都市／非都市、自用住宅／一般用地）與核心爭點。',
        '第二段（法源與要件）：引出相關法規條號，寫出比例門檻、持有期間、通知程序或稅率條件。',
        '第三段（涵攝與例外）：檢視題幹是否符合法定要件，並指出例外規定、排除適用或計算盲點。',
        '第四段（結論與實務）：寫出明確結論，並補充申報期限、重購退稅或實務作業提醒。',
      ],
    };
  }

  if (subj.includes('經紀')) {
    return {
      issue:
        titleText ||
        '不動產經紀業與經紀人員之義務、營業規章、廣告／說明書責任或獎懲規定。',
      statutes: [
        '不動產經紀業管理條例第 7 條、第 19 條、第 21 條、第 22 條、第 24 條、第 26 條',
        '不動產說明書應記載及不得記載事項、公平交易法相關規定',
      ],
      fourSteps: [
        '第一段（爭點與前提）：辨識行為主體（經紀業、經紀人或營業員）及涉及之交易／廣告階段。',
        '第二段（法源與要件）：援引不動產經紀業管理條例條號，說明法定應作為、禁止作為或簽章義務。',
        '第三段（涵攝與例外）：將事實對照法條要件，分析損害賠償、懲戒或行政罰之例外與免責條件。',
        '第四段（結論與實務）：下出明確結論，並提醒經紀人員實務應留存之查證與告知紀錄。',
      ],
    };
  }

  return {
    issue:
      titleText ||
      '不動產估價原則、估價方法（成本法、比較法、收益法、土地開發分析法）適用與參數調整。',
    statutes: [
      '不動產估價技術規則第 12 條～第 107 條（依方法對應條號）',
      '不動產估價師法相關規定',
    ],
    fourSteps: [
      '第一段（爭點與前提）：確定估價標的種類、價格日期與估價目的，點出計算或方法選擇爭點。',
      '第二段（法源與要件）：引出不動產估價技術規則條號與公式架構，寫清各項參數定義與條件。',
      '第三段（涵攝與例外）：代入數值或比較調整邏輯，檢視折舊、收益還原利率、開發利潤率之限制與例外。',
      '第四段（結論與實務）：算出／寫出最終結論，並說明估價結果合理性檢核與實務提醒。',
    ],
  };
}

export default function EssayScene({ onQuickSaveNote }) {
  const [selectedSubject, setSelectedSubject] = useState('全部考科');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [expandedId, setExpandedId] = useState('');
  const [draftsMap, setDraftsMap] = useState(loadDraftsMap);
  const [savedId, setSavedId] = useState('');

  const [aiAnalysisMap, setAiAnalysisMap] = useState({});
  const [aiLoadingId, setAiLoadingId] = useState('');
  const [aiErrorMap, setAiErrorMap] = useState({});
  const requestSeqRef = useRef(0);

  useEffect(() => {
    setDraftsMap(loadDraftsMap());
  }, []);

  const filteredQuestions = useMemo(() => {
    const kw = String(searchKeyword || '').trim().toLowerCase();
    return ESSAY_QUESTIONS.filter((q, idx) => {
      if (!q) return false;
      if (selectedSubject !== '全部考科' && q.subject !== selectedSubject) {
        return false;
      }
      if (kw) {
        const hay = `${q.id || idx} ${q.year || ''} ${q.subject || ''} ${
          q.question || ''
        } ${q.title || ''}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [selectedSubject, searchKeyword]);

  const handleDraftChange = (qKey, nextVal) => {
    const nextMap = {
      ...draftsMap,
      [qKey]: nextVal,
    };
    setDraftsMap(nextMap);
    saveDraftsMap(nextMap);
  };

  const handleAskEssayAi = async (q, qKey, draftText, mode = 'analyze') => {
    if (!q || aiLoadingId === qKey) return;
    setAiErrorMap((prev) => ({ ...prev, [qKey]: '' }));

    if (!callEssayMasterAi) {
      setAiErrorMap((prev) => ({
        ...prev,
        [qKey]: '目前未偵測到申論 AI 解析函式，請確認 geminiService.js 匯出設定。',
      }));
      return;
    }

    const currentSeq = ++requestSeqRef.current;
    setAiLoadingId(qKey);

    try {
      const res = await withTimeout(
        callEssayMasterAi({
          subject: q.subject || '不動產經紀人申論題',
          year: q.year || '',
          question: q.question || q.title || '',
          mode,
          draftText: mode === 'review' ? draftText || '' : '',
        })
      );

      if (currentSeq !== requestSeqRef.current) return;

      const formatted = formatAiResponseToText(res);
      if (!formatted) {
        throw new Error(
          'AI 回傳內容為空，可能是模型暫時無回應或格式異常，請稍後再試。'
        );
      }
      setAiAnalysisMap((prev) => ({
        ...prev,
        [qKey]: formatted,
      }));
    } catch (err) {
      if (currentSeq !== requestSeqRef.current) return;
      const rawMsg = err?.message || 'AI 夫子申論解析發生錯誤，請稍後再試。';
      const friendlyMsg = /429|quota|rate/i.test(rawMsg)
        ? `目前觸發 API 請求頻率或免費額度上限（429），請等幾秒後再試。原始訊息：${rawMsg}`
        : rawMsg;
      setAiErrorMap((prev) => ({
        ...prev,
        [qKey]: friendlyMsg,
      }));
    } finally {
      if (currentSeq === requestSeqRef.current) {
        setAiLoadingId('');
      }
    }
  };

  const handleCancelAiRequest = () => {
    requestSeqRef.current += 1;
    setAiLoadingId('');
  };

  const handleSaveDraftToNotes = async (q, qKey, draftText, aiText) => {
    if (typeof onQuickSaveNote !== 'function') return;
    const outline = buildStaticOutline(q);
    const snippet = [
      `【申論練習｜${q.subject || '專業考科'} ${q.year ? `（${q.year}）` : ''}】`,
      `題目：${q.question || q.title || ''}`,
      `爭點：${outline.issue}`,
      `法源條號：${outline.statutes.join('、')}`,
      draftText ? `我的作答草稿：\n${draftText}` : '',
      aiText ? `AI 夫子申論解析：\n${aiText}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    await onQuickSaveNote(snippet, { subject: q.subject });
    setSavedId(qKey);
    setTimeout(() => setSavedId(''), 2000);
  };

  const hasFilterOrSearch =
    selectedSubject !== '全部考科' || Boolean(String(searchKeyword || '').trim());

  const handleClearSearch = () => {
    setSearchKeyword('');
    setSelectedSubject('全部考科');
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/10 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <Feather className="h-5 w-5 text-amber-800 shrink-0" />
            <h1 className="text-base sm:text-xl font-black text-amber-950 truncate">
              翰林申論閣．四段架構、AI 解析與草稿演練
            </h1>
          </div>
          <span className="rounded-full bg-amber-100 border border-amber-300 px-3 py-1 text-xs font-black text-amber-950 whitespace-nowrap">
            共 {filteredQuestions.length} 題
          </span>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {['全部考科', ...CORE_SUBJECTS].map((subj) => (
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

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
            <input
              type="text"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder="搜尋申論題目關鍵字、年度或爭點..."
              className="w-full min-h-[40px] rounded-xl border border-stone-300 bg-white pl-9 pr-3 py-2 text-xs sm:text-sm focus:border-amber-700 focus:outline-none"
            />
          </div>
        </div>

        {filteredQuestions.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-amber-900/20 bg-[#fffdf8] p-8 text-center space-y-3">
            <div className="text-sm font-black text-amber-950">
              {ESSAY_QUESTIONS.length === 0
                ? '目前尚未載入申論題目清單'
                : '找不到符合目前搜尋或篩選條件的申論題目'}
            </div>
            <p className="text-xs text-stone-600">
              可嘗試更換關鍵字，或點選下方按鈕重設篩選條件。
            </p>
            {hasFilterOrSearch && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-amber-900 px-4 py-2 text-xs font-black text-amber-50 hover:bg-amber-950 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                <span>清除搜尋</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredQuestions.map((q, idx) => {
              const qKey = String(q.id || `essay-${idx}`);
              const isOpen = expandedId === qKey;
              const outline = buildStaticOutline(q);
              const draftText = draftsMap[qKey] || '';
              const charCount = draftText.length;
              const aiText = aiAnalysisMap[qKey] || '';
              const aiErr = aiErrorMap[qKey] || '';
              const isAiLoading = aiLoadingId === qKey;

              return (
                <article
                  key={qKey}
                  className="rounded-2xl border-2 border-amber-900/15 bg-[#fffdf9] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId((prev) => (prev === qKey ? '' : qKey))
                    }
                    className="w-full text-left p-4 flex items-start justify-between gap-3 hover:bg-amber-50/50 transition cursor-pointer"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-950">
                          第 {idx + 1} 題
                        </span>
                        {q.subject && (
                          <span className="rounded-full bg-amber-900/10 px-2.5 py-0.5 text-amber-900">
                            {q.subject}
                          </span>
                        )}
                        {q.year && (
                          <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-stone-700">
                            {q.year}
                          </span>
                        )}
                        {draftText.trim().length > 0 && (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-900 font-black">
                            草稿 {charCount} 字
                          </span>
                        )}
                        {aiText && (
                          <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-sky-900 font-black">
                            已有 AI 解析
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-black text-stone-900 leading-relaxed">
                        {q.question || q.title || `申論題目 ${idx + 1}`}
                      </div>
                    </div>

                    <span className="mt-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-amber-900/20 bg-white text-amber-950">
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="border-t border-amber-900/15 bg-white p-4 sm:p-5 space-y-4">
                      <div className="rounded-2xl border border-amber-900/20 bg-[#fffaf0] p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="inline-flex items-center gap-1.5 text-xs font-black text-amber-950">
                            <BookOpen className="h-4 w-4 text-amber-800 shrink-0" />
                            <span>預置靜態答題架構（免消耗 AI 額度）</span>
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() =>
                                handleAskEssayAi(q, qKey, draftText, 'analyze')
                              }
                              disabled={isAiLoading}
                              className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-900 to-amber-800 px-3.5 py-1.5 text-xs font-black text-amber-50 shadow hover:brightness-110 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                            >
                              {isAiLoading ? (
                                <>
                                  <RefreshCw className="h-3.5 w-3.5 animate-spin shrink-0" />
                                  <span>夫子解析中（最多等 28 秒）...</span>
                                </>
                              ) : (
                                <>
                                  <Sparkles className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                                  <span>
                                    {aiText ? '重新請夫子解析申論' : '請夫子解析申論'}
                                  </span>
                                </>
                              )}
                            </button>

                            {draftText.trim().length > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleAskEssayAi(q, qKey, draftText, 'review')
                                }
                                disabled={isAiLoading}
                                className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-sky-700/35 bg-sky-50 px-3 py-1.5 text-xs font-black text-sky-950 hover:bg-sky-100 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                              >
                                <span>批改我的草稿</span>
                              </button>
                            )}

                            {isAiLoading && (
                              <button
                                type="button"
                                onClick={handleCancelAiRequest}
                                className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-xs font-black text-rose-900 hover:bg-rose-100 cursor-pointer whitespace-nowrap"
                              >
                                <XCircle className="h-3.5 w-3.5 shrink-0" />
                                <span>取消等待</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="rounded-xl bg-white border border-amber-900/10 p-3 space-y-1">
                          <div className="text-[11px] font-black text-amber-800">
                            核心爭點
                          </div>
                          <div className="text-xs sm:text-sm font-bold text-stone-900 leading-relaxed">
                            {outline.issue}
                          </div>
                        </div>

                        <div className="rounded-xl bg-white border border-amber-900/10 p-3 space-y-1.5">
                          <div className="inline-flex items-center gap-1 text-[11px] font-black text-amber-800">
                            <BookOpen className="h-3.5 w-3.5 shrink-0" />
                            <span>法源條號提示</span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {outline.statutes.map((st, sIdx) => (
                              <span
                                key={sIdx}
                                className="rounded-lg bg-amber-100/80 border border-amber-300/70 px-2.5 py-1 text-xs font-extrabold text-amber-950"
                              >
                                {st}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="text-[11px] font-black text-amber-800">
                            四段式作答結構提示
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {outline.fourSteps.map((stepText, stIdx) => (
                              <div
                                key={stIdx}
                                className="rounded-xl bg-white border border-amber-900/10 p-3 text-xs leading-relaxed text-stone-800"
                              >
                                {stepText}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      {aiErr && (
                        <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-bold text-rose-900 break-words">
                          {aiErr}
                        </div>
                      )}

                      {aiText && (
                        <div className="rounded-2xl border-2 border-sky-900/20 bg-gradient-to-b from-sky-50/60 to-white p-4 sm:p-5 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50/90 px-3 py-2 text-[11px] font-black text-amber-950">
                            <span className="inline-flex items-center gap-1.5">
                              <AlertTriangle className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                              <span>AI 生成，請對照條文原文與考科法規</span>
                            </span>
                            <span className="text-sky-900">AI 夫子申論拆解</span>
                          </div>

                          <EssayMarkdownContent rawText={aiText} />
                        </div>
                      )}

                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label
                            htmlFor={`draft-${qKey}`}
                            className="inline-flex items-center gap-1.5 text-xs font-black text-amber-950"
                          >
                            <FileText className="h-4 w-4 text-amber-800 shrink-0" />
                            <span>作答草稿區（自動暫存本機，切模組回來仍在）</span>
                          </label>
                          <span className="text-xs font-extrabold text-stone-600">
                            字數：{charCount} 字
                          </span>
                        </div>

                        <textarea
                          id={`draft-${qKey}`}
                          value={draftText}
                          onChange={(e) => handleDraftChange(qKey, e.target.value)}
                          rows={7}
                          placeholder="依四段架構練習擬答：一、爭點與前提；二、法源條號與要件；三、涵攝與例外；四、結論..."
                          className="w-full rounded-2xl border-2 border-amber-900/20 bg-[#fffdf9] p-3.5 text-sm leading-7 text-stone-800 focus:border-amber-700 focus:outline-none"
                        />

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleDraftChange(qKey, '')}
                            className="min-h-[34px] rounded-xl border border-stone-300 bg-white px-3 py-1 text-xs font-bold text-stone-600 hover:bg-stone-100 cursor-pointer"
                          >
                            清空本題草稿
                          </button>

                          {typeof onQuickSaveNote === 'function' && (
                            <button
                              type="button"
                              onClick={() =>
                                handleSaveDraftToNotes(q, qKey, draftText, aiText)
                              }
                              className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-emerald-700/35 bg-emerald-50 px-3.5 py-1.5 text-xs font-black text-emerald-950 hover:bg-emerald-100 cursor-pointer"
                            >
                              <BookmarkPlus className="h-3.5 w-3.5 shrink-0" />
                              <span>
                                {savedId === qKey
                                  ? '已收錄至秘笈'
                                  : '收錄架構、草稿與解析至秘笈'}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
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
