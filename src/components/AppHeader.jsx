import React from 'react';
import {
  Scale,
  Menu,
  Award,
  CalendarCheck2,
  KeyRound,
  Flame,
  LogOut,
  LogIn,
} from 'lucide-react';

export default function AppHeader({
  appVersion = '',
  syncStatus = '',
  scene = 'hall',
  allSceneTabs = [],
  topEarnedBadge = null,
  streakDays = 0,
  checkInTotalDays = 0,
  examBadgeLabel = '',
  isAdmin = false,
  wrongCount = 0,
  authLoading = false,
  user = null,
  loginBusy = false,
  onOpenDrawer,
  onNavigateScene,
  onOpenCheckIn,
  onOpenAdminKeys,
  onLogin,
  onLogout,
}) {
  return (
    <header className="sticky top-0 z-40 border-b-2 border-amber-900/20 bg-[#f7edd6]/95 shadow-2xs backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-2.5 sm:px-4 py-2 sm:py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={onOpenDrawer}
              aria-label="開啟園區導覽選單"
              className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border border-amber-900/20 bg-white text-amber-950 shadow-2xs hover:bg-amber-50 cursor-pointer"
            >
              <Menu className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateScene?.('hall')}
              className="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer"
            >
              <div className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-amber-900/80 bg-gradient-to-br from-amber-500 to-amber-700 text-white shadow-xs">
                <Scale className="h-4 w-4 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-sm sm:text-lg font-extrabold tracking-tight text-amber-950 leading-tight">
                    菜鳥私塾．不動產經紀人練功房
                  </span>
                  <span className="hidden sm:inline-block rounded-full bg-amber-900/10 px-2.5 py-0.5 text-xs font-semibold text-amber-900 whitespace-nowrap shrink-0">
                    {appVersion}
                  </span>
                </div>
                <p className="hidden sm:block truncate text-xs text-stone-600">
                  全國法規資料庫逐條原文 × 隔壁專業房仲夫子解說 × {syncStatus}
                </p>
              </div>
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 shrink-0">
            {topEarnedBadge && (
              <button
                type="button"
                onClick={onOpenCheckIn}
                title={`連續簽到已達 ${streakDays} 天，獲得「${topEarnedBadge.title}」徽章`}
                className={`hidden md:inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-black shadow-2xs transition cursor-pointer whitespace-nowrap shrink-0 ${topEarnedBadge.cls}`}
              >
                <Award className="h-3.5 w-3.5 shrink-0" />
                <span>{topEarnedBadge.title}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenCheckIn}
              title="開啟簽到簿、累積天數與補簽"
              className="min-h-[36px] inline-flex items-center justify-center gap-1 rounded-xl border border-emerald-700/40 bg-emerald-50 px-2.5 py-1 text-xs font-black text-emerald-950 hover:bg-emerald-100 transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <CalendarCheck2 className="h-3.5 w-3.5 text-emerald-800 shrink-0" />
              <span>簽到:{checkInTotalDays}天</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateScene?.('calendar')}
              title="查看武林戰報曆與考試倒數／正數"
              className="min-h-[36px] inline-flex items-center justify-center rounded-xl border border-amber-700/40 bg-amber-100/90 px-2.5 py-1 text-xs font-black text-amber-950 hover:bg-amber-200 transition cursor-pointer whitespace-nowrap shrink-0"
            >
              {examBadgeLabel}
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={onOpenAdminKeys}
                className="min-h-[36px] inline-flex items-center justify-center gap-1 rounded-xl border border-amber-700 bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-950 hover:bg-amber-200 cursor-pointer whitespace-nowrap shrink-0"
              >
                <KeyRound className="h-3.5 w-3.5 text-amber-800 shrink-0" />
                <span>金鑰管理</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigateScene?.('wrongbook')}
              title="點擊進入雪恥試煉場（錯題本）"
              className="pointer-events-auto min-h-[36px] inline-flex items-center justify-center gap-1 rounded-xl border border-orange-400 bg-orange-50 px-2.5 py-1 text-xs font-extrabold text-orange-800 hover:bg-orange-100 active:scale-[0.98] transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Flame className="h-3.5 w-3.5 shrink-0" />
              <span>錯題:{wrongCount}</span>
            </button>

            {authLoading ? (
              <span className="text-[11px] text-stone-500 whitespace-nowrap">驗證中</span>
            ) : user ? (
              <button
                type="button"
                onClick={onLogout}
                title={`已登入：${user.displayName || user.email}（點此登出）`}
                className="min-h-[36px] inline-flex items-center justify-center gap-1 rounded-xl border border-stone-300 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" />
                <span>登出</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onLogin}
                disabled={loginBusy}
                className="min-h-[36px] inline-flex items-center justify-center gap-1 rounded-xl bg-amber-800 px-3 py-1 text-xs font-bold text-white shadow-sm hover:bg-amber-900 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5 shrink-0" />
                <span>{loginBusy ? '登入中' : '登入'}</span>
              </button>
            )}
          </div>
        </div>

        <div className="sm:hidden flex items-center justify-between gap-1.5 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={onOpenCheckIn}
              title="開啟簽到簿、累積天數與補簽"
              className="min-h-[32px] inline-flex items-center justify-center gap-1 rounded-xl border border-emerald-700/40 bg-emerald-50 px-2.5 py-1 text-[11px] font-black text-emerald-950 hover:bg-emerald-100 transition cursor-pointer whitespace-nowrap"
            >
              <CalendarCheck2 className="h-3.5 w-3.5 text-emerald-800 shrink-0" />
              <span>簽到:{checkInTotalDays}天</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={onOpenAdminKeys}
                className="min-h-[32px] inline-flex items-center justify-center gap-1 rounded-xl border border-amber-700/40 bg-amber-100 px-2.5 py-1 text-[11px] font-black text-amber-950 hover:bg-amber-200 cursor-pointer whitespace-nowrap"
              >
                <KeyRound className="h-3.5 w-3.5 text-amber-800 shrink-0" />
                <span>金鑰管理</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigateScene?.('wrongbook')}
              title="點擊進入雪恥試煉場（錯題本）"
              className="min-h-[32px] inline-flex items-center justify-center gap-1 rounded-xl border border-orange-400 bg-orange-50 px-2.5 py-1 text-[11px] font-black text-orange-800 hover:bg-orange-100 active:scale-[0.98] transition cursor-pointer whitespace-nowrap"
            >
              <Flame className="h-3.5 w-3.5 shrink-0" />
              <span>錯題:{wrongCount}</span>
            </button>
          </div>

          {authLoading ? (
            <span className="text-[11px] text-stone-500 whitespace-nowrap">驗證中</span>
          ) : user ? (
            <button
              type="button"
              onClick={onLogout}
              title={`已登入：${user.displayName || user.email}（點此登出）`}
              className="min-h-[32px] inline-flex items-center justify-center gap-1 rounded-xl border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-bold text-stone-700 hover:bg-stone-100 whitespace-nowrap cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              <span>登出</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onLogin}
              disabled={loginBusy}
              className="min-h-[32px] inline-flex items-center justify-center gap-1 rounded-xl bg-amber-800 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm hover:bg-amber-900 disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5 shrink-0" />
              <span>{loginBusy ? '登入中' : '登入'}</span>
            </button>
          )}
        </div>

        <nav
          aria-label="手機全功能選單"
          className="sm:hidden flex gap-1.5 overflow-x-auto pb-1 pt-0.5 scroll-smooth"
        >
          {allSceneTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => onNavigateScene?.(tab.key)}
              className={`min-h-[34px] shrink-0 rounded-xl px-3 py-1 text-[11px] leading-tight font-extrabold transition cursor-pointer whitespace-nowrap ${
                scene === tab.key
                  ? 'bg-amber-800 text-amber-50 shadow-2xs'
                  : 'bg-white/85 text-amber-950/90 border border-amber-900/15 hover:bg-amber-900/10'
              }`}
            >
              {tab.mobileLabel || tab.label}
            </button>
          ))}
        </nav>

        <nav className="hidden sm:flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          {allSceneTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => onNavigateScene?.(tab.key)}
              className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                scene === tab.key
                  ? 'bg-amber-800 text-amber-50 shadow-sm'
                  : 'bg-white/70 text-amber-950/85 hover:bg-amber-900/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}
