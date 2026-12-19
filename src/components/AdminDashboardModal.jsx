import React, { useEffect, useMemo, useState } from 'react';
import { X, BarChart3 } from 'lucide-react';
import { deriveKeyState } from './AdminKeyModal.jsx';
import { fetchAnalyticsRange, summarizeAnalytics } from '../utils/analytics.js';

// 掌門後台總覽 v3：數字卡 + 純 SVG/CSS 圖表（不加圖表套件）。
//   - 金鑰狀態分佈：圓餅圖（啟用/未用/即將到期/已到期/停用）
//   - 近 7 日進站與登入：雙線折線圖
//   - 模組點擊：橫向長條圖
//   - AI 呼叫：近 7 日長條圖 + 分類數字
//
// props（與既有 App.jsx 相容，新增皆選填）：
//   open, onClose, adminKeysList   既有
//   db                             選填；給了就自己去讀 analytics_daily 近 7 天
//   analyticsRows                  選填；App 已讀好的每日彙總陣列（優先於 db）
//   role                           選填，僅顯示用
// 沒給 db 也沒給 analyticsRows 時，流量區顯示「尚未接上統計」說明，
// 金鑰區照常運作（不假裝有數字）。

const STATE_META = [
  { key: 'active', label: '啟用中', color: '#10b981' },
  { key: 'unused', label: '未使用', color: '#a8a29e' },
  { key: 'expiring', label: '即將到期', color: '#eab308' },
  { key: 'expired', label: '已到期', color: '#ef4444' },
  { key: 'revoked', label: '已停用', color: '#e11d48' },
];

function Card({ label, value, note }) {
  return (
    <div className="rounded-2xl border border-amber-900/15 bg-white p-3.5 text-center min-w-0">
      <div className="text-[11px] font-bold text-stone-600 whitespace-nowrap">{label}</div>
      <div className="text-2xl font-black text-amber-950">{value}</div>
      {note && <div className="text-[11px] text-stone-500 break-all">{note}</div>}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="rounded-2xl border border-amber-900/15 bg-white p-4 space-y-3">
      <div className="text-sm font-black text-amber-950">{title}</div>
      {children}
    </div>
  );
}

// 圓餅圖：用 stroke-dasharray 畫甜甜圈，純 SVG。
function DonutChart({ slices, total }) {
  const r = 52;
  const circumference = 2 * Math.PI * r;
  let offset = 0;
  const visible = slices.filter((s) => s.count > 0);
  return (
    <div className="flex flex-wrap items-center gap-4">
      <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0" role="img" aria-label="金鑰狀態分佈圓餅圖">
        <circle cx="70" cy="70" r={r} fill="none" stroke="#e7e5e4" strokeWidth="22" />
        {total > 0 &&
          visible.map((slice) => {
            const length = (slice.count / total) * circumference;
            const el = (
              <circle
                key={slice.key}
                cx="70"
                cy="70"
                r={r}
                fill="none"
                stroke={slice.color}
                strokeWidth="22"
                strokeDasharray={`${length} ${circumference - length}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 70 70)"
              />
            );
            offset += length;
            return el;
          })}
        <text x="70" y="66" textAnchor="middle" className="fill-amber-950" fontSize="22" fontWeight="900">
          {total}
        </text>
        <text x="70" y="84" textAnchor="middle" className="fill-stone-500" fontSize="10" fontWeight="700">
          金鑰總數
        </text>
      </svg>
      <ul className="space-y-1.5 text-xs font-bold text-stone-700 min-w-[140px]">
        {slices.map((slice) => (
          <li key={slice.key} className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm shrink-0" style={{ backgroundColor: slice.color }} />
            <span className="whitespace-nowrap">{slice.label}</span>
            <span className="ml-auto pl-3 font-black text-amber-950">{slice.count}</span>
            <span className="text-stone-400 w-10 text-right">
              {total ? `${Math.round((slice.count / total) * 100)}%` : '—'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// 雙線折線圖：進站（琥珀）與登入（翠綠）。
function LineChart({ daily }) {
  const width = 560;
  const height = 180;
  const pad = { top: 14, right: 14, bottom: 26, left: 34 };
  const max = Math.max(1, ...daily.flatMap((d) => [d.visits, d.logins]));
  const x = (i) =>
    pad.left + (daily.length <= 1 ? 0 : (i / (daily.length - 1)) * (width - pad.left - pad.right));
  const y = (v) => pad.top + (1 - v / max) * (height - pad.top - pad.bottom);
  const points = (field) => daily.map((d, i) => `${x(i)},${y(d[field])}`).join(' ');
  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[320px]" role="img" aria-label="近7日進站與登入折線圖">
        {[0, 0.5, 1].map((ratio) => (
          <g key={ratio}>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={y(max * ratio)}
              y2={y(max * ratio)}
              stroke="#e7e5e4"
              strokeDasharray="3 3"
            />
            <text x={pad.left - 5} y={y(max * ratio) + 3} textAnchor="end" fontSize="10" className="fill-stone-400">
              {Math.round(max * ratio)}
            </text>
          </g>
        ))}
        <polyline points={points('visits')} fill="none" stroke="#92400e" strokeWidth="2.5" strokeLinejoin="round" />
        <polyline points={points('logins')} fill="none" stroke="#059669" strokeWidth="2.5" strokeLinejoin="round" />
        {daily.map((d, i) => (
          <g key={d.date || i}>
            <circle cx={x(i)} cy={y(d.visits)} r="3.5" fill="#92400e" />
            <circle cx={x(i)} cy={y(d.logins)} r="3.5" fill="#059669" />
            <text x={x(i)} y={y(d.visits) - 8} textAnchor="middle" fontSize="10" fontWeight="800" className="fill-amber-900">
              {d.visits || ''}
            </text>
            <text x={x(i)} y={height - 8} textAnchor="middle" fontSize="10" className="fill-stone-500">
              {d.label}
            </text>
          </g>
        ))}
      </svg>
      <div className="flex gap-4 text-[11px] font-black text-stone-600 px-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1 w-5 rounded bg-amber-800" /> 進站
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1 w-5 rounded bg-emerald-600" /> 登入
        </span>
      </div>
    </div>
  );
}

// 直向長條圖：近 7 日 AI 呼叫。
function DailyBars({ daily, field, color }) {
  const max = Math.max(1, ...daily.map((d) => d[field] || 0));
  return (
    <div className="flex items-end gap-2 h-32 px-1">
      {daily.map((d) => (
        <div key={d.date} className="flex-1 flex flex-col items-center justify-end gap-1 min-w-0 h-full">
          <span className="text-[10px] font-black text-stone-600">{d[field] || ''}</span>
          <div
            className="w-full max-w-[44px] rounded-t-lg transition-all"
            style={{
              height: `${Math.max(2, ((d[field] || 0) / max) * 72)}%`,
              backgroundColor: color,
              opacity: d[field] ? 1 : 0.25,
            }}
          />
          <span className="text-[10px] font-bold text-stone-500 whitespace-nowrap">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

// 橫向長條圖：模組點擊排行。
function HorizontalBars({ items }) {
  const max = Math.max(1, ...items.map((item) => item.count));
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item.scene} className="flex items-center gap-2 text-xs">
          <span className="w-24 shrink-0 font-black text-stone-700 truncate">{item.label}</span>
          <span className="flex-1 h-4 rounded-full bg-stone-100 overflow-hidden">
            <span
              className="block h-full rounded-full bg-amber-700"
              style={{ width: `${Math.max(2, (item.count / max) * 100)}%` }}
            />
          </span>
          <span className="w-10 shrink-0 text-right font-black text-amber-950">{item.count}</span>
        </li>
      ))}
    </ul>
  );
}

export default function AdminDashboardModal({
  open = false,
  onClose,
  adminKeysList = [],
  db = null,
  analyticsRows = null,
  role = 'main',
}) {
  const [fetchedRows, setFetchedRows] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  useEffect(() => {
    if (!open || analyticsRows || !db) return undefined;
    let cancelled = false;
    setLoadingAnalytics(true);
    fetchAnalyticsRange(db, 7)
      .then((rows) => {
        if (!cancelled) setFetchedRows(rows);
      })
      .catch(() => {
        if (!cancelled) setFetchedRows([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingAnalytics(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, db, analyticsRows]);

  const keyStats = useMemo(() => {
    const list = Array.isArray(adminKeysList) ? adminKeysList : [];
    const now = new Date();
    const counts = { active: 0, unused: 0, expiring: 0, expired: 0, revoked: 0 };
    list.forEach((item) => {
      counts[deriveKeyState(item, now).key] += 1;
    });
    return {
      total: list.length,
      counts,
      boundEmails: new Set(list.map((k) => k.boundEmail).filter(Boolean)).size,
      slices: STATE_META.map((meta) => ({ ...meta, count: counts[meta.key] })),
    };
  }, [adminKeysList]);

  const rows = analyticsRows || fetchedRows;
  const analytics = useMemo(() => summarizeAnalytics(rows || []), [rows]);
  const hasAnalytics = Boolean(rows);
  const analyticsAllZero =
    hasAnalytics &&
    analytics.totals.visits === 0 &&
    analytics.totals.logins === 0 &&
    analytics.totals.aiCalls === 0 &&
    analytics.modules.length === 0;

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-stone-950/50" onClick={onClose} />
      <div className="relative z-10 w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-3xl border-2 border-amber-900/30 bg-[#fffaf0] p-4 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-amber-900/15 pb-3">
          <h2 className="inline-flex items-center gap-2 text-base sm:text-lg font-black text-amber-950">
            <BarChart3 className="h-5 w-5 text-amber-800 shrink-0" /> 掌門後台總覽
            {role === 'sub' && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-950">
                副管理員檢視
              </span>
            )}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉"
            className="rounded-lg p-1.5 hover:bg-amber-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Card label="金鑰總數" value={keyStats.total} />
          <Card label="啟用中" value={keyStats.counts.active} note={`不重複帳號 ${keyStats.boundEmails}`} />
          <Card label="未使用" value={keyStats.counts.unused} />
          <Card label="已停用" value={keyStats.counts.revoked} />
          <Card label="30天內到期" value={keyStats.counts.expiring} />
          <Card label="已到期" value={keyStats.counts.expired} />
          <Card label="近7日進站" value={hasAnalytics ? analytics.totals.visits : '—'} />
          <Card label="近7日 AI 呼叫" value={hasAnalytics ? analytics.totals.aiCalls : '—'} />
        </div>

        <Section title="🔑 金鑰狀態分佈">
          {keyStats.total ? (
            <DonutChart slices={keyStats.slices} total={keyStats.total} />
          ) : (
            <p className="text-xs font-bold text-stone-500">還沒有金鑰，先到金鑰管理室產生一組。</p>
          )}
        </Section>

        {!hasAnalytics && (
          <div className="rounded-2xl border border-dashed border-amber-900/30 bg-white p-4 space-y-1.5 text-xs text-stone-700">
            <div className="font-black text-amber-950">
              {loadingAnalytics ? '正在讀取近 7 日統計…' : '流量統計尚未接上（金鑰圖表不受影響）'}
            </div>
            {!loadingAnalytics && (
              <>
                <div>・App 需把 db 傳進來，並在進站/登入/切模組/AI 呼叫時呼叫 utils/analytics.js 的 track* 函式。</div>
                <div>・接法與 Firestore Rules 見 batch-v3/說明-A-金鑰後台.md，接好後這裡會自動出現折線與長條圖。</div>
              </>
            )}
          </div>
        )}

        {hasAnalytics && analyticsAllZero && (
          <div className="rounded-2xl border border-dashed border-amber-900/30 bg-white p-4 text-xs text-stone-700 space-y-1">
            <div className="font-black text-amber-950">統計已接上，但近 7 日還沒有任何記錄</div>
            <div>部署後有人進站、登入或用 AI，這裡就會開始有數字。若部署後隔天仍全是 0，請檢查 Firestore Rules 有沒有放行 analytics_daily 寫入。</div>
          </div>
        )}

        {hasAnalytics && !analyticsAllZero && (
          <>
            <Section title="📈 近 7 日進站 / 登入">
              <LineChart daily={analytics.daily} />
            </Section>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Section title="🧭 模組點擊（近 7 日）">
                {analytics.modules.length ? (
                  <HorizontalBars items={analytics.modules} />
                ) : (
                  <p className="text-xs font-bold text-stone-500">尚無模組點擊記錄。</p>
                )}
              </Section>
              <Section title="🤖 AI 呼叫（近 7 日）">
                <DailyBars daily={analytics.daily} field="aiCalls" color="#7c3aed" />
                {analytics.aiKinds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {analytics.aiKinds.map((item) => (
                      <span
                        key={item.kind}
                        className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-extrabold text-violet-900 whitespace-nowrap"
                      >
                        {item.kind}：{item.count}
                      </span>
                    ))}
                  </div>
                )}
              </Section>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
