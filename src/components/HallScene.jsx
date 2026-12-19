import React, { useEffect, useMemo, useState } from 'react';
import { getPointsBalance, formatPointsBalance, isUnlimitedTier, POINTS_CHANGED_EVENT } from '../utils/points.js';
import LineCommunityCard, { LINE_COMMUNITY_URL } from './LineCommunityCard.jsx';
import {
  Compass,
  BookOpen,
  Swords,
  Feather,
  Flame,
  Calculator,
  ScrollText,
  ArrowRight,
  Clock,
  Sparkles,
  PenLine,
  CalendarDays,
  NotebookPen,
  Crown,
  Trophy,
  MessageCircle,
  BadgeCheck,
} from 'lucide-react';

const HALL_BUILDINGS = [
  {
    key: 'lecture',
    badge: '四科 42 章精讀',
    title: '御覽講堂',
    desc: '四科講義精讀（經紀法規、土地法稅法、民法、估價），搭配眉註、滑動表格與範例題遮罩。',
    icon: ScrollText,
    imageSrc: '/buildings/notes.png',
    frameClass: 'from-amber-100/80 via-[#f7efe0] to-amber-50/70 border-amber-900/15',
    haloClass: 'bg-amber-300/45 ring-4 ring-amber-400/25',
  },
  {
    key: 'library',
    badge: '法典寶塔',
    title: '藏經閣',
    desc: '逐條翻閱核心法典與夫子白話拆解、考點提醒與隨堂抽考。',
    icon: BookOpen,
    imageSrc: '/buildings/library.png',
    frameClass: 'from-amber-100/80 via-[#f8f0dc] to-amber-50/70 border-amber-900/15',
    haloClass: 'bg-amber-300/45 ring-4 ring-amber-400/25',
  },
  {
    key: 'practice',
    badge: '四科比武擂台',
    title: '演武練功場',
    desc: '四大專業考科選擇題刷題演練，答錯自動收錄雪恥。',
    icon: Swords,
    imageSrc: '/buildings/practice.png',
    frameClass: 'from-orange-100/75 via-[#fbf2e4] to-amber-50/60 border-orange-900/15',
    haloClass: 'bg-orange-300/45 ring-4 ring-orange-400/25',
  },
  {
    key: 'wrongbook',
    badge: '連對三關試煉',
    title: '雪恥試煉場',
    desc: '專攻歷次答錯考題，連對 3 次過關，把弱點變強項。',
    icon: Flame,
    imageSrc: '/buildings/wrongbook.png',
    frameClass: 'from-rose-100/65 via-[#fbf2e6] to-orange-50/60 border-rose-900/15',
    haloClass: 'bg-rose-300/45 ring-4 ring-rose-400/25',
  },
  {
    key: 'writing',
    badge: '國文作文',
    title: '文心劍閣',
    desc: '以筆為劍：國文作文歷屆題庫、原創範文、名言佳句與好文選讀，練立意與文采。',
    icon: PenLine,
    imageSrc: '/writing.png',
    frameClass: 'from-violet-100/70 via-[#f8f4ff] to-amber-50/60 border-violet-900/15',
    haloClass: 'bg-violet-300/45 ring-4 ring-violet-400/25',
  },
  {
    key: 'essay',
    badge: '國考擬答書院',
    title: '翰林申論閣',
    desc: '四段式申論架構、AI 夫子深度解析與草稿練習。',
    icon: Feather,
    imageSrc: '/buildings/essay.png',
    frameClass: 'from-sky-100/60 via-[#f7f4eb] to-amber-50/60 border-sky-900/15',
    haloClass: 'bg-sky-300/40 ring-4 ring-sky-400/25',
  },
  {
    key: 'abacus',
    badge: '稅費與估價算盤',
    title: '神算錢莊',
    desc: '十二大試算：地價稅、房屋稅、契稅、土增稅、房地合一、贈與、遺產、租賃與估價四大法。',
    icon: Calculator,
    imageSrc: '/buildings/abacus.png',
    frameClass: 'from-emerald-100/60 via-[#f6f6ec] to-amber-50/60 border-emerald-900/15',
    haloClass: 'bg-emerald-300/40 ring-4 ring-emerald-400/25',
  },
];

// 拜師入門放次要入口最後：找得到、但不在學習動線裡推銷（既不積極也不隱約）
const SECONDARY = [
  { key: 'agent', label: '營業員免費區', Icon: BadgeCheck },
  { key: 'notes', label: '隨身秘笈', Icon: NotebookPen },
  { key: 'calendar', label: '武林戰報曆', Icon: CalendarDays },
  { key: 'titles', label: '稱號牆', Icon: Trophy },
  { key: 'membership', label: '拜師入門', Icon: Crown },
];

export default function HallScene({
  syncStatus = '',
  wrongCount = 0,
  checkInDates = [],
  onNavigateScene,
  onOpenDrawer,
  role = 'none',
  currentTier = 'outer',
  equippedTitle = null,
}) {
  const isMaster = role === 'main' || isUnlimitedTier(currentTier);
  // 首頁清楚顯示目前點數，扣點後回首頁即時更新；點了進拜師入門錢包
  const [pointsBalance, setPointsBalance] = useState(() => getPointsBalance(checkInDates));
  useEffect(() => { setPointsBalance(getPointsBalance(checkInDates)); }, [checkInDates]);
  useEffect(() => {
    const onChanged = () => setPointsBalance(getPointsBalance(checkInDates));
    window.addEventListener(POINTS_CHANGED_EVENT, onChanged);
    window.addEventListener('focus', onChanged);
    return () => {
      window.removeEventListener(POINTS_CHANGED_EVENT, onChanged);
      window.removeEventListener('focus', onChanged);
    };
  }, [checkInDates]);
  const [selectedPreviewKey, setSelectedPreviewKey] = useState('lecture');
  const [brokenImages, setBrokenImages] = useState({});

  const [nowLabel, nowLabelShort] = useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const exam = new Date(2027, 10, 13);
    const today = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const days = Math.max(0, Math.round((exam - today) / 86400000));
    return [
      `${y}/${m}/${day} ${hh}:${mm} · 考日 D-${days}`,
      // 手機版短版：省略年份，完整顯示不截斷
      `${m}/${day} ${hh}:${mm} · 考日 D-${days}`,
    ];
  }, []);

  const activePreviewCard =
    HALL_BUILDINGS.find((b) => b.key === selectedPreviewKey) ||
    HALL_BUILDINGS[5];

  return (
    <div className="space-y-5">
      <img src="/hall-banner.webp" alt="菜鳥私塾書院" className="w-full max-h-52 object-cover rounded-3xl border-2 border-amber-900/20 shadow-sm" onError={(e)=>{e.currentTarget.style.display='none'}} />
      <section className="rounded-3xl border-2 border-amber-900/20 bg-gradient-to-b from-[#fffaf0] to-[#f8ebd2]/65 p-5 sm:p-7 shadow-sm space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {/* 左邊兩個：顯示型資訊，深色粗字＋淡底膠囊看得清楚，但無邊框陰影箭頭，跟右邊按鈕區分 */}
          <span className="inline-flex min-h-[44px] cursor-default select-none items-center justify-center gap-1 sm:gap-1.5 rounded-full bg-amber-200/70 px-2 sm:px-3 py-2 text-[11px] sm:text-sm font-black text-amber-950 text-center whitespace-nowrap">
            <Compass className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-900 shrink-0" />
            <span className="whitespace-nowrap sm:hidden">武林練功園區</span>
            <span className="hidden whitespace-nowrap sm:inline">菜鳥私塾．武林練功園區</span>
          </span>
          <span className="inline-flex min-h-[44px] cursor-default select-none items-center justify-center gap-1 sm:gap-1.5 rounded-full bg-amber-200/70 px-2 sm:px-3 py-2 text-[11px] sm:text-sm font-black text-amber-950 text-center whitespace-nowrap">
            <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-900 shrink-0" />
            <span className="whitespace-nowrap sm:hidden">{nowLabelShort}</span>
            <span className="hidden whitespace-nowrap sm:inline">{nowLabel}</span>
          </span>
          {/* 右邊兩個：功能按鈕，有邊框陰影箭頭可點感 */}
          {equippedTitle ? (
            <button type="button" onClick={() => onNavigateScene?.('titles')} className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-white border-2 border-amber-900/25 px-3 py-2 text-xs sm:text-sm font-black text-amber-950 shadow-[0_2px_0_rgba(120,53,15,0.25)] hover:bg-amber-50 hover:border-amber-900/40 active:translate-y-[1px] active:shadow-none transition cursor-pointer text-center whitespace-nowrap" aria-label={`目前稱號 ${equippedTitle.name}，點我進稱號牆`}>
              <Trophy className="h-4 w-4 shrink-0 text-amber-800" />
              <span className="whitespace-nowrap">{equippedTitle.icon} {equippedTitle.name} · 稱號牆</span>
              <span aria-hidden="true" className="shrink-0 text-amber-700">›</span>
            </button>
          ) : <span />}
          <button type="button" onClick={() => onNavigateScene?.('membership')} className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-white border-2 border-amber-900/25 px-3 py-2 text-xs sm:text-sm font-black text-amber-950 shadow-[0_2px_0_rgba(120,53,15,0.25)] hover:bg-amber-50 hover:border-amber-900/40 active:translate-y-[1px] active:shadow-none transition cursor-pointer text-center whitespace-nowrap" aria-label={isMaster ? '掌門人點數無限，點我看點數錢包' : `目前 ${pointsBalance} 點，點我看點數錢包`}>
            <span className="whitespace-nowrap">{isMaster ? '👑 ∞ 掌門人' : `🪙 目前 ${formatPointsBalance(pointsBalance, currentTier)}`}</span>
            <span aria-hidden="true" className="shrink-0 text-amber-700">›</span>
          </button>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl sm:text-3xl font-black text-amber-950 leading-snug">
            菜鳥入門先登塔，擂台試劍成經紀
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
            直接點選下方任一座立體建築圖卡，即可進入對應的練功分頁操作。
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {HALL_BUILDINGS.map((b) => {
          const Icon = b.icon;
          const showImg = Boolean(b.imageSrc) && !brokenImages[b.key];

          return (
            <div
              key={b.key}
              onClick={() => setSelectedPreviewKey(b.key)}
              className={`group rounded-3xl border-2 border-amber-900/15 hover:border-amber-700/80 hover:ring-2 hover:ring-amber-400/40 bg-[#fffdf8] p-4 sm:p-5 shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between gap-3.5 cursor-pointer ${b.key === 'lecture' ? 'lg:col-span-3 lg:order-first lg:p-7' : ''}`}
            >
              <div className={b.key === 'lecture' ? 'space-y-3 lg:grid lg:grid-cols-2 lg:gap-x-8 lg:items-center' : 'space-y-3'}>
                <div className={`flex items-center justify-between gap-2 ${b.key === 'lecture' ? 'lg:col-span-2' : ''}`}>
                  <span className="rounded-full bg-amber-900 px-3 py-0.5 text-[11px] font-black text-amber-50">
                    {b.badge}
                  </span>
                  {b.key === 'wrongbook' && (
                    <span className="rounded-full bg-orange-100 border border-orange-300 px-2.5 py-0.5 text-[11px] font-black text-orange-900">
                      錯題 {wrongCount}
                    </span>
                  )}
                </div>

                {showImg && (
                  <div
                    className={`relative flex h-56 sm:h-64 ${b.key === 'lecture' ? 'lg:h-80 lg:row-span-2' : ''} w-full items-center justify-center overflow-hidden rounded-2xl border bg-gradient-to-b p-3 ${b.frameClass}`}
                  >
                    <div
                      aria-hidden="true"
                      className={`qbro-outer-halo pointer-events-none absolute inset-3 rounded-2xl blur-xl transition-transform duration-300 group-hover:scale-110 ${b.haloClass}`}
                    />
                    <img
                      src={b.imageSrc}
                      alt={`${b.title}建築圖示`}
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [b.key]: true }))
                      }
                      className="qbro-building-breathe relative z-10 h-full w-full object-contain transition-transform duration-300 group-hover:scale-110"
                    />
                    {b.key === 'lecture' && syncStatus && (
                      <span className="absolute bottom-2.5 right-2.5 z-20 rounded-full border border-amber-900/15 bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-stone-700 shadow-2xs">
                        {syncStatus}
                      </span>
                    )}
                  </div>
                )}

                <div className={`flex items-center gap-2 font-black text-amber-950 ${b.key === 'lecture' ? 'text-base sm:text-lg lg:text-3xl lg:self-end' : 'text-base sm:text-lg'}`}>
                  <Icon className="h-5 w-5 text-amber-800 shrink-0" />
                  <span>{b.title}</span>
                </div>

                <p className={`text-stone-600 leading-relaxed ${b.key === 'lecture' ? 'text-xs lg:text-base lg:self-start' : 'text-xs'}`}>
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

      {/* 營業員免費引流區：全免費推廣，不營利，導流進經紀人區 */}
      <button type="button" onClick={() => onNavigateScene?.('agent')} className="w-full text-left rounded-2xl border-2 border-emerald-700/30 bg-emerald-50 px-4 py-3.5 hover:bg-emerald-100/80 transition cursor-pointer">
        <span className="flex flex-wrap items-center gap-2">
          <BadgeCheck className="h-5 w-5 shrink-0 text-emerald-700" />
          <span className="text-sm sm:text-base font-black text-emerald-950">營業員免費區・全免費刷題</span>
          <span className="rounded-full bg-emerald-700 px-2 py-0.5 text-[11px] font-black text-white">免費</span>
        </span>
        <span className="mt-1 block text-xs sm:text-sm text-emerald-900/80 leading-relaxed">全聯會公開題庫 988 題、10 科速通講義、100 題模擬考（60 分及格）。考過營業員，再進來挑戰經紀人。</span>
      </button>

      <nav aria-label="次要功能" className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-900/10 bg-white/70 px-3 py-2.5">
        <span className="text-[11px] font-black text-stone-500">其他入口</span>
        {SECONDARY.map(({key,label,Icon}) => (
          <button key={key} type="button" onClick={() => onNavigateScene?.(key)} className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-amber-900/15 bg-white px-3 py-1.5 text-xs font-extrabold text-amber-950 hover:bg-amber-50 cursor-pointer">
            <Icon className="h-3.5 w-3.5 shrink-0" />{label}
          </button>
        ))}
        <a href={LINE_COMMUNITY_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-emerald-700/30 bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-950 hover:bg-emerald-100">
          <MessageCircle className="h-3.5 w-3.5 shrink-0 text-emerald-700" />武林茶館 LINE 社群
        </a>
      </nav>

      <LineCommunityCard checkInDates={checkInDates} currentTier={currentTier} role={role} />

      {/* 殿堂預覽卡 */}
      <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <Sparkles className="h-4 w-4 text-amber-700 shrink-0 mt-1" />
          <div className="space-y-0.5 min-w-0">
            <div className="text-xs sm:text-sm font-black text-amber-950">
              【{activePreviewCard.title}｜{activePreviewCard.badge}】
            </div>
            <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
              {activePreviewCard.desc}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigateScene?.(activePreviewCard.key)}
          className="min-h-[38px] shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-900 px-4 py-2 text-xs font-black text-amber-50 hover:bg-amber-950 cursor-pointer"
        >
          <span>進入{activePreviewCard.title}</span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0" />
        </button>
      </div>
    </div>
  );
}
