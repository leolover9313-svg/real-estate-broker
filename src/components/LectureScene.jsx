import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, ChevronRight, Eye, EyeOff, List, Sparkles } from 'lucide-react';
import {
  LECTURE_FALLBACK_SECTIONS,
  parseLectureMarkdown,
} from '../utils/lectureParser.js';

const TONE_STYLES = {
  gold: 'border-amber-400 bg-amber-50/90 text-amber-950',
  red: 'border-rose-400 bg-rose-50/90 text-rose-950',
  blue: 'border-sky-400 bg-sky-50/90 text-sky-950',
  gray: 'border-stone-400 bg-stone-100/90 text-stone-900',
  green: 'border-emerald-400 bg-emerald-50/90 text-emerald-950',
};

const BADGE_STYLES = {
  gold: 'bg-amber-500 text-white',
  red: 'bg-rose-600 text-white',
  blue: 'bg-sky-600 text-white',
  gray: 'bg-stone-600 text-white',
  green: 'bg-emerald-600 text-white',
};

const LECTURE_URLS = [
  '/lecture-land-tax.md',
  './lecture-land-tax.md',
  'https://raw.githubusercontent.com/leolover9313-svg/real-estate-broker/main/public/lecture-land-tax.md',
  'https://raw.githubusercontent.com/leolover9313-svg/real-estate-broker/main/lecture-land-tax.md',
];

export default function LectureScene() {
  const [sections, setSections] = useState(LECTURE_FALLBACK_SECTIONS);
  const [activeId, setActiveId] = useState(LECTURE_FALLBACK_SECTIONS[0].id);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [sourceLabel, setSourceLabel] = useState('');
  const [revealedAnswers, setRevealedAnswers] = useState({});

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    const tryFetch = async () => {
      for (const url of LECTURE_URLS) {
        try {
          const res = await fetch(url, { cache: 'no-store' });
          if (!res.ok) continue;
          const text = await res.text();
          const trimmed = text.trim();
          if (
            trimmed &&
            !trimmed.startsWith('<!doctype html') &&
            !trimmed.startsWith('<!DOCTYPE html') &&
            !trimmed.startsWith('<html')
          ) {
            return { text, url };
          }
        } catch {
          // 繼續嘗試下一個來源
        }
      }
      throw new Error('NOT_FOUND');
    };

    tryFetch()
      .then(({ text, url }) => {
        if (cancelled) return;
        const parsed = parseLectureMarkdown(text);
        setSections(parsed);
        setActiveId(parsed[0]?.id || LECTURE_FALLBACK_SECTIONS[0].id);
        setSourceLabel(url.startsWith('http') ? 'GitHub Raw 備援' : '站內靜態檔');
        setLoadError('');
      })
      .catch(() => {
        if (cancelled) return;
        setSourceLabel('');
        setLoadError(
          '尚未讀取到 lecture-land-tax.md（請確認已放在 public/lecture-land-tax.md 並重新部署），目前顯示章節骨架。'
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const currentSection = useMemo(
    () => sections.find((s) => s.id === activeId) || sections[0],
    [sections, activeId]
  );

  const toggleAnswer = (key) => {
    setRevealedAnswers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="w-full max-w-full min-w-0 space-y-4">
      <section className="rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/10 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="h-5 w-5 text-amber-800 shrink-0" />
            <h1 className="text-lg sm:text-2xl font-black text-amber-950 truncate">
              土地法與土地相關稅法概要．御覽講堂
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {sourceLabel && (
              <span className="rounded-full bg-emerald-50 border border-emerald-300 px-2.5 py-1 text-[11px] font-black text-emerald-900">
                來源：{sourceLabel}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300 px-3 py-1 text-xs font-black text-amber-950">
              <Sparkles className="h-3.5 w-3.5 text-amber-800" />
              <span>共 {sections.length} 單元</span>
            </span>
          </div>
        </div>

        {loadError && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-950">
            {loadError}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* 章節列表 */}
          <aside className="lg:col-span-4 rounded-2xl border border-amber-900/15 bg-[#fffaf0] p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 px-2 py-1 text-xs font-black text-amber-900">
              <List className="h-4 w-4 shrink-0" />
              <span>章節目錄（點選閱讀）</span>
            </div>
            <div className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
              {sections.map((sec) => {
                const isActive = sec.id === currentSection?.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveId(sec.id)}
                    className={`shrink-0 lg:shrink w-auto lg:w-full min-h-[42px] px-3 py-2 rounded-xl text-left text-xs sm:text-sm font-black flex items-center justify-between gap-2 transition cursor-pointer ${
                      isActive
                        ? 'bg-amber-900 text-amber-50 shadow-xs'
                        : 'bg-white text-stone-800 border border-amber-900/10 hover:bg-amber-100/70'
                    }`}
                  >
                    <span className="truncate">{sec.title}</span>
                    <ChevronRight className="h-4 w-4 shrink-0 hidden lg:block" />
                  </button>
                );
              })}
            </div>
          </aside>

          {/* 講義內容閱讀區 */}
          <article className="lg:col-span-8 rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-4 sm:p-6 space-y-5 min-w-0">
            {loading ? (
              <div className="py-12 text-center text-sm font-bold text-stone-500">
                正在載入御覽講堂內容…
              </div>
            ) : (
              <>
                <h2 className="text-2xl sm:text-3xl font-black text-amber-950 tracking-tight border-b-2 border-amber-900/15 pb-3 break-words">
                  {currentSection?.title}
                </h2>

                {!currentSection?.blocks?.length ? (
                  <p className="text-sm sm:text-base leading-8 text-stone-600">
                    此章節尚無區塊內容。
                  </p>
                ) : (
                  <div className="space-y-4">
                    {currentSection.blocks.map((block, idx) => {
                      if (block.type === 'subheading') {
                        return (
                          <h3
                            key={idx}
                            className="text-lg sm:text-xl font-black text-amber-900 pt-2 break-words"
                          >
                            {block.text}
                          </h3>
                        );
                      }

                      if (block.type === 'paragraph') {
                        return (
                          <p
                            key={idx}
                            className="text-[15px] sm:text-base leading-8 text-stone-800 break-words"
                          >
                            {block.text}
                          </p>
                        );
                      }

                      if (block.type === 'list') {
                        return (
                          <ul
                            key={idx}
                            className="list-disc pl-6 space-y-2 text-[15px] sm:text-base leading-8 text-stone-800"
                          >
                            {block.items.map((item, i) => (
                              <li key={i} className="break-words">
                                {item}
                              </li>
                            ))}
                          </ul>
                        );
                      }

                      if (block.type === 'note') {
                        return (
                          <div
                            key={idx}
                            className={`rounded-2xl border-l-4 border p-4 space-y-1.5 ${
                              TONE_STYLES[block.tone] || TONE_STYLES.gray
                            }`}
                          >
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-black ${
                                BADGE_STYLES[block.tone] || BADGE_STYLES.gray
                              }`}
                            >
                              {block.label}
                            </span>
                            <div className="text-sm sm:text-[15px] leading-7 font-semibold whitespace-pre-line break-words">
                              {block.text}
                            </div>
                          </div>
                        );
                      }

                      if (block.type === 'table') {
                        return (
                          <div
                            key={idx}
                            className="w-full overflow-x-auto rounded-2xl border border-amber-900/20 bg-white -webkit-overflow-scrolling-touch"
                          >
                            <table className="min-w-[560px] w-full text-left border-collapse text-xs sm:text-sm">
                              <thead>
                                <tr className="bg-amber-100/90 text-amber-950">
                                  {block.headers.map((h, hi) => (
                                    <th
                                      key={hi}
                                      className="border-b border-amber-900/15 px-3.5 py-2.5 font-black whitespace-nowrap"
                                    >
                                      {h}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {block.rows.map((row, ri) => (
                                  <tr
                                    key={ri}
                                    className="border-b border-stone-200/70 last:border-b-0 even:bg-amber-50/30"
                                  >
                                    {row.map((cell, ci) => (
                                      <td
                                        key={ci}
                                        className="px-3.5 py-2.5 text-stone-800 align-top whitespace-nowrap sm:whitespace-normal"
                                      >
                                        {cell}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        );
                      }

                      if (block.type === 'question') {
                        const qKey = `${currentSection.id}-${idx}`;
                        const isOpen = !!revealedAnswers[qKey];
                        return (
                          <div
                            key={idx}
                            className="rounded-2xl border-2 border-amber-900/20 bg-white p-4 space-y-3"
                          >
                            <div className="text-sm sm:text-base font-black text-amber-950 leading-7 whitespace-pre-line">
                              {block.question}
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleAnswer(qKey)}
                              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-amber-900 px-3.5 py-2 text-xs font-black text-amber-50 hover:bg-amber-800 cursor-pointer"
                            >
                              {isOpen ? (
                                <>
                                  <EyeOff className="h-4 w-4" />
                                  <span>隱藏答案</span>
                                </>
                              ) : (
                                <>
                                  <Eye className="h-4 w-4" />
                                  <span>點一下顯示答案</span>
                                </>
                              )}
                            </button>
                            <div
                              className={`rounded-xl border px-3.5 py-3 text-xs sm:text-sm leading-7 whitespace-pre-line transition ${
                                isOpen
                                  ? 'border-emerald-300 bg-emerald-50/80 text-emerald-950 font-semibold'
                                  : 'border-stone-200 bg-stone-100 text-transparent select-none blur-xs'
                              }`}
                            >
                              {block.answer}
                            </div>
                          </div>
                        );
                      }

                      return null;
                    })}
                  </div>
                )}
              </>
            )}
          </article>
        </div>
      </section>
    </div>
  );
}
