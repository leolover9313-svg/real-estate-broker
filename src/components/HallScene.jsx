import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Clock,
  BookOpen,
  Sparkles,
  ArrowRight,
  Layers,
  Menu,
  Flame,
  Feather,
  Calculator,
  NotebookPen,
  CheckCircle2,
} from 'lucide-react';
import {
  CORE_SUBJECTS,
  getDisplayArticleCount,
} from '../utils/lawLibrary.js';
import { ESSAY_QUESTIONS } from '../../data/essayQuestions.js';

function formatNowClock() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}年${m}月${day}日 ${hh}:${mm}`;
}

export default function HallScene({
  normalizedLawLibrary,
  lawsGroupedBySubject,
  activeHallSubject,
  setActiveHallSubject,
  defaultLawId,
  syncStatus,
  wrongCount,
  onOpenLawDirectly,
  onNavigateScene,
  onOpenDrawer,
  onGoToAppraisal,
}) {
  const [clockText, setClockText] = useState(formatNowClock);
  const [hoveredKey, setHoveredKey] = useState('library');
  const cardRefs = useRef({});

  useEffect(() => {
    const timer = setInterval(() => {
      setClockText(formatNowClock());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const totalArticles = useMemo(() => {
    return normalizedLawLibrary.reduce(
      (sum, law) => sum + getDisplayArticleCount(law),
      0
    );
  }, [normalizedLawLibrary]);

  const essayCount = ESSAY_QUESTIONS.length;
  const subjectLaws = lawsGroupedBySubject[activeHallSubject] || [];

  const buildings = useMemo(
    () => [
      {
        key: 'library',
        scene: 'library',
        badge: '法典寶塔',
        stat: `已收錄 ${normalizedLawLibrary.length} 部法典`,
        title: '藏經閣',
        desc: '登塔翻閱各部法典逐條原文，搭配隔壁房仲夫子白話拆解與即時抽考。',
        image: '/images/building-library.png',
        ctaLabel: '進入藏經閣',
      },
      {
        key: 'practice',
        scene: 'practice',
        badge: '四科比武擂台',
        stat: '收錄 1060 題選擇題',
        title: '演武練功場',
        desc: '四大專業考科選擇題實戰演練、百分配分與錯題追蹤，考驗臨場反應。',
        image: '/images/building-practice.png',
        ctaLabel: '進入演武練功場',
      },
      {
        key: 'essay',
        scene: 'essay',
        badge: '青瓦書院',
        stat: `收錄 ${essayCount} 題申論題`,
        title: '翰林申論閣',
        desc: '十年歷屆申論題庫，以國考結構式擬答搭配獨立教學解析，練就高分筆鋒。',
        image: '/images/building-essay.png',
        ctaLabel: '進入翰林申論閣',
      },
      {
        key: 'wrongbook',
        scene: 'wrongbook',
        badge: '後山閉關崖',
        stat: `待雪恥 ${wrongCount} 題`,
        title: '雪恥試煉場',
        desc: '專攻歷次答錯考題，連對 3 次破關畢業，還可針對單題追問 AI 夫子。',
        image: '/images/building-wrongbook.png',
        ctaLabel: '進入雪恥試煉場',
      },
      {
        key: 'abacus',
        scene: 'abacus',
        badge: '金算盤樓閣',
        stat: '6 大稅費 + 估價公式',
        title: '神算錢莊',
        desc: '地價稅、土增稅、契稅、房地合一稅、房屋稅 2.0 與估價公式精算。',
        image: '/images/building-abacus.png',
        ctaLabel: '進入神算錢莊',
      },
      {
        key: 'notes',
        scene: 'notes',
        badge: '掌門書齋',
        stat: '已同步至個人 Firebase 雲端',
        title: '隨身秘笈',
        desc: '四大考科獨立秘笈筆記與隨問 AI 解答，重點隨時整理並同步雲端。',
        image: '/images/building-notes.png',
        ctaLabel: '進入隨身秘笈',
      },
    ],
    [normalizedLawLibrary.length, essayCount, wrongCount]
  );

  // 手機與小螢幕滑動時，自動追蹤目前最靠近畫面中央的建築卡片並更新底部簡介
  useEffect(() => {
    const updateClosestByScroll = () => {
      if (typeof window === 'undefined') return;
      if (window.innerWidth >= 1024) return;

      const viewportCenter = window.innerHeight * 0.45;
      let bestKey = null;
      let bestDistance = Infinity;

      buildings.forEach((b) => {
        const el = cardRefs.current[b.key];
        if (!el) return;
        const rect = el.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) return;
        const cardCenter = rect.top + rect.height / 2;
        const dist = Math.abs(cardCenter - viewportCenter);
        if (dist < bestDistance) {
          bestDistance = dist;
          bestKey = b.key;
        }
      });

      if (bestKey) {
        setHoveredKey((prev) => (prev === bestKey ? prev : bestKey));
      }
    };

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            () => {
              updateClosestByScroll();
            },
            { threshold: [0.15, 0.4, 0.7] }
          )
        : null;

    buildings.forEach((b) => {
      const el = cardRefs.current[b.key];
      if (el && observer) observer.observe(el);
    });

    window.addEventListener('scroll', updateClosestByScroll, { passive: true });
    window.addEventListener('resize', updateClosestByScroll, { passive: true });
    updateClosestByScroll();

    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener('scroll', updateClosestByScroll);
      window.removeEventListener('resize', updateClosestByScroll);
    };
  }, [buildings]);

  const activeBuilding =
    buildings.find((b) => b.key === hoveredKey) || buildings[0];

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl border-2 border-amber-900/25 bg-gradient-to-br from-[#f6ead2] via-[#fbf3e3] to-[#ebd4a8] p-5 sm:p-7 shadow-md">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-amber-900/15 pb-5">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-amber-900">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 border border-amber-900/15">
                <Compass className="h-3.5 w-3.5 text-amber-800 shrink-0" />
                <span>菜鳥私塾．武林練功園區・點選建築圖卡直接進入各功能分頁</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-950/85 px-3 py-1 text-amber-50 whitespace-nowrap">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                <span>{clockText}</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-amber-950 leading-snug">
              菜鳥入門先登塔，擂台試劍成經紀
            </h1>
            <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
              直接點選下方任一座立體建築圖卡，即可進入對應的練功分頁操作。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenLawDirectly(defaultLawId)}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-amber-900 px-4 py-2 text-xs font-extrabold text-amber-50 shadow-sm hover:bg-amber-950 transition cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="h-4 w-4 text-amber-300 shrink-0" />
              <span>直登藏經閣</span>
            </button>
            <button
              type="button"
              onClick={onOpenDrawer}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-amber-900/25 bg-white/90 px-3.5 py-2 text-xs font-extrabold text-amber-950 hover:bg-white transition cursor-pointer whitespace-nowrap"
            >
              <Menu className="h-4 w-4 shrink-0" />
              <span>園區導覽選單</span>
            </button>
          </div>
        </div>

        {/* 六座立體建築圖卡 */}
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {buildings.map((b) => {
            const isSelected = hoveredKey === b.key;
            return (
              <button
                key={b.key}
                ref={(node) => {
                  cardRefs.current[b.key] = node;
                }}
                type="button"
                onMouseEnter={() => setHoveredKey(b.key)}
                onFocus={() => setHoveredKey(b.key)}
                onClick={() => {
                  setHoveredKey(b.key);
                  onNavigateScene(b.scene);
                }}
                className={`group relative flex flex-col overflow-hidden rounded-3xl border-2 bg-[#fffdf8]/95 text-left transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl cursor-pointer ${
                  isSelected
                    ? 'border-amber-700 shadow-lg ring-2 ring-amber-500/30'
                    : 'border-amber-900/15 shadow-sm hover:border-amber-700/60'
                }`}
              >
                <div className="relative flex h-56 sm:h-60 w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#f8eed8] via-[#fdf8ec] to-[#f3e3c3] p-3">
                  <img
                    src={b.image}
                    alt={b.title}
                    className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="absolute top-3 left-3 rounded-full bg-amber-950/85 px-3 py-1 text-[11px] font-bold text-amber-100 shadow-sm">
                    {b.badge}
                  </span>
                  <span className="absolute bottom-3 right-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-extrabold text-amber-950 border border-amber-900/15 shadow-sm">
                    {b.stat}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4 sm:p-5 space-y-2.5">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-lg font-black text-amber-950 group-hover:text-amber-800">
                        {b.title}
                      </h2>
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-800 group-hover:translate-x-0.5 transition-transform whitespace-nowrap shrink-0">
                        <span>點擊進入</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-stone-600">
                      {b.desc}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* 底部建築導覽簡介列（桌機跟滑鼠、手機／小螢幕跟滑動定位） */}
        <div className="mt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-amber-900/15 bg-white/85 px-4 py-3 text-xs text-stone-700">
          <div className="flex items-start sm:items-center gap-2 min-w-0">
            <Sparkles className="h-4 w-4 text-amber-700 shrink-0 mt-0.5 sm:mt-0" />
            <span className="leading-relaxed">
              <strong className="text-amber-950">
                【{activeBuilding.title}｜{activeBuilding.badge}】
              </strong>
              {activeBuilding.desc}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigateScene(activeBuilding.scene)}
            className="self-end sm:self-auto shrink-0 rounded-xl bg-amber-900 px-3.5 py-2 text-xs font-extrabold text-amber-50 hover:bg-amber-950 cursor-pointer whitespace-nowrap"
          >
            {activeBuilding.ctaLabel}
          </button>
        </div>
      </section>

      {/* 四大專業考科典籍快速傳送門 */}
      <section className="rounded-3xl border-2 border-amber-900/20 bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-amber-900/10 pb-3">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-amber-800 shrink-0" />
            <h2 className="text-base sm:text-lg font-black text-amber-950">
              四大專業考科法典快速傳送門
            </h2>
          </div>
          <span className="text-xs font-semibold text-stone-500">
            全站共收錄 {normalizedLawLibrary.length} 部法規、{totalArticles} 條核心條文
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {CORE_SUBJECTS.map((subj) => {
            const active = activeHallSubject === subj;
            const count = (lawsGroupedBySubject[subj] || []).length;
            return (
              <button
                key={subj}
                type="button"
                onClick={() => setActiveHallSubject(subj)}
                className={`min-h-[38px] rounded-xl px-3.5 py-2 text-xs font-extrabold transition cursor-pointer ${
                  active
                    ? 'bg-amber-900 text-amber-50 shadow-sm'
                    : 'bg-[#fffaf0] text-amber-950 border border-amber-900/15 hover:bg-amber-100/70'
                }`}
              >
                {subj}（{count}）
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {subjectLaws.map((law) => (
            <button
              key={law.id}
              type="button"
              onClick={() => onOpenLawDirectly(law.id)}
              className="group flex flex-col justify-between rounded-2xl border border-amber-900/15 bg-[#fffdf8] p-4 text-left hover:border-amber-700 hover:bg-amber-50/60 transition cursor-pointer"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-black text-amber-950 group-hover:text-amber-800">
                    {law.name}
                  </span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900 shrink-0 whitespace-nowrap">
                    {getDisplayArticleCount(law)} 條
                  </span>
                </div>
                <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed">
                  {law.description}
                </p>
              </div>
              <div className="mt-3 flex items-center gap-1 text-[11px] font-extrabold text-amber-800">
                <span>開啟逐條與夫子解說</span>
                <ArrowRight className="h-3 w-3" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 練功快捷工具列 */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigateScene('practice')}
          className="flex items-center gap-3 rounded-2xl border border-amber-900/15 bg-white p-4 text-left hover:border-amber-700 hover:bg-amber-50/50 transition cursor-pointer"
        >
          <Flame className="h-5 w-5 text-orange-600 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-black text-amber-950">快速測驗練功</div>
            <div className="text-[11px] text-stone-500">依考科刷題並自動記錯</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateScene('essay')}
          className="flex items-center gap-3 rounded-2xl border border-amber-900/15 bg-white p-4 text-left hover:border-amber-700 hover:bg-amber-50/50 transition cursor-pointer"
        >
          <Feather className="h-5 w-5 text-amber-800 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-black text-amber-950">申論題結構擬答</div>
            <div className="text-[11px] text-stone-500">國考四段論法與夫子批改</div>
          </div>
        </button>

        <button
          type="button"
          onClick={onGoToAppraisal}
          className="flex items-center gap-3 rounded-2xl border border-amber-900/15 bg-white p-4 text-left hover:border-amber-700 hover:bg-amber-50/50 transition cursor-pointer"
        >
          <Calculator className="h-5 w-5 text-emerald-700 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-black text-amber-950">估價與稅費試算</div>
            <div className="text-[11px] text-stone-500">成本法、收益法、土增與房地合一</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateScene('notes')}
          className="flex items-center gap-3 rounded-2xl border border-amber-900/15 bg-white p-4 text-left hover:border-amber-700 hover:bg-amber-50/50 transition cursor-pointer"
        >
          <NotebookPen className="h-5 w-5 text-sky-800 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-black text-amber-950">雲端隨身秘笈</div>
            <div className="text-[11px] text-stone-500">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />
                <span>{syncStatus}</span>
              </span>
            </div>
          </div>
        </button>
      </section>
    </div>
  );
}
