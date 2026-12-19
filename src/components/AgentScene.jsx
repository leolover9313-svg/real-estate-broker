import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AGENT_QUESTIONS } from '../data/agentQuestions.js';
import { AGENT_LECTURES } from '../data/agentLectures.js';

// ============================================================
// 菜鳥私塾「營業員區」（免費引流區）
// - 10 科選單 / 分科刷題 / 模擬考（10 科各抽 10 題、60 分及格）/ 講義 10 章
// - 題目來源：全聯會《不動產經紀營業員資格取得測驗題庫》113/1/17 修正版
//   本站非官方，解析為本站自寫，考試以主管機關公告為準。
// - 手機直屏：無左右滑動（flex-wrap、表格固定寬度自動換行）、觸控目標 ≥44px
// - 導流經紀人：父層可傳入 onGoBroker（或 onNavigate('broker')）接首頁/拜師入門；
//   未傳入時按鈕只顯示提示文字，不會報錯。
// ============================================================

const SOURCE_NOTE =
  '題目來源：中華民國不動產仲介經紀商業同業公會全國聯合會（全聯會）《不動產經紀營業員資格取得測驗題庫》113/1/17 修正版。本站為非官方練習工具，解析為本站自寫；正式測驗題目、範圍與及格標準以主管機關及認可訓練機構公告為準。';

// 10 科（依題庫投報率由高到低排：抽題數÷題庫題數，準備期短先讀高投報科）
const SUBJECTS = [
  { code: 'deedTax', name: '契稅條例', hint: '題庫最少、先刷先賺' },
  { code: 'houseTax', name: '房屋稅條例', hint: '自住稅率、囤房稅' },
  { code: 'brokerAct', name: '不動產經紀業管理條例', hint: '營業員資格、報酬上限' },
  { code: 'fairTrade', name: '公平交易法', hint: '廣告不實、斡旋金' },
  { code: 'contracts', name: '各式契約書範本及說明書', hint: '應記載／不得記載' },
  { code: 'consumer', name: '消費者保護法', hint: '定型化契約、解除權' },
  { code: 'condo', name: '公寓大廈管理條例', hint: '區分所有、管委會' },
  { code: 'landLaw', name: '土地法', hint: '登記、優先購買權' },
  { code: 'landTax', name: '土地稅法', hint: '地價稅、增值稅' },
  { code: 'civil', name: '民法', hint: '題庫最大、最後讀' },
];

const ALL_QUESTIONS = Array.isArray(AGENT_QUESTIONS) ? AGENT_QUESTIONS : [];
const ALL_LECTURES = Array.isArray(AGENT_LECTURES) ? AGENT_LECTURES : [];
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const MOCK_PER_SUBJECT = 10;
const MOCK_PASS_SCORE = 60;
const MOCK_MINUTES = 60; // 模擬考作答時間 60 分鐘

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 把一題轉成作答用格式：選項打亂（比照正式測驗），記住正確選項新位置
// 解析原文寫的是未洗牌的原始字母（如「正解為（A）」），洗牌後必須同步改成新字母，
// 否則解析字母會與畫面正確答案不一致。
function prepareQuestion(q) {
  const options = Array.isArray(q.options) ? q.options : [];
  const order = shuffle(options.map((_, i) => i));
  const correctIndex = order.indexOf(q.answerIndex);
  const originalLetter = LETTERS[q.answerIndex];
  const newLetter = LETTERS[correctIndex];
  let explanation = q.explanation;
  if (explanation && originalLetter && newLetter && originalLetter !== newLetter) {
    explanation = String(explanation).replace(
      new RegExp(`正解為([（(])${originalLetter}([）)])`, 'g'),
      `正解為$1${newLetter}$2`,
    );
  }
  return {
    ...q,
    explanation,
    shuffledOptions: order.map((i) => options[i]),
    correctIndex,
  };
}

function subjectOf(q) {
  if (q.subjectCode) {
    const hit = SUBJECTS.find((s) => s.code === q.subjectCode);
    if (hit) return hit;
  }
  const name = String(q.subject || '').trim();
  const byName = SUBJECTS.find(
    (s) => name && (s.name === name || s.name.includes(name) || name.includes(s.name.replace('條例', ''))),
  );
  return byName || { code: q.subjectCode || name || 'other', name: name || '其他' };
}

function formatClock(totalSec) {
  const s = Math.max(0, Math.round(totalSec));
  const h = Math.floor(s / 3600);
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const sec = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${m}:${sec}` : `${m}:${sec}`;
}

// ---------- 講義 Markdown 簡易渲染：標題 / 表格 / 粗體 / 條列 / 引言 ----------
// 表格用 table-fixed + break-words，手機直屏不需左右滑動。
function Inline({ text }) {
  const bits = String(text == null ? '' : text).split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <>
      {bits.map((b, i) => {
        if (b.startsWith('**') && b.endsWith('**')) {
          return (
            <strong key={i} className="font-black text-amber-950">
              {b.slice(2, -2)}
            </strong>
          );
        }
        if (b.startsWith('`') && b.endsWith('`')) {
          return (
            <code key={i} className="break-words rounded bg-amber-100 px-1 py-0.5 text-[0.92em] font-bold text-amber-950">
              {b.slice(1, -1)}
            </code>
          );
        }
        return <span key={i}>{b}</span>;
      })}
    </>
  );
}

function MarkdownBlocks({ markdown }) {
  const lines = String(markdown || '').split('\n');
  const out = [];
  let i = 0;
  const push = (node) => out.push(<React.Fragment key={out.length}>{node}</React.Fragment>);

  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      i += 1;
      continue;
    }

    // 表格
    if (/^\|.*\|$/.test(line)) {
      const rows = [];
      while (i < lines.length && /^\|.*\|$/.test(lines[i].trim())) {
        rows.push(lines[i].trim().slice(1, -1).split('|').map((c) => c.trim()));
        i += 1;
      }
      const data = rows.filter((r) => !r.every((c) => /^[-: ]+$/.test(c)));
      if (data.length) {
        push(
          <div className="my-3 w-full overflow-hidden rounded-2xl border border-amber-900/20 bg-white">
            <table className="w-full table-fixed border-collapse text-left text-[13px] leading-relaxed">
              <tbody>
                {data.map((row, ri) => (
                  <tr
                    key={ri}
                    className={
                      ri === 0
                        ? 'bg-amber-100 font-black text-amber-950'
                        : 'border-t border-stone-200 even:bg-amber-50/50'
                    }
                  >
                    {row.map((cell, ci) => (
                      <td key={ci} className="break-words px-2 py-2 align-top [overflow-wrap:anywhere]">
                        <Inline text={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
      }
      continue;
    }

    // 標題
    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const cls =
        level === 1
          ? 'mt-5 mb-2 text-xl font-black text-amber-950'
          : level === 2
            ? 'mt-5 mb-2 border-l-4 border-amber-500 pl-2 text-lg font-black text-amber-950'
            : 'mt-4 mb-1 text-base font-black text-amber-900';
      push(
        <div className={`${cls} break-words leading-snug`}>
          <Inline text={heading[2]} />
        </div>,
      );
      i += 1;
      continue;
    }

    // 分隔線
    if (/^(-{3,}|\*{3,})$/.test(line)) {
      push(<hr className="my-4 border-amber-900/15" />);
      i += 1;
      continue;
    }

    // 引言 / 眉註
    if (line.startsWith('>')) {
      const buf = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        buf.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      push(
        <div className="my-3 break-words rounded-2xl border-l-4 border-amber-400 bg-amber-50 px-3 py-2 text-sm leading-relaxed text-amber-950">
          <Inline text={buf.join(' ')} />
        </div>,
      );
      continue;
    }

    // 條列（- / * / 1.）
    if (/^([-*]|\d+[.、])\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^([-*]|\d+[.、])\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^([-*]|\d+[.、])\s+/, ''));
        i += 1;
      }
      push(
        <ul className="my-2 space-y-1.5">
          {items.map((item, idx) => (
            <li key={idx} className="flex gap-2 break-words text-[15px] leading-relaxed text-stone-800">
              <span className="shrink-0 font-black text-amber-600">•</span>
              <span className="min-w-0">
                <Inline text={item} />
              </span>
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // 一般段落（合併連續行）
    const buf = [line];
    i += 1;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        !next ||
        /^\|.*\|$/.test(next) ||
        /^#{1,4}\s+/.test(next) ||
        next.startsWith('>') ||
        /^([-*]|\d+[.、])\s+/.test(next)
      ) {
        break;
      }
      buf.push(next);
      i += 1;
    }
    push(
      <p className="my-2 break-words text-[15px] leading-[1.85] text-stone-800">
        <Inline text={buf.join('')} />
      </p>,
    );
  }

  return <div className="w-full min-w-0">{out}</div>;
}

// ---------- 共用小元件 ----------
const btnBase =
  'inline-flex min-h-[44px] items-center justify-center gap-1 rounded-full px-4 py-2 text-sm font-black transition active:scale-[0.98]';
const btnPrimary = `${btnBase} bg-amber-600 text-white shadow-sm hover:bg-amber-700`;
const btnGhost = `${btnBase} border border-amber-900/25 bg-white text-amber-950 hover:bg-amber-50`;

function OptionButton({ letter, text, state, onClick, disabled }) {
  // state: idle | picked | correct | wrong | dim
  const cls = {
    idle: 'border-stone-300 bg-white text-stone-800 hover:border-amber-500 hover:bg-amber-50',
    picked: 'border-amber-600 bg-amber-100 text-amber-950',
    correct: 'border-emerald-600 bg-emerald-50 text-emerald-950',
    wrong: 'border-rose-500 bg-rose-50 text-rose-950',
    dim: 'border-stone-200 bg-stone-50 text-stone-500',
  }[state || 'idle'];
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`flex min-h-[44px] w-full items-start gap-2 rounded-2xl border-2 px-3 py-2.5 text-left text-[15px] font-bold leading-relaxed transition active:scale-[0.99] ${cls}`}
    >
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-900/10 text-xs font-black">
        {letter}
      </span>
      <span className="min-w-0 break-words">{text}</span>
      {state === 'correct' && <span className="ml-auto shrink-0 font-black text-emerald-700">✓</span>}
      {state === 'wrong' && <span className="ml-auto shrink-0 font-black text-rose-600">✗</span>}
    </button>
  );
}

function ExplanationBox({ q }) {
  if (!q.explanation && !q.lawRef) return null;
  return (
    <div className="mt-3 break-words rounded-2xl border border-sky-200 bg-sky-50 px-3 py-2.5 text-sm leading-relaxed text-sky-950">
      {q.explanation && (
        <p>
          <span className="font-black">解析：</span>
          <Inline text={q.explanation} />
        </p>
      )}
      {q.lawRef && (
        <p className="mt-1 font-bold text-sky-800">
          法源：<Inline text={q.lawRef} />
        </p>
      )}
    </div>
  );
}

export default function AgentScene({ onGoBroker, onNavigate }) {
  const [tab, setTab] = useState('home'); // home | practice | mock | lecture
  const topRef = useRef(null);

  const counts = useMemo(() => {
    const map = {};
    SUBJECTS.forEach((s) => {
      map[s.code] = 0;
    });
    ALL_QUESTIONS.forEach((q) => {
      const s = subjectOf(q);
      map[s.code] = (map[s.code] || 0) + 1;
    });
    return map;
  }, []);

  const goBroker = () => {
    if (typeof onGoBroker === 'function') onGoBroker();
    else if (typeof onNavigate === 'function') onNavigate('broker');
  };
  const hasBrokerLink = typeof onGoBroker === 'function' || typeof onNavigate === 'function';

  const switchTab = (next) => {
    setTab(next);
    if (topRef.current) topRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div ref={topRef} className="mx-auto w-full max-w-3xl overflow-x-hidden px-3 pb-10 sm:px-4">
      {/* 頁首 */}
      <header className="mt-3 rounded-3xl border border-amber-900/15 bg-gradient-to-br from-amber-50 via-[#fffdf7] to-amber-100/70 px-4 py-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-emerald-700 px-3 py-1 text-xs font-black text-white">完全免費</span>
          <span className="rounded-full bg-amber-900/10 px-3 py-1 text-xs font-black text-amber-950">
            營業員專區 · 免金鑰
          </span>
        </div>
        <h1 className="mt-2 break-words text-2xl font-black leading-snug text-amber-950">
          不動產經紀營業員 · 免費刷題區
        </h1>
        <p className="mt-1 break-words text-sm leading-relaxed text-stone-700">
          10 科題庫分科刷、模擬考照正式測驗抽法（10 科各抽 10 題、100 分滿分、60 分及格）、
          10 章速通講義。先在這裡把營業員考過，再進經紀人區往上爬。
        </p>
        <p className="mt-2 break-words rounded-2xl bg-white/70 px-3 py-2 text-xs leading-relaxed text-stone-600">
          {SOURCE_NOTE}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={btnPrimary} onClick={() => switchTab('practice')}>
            開始刷題
          </button>
          <button type="button" className={btnGhost} onClick={() => switchTab('mock')}>
            模擬考（100 題）
          </button>
          <button type="button" className={btnGhost} onClick={() => switchTab('lecture')}>
            速通講義
          </button>
        </div>
      </header>

      {/* 分頁列 */}
      <nav className="mt-3 flex flex-wrap gap-2" aria-label="營業員區分頁">
        {[
          ['home', '10 科選單'],
          ['practice', '分科刷題'],
          ['mock', '模擬考'],
          ['lecture', '講義 10 章'],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => switchTab(key)}
            className={`${btnBase} ${
              tab === key
                ? 'bg-amber-900 text-amber-50 shadow-sm'
                : 'border border-amber-900/25 bg-white text-amber-950 hover:bg-amber-50'
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === 'home' && (
        <HomeTab
          counts={counts}
          total={ALL_QUESTIONS.length}
          onPractice={(code) => switchTab(`practice:${code}`)}
          onLecture={() => switchTab('lecture')}
          onMock={() => switchTab('mock')}
        />
      )}
      {tab.startsWith('practice') && (
        <PracticeTab
          key={tab}
          counts={counts}
          initialCode={tab.includes(':') ? tab.split(':')[1] : 'all'}
          onMock={() => switchTab('mock')}
        />
      )}
      {tab === 'mock' && <MockTab counts={counts} onPractice={() => switchTab('practice')} />}
      {tab === 'lecture' && (
        <LectureTab onPractice={(code) => switchTab(code ? `practice:${code}` : 'practice')} />
      )}

      {/* 導流經紀人 */}
      <section className="mt-6 rounded-3xl border border-amber-600/40 bg-gradient-to-br from-amber-900 to-amber-800 px-4 py-5 text-amber-50">
        <h2 className="break-words text-lg font-black leading-snug">營業員考過之後，下一步是經紀人</h2>
        <p className="mt-1 break-words text-sm leading-relaxed text-amber-100">
          經紀人領照需要營業員經驗，先把這張入場券拿到手。菜鳥私塾經紀人區有四科完整講義、
          歷屆題庫、自寫解析與申論練習——刷題之外，更要學懂。
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {hasBrokerLink ? (
            <button
              type="button"
              onClick={goBroker}
              className={`${btnBase} bg-amber-50 text-amber-950 hover:bg-white`}
            >
              前往經紀人區 →
            </button>
          ) : (
            <span className="rounded-full bg-white/15 px-4 py-2 text-sm font-bold">
              經紀人區就在本站首頁，考過記得回來
            </span>
          )}
          <span className="text-xs font-bold text-amber-200">營業員區永久免費，不用金鑰、不用點數</span>
        </div>
      </section>

      <footer className="mt-4 break-words px-1 text-xs leading-relaxed text-stone-500">{SOURCE_NOTE}</footer>
    </div>
  );
}

// ---------- 10 科選單 ----------
function HomeTab({ counts, total, onPractice, onLecture, onMock }) {
  return (
    <section className="mt-4">
      <div className="flex flex-wrap items-end justify-between gap-2 px-1">
        <h2 className="text-lg font-black text-amber-950">10 科選單</h2>
        <span className="text-xs font-bold text-stone-500">
          題庫共 {total} 題 · 依投報率排序（先刷上面）
        </span>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {SUBJECTS.map((s, idx) => (
          <button
            key={s.code}
            type="button"
            onClick={() => onPractice(s.code)}
            className="flex min-h-[44px] w-[calc(50%-4px)] flex-col items-start gap-0.5 rounded-2xl border border-amber-900/15 bg-white px-3 py-3 text-left shadow-sm transition hover:border-amber-500 hover:bg-amber-50 active:scale-[0.99] sm:w-[calc(33.333%-6px)]"
          >
            <span className="text-[11px] font-black text-amber-600">第 {idx + 1} 科</span>
            <span className="break-words text-[15px] font-black leading-snug text-amber-950">{s.name}</span>
            <span className="break-words text-xs leading-relaxed text-stone-500">{s.hint}</span>
            <span className="mt-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-black text-amber-900">
              {counts[s.code] || 0} 題 · 抽 10 題
            </span>
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={btnPrimary} onClick={() => onPractice('all')}>
          全部科目混合刷
        </button>
        <button type="button" className={btnGhost} onClick={onMock}>
          直接模擬考
        </button>
        <button type="button" className={btnGhost} onClick={onLecture}>
          先看講義
        </button>
      </div>
      {total === 0 && (
        <p className="mt-3 break-words rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-bold text-rose-900">
          題庫尚未載入，請稍後再試；講義仍可先看。
        </p>
      )}
    </section>
  );
}

// ---------- 分科刷題 ----------
function PracticeTab({ counts, initialCode, onMock }) {
  const [code, setCode] = useState(initialCode || 'all');
  const [round, setRound] = useState(0);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [results, setResults] = useState([]); // {q, picked, correct}
  const [finished, setFinished] = useState(false);
  const [onlyWrong, setOnlyWrong] = useState(false);

  const pool = useMemo(() => {
    const base =
      code === 'all'
        ? ALL_QUESTIONS
        : ALL_QUESTIONS.filter((q) => subjectOf(q).code === code);
    return shuffle(base).map(prepareQuestion);
    // round 改變時重新洗牌
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, round]);

  const restart = (nextCode) => {
    if (nextCode) setCode(nextCode);
    setRound((r) => r + 1);
    setIndex(0);
    setPicked(null);
    setResults([]);
    setFinished(false);
    setOnlyWrong(false);
  };

  const current = pool[index];
  const correctCount = results.filter((r) => r.correct).length;

  const choose = (optIdx) => {
    if (picked !== null || !current) return;
    setPicked(optIdx);
    setResults((prev) => [
      ...prev,
      { q: current, picked: optIdx, correct: optIdx === current.correctIndex },
    ]);
  };

  const next = () => {
    if (index + 1 >= pool.length) {
      setFinished(true);
    } else {
      setIndex(index + 1);
      setPicked(null);
    }
  };

  return (
    <section className="mt-4">
      <div className="flex flex-wrap gap-2" aria-label="選擇科目">
        <button
          type="button"
          onClick={() => restart('all')}
          className={`${btnBase} ${code === 'all' ? 'bg-amber-600 text-white' : 'border border-amber-900/25 bg-white text-amber-950'}`}
        >
          全部（{ALL_QUESTIONS.length}）
        </button>
        {SUBJECTS.map((s) => (
          <button
            key={s.code}
            type="button"
            onClick={() => restart(s.code)}
            className={`${btnBase} ${code === s.code ? 'bg-amber-600 text-white' : 'border border-amber-900/25 bg-white text-amber-950'}`}
          >
            {s.name}（{counts[s.code] || 0}）
          </button>
        ))}
      </div>

      {pool.length === 0 ? (
        <p className="mt-4 break-words rounded-2xl border border-rose-200 bg-rose-50 px-3 py-3 text-sm font-bold text-rose-900">
          這一科目前沒有題目，換一科試試。
        </p>
      ) : finished ? (
        <div className="mt-4 rounded-3xl border border-amber-900/15 bg-white px-4 py-5 shadow-sm">
          <h3 className="break-words text-xl font-black text-amber-950">
            本輪完成：答對 {correctCount} / {results.length} 題
            {results.length > 0 && `（${Math.round((correctCount / results.length) * 100)}%）`}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-stone-600">
            {results.length > 0 && correctCount / results.length >= 0.6
              ? '已達 60% 及格線水準，換下一科或直接模擬考驗收。'
              : '還沒到 60% 及格線，把下面錯題看完再刷一輪。'}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={btnPrimary} onClick={() => restart()}>
              再刷一輪（重新洗牌）
            </button>
            <button type="button" className={btnGhost} onClick={onMock}>
              去模擬考
            </button>
            {results.some((r) => !r.correct) && (
              <button type="button" className={btnGhost} onClick={() => setOnlyWrong((v) => !v)}>
                {onlyWrong ? '顯示全部題目' : `只看錯題（${results.length - correctCount}）`}
              </button>
            )}
          </div>
          <div className="mt-4 space-y-3">
            {results
              .filter((r) => !onlyWrong || !r.correct)
              .map((r, i) => (
                <ReviewCard key={`${r.q.id || i}-${i}`} result={r} no={i + 1} />
              ))}
          </div>
        </div>
      ) : (
        current && (
          <div className="mt-4 rounded-3xl border border-amber-900/15 bg-white px-4 py-4 shadow-sm">
            <div className="flex flex-wrap items-center gap-2 text-xs font-black">
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-amber-900">
                {subjectOf(current).name}
              </span>
              <span className="text-stone-500">
                第 {index + 1} / {pool.length} 題
              </span>
              <span className="text-emerald-700">已答對 {correctCount}</span>
              <span className="text-rose-600">答錯 {results.length - correctCount}</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-stone-200">
              <div
                className="h-full rounded-full bg-amber-500 transition-all"
                style={{ width: `${Math.round(((index + (picked !== null ? 1 : 0)) / pool.length) * 100)}%` }}
              />
            </div>
            <p className="mt-3 break-words text-base font-bold leading-[1.8] text-stone-900">
              <Inline text={current.question} />
            </p>
            <div className="mt-3 space-y-2">
              {current.shuffledOptions.map((opt, optIdx) => {
                let state = 'idle';
                if (picked !== null) {
                  if (optIdx === current.correctIndex) state = 'correct';
                  else if (optIdx === picked) state = 'wrong';
                  else state = 'dim';
                }
                return (
                  <OptionButton
                    key={optIdx}
                    letter={LETTERS[optIdx] || String(optIdx + 1)}
                    text={opt}
                    state={state}
                    disabled={picked !== null}
                    onClick={() => choose(optIdx)}
                  />
                );
              })}
            </div>
            {picked !== null && (
              <>
                <p
                  className={`mt-3 rounded-2xl px-3 py-2 text-sm font-black ${
                    picked === current.correctIndex
                      ? 'bg-emerald-50 text-emerald-900'
                      : 'bg-rose-50 text-rose-900'
                  }`}
                >
                  {picked === current.correctIndex
                    ? '✓ 答對了'
                    : `✗ 答錯了，正確答案是 ${LETTERS[current.correctIndex] || ''}`}
                </p>
                <ExplanationBox q={current} />
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className={btnPrimary} onClick={next}>
                    {index + 1 >= pool.length ? '看本輪成績' : '下一題 →'}
                  </button>
                  <button type="button" className={btnGhost} onClick={() => setFinished(true)}>
                    結束本輪看成績
                  </button>
                </div>
              </>
            )}
          </div>
        )
      )}
    </section>
  );
}

function ReviewCard({ result, no }) {
  const { q, picked, correct } = result;
  return (
    <div
      className={`rounded-2xl border px-3 py-3 ${correct ? 'border-emerald-200 bg-emerald-50/50' : 'border-rose-200 bg-rose-50/50'}`}
    >
      <div className="flex flex-wrap items-center gap-2 text-xs font-black">
        <span className={correct ? 'text-emerald-700' : 'text-rose-600'}>{correct ? '✓ 答對' : '✗ 答錯'}</span>
        <span className="rounded-full bg-white px-2 py-0.5 text-amber-900">{subjectOf(q).name}</span>
        {no != null && <span className="text-stone-500">第 {no} 題</span>}
      </div>
      <p className="mt-1.5 break-words text-[15px] font-bold leading-relaxed text-stone-900">
        <Inline text={q.question} />
      </p>
      <p className="mt-1 break-words text-sm leading-relaxed text-stone-700">
        正確答案：{LETTERS[q.correctIndex] || ''}. {q.shuffledOptions[q.correctIndex]}
        {!correct && picked != null && (
          <>
            <br />
            你選的是：{LETTERS[picked] || ''}. {q.shuffledOptions[picked]}
          </>
        )}
      </p>
      <ExplanationBox q={q} />
    </div>
  );
}

// ---------- 模擬考：10 科各抽 10 題、60 分及格 ----------
function MockTab({ counts, onPractice }) {
  const [phase, setPhase] = useState('ready'); // ready | exam | done
  const [paper, setPaper] = useState([]);
  const [answers, setAnswers] = useState({}); // index -> picked
  const [index, setIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(MOCK_MINUTES * 60);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [onlyWrong, setOnlyWrong] = useState(false);
  const [best, setBest] = useState(() => {
    try {
      const v = Number(window.localStorage.getItem('agent-mock-best'));
      return Number.isFinite(v) && v > 0 ? v : null;
    } catch {
      return null;
    }
  });

  const shortage = SUBJECTS.filter((s) => (counts[s.code] || 0) < MOCK_PER_SUBJECT);

  const start = () => {
    const picked = [];
    SUBJECTS.forEach((s) => {
      const pool = ALL_QUESTIONS.filter((q) => subjectOf(q).code === s.code);
      picked.push(...shuffle(pool).slice(0, MOCK_PER_SUBJECT));
    });
    // 科目順序照正式測驗分科呈現，科內題目與選項打亂
    setPaper(picked.map(prepareQuestion));
    setAnswers({});
    setIndex(0);
    setSecondsLeft(MOCK_MINUTES * 60);
    setConfirmSubmit(false);
    setOnlyWrong(false);
    setPhase('exam');
  };

  const submit = () => {
    setConfirmSubmit(false);
    setPhase('done');
  };

  // 倒數計時，時間到自動交卷
  useEffect(() => {
    if (phase !== 'exam') return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setPhase('done');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  const answeredCount = Object.keys(answers).length;
  const score = useMemo(
    () =>
      paper.reduce(
        (sum, q, i) => sum + (answers[i] === q.correctIndex ? 100 / Math.max(paper.length, 1) : 0),
        0,
      ),
    [paper, answers],
  );
  const roundedScore = Math.round(score);
  const passed = roundedScore >= MOCK_PASS_SCORE;

  useEffect(() => {
    if (phase !== 'done' || paper.length === 0) return;
    setBest((prev) => {
      const next = prev == null ? roundedScore : Math.max(prev, roundedScore);
      try {
        window.localStorage.setItem('agent-mock-best', String(next));
      } catch {
        /* 本機儲存不可用時忽略 */
      }
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const perSubject = useMemo(
    () =>
      SUBJECTS.map((s) => {
        const rows = paper
          .map((q, i) => ({ q, i }))
          .filter(({ q }) => subjectOf(q).code === s.code);
        const correct = rows.filter(({ q, i }) => answers[i] === q.correctIndex).length;
        return { ...s, total: rows.length, correct };
      }).filter((s) => s.total > 0),
    [paper, answers],
  );

  if (phase === 'ready') {
    return (
      <section className="mt-4 rounded-3xl border border-amber-900/15 bg-white px-4 py-5 shadow-sm">
        <h3 className="break-words text-xl font-black text-amber-950">模擬考：照正式測驗抽法</h3>
        <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-stone-700">
          <li>• 10 科各抽 10 題，共 100 題、每題 1 分、答錯不倒扣。</li>
          <li>• 60 分及格；作答時間 60 分鐘，時間到自動交卷。</li>
          <li>• 選項順序打亂（比照正式測驗），交卷後看各科成績與錯題解析。</li>
          {best != null && <li>• 你在本機的最高分：{best} 分{best >= MOCK_PASS_SCORE ? '（已達及格線）' : ''}。</li>}
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          {SUBJECTS.map((s) => (
            <span key={s.code} className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-black text-amber-950">
              {s.name} 抽 {Math.min(MOCK_PER_SUBJECT, counts[s.code] || 0)} 題
            </span>
          ))}
        </div>
        {shortage.length > 0 && (
          <p className="mt-3 break-words rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-bold text-amber-950">
            注意：{shortage.map((s) => s.name).join('、')} 題庫目前不足 10 題，本次模擬考總題數會少於 100 題，
            分數仍換算為百分制、60 分及格。
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className={btnPrimary} onClick={start} disabled={ALL_QUESTIONS.length === 0}>
            開始模擬考
          </button>
          <button type="button" className={btnGhost} onClick={onPractice}>
            先分科刷題
          </button>
        </div>
      </section>
    );
  }

  if (phase === 'done') {
    const results = paper.map((q, i) => ({
      q,
      picked: answers[i] == null ? null : answers[i],
      correct: answers[i] === q.correctIndex,
    }));
    const wrongCount = results.filter((r) => !r.correct).length;
    return (
      <section className="mt-4 rounded-3xl border border-amber-900/15 bg-white px-4 py-5 shadow-sm">
        <div
          className={`rounded-3xl px-4 py-5 text-center ${
            passed ? 'bg-emerald-50 text-emerald-950' : 'bg-rose-50 text-rose-950'
          }`}
        >
          <p className="text-sm font-black">{passed ? '🎉 及格！' : '未達 60 分，再練一輪'}</p>
          <p className="mt-1 text-5xl font-black leading-none">
            {roundedScore}
            <span className="text-lg font-bold"> 分</span>
          </p>
          <p className="mt-2 break-words text-sm leading-relaxed">
            共 {paper.length} 題，答對 {paper.length - wrongCount} 題、答錯或未答 {wrongCount} 題。
            {best != null && ` 本機最高分 ${Math.max(best, roundedScore)} 分。`}
          </p>
          {passed && (
            <p className="mt-1 break-words text-sm font-bold">
              這個水準去考營業員很有機會；考過後記得回來挑戰經紀人區。
            </p>
          )}
        </div>

        <h4 className="mt-4 text-base font-black text-amber-950">各科成績（弱科先補）</h4>
        <div className="mt-2 flex flex-wrap gap-2">
          {perSubject.map((s) => (
            <div
              key={s.code}
              className={`w-[calc(50%-4px)] rounded-2xl border px-3 py-2.5 sm:w-[calc(33.333%-6px)] ${
                s.correct / s.total >= 0.6
                  ? 'border-emerald-200 bg-emerald-50/60'
                  : 'border-rose-200 bg-rose-50/60'
              }`}
            >
              <p className="break-words text-sm font-black leading-snug text-stone-900">{s.name}</p>
              <p className="mt-0.5 text-sm font-bold text-stone-600">
                {s.correct} / {s.total} 題
              </p>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-stone-200">
                <div
                  className={`h-full rounded-full ${s.correct / s.total >= 0.6 ? 'bg-emerald-500' : 'bg-rose-400'}`}
                  style={{ width: `${Math.round((s.correct / s.total) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className={btnPrimary} onClick={start}>
            再考一次（重新抽題）
          </button>
          <button type="button" className={btnGhost} onClick={onPractice}>
            分科刷弱科
          </button>
          {wrongCount > 0 && (
            <button type="button" className={btnGhost} onClick={() => setOnlyWrong((v) => !v)}>
              {onlyWrong ? '顯示全部題目' : `只看錯題（${wrongCount}）`}
            </button>
          )}
        </div>

        <div className="mt-4 space-y-3">
          {results
            .map((r, i) => ({ ...r, no: i + 1 }))
            .filter((r) => !onlyWrong || !r.correct)
            .map((r) => (
              <ReviewCard key={`${r.q.id || r.no}-${r.no}`} result={r} no={r.no} />
            ))}
        </div>
      </section>
    );
  }

  // 作答中
  const current = paper[index];
  if (!current) return null;
  const unanswered = paper.length - answeredCount;

  return (
    <section className="mt-4 rounded-3xl border border-amber-900/15 bg-white px-4 py-4 shadow-sm">
      <div className="flex flex-wrap items-center gap-2 text-xs font-black">
        <span
          className={`rounded-full px-2.5 py-1 ${secondsLeft <= 600 ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-900'}`}
        >
          ⏱ 剩 {formatClock(secondsLeft)}
        </span>
        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-amber-900">{subjectOf(current).name}</span>
        <span className="text-stone-500">
          第 {index + 1} / {paper.length} 題 · 已答 {answeredCount} · 未答 {unanswered}
        </span>
      </div>
      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-stone-200">
        <div
          className="h-full rounded-full bg-amber-500 transition-all"
          style={{ width: `${Math.round((answeredCount / Math.max(paper.length, 1)) * 100)}%` }}
        />
      </div>

      <p className="mt-3 break-words text-base font-bold leading-[1.8] text-stone-900">
        <Inline text={current.question} />
      </p>
      <div className="mt-3 space-y-2">
        {current.shuffledOptions.map((opt, optIdx) => (
          <OptionButton
            key={optIdx}
            letter={LETTERS[optIdx] || String(optIdx + 1)}
            text={opt}
            state={answers[index] === optIdx ? 'picked' : 'idle'}
            onClick={() => setAnswers((prev) => ({ ...prev, [index]: optIdx }))}
          />
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className={btnGhost}
          disabled={index === 0}
          onClick={() => setIndex(Math.max(0, index - 1))}
        >
          ← 上一題
        </button>
        <button
          type="button"
          className={btnGhost}
          disabled={index + 1 >= paper.length}
          onClick={() => setIndex(Math.min(paper.length - 1, index + 1))}
        >
          下一題 →
        </button>
        {!confirmSubmit ? (
          <button type="button" className={btnPrimary} onClick={() => setConfirmSubmit(true)}>
            交卷看成績
          </button>
        ) : (
          <>
            <span className="inline-flex min-h-[44px] items-center rounded-full bg-rose-50 px-3 text-sm font-black text-rose-900">
              {unanswered > 0 ? `還有 ${unanswered} 題未答，確定交卷？` : '確定交卷？'}
            </span>
            <button type="button" className={btnPrimary} onClick={submit}>
              確定交卷
            </button>
            <button type="button" className={btnGhost} onClick={() => setConfirmSubmit(false)}>
              繼續作答
            </button>
          </>
        )}
      </div>

      <h4 className="mt-4 text-sm font-black text-amber-950">題號（點了跳題）</h4>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {paper.map((q, i) => (
          <button
            key={`${q.id || i}-${i}`}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`第 ${i + 1} 題${answers[i] != null ? '（已答）' : '（未答）'}`}
            className={`flex h-11 w-11 items-center justify-center rounded-xl text-sm font-black transition active:scale-95 ${
              i === index
                ? 'bg-amber-900 text-amber-50'
                : answers[i] != null
                  ? 'bg-amber-200 text-amber-950'
                  : 'border border-stone-300 bg-white text-stone-600'
            }`}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </section>
  );
}

// ---------- 講義 10 章 ----------
function LectureTab({ onPractice }) {
  const [openId, setOpenId] = useState(null);
  const [readIds, setReadIds] = useState(() => {
    try {
      const raw = window.localStorage.getItem('agent-lecture-read');
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  });

  const chapters = useMemo(() => {
    // 講義照投報率章號排（第1章契稅→第10章民法），編號與順序一致；
    // 不用科名比對排序，避免「契約範本」長科名對不到被丟到最後。
    const chapterNo = (lec, fallback) => {
      if (Number.isFinite(lec.chapter)) return lec.chapter;
      const m = String(lec.title || '').match(/第\s*(\d+)\s*章/);
      return m ? Number(m[1]) : fallback + 100;
    };
    return ALL_LECTURES
      .map((lec, i) => ({ lec, i }))
      .sort((a, b) => chapterNo(a.lec, a.i) - chapterNo(b.lec, b.i) || a.i - b.i)
      .map(({ lec }) => lec);
  }, []);

  const toggle = (lec) => {
    const id = lec.id || lec.title;
    const opening = openId !== id;
    setOpenId(opening ? id : null);
    if (opening && !readIds.includes(id)) {
      const next = [...readIds, id];
      setReadIds(next);
      try {
        window.localStorage.setItem('agent-lecture-read', JSON.stringify(next));
      } catch {
        /* 本機儲存不可用時忽略 */
      }
    }
  };

  const codeForLecture = (lec) => {
    const hit = SUBJECTS.find(
      (s) =>
        lec.subjectCode === s.code ||
        lec.subject === s.name ||
        (lec.subject &&
          (s.name.includes(String(lec.subject).replace('條例', '')) ||
            String(lec.subject).includes(s.name.replace('條例', '')))),
    );
    return hit ? hit.code : null;
  };

  return (
    <section className="mt-4">
      <div className="flex flex-wrap items-end justify-between gap-2 px-1">
        <h2 className="text-lg font-black text-amber-950">速通講義（10 章）</h2>
        <span className="text-xs font-bold text-stone-500">
          全部免費 · 已讀 {chapters.filter((c) => readIds.includes(c.id || c.title)).length} / {chapters.length} 章
        </span>
      </div>
      <p className="mt-1 break-words px-1 text-sm leading-relaxed text-stone-600">
        每章對應一科，照投報率排序：先讀前幾章，命中效率最高。讀完一章，馬上刷該科題目驗收。
      </p>

      {chapters.length === 0 ? (
        <p className="mt-3 break-words rounded-2xl border border-rose-200 bg-rose-50 px-3 py-3 text-sm font-bold text-rose-900">
          講義尚未載入，請稍後再試；題庫仍可先刷。
        </p>
      ) : (
        <div className="mt-3 space-y-2">
          {chapters.map((lec, idx) => {
            const id = lec.id || lec.title || `lec-${idx}`;
            const open = openId === id;
            const code = codeForLecture(lec);
            return (
              <article
                key={id}
                className="overflow-hidden rounded-3xl border border-amber-900/15 bg-white shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => toggle(lec)}
                  aria-expanded={open}
                  className="flex min-h-[44px] w-full flex-wrap items-center gap-2 px-4 py-3 text-left transition hover:bg-amber-50 active:scale-[0.995]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-sm font-black text-amber-900">
                    {idx + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-[15px] font-black leading-snug text-amber-950">
                      {lec.title || lec.subject || `第 ${idx + 1} 章`}
                    </span>
                    {lec.subject && lec.title !== lec.subject && (
                      <span className="block break-words text-xs font-bold text-stone-500">{lec.subject}</span>
                    )}
                  </span>
                  {readIds.includes(id) && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-black text-emerald-800">
                      已讀
                    </span>
                  )}
                  <span className="shrink-0 text-sm font-black text-amber-700">{open ? '收合 ▲' : '展開 ▼'}</span>
                </button>
                {open && (
                  <div className="border-t border-amber-900/10 px-4 py-3">
                    <MarkdownBlocks markdown={lec.markdown} />
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button type="button" className={btnPrimary} onClick={() => onPractice(code)}>
                        {code ? '刷這一科的題目 →' : '去刷題 →'}
                      </button>
                      <button type="button" className={btnGhost} onClick={() => setOpenId(null)}>
                        收合本章
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
