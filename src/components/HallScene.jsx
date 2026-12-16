import React, { useState } from 'react';
import { BookOpen, Compass } from 'lucide-react';
import { PRACTICE_QUESTIONS } from '../../data/questions/index.js';
import { ESSAY_QUESTIONS } from '../../data/essayQuestions.js';
import { CORE_SUBJECTS, getDisplayArticleCount } from '../utils/lawLibrary.js';

export default function HallScene({
  normalizedLawLibrary,
  lawsGroupedBySubject,
  activeHallSubject,
  setActiveHallSubject,
  defaultLawId,
  syncStatus,
  wrongCount = 0,
  onOpenLawDirectly,
  onNavigateScene,
  onOpenDrawer,
  onGoToAppraisal,
}) {
  const [hoveredBuilding, setHoveredBuilding] = useState('');

  const buildingMeta = {
    library: {
      name: '藏經閣（七層法典寶塔）',
      desc: `收錄 ${normalizedLawLibrary.length} 部法典逐條原文與房仲夫子白話解析`,
    },
    practice: {
      name: '演武練功場（四科比武擂台）',
      desc: `收錄 ${PRACTICE_QUESTIONS.length} 題歷屆選擇題，單科洗牌實戰＋100分制打分`,
    },
    essay: {
      name: '翰林申論閣（竹林書院）',
      desc: `收錄 ${ESSAY_QUESTIONS.length} 題十年申論題庫，國考結構式擬答＋獨立教學解析`,
    },
    wrongbook: {
      name: '雪恥試煉場（後山閉關崖）',
      desc: `目前累積 ${wrongCount} 題待雪恥錯題，連對 3 次自動破關畢業`,
    },
    abacus: {
      name: '神算錢莊（金算盤樓閣）',
      desc: '地價稅、土增稅、契稅、房地合一稅、房屋稅 2.0 與估價公式試算',
    },
    notes: {
      name: '隨身秘笈（掌門藏書閣）',
      desc: '四大考科獨立筆記本＋隨問 AI 夫子解答，即時同步個人雲端',
    },
  };

  return (
    <div className="space-y-5">
      {/* 2.5D 立體武林園區互動地圖 */}
      <section className="relative overflow-hidden rounded-3xl border-2 border-amber-900/30 bg-gradient-to-b from-[#f3e3c3] via-[#f8eed8] to-[#ead5ad] p-4 sm:p-6 shadow-md space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-900/20 bg-white/85 px-3 py-0.5 text-xs font-extrabold text-amber-900">
              <Compass className="h-3.5 w-3.5 text-amber-700" />
              <span>🏮 菜鳥私塾．立體練功園區</span>
              <span>•</span>
              <span>點擊園區建築直接入場</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-amber-950 pt-1">
              菜鳥入門先登塔，擂台試劍成經紀
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onOpenLawDirectly(defaultLawId)}
              className="rounded-xl bg-amber-900 px-3.5 py-2 text-xs font-bold text-amber-50 shadow hover:bg-amber-950 transition"
            >
              🏯 直登藏經閣
            </button>
            <button
              type="button"
              onClick={onOpenDrawer}
              className="rounded-xl border border-amber-900/30 bg-white/90 px-3.5 py-2 text-xs font-bold text-amber-950 hover:bg-amber-50 transition"
            >
              ☰ 園區導覽選單
            </button>
          </div>
        </div>

        {/* 互動式 2.5D 少林風格園區 SVG */}
        <div className="relative rounded-2xl border-2 border-amber-900/20 bg-gradient-to-b from-[#e8f0e4] via-[#f5ebd4] to-[#e6cfa3] overflow-hidden shadow-inner">
          <svg
            viewBox="0 0 920 440"
            className="w-full h-auto block select-none"
            role="img"
            aria-label="菜鳥私塾立體園區地圖"
          >
            <defs>
              <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#dfece6" />
                <stop offset="55%" stopColor="#f6ebd4" />
                <stop offset="100%" stopColor="#e5cca0" />
              </linearGradient>
              <linearGradient id="roofRed" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#b93829" />
                <stop offset="100%" stopColor="#7c1d13" />
              </linearGradient>
              <linearGradient id="roofGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#d99b26" />
                <stop offset="100%" stopColor="#925c0c" />
              </linearGradient>
              <linearGradient id="roofBlue" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#355c7d" />
                <stop offset="100%" stopColor="#1d354d" />
              </linearGradient>
              <linearGradient id="stoneCliff" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8c7a6b" />
                <stop offset="100%" stopColor="#594a3e" />
              </linearGradient>
              <filter id="cardShadow" x="-15%" y="-15%" width="130%" height="130%">
                <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#451a03" floodOpacity="0.25" />
              </filter>
            </defs>

            {/* 背景遠山與雲氣 */}
            <rect width="920" height="440" fill="url(#skyGrad)" />
            <path
              d="M0,165 Q140,85 290,145 T610,125 T920,155 L920,260 L0,260 Z"
              fill="#c9d6c5"
              opacity="0.55"
            />
            <path
              d="M0,195 Q220,130 450,180 T920,170 L920,280 L0,280 Z"
              fill="#d8dec8"
              opacity="0.65"
            />

            {/* 園區青石板步道 */}
            <path
              d="M460,415 L460,330 L220,255 M460,330 L705,255 M460,330 L460,210 M220,255 L175,165 M705,255 L755,155"
              stroke="#cbb48c"
              strokeWidth="18"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <path
              d="M460,415 L460,330 L220,255 M460,330 L705,255 M460,330 L460,210 M220,255 L175,165 M705,255 L755,155"
              stroke="#efe2c6"
              strokeWidth="10"
              strokeDasharray="10 8"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />

            {/* 裝飾松樹 */}
            {[
              [85, 290],
              [345, 195],
              [575, 195],
              [835, 295],
              [330, 365],
              [590, 365],
            ].map(([tx, ty], i) => (
              <g key={i} transform={`translate(${tx}, ${ty})`}>
                <rect x="-3" y="0" width="6" height="16" fill="#6b4423" />
                <polygon points="0,-24 -16,-4 16,-4" fill="#4c7c59" />
                <polygon points="0,-34 -12,-15 12,-15" fill="#5e946c" />
              </g>
            ))}

            {/* 1. 左上：後山閉關崖（雪恥試煉場） */}
            <g
              onClick={() => onNavigateScene('wrongbook')}
              onMouseEnter={() => setHoveredBuilding('wrongbook')}
              onMouseLeave={() => setHoveredBuilding('')}
              className="cursor-pointer transition-transform duration-200 hover:-translate-y-1.5"
              filter="url(#cardShadow)"
            >
              <polygon points="105,175 155,95 215,105 245,175" fill="url(#stoneCliff)" />
              <ellipse cx="172" cy="153" rx="22" ry="24" fill="#291d18" />
              <path d="M148,132 Q172,118 196,132" stroke="#d97706" strokeWidth="4" fill="none" />
              <rect x="98" y="180" width="150" height="28" rx="14" fill="#9a3412" />
              <text x="173" y="198" textAnchor="middle" fill="#fff7ed" fontSize="12" fontWeight="bold">
                🔥 雪恥試煉場 ({wrongCount})
              </text>
            </g>

            {/* 2. 正中後方：七層法典寶塔（藏經閣） */}
            <g
              onClick={() => navigateOrOpenLibrary(onNavigateScene, onOpenLawDirectly, defaultLawId)}
              onMouseEnter={() => setHoveredBuilding('library')}
              onMouseLeave={() => setHoveredBuilding('')}
              className="cursor-pointer transition-transform duration-200 hover:-translate-y-1.5"
              filter="url(#cardShadow)"
            >
              {/* 塔基 */}
              <polygon points="405,215 515,215 528,232 392,232" fill="#d6c3a5" stroke="#78350f" strokeWidth="1.5" />
              {/* 三層塔身與飛簷 */}
              <rect x="424" y="176" width="72" height="39" fill="#fffbeb" stroke="#78350f" strokeWidth="1.5" />
              <polygon points="460,152 398,178 522,178" fill="url(#roofRed)" />
              <rect x="432" y="128" width="56" height="30" fill="#fffbeb" stroke="#78350f" strokeWidth="1.5" />
              <polygon points="460,104 406,130 514,130" fill="url(#roofRed)" />
              <rect x="440" y="84" width="40" height="24" fill="#fffbeb" stroke="#78350f" strokeWidth="1.5" />
              <polygon points="460,56 416,86 504,86" fill="url(#roofGold)" />
              <line x1="460" y1="36" x2="460" y2="58" stroke="#b45309" strokeWidth="3" />
              <circle cx="460" cy="34" r="4" fill="#f59e0b" />
              {/* 匾額 */}
              <rect x="402" y="236" width="116" height="28" rx="14" fill="#78350f" />
              <text x="460" y="254" textAnchor="middle" fill="#fef3c7" fontSize="13" fontWeight="bold">
                📚 藏經閣
              </text>
            </g>

            {/* 3. 右上：竹林翰林書院（翰林申論閣） */}
            <g
              onClick={() => onNavigateScene('essay')}
              onMouseEnter={() => setHoveredBuilding('essay')}
              onMouseLeave={() => setHoveredBuilding('')}
              className="cursor-pointer transition-transform duration-200 hover:-translate-y-1.5"
              filter="url(#cardShadow)"
            >
              <rect x="695" y="112" width="116" height="54" rx="4" fill="#fffdf7" stroke="#1e3a8a" strokeWidth="1.5" />
              <polygon points="753,74 678,114 828,114" fill="url(#roofBlue)" />
              <rect x="738" y="130" width="30" height="36" fill="#93c5fd" opacity="0.55" />
              <rect x="685" y="172" width="136" height="28" rx="14" fill="#1e3a8a" />
              <text x="753" y="190" textAnchor="middle" fill="#eff6ff" fontSize="12" fontWeight="bold">
                ✍️ 翰林申論閣
              </text>
            </g>

            {/* 4. 左下：四科比武擂台（演武練功場） */}
            <g
              onClick={() => onNavigateScene('practice')}
              onMouseEnter={() => setHoveredBuilding('practice')}
              onMouseLeave={() => setHoveredBuilding('')}
              className="cursor-pointer transition-transform duration-200 hover:-translate-y-1.5"
              filter="url(#cardShadow)"
            >
              {/* 2.5D 立體擂台台基 */}
              <polygon points="215,235 305,265 215,295 125,265" fill="#fde68a" stroke="#92400e" strokeWidth="2" />
              <polygon points="125,265 215,295 215,318 125,288" fill="#d97706" />
              <polygon points="305,265 215,295 215,318 305,288" fill="#b45309" />
              {/* 四角木樁 */}
              <line x1="215" y1="222" x2="215" y2="238" stroke="#78350f" strokeWidth="4" />
              <line x1="132" y1="250" x2="132" y2="266" stroke="#78350f" strokeWidth="4" />
              <line x1="298" y1="250" x2="298" y2="266" stroke="#78350f" strokeWidth="4" />
              <rect x="145" y="324" width="140" height="28" rx="14" fill="#92400e" />
              <text x="215" y="342" textAnchor="middle" fill="#fffbeb" fontSize="12" fontWeight="bold">
                ⚔️ 演武練功場
              </text>
            </g>

            {/* 5. 右下：金算盤樓閣（神算錢莊） */}
            <g
              onClick={() => onNavigateScene('abacus')}
              onMouseEnter={() => setHoveredBuilding('abacus')}
              onMouseLeave={() => setHoveredBuilding('')}
              className="cursor-pointer transition-transform duration-200 hover:-translate-y-1.5"
              filter="url(#cardShadow)"
            >
              <rect x="650" y="255" width="116" height="54" rx="4" fill="#fffbeb" stroke="#92400e" strokeWidth="1.5" />
              <polygon points="708,218 635,257 781,257" fill="url(#roofGold)" />
              <circle cx="708" cy="240" r="10" fill="#fef08a" stroke="#92400e" strokeWidth="1.5" />
              <text x="708" y="244" textAnchor="middle" fill="#78350f" fontSize="11" fontWeight="bold">
                算
              </text>
              <rect x="643" y="315" width="130" height="28" rx="14" fill="#b45309" />
              <text x="708" y="333" textAnchor="middle" fill="#fffbeb" fontSize="12" fontWeight="bold">
                🧮 神算錢莊
              </text>
            </g>

            {/* 6. 中下山門旁：掌門密室（隨身秘笈） */}
            <g
              onClick={() => onNavigateScene('notes')}
              onMouseEnter={() => setHoveredBuilding('notes')}
              onMouseLeave={() => setHoveredBuilding('')}
              className="cursor-pointer transition-transform duration-200 hover:-translate-y-1.5"
              filter="url(#cardShadow)"
            >
              <rect x="405" y="338" width="110" height="44" rx="6" fill="#fffdf9" stroke="#78350f" strokeWidth="1.5" />
              <polygon points="460,310 392,340 528,340" fill="url(#roofRed)" />
              <rect x="398" y="388" width="124" height="28" rx="14" fill="#451a03" />
              <text x="460" y="406" textAnchor="middle" fill="#fef3c7" fontSize="12" fontWeight="bold">
                📜 隨身秘笈
              </text>
            </g>
          </svg>

          {/* 底部即時導覽提示條 */}
          <div className="border-t border-amber-900/15 bg-white/90 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            {hoveredBuilding && buildingMeta[hoveredBuilding] ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-amber-900 px-2 py-0.5 text-[11px] font-bold text-amber-50">
                  {buildingMeta[hoveredBuilding].name}
                </span>
                <span className="font-bold text-stone-800">
                  {buildingMeta[hoveredBuilding].desc}
                </span>
              </div>
            ) : (
              <span className="text-stone-600 font-semibold">
                💡 提示：直接點擊上方園區中的「藏經閣、演武練功場、翰林申論閣、雪恥試煉場、神算錢莊、隨身秘笈」建築即可進入！
              </span>
            )}
            <span className="text-[11px] font-bold text-amber-800">
              已收錄 {normalizedLawLibrary.length} 部法典
            </span>
          </div>
        </div>
      </section>

      {/* 藏經閣．專業科目與法規典籍直達區 */}
      <section className="rounded-3xl border-2 border-amber-900/20 bg-white p-5 md:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/10 pb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-amber-800" />
            <h2 className="text-base font-black text-amber-950">
              藏經閣．專業科目與法規典籍
            </h2>
          </div>
          <span className="text-xs font-bold text-stone-500">
            點選專業科目查看所屬法規，再點法規直接開讀
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {CORE_SUBJECTS.map((subj) => {
            const count = (lawsGroupedBySubject[subj] || []).length;
            const active = activeHallSubject === subj;
            return (
              <button
                key={subj}
                type="button"
                onClick={() => setActiveHallSubject(subj)}
                className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  active
                    ? 'bg-amber-900 text-amber-50 shadow-sm'
                    : 'bg-amber-50 text-amber-950 border border-amber-900/15 hover:bg-amber-100'
                }`}
              >
                {subj}（{count}）
              </button>
            );
          })}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(lawsGroupedBySubject[activeHallSubject] || []).map((law) => (
            <button
              key={law.id}
              type="button"
              onClick={() => onOpenLawDirectly(law.id)}
              className="group flex flex-col justify-between rounded-2xl border-2 border-amber-900/15 bg-[#fffcf5] p-4 text-left transition hover:-translate-y-0.5 hover:border-amber-700 hover:bg-amber-50/70 shadow-sm"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                    {activeHallSubject}
                  </span>
                  <span className="text-xs font-extrabold text-amber-800">
                    {getDisplayArticleCount(law)} 條
                  </span>
                </div>
                <div className="text-sm font-black text-stone-950 group-hover:text-amber-900">
                  {law.name}
                </div>
                <p className="line-clamp-2 text-xs text-stone-600 leading-relaxed">
                  {law.description}
                </p>
              </div>
              <div className="mt-3 text-xs font-extrabold text-amber-800">
                翻閱 {law.name} →
              </div>
            </button>
          ))}

          {activeHallSubject === '不動產估價概要' && (
            <button
              type="button"
              onClick={onGoToAppraisal}
              className="group flex flex-col justify-between rounded-2xl border-2 border-dashed border-amber-700/40 bg-amber-50/40 p-4 text-left transition hover:bg-amber-50"
            >
              <div className="space-y-1.5">
                <span className="rounded-md bg-amber-200/70 px-2 py-0.5 text-[11px] font-bold text-amber-950">
                  估價公式演練
                </span>
                <div className="text-sm font-black text-stone-950">
                  成本法、收益法、比較法與土地開發分析法試算
                </div>
                <p className="text-xs text-stone-600 leading-relaxed">
                  直接進入神算錢莊「估價公式」分頁，快速演練折舊率、資本化率與開發分析公式。
                </p>
              </div>
              <div className="mt-3 text-xs font-extrabold text-amber-900">
                前往神算錢莊 →
              </div>
            </button>
          )}
        </div>
      </section>

      {/* 各大殿堂功能列表 */}
      <section className="space-y-3">
        {[
          {
            key: 'practice',
            badge: '演武場',
            title: `演武練功場（四大專業考科選擇題測驗 ＋ 100分制打分，已收錄 ${PRACTICE_QUESTIONS.length} 題）`,
            desc: '依專業考科、年份與題數出題，交卷立即百分配分並由 AI 夫子拆解錯題。',
            cta: '開始練功 →',
          },
          {
            key: 'essay',
            badge: '申論閣',
            title: `翰林申論閣（國家考試申論結構式詳解 ＋ 夫子獨立教學解析，已收錄 ${ESSAY_QUESTIONS.length} 題）`,
            desc: '依四大專業考科演練申論題，AI 以國考三段論法撰寫高分擬答，並在下方另設獨立教學解析區。',
            cta: '進入申論閣 →',
          },
          {
            key: 'wrongbook',
            badge: '試煉場',
            title: `雪恥試煉場（獨立錯題複習專區・目前累積 ${wrongCount} 題）`,
            desc: '集中重練歷次答錯考題，連對 3 次自動畢業移出；支援隨時呼出 AI 夫子追問。',
            cta: '前往雪恥 →',
          },
          {
            key: 'abacus',
            badge: '神算錢莊',
            title: '神算錢莊（六大稅費與估價公式精算）',
            desc: '涵蓋地價稅、土地增值稅、契稅、房地合一稅、房屋稅 2.0 與估價公式。',
            cta: '進入錢莊 →',
          },
          {
            key: 'notes',
            badge: '秘笈閣',
            title: '隨身秘笈（個人考前筆記 ＋ 隨問 AI 解答）',
            desc: `雲端狀態：${syncStatus}。隨時寫下易混淆法條口訣，並可一鍵提問呼出 AI 夫子解答。`,
            cta: '打開秘笈 →',
          },
        ].map((bar) => (
          <div
            key={bar.key}
            onClick={() => onNavigateScene(bar.key)}
            className="cursor-pointer rounded-2xl border-2 border-amber-900/20 bg-gradient-to-r from-[#fff8ea] to-[#f7e7c8] px-5 py-4 shadow-sm transition hover:border-amber-700/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-white/90 border border-amber-900/15 px-2.5 py-0.5 text-xs font-extrabold text-amber-900">
                  {bar.badge}
                </span>
                <h3 className="text-sm md:text-base font-black text-amber-950">
                  {bar.title}
                </h3>
              </div>
              <p className="text-xs text-stone-700 leading-relaxed">{bar.desc}</p>
            </div>
            <span className="shrink-0 self-start sm:self-center rounded-xl bg-amber-900 px-4 py-2 text-xs font-bold text-amber-50">
              {bar.cta}
            </span>
          </div>
        ))}
      </section>
    </div>
  );
}

function navigateOrOpenLibrary(onNavigateScene, onOpenLawDirectly, defaultLawId) {
  if (typeof onOpenLawDirectly === 'function') {
    onOpenLawDirectly(defaultLawId);
  } else if (typeof onNavigateScene === 'function') {
    onNavigateScene('library');
  }
}
