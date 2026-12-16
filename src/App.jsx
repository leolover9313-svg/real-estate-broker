import React from 'react';
import { BookOpen } from 'lucide-react';
import { PRACTICE_QUESTIONS } from '../../data/questions/index.js';
import { ESSAY_QUESTIONS } from '../../data/essayQuestions.js';
import { CORE_SUBJECTS, getDisplayArticleCount } from '../utils/lawLibrary.js';

export default function HallScene({
  normalizedLawLibrary,
  lawsGroupedBySubject,
  activeHallSubject,
  setActiveHallSubject,
  defaultLawId,
  syncStatus,
  wrongCount = 0,
  onOpenLawDirectly,
  onNavigateScene,
  onOpenDrawer,
  onGoToAppraisal,
}) {
  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-3xl border-2 border-amber-900/25 bg-gradient-to-br from-[#fff7e6] via-[#f9ead0] to-[#eed7b0] p-6 md:p-8 shadow-sm">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-900/20 bg-white/80 px-3 py-1 text-xs font-bold text-amber-900">
            <span>🏮 卡通私塾開課啦</span>
            <span>•</span>
            <span>已收錄：{normalizedLawLibrary.length} 部法典／編章</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-amber-950 leading-snug">
            歡迎來到青雲私塾，依專業科目挑典籍、再聽夫子開講
          </h1>
          <p className="text-sm text-stone-700 leading-relaxed">
            下方將各部法規歸納於四大「專業科目」底下，點選法規即可直達條文；每條法文皆依體例智慧標註項、款、目分段，並可請隔壁專業房仲夫子深度拆解公式與條文、推演情境與抽考真題。
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onOpenLawDirectly(defaultLawId)}
              className="rounded-2xl bg-amber-900 px-5 py-2.5 text-sm font-bold text-amber-50 shadow hover:bg-amber-950 transition"
            >
              📚 進入藏經書櫃
            </button>
            <button
              type="button"
              onClick={onOpenDrawer}
              className="rounded-2xl border-2 border-amber-900/30 bg-white px-5 py-2.5 text-sm font-bold text-amber-950 hover:bg-amber-50 transition"
            >
              ☰ 展開側拉式選單
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border-2 border-amber-900/20 bg-white p-5 md:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/10 pb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-amber-800" />
            <h2 className="text-base font-black text-amber-950">
              藏經書櫃．專業科目與法規典籍
            </h2>
          </div>
          <span className="text-xs font-bold text-stone-500">
            點選專業科目查看所屬法規，再點法規直接開讀
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {CORE_SUBJECTS.map((subj) => {
            const count = (lawsGroupedBySubject[subj] || []).length;
            const active = activeHallSubject === subj;
            return (
              <button
                key={subj}
                type="button"
                onClick={() => setActiveHallSubject(subj)}
                className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  active
                    ? 'bg-amber-900 text-amber-50 shadow-sm'
                    : 'bg-amber-50 text-amber-950 border border-amber-900/15 hover:bg-amber-100'
                }`}
              >
                {subj}（{count}）
              </button>
            );
          })}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(lawsGroupedBySubject[activeHallSubject] || []).map((law) => (
            <button
              key={law.id}
              type="button"
              onClick={() => onOpenLawDirectly(law.id)}
              className="group flex flex-col justify-between rounded-2xl border-2 border-amber-900/15 bg-[#fffcf5] p-4 text-left transition hover:-translate-y-0.5 hover:border-amber-700 hover:bg-amber-50/70 shadow-sm"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                    {activeHallSubject}
                  </span>
                  <span className="text-xs font-extrabold text-amber-800">
                    {getDisplayArticleCount(law)} 條
                  </span>
                </div>
                <div className="text-sm font-black text-stone-950 group-hover:text-amber-900">
                  {law.name}
                </div>
                <p className="line-clamp-2 text-xs text-stone-600 leading-relaxed">
                  {law.description}
                </p>
              </div>
              <div className="mt-3 text-xs font-extrabold text-amber-800">
                翻閱 {law.name} →
              </div>
            </button>
          ))}

          {activeHallSubject === '不動產估價概要' && (
            <button
              type="button"
              onClick={onGoToAppraisal}
              className="group flex flex-col justify-between rounded-2xl border-2 border-dashed border-amber-700/40 bg-amber-50/40 p-4 text-left transition hover:bg-amber-50"
            >
              <div className="space-y-1.5">
                <span className="rounded-md bg-amber-200/70 px-2 py-0.5 text-[11px] font-bold text-amber-950">
                  估價公式演練
                </span>
                <div className="text-sm font-black text-stone-950">
                  成本法、收益法、比較法與土地開發分析法試算
                </div>
                <p className="text-xs text-stone-600 leading-relaxed">
                  直接進入算盤帳房「估價公式」分頁，快速演練折舊率、資本化率與開發分析公式。
                </p>
              </div>
              <div className="mt-3 text-xs font-extrabold text-amber-900">
                前往估價試算 →
              </div>
            </button>
          )}
        </div>
      </section>

      <section className="space-y-3">
        {[
          {
            key: 'practice',
            badge: '演武場',
            title: `演武練功場（四大專業考科選擇題測驗 ＋ 100分制打分，已收錄 ${PRACTICE_QUESTIONS.length} 題）`,
            desc: '依專業考科、年份與題數出題，交卷立即百分配分並由 AI 夫子拆解錯題。',
            cta: '開始練功 →',
          },
          {
            key: 'essay',
            badge: '申論閣',
            title: `翰林申論閣（國家考試申論結構式詳解 ＋ 夫子獨立教學解析，已收錄 ${ESSAY_QUESTIONS.length} 題）`,
            desc: '依四大專業考科演練申論題，AI 以國考三段論法撰寫高分擬答，並在下方另設獨立教學解析區。',
            cta: '進入申論閣 →',
          },
          {
            key: 'wrongbook',
            badge: '試煉場',
            title: `雪恥試煉場（獨立錯題複習專區・目前累積 ${wrongCount} 題）`,
            desc: '集中重練歷次答錯考題，連對 3 次自動畢業移出；支援隨時呼出 AI 夫子追問。',
            cta: '前往雪恥 →',
          },
          {
            key: 'abacus',
            badge: '算盤房',
            title: '算盤帳房（六大稅費與估價公式）',
            desc: '涵蓋地價稅、土地增值稅、契稅、房地合一稅、房屋稅 2.0 與估價公式。',
            cta: '撥打算盤 →',
          },
          {
            key: 'notes',
            badge: '秘笈閣',
            title: '隨身秘笈（個人考前筆記 ＋ 隨問 AI 解答）',
            desc: `雲端狀態：${syncStatus}。隨時寫下易混淆法條口訣，並可一鍵提問呼出 AI 夫子解答。`,
            cta: '打開秘笈 →',
          },
        ].map((bar) => (
          <div
            key={bar.key}
            onClick={() => onNavigateScene(bar.key)}
            className="cursor-pointer rounded-2xl border-2 border-amber-900/20 bg-gradient-to-r from-[#fff8ea] to-[#f7e7c8] px-5 py-4 shadow-sm transition hover:border-amber-700/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-white/90 border border-amber-900/15 px-2.5 py-0.5 text-xs font-extrabold text-amber-900">
                  {bar.badge}
                </span>
                <h3 className="text-sm md:text-base font-black text-amber-950">
                  {bar.title}
                </h3>
              </div>
              <p className="text-xs text-stone-700 leading-relaxed">{bar.desc}</p>
            </div>
            <span className="shrink-0 self-start sm:self-center rounded-xl bg-amber-900 px-4 py-2 text-xs font-bold text-amber-50">
              {bar.cta}
            </span>
          </div>
        ))}
      </section>
    </div>
  );
}
