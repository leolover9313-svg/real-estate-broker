import React, { useState } from 'react';
import { Copy, ExternalLink, Lock, MessageCircle } from 'lucide-react';

// LINE 社群「菜鳥私塾｜不動產經紀人考用 App」
// 注意：密碼寫在前端只是「顯示門檻」，懂技術的人看原始碼仍找得到，
// 不是真正的存取控管；真正的把關靠 LINE 社群入群審核／密碼本身定期更換。
export const LINE_COMMUNITY_URL =
  'https://line.me/ti/g2/RpfhrpP-LB9-VpztPYgVGdyR5Fm1RhD9oWr60g';
export const LINE_COMMUNITY_PASSWORD = 'Wuxia829';
export const LINE_UNLOCK_STREAK_DAYS = 7;

function formatYmd(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// 與 CheckInModal.computeCheckInStats 相同的連簽算法：
// 今天已簽從今天往回算；今天未簽但昨天有簽，從昨天往回算；否則 0。
export function computeStreakDays(checkInDates = []) {
  const dateSet = new Set(
    (Array.isArray(checkInDates) ? checkInDates : [])
      .map((s) => String(s || '').trim())
      .filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s))
  );
  const cursor = new Date();
  if (!dateSet.has(formatYmd(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!dateSet.has(formatYmd(cursor))) return 0;
  }
  let streakDays = 0;
  while (dateSet.has(formatYmd(cursor))) {
    streakDays += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streakDays;
}

// 解鎖條件：連簽滿 7 天，或內門弟子（含親傳、掌門人）以上。
export function getLineCommunityAccess({ checkInDates = [], currentTier = 'outer', role = 'none' } = {}) {
  const streakDays = computeStreakDays(checkInDates);
  const isInnerOrAbove =
    role === 'main' || ['inner', 'disciple', 'master'].includes(currentTier);
  const unlocked = isInnerOrAbove || streakDays >= LINE_UNLOCK_STREAK_DAYS;
  return {
    unlocked,
    streakDays,
    isInnerOrAbove,
    remainingDays: Math.max(0, LINE_UNLOCK_STREAK_DAYS - streakDays),
  };
}

/**
 * 武林茶館 LINE 社群入口卡。
 * variant: 'card'（首頁／拜師入門完整卡）｜'compact'（抽屜個人區小卡）
 * 連結用 <a href> 直接開，手機會喚起 LINE App；桌機開 LINE 網頁。
 */
export default function LineCommunityCard({
  checkInDates = [],
  currentTier = 'outer',
  role = 'none',
  variant = 'card',
  className = '',
}) {
  const [copied, setCopied] = useState(false);
  const { unlocked, streakDays, remainingDays } = getLineCommunityAccess({
    checkInDates,
    currentTier,
    role,
  });

  const copyPassword = async () => {
    try {
      await navigator.clipboard.writeText(LINE_COMMUNITY_PASSWORD);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (variant === 'compact') {
    return (
      <div className={`rounded-xl border border-emerald-700/25 bg-emerald-50/80 px-3.5 py-2.5 ${className}`}>
        <a
          href={LINE_COMMUNITY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[40px] items-center gap-2 text-xs font-extrabold text-emerald-950 hover:text-emerald-800"
        >
          <MessageCircle className="h-4 w-4 shrink-0 text-emerald-700" />
          <span className="min-w-0 flex-1">🍵 武林茶館 LINE 社群</span>
          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
        </a>
        {unlocked ? (
          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-emerald-900">
            <span>入群密碼</span>
            <code className="rounded bg-white px-1.5 py-0.5 font-black tracking-wide">
              {LINE_COMMUNITY_PASSWORD}
            </code>
            <button
              type="button"
              onClick={copyPassword}
              className="inline-flex min-h-[28px] cursor-pointer items-center gap-1 rounded-full border border-emerald-700/30 bg-white px-2 py-0.5 font-black text-emerald-900 hover:bg-emerald-100"
            >
              <Copy className="h-3 w-3" />
              {copied ? '已複製' : '複製'}
            </button>
          </p>
        ) : (
          <p className="mt-1 flex items-start gap-1 text-[11px] font-bold leading-5 text-stone-600">
            <Lock className="mt-0.5 h-3 w-3 shrink-0" />
            <span>
              入群密碼：連簽滿 {LINE_UNLOCK_STREAK_DAYS} 天（目前連簽 {streakDays} 天，還差{' '}
              {remainingDays} 天）或成為內門弟子後顯示。
            </span>
          </p>
        )}
      </div>
    );
  }

  return (
    <section
      aria-label="武林茶館 LINE 社群"
      className={`rounded-3xl border-2 border-emerald-700/25 bg-gradient-to-b from-emerald-50 to-[#fffaf0] p-5 shadow-sm sm:p-6 ${className}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 text-base font-black text-emerald-950 sm:text-lg">
            <MessageCircle className="h-5 w-5 shrink-0 text-emerald-700" />
            🍵 武林茶館・LINE 社群
          </h3>
          <p className="mt-1.5 text-sm leading-6 text-stone-700">
            菜鳥私塾｜不動產經紀人考用 App
            <br />
            跟同門考生交流讀書心得、互相答疑，掌門人也會在裡面公告更新。
          </p>
        </div>
        <a
          href={LINE_COMMUNITY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-black text-white shadow hover:bg-emerald-800"
        >
          加入社群
          <ExternalLink className="h-4 w-4 shrink-0" />
        </a>
      </div>

      {unlocked ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-emerald-700/20 bg-white px-4 py-3">
          <span className="text-sm font-black text-emerald-950">入群密碼</span>
          <code className="rounded-lg bg-emerald-50 px-2.5 py-1 text-base font-black tracking-widest text-emerald-950">
            {LINE_COMMUNITY_PASSWORD}
          </code>
          <button
            type="button"
            onClick={copyPassword}
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-full border border-emerald-700/30 bg-white px-3 py-1 text-xs font-black text-emerald-900 hover:bg-emerald-50"
          >
            <Copy className="h-3.5 w-3.5" />
            {copied ? '已複製 ✓' : '複製密碼'}
          </button>
          <span className="w-full text-xs font-bold leading-5 text-stone-500 sm:w-auto">
            點「加入社群」後輸入密碼即可入群，請勿外流。
          </span>
        </div>
      ) : (
        <div className="mt-4 flex items-start gap-2 rounded-2xl border border-stone-300/70 bg-white/80 px-4 py-3">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" />
          <p className="text-sm font-bold leading-6 text-stone-700">
            入群密碼尚未解鎖：連續簽到滿 {LINE_UNLOCK_STREAK_DAYS} 天（目前連簽 {streakDays}{' '}
            天，還差 {remainingDays} 天），或成為內門弟子後，就會在這裡顯示。
          </p>
        </div>
      )}
    </section>
  );
}
