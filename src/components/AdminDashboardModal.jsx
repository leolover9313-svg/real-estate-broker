import React, { useMemo } from 'react';
import { X, BarChart3 } from 'lucide-react';

// 管理者後台總覽：用既有金鑰清單即時統計。
// 訪客數／登入次數／模組使用／AI 呼叫目前沒有記錄欄位，顯示「需新增記錄」，
// 之後在 Firestore 加 analytics 集合（每次登入、切模組、AI 解析寫一筆）即可接上。
export default function AdminDashboardModal({ open = false, onClose, adminKeysList = [] }) {
  const stats = useMemo(() => {
    const list = Array.isArray(adminKeysList) ? adminKeysList : [];
    const now = new Date();
    const soon = new Date(now.getTime() + 30 * 86400000);
    return {
      total: list.length,
      unused: list.filter((k) => k.status === 'unused').length,
      bound: list.filter((k) => k.status !== 'unused' && k.status !== 'revoked').length,
      revoked: list.filter((k) => k.status === 'revoked').length,
      expiringSoon: list.filter((k) => k.expiresAt && new Date(k.expiresAt) > now && new Date(k.expiresAt) <= soon).length,
      expired: list.filter((k) => k.expiresAt && new Date(k.expiresAt) <= now).length,
      boundEmails: new Set(list.map((k) => k.boundEmail).filter(Boolean)).size,
    };
  }, [adminKeysList]);

  if (!open) return null;
  const Card = ({ label, value, note }) => (
    <div className="rounded-2xl border border-amber-900/15 bg-white p-4 text-center">
      <div className="text-xs font-bold text-stone-600">{label}</div>
      <div className="text-2xl font-black text-amber-950">{value}</div>
      {note && <div className="text-[11px] text-stone-500">{note}</div>}
    </div>
  );
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-stone-950/50" onClick={onClose} />
      <div className="relative z-10 w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl border-2 border-amber-900/30 bg-[#fffaf0] p-4 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-amber-900/15 pb-3">
          <h2 className="inline-flex items-center gap-2 text-base sm:text-lg font-black text-amber-950">
            <BarChart3 className="h-5 w-5 text-amber-800" /> 掌門後台總覽
          </h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-amber-100 cursor-pointer"><X className="h-4 w-4" /></button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Card label="金鑰總數" value={stats.total} />
          <Card label="已綁定學員" value={stats.bound} note={`不重複帳號 ${stats.boundEmails}`} />
          <Card label="未使用" value={stats.unused} />
          <Card label="已停用" value={stats.revoked} />
          <Card label="30天內到期" value={stats.expiringSoon} />
          <Card label="已到期" value={stats.expired} />
        </div>
        <div className="rounded-2xl border border-dashed border-amber-900/30 bg-white p-4 space-y-1.5 text-xs text-stone-700">
          <div className="font-black text-amber-950">尚未記錄、需新增欄位後才能顯示：</div>
          <div>・訪客數／學員登入次數：需在登入成功時寫一筆 analytics 記錄</div>
          <div>・各模組使用次數：需在切換模組時寫一筆記錄</div>
          <div>・AI 解析呼叫次數：需在呼叫 AI 前後寫一筆記錄（控成本用）</div>
          <div>・簽到人數：學員簽到目前存在個人資料，需彙總查詢</div>
        </div>
      </div>
    </div>
  );
}
