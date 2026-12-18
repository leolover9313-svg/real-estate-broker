import React, { useMemo, useState } from 'react';
import {
  Compass,
  BookOpen,
  Swords,
  Feather,
  Flame,
  Calculator,
  ScrollText,
  CalendarDays,
  ArrowRight,
  Clock,
  Sparkles,
} from 'lucide-react';
import { CORE_SUBJECTS, getDisplayArticleCount } from '../utils/lawLibrary.js';

const HALL_BUILDINGS = [
  {
    key: 'library',
    badge: '法典寶塔',
    title: '藏經閣',
    desc: '逐條翻閱核心法典與夫子白話拆解、考點提醒與隨堂抽考。',
    icon: BookOpen,
    accent: 'from-amber-100/90 to-[#fffdf7]',
  },
  {
    key: 'practice',
    badge: '四科比武擂台',
    title: '演武練功場',
    desc: '四大專業考科選擇題刷題演練，答錯自動收錄雪恥。',
    icon: Swords,
    accent: 'from-orange-50/90 to-[#fffdf7]',
  },
  {
    key: 'essay',
    badge: '國考擬答書院',
    title: '翰林申論閣',
    desc: '四段式申論架構、AI 夫子深度解析與草稿練習。',
    icon: Feather,
    accent: 'from-sky-50/90 to-[#fffdf7]',
  },
  {
    key: 'wrongbook',
    badge: '連對三關試煉',
    title: '雪恥試煉場',
    desc: '專攻歷次答錯考題，連對 3 次過關，把弱點變強項。',
    icon: Flame,
    accent: 'from-rose-50/90 to-[#fffdf7]',
  },
  {
    key: 'abacus',
    badge: '稅費與估價算盤',
    title: '神算錢莊',
    desc: '地價稅、土增稅、契稅、房地合一、房屋稅與估價四大法試算。',
    icon: Calculator,
    accent: 'from-emerald-50/90 to-[#fffdf7]',
  },
  {
    key: 'notes',
    badge: '掌門書齋',
    title: '隨身秘笈',
    desc: '四大考科獨立秘笈筆記與分筆整理，重點隨時累積。',
    icon: ScrollText,
    accent: 'from-amber-50/90 to-[#fffdf7]',
  },
  {
    key: 'calendar',
    badge: '考期與修煉排程',
    title: '武林戰報曆',
    desc: '掌握考試倒數／正數天數與每日備考行程。',
    icon: CalendarDays,
    accent: 'from-stone-50 to-[#fffdf7]',
  },
];

export default function HallScene({
  normalizedLawLibrary = [],
  lawsGroupedBySubject = {},
  activeHallSubject,
  setActiveHallSubject,
  syncStatus = '',
  wrongCount = 0,
  onOpenLawDirectly,
  onNavigateScene,
  onOpenDrawer,
}) {
  const [selectedPreviewKey, setSelectedPreviewKey] = useState('notes');

  const nowLabel = useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${y}年${m}月${day}日 ${hh}:${mm}`;
  }, []);

  const currentSubjectLaws =
    lawsGroupedBySubject?.[activeHallSubject] || normalizedLawLibrary;

  const activePreviewCard =
    HALL_BUILDINGS.find((b) => b.key === selectedPreviewKey) ||
    HALL_BUILDINGS[5];

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border-2 border-amber-900/20 bg-gradient-to-b from-[#fffaf0] to-[#f8ebd2]/60 p-5 sm:p-7 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-300 px-3 py-1 text-xs font-black text-amber-950">
            <Compass className="h-3.5 w-3.5 text-amber-800 shrink-0" />
            <span>菜鳥私塾．武林練功園區</span>
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-amber-900/15 px-3 py-1 text-xs font-bold text-stone-700">
            <Clock className="h-3.5 w-3.5 text-amber-800 shrink-0" />
            <span>{nowLabel}</span>
          </span>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl sm:text-3xl font-black text-amber-950 leading-snug">
            菜鳥入門先登塔，擂台試劍成經紀
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
            直接點選下方任一座練功殿堂，即可進入對應的修煉分頁操作（{syncStatus}）。
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => onNavigateScene?.('library')}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-amber-900 px-4 py-2 text-xs sm:text-sm font-black text-amber-50 shadow hover:bg-amber-950 cursor-pointer"
          >
            <BookOpen className="h-4 w-4 shrink-0" />
            <span>直登藏經閣</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenDrawer?.()}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-amber-900/25 bg-white px-4 py-2 text-xs sm:text-sm font-extrabold text-amber-950 hover:bg-amber-50 cursor-pointer"
          >
            <span>園區導覽選單</span>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {HALL_BUILDINGS.map((b) => {
          const Icon = b.icon;
          const isSelectedPreview = selectedPreviewKey === b.key;
          return (
            <div
              key={b.key}
              onClick={() => setSelectedPreviewKey(b.key)}
              className={`rounded-3xl border-2 bg-gradient-to-b ${b.accent} p-4 sm:p-5 shadow-2xs transition flex flex-col justify-between gap-3 cursor-pointer ${
                isSelectedPreview
                  ? 'border-amber-700/60 ring-2 ring-amber-400/30'
                  : 'border-amber-900/15 hover:border-amber-700/40'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-amber-900 px-2.5 py-0.5 text-[11px] font-black text-amber-50">
                    {b.badge}
                  </span>
                  {b.key === 'wrongbook' && (
                    <span className="rounded-full bg-orange-100 border border-orange-300 px-2 py-0.5 text-[11px] font-black text-orange-900">
                      錯題 {wrongCount}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 text-base sm:text-lg font-black text-amber-950">
                  <Icon className="h-5 w-5 text-amber-800 shrink-0" />
                  <span>{b.title}</span>
                </div>

                <p className="text-xs text-stone-600 leading-relaxed">
                  {b.desc}
                </p>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigateScene?.(b.key);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-black text-amber-900 hover:text-amber-950 cursor-pointer"
                >
                  <span>點擊進入</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* 桌機保留隨點選切換的殿堂預覽卡；手機直屏隱藏以避免冗餘 */}
      <div className="hidden sm:flex rounded-2xl border-2 border-amber-900/20 bg-white p-4 sm:p-5 shadow-2xs items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-xs font-black text-amber-900">
            <Sparkles className="h-4 w-4 text-amber-700 shrink-0" />
            <span>
              【{activePreviewCard.title}｜{activePreviewCard.badge}】
            </span>
          </div>
          <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
            {activePreviewCard.desc}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateScene?.(activePreviewCard.key)}
          className="min-h-[38px] shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-amber-900 px-4 py-2 text-xs font-black text-amber-50 hover:bg-amber-950 cursor-pointer"
        >
          <span>進入{activePreviewCard.title}</span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0" />
        </button>
      </div>

      {/* 四大考科典籍快速直達 */}
      <section className="rounded-2xl sm:rounded-3xl border-2 border-amber-900/20 bg-white p-4 sm:p-6 shadow-sm space-y-3.5">
        <div className="text-sm sm:text-base font-black text-amber-950">
          四大專業考科典籍直達
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CORE_SUBJECTS.map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => setActiveHallSubject?.(subj)}
              className={`min-h-[34px] rounded-xl px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                activeHallSubject === subj
                  ? 'bg-amber-900 text-amber-50'
                  : 'bg-[#fffaf0] text-stone-800 border border-amber-900/15 hover:bg-amber-100/70'
              }`}
            >
              {subj}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {currentSubjectLaws.map((law) => (
            <button
              key={law.id}
              type="button"
              onClick={() => onOpenLawDirectly?.(law.id)}
              className="rounded-2xl border border-amber-900/15 bg-[#fffdf9] p-3.5 text-left hover:border-amber-700 hover:bg-amber-50/70 transition cursor-pointer flex items-center justify-between gap-2"
            >
              <span className="text-xs sm:text-sm font-black text-stone-900 leading-snug">
                {law.name}
              </span>
              <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900 whitespace-nowrap">
                {getDisplayArticleCount(law)} 條次
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
