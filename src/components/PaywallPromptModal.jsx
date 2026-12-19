import React from 'react';
import { BookOpen, Coins, Crown, Sprout, X } from 'lucide-react';
import Mascot from './Mascot.jsx';

// 溫和付費提示：額度用完時說明選項，不倒數、不催促、可關閉繼續瀏覽。
// 價格與 MembershipScene 一致（內門 699／親傳 1299／儲值 100 元共 120 點）。
export default function PaywallPromptModal({
  open,
  reason = 'ai', // 'trial' 訪客體驗用完 | 'ai' AI 次數／點數用完
  message = '',
  pointsBalance = 0,
  isMaster = false,
  redeemCost = null,
  redeemLabel = '',
  redeemError = '',
  onRedeem,
  onGoMembership,
  onClose,
}) {
  if (!open) return null;
  const isTrial = reason === 'trial';
  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-3 bg-stone-950/55 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label="拜師入門提示">
      <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-3xl border-2 border-amber-900/25 bg-[#fffdf7] p-5 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <Mascot pose="tired" className="w-16 shrink-0" message="" />
            <div>
              <p className="text-xs font-black tracking-wide text-amber-800">拜師入門・慢慢考慮就好</p>
              <h2 className="text-xl sm:text-2xl font-black text-amber-950">
                {isTrial ? '訪客體驗先到這裡' : '今天的免費 AI 次數用完了'}
              </h2>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="關閉，繼續瀏覽" className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full border border-amber-900/20 bg-white text-stone-600 hover:bg-amber-50 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-sm sm:text-[15px] font-bold leading-7 text-stone-700">
          {message || (isTrial
            ? '外門免費體驗次數已經用完。你可以先關閉這個視窗繼續逛逛、看看講堂與題庫；想把錯題、筆記和進度長期留下來，再考慮拜師入門也不遲。'
            : '外門免費額度今天先用完了，明天會自動補回。想現在繼續，可以用點數兌換一次，或看看內門、親傳的每日額度差異。')}
        </p>
        <p className="text-xs font-bold text-stone-500">
          {isMaster ? '👑 掌門人特權：點數 ∞，AI 不限次' : `你目前有 ${pointsBalance} 點（簽到每天 +10 點，點數不會過期）`}
        </p>

        <div className="grid gap-2.5 sm:grid-cols-3">
          <section className="rounded-2xl border border-amber-900/15 bg-white p-3.5">
            <Sprout className="h-5 w-5 text-emerald-700" />
            <h3 className="mt-1.5 font-black text-amber-950">外門弟子</h3>
            <p className="text-lg font-black text-amber-950">免費</p>
            <p className="mt-1 text-xs leading-5 text-stone-600">題庫、錯題、藏經閣、神算都能用；AI 解析每日 5 次、範文每日 2 次。</p>
          </section>
          <section className="rounded-2xl border-2 border-amber-500 bg-amber-50 p-3.5 ring-1 ring-amber-300">
            <BookOpen className="h-5 w-5 text-amber-900" />
            <h3 className="mt-1.5 font-black text-amber-950">內門弟子</h3>
            <p className="text-lg font-black text-amber-950">NT$699<span className="text-xs text-stone-500">／年</span></p>
            <p className="mt-1 text-xs leading-5 text-stone-700">四科講義完整章節、雲端同步；AI 解析每日 20 次、範文每日 5 次。</p>
          </section>
          <section className="rounded-2xl border border-amber-900/15 bg-white p-3.5">
            <Crown className="h-5 w-5 text-amber-800" />
            <h3 className="mt-1.5 font-black text-amber-950">親傳弟子</h3>
            <p className="text-lg font-black text-amber-950">NT$1,299<span className="text-xs text-stone-500">／年</span></p>
            <p className="mt-1 text-xs leading-5 text-stone-600">內門全部功能，再加申論批改；AI 範文每日 10 次。</p>
          </section>
        </div>

        <div className="flex items-start gap-2.5 rounded-2xl bg-amber-50 border border-amber-200 p-3.5">
          <Coins className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" />
          <p className="text-sm leading-6 text-stone-700">
            <b className="text-amber-950">只想速通，不必買一整年：</b>
            儲值 NT$100 送 20 點共 120 點，AI 解析 2 點一次、文心劍閣範文 20 點一次、講義依重要度分級 20／40／50 點一章（每科前三章免費）、申論批改 20 點。點數不會過期，也沒有自動續訂。
          </p>
        </div>

        {redeemError && (
          <p className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-bold text-rose-800">{redeemError}</p>
        )}

        <div className="grid gap-2">
          {typeof onRedeem === 'function' && redeemCost != null && (
            <button type="button" onClick={onRedeem} className="min-h-[48px] rounded-2xl bg-amber-900 px-4 py-3 text-sm font-black text-amber-50 hover:bg-amber-800 cursor-pointer">
              {redeemLabel || `用 ${redeemCost} 點兌換一次，繼續使用`}
            </button>
          )}
          <button type="button" onClick={onGoMembership} className="min-h-[48px] rounded-2xl border border-amber-900/30 bg-white px-4 py-3 text-sm font-black text-amber-950 hover:bg-amber-50 cursor-pointer">
            去「拜師入門」看方案與點數錢包
          </button>
          <button type="button" onClick={onClose} className="min-h-[44px] rounded-2xl px-4 py-2 text-sm font-bold text-stone-500 hover:bg-stone-100 cursor-pointer">
            先不用，關閉繼續瀏覽
          </button>
        </div>
        <p className="text-center text-[11px] leading-5 text-stone-400">免費版會一直真的能備考；付費買的是加深功能，不會把你已經累積的錯題、筆記和進度鎖走。</p>
      </div>
    </div>
  );
}
