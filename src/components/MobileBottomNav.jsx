import React from 'react';

export default function MobileBottomNav({
  items = [],
  scene = 'hall',
  onNavigateScene,
}) {
  return (
    <nav
      aria-label="手機底部導覽列"
      className="sm:hidden fixed bottom-0 inset-x-0 z-40 border-t-2 border-amber-900/25 bg-[#fffdf7]/98 backdrop-blur px-1 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] shadow-[0_-4px_12px_rgba(120,53,15,0.08)]"
    >
      <div className="grid grid-cols-5 gap-1">
        {items.map(({ key, label, badgeCount, Icon }) => {
          const active = scene === key;
          const hasBadge = typeof badgeCount === 'number';
          const isNonZeroBadge = hasBadge && badgeCount > 0;

          return (
            <button
              key={key}
              type="button"
              onClick={() => onNavigateScene?.(key)}
              className={`relative flex w-full min-w-0 flex-col items-center justify-center rounded-xl py-1.5 px-0 text-[10px] leading-[1.15] overflow-visible font-black transition cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-amber-900 text-amber-50 shadow-2xs'
                  : 'text-amber-950/85 hover:bg-amber-100/80'
              }`}
            >
              <div className="relative inline-flex items-center justify-center mb-0.5">
                <Icon className="h-4 w-4 shrink-0" />
                {hasBadge && (
                  <span
                    className={`ml-1 rounded-full px-1.5 py-0.2 text-[9px] font-black leading-none ${
                      active
                        ? isNonZeroBadge
                          ? 'bg-orange-400 text-stone-950'
                          : 'bg-amber-800 text-amber-200'
                        : isNonZeroBadge
                        ? 'bg-orange-600 text-white'
                        : 'bg-stone-200/90 text-stone-600'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </div>
              <span className="block w-full truncate text-center leading-[1.15] pb-px">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
