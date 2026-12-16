import React, { useMemo, useState, useEffect } from 'react';
import {
  ExternalLink,
  Search,
  Sparkles,
  CheckCircle2,
  RefreshCw,
  BookmarkPlus,
  Check,
  GraduationCap,
} from 'lucide-react';
import {
  getDisplayArticleCount,
  parseSmartLawBlocks,
  isCorrectOption,
} from '../utils/lawLibrary.js';
import { askMasterGemini } from '../../services/geminiService.js';

export default function LibraryScene({
  normalizedLawLibrary,
  defaultLaw,
  selectedLawId,
  setSelectedLawId,
  selectedChapter,
  setSelectedChapter,
  searchTerm,
  setSearchTerm,
  activeArticleNum,
  setActiveArticleNum,
  aiCache,
  aiLoadingKey,
  aiError,
  setAiError,
  drawnQuizByKey,
  setDrawnQuizByKey,
  drawnAnswerByKey,
  setDrawnAnswerByKey,
  onAskMaster,
  onRedrawInstantQuiz,
  onQuickSaveNote,
  onRecordWrongQuestion,
}) {
  const [savedNoticeKey, setSavedNoticeKey] = useState('');
  const [quizAiExplainByKey, setQuizAiExplainByKey] = useState({});
  const [quizAiLoadingKey, setQuizAiLoadingKey] = useState('');

  const currentLaw =
    normalizedLawLibrary.find((l) => l.id === selectedLawId) || defaultLaw;

  const chapters = useMemo(() => {
    const set = new Set(currentLaw.articles.map((a) => a.chapter).filter(Boolean));
    return ['全部', ...Array.from(set)];
  }, [currentLaw]);

  const filteredArticles = useMemo(() => {
    return currentLaw.articles.filter((art) => {
      const matchChapter = selectedChapter === '全部' || art.chapter === selectedChapter;
      const q = searchTerm.trim();
      const matchSearch =
        !q ||
        (art.num && art.num.includes(q)) ||
        (art.text && art.text.includes(q)) ||
        (art.chapter && art.chapter.includes(q));
      return matchChapter && matchSearch;
    });
  }, [currentLaw, selectedChapter, searchTerm]);

  const activeArticle = useMemo(() => {
    return (
      currentLaw.articles.find((a) => a.num === activeArticleNum) ||
      filteredArticles[0] ||
      currentLaw.articles[0]
    );
  }, [currentLaw, activeArticleNum, filteredArticles]);

  const smartArticleBlocks = useMemo(() => {
    return parseSmartLawBlocks(activeArticle?.text);
  }, [activeArticle]);

  const currentCacheKey = activeArticle ? `${currentLaw.id}_${activeArticle.num}` : '';
  const currentAiResult = currentCacheKey ? aiCache[currentCacheKey] : null;
  const isCurrentLoading = aiLoadingKey === currentCacheKey;
  const activeDrawnQuiz = currentCacheKey ? drawnQuizByKey[currentCacheKey] : null;
  const chosenDrawnIdx = currentCacheKey ? drawnAnswerByKey[currentCacheKey] : undefined;
  const currentQuizAi = currentCacheKey ? quizAiExplainByKey[currentCacheKey] : null;
  const isQuizAiLoading = quizAiLoadingKey === currentCacheKey;

  useEffect(() => {
    setSavedNoticeKey('');
  }, [currentCacheKey]);

  const handleInstantBookmark = async () => {
    if (!activeDrawnQuiz || !activeArticle) return;
    const pickedOpt =
      chosenDrawnIdx !== undefined ? activeDrawnQuiz.options[chosenDrawnIdx] : '尚未作答';
    const snippet = [
      `【${currentLaw.name}・${activeArticle.num}｜${activeDrawnQuiz.year} 抽考摘錄】`,
      `題目：${activeDrawnQuiz.question}`,
      `作答紀錄：${pickedOpt}`,
      `考點解析：${activeDrawnQuiz.explanation}`,
    ].join('\n');

    await onQuickSaveNote(snippet, {
      title: `${currentLaw.name} ${activeArticle.num} 抽考筆記`,
      subject: activeDrawnQuiz.subject || currentLaw.category,
    });
    setSavedNoticeKey(currentCacheKey);
  };

  const handlePickDrawnOption = async (idx) => {
    if (!activeDrawnQuiz || !currentCacheKey) return;
    setDrawnAnswerByKey((prev) => ({
      ...prev,
      [currentCacheKey]: idx,
    }));

    const correct = isCorrectOption(activeDrawnQuiz, idx);
    if (correct) return;

    if (typeof onRecordWrongQuestion === 'function') {
      await onRecordWrongQuestion(activeDrawnQuiz.id);
    }

    const qKey = `${currentCacheKey}_${activeDrawnQuiz.id}`;
    if (quizAiExplainByKey[qKey]) return;

    setQuizAiLoadingKey(qKey);
    try {
      const wrongOptText = activeDrawnQuiz.options[idx] || '';
      const rightOptText =
        activeDrawnQuiz.options[activeDrawnQuiz.answerIndex] || '';
      const aiRes = await askMasterGemini({
        lawName: `${activeDrawnQuiz.lawName}（${activeDrawnQuiz.year} 錯題教學）`,
        articleNum: activeDrawnQuiz.articleKey || activeArticle?.num || '',
        articleText: [
          `題目：${activeDrawnQuiz.question}`,
          `考生誤選：${wrongOptText}`,
          `標準答案：${rightOptText}`,
          `基礎解析：${activeDrawnQuiz.explanation}`,
        ].join('\n'),
      });
      setQuizAiExplainByKey((prev) => ({
        ...prev,
        [currentCacheKey]: { questionId: activeDrawnQuiz.id, data: aiRes },
      }));
    } catch (err) {
      setQuizAiExplainByKey((prev) => ({
        ...prev,
        [currentCacheKey]: {
          questionId: activeDrawnQuiz.id,
          error: err?.message || 'AI 錯題教學暫時無法連線，請稍後再試。',
        },
      }));
    } finally {
      setQuizAiLoadingKey('');
    }
  };

  const matchedQuizAi =
    currentQuizAi && activeDrawnQuiz && currentQuizAi.questionId === activeDrawnQuiz.id
      ? currentQuizAi
      : null;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <aside className="lg:col-span-5 space-y-4">
        <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-4 shadow-sm space-y-3">
          <label className="block text-xs font-extrabold text-amber-950">
            選擇法典／編章
          </label>
          <select
            value={currentLaw.id}
            onChange={(e) => {
              const nextId = e.target.value;
              const nextLaw =
                normalizedLawLibrary.find((l) => l.id === nextId) || defaultLaw;
              setSelectedLawId(nextLaw.id);
              setSelectedChapter('全部');
              setSearchTerm('');
              setActiveArticleNum(nextLaw.articles[0]?.num || '');
              setAiError('');
            }}
            className="w-full rounded-xl border border-amber-900/25 bg-amber-50/60 px-3 py-2 text-xs font-bold text-amber-950 focus:border-amber-700 focus:bg-white focus:outline-none"
          >
            {normalizedLawLibrary.map((law) => (
              <option key={law.id} value={law.id}>
                {law.name}（{getDisplayArticleCount(law)} 條）
              </option>
            ))}
          </select>

          <div className="flex items-center justify-between">
            <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
              {currentLaw.category}
            </span>
            <a
              href={currentLaw.mojUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:underline"
            >
              全國法規資料庫
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <h2 className="text-lg font-black text-stone-900">{currentLaw.name}</h2>
          <p className="text-xs text-stone-600 leading-relaxed">{currentLaw.description}</p>

          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="搜尋條號或關鍵字..."
              className="w-full rounded-xl border border-stone-300 bg-stone-50 py-2 pl-9 pr-3 text-xs focus:border-amber-700 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
            {chapters.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setSelectedChapter(ch)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  selectedChapter === ch
                    ? 'bg-amber-800 text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                {ch}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[460px] overflow-y-auto rounded-2xl border-2 border-amber-900/15 bg-white p-2 shadow-sm space-y-1">
          {filteredArticles.map((art, idx) => {
            const isSelected = activeArticle?.num === art.num;
            return (
              <button
                key={`${art.num}-${idx}`}
                type="button"
                onClick={() => {
                  setActiveArticleNum(art.num);
                  setAiError('');
                }}
                className={`w-full rounded-xl px-3 py-2 text-left text-xs transition ${
                  isSelected
                    ? 'bg-amber-800 text-white font-bold'
                    : 'hover:bg-amber-50 text-stone-800'
                }`}
              >
                <div className="font-bold">{art.num}</div>
                <div
                  className={`line-clamp-1 text-[11px] ${
                    isSelected ? 'text-amber-100' : 'text-stone-500'
                  }`}
                >
                  {art.text}
                </div>
              </button>
            );
          })}
          {filteredArticles.length === 0 && (
            <div className="p-6 text-center text-xs text-stone-500">
              找不到符合條件的法條，請換個關鍵字或切回「全部」。
            </div>
          )}
        </div>
      </aside>

      <section className="lg:col-span-7 space-y-4">
        {activeArticle ? (
          <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
              <div>
                <span className="text-xs font-bold text-amber-800">
                  {currentLaw.name}・{activeArticle.chapter}
                </span>
                <h3 className="text-xl font-black text-stone-950">{activeArticle.num}</h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {currentAiResult && (
                  <button
                    type="button"
                    onClick={() => onAskMaster(currentLaw, activeArticle, true)}
                    disabled={isCurrentLoading}
                    className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    重新請 AI 生成
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onAskMaster(currentLaw, activeArticle, false)}
                  disabled={isCurrentLoading}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-800 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-900 disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {isCurrentLoading
                    ? 'AI 夫子深度拆解中...'
                    : currentAiResult
                    ? '抽考一題真題'
                    : '請夫子白話解說與情境'}
                </button>
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-stone-200/80 bg-stone-50/60 p-4">
              {smartArticleBlocks.map((blk, bIdx) => {
                if (blk.type === 'subItem') {
                  return (
                    <div
                      key={bIdx}
                      className="pl-7 text-xs leading-relaxed text-stone-700"
                    >
                      {blk.content}
                    </div>
                  );
                }
                if (blk.type === 'subClause') {
                  return (
                    <div
                      key={bIdx}
                      className="pl-3.5 text-sm font-medium leading-relaxed text-stone-800"
                    >
                      {blk.content}
                    </div>
                  );
                }
                return (
                  <div
                    key={bIdx}
                    className="text-sm leading-relaxed text-stone-900"
                  >
                    {blk.label && (
                      <span className="mr-1.5 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-extrabold text-amber-950">
                        {blk.label}
                      </span>
                    )}
                    <span>{blk.content}</span>
                  </div>
                );
              })}
            </div>

            {aiError && (
              <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-semibold text-rose-900">
                {aiError}
              </div>
            )}

            {(currentAiResult || activeDrawnQuiz) && (
              <div className="space-y-4 rounded-2xl border-2 border-amber-900/20 bg-[#fffaf0] p-4">
                {currentAiResult?.plainSegments?.length > 0 && (
                  <div className="rounded-xl bg-white p-4 border border-amber-200 space-y-3">
                    <div className="flex items-center justify-between border-b border-amber-100 pb-2">
                      <span className="text-xs font-black text-amber-950">
                        🏡 接地氣白話拆解（隔壁專業房仲／經紀人開講）
                      </span>
                      <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                        Gemini AI 深度解析
                      </span>
                    </div>

                    <div className="space-y-3">
                      {currentAiResult.plainSegments.map((seg, sIdx) => (
                        <div
                          key={sIdx}
                          className="rounded-xl border border-stone-200/80 bg-stone-50/70 p-3 space-y-1.5"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-md border px-2 py-0.5 text-[11px] font-extrabold ${seg.badgeClass}`}
                            >
                              {seg.badge}
                            </span>
                            <span className="text-xs font-black text-indigo-900">
                              【{seg.title}】
                            </span>
                          </div>
                          <div className="space-y-1.5">
                            {seg.paragraphs.map((para, pIdx) => (
                              <p
                                key={pIdx}
                                className="text-xs leading-relaxed text-stone-800"
                              >
                                {para}
                              </p>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(currentAiResult?.practicalParagraphs?.length > 0 ||
                  currentAiResult?.simulatedParagraphs?.length > 0) && (
                  <div className="rounded-xl bg-white p-4 border border-emerald-200 space-y-3">
                    <div className="flex items-center justify-between border-b border-emerald-100 pb-2">
                      <span className="text-xs font-black text-emerald-950">
                        🎬 情境模擬教學（實務面 × 模擬情境面）
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
                        雙向推演
                      </span>
                    </div>

                    <div className="space-y-3">
                      {currentAiResult.practicalParagraphs?.length > 0 && (
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 space-y-1.5">
                          <div className="text-xs font-black text-emerald-900">
                            📌 實務面：遇到法條問題現場怎麼解？
                          </div>
                          <div className="space-y-1.5">
                            {currentAiResult.practicalParagraphs.map((para, pIdx) => (
                              <p
                                key={pIdx}
                                className="text-xs leading-relaxed text-stone-800"
                              >
                                {para}
                              </p>
                            ))}
                          </div>
                        </div>
                      )}

                      {currentAiResult.simulatedParagraphs?.length > 0 && (
                        <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3 space-y-1.5">
                          <div className="text-xs font-black text-rose-900">
                            🎭 模擬情境面：案例故事拆題與解題推演
                          </div>
                          <div className="space-y-1.5">
                            {currentAiResult.simulatedParagraphs.map((para, pIdx) => (
                              <p
                                key={pIdx}
                                className="text-xs leading-relaxed text-stone-800"
                              >
                                {para}
                              </p>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeDrawnQuiz && (
                  <div className="rounded-xl bg-indigo-50/70 p-4 border border-indigo-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs font-black text-indigo-950">
                        <CheckCircle2 className="h-4 w-4 text-indigo-700" />
                        <span>
                          即時考古題演練（{activeDrawnQuiz.lawName}・
                          {activeDrawnQuiz.articleKey} • {activeDrawnQuiz.year}）
                        </span>
                        <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-indigo-800 border border-indigo-200">
                          歷屆真題抽考
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleInstantBookmark}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-400 bg-amber-50 px-2.5 py-1 text-[11px] font-extrabold text-amber-950 hover:bg-amber-100 transition cursor-pointer"
                        >
                          {savedNoticeKey === currentCacheKey ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-700" />
                              已收錄書笈
                            </>
                          ) : (
                            <>
                              <BookmarkPlus className="h-3 w-3" />
                              收錄書笈
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onRedrawInstantQuiz(currentCacheKey, currentLaw, activeArticle)
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-300 bg-white px-2.5 py-1 text-[11px] font-extrabold text-indigo-900 hover:bg-indigo-100 transition cursor-pointer"
                        >
                          <RefreshCw className="h-3 w-3" />
                          換一題抽考
                        </button>
                      </div>
                    </div>

                    <p className="text-xs font-extrabold text-stone-900 leading-relaxed">
                      {activeDrawnQuiz.question}
                    </p>

                    <div className="grid gap-1.5">
                      {activeDrawnQuiz.options.map((opt, idx) => {
                        const picked = chosenDrawnIdx === idx;
                        const isCorrect = isCorrectOption(activeDrawnQuiz, idx);
                        let cls =
                          'border-indigo-200 bg-white text-stone-800 hover:bg-indigo-50/70';
                        if (chosenDrawnIdx !== undefined) {
                          if (isCorrect) {
                            cls =
                              'border-emerald-500 bg-emerald-50 text-emerald-950 font-bold';
                          } else if (picked) {
                            cls = 'border-rose-400 bg-rose-50 text-rose-900';
                          }
                        }
                        return (
                          <button
                            type="button"
                            key={idx}
                            onClick={() => handlePickDrawnOption(idx)}
                            className={`rounded-lg border px-3 py-2 text-left text-xs transition ${cls}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {chosenDrawnIdx !== undefined && (
                      <div className="space-y-2.5">
                        <div className="rounded-lg bg-white p-3 text-xs leading-relaxed text-stone-800 border border-indigo-200 space-y-1">
                          <span className="font-black text-indigo-950">💡 考點解析：</span>
                          <span>{activeDrawnQuiz.explanation}</span>
                        </div>

                        {!isCorrectOption(activeDrawnQuiz, chosenDrawnIdx) && (
                          <div className="rounded-xl border-2 border-rose-300 bg-rose-50/80 p-3.5 space-y-2">
                            <div className="flex items-center gap-1.5 text-xs font-black text-rose-950">
                              <GraduationCap className="h-4 w-4 text-rose-700" />
                              <span>答錯了！已納入錯題本並啟動 AI 錯題教學</span>
                            </div>

                            {isQuizAiLoading && (
                              <div className="text-xs font-bold text-rose-800">
                                AI 夫子正在為你拆解這題陷阱與法條關鍵...
                              </div>
                            )}

                            {matchedQuizAi?.error && (
                              <div className="text-xs font-semibold text-rose-900">
                                {matchedQuizAi.error}
                              </div>
                            )}

                            {matchedQuizAi?.data?.plainSegments?.length > 0 && (
                              <div className="space-y-2 rounded-lg bg-white p-3 border border-rose-200">
                                {matchedQuizAi.data.plainSegments.map((seg, sIdx) => (
                                  <div key={sIdx} className="space-y-1">
                                    <div className="text-xs font-black text-rose-950">
                                      【{seg.title}】
                                    </div>
                                    {seg.paragraphs.map((p, pIdx) => (
                                      <p
                                        key={pIdx}
                                        className="text-xs leading-relaxed text-stone-800"
                                      >
                                        {p}
                                      </p>
                                    ))}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : null}
      </section>
    </div>
  );
}
