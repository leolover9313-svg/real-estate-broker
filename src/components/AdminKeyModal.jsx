import React, { useState } from 'react';
import {
  ShieldCheck,
  X,
  PlusCircle,
  Copy,
  CheckCircle,
  Ban,
} from 'lucide-react';

export default function AdminKeyModal({
  open = false,
  onClose,
  adminNoteInput = '',
  setAdminNoteInput,
  adminAllowCopyInput = false,
  setAdminAllowCopyInput,
  adminAllowScreenshotInput = false,
  setAdminAllowScreenshotInput,
  adminCreating = false,
  onCreateKey,
  adminKeysList = [],
  adminLoadingList = false,
  onRefreshKeys,
  onToggleKeyPermission,
  onToggleKeyStatus,
  onCopyKey,
  onOpenDashboard,
}) {
  const [copiedId, setCopiedId] = useState('');
  if (!open) return null;


  const BigSwitch = ({ label, checked, onChange }) => (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2 min-h-[44px] rounded-2xl border border-amber-900/20 bg-white px-3 py-2 cursor-pointer">
      <span className={`relative h-7 w-12 rounded-full transition ${checked?'bg-emerald-500':'bg-stone-300'}`}>
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${checked?'left-[22px]':'left-0.5'}`} />
      </span>
      <span className="text-xs font-black text-stone-800">{label}：{checked?'開':'關'}</span>
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div
        className="fixed inset-0 bg-stone-950/50 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl border-2 border-amber-900/30 bg-[#fffaf0] p-4 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-amber-900/15 pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-amber-800 shrink-0" />
            <h2 className="text-base sm:text-lg font-black text-amber-950">
              掌門金鑰管理室（管理者專屬）
            </h2>
          </div>
          {onOpenDashboard && (
            <button type="button" onClick={onOpenDashboard} className="ml-auto rounded-xl bg-amber-900 px-3 py-1.5 text-xs font-black text-amber-50 cursor-pointer">📊 後台總覽</button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-600 hover:bg-amber-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2.5 rounded-2xl border border-amber-900/15 bg-white p-3.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={adminNoteInput}
              onChange={(e) => setAdminNoteInput?.(e.target.value)}
              placeholder="輸入學員或批次備註（選填，例如：12月團購學員）"
              className="flex-1 min-h-[40px] rounded-xl border border-amber-900/25 bg-[#fffdf9] px-3 py-2 text-xs focus:border-amber-700 focus:outline-none"
            />
            <button
              type="button"
              onClick={onCreateKey}
              disabled={adminCreating}
              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-900 px-4 py-2 text-xs font-extrabold text-amber-50 hover:bg-amber-950 disabled:opacity-50 cursor-pointer shrink-0"
            >
              <PlusCircle className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap">
                {adminCreating ? '產生中...' : '產生一組新金鑰'}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-black text-stone-600 w-full">新金鑰預設權限（產生前先選好）：</span>
            <BigSwitch label="開放複製" checked={adminAllowCopyInput} onChange={(v)=>setAdminAllowCopyInput?.(v)} />
            <BigSwitch label="開放截圖" checked={adminAllowScreenshotInput} onChange={(v)=>setAdminAllowScreenshotInput?.(v)} />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-stone-600">
            <span>已建立金鑰清單（共 {adminKeysList.length} 組）</span>
            <button
              type="button"
              onClick={onRefreshKeys}
              className="text-amber-800 underline hover:text-amber-950 cursor-pointer whitespace-nowrap"
            >
              {adminLoadingList ? '重新整理中...' : '重新整理清單'}
            </button>
          </div>

          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {adminKeysList.map((item) => {
              const canCopy = Boolean(item.allowCopy);
              const canScreen = Boolean(item.allowScreenshot);
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-amber-900/15 bg-white p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-sm font-black text-amber-950">
                        {item.id}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold whitespace-nowrap ${
                          item.status === 'unused'
                            ? 'bg-emerald-100 text-emerald-900'
                            : item.status === 'revoked'
                            ? 'bg-rose-100 text-rose-900'
                            : 'bg-amber-100 text-amber-950'
                        }`}
                      >
                        {item.status === 'unused'
                          ? '未使用'
                          : item.status === 'revoked'
                          ? '已停用'
                          : '已綁定'}
                      </span>
                    </div>
                    <div className="text-[11px] text-stone-600">
                      備註：{item.note || '—'}
                      {item.boundEmail ? ` ｜ 綁定帳號：${item.boundEmail}` : ''}
                    </div>
                    <div className="text-[11px] font-bold text-stone-600">
                      方案：{item.plan || '內門（預設）'} ｜ 到期：{item.expiresAt ? String(item.expiresAt).slice(0,10) : '未設定（永久）'}
                      {item.expiresAt && new Date(item.expiresAt) < new Date() ? ' ⚠️ 已到期' : ''}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleKeyPermission?.(item, 'allowCopy')}
                      className={`rounded-xl border-2 px-3 py-2 min-h-[40px] text-xs font-black cursor-pointer whitespace-nowrap ${
                        canCopy
                          ? 'border-sky-400 bg-sky-50 text-sky-900'
                          : 'border-stone-200 bg-stone-50 text-stone-500'
                      }`}
                    >
                      複製：{canCopy ? '開' : '關'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleKeyPermission?.(item, 'allowScreenshot')}
                      className={`rounded-xl border-2 px-3 py-2 min-h-[40px] text-xs font-black cursor-pointer whitespace-nowrap ${
                        canScreen
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                          : 'border-stone-200 bg-stone-50 text-stone-500'
                      }`}
                    >
                      截圖：{canScreen ? '開' : '關'}
                    </button>

                    <button
                      type="button"
                      onClick={() => { onCopyKey?.(item.id); setCopiedId(item.id); setTimeout(()=>setCopiedId(''),2000); }}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1 text-[11px] font-bold text-stone-700 hover:bg-stone-100 cursor-pointer whitespace-nowrap"
                    >
                      <Copy className="h-3 w-3 shrink-0" />
                      <span>{copiedId===item.id?'✓ 已複製':'複製金鑰'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleKeyStatus?.(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-900/20 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-950 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                    >
                      {item.status === 'revoked' ? (
                        <>
                          <CheckCircle className="h-3 w-3 text-emerald-700 shrink-0" />
                          <span>恢復可用</span>
                        </>
                      ) : (
                        <>
                          <Ban className="h-3 w-3 text-rose-700 shrink-0" />
                          <span>停用</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
