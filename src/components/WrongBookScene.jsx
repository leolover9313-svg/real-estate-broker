import React, { useMemo, useState } from 'react';
import {
  Flame,
  GraduationCap,
  CheckCircle2,
  XCircle,
  Sparkles,
  Send,
  RotateCcw,
  BookmarkPlus,
} from 'lucide-react';
import { PRACTICE_QUESTIONS } from '../../data/questions/index.js';
import { CORE_SUBJECTS, isCorrectOption } from '../utils/lawLibrary.js';
import { askMasterGemini } from '../../services/geminiService.js';

export default function WrongBookScene({
  wrongRecords,
  onSelectOption,
  onRemoveWrongQuestion,
  onQuickSaveNote,
}) {
  const [filterSubject, setFilterSubject] = useState('全部考科');
  const [roundAnswers, setRoundAnswers] = useState({});
  const [roundSeed, setRoundSeed] = useState(0);

  const [aiExplainMap, setAiExplainMap] = useState({});
  const [aiLoadingId, setAiLoadingId] = useState('');

  const [askQuestionId, setAskQuestionId] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [customAnswerMap, setCustomAnswerMap] = useState({});
  const [customLoadingId, setCustomLoadingId] = useState('');

  const allWrongItems = useMemo(() => {
    const map = wrongRecords || {};
    const qMap = new Map(PRACTICE_QUESTIONS.map((q) => [q.id, q]));
    return Object.entries(map).map(([id, rec]) => ({
      id,
      streak: Number(rec?.streak) || 0,
      question: qMap.get(id) || null,
    }));
  }, [wrongRecords]);

  const visibleItems = useMemo(() => {
    if (filterSubject === '全部考科') return allWrongItems;
    return allWrongItems.filter((item) => item.question?.subject === filterSubject);
  }, [allWrongItems, filterSubject]);

  const handleResetAllAnswers = () => {
    setRoundAnswers({});
    setRoundSeed((s) => s + 1);
  };

  const handleAnswerWrongItem = async (item, optIdx) => {
    if (!item?.question) return;
    setRoundAnswers((prev) => ({ ...prev, [item.id]: optIdx }));
    if (typeof onSelectOption === 'function') {
      await onSelectOption(item.question, optIdx);
    }
  };

  const handleExplainWrongItem = async (item, forceRetry = false) => {
    const q = item?.question;
    if (!q) return;
    if (aiExplainMap[item.id]?.data && !forceRetry) return;

    setAiLoadingId(item.id);
    try {
      const pickedIdx = roundAnswers[item.id];
      const pickedText =
        pickedIdx !== undefined && q.options[pickedIdx] ? q.options[pickedIdx] : '尚未重作';
      const rightText = q.options[q.answerIndex] || '';

      const res = await askMasterGemini({
        lawName: `${q.lawName}（${q.year} ${q.subject} 錯題精解）`,
        articleNum: q.articleKey || '',
        articleText: [
          `題目：${q.question}`,
          `選項列表：\n${q.options.join('\n')}`,
          `本次作答：${pickedText}`,
          `正確答案：${rightText}`,
          `基礎解析：${q.explanation}`,
        ].join('\n'),
      });
      setAiExplainMap((prev) => ({ ...prev, [item.id]: { data: res } }));
    } catch (err) {
      setAiExplainMap((prev) => ({
        ...prev,
        [item.id]: { error: err?.message || 'AI 夫子暫時無法連線，請稍後再試' },
      }));
    } finally {
      setAiLoadingId('');
    }
  };

  const handleAskCustomAboutQuestion = async (e, item) => {
    e.preventDefault();
    const q = item?.question;
    const text = customPrompt.trim();
    if (!q || !text) return;

    setCustomLoadingId(item.id);
    try {
      const rightText = q.options[q.answerIndex] || '';
      const res = await askMasterGemini({
        lawName: `${q.lawName}・${q.articleKey}（錯題追問）`,
        articleNum: q.year || '',
        articleText: [
          `考題內容：${q.question}`,
          `選項：\n${q.options.join('\n')}`,
          `標準答案：${rightText}`,
          `考生針對本題的提問：${text}`,
        ].join('\n'),
      });
      setCustomAnswerMap((prev) => ({
        ...prev,
        [item.id]: { question: text, data: res },
      }));
      setCustomPrompt('');
    } catch (err) {
      setCustomAnswerMap((prev) => ({
        ...prev,
        [item.id]: {
          question: text,
          error: err?.message || 'AI 夫子暫時無法回應，請稍後再試',
        },
      }));
    } finally {
      setCustomLoadingId('');
    }
  };

  const handleSaveToSecretBook = async (q) => {
    if (!q || typeof onQuickSaveNote !== 'function') return;
    const rightText = q.options[q.answerIndex] || '';
    const snippet = [
      `【雪恥錯題摘錄｜${q.year} ${q.subject}｜${q.lawName} ${q.articleKey}】`,
      `題目：${q.question}`,
      `正解：${rightText}`,
      `解析：${q.explanation}`,
    ].join('\n');
    await onQuickSaveNote(snippet, { subject: q.subject });
    alert('已收錄至「隨身秘笈」！');
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border-2 border-orange-900/20 bg-white p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-orange-100 pb-3">
          <div className="flex items-start sm:items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-stone-950">
                  雪恥試煉場．專屬錯題複習
                </h2>
                <span className="rounded-full bg-orange-100 border border-orange-300 px-2.5 py-0.5 text-xs font-extrabold text-orange-900">
                  待雪恥錯題：{allWrongItems.length} 題
                </span>
              </div>
              <p className="text-xs text-stone-600 mt-0.5">
                針對答錯題目反覆重練，每題連續答對 3 次即自動畢業移出錯題本；隨時可呼出 AI 夫子追問細節
              </p>
            </div>
          </div>

          {visibleItems.length > 0 && (
            <button
              type="button"
              onClick={handleResetAllAnswers}
              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-900/25 bg-amber-50 px-3.5 py-1.5 text-xs font-extrabold text-amber-950 hover:bg-amber-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              清空本輪作答重練
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['全部考科', ...CORE_SUBJECTS].map((subj) => {
            const count =
              subj === '全部考科'
                ? allWrongItems.length
                : allWrongItems.filter((it) => it.question?.subject === subj).length;
            const active = filterSubject === subj;
            return (
              <button
                key={subj}
                type="button"
                onClick={() => {
                  setFilterSubject(subj);
                  setRoundAnswers({});
                }}
                className={`min-h-[34px] rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-orange-700 text-white shadow-sm'
                    : 'bg-orange-50/70 text-stone-800 border border-orange-200/70 hover:bg-orange-100'
                }`}
              >
                {subj}（{count}）
              </button>
            );
          })}
        </div>
      </div>

      {visibleItems.length === 0 ? (
        <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-10 text-center space-y-2 shadow-sm">
          <div className="text-base font-black text-amber-950">
            🎉 此分類目前沒有待複習錯題！
          </div>
          <p className="text-xs text-stone-600">
            在「藏經書櫃」抽考或「演武練功場」測驗答錯的題目，都會自動收入此處供你集中雪恥。
          </p>
        </div>
      ) : (
        visibleItems.map((item, idx) => {
          const { id, streak, question: q } = item;
          const chosen = roundAnswers[id];
          const aiState = aiExplainMap[id];
          const customState = customAnswerMap[id];
          const isAskingThis = askQuestionId === id;

          if (!q) {
            return (
              <div
                key={id}
                className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4 text-xs"
              >
                <span>錯題編號：{id}（連對進度：{streak} / 3）</span>
                <button
                  type="button"
                  onClick={() => onRemoveWrongQuestion(id)}
                  className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-bold text-stone-700 hover:bg-rose-50"
                >
                  移除
                </button>
              </div>
            );
          }

          return (
            <div
              key={`${id}-seed${roundSeed}`}
              className="rounded-2xl border-2 border-orange-900/15 bg-white p-4 sm:p-5 shadow-sm space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <span className="text-amber-900">
                  錯題 #{idx + 1} • {q.year} • {q.subject}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md bg-orange-100 border border-orange-300 px-2 py-0.5 text-[11px] font-extrabold text-orange-950">
                    連對畢業進度：{streak} / 3
                  </span>
                  <span className="rounded-md bg-amber-100 px-2 py-0.5 text-amber-950">
                    {q.lawName}・{q.articleKey}
                  </span>
                </div>
              </div>

              <h3 className="text-sm font-extrabold text-stone-900 leading-relaxed">
                {q.question}
              </h3>

              <div className="grid gap-2 grid-cols-1 sm:grid-cols-2">
                {q.options.map((opt, optIdx) => {
                  const isPicked = chosen === optIdx;
                  const isRight = isCorrectOption(q, optIdx);
                  let style =
                    'border-stone-200 bg-stone-50 text-stone-800 hover:bg-amber-50';
                  if (chosen !== undefined) {
                    if (isRight) {
                      style = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold';
                    } else if (isPicked) {
                      style = 'border-rose-400 bg-rose-50 text-rose-900';
                    }
                  }
                  return (
                    <button
                      type="button"
                      key={optIdx}
                      onClick={() => handleAnswerWrongItem(item, optIdx)}
                      className={`min-h-[44px] rounded-xl border px-3.5 py-2.5 text-left text-xs leading-relaxed transition ${style}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {chosen !== undefined && (
                <div className="rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-stone-700 space-y-1">
                  <div className="flex items-center gap-1 font-bold text-amber-950">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                    <span>
                      {isCorrectOption(q, chosen)
                        ? `答對了！連對進度推進至 ${Math.min(3, streak + 1)} / 3`
                        : '這題又踩坑了，連對進度歸零重算！'}
                    </span>
                  </div>
                  <div>{q.explanation}</div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => handleExplainWrongItem(item, Boolean(aiState?.error))}
                  disabled={aiLoadingId === id}
                  className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-amber-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-900 disabled:opacity-50"
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  {aiLoadingId === id ? 'AI 夫子解析中...' : '呼出 AI 夫子精解'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAskQuestionId(isAskingThis ? '' : id);
                    setCustomPrompt('');
                  }}
                  className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-indigo-300 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-950 hover:bg-indigo-100"
                >
                  <Sparkles className="h-3.5 w-3.5 text-indigo-700" />
                  {isAskingThis ? '收起提問框' : '針對此題問 AI'}
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveToSecretBook(q)}
                  className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-950 hover:bg-amber-100"
                >
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  收錄隨身秘笈
                </button>

                <button
                  type="button"
                  onClick={() => onRemoveWrongQuestion(id)}
                  className="ml-auto min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-600 hover:bg-rose-50 hover:text-rose-800"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  移出錯題本
                </button>
              </div>

              {isAskingThis && (
                <form
                  onSubmit={(e) => handleAskCustomAboutQuestion(e, item)}
                  className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 space-y-2"
                >
                  <div className="text-xs font-extrabold text-indigo-950">
                    向 AI 夫子追問這題（例如：為什麼選項 B 不對？這條跟土地法第34-1條差在哪？）
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={customPrompt}
                      onChange={(e) => setCustomPrompt(e.target.value)}
                      placeholder="輸入你的疑問..."
                      className="min-h-[38px] flex-1 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={customLoadingId === id || !customPrompt.trim()}
                      className="min-h-[38px] inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-indigo-800 disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {customLoadingId === id ? '思考中...' : '送出提問'}
                    </button>
                  </div>
                </form>
              )}

              {aiState?.error && (
                <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-semibold text-rose-900">
                  {aiState.error}
                </div>
              )}

              {aiState?.data?.plainSegments?.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-[#fffaf0] p-3.5 space-y-2">
                  <div className="text-xs font-black text-amber-950">
                    🏡 AI 夫子錯題深度解析
                  </div>
                  {aiState.data.plainSegments.map((seg, sIdx) => (
                    <div key={sIdx} className="space-y-1">
                      <div className="text-xs font-black text-indigo-950">【{seg.title}】</div>
                      {seg.paragraphs.map((p, pIdx) => (
                        <p key={pIdx} className="text-xs leading-relaxed text-stone-800">
                          {p}
                        </p>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              {customState?.error && (
                <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-semibold text-rose-900">
                  {customState.error}
                </div>
              )}

              {customState?.data?.plainSegments?.length > 0 && (
                <div className="rounded-xl border border-indigo-200 bg-white p-3.5 space-y-2">
                  <div className="text-xs font-black text-indigo-950">
                    💬 針對「{customState.question}」的 AI 解答：
                  </div>
                  {customState.data.plainSegments.map((seg, sIdx) => (
                    <div key={sIdx} className="space-y-1">
                      {seg.paragraphs.map((p, pIdx) => (
                        <p key={pIdx} className="text-xs leading-relaxed text-stone-800">
                          {p}
                        </p>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
