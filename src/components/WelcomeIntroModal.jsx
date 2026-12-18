import React from 'react';
import { Sparkles, X, ArrowRight } from 'lucide-react';

export default function WelcomeIntroModal({
  open = false,
  appVersion = '',
  features = [],
  maxTrialVisits = 5,
  onClose,
  onGoCalendar,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-950/65 backdrop-blur-[2px]">
      <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl border-2 border-amber-900/35 bg-[#fffdf7] p-5 sm:p-7 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-amber-900/15 pb-3.5">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-0.5 text-[11px] font-black text-amber-950">
              <Sparkles className="h-3.5 w-3.5 text-amber-800 shrink-0" />
              <span>{appVersion}</span>
            </div>
            <h2 className="text-lg sm:text-2xl font-black text-amber-950 leading-snug">
              歡迎來到菜鳥私塾．不動產經紀人練功房
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              專為不動產經紀人備考者打造的武林練功自修平台——把生硬法條、歷屆題庫、申論架構與稅費估價公式整合成一座可隨時登塔修煉的線上道場。
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-stone-500 hover:bg-amber-100 hover:text-stone-900 shrink-0 cursor-pointer"
            aria-label="關閉歡迎彈窗"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-2xl border border-amber-900/15 bg-[#fffaf0] p-3.5 space-y-1"
              >
                <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-amber-950">
                  <Icon className="h-4 w-4 text-amber-800 shrink-0" />
                  <span>{feat.title}</span>
                </div>
                <p className="text-xs text-stone-600 leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl border border-amber-900/15 bg-amber-50/70 px-4 py-3 text-xs text-stone-700 leading-relaxed space-y-1">
          <div>
            <strong className="text-amber-950">訪客體驗說明：</strong>
            免登入可體驗 {maxTrialVisits} 次（每次新開工作階段計 1 次）；超過 {maxTrialVisits} 次後畫面會鎖定，僅能登入 Google 帳號並啟用金鑰繼續使用。訪客期間資料僅存本機，清除瀏覽器資料會消失；本機既有資料仍保留於瀏覽器本機中（登入後改使用個人雲端資料）。
          </div>
          <div className="hidden sm:block">
            <strong className="text-amber-950">備考提醒：</strong>
            本系統為考生日常自修、法條對照與試算練習工具；涉及最新修法、個案稅務核定或官方簡章，仍請以主管機關最新公告為準。
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onGoCalendar}
            className="w-full sm:w-auto min-h-[42px] rounded-xl border border-amber-900/25 bg-white px-4 py-2 text-xs font-extrabold text-amber-950 hover:bg-amber-50 cursor-pointer"
          >
            先看武林戰報曆
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-900 px-5 py-2 text-xs sm:text-sm font-black text-amber-50 shadow hover:bg-amber-950 cursor-pointer"
          >
            <span>開始登塔練功</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
