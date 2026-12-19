import React, { useState } from 'react';
import { PenLine, BookOpen, Quote, Sparkles, ChevronDown } from 'lucide-react';
import { WRITING_TOPICS, QUOTES, READINGS, WRITING_GUIDE } from '../data/writingData.js';

const TABS = [
  { key: 'topics', label: '歷屆題庫', Icon: PenLine },
  { key: 'quotes', label: '名言佳句', Icon: Quote },
  { key: 'reading', label: '好文選讀', Icon: BookOpen },
  { key: 'guide', label: '寫作心法', Icon: Sparkles },
];

export default function EssayWritingScene() {
  const [tab, setTab] = useState('topics');
  const [openYear, setOpenYear] = useState(null);
  return (
    <div className="space-y-4">
      <section className="rounded-3xl border-2 border-violet-900/20 bg-gradient-to-b from-violet-50 to-[#fffaf0] p-5 sm:p-7 shadow-sm">
        <span className="rounded-full bg-violet-900 px-3 py-1 text-xs font-black text-violet-50">第七主題．文心書院</span>
        <h1 className="mt-3 text-2xl sm:text-3xl font-black text-amber-950">國文作文</h1>
        <p className="mt-1 text-sm text-stone-600 leading-relaxed text-justify">歷屆題目、原創範文概念、名言佳句與好文選讀，補齊國文作文的內涵。範文為本站原創示範，學架構與立意，不要背誦抄寫。</p>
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
          {WRITING_TOPICS.map((t) => {
            const id = `${t.year}-${t.title}`;
            const open = openYear === id;
            return (
              <article key={id} className="rounded-3xl border-2 border-amber-900/15 bg-[#fffdf8] p-4 sm:p-5 shadow-2xs">
                <button type="button" onClick={() => setOpenYear(open ? null : id)} className="w-full flex items-center justify-between gap-3 text-left cursor-pointer">
                  <span className="min-w-0">
                    <span className="rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[11px] font-black text-amber-950">{t.year} 年．{t.type}</span>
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
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
      {tab === 'quotes' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {QUOTES.map((q) => (
            <figure key={q.text} className="rounded-3xl border-2 border-amber-900/15 bg-[#fffdf8] p-5 shadow-2xs">
              <blockquote className="text-base font-black text-amber-950 leading-relaxed text-justify">「{q.text}」</blockquote>
              <figcaption className="mt-2 text-xs text-stone-600">出處：{q.source}．適用：{q.use}</figcaption>
            </figure>
          ))}
        </div>
      )}
      {tab === 'reading' && (
        <div className="space-y-3">
          {READINGS.map((r) => (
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
