import React from 'react';
import { Scale, X } from 'lucide-react';
import LineCommunityCard from './LineCommunityCard.jsx';
import AudioToggle from './AudioToggle.jsx';

export default function AppDrawer({
  open = false,
  scene = 'hall',
  wrongCount = 0,
  examBadgeLabel = '',
  welcomeSeen = true,
  lawLibrary = [],
  syncStatus = '',
  getDisplayArticleCount,
  onClose,
  onNavigateScene,
  onReopenWelcome,
  onOpenLawDirectly,
  checkInDates = [],
  currentTier = 'outer',
  role = 'none',
}) {
  if (!open) return null;

  const hallItems = [
    { key: 'hall', label: '🏮 私塾園區地圖' },
    { key: 'lecture', label: '📖 御覽講堂' },
    { key: 'library', label: '📚 藏經閣' },
    { key: 'practice', label: '⚔️ 演武練功場' },
    { key: 'wrongbook', label: `🔥 雪恥試煉場（錯題 ${wrongCount}）` },
    { key: 'writing', label: '🖋️ 文心劍閣' },
    { key: 'essay', label: '✍️ 翰林申論閣' },
    { key: 'abacus', label: '🧮 神算錢莊' },
    { key: 'notes', label: '📜 隨身秘笈' },
    { key: 'calendar', label: `📅 武林戰報曆（${examBadgeLabel}）` },
  ];

  return (
    <div className="fixed inset-0 z-50 flex">
      <div
        className="fixed inset-0 bg-stone-950/40 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <aside className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col justify-between border-r-2 border-amber-900/25 bg-[#fffaf0] p-4 sm:p-5 shadow-2xl overflow-y-auto">
        <div className="space-y-5">
          <div className="flex items-center justify-between border-b border-amber-900/15 pb-3">
            <div className="flex items-center gap-2 min-w-0">
              <Scale className="h-5 w-5 text-amber-800 shrink-0" />
              <span className="text-sm sm:text-base font-black text-amber-950 truncate">
                菜鳥私塾．園區導覽
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-stone-600 hover:bg-amber-100 shrink-0"
              aria-label="關閉園區導覽選單"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* 免費引流區（全站前綴）：營業員是入門磚，抽屜最前獨立綠色醒目 */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-extrabold text-emerald-800">免費專區</div>
            <button
              type="button"
              onClick={() => onNavigateScene?.('agent')}
              className={`min-h-[44px] w-full rounded-xl px-3.5 py-2 text-left text-xs font-extrabold transition ${
                scene === 'agent'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-emerald-50 text-emerald-950 hover:bg-emerald-100 border border-emerald-700/30'
              }`}
            >
              ✅ 營業員免費區（988 題・全免費）
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-extrabold text-amber-800">
              練功園區殿堂
            </div>
            {hallItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigateScene?.(item.key)}
                className={`min-h-[40px] w-full rounded-xl px-3.5 py-2 text-left text-xs font-extrabold transition ${
                  scene === item.key
                    ? 'bg-amber-900 text-amber-50'
                    : 'bg-white text-stone-800 hover:bg-amber-100/70 border border-amber-900/10'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>


          {/* 個人區：稱號與拜師入門放抽屜底部，跟學習殿堂分開，
              想找的人找得到，不在練功動線裡推銷 */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-extrabold text-amber-800">個人</div>
            {[
              { key: 'titles', label: '🏆 稱號牆' },
              { key: 'membership', label: '🪪 拜師入門' },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigateScene?.(item.key)}
                className={`min-h-[40px] w-full rounded-xl px-3.5 py-2 text-left text-xs font-extrabold transition ${
                  scene === item.key
                    ? 'bg-amber-900 text-amber-50'
                    : 'bg-white text-stone-800 hover:bg-amber-100/70 border border-amber-900/10'
                }`}
              >
                {item.label}
              </button>
            ))}
            <LineCommunityCard
              variant="compact"
              checkInDates={checkInDates}
              currentTier={currentTier}
              role={role}
            />
          </div>

          {/* 設定區：音樂開關固定放這裡，不浮動掛在畫面上；
              會開的人進抽屜開一次就記住，不開的人畫面乾淨 */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-extrabold text-amber-800">設定</div>
            <AudioToggle />
          </div>

          <button
            type="button"
            onClick={onReopenWelcome}
            className="min-h-[38px] w-full rounded-xl border border-amber-900/20 bg-amber-100/80 px-3 py-2 text-center text-xs font-black text-amber-950 hover:bg-amber-200/80 cursor-pointer"
          >
            重看 App 介紹{welcomeSeen ? '（已看過）' : ''}
          </button>

          <div className="space-y-2">
            <div className="text-[11px] font-extrabold text-amber-800">
              直達典籍（共 {lawLibrary.length} 部）
            </div>
            <div className="space-y-1">
              {lawLibrary.map((law) => (
                <button
                  key={law.id}
                  type="button"
                  onClick={() => onOpenLawDirectly?.(law.id)}
                  className="min-h-[40px] flex w-full items-center justify-between gap-2 rounded-xl border border-amber-900/10 bg-white px-3 py-2 text-left text-xs hover:border-amber-700 hover:bg-amber-50"
                >
                  <span className="font-bold text-stone-900">{law.name}</span>
                  <span className="text-[11px] font-bold text-amber-800 shrink-0 whitespace-nowrap">
                    共 {getDisplayArticleCount?.(law) ?? 0} 條次
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-amber-900/15 text-[11px] text-stone-500">
          {syncStatus}
        </div>
      </aside>
    </div>
  );
}
