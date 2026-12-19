import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Info,
  Clock,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { TAX_CONFIG } from '../../config/taxConfig.js';
import {
  formatThousandsInput,
  fmtMoney,
  calcLatePenalty,
} from '../../utils/taxCalculators.js';

export function InputCard({
  label,
  hint,
  example,
  value,
  onChange,
  disabled = false,
  disabledNote = '',
  validation,
  suffix = '元',
  inputMode = 'decimal',
}) {
  const showError = !disabled && validation && !validation.valid;

  return (
    <div
      className={`rounded-2xl border p-3.5 space-y-1.5 min-w-0 transition ${
        disabled
          ? 'border-stone-200 bg-stone-100/90 opacity-60'
          : showError
          ? 'border-rose-400 bg-rose-50/50'
          : 'border-amber-900/15 bg-[#fffdf9]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1">
        <label className={`text-xs font-black ${disabled ? 'text-stone-500' : 'text-amber-950'}`}>
          {label}
        </label>
        {disabled && disabledNote && (
          <span className="text-[10px] font-bold text-stone-500">{disabledNote}</span>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <input
          type="text"
          inputMode={inputMode}
          disabled={disabled}
          value={formatThousandsInput(value)}
          placeholder={example ? `範例：${example}` : '0'}
          onChange={(e) => {
            const cleaned = e.target.value.replace(/[^0-9.-]/g, '');
            onChange?.(cleaned);
          }}
          className={`w-full min-w-0 min-h-[44px] rounded-xl border px-3 py-2 text-sm font-bold focus:outline-none ${
            disabled
              ? 'border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed'
              : showError
              ? 'border-rose-500 bg-white text-rose-900 focus:border-rose-600'
              : 'border-stone-300 bg-white text-stone-900 focus:border-amber-700'
          }`}
        />
        {suffix && (
          <span className="text-xs font-extrabold text-stone-600 shrink-0">{suffix}</span>
        )}
      </div>

      {hint && !disabled && (
        <div className="text-[11px] text-stone-600 leading-snug">{hint}</div>
      )}

      {showError && (
        <div className="text-xs font-black text-rose-700 flex items-center gap-1">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>{validation.reason}</span>
        </div>
      )}
    </div>
  );
}

export function ErrorNotice({ errors = [] }) {
  if (!errors.length) return null;
  return (
    <div className="rounded-2xl border-2 border-rose-400 bg-rose-50 p-4 text-xs sm:text-sm font-black text-rose-900 space-y-1">
      <div className="flex items-center gap-1.5">
        <AlertTriangle className="h-4 w-4 text-rose-700 shrink-0" />
        <span>欄位檢核未通過，已暫停計算：</span>
      </div>
      <ul className="list-disc pl-5 text-xs font-bold space-y-0.5">
        {errors.map((err, i) => (
          <li key={i}>{err}</li>
        ))}
      </ul>
    </div>
  );
}

/**
 * 各計算機內建：新市鎮條例減徵開關 + 得申請不課徵／免徵／追繳提醒
 */
export function TaxSpecialRulesPanel({
  showNewTownToggle = false,
  newTownEnabled = false,
  setNewTownEnabled,
  newTownYear = 1,
  setNewTownYear,
  nonTaxableItems = [],
  exemptItems = [],
  riskItems = [],
  lawRef = '',
}) {
  return (
    <div className="rounded-2xl border border-emerald-700/25 bg-emerald-50/40 p-3.5 space-y-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-950">
          <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
          <span>新市鎮減徵、得申請不課徵、免徵與稅務狀況檢核</span>
        </div>
        {lawRef && (
          <span className="text-[10px] font-bold text-emerald-900 break-words">
            {lawRef}
          </span>
        )}
      </div>

      {showNewTownToggle && (
        <div className="rounded-xl border border-emerald-700/20 bg-white p-3 space-y-2">
          <label className="inline-flex items-center gap-2 text-xs font-black text-emerald-950 cursor-pointer">
            <input
              type="checkbox"
              checked={newTownEnabled}
              onChange={(e) => setNewTownEnabled?.(e.target.checked)}
            />
            <span>
              套用《新市鎮開發條例》第 25 條 5 年遞減減免（第 1 年免徵、第 2～5 年減 80/60/40/20%）
            </span>
          </label>

          {newTownEnabled && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <select
                value={newTownYear}
                onChange={(e) => setNewTownYear?.(Number(e.target.value))}
                className="min-h-[40px] rounded-xl border border-emerald-700/30 bg-[#fffdf9] px-3 text-xs font-black text-emerald-950"
              >
                <option value={1}>取得使照第 1 年（免徵 100%）</option>
                <option value={2}>取得使照第 2 年（減徵 80%）</option>
                <option value={3}>取得使照第 3 年（減徵 60%）</option>
                <option value={4}>取得使照第 4 年（減徵 40%）</option>
                <option value={5}>取得使照第 5 年（減徵 20%）</option>
                <option value={6}>第 6 年起（恢復全額課徵）</option>
              </select>
              <span className="text-[11px] text-stone-600 leading-snug">
                {TAX_CONFIG.newTownReduction.notice}
              </span>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px] leading-relaxed">
        <div className="rounded-xl border border-sky-200 bg-white p-2.5 space-y-1">
          <div className="font-black text-sky-900">得申請不課徵／不計入</div>
          {nonTaxableItems.length ? (
            <ul className="list-disc pl-4 text-stone-700 space-y-0.5">
              {nonTaxableItems.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          ) : (
            <div className="text-stone-500">本稅目無獨立不課徵態樣，詳見總覽。</div>
          )}
        </div>

        <div className="rounded-xl border border-emerald-200 bg-white p-2.5 space-y-1">
          <div className="font-black text-emerald-900">免徵／停徵／減徵態樣</div>
          {exemptItems.length ? (
            <ul className="list-disc pl-4 text-stone-700 space-y-0.5">
              {exemptItems.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          ) : (
            <div className="text-stone-500">依各縣市或特別法公告認定。</div>
          )}
        </div>

        <div className="rounded-xl border border-amber-300 bg-white p-2.5 space-y-1">
          <div className="font-black text-amber-950">可能發生的稅務狀況／追繳</div>
          {riskItems.length ? (
            <ul className="list-disc pl-4 text-stone-700 space-y-0.5">
              {riskItems.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          ) : (
            <div className="text-stone-500">請對照最新法規與核定通知。</div>
          )}
        </div>
      </div>
    </div>
  );
}

export function LatePenaltyBlock({ taxType = 'landTax', taxAmount = 0 }) {
  const [open, setOpen] = useState(false);
  const [dueDate, setDueDate] = useState('2026-11-30');
  const [filingDate, setFilingDate] = useState('2026-12-20');
  const [paymentDate, setPaymentDate] = useState('2027-01-10');
  const [postalRate, setPostalRate] = useState(TAX_CONFIG.latePenalty.defaultPostalRatePercent);
  const [autoAmend, setAutoAmend] = useState(false);
  const [bizTaxMode, setBizTaxMode] = useState('none');

  const calc = useMemo(
    () =>
      calcLatePenalty({
        taxType,
        taxAmount,
        dueDate,
        filingDate,
        paymentDate,
        postalRate,
        autoAmend,
        bizTaxMode,
      }),
    [taxType, taxAmount, dueDate, filingDate, paymentDate, postalRate, autoAmend, bizTaxMode]
  );

  return (
    <div className="rounded-2xl border border-rose-300/80 bg-rose-50/40 overflow-hidden min-w-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between gap-2 text-left text-xs font-black text-rose-950 hover:bg-rose-100/60 cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-4 w-4 text-rose-700 shrink-0" />
          <span>如果逾期？點此試算滯納金、利息與罰則</span>
        </span>
        {open ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
      </button>

      {open && (
        <div className="p-4 pt-2 space-y-3 border-t border-rose-200/80 bg-white/90 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <label className="space-y-1 font-bold text-stone-700">
              <span>法定申報／繳納期限</span>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-stone-300 px-2.5 font-bold"
              />
            </label>
            <label className="space-y-1 font-bold text-stone-700">
              <span>預計申報日</span>
              <input
                type="date"
                value={filingDate}
                onChange={(e) => setFilingDate(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-stone-300 px-2.5 font-bold"
              />
            </label>
            <label className="space-y-1 font-bold text-stone-700">
              <span>預計繳納日</span>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-stone-300 px-2.5 font-bold"
              />
            </label>
            <label className="space-y-1 font-bold text-stone-700">
              <span>郵政一年期定存利率 (%)</span>
              <input
                type="number"
                step="0.005"
                disabled={!calc.isNationalTax}
                value={postalRate}
                onChange={(e) => setPostalRate(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-stone-300 px-2.5 font-bold disabled:bg-stone-100 disabled:text-stone-400"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 font-black text-emerald-900 cursor-pointer">
              <input
                type="checkbox"
                checked={autoAmend}
                onChange={(e) => setAutoAmend(e.target.checked)}
              />
              <span>自動補報補繳免罰（只加計利息）</span>
            </label>

            <label className="inline-flex items-center gap-1.5 font-bold text-stone-700">
              <span>營業稅滯報/怠報對照：</span>
              <select
                value={bizTaxMode}
                onChange={(e) => setBizTaxMode(e.target.value)}
                className="rounded-lg border border-stone-300 px-2 py-1 font-bold"
              >
                <option value="none">不計</option>
                <option value="lateReturn">滯報金（30日內）</option>
                <option value="nonReturn">怠報金（逾30日）</option>
              </select>
            </label>
          </div>

          {calc.enforcementWarning && (
            <div className="rounded-xl border-2 border-rose-500 bg-rose-50 px-3 py-2 font-black text-rose-900 flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4 text-rose-700 shrink-0" />
              <span>繳納逾期已逾 30 日：依法將「移送強制執行」！</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="rounded-xl bg-[#fffaf0] border border-amber-900/15 p-2.5">
              <div className="text-[11px] font-bold text-stone-500">逾期天數</div>
              <div className="font-black text-amber-950">
                申報逾 {calc.filingLateDays} 日／繳納逾 {calc.payLateDays} 日
              </div>
            </div>
            <div className="rounded-xl bg-[#fffaf0] border border-amber-900/15 p-2.5">
              <div className="text-[11px] font-bold text-stone-500">
                滯納金（{(calc.surchargeRate * 100).toFixed(0)}%）
              </div>
              <div className="font-black text-rose-900">{fmtMoney(calc.surcharge)}</div>
            </div>
            <div className="rounded-xl bg-[#fffaf0] border border-amber-900/15 p-2.5">
              <div className="text-[11px] font-bold text-stone-500">
                {calc.isNationalTax ? `國稅滯納利息（${calc.interestDays} 日）` : '地方稅滯納利息'}
              </div>
              <div className="font-black text-rose-900">
                {calc.isNationalTax ? fmtMoney(calc.interest) : '不加計（0 元）'}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-stone-50 border border-stone-200 p-2.5 space-y-1 text-[11px] text-stone-700 leading-relaxed">
            <div className="font-black text-stone-900">額外成本參考合計：{fmtMoney(calc.totalExtra)}</div>
            <div>• {calc.filingPenaltyText}</div>
            {calc.bizText && <div>• {calc.bizText}</div>}
          </div>

          <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3 space-y-1 text-[11px] text-stone-700 leading-relaxed">
            <div className="font-black text-amber-950">白話分辨五種逾期名目：</div>
            <div><strong>滯納金</strong>：核定後「晚繳錢」加收（每逾 3 日 1%，最高 10%）。</div>
            <div><strong>滯報金</strong>：超過期限但仍在一定天數內「晚申報」的加徵。</div>
            <div><strong>怠報金</strong>：超過滯報期限仍「遲不申報」，稅局強制加徵（通常高於滯報金）。</div>
            <div><strong>罰鍰</strong>：違規漏報、未申報等行政處罰（常以漏稅額倍數計算）。</div>
            <div><strong>利息</strong>：國稅遲延繳納對時間價值的補償，按日依郵儲定存利率計算；<strong>{TAX_CONFIG.latePenalty.autoAmendNote}</strong></div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ResultBox({
  title,
  mainValue,
  formula,
  lawRef,
  note,
  effectiveLabel,
  taxType,
  taxAmount,
}) {
  return (
    <div className="space-y-3 min-w-0">
      <div className="rounded-2xl border-2 border-amber-900/20 bg-[#fffaf0] p-4 space-y-2.5 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/90 bg-amber-50 px-3 py-1.5 text-[11px] font-black text-amber-950">
          <span className="inline-flex items-center gap-1 leading-snug break-words">
            <Calendar className="h-3.5 w-3.5 text-amber-800 shrink-0" />
            <span>{effectiveLabel || TAX_CONFIG.effectiveYearLabel}</span>
          </span>
          <span className="text-amber-900 leading-snug break-words">法條：{lawRef}</span>
        </div>

        <div className="text-base sm:text-lg font-black text-amber-950 break-words">
          {title}：{mainValue}
        </div>

        <div className="rounded-xl bg-white border border-amber-900/10 p-3 text-xs text-stone-800 space-y-1 break-words min-w-0 max-w-full overflow-hidden">
          <div className="font-black text-amber-900">公式代入過程：</div>
          <div className="font-mono text-[11px] sm:text-xs leading-relaxed whitespace-pre-wrap break-all [overflow-wrap:anywhere] min-w-0 max-w-full">
            {formula}
          </div>
          {note && <div className="text-stone-600 pt-1">{note}</div>}
        </div>

        <div className="flex items-start gap-1.5 text-[11px] font-bold text-stone-600">
          <Info className="h-3.5 w-3.5 text-amber-800 shrink-0 mt-0.5" />
          <span>{TAX_CONFIG.disclaimer}</span>
        </div>
      </div>

      {taxType && typeof taxAmount === 'number' && (
        <LatePenaltyBlock taxType={taxType} taxAmount={taxAmount} />
      )}
    </div>
  );
}
