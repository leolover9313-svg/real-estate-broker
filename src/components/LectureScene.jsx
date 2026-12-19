import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Check, ChevronDown, ChevronRight, Eye, EyeOff, Lock } from 'lucide-react';
import { unlockLectureChapterWithPoints, usePointsWallet } from '../utils/points.js';
import { getLectureChapterExamFreq, getLectureChapterTier } from '../utils/lectureTiers.js';
import { LECTURES } from '../../data/lectures.js';

// ---------- 解析：## 切章，### 切段 ----------
function parseChapters(md) {
  const parts = md.split(/^# /m).slice(2); // 第一段是講義總標題，跳過
  return parts.map((part, i) => {
    const nl = part.indexOf('\n');
    const title = part.slice(0, nl).trim();
    const body = part.slice(nl + 1);
    const secParts = body.split(/^## /m);
    const intro = secParts[0].trim();
    const sections = secParts.slice(1).map((s) => {
      const n = s.indexOf('\n');
      return { heading: s.slice(0, n).trim(), body: s.slice(n + 1).trim() };
    });
    const words = body.replace(/\s/g, '').length;
    return { id: 'ch-' + i, title, intro, sections, minutes: Math.max(1, Math.round(words / 400)) };
  });
}

// ---------- 行內粗體 **x** ----------
function Inline({ text }) {
  const bits = String(text).split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {bits.map((b, i) =>
        b.startsWith('**') ? (
          <strong key={i} className="font-black text-amber-950">{b.slice(2, -2)}</strong>
        ) : (
          <span key={i}>{b}</span>
        )
      )}
    </>
  );
}

const TONES = [
  { key: '💡', label: '重點', cls: 'border-amber-400 bg-amber-50 text-amber-950' },
  { key: '⚠️', label: '陷阱', cls: 'border-rose-400 bg-rose-50 text-rose-950' },
  { key: '📜', label: '法條', cls: 'border-sky-400 bg-sky-50 text-sky-950' },
  { key: '📋', label: '函釋要點', cls: 'border-stone-400 bg-stone-100 text-stone-900' },
  { key: '🧮', label: '試算', cls: 'border-emerald-400 bg-emerald-50 text-emerald-950' },
];

// ---------- 段落內容渲染：表格 / 眉註 / 條列 / 段落 ----------
function Blocks({ body }) {
  const lines = body.split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (/^\|.*\|$/.test(line.trim())) {
      const rows = [];
      while (i < lines.length && /^\|.*\|$/.test(lines[i].trim())) {
        rows.push(lines[i].trim().slice(1, -1).split('|').map((c) => c.trim()));
        i++;
      }
      const data = rows.filter((r) => !r.every((c) => /^[-: ]+$/.test(c)));
      const header = data[0] || [];
      out.push(
        <div key={out.length}>
        <div className="sm:hidden space-y-2">
          {data.slice(1).map((row, ri) => (
            <div key={ri} className="rounded-2xl border border-amber-900/20 bg-white p-3 space-y-1.5">
              {row.map((cell, ci) => (
                <div key={ci} className="flex gap-2 text-sm leading-6">
                  <span className="shrink-0 font-black text-amber-900">{header[ci] || ''}</span>
                  <span className="min-w-0 break-words"><Inline text={cell} /></span>
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="hidden sm:block overflow-x-auto rounded-2xl border border-amber-900/20 bg-white">
          <table className="min-w-[520px] w-full text-left border-collapse text-sm">
            <tbody>
              {data.map((row, ri) => (
                <tr key={ri} className={ri === 0 ? 'bg-amber-100 font-black text-amber-950' : 'border-t border-stone-200 even:bg-amber-50/40'}>
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-3 py-2 align-top"><Inline text={cell} /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div></div>
      );
      continue;
    }
    if (line.trim().startsWith('>')) {
      const buf = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        buf.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      const text = buf.join('\n');
      const tone = TONES.find((t) => text.includes(t.key)) || TONES[3];
      out.push(
        <div key={out.length} className={`rounded-2xl border-l-4 border p-4 text-sm leading-7 whitespace-pre-line ${tone.cls}`}>
          <Inline text={text} />
        </div>
      );
      continue;
    }
    if (/^\s*[-*] /.test(line) || /^\s*\d+\. /.test(line)) {
      const items = [];
      while (i < lines.length && (/^\s*[-*] /.test(lines[i]) || /^\s*\d+\. /.test(lines[i]))) {
        items.push(lines[i].replace(/^\s*(?:[-*]|\d+\.)\s*/, ''));
        i++;
      }
      out.push(
        <ul key={out.length} className="list-disc pl-6 space-y-2 text-[15px] sm:text-base leading-8 text-justify text-stone-800">
          {items.map((it, k) => <li key={k}><Inline text={it} /></li>)}
        </ul>
      );
      continue;
    }
    if (line.trim() === '' || line.trim() === '---') { i++; continue; }
    if (line.trim().startsWith('### ')) {
      out.push(<h4 key={out.length} className="text-base sm:text-lg font-black text-amber-900 pt-3 pb-1 border-l-4 border-amber-400 pl-3">{line.trim().slice(4)}</h4>);
      i++; continue;
    }
    if (line.trim().startsWith('```')) {
      const buf = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) { buf.push(lines[i]); i++; }
      i++;
      out.push(
        <pre key={out.length} className="rounded-2xl bg-stone-900 text-amber-50 p-4 text-sm leading-7 whitespace-pre-wrap">{buf.join('\n')}</pre>
      );
      continue;
    }
    out.push(
      <p key={out.length} className="text-[15px] sm:text-base leading-8 sm:leading-9 text-justify [text-justify:inter-ideograph] tracking-wide text-stone-800">
        <Inline text={line.trim()} />
      </p>
    );
    i++;
  }
  return <div className="space-y-4">{out}</div>;
}

// ---------- 範例題答案遮罩 ----------
function SampleSection({ body }) {
  const [open, setOpen] = useState(false);
  const idx = body.indexOf('**答案');
  const q = idx >= 0 ? body.slice(0, idx) : body;
  const a = idx >= 0 ? body.slice(idx) : '';
  return (
    <div className="space-y-3">
      <Blocks body={q} />
      {a && (
        <>
          <button type="button" onClick={() => setOpen(!open)}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-amber-900 px-3.5 py-2 text-xs font-black text-amber-50 cursor-pointer">
            {open ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {open ? '隱藏答案' : '點一下顯示答案'}
          </button>
          {open && (
            <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4">
              <Blocks body={a} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

const LS_KEY = 'lecture-progress-v2';

export default function LectureScene({ currentTier = 'outer', checkInDates = [], onGoMembership } = {}) {
  const { wallet, balance, setWallet, unlimited } = usePointsWallet(checkInDates, currentTier);
  const [lockMsg, setLockMsg] = useState('');
  const fullAccess = unlimited || ['inner','disciple','master'].includes(currentTier);
  const [subjectId, setSubjectId] = useState('land');
  const subject = LECTURES.find((l) => l.id === subjectId) || LECTURES[0];
  const chapters = useMemo(() => parseChapters(subject.md), [subject]);
  const saved = useMemo(() => {
    try { return JSON.parse(localStorage.getItem(LS_KEY)) || {}; } catch { return {}; }
  }, []);
  const [activeId, setActiveId] = useState(null);
  const [done, setDone] = useState(saved.done || {});
  const [closedSec, setClosedSec] = useState({});
  const [progress, setProgress] = useState(0);
  const articleRef = useRef(null);
  const subjectStripRef = useRef(null);
  const chapterStripRef = useRef(null);

  const current = chapters.find((c) => c.id === activeId) || chapters[0];
  const doneKey = subjectId + ':' + current.id;

  useEffect(() => {
    try { localStorage.setItem(LS_KEY, JSON.stringify({ activeId, done })); } catch {}
  }, [activeId, done]);

  useEffect(() => { setClosedSec({}); setProgress(0); window.scrollTo({ top: 0 }); }, [activeId]);

  useEffect(() => {
    const onScroll = () => {
      const el = articleRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      const read = Math.min(Math.max(-rect.top, 0), Math.max(total, 1));
      setProgress(total > 0 ? Math.round((read / total) * 100) : 100);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [activeId, closedSec]);

  const doneCount = chapters.filter((c) => done[subjectId + ':' + c.id]).length;
  const chapterKey = (ch) => subjectId + ':' + ch.id;
  const isUnlocked = (ch, idx) => fullAccess || idx < 3 || wallet.unlockedLectureChapters.includes(chapterKey(ch));
  const currentIdx = chapters.indexOf(current);
  const currentUnlocked = isUnlocked(current, currentIdx);
  const currentTierInfo = getLectureChapterTier(chapterKey(current));
  const currentFreq = getLectureChapterExamFreq(chapterKey(current));
  const handleUnlock = () => {
    const res = unlockLectureChapterWithPoints(
      chapterKey(current),
      currentTierInfo.points,
      checkInDates,
      wallet,
      { unlimited, tierLabel: `${currentTierInfo.starText} ${currentTierInfo.label}` }
    );
    if (res.wallet) setWallet(res.wallet);
    setLockMsg(res.ok ? (res.message || '這一章已解鎖，慢慢看，不用急。') : res.message);
  };

  return (
    <div className="w-full max-w-full min-w-0 space-y-4">
      <div className="sticky top-0 z-20 h-1.5 rounded-full bg-amber-100 overflow-hidden">
        <div className="h-full bg-amber-700 transition-all" style={{ width: progress + '%' }} />
      </div>

      <section className="rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/10 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="h-5 w-5 text-amber-800 shrink-0" />
            <h1 className="text-lg sm:text-2xl font-black text-amber-950">{subject.name}．御覽講堂</h1>
          </div>
          <span className="rounded-full bg-amber-100 border border-amber-300 px-3 py-1 text-xs font-black text-amber-950">
            已讀完 {doneCount} / {chapters.length} 章
          </span>
        </div>

        <div ref={subjectStripRef} className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
          {LECTURES.map((l) => (
            <button key={l.id} type="button"
              onClick={() => { setSubjectId(l.id); setActiveId(null); requestAnimationFrame(()=>{ if(chapterStripRef.current) chapterStripRef.current.scrollLeft=0; }); }}
              className={`min-h-[42px] rounded-2xl sm:rounded-full px-3 sm:px-4 py-2 text-sm font-black cursor-pointer break-words ${
                l.id === subjectId ? 'bg-amber-900 text-amber-50' : 'bg-white border border-amber-900/20 text-stone-800 hover:bg-amber-100/70'
              }`}>
              {l.name}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <aside className="lg:col-span-4 rounded-2xl border border-amber-900/15 bg-[#fffaf0] p-3 space-y-1.5">
            <div className="px-2 py-1 text-xs font-black text-amber-900">章節目錄（點選閱讀）</div>
            <div className="px-2 pb-1 text-[11px] leading-5 text-stone-500">★ 基礎 20 點 · ★★ 重要 40 點 · ★★★ 核心必考 50 點；約考次數為近十年（106–115 年）題庫關鍵字比對估計</div>
            <div ref={chapterStripRef} className="flex flex-col gap-1.5">
              {chapters.map((ch, chIdx) => {
                const tierInfo = getLectureChapterTier(chapterKey(ch));
                const freq = getLectureChapterExamFreq(chapterKey(ch));
                return (
                <button key={ch.id} type="button" onClick={(e) => { setActiveId(ch.id); e.currentTarget.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'}); }}
                  className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-left text-xs sm:text-sm font-black flex items-center justify-between gap-2 cursor-pointer ${
                    ch.id === current.id ? 'bg-amber-900 text-amber-50' : 'bg-white text-stone-800 border border-amber-900/10 hover:bg-amber-100/70'
                  }`}>
                  <span className="min-w-0">
                    <span className="block break-words leading-snug line-clamp-2">{ch.title}</span>
                    <span className="mt-0.5 flex flex-wrap gap-x-2 text-[11px] font-bold opacity-75">
                      <span>{tierInfo.starText} {tierInfo.label}</span>
                      {freq != null && <span>近十年約考 {freq} 次</span>}
                    </span>
                  </span>
                  {done[subjectId + ':' + ch.id]
                    ? <Check className="h-4 w-4 shrink-0 text-emerald-500" />
                    : !isUnlocked(ch, chIdx)
                      ? <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-black opacity-80"><Lock className="h-3.5 w-3.5" />{tierInfo.points}點</span>
                      : chIdx < 3 && !fullAccess
                        ? <span className="shrink-0 text-[11px] font-black text-emerald-600">免費</span>
                        : <ChevronRight className="h-4 w-4 shrink-0 hidden lg:block" />}
                </button>
                );
              })}
            </div>
          </aside>

          <article ref={articleRef} className="lg:col-span-8 rounded-2xl border border-amber-900/15 bg-[#fffdf9] px-5 py-5 sm:p-7 space-y-5 min-w-0">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-amber-950 border-b-2 border-amber-900/15 pb-3">{current.title}</h2>
              <p className="mt-2 text-xs font-bold text-stone-500">預估閱讀約 {current.minutes} 分鐘 · {currentTierInfo.starText} {currentTierInfo.label}{currentFreq != null ? ` · 近十年約考 ${currentFreq} 次` : ''} · 點段落標題可以收合</p>
            </div>

            {!currentUnlocked ? (
              <div className="rounded-3xl border-2 border-amber-300 bg-amber-50 p-5 sm:p-7 space-y-4 text-center">
                <div className="text-4xl">🔒</div>
                <h3 className="text-xl font-black text-amber-950">這一章還沒解鎖</h3>
                <p className="text-sm sm:text-base leading-7 text-stone-700">外門弟子每科免費看前三章，先看看合不合你的讀法。這一章是{currentTierInfo.starText} {currentTierInfo.label}{currentFreq != null ? `，近十年約考 ${currentFreq} 次` : ''}，用 {currentTierInfo.points} 點解鎖就好，解鎖後一直能看；成為內門弟子則四科全開。</p>
                <p className="text-sm font-black text-amber-900">目前點數：{unlimited ? '∞ 掌門人' : balance + ' 點'}{wallet.credits.lectureChapter > 0 ? ` · 已有 ${wallet.credits.lectureChapter} 次解鎖額度` : ''}</p>
                {lockMsg && <p className="rounded-xl bg-white border border-amber-200 px-3 py-2 text-sm font-bold text-amber-950">{lockMsg}</p>}
                <div className="flex flex-wrap justify-center gap-2">
                  <button type="button" onClick={handleUnlock} className="min-h-[44px] rounded-xl bg-amber-900 px-5 py-2 text-sm font-black text-amber-50 cursor-pointer">{wallet.credits.lectureChapter > 0 ? '用解鎖額度打開本章' : `用 ${currentTierInfo.points} 點解鎖本章`}</button>
                  {onGoMembership && <button type="button" onClick={onGoMembership} className="min-h-[44px] rounded-xl bg-white border border-amber-900/25 px-5 py-2 text-sm font-black text-amber-950 cursor-pointer">去拜師入門看看</button>}
                  <button type="button" onClick={() => setActiveId(chapters[0].id)} className="min-h-[44px] rounded-xl bg-white border border-amber-900/25 px-5 py-2 text-sm font-black text-amber-950 cursor-pointer">回第一章免費看</button>
                </div>
                <p className="text-xs text-stone-500">簽到可以累積點數，不用急著花錢。</p>
              </div>
            ) : (<>
            {lockMsg && <p className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm font-bold text-emerald-900">{lockMsg}</p>}
            {current.intro && <Blocks body={current.intro} />}

            {current.sections.map((sec, si) => {
              const isOpen = !closedSec[si];
              const isSample = sec.heading.includes('範例題') || sec.heading.includes('歷屆');
              return (
                <div key={si} className="rounded-2xl border border-amber-900/15 bg-white overflow-hidden">
                  <button type="button" onClick={() => setClosedSec({ ...closedSec, [si]: isOpen })}
                    className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-amber-50">
                    <span className="text-base sm:text-lg font-black text-amber-900">{sec.heading}</span>
                    <ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-5">
                      {isSample ? <SampleSection body={sec.body} /> : <Blocks body={sec.body} />}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="flex flex-wrap gap-2 pt-2">
              <button type="button"
                onClick={() => setDone({ ...done, [doneKey]: !done[doneKey] })}
                className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-black cursor-pointer ${
                  done[doneKey] ? 'bg-emerald-600 text-white' : 'bg-amber-900 text-amber-50'
                }`}>
                {done[doneKey] ? '✓ 本章已讀完（點按取消）' : '標記本章已讀完'}
              </button>
              {chapters[chapters.indexOf(current) + 1] && (
                <button type="button"
                  onClick={() => setActiveId(chapters[chapters.indexOf(current) + 1].id)}
                  className="min-h-[44px] rounded-xl px-4 py-2 text-sm font-black bg-white border border-amber-900/20 text-amber-950 cursor-pointer">
                  下一章 →
                </button>
              )}
            </div>
            </>)}
          </article>
        </div>
      </section>
    </div>
  );
}
