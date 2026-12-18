import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmDialog({
  open = false,
  title = '確認刪除',
  message = '確定要執行此項刪除嗎？此操作無法復原。',
  confirmText = '確認刪除',
  cancelText = '取消',
  danger = true,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qbro-confirm-title"
    >
      <div
        className="fixed inset-0 bg-stone-950/50 backdrop-blur-[1px]"
        onClick={onCancel}
      />
      <div className="relative z-10 w-full max-w-sm rounded-3xl border-2 border-amber-900/25 bg-[#fffdf8] p-5 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border ${
                danger
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-amber-100 border-amber-900/20 text-amber-900'
              }`}
            >
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h2
              id="qbro-confirm-title"
              className="text-base font-black text-amber-950 leading-snug"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="關閉確認視窗"
            className="rounded-lg p-1 text-stone-500 hover:bg-amber-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
          {message}
        </p>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[38px] rounded-xl border border-stone-300 bg-white px-4 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-100 cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[38px] rounded-xl px-4 py-1.5 text-xs font-black text-white shadow cursor-pointer ${
              danger
                ? 'bg-rose-700 hover:bg-rose-800'
                : 'bg-amber-900 hover:bg-amber-950'
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
