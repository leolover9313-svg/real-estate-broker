import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck2,
  X,
  CheckCircle2,
  XCircle,
  Award,
  Sparkles,
  Flame,
  ShieldCheck,
} from 'lucide-react';
import { CORE_SUBJECTS } from '../utils/lawLibrary.js';
import Mascot from './Mascot.jsx';
import { usePointsWallet } from '../utils/points.js';
import { playCheckIn } from '../utils/audio.js';

function formatYmd(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTodayYmd() {
  return formatYmd(new Date());
}

function getYesterdayYmd() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return formatYmd(d);
}

export function computeCheckInStats(checkInDates = []) {
  const uniqueSorted = Array.from(
    new Set(
      (Array.isArray(checkInDates) ? checkInDates : [])
        .map((s) => String(s || '').trim())
        .filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s))
    )
  ).sort();

  const totalDays = uniqueSorted.length;
  const dateSet = new Set(uniqueSorted);
  const todayYmd = getTodayYmd();
  const yesterdayYmd = getYesterdayYmd();

  const checkedToday = dateSet.has(todayYmd);
  const checkedYesterday = dateSet.has(yesterdayYmd);

  // 計算連續簽到天數：若今天已簽從今天往回算；若今天未簽但昨天有簽，從昨天往回算；否則為 0
  let streakDays = 0;
  const cursor = new Date();
  if (!checkedToday) {
    if (checkedYesterday) {
      cursor.setDate(cursor.getDate() - 1);
    } else {
      cursor.setDate(cursor.getDate() - 9999);
    }
  }

  while (dateSet.has(formatYmd(cursor))) {
    streakDays += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  // 僅允許漏簽 1 天（即昨天漏簽，且前天或更早有簽到紀錄，且今天尚未以昨天名義補過）
  const dayBeforeYesterday = new Date();
  dayBeforeYesterday.setDate(dayBeforeYesterday.getDate() - 2);
  const dayBeforeYesterdayYmd = formatYmd(dayBeforeYesterday);

  const missedOnlyYesterday =
    totalDays > 0 &&
    !checkedYesterday &&
    !dateSet.has(yesterdayYmd) &&
    (dateSet.has(dayBeforeYesterdayYmd) || uniqueSorted[uniqueSorted.length - 1] < yesterdayYmd);

  // 檢查是否已有連續 2 天以上缺漏（超過 1 天則不允許補簽）
  const lastDateStr = uniqueSorted[uniqueSorted.length - 1] || '';
  const hasMoreThanOneDayGap =
    Boolean(lastDateStr) && lastDateStr < dayBeforeYesterdayYmd;

  const canMakeUpYesterday = missedOnlyYesterday && !hasMoreThanOneDayGap;

  const earnedBadges = [];
  if (streakDays >= 7) {
    earnedBadges.push({
      days: 7,
      title: '七日精進',
      subtitle: '連簽 7 天',
      styleClass:
        'bg-amber-100 text-amber-950 border-amber-500 ring-1 ring-amber-400/50',
    });
  }
  if (streakDays >= 30) {
    earnedBadges.push({
      days: 30,
      title: '月練宗師',
      subtitle: '連簽 30 天',
      styleClass:
        'bg-emerald-100 text-emerald-950 border-emerald-600 ring-1 ring-emerald-400/50',
    });
  }
  if (streakDays >= 180) {
    earnedBadges.push({
      days: 180,
      title: '半年武聖',
      subtitle: '連簽 180 天',
      styleClass:
        'bg-rose-100 text-rose-950 border-rose-600 ring-1 ring-rose-400/50',
    });
  }

  return {
    totalDays,
    streakDays,
    checkedToday,
    todayYmd,
    yesterdayYmd,
    canMakeUpYesterday,
    earnedBadges,
    recentDates: uniqueSorted.slice(-14).reverse(),
  };
}


// 晨練點數：由既有簽到日期推算，不改動既有資料。每日10點，連續7天起每日+5，30天起+10
export function computeCheckInPoints(checkInDates = []) {
  const days = Array.from(new Set(checkInDates)).filter(Boolean).length;
  return days * 10;
}

export default function CheckInModal({
  open = false,
  onClose,
  checkInDates = [],
  qualified25Subjects = {},
  onCheckInToday,
  onMakeUpYesterday,
  onGoPractice,
  currentTier = 'outer',
}) {
  const stats = useMemo(
    () => computeCheckInStats(checkInDates),
    [checkInDates]
  );

  const subjectChecks = useMemo(() => {
    return CORE_SUBJECTS.map((subj) => {
      const rec = qualified25Subjects?.[subj] || null;
      const completed25 = Boolean(rec?.completed25);
      const score = typeof rec?.score === 'number' ? rec.score : null;
      const passed60 = completed25 && score !== null && score >= 60;
      return {
        subject: subj,
        completed25,
        score,
        passed60,
      };
    });
  }, [qualified25Subjects]);

  const allFourSubjectsPassed = subjectChecks.every((s) => s.passed60);
  const makeupEligible = stats.canMakeUpYesterday && allFourSubjectsPassed;
  const [justChecked, setJustChecked] = useState(false);
  // v3：點數改讀共用錢包（與拜師入門頁同一套算法，含兌換/儲值），補簽扣點也走錢包
  const { balance: points, redeem, refresh, unlimited } = usePointsWallet(checkInDates, currentTier);
  useEffect(() => {
    if (open) refresh();
  }, [open, refresh]);
  const makeupByPoints = stats.canMakeUpYesterday && (unlimited || points >= 50);
  const handleMakeupByPoints = () => {
    const res = redeem('makeupCheckIn');
    if (!res.ok) return;
    onMakeUpYesterday?.(stats.yesterdayYmd);
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkin-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-950/65 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border-2 border-amber-900/35 bg-[#fffdf7] p-5 sm:p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-amber-900/15 pb-3.5">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-300 px-3 py-0.5 text-[11px] font-black text-amber-950">
              <CalendarCheck2 className="h-3.5 w-3.5 text-amber-800 shrink-0" />
              <span>每日晨練打卡</span>
            </div>
            <h2
              id="checkin-modal-title"
              className="text-lg sm:text-2xl font-black text-amber-950 leading-snug"
            >
              晨練打卡．武林簽到簿
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="關閉簽到視窗"
            className="rounded-xl p-1.5 text-stone-500 hover:bg-amber-100 hover:text-stone-900 shrink-0 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 吉祥物與晨練點數 */}
        <div className="flex items-center gap-3 rounded-2xl border border-amber-900/15 bg-white p-3">
          <Mascot pose={justChecked ? 'celebrate' : 'checkin'} className="w-16 shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-black text-amber-950">{unlimited ? '👑 晨練點數 ∞ 掌門人' : `晨練點數 ${points} 點`}</div>
            <div className="text-xs text-stone-600">{unlimited ? '掌門人特權：點數無限，補簽與 AI 皆不扣點。' : '每日打卡 +10 點，連續 7 天獎勵 +70、30 天 +300。點數可補簽（50 點），也可換 AI 解析次數（2 點一次）。'}</div>
          </div>
          {onGoPractice && (
            <button type="button" onClick={()=>{onClose?.();onGoPractice();}} className="shrink-0 min-h-[42px] rounded-xl bg-emerald-700 px-3 py-2 text-xs font-black text-white cursor-pointer">每日一題 →</button>
          )}
        </div>

        {/* 累積天數與連續簽到卡片 */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border-2 border-amber-900/20 bg-[#fffaf0] p-4 text-center space-y-1">
            <div className="text-xs font-bold text-stone-600">簽到累積天數</div>
            <div className="text-2xl sm:text-3xl font-black text-amber-950">
              {stats.totalDays} 天
            </div>
            <div className="text-[11px] font-bold text-amber-800">
              今日（{stats.todayYmd}）：{stats.checkedToday ? '已簽到' : '尚未簽到'}
            </div>
          </div>

          <div className="rounded-2xl border-2 border-orange-900/20 bg-[#fffaf3] p-4 text-center space-y-1">
            <div className="text-xs font-bold text-stone-600">目前連續簽到</div>
            <div className="text-2xl sm:text-3xl font-black text-orange-700 inline-flex items-center justify-center gap-1">
              <Flame className="h-6 w-6 shrink-0" />
              <span>{stats.streakDays} 天</span>
            </div>
            <div className="text-[11px] font-bold text-stone-600">
              里程碑：7 / 30 / 180 天
            </div>
          </div>
        </div>

        {/* 連續 7 / 30 / 180 天特設徽章展示 */}
        <div className="rounded-2xl border border-amber-900/15 bg-white p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-black text-amber-950">
              <Award className="h-4 w-4 text-amber-800 shrink-0" />
              <span>連續簽到特設徽章（7 / 30 / 180 天）</span>
            </span>
            <span className="text-[11px] font-bold text-stone-500">
              已解鎖 {stats.earnedBadges.length} / 3 枚
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { days: 7, title: '七日精進', desc: '連簽 7 天' },
              { days: 30, title: '月練宗師', desc: '連簽 30 天' },
              { days: 180, title: '半年武聖', desc: '連簽 180 天' },
            ].map((m) => {
              const unlocked = stats.streakDays >= m.days;
              return (
                <div
                  key={m.days}
                  className={`rounded-2xl border-2 p-3 space-y-1 transition ${
                    unlocked
                      ? 'border-amber-600 bg-gradient-to-b from-amber-50 to-amber-100/70 text-amber-950 shadow-2xs'
                      : 'border-stone-200 bg-stone-50 text-stone-400'
                  }`}
                >
                  <div className="inline-flex items-center justify-center gap-1 text-xs sm:text-sm font-black">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span>{m.title}</span>
                  </div>
                  <div className="text-[11px] font-extrabold">{m.desc}</div>
                  <div className="text-[10px] font-bold">
                    {unlocked ? '已獲得標誌' : `尚差 ${Math.max(0, m.days - stats.streakDays)} 天`}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 今日簽到按鈕 */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-900/20 bg-[#fffaf0] p-4">
          <div className="space-y-0.5 min-w-0">
            <div className="text-xs sm:text-sm font-black text-amber-950">
              今日簽到打卡
            </div>
            <div className="text-xs text-stone-600">
              {stats.checkedToday
                ? '今天已完成簽到，累積與連續天數已更新。'
                : '晨練開始，點一下完成今日打卡 +10 點。'}
            </div>
          </div>

          <button
            type="button"
            disabled={stats.checkedToday}
            onClick={() => { setJustChecked(true); playCheckIn(); onCheckInToday?.(); }}
            className={`min-h-[42px] shrink-0 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-black transition ${
              stats.checkedToday
                ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 cursor-default'
                : 'bg-amber-900 text-amber-50 hover:bg-amber-950 cursor-pointer'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{stats.checkedToday ? '今日已簽到' : '立即簽到'}</span>
          </button>
        </div>

        {/* 漏簽 1 天補簽專區：必須 4 科 25 題試卷皆完整交卷且達 60 分 */}
        <div className="rounded-2xl border-2 border-amber-900/20 bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black text-amber-950">
              <ShieldCheck className="h-4 w-4 text-amber-800 shrink-0" />
              <span>漏簽 1 天補簽資格（昨日：{stats.yesterdayYmd}）</span>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${
                makeupEligible
                  ? 'bg-emerald-100 text-emerald-950'
                  : 'bg-stone-100 text-stone-600'
              }`}
            >
              {makeupEligible ? '符合補簽條件' : '尚未解鎖補簽'}
            </span>
          </div>

          <p className="text-xs text-stone-600 leading-relaxed">
            僅限漏簽 1 天（昨日未簽到，且無連續 2 天以上漏簽）可補簽昨日；且<strong>4 科專業科目皆須完成 25 題試卷交卷並達 60 分</strong>。
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {subjectChecks.map((item) => (
              <div
                key={item.subject}
                className={`rounded-xl border px-3 py-2 text-xs flex items-center justify-between gap-2 ${
                  item.passed60
                    ? 'border-emerald-300 bg-emerald-50/70 text-emerald-950'
                    : 'border-stone-200 bg-stone-50 text-stone-600'
                }`}
              >
                <span className="font-bold truncate">{item.subject}</span>
                <span className="inline-flex items-center gap-1 font-black shrink-0 whitespace-nowrap">
                  {item.passed60 ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                      <span>25題達標（{item.score}分）</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5 text-stone-400" />
                      <span>
                        {item.completed25 && item.score !== null
                          ? `${item.score}分（未滿60）`
                          : '未完25題交卷'}
                      </span>
                    </>
                  )}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
            <div className="text-[11px] font-bold text-stone-500">
              {!stats.canMakeUpYesterday
                ? '目前無「僅漏簽昨日 1 天」的補簽缺口。'
                : !allFourSubjectsPassed
                ? '請先至「演武練功場」選 25 題，將 4 科各做完一輪交卷並達 60 分。'
                : '4 科 25 題皆已達 60 分，可執行昨日補簽！'}
            </div>

            <button
              type="button"
              disabled={!makeupEligible}
              onClick={() => onMakeUpYesterday?.(stats.yesterdayYmd)}
              className={`min-h-[38px] shrink-0 rounded-xl px-4 py-1.5 text-xs font-black transition ${
                makeupEligible
                  ? 'bg-emerald-800 text-emerald-50 hover:bg-emerald-900 cursor-pointer'
                  : 'bg-stone-200 text-stone-400 cursor-not-allowed'
              }`}
            >
              補簽昨日（{stats.yesterdayYmd}）
            </button>
            {stats.canMakeUpYesterday && !makeupEligible && (
              <button type="button" disabled={!makeupByPoints} onClick={handleMakeupByPoints}
                className={`min-h-[38px] shrink-0 rounded-xl px-4 py-1.5 text-xs font-black ${makeupByPoints?'bg-amber-700 text-white cursor-pointer':'bg-stone-200 text-stone-400 cursor-not-allowed'}`}>
                {unlimited ? '👑 掌門人免扣點補簽' : `用 50 點補簽（目前 ${points} 點）`}
              </button>
            )}
          </div>
        </div>

        {/* 近期簽到紀錄 */}
        {stats.recentDates.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-xs font-black text-amber-950">
              近期簽到日期（最近 {stats.recentDates.length} 天）
            </div>
            <div className="flex flex-wrap gap-1.5">
              {stats.recentDates.map((dStr) => (
                <span
                  key={dStr}
                  className="rounded-lg border border-amber-900/15 bg-white px-2.5 py-1 font-mono text-[11px] font-bold text-stone-700"
                >
                  {dStr}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
