import React, { useState, useEffect } from 'react';
import { Compass, Sparkles, Clock } from 'lucide-react';
import { PRACTICE_QUESTIONS } from '../../data/questions/index.js';
import { ESSAY_QUESTIONS } from '../../data/essayQuestions.js';

const BUILDINGS = [
  {
    key: 'library',
    title: '藏經閣',
    subtitle: '法典寶塔',
    icon: '🏯',
    img: '/buildings/library.png',
    badgeClass: 'bg-red-900 text-amber-100 border-amber-400/60',
    glowClass:
      'from-amber-400/45 via-red-500/25 to-transparent group-hover:from-amber-300/65 group-hover:via-red-500/35',
    ringHoverClass: 'group-hover:border-amber-600 group-hover:shadow-amber-900/25',
    floatDelay: '0ms',
    desc: '登塔翻閱各部法典逐條原文，搭配隔壁房仲夫子白話拆解與即時抽考。',
  },
  {
    key: 'practice',
    title: '演武練功場',
    subtitle: '四科比武擂台',
    icon: '⚔️',
    img: '/buildings/practice.png',
    badgeClass: 'bg-amber-900 text-amber-50 border-amber-300/60',
    glowClass:
      'from-orange-400/45 via-amber-400/25 to-transparent group-hover:from-orange-300/65 group-hover:via-amber-400/35',
    ringHoverClass: 'group-hover:border-orange-600 group-hover:shadow-orange-900/25',
    floatDelay: '180ms',
    desc: '四大專業考科選擇題實戰演練、百分配分與錯題追蹤，考驗臨場反應。',
  },
  {
    key: 'essay',
    title: '翰林申論閣',
    subtitle: '青瓦書院',
    icon: '✍️',
    img: '/buildings/essay.png',
    badgeClass: 'bg-slate-800 text-sky-100 border-sky-300/50',
    glowClass:
      'from-sky-400/40 via-indigo-400/20 to-transparent group-hover:from-sky-300/60 group-hover:via-indigo-400/30',
    ringHoverClass: 'group-hover:border-sky-700 group-hover:shadow-sky-900/25',
    floatDelay: '360ms',
    desc: '十年歷屆申論題庫，以國考結構式擬答搭配獨立教學解析，練就高分筆鋒。',
  },
  {
    key: 'wrongbook',
    title: '雪恥試煉場',
    subtitle: '後山閉關崖',
    icon: '🔥',
    img: '/buildings/wrongbook.png',
    badgeClass: 'bg-orange-900 text-orange-50 border-orange-300/60',
    glowClass:
      'from-rose-500/45 via-amber-500/25 to-transparent group-hover:from-rose-400/65 group-hover:via-amber-400/35',
    ringHoverClass: 'group-hover:border-rose-700 group-hover:shadow-rose-900/25',
    floatDelay: '540ms',
    desc: '專攻歷次答錯考題，連對 3 次破關畢業，還可針對單題追問 AI 夫子。',
  },
  {
    key: 'abacus',
    title: '神算錢莊',
    subtitle: '金算盤樓閣',
    icon: '🧮',
    img: '/buildings/abacus.png',
    badgeClass: 'bg-yellow-900 text-amber-100 border-amber-300/70',
    glowClass:
      'from-yellow-300/55 via-amber-400/30 to-transparent group-hover:from-yellow-200/75 group-hover:via-amber-400/40',
    ringHoverClass: 'group-hover:border-yellow-700 group-hover:shadow-yellow-900/25',
    floatDelay: '720ms',
    desc: '地價稅、土增稅、契稅、房地合一稅、房屋稅 2.0 與估價公式精算。',
  },
  {
    key: 'notes',
    title: '隨身秘笈',
    subtitle: '掌門書齋',
    icon: '📜',
    img: '/buildings/notes.png',
    badgeClass: 'bg-stone-800 text-amber-100 border-amber-400/50',
    glowClass:
      'from-emerald-400/35 via-amber-300/25 to-transparent group-hover:from-emerald-300/55 group-hover:via-amber-300/35',
    ringHoverClass: 'group-hover:border-emerald-700 group-hover:shadow-emerald-900/25',
    floatDelay: '900ms',
    desc: '四大考科獨立秘笈筆記與隨問 AI 解答，重點隨時整理並同步雲端。',
  },
];

function formatYearMonthDayHourMin(dateObj) {
  const d = dateObj instanceof Date ? dateObj : new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}年${m}月${day}日 ${hh}:${mm}`;
}

function BuildingArtwork({ building }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <div
        style={{ animationDelay: building.floatDelay }}
        className="q-building-float relative z-10 flex flex-col items-center justify-center gap-1.5 text-amber-950"
      >
        <span className="text-6xl drop-shadow">{building.icon}</span>
        <span className="text-xs font-black tracking-wide">{building.subtitle}</span>
      </div>
    );
  }

  return (
    <img
      src={building.img}
      alt={`${building.title}．${building.subtitle}`}
      loading="eager"
      onError={() => setImgFailed(true)}
      style={{ animationDelay: building.floatDelay }}
      className="q-building-float relative z-10 h-52 w-52 sm:h-56 sm:w-56 object-contain drop-shadow-[0_12px_16px_rgba(120,53,15,0.24)] transition-transform duration-300 group-hover:scale-110"
    />
  );
}

export default function HallScene({
  normalizedLawLibrary,
  defaultLawId,
  syncStatus,
  wrongCount = 0,
  onOpenLawDirectly,
  onNavigateScene,
  onOpenDrawer,
}) {
  const [selectedPreview, setSelectedPreview] = useState('library');
  const [nowFormatted, setNowFormatted] = useState(() =>
    formatYearMonthDayHourMin(new Date())
  );

  useEffect(() => {
    setNowFormatted(formatYearMonthDayHourMin(new Date()));
    const timer = setInterval(() => {
      setNowFormatted(formatYearMonthDayHourMin(new Date()));
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  const handleBuildingClick = (key) => {
    setSelectedPreview(key);
    if (key === 'library') {
      onOpenLawDirectly(defaultLawId);
    } else {
      onNavigateScene(key);
    }
  };

  const activeBuilding =
    BUILDINGS.find((b) => b.key === selectedPreview) || BUILDINGS[0];

  const getStatText = (key) => {
    if (key === 'library') return `已收錄 ${normalizedLawLibrary.length} 部法典`;
    if (key === 'practice') return `收錄 ${PRACTICE_QUESTIONS.length} 題選擇題`;
    if (key === 'essay') return `收錄 ${ESSAY_QUESTIONS.length} 題申論題`;
    if (key === 'wrongbook') return `待雪恥 ${wrongCount} 題`;
    if (key === 'abacus') return '6 大稅費＋估價公式';
    if (key === 'notes') return syncStatus;
    return '';
  };

  return (
    <section className="relative overflow-hidden rounded-3xl border-2 border-amber-900/30 bg-gradient-to-br from-[#f6ead2] via-[#fbf3e3] to-[#ebd4a8] p-5 sm:p-7 shadow-md space-y-5">
      <style>{`
        @keyframes qBuildingFloat {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-7px);
          }
        }
        @keyframes qAuraPulse {
          0%, 100% {
            opacity: 0.7;
            transform: scale(0.95);
          }
          50% {
            opacity: 1;
            transform: scale(1.08);
          }
        }
        .q-building-float {
          animation: qBuildingFloat 3.6s ease-in-out infinite;
          will-change: transform;
        }
        .q-aura-pulse {
          animation: qAuraPulse 3.2s ease-in-out infinite;
          will-change: transform, opacity;
        }
        .group:hover .q-building-float {
          animation-play-state: paused;
        }
      `}</style>

      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3 border-b border-amber-900/15 pb-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-900/20 bg-white/85 px-3 py-1 text-xs font-extrabold text-amber-900">
              <Compass className="h-3.5 w-3.5 text-amber-700" />
              <span>🏮 菜鳥私塾．武林練功園區</span>
              <span>•</span>
              <span>點選建築圖卡直接進入各功能分頁</span>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-800/25 bg-amber-900/90 px-3 py-1 text-xs font-bold text-amber-50 shadow-sm">
              <Clock className="h-3.5 w-3.5 text-amber-300" />
              <span>{nowFormatted}</span>
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-amber-950 tracking-tight">
            菜鳥入門先登塔，擂台試劍成經紀
          </h1>
          <p className="text-xs sm:text-sm text-stone-700">
            直接點選下方任一座立體建築圖卡，即可進入對應的練功分頁操作。
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenLawDirectly(defaultLawId)}
            className="rounded-xl bg-amber-900 px-4 py-2 text-xs font-extrabold text-amber-50 shadow hover:bg-amber-950 transition cursor-pointer"
          >
            🏯 直登藏經閣
          </button>
          <button
            type="button"
            onClick={onOpenDrawer}
            className="rounded-xl border border-amber-900/30 bg-white/90 px-4 py-2 text-xs font-extrabold text-amber-950 hover:bg-amber-50 transition cursor-pointer"
          >
            ☰ 園區導覽選單
          </button>
        </div>
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {BUILDINGS.map((b) => (
          <button
            key={b.key}
            type="button"
            onMouseEnter={() => setSelectedPreview(b.key)}
            onClick={() => handleBuildingClick(b.key)}
            className={`group relative flex flex-col justify-between rounded-2xl border-2 border-amber-900/20 bg-[#fffdf8]/95 p-4 text-left shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl cursor-pointer ${b.ringHoverClass}`}
          >
            <div>
              <div className="relative mb-3 flex h-60 w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-b from-[#faf2e1] to-[#efe0c2] border border-amber-900/10">
                <div
                  style={{ animationDelay: b.floatDelay }}
                  className={`q-aura-pulse pointer-events-none absolute h-40 w-40 rounded-full blur-2xl bg-gradient-to-tr ${b.glowClass}`}
                />
                <div
                  className="pointer-events-none absolute h-44 w-44 rounded-full border border-amber-900/10 transition-transform duration-500 group-hover:scale-110"
                />
                <BuildingArtwork building={b} />
                <span
                  className={`absolute top-2.5 left-2.5 z-20 rounded-lg border px-2.5 py-0.5 text-[11px] font-extrabold shadow-sm ${b.badgeClass}`}
                >
                  {b.subtitle}
                </span>
                <span className="absolute bottom-2 right-2 z-20 rounded-full bg-white/90 border border-amber-900/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-950">
                  {getStatText(b.key)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-black text-amber-950 group-hover:text-amber-800">
                  {b.title}
                </h2>
                <span className="text-xs font-extrabold text-amber-800 group-hover:translate-x-1 transition-transform">
                  點擊進入 →
                </span>
              </div>

              <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                {b.desc}
              </p>
            </div>
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-amber-900/20 bg-white/85 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-700 shrink-0 animate-pulse" />
          <span className="font-black text-amber-950">
            【{activeBuilding.title}｜{activeBuilding.subtitle}】
          </span>
          <span className="text-stone-700">{activeBuilding.desc}</span>
        </div>
        <button
          type="button"
          onClick={() => handleBuildingClick(activeBuilding.key)}
          className="rounded-lg bg-amber-800 px-3 py-1 text-[11px] font-bold text-white hover:bg-amber-900 cursor-pointer"
        >
          進入{activeBuilding.title}
        </button>
      </div>
    </section>
  );
}
