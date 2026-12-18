import React from 'react';
import { KeyRound, LogIn, RotateCcw, AlertTriangle } from 'lucide-react';

export function LicenseCheckingScreen({
  error = '',
  onRetry,
  onLogout,
}) {
  return (
    <div className="mx-auto max-w-md rounded-3xl border-2 border-amber-900/20 bg-white p-6 sm:p-8 text-center shadow-sm space-y-4">
      {!error ? (
        <div className="text-sm font-extrabold text-amber-950">
          正在確認帳號啟用狀態...
        </div>
      ) : (
        <>
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 border border-rose-200">
            <AlertTriangle className="h-5 w-5 text-rose-700" />
          </div>
          <div className="space-y-1">
            <h1 className="text-base font-black text-amber-950">
              帳號啟用狀態查詢逾時或失敗
            </h1>
            <p className="text-xs text-stone-600 leading-relaxed break-words">
              {error}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="w-full sm:w-auto min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-900 px-4 py-2 text-xs font-black text-amber-50 hover:bg-amber-950 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>重新確認</span>
              </button>
            )}
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="w-full sm:w-auto min-h-[40px] rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                登出帳號
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function TrialExpiredScreen({
  maxTrialVisits = 5,
  loginBusy = false,
  onLogin,
}) {
  return (
    <div className="mx-auto max-w-lg rounded-3xl border-2 border-amber-900/30 bg-[#fffdf8] p-6 sm:p-8 shadow-lg space-y-4 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 border border-amber-900/20">
        <KeyRound className="h-6 w-6 text-amber-800" />
      </div>
      <h1 className="text-lg sm:text-xl font-black text-amber-950">
        訪客免費體驗（{maxTrialVisits} 次）已用完，功能已鎖定
      </h1>
      <p className="text-xs sm:text-sm text-stone-600 leading-relaxed space-y-1">
        <span className="block">
          訪客體驗次數已達 {maxTrialVisits} 次上限，目前無法操作練功功能；請先登入 Google 帳號並輸入專屬啟動金鑰繼續使用。
        </span>
        <span className="block text-stone-500 text-xs">
          說明：訪客期間僅存本機（清除瀏覽器資料會消失）；既有本機資料仍保留於瀏覽器本機中，登入後則改為讀取與同步個人雲端資料。
        </span>
      </p>
      <button
        type="button"
        onClick={onLogin}
        disabled={loginBusy}
        className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-900 px-4 py-2.5 text-sm font-black text-amber-50 shadow hover:bg-amber-950 disabled:opacity-60 cursor-pointer"
      >
        <LogIn className="h-4 w-4" />
        <span>{loginBusy ? '登入中...' : '登入 Google 帳號並啟用金鑰'}</span>
      </button>
    </div>
  );
}

export function LicenseGateScreen({
  userEmail = '',
  keyInput = '',
  setKeyInput,
  keyError = '',
  keySubmitting = false,
  onSubmit,
}) {
  return (
    <div className="mx-auto max-w-lg rounded-3xl border-2 border-amber-900/30 bg-[#fffdf8] p-5 sm:p-8 shadow-lg space-y-4">
      <div className="flex items-center gap-2.5 text-amber-950">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 border border-amber-900/20 shrink-0">
          <KeyRound className="h-5 w-5 text-amber-800" />
        </div>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-black">
            菜鳥私塾．首次啟動金鑰驗證
          </h1>
          <p className="text-xs text-stone-600 break-all">
            目前登入帳號：{userEmail}
          </p>
        </div>
      </div>

      <form onSubmit={onSubmit} className="space-y-3">
        <label className="block space-y-1 text-xs font-extrabold text-amber-950">
          <span>請輸入你的專屬啟動金鑰</span>
          <input
            type="text"
            value={keyInput}
            onChange={(e) => setKeyInput?.(e.target.value)}
            placeholder="例如：QBRO-TEST-8888"
            className="w-full rounded-xl border-2 border-amber-900/25 bg-white px-3.5 py-2.5 font-mono text-sm font-bold uppercase focus:border-amber-700 focus:outline-none"
          />
        </label>

        {keyError && (
          <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-900">
            {keyError}
          </div>
        )}

        <button
          type="submit"
          disabled={keySubmitting}
          className="w-full min-h-[42px] rounded-xl bg-amber-900 py-2.5 text-xs font-black text-amber-50 shadow hover:bg-amber-950 disabled:opacity-50 cursor-pointer"
        >
          {keySubmitting ? '驗證與綁定中...' : '驗證金鑰並進入菜鳥私塾'}
        </button>
      </form>
    </div>
  );
}
