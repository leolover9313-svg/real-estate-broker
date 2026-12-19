import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PenLine, BookOpen, Quote, Sparkles, ChevronDown, Search, X, Copy, BookmarkPlus, Loader2, Wand2 } from 'lucide-react';
import { getWritingAiQuota, consumeWritingAiUse, refundWritingAiUse, redeemPoints, getPointsBalance, formatPointsBalance, isUnlimitedTier, POINTS_PRICING_DRAFT, POINTS_CHANGED_EVENT } from '../utils/points.js';
import { trackAiCall } from '../utils/analytics.js';

// 文心劍閣專用國文作文生成：不可用申論 AI（askEssayMasterGemini），
// 那支函式會強制套「破題與結論／法規依據與要件／涵攝與例外／結論綜整」申論格式。
// 這裡直接呼叫 Gemini，prompt 只要求寫作文本文。
const WRITING_MODEL_ORDER = [
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-3-flash',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
];

function cleanWritingText(raw, title) {
  return String(raw || '')
    .split(/\r?\n/)
    .map((line) => line.replace(/\*\*/g, '').replace(/^#+\s*/, '').trim())
    // 保險：萬一模型還是吐申論小標題，整行拿掉
    .filter((line) => !/^[一二三四五六七八九十]+、.*(破題|法規依據|涵攝|結論綜整|教學解析)/.test(line))
    .filter((line) => !line.includes('==='))
    .filter((line) => line !== title && line !== `【${title}】`)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function askWritingGemini({ title, prompt: topicPrompt, type, theme }) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) throw new Error('夫子暫時忙碌，請稍後再試');

  const prompt = [
    '你是一位台灣國文老師，請直接寫一篇國文作文範文本文。',
    `題目：「${title}」`,
    topicPrompt ? `題目要旨（僅供理解題意，不要在文章中分析它）：${topicPrompt}` : '',
    type ? `題型：${type}` : '',
    theme ? `主題方向：${theme}` : '',
    '',
    '寫作要求：',
    '1. 全文約 600 至 800 字，四到五段，起承轉合完整，段與段之間空一行。',
    '2. 依題型寫：抒情題以具體生活場景與感受入筆；議論題立場明確、舉例說理；記敘題有人物與事件。',
    '3. 文句流暢優美，可適當引用一句名言佳句並註明出處，事例具體，不要空泛口號。',
    '4. 結尾收束有力，呼應開頭，不要喊口號式的結語。',
    '',
    '嚴格禁止：',
    '- 不要小標題、不要條列、不要編號段落。',
    '- 不要申論結構，不要「破題與結論」「法規依據與要件」「涵攝與例外」「結論綜整」這類段落。',
    '- 不要引用法條，不要提不動產法規、國土計畫法、都市計畫法等法律內容。',
    '- 不要分析題目、不要說明寫作策略、不要提評分、閱卷、考生、考試。',
    '- 不要加標題、不要前言後記、不要說明你如何寫。',
    '',
    '直接從作文第一段開始寫，只輸出作文本文。',
  ].filter(Boolean).join('\n');

  let lastError = null;
  for (const model of WRITING_MODEL_ORDER) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.8, maxOutputTokens: 2048 },
          }),
          signal: controller.signal,
        },
      );
      if (!res.ok) { lastError = new Error(`HTTP ${res.status}`); continue; }
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.map((p) => p?.text || '').join('').trim() || '';
      const cleaned = cleanWritingText(text, title);
      if (cleaned.length >= 200) return cleaned;
      lastError = new Error('empty');
    } catch (err) {
      lastError = err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError || new Error('夫子暫時忙碌，請稍後再試');
}
const WRITING_AI_COST = POINTS_PRICING_DRAFT.redeemItems.writingAi.points;
const TIER_LABEL = { outer: '外門', inner: '內門', disciple: '親傳', master: '掌門人' };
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

export default function EssayWritingScene({ currentTier = 'outer', checkInDates = [], onQuickSaveNote, db = null, role = 'none', onAiLimitBlocked }) {
  const isMaster = role === 'main' || isUnlimitedTier(currentTier);
  const [tab, setTab] = useState('topics');
  const [openId, setOpenId] = useState(null);
  const topicRefs = useRef({});

  // 點題目展開後，把該題捲到畫面上方（扣掉 sticky 頂欄高度），不用手動滑
  const toggleTopic = (id) => {
    const willOpen = openId !== id;
    setOpenId(willOpen ? id : null);
    if (!willOpen) return;
    // 等展開渲染完（上一題收合會讓版面位移）再量位置捲動
    requestAnimationFrame(() => {
      setTimeout(() => {
        const el = topicRefs.current[id];
        if (!el) return;
        const stickyHeader = document.querySelector('header.sticky');
        const offset = (stickyHeader ? stickyHeader.getBoundingClientRect().height : 88) + 12;
        const top = window.scrollY + el.getBoundingClientRect().top - offset;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }, 60);
    });
  };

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
  const [aiNotice, setAiNotice] = useState({}); // id -> 扣點提示
  // 點數餘額用 state 顯示，扣點後立刻更新（以前只在最上方配額條小字，捲到題目處看不到）
  const [pointsBalance, setPointsBalance] = useState(() => getPointsBalance(checkInDates));
  const refreshQuota = () => {
    setAiQuota(getWritingAiQuota(currentTier));
    setPointsBalance(getPointsBalance(checkInDates));
  };
  useEffect(() => { refreshQuota(); }, [checkInDates, currentTier]);
  useEffect(() => {
    const onChanged = () => setPointsBalance(getPointsBalance(checkInDates));
    window.addEventListener(POINTS_CHANGED_EVENT, onChanged);
    window.addEventListener('focus', onChanged);
    return () => {
      window.removeEventListener(POINTS_CHANGED_EVENT, onChanged);
      window.removeEventListener('focus', onChanged);
    };
  }, [checkInDates]);

  const generateSample = async (t, id) => {
    if (aiLoadingId) return;
    const gate = consumeWritingAiUse({ tier: currentTier });
    refreshQuota();
    if (!gate.ok) {
      setAiError((m) => ({ ...m, [id]: gate.message }));
      onAiLimitBlocked?.({ message: gate.message, redeemItem: 'writingAi', redeemCost: WRITING_AI_COST, retry: () => generateSample(t, id) });
      return;
    }
    setAiError((m) => ({ ...m, [id]: '' }));
    setAiLoadingId(id);
    try { trackAiCall(db, 'writing'); } catch {}
    try {
      const text = await askWritingGemini({
        title: t.title,
        prompt: t.prompt,
        type: t.type,
        theme: t.theme,
      });
      if (!text) throw new Error('empty');
      setAiResult((m) => ({ ...m, [id]: text }));
    } catch {
      refundWritingAiUse({ usedCredit: gate.usedCredit, tier: currentTier });
      setAiError((m) => ({ ...m, [id]: 'AI 夫子暫時忙碌，次數已退回，請稍後再試' }));
    } finally {
      setAiLoadingId(null);
      refreshQuota();
    }
  };

  const redeemAndGenerate = (t, id) => {
    const r = redeemPoints('writingAi', checkInDates, null, { unlimited: isMaster });
    if (!r.ok) {
      setAiError((m) => ({ ...m, [id]: r.message }));
      refreshQuota();
      onAiLimitBlocked?.({ message: r.message, redeemItem: 'writingAi', redeemCost: WRITING_AI_COST, retry: () => generateSample(t, id) });
      return;
    }
    // 立刻顯示扣點後餘額，使用者在題目處就看得到，不用捲回最上方
    setPointsBalance(r.balance);
    setAiNotice((m) => ({ ...m, [id]: isMaster ? '👑 掌門人特權：不扣點，正在生成範文…' : `已扣 ${r.cost} 點，目前剩 ${r.balance} 點，正在生成範文…` }));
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
        <span className="rounded-full bg-violet-900 px-3 py-1 text-xs font-black text-violet-50">國文作文</span>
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
            <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-violet-50 border border-violet-200 px-3 py-2.5">
              <span className="rounded-full bg-amber-400 px-3 py-1 text-sm font-black text-amber-950">{isMaster ? '👑 ∞ 掌門人' : `🪙 目前 ${formatPointsBalance(pointsBalance, currentTier)}`}</span>
              <span className="text-xs font-bold text-violet-950">
                {isMaster
                  ? '✨ AI 生成範文：掌門人特權，不限次、不扣點，隨便生成'
                  : `✨ AI 生成範文：${TIER_LABEL[currentTier] || '外門'}每日免費 ${aiQuota.limit} 次，今日剩 ${aiQuota.remaining} 次${aiQuota.credits > 0 ? `，兌換額度 ${aiQuota.credits} 次` : ''}；超限可用 ${WRITING_AI_COST} 點兌換一次`}
              </span>
            </div>
          </section>

          {topics.length === 0 && <EmptyState onClear={clearTopics} />}
          {topics.map((t) => {
            const id = `${t.year}-${t.title}`;
            const open = openId === id;
            return (
              <article key={id} ref={(el) => { topicRefs.current[id] = el; }} className="rounded-3xl border-2 border-amber-900/15 bg-[#fffdf8] p-4 sm:p-5 shadow-2xs">
                <button type="button" onClick={() => toggleTopic(id)} className="w-full flex items-center justify-between gap-3 text-left cursor-pointer">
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
                        <span className="text-[11px] font-black text-stone-500">{isMaster ? '👑 掌門人不限次．🪙 ∞' : `今日剩 ${aiQuota.remaining}/${aiQuota.limit} 次${aiQuota.credits > 0 ? `＋額度${aiQuota.credits}` : ''}．🪙 目前 ${pointsBalance} 點`}</span>
                      </div>
                      {aiResult[id] && (
                        <div className="space-y-2">
                          {aiResult[id].split(/\n+/).filter(Boolean).map((para, i) => (
                            <p key={i} className="text-stone-800 text-justify indent-8">{para}</p>
                          ))}
                          <p className="text-[11px] text-stone-500">AI 生成示範，學架構與立意，不要背誦抄寫；引用出處請自行核對。</p>
                        </div>
                      )}
                      {aiNotice[id] && <p className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800">{aiNotice[id]}</p>}
                      {aiError[id] && <p className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-bold text-rose-800">{aiError[id]}</p>}
                      <div className="flex flex-wrap gap-2">
                        <button type="button" disabled={!!aiLoadingId} onClick={() => generateSample(t, id)} className="min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-violet-900 px-4 py-2 text-sm font-black text-white cursor-pointer disabled:opacity-50">
                          {aiLoadingId === id ? <><Loader2 className="h-4 w-4 animate-spin" />夫子揮毫中…</> : <><Wand2 className="h-4 w-4" />{aiResult[id] ? '再生成一篇' : 'AI 生成範文'}</>}
                        </button>
                        {aiQuota.remaining === 0 && aiQuota.credits === 0 && (
                          <button type="button" disabled={!!aiLoadingId} onClick={() => redeemAndGenerate(t, id)} className="min-h-[44px] rounded-full bg-amber-100 border border-amber-400 px-4 py-2 text-sm font-black text-amber-950 cursor-pointer disabled:opacity-50">
                            用 {WRITING_AI_COST} 點兌換一次（目前 {pointsBalance} 點）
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
              <div className="mt-3 space-y-4">
                {String(r.body || '').split(/\n\s*\n/).map((para) => para.trim()).filter(Boolean).map((para, i) => (
                  <p key={i} className="text-sm leading-loose text-stone-800 text-justify indent-8">{para}</p>
                ))}
              </div>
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
