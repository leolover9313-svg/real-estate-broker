import React, { useState } from 'react';
import { Compass, Sparkles } from 'lucide-react';
import { PRACTICE_QUESTIONS } from '../../data/questions/index.js';
import { ESSAY_QUESTIONS } from '../../data/essayQuestions.js';

const BUILDINGS = [
  {
    key: 'library',
    title: '藏經閣',
    subtitle: '法典寶塔',
    icon: '🏯',
    img: '/library.png',
    badgeClass: 'bg-red-900 text-amber-100 border-amber-400/60',
    desc: '登塔翻閱各部法典逐條原文，搭配隔壁房仲夫子白話拆解與即時抽考。',
  },
  {
    key: 'practice',
    title: '演武練功場',
    subtitle: '四科比武擂台',
    icon: '⚔️',
    img: '/practice.png',
    badgeClass: 'bg-amber-900 text-amber-50 border-amber-300/60',
    desc: '四大專業考科選擇題實戰演練、百分配分與錯題追蹤，考驗臨場反應。',
  },
  {
    key: 'essay',
    title: '翰林申論閣',
    subtitle: '青瓦書院',
    icon: '✍️',
    img: '/essay.png',
    badgeClass: 'bg-slate-800 text-sky-100 border-sky-300/50',
    desc: '十年歷屆申論題庫，以國考結構式擬答搭配獨立教學解析，練就高分筆鋒。',
  },
  {
    key: 'wrongbook',
    title: '雪恥試煉場',
    subtitle: '後山閉關崖',
    icon: '🔥',
    img: '/wrongbook.png',
    badgeClass: 'bg-orange-900 text-orange-50 border-orange-300/60',
    desc: '專攻歷次答錯考題，連對 3 次破關畢業，還可針對單題追問 AI 夫子。',
  },
  {
    key: 'abacus',
    title: '神算錢莊',
    subtitle: '金算盤樓閣',
    icon: '🧮',
    img: '/abacus.png',
    badgeClass: 'bg-yellow-900 text-amber-100 border-amber-300/70',
    desc: '地價稅、土增稅、契稅、房地合一稅、房屋稅 2.0 與估價公式精算。',
  },
  {
    key: 'notes',
    title: '隨身秘笈',
    subtitle: '掌門書齋',
    icon: '📜',
    img: '/notes.png',
    badgeClass: 'bg-stone-800 text-amber-100 border-amber-400/50',
    desc: '四大考科獨立秘笈筆記與隨問 AI 解答，重點隨時整理並同步雲端。',
  },
];

function BuildingArtwork({ building }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <div className="flex flex-col items-center justify-center gap-1.5 text-amber-950">
        <span className="text-5xl drop-shadow">{building.icon}</span>
        <span className="text-xs font-black tracking-wide">{building.subtitle}</span>
      </div>
    );
  }

  return (
    <img
      src={building.img}
      alt={`${building.title}．${building.subtitle}`}
      onError={() => setImgFailed(true)}
      className="h-40 w-40 object-contain transition-transform duration-300 group-hover:scale-105"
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
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3 border-b border-amber-900/15 pb-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-900/20 bg-white/85 px-3 py-1 text-xs font-extrabold text-amber-900">
            <Compass className="h-3.5 w-3.5 text-amber-700" />
            <span>🏮 菜鳥私塾．武林練功園區</span>
            <span>•</span>
            <span>點選建築圖卡直接進入各功能分頁</span>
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
            className="group relative flex flex-col justify-between rounded-2xl border-2 border-amber-900/20 bg-[#fffdf8]/95 p-4 text-left shadow-sm transition-all duration-200 hover:-translate-y-1.5 hover:border-amber-700 hover:shadow-lg cursor-pointer"
          >
            <div>
              <div className="relative mb-3 flex h-44 w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-b from-[#faf2e1] to-[#efe0c2] border border-amber-900/10">
                <BuildingArtwork building={b} />
                <span
                  className={`absolute top-2.5 left-2.5 rounded-lg border px-2.5 py-0.5 text-[11px] font-extrabold shadow-sm ${b.badgeClass}`}
                >
                  {b.subtitle}
                </span>
                <span className="absolute bottom-2 right-2 rounded-full bg-white/90 border border-amber-900/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-950">
                  {getStatText(b.key)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-black text-amber-950 group-hover:text-amber-800">
                  {b.title}
                </h2>
                <span className="text-xs font-extrabold text-amber-800 group-hover:translate-x-0.5 transition-transform">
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
          <Sparkles className="h-4 w-4 text-amber-700 shrink-0" />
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
