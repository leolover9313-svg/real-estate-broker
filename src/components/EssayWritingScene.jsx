import React, { useMemo, useState } from 'react';
import { PenLine, BookOpen, Quote, Sparkles, ChevronDown, Search, X, Copy, BookmarkPlus, Loader2, Wand2 } from 'lucide-react';
import * as geminiServiceModule from '../../services/geminiService.js';
import { getWritingAiQuota, consumeWritingAiUse, refundWritingAiUse, redeemPoints, getPointsBalance, POINTS_PRICING_DRAFT } from '../utils/points.js';
import { trackAiCall } from '../utils/analytics.js';

const callWritingAi = typeof geminiServiceModule?.askEssayMasterGemini === 'function' ? geminiServiceModule.askEssayMasterGemini : null;
const WRITING_AI_COST = POINTS_PRICING_DRAFT.redeemItems.writingAi.points;
const TIER_LABEL = { outer: '外門', inner: '內門', disciple: '親傳' };
import { WRITING_TOPICS, QUOTES, READINGS, WRITING_GUIDE } from '../data/writingData.js';

const TABS = [
  { key: 'topics', label: '歷屆題庫', Icon: PenLine },
  { key: 'quotes', label: '名言佳句', Icon: Quote },
  { key: 'reading', label: '好文選讀', Icon: BookOpen },
  { key: 'guide', label: '寫作心法', Icon: Sparkles },
];

const ALL = '全部';

// 篩選按鈕組：手機直屏自動換行，不左右滑動
function FilterGroup({ label, options, value, onChange }) {
  return (
    <div>
      <div className="mb-1.5 text-[11px] font-black tracking-wide text-violet-900">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {[ALL, ...options].map((opt) => (
          <button
            key={String(opt)}
            type="button"
            onClick={() => onChange(opt)}
            className={`min-h-[40px] rounded-full px-3.5 py-1.5 text-xs font-black cursor-pointer ${value === opt ? 'bg-violet-900 text-white shadow' : 'bg-white border border-violet-900/20 text-violet-950'}`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

function SearchBox({ value, onChange, placeholder }) {
  return (
    <label className="flex items-center gap-2 rounded-2xl border border-violet-900/20 bg-white px-3 py-2">
      <Search className="h-4 w-4 shrink-0 text-violet-800" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent text-sm font-bold text-amber-950 outline-none placeholder:font-normal placeholder:text-stone-400"
      />
      {value && (
        <button type="button" onClick={() => onChange('')} aria-label="清除搜尋" className="shrink-0 cursor-pointer text-stone-500">
          <X className="h-4 w-4" />
        </button>
      )}
    </label>
  );
}

function EmptyState({ onClear }) {
  return (
    <div className="rounded-3xl border-2 border-dashed border-violet-900/25 bg-[#fffdf8] p-6 text-center">
      <p className="text-sm font-black text-amber-950">查無符合的內容</p>
      <p className="mt-1 text-xs text-stone-600">換個關鍵字，或清除篩選看全部。</p>
      <button type="button" onClick={onClear} className="mt-3 min-h-[44px] rounded-full bg-violet-900 px-5 py-2 text-sm font-black text-white cursor-pointer">
        清除篩選
      </button>
    </div>
  );
}

export default function EssayWritingScene({ currentTier = 'outer', checkInDates = [], onQuickSaveNote, db = null }) {
  const [tab, setTab] = useState('topics');
  const [openId, setOpenId] = useState(null);

  // 歷屆題庫篩選
  const [topicQuery, setTopicQuery] = useState('');
  const [topicYear, setTopicYear] = useState(ALL);
  const [topicTheme, setTopicTheme] = useState(ALL);
  const [topicType, setTopicType] = useState(ALL);

  // 名言 / 好文篩選
  const [quoteQuery, setQuoteQuery] = useState('');
  const [quoteCategory, setQuoteCategory] = useState(ALL);
  const [readingTheme, setReadingTheme] = useState(ALL);

  const years = useMemo(
    () => [...new Set(WRITING_TOPICS.map((t) => t.year))].sort((a, b) => b - a),
    [],
  );
  const themes = useMemo(() => [...new Set(WRITING_TOPICS.map((t) => t.theme))], []);
  const types = useMemo(() => [...new Set(WRITING_TOPICS.map((t) => t.type))], []);
  const quoteCategories = useMemo(() => [...new Set(QUOTES.map((q) => q.category))], []);
  const readingThemes = useMemo(() => [...new Set(READINGS.map((r) => r.theme))], []);

  // 「全部」一律年份新到舊；同年維持資料順序
  const topics = useMemo(() => {
    const q = topicQuery.trim();
    return [...WRITING_TOPICS]
      .sort((a, b) => b.year - a.year)
      .filter((t) => topicYear === ALL || t.year === topicYear)
      .filter((t) => topicTheme === ALL || t.theme === topicTheme)
      .filter((t) => topicType === ALL || t.type === topicType)
      .filter((t) => !q || `${t.year} ${t.title} ${t.prompt} ${t.theme} ${t.type}`.includes(q));
  }, [topicQuery, topicYear, topicTheme, topicType]);

  const quotes = useMemo(() => {
    const q = quoteQuery.trim();
    return QUOTES
      .filter((item) => quoteCategory === ALL || item.category === quoteCategory)
      .filter((item) => !q || `${item.text} ${item.source} ${item.use} ${item.category}`.includes(q));
  }, [quoteQuery, quoteCategory]);

  const readings = useMemo(
    () => READINGS.filter((r) => readingTheme === ALL || r.theme === readingTheme),
    [readingTheme],
  );

  const clearTopics = () => { setTopicQuery(''); setTopicYear(ALL); setTopicTheme(ALL); setTopicType(ALL); };

  // AI 生成範文：每日限額（外門2/內門5/親傳10）+ 超限 30 點兌換
  const [aiQuota, setAiQuota] = useState(() => getWritingAiQuota(currentTier));
  const [aiResult, setAiResult] = useState({}); // id -> text
  const [aiLoadingId, setAiLoadingId] = useState(null);
  const [aiError, setAiError] = useState({}); // id -> message
  const [aiCopiedId, setAiCopiedId] = useState(null);
  const [aiSavedId, setAiSavedId] = useState(null);
  const refreshQuota = () => setAiQuota(getWritingAiQuota(currentTier));

  const generateSample = async (t, id) => {
    if (aiLoadingId) return;
    if (!callWritingAi) { setAiError((m) => ({ ...m, [id]: 'AI 夫子暫時忙碌，請稍後再試' })); return; }
    const gate = consumeWritingAiUse({ tier: currentTier });
    refreshQuota();
    if (!gate.ok) { setAiError((m) => ({ ...m, [id]: gate.message })); return; }
    setAiError((m) => ({ ...m, [id]: '' }));
    setAiLoadingId(id);
    try { trackAiCall(db, 'writing'); } catch {}
    try {
      const res = await callWritingAi({
        year: t.year || '',
        subject: '國文作文（不動產經紀人考試）',
        questionNum: '作文題',
        questionText: `請以「${t.title}」為題，寫一篇完整的國文作文範文，約600至800字。題目要旨：${t.prompt} 要求：結構完整（起承轉合、四段以上），立意明確，事例具體，文句流暢，適當引用名言佳句並註明出處，結尾收束有力。只輸出作文本文，不要加標題以外的說明、不要條列、不要解析。`,
        userDraft: '',
        onProgress: (partial) => {
          const text = partial?.structuredAnswer || partial?.teachingAnalysis || '';
          if (text) setAiResult((m) => ({ ...m, [id]: text }));
        },
      });
      const text = (res?.structuredAnswer || res?.teachingAnalysis || '').trim();
      if (!text) throw new Error('empty');
      setAiResult((m) => ({ ...m, [id]: text }));
    } catch {
      refundWritingAiUse({ usedCredit: gate.usedCredit });
      setAiError((m) => ({ ...m, [id]: 'AI 夫子暫時忙碌，次數已退回，請稍後再試' }));
    } finally {
      setAiLoadingId(null);
      refreshQuota();
    }
  };

  const redeemAndGenerate = (t, id) => {
    const r = redeemPoints('writingAi', checkInDates);
    if (!r.ok) { setAiError((m) => ({ ...m, [id]: r.message })); return; }
    refreshQuota();
    generateSample(t, id);
  };

  const copySample = async (t, id) => {
    try {
      await navigator.clipboard.writeText(`【${t.title}】\n\n${aiResult[id] || ''}`);
      setAiCopiedId(id); setTimeout(() => setAiCopiedId(null), 2000);
    } catch { setAiError((m) => ({ ...m, [id]: '複製失敗，請長按文字手動複製' })); }
  };

  const saveSampleToNotes = async (t, id) => {
    if (typeof onQuickSaveNote !== 'function') return;
    await onQuickSaveNote(`【文心劍閣 AI 範文｜${t.year} 年「${t.title}」】\n\n${aiResult[id] || ''}\n\n（AI 生成示範，學架構與立意，不要背誦抄寫）`, { subject: '國文作文' });
    setAiSavedId(id); setTimeout(() => setAiSavedId(null), 2000);
  };


  return (
    <div className="space-y-4">
      <section className="rounded-3xl border-2 border-violet-900/20 bg-gradient-to-b from-violet-50 to-[#fffaf0] p-5 sm:p-7 shadow-sm">
        <span className="rounded-full bg-violet-900 px-3 py-1 text-xs font-black text-violet-50">第七主題．國文作文</span>
        <h1 className="mt-3 text-2xl sm:text-3xl font-black text-amber-950">文心劍閣</h1>
        <p className="mt-1 text-sm text-stone-600 leading-relaxed text-justify">以筆為劍，劍氣書香。歷屆題目、原創範文概念、名言佳句與好文選讀，補齊國文作文的內涵。範文為本站原創示範，學架構與立意，不要背誦抄寫。</p>
      </section>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {TABS.map(({ key, label, Icon }) => (
          <button key={key} type="button" onClick={() => setTab(key)} className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2 text-sm font-black cursor-pointer ${tab === key ? 'bg-violet-900 text-white shadow' : 'bg-white border border-amber-900/15 text-amber-950'}`}>
            <Icon className="h-4 w-4 shrink-0" />{label}
          </button>
        ))}
      </div>

      {tab === 'topics' && (
        <div className="space-y-3">
          <section className="space-y-3 rounded-3xl border-2 border-violet-900/15 bg-[#fffdf8] p-4 shadow-2xs">
            <SearchBox value={topicQuery} onChange={setTopicQuery} placeholder="搜尋題目、關鍵字，例如：誠信、聽雨" />
            <FilterGroup label="年份（新到舊）" options={years.map((y) => `${y} 年`)} value={topicYear === ALL ? ALL : `${topicYear} 年`} onChange={(v) => setTopicYear(v === ALL ? ALL : Number(v.replace(' 年', '')))} />
            <FilterGroup label="主題分類" options={themes} value={topicTheme} onChange={setTopicTheme} />
            <FilterGroup label="題型" options={types} value={topicType} onChange={setTopicType} />
            <p className="text-xs font-bold text-stone-600">共 {topics.length} 題，依年份新到舊排列</p>
            <p className="rounded-2xl bg-violet-50 border border-violet-200 px-3 py-2 text-xs font-bold text-violet-950">
              ✨ AI 生成範文：{TIER_LABEL[currentTier] || '外門'}每日免費 {aiQuota.limit} 次，今日剩 {aiQuota.remaining} 次{aiQuota.credits > 0 ? `，兌換額度 ${aiQuota.credits} 次` : ''}；超限可用 {WRITING_AI_COST} 點兌換一次（目前 {getPointsBalance(checkInDates)} 點）
            </p>
          </section>

          {topics.length === 0 && <EmptyState onClear={clearTopics} />}
          {topics.map((t) => {
            const id = `${t.year}-${t.title}`;
            const open = openId === id;
            return (
              <article key={id} className="rounded-3xl border-2 border-amber-900/15 bg-[#fffdf8] p-4 sm:p-5 shadow-2xs">
                <button type="button" onClick={() => setOpenId(open ? null : id)} className="w-full flex items-center justify-between gap-3 text-left cursor-pointer">
                  <span className="min-w-0">
                    <span className="flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[11px] font-black text-amber-950">{t.year} 年</span>
                      <span className="rounded-full bg-violet-100 border border-violet-300 px-2.5 py-0.5 text-[11px] font-black text-violet-950">{t.theme}</span>
                      <span className="rounded-full bg-stone-100 border border-stone-300 px-2.5 py-0.5 text-[11px] font-black text-stone-700">{t.type}</span>
                    </span>
                    <span className="block mt-1.5 text-base sm:text-lg font-black text-amber-950">{t.title}</span>
                  </span>
                  <ChevronDown className={`h-5 w-5 shrink-0 text-amber-800 transition-transform ${open ? 'rotate-180' : ''}`} />
                </button>
                {open && (
                  <div className="mt-3 space-y-3 text-sm leading-loose">
                    <p className="text-stone-700 text-justify"><b className="text-amber-950">題目要旨：</b>{t.prompt}</p>
                    <p className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-amber-950"><b>最佳寫作架構：</b>{t.outline}</p>
                    <div className="rounded-2xl bg-violet-50 border border-violet-200 p-4">
                      <div className="font-black text-violet-950 mb-1">原創範文概念（節錄示範）</div>
                      <p className="text-stone-800 text-justify indent-8">{t.sample}</p>
                    </div>
                    <div className="rounded-2xl bg-[#fffdf8] border-2 border-dashed border-violet-300 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-black text-violet-950">🪄 AI 生成完整範文（約600–800字）</span>
                        <span className="text-[11px] font-black text-stone-500">今日剩 {aiQuota.remaining}/{aiQuota.limit} 次{aiQuota.credits > 0 ? `＋額度${aiQuota.credits}` : ''}</span>
                      </div>
                      {aiResult[id] && (
                        <div className="space-y-2">
                          {aiResult[id].split(/\n+/).filter(Boolean).map((para, i) => (
                            <p key={i} className="text-stone-800 text-justify indent-8">{para}</p>
                          ))}
                          <p className="text-[11px] text-stone-500">AI 生成示範，學架構與立意，不要背誦抄寫；引用出處請自行核對。</p>
                        </div>
                      )}
                      {aiError[id] && <p className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-bold text-rose-800">{aiError[id]}</p>}
                      <div className="flex flex-wrap gap-2">
                        <button type="button" disabled={!!aiLoadingId} onClick={() => generateSample(t, id)} className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-violet-900 px-4 py-2 text-sm font-black text-white cursor-pointer disabled:opacity-50">
                          {aiLoadingId === id ? <><Loader2 className="h-4 w-4 animate-spin" />夫子揮毫中…</> : <><Wand2 className="h-4 w-4" />{aiResult[id] ? '再生成一篇' : 'AI 生成範文'}</>}
                        </button>
                        {aiQuota.remaining === 0 && aiQuota.credits === 0 && (
                          <button type="button" disabled={!!aiLoadingId} onClick={() => redeemAndGenerate(t, id)} className="min-h-[44px] rounded-full bg-amber-100 border border-amber-400 px-4 py-2 text-sm font-black text-amber-950 cursor-pointer disabled:opacity-50">
                            用 {WRITING_AI_COST} 點兌換一次
                          </button>
                        )}
                        {aiResult[id] && (
                          <>
                            <button type="button" onClick={() => copySample(t, id)} className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-white border border-violet-900/25 px-4 py-2 text-sm font-black text-violet-950 cursor-pointer">
                              <Copy className="h-4 w-4" />{aiCopiedId === id ? '✓ 已複製' : '複製'}
                            </button>
                            <button type="button" onClick={() => saveSampleToNotes(t, id)} className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-white border border-violet-900/25 px-4 py-2 text-sm font-black text-violet-950 cursor-pointer">
                              <BookmarkPlus className="h-4 w-4" />{aiSavedId === id ? '✓ 已存秘笈' : '存秘笈'}
                            </button>
                          </>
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

      {tab === 'quotes' && (
        <div className="space-y-3">
          <section className="space-y-3 rounded-3xl border-2 border-violet-900/15 bg-[#fffdf8] p-4 shadow-2xs">
            <SearchBox value={quoteQuery} onChange={setQuoteQuery} placeholder="搜尋名言、出處，例如：荀子、誠信" />
            <FilterGroup label="主題分類" options={quoteCategories} value={quoteCategory} onChange={setQuoteCategory} />
            <p className="text-xs font-bold text-stone-600">共 {quotes.length} 句</p>
          </section>
          {quotes.length === 0 && <EmptyState onClear={() => { setQuoteQuery(''); setQuoteCategory(ALL); }} />}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {quotes.map((q) => (
              <figure key={q.text} className="rounded-3xl border-2 border-amber-900/15 bg-[#fffdf8] p-5 shadow-2xs">
                <span className="rounded-full bg-violet-100 border border-violet-300 px-2.5 py-0.5 text-[11px] font-black text-violet-950">{q.category}</span>
                <blockquote className="mt-2 text-base font-black text-amber-950 leading-relaxed text-justify">「{q.text}」</blockquote>
                <figcaption className="mt-2 text-xs text-stone-600">出處：{q.source}．適用：{q.use}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}

      {tab === 'reading' && (
        <div className="space-y-3">
          <section className="space-y-3 rounded-3xl border-2 border-violet-900/15 bg-[#fffdf8] p-4 shadow-2xs">
            <FilterGroup label="主題分類" options={readingThemes} value={readingTheme} onChange={setReadingTheme} />
            <p className="text-xs font-bold text-stone-600">共 {readings.length} 篇</p>
          </section>
          {readings.length === 0 && <EmptyState onClear={() => setReadingTheme(ALL)} />}
          {readings.map((r) => (
            <article key={r.title} className="rounded-3xl border-2 border-amber-900/15 bg-[#fffdf8] p-5 shadow-2xs">
              <span className="rounded-full bg-violet-100 border border-violet-300 px-2.5 py-0.5 text-[11px] font-black text-violet-950">{r.theme}</span>
              <h2 className="mt-2 text-lg font-black text-amber-950">{r.title}</h2>
              <p className="mt-2 text-sm leading-loose text-stone-800 text-justify indent-8">{r.body}</p>
            </article>
          ))}
        </div>
      )}

      {tab === 'guide' && (
        <section className="rounded-3xl border-2 border-amber-900/15 bg-[#fffdf8] p-5 shadow-2xs">
          <h2 className="text-lg font-black text-amber-950">寫作心法</h2>
          <ol className="mt-3 space-y-2.5 text-sm leading-loose text-stone-800 list-decimal pl-5">
            {WRITING_GUIDE.map((g) => <li key={g} className="text-justify">{g}</li>)}
          </ol>
        </section>
      )}
    </div>
  );
}
