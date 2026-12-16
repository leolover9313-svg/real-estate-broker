import React, { useMemo, useState, useEffect } from 'react';
import {
  Shuffle,
  Trophy,
  RotateCcw,
  GraduationCap,
  CheckCircle2,
  Flame,
  RefreshCw,
} from 'lucide-react';
import { PRACTICE_QUESTIONS } from '../../data/questions/index.js';
import { CORE_SUBJECTS, isCorrectOption } from '../utils/lawLibrary.js';
import { askMasterGemini } from '../../services/geminiService.js';

const QUESTION_COUNTS = [10, 25, 50];

function getFlamboyantVerdict(score) {
  if (score === 100) {
    return {
      badge: '👑 狀元及第．神機妙算百戰百勝',
      headline: `滿分 ${score} 分！！太狂了吧！考場題庫在你眼底根本透明如玻璃！`,
      sub: '這份精準度拿去考場直接橫著走，隔壁考生看你算題都會起立鼓掌！',
      tone: 'from-amber-200 via-yellow-100 to-orange-200 border-amber-500 text-amber-950',
    };
  }
  if (score >= 80) {
    return {
      badge: '🔥 榜眼之姿．功力大增氣勢如虹',
      headline: `狂拿 ${score} 分！！實力已經穩穩踩在錄取線上方狂飆啦！`,
      sub: '只差最後幾塊拼圖就能封神，把錯題交給 AI 夫子開光，下次直接衝破 95+！',
      tone: 'from-emerald-100 via-teal-50 to-amber-100 border-emerald-500 text-emerald-950',
    };
  }
  if (score >= 60) {
    return {
      badge: '⚔️ 俠客過關．穩紮穩打漸入佳境',
      headline: `拿下 ${score} 分！！及格過關，練功房的內力正在高速灌注中！`,
      sub: '考場最愛考的就是這幾個盲點，看一眼下方 AI 夫子教學，立刻把分數往上焊死！',
      tone: 'from-sky-100 via-indigo-50 to-amber-100 border-indigo-400 text-indigo-950',
    };
  }
  return {
    badge: '💥 閉關破繭．越挫越勇逆轉勝預備',
    headline: `本次 ${score} 分！！恭喜提前把地雷踩爆，考場上就不會再踩到啦！`,
    sub: '每一次失手都是考前最賺的投資，讓 AI 夫子把這幾題拆得稀巴爛，下一回合直接翻盤！',
    tone: 'from-rose-100 via-orange-50 to-amber-100 border-rose-400 text-rose-950',
  };
}

function pickRandomIds(subj, yr, limit, wrongOnly, wrongMap) {
  const safeSubj = CORE_SUBJECTS.includes(subj) ? subj : CORE_SUBJECTS[0];
  let pool = PRACTICE_QUESTIONS.filter((q) => q.subject === safeSubj);
  if (yr && yr !== '全部年份') {
    pool = pool.filter((q) => q.year === yr);
  }
  if (wrongOnly) {
    pool = pool.filter((q) => Boolean(wrongMap && wrongMap[q.id]));
  }
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, limit).map((q) => q.id);
}

export default function PracticeScene({
  selectedSubject,
  setSelectedSubject,
  onlyWrongMode,
  setOnlyWrongMode,
  onClearAnswers,
  wrongRecords,
  onSelectOption,
}) {
  const [selectedYear, setSelectedYear] = useState('全部年份');
  const [questionLimit, setQuestionLimit] = useState(10);
  const [sessionIds, setSessionIds] = useState([]);
  const [sessionSeed, setSessionSeed] = useState(0);
  const [roundAnswers, setRoundAnswers] = useState({});
  const [scoreResult, setScoreResult] = useState(null);
  const [wrongAiMap, setWrongAiMap] = useState({});
  const [wrongAiLoadingId, setWrongAiLoadingId] = useState('');

  const effectiveSubject = CORE_SUBJECTS.includes(selectedSubject)
    ? selectedSubject
    : CORE_SUBJECTS[0];

  const subjectQuestions = useMemo(() => {
    return PRACTICE_QUESTIONS.filter((q) => q.subject === effectiveSubject);
  }, [effectiveSubject]);

  const availableYears = useMemo(() => {
    const years = Array.from(
      new Set(subjectQuestions.map((q) => q.year).filter(Boolean))
    );
    years.sort((a, b) => {
      const na = parseInt(String(a).replace(/\D/g, ''), 10) || 0;
      const nb = parseInt(String(b).replace(/\D/g, ''), 10) || 0;
      return nb - na;
    });
    return ['全部年份', ...years];
  }, [subjectQuestions]);

  const totalWrongAllSubjects = useMemo(() => {
    return Object.keys(wrongRecords || {}).length;
  }, [wrongRecords]);

  useEffect(() => {
    const nextIds = pickRandomIds(
      effectiveSubject,
      selectedYear,
      questionLimit,
      onlyWrongMode,
      wrongRecords
    );
    setSessionIds(nextIds);
    setRoundAnswers({});
    setScoreResult(null);
    setWrongAiMap({});
    setSessionSeed((s) => s + 1);
    if (typeof onClearAnswers === 'function') {
      onClearAnswers();
    }
  }, [effectiveSubject, selectedYear, questionLimit, onlyWrongMode]);

  const activeQuestions = useMemo(() => {
    const qMap = new Map(PRACTICE_QUESTIONS.map((q) => [q.id, q]));
    return sessionIds.map((id) => qMap.get(id)).filter(Boolean);
  }, [sessionIds]);

  const subjectWrongCount = useMemo(() => {
    return PRACTICE_QUESTIONS.filter(
      (q) => q.subject === effectiveSubject && Boolean(wrongRecords && wrongRecords[q.id])
    ).length;
  }, [effectiveSubject, wrongRecords]);

  const handleReshuffleSubject = () => {
    const nextIds = pickRandomIds(
      effectiveSubject,
      selectedYear,
      questionLimit,
      onlyWrongMode,
      wrongRecords
    );
    setRoundAnswers({});
    setSessionIds(nextIds);
    setScoreResult(null);
    setWrongAiMap({});
    setSessionSeed((s) => s + 1);
    if (typeof onClearAnswers === 'function') {
      onClearAnswers();
    }
  };

  const handleAnswerQuestion = async (q, optIdx) => {
    setRoundAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
    if (typeof onSelectOption === 'function') {
      await onSelectOption(q, optIdx);
    }
  };

  const handleFetchWrongAi = async (q, forceRetry = false) => {
    if (!q) return;
    if (wrongAiMap[q.id]?.data && !forceRetry) return;
    setWrongAiLoadingId(q.id);
    try {
      const pickedIdx = roundAnswers[q.id];
      const wrongOptText =
        pickedIdx !== undefined && q.options[pickedIdx] ? q.options[pickedIdx] : '未作答';
      const rightOptText = q.options[q.answerIndex] || '';
      const res = await askMasterGemini({
        lawName: `${q.lawName}（${q.year} ${q.subject} 錯題教學）`,
        articleNum: q.articleKey || '',
        articleText: [
          `題目：${q.question}`,
          `作答選擇：${wrongOptText}`,
          `標準答案：${rightOptText}`,
          `考點解析：${q.explanation}`,
        ].join('\n'),
      });
      setWrongAiMap((prev) => ({ ...prev, [q.id]: { data: res } }));
    } catch (err) {
      setWrongAiMap((prev) => ({
        ...prev,
        [q.id]: { error: err?.message || 'AI 教學解析暫時無法連線' },
      }));
    } finally {
      setWrongAiLoadingId('');
    }
  };

  const handleGradeExam = async () => {
    if (activeQuestions.length === 0) return;
    let correctCount = 0;
    const wrongList = [];

    activeQuestions.forEach((q) => {
      const picked = roundAnswers[q.id];
      if (picked !== undefined && isCorrectOption(q, picked)) {
        correctCount += 1;
      } else {
        wrongList.push(q);
      }
    });

    const score = Math.round((correctCount / activeQuestions.length) * 100);
    setScoreResult({
      score,
      correctCount,
      totalCount: activeQuestions.length,
      wrongCount: wrongList.length,
    });

    for (const wq of wrongList) {
      if (!wrongAiMap[wq.id]?.data) {
        await handleFetchWrongAi(wq, false);
      }
    }
  };

  const verdict = scoreResult ? getFlamboyantVerdict(scoreResult.score) : null;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-amber-900/10 pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-black text-amber-950">
                演武練功場．四大專業考科實戰測驗
              </h2>
              <span className="rounded-full bg-orange-100 border border-orange-300 px-2.5 py-0.5 text-xs font-extrabold text-orange-900">
                目前錯題總和：{totalWrongAllSubjects} 題
              </span>
            </div>
            <p className="text-xs text-stone-600 mt-0.5">
              指定專業考科、年份與題數，單科大洗牌出題；錯題連對 3 次自動畢業
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyWrongMode((v) => !v)}
              className={`min-h-[38px] inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                onlyWrongMode
                  ? 'border-orange-500 bg-orange-100 text-orange-950'
                  : 'border-stone-300 bg-stone-50 text-stone-700 hover:bg-stone-100'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              {onlyWrongMode
                ? `本科錯題（${subjectWrongCount}・連對3次畢業）`
                : `本科錯題（${subjectWrongCount}）`}
            </button>
            <button
              type="button"
              onClick={handleReshuffleSubject}
              className="min-h-[38px] inline-flex items-center gap-1 rounded-xl bg-amber-800 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-900"
            >
              <Shuffle className="h-3.5 w-3.5" />
              單科大洗牌重抽
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-extrabold text-amber-900">1. 選擇四大專業考科</div>
          <div className="grid gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {CORE_SUBJECTS.map((subj) => {
              const active = effectiveSubject === subj;
              const totalInSubj = PRACTICE_QUESTIONS.filter((q) => q.subject === subj).length;
              const wrongInSubj = PRACTICE_QUESTIONS.filter(
                (q) => q.subject === subj && Boolean(wrongRecords && wrongRecords[q.id])
              ).length;
              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => {
                    setSelectedSubject(subj);
                    setSelectedYear('全部年份');
                  }}
                  className={`rounded-xl border-2 px-3 py-2.5 text-left transition ${
                    active
                      ? 'border-amber-900 bg-amber-900 text-amber-50 shadow-sm'
                      : 'border-amber-900/15 bg-[#fffcf5] text-stone-900 hover:border-amber-700 hover:bg-amber-50'
                  }`}
                >
                  <div className="text-xs font-black">{subj}</div>
                  <div
                    className={`text-[11px] mt-0.5 ${
                      active ? 'text-amber-200' : 'text-stone-500'
                    }`}
                  >
                    題庫 {totalInSubj} 題・錯題 {wrongInSubj} 題
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2 pt-1">
          <div className="space-y-1.5">
            <div className="text-[11px] font-extrabold text-amber-900">2. 選擇考試年份</div>
            <div className="flex flex-wrap gap-1.5">
              {availableYears.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setSelectedYear(yr)}
                  className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    selectedYear === yr
                      ? 'bg-amber-800 text-white'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-extrabold text-amber-900">3. 選擇測驗題數</div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {QUESTION_COUNTS.map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionLimit(cnt)}
                    className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-extrabold transition ${
                      questionLimit === cnt
                        ? 'bg-amber-900 text-amber-50'
                        : 'bg-amber-50 text-amber-950 border border-amber-900/15 hover:bg-amber-100'
                    }`}
                  >
                    {cnt} 題
                  </button>
                ))}
              </div>
              <span className="text-xs font-bold text-stone-600">
                本輪出題：{activeQuestions.length} 題（第 {sessionSeed} 輪）
              </span>
            </div>
          </div>
        </div>
      </div>

      {scoreResult && verdict && (
        <div
          className={`rounded-3xl border-2 bg-gradient-to-r p-5 sm:p-6 shadow-lg space-y-2 ${verdict.tone}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-black shadow-sm">
              <Trophy className="h-4 w-4 text-amber-600" />
              {verdict.badge}
            </span>
            <span className="text-2xl sm:text-3xl font-black tracking-tight">
              {scoreResult.score} / 100 分
            </span>
          </div>
          <h3 className="text-base sm:text-xl font-black leading-snug">{verdict.headline}</h3>
          <p className="text-xs sm:text-sm font-semibold opacity-90">{verdict.sub}</p>
          <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span>
              答對 {scoreResult.correctCount} 題／共 {scoreResult.totalCount} 題（錯題{' '}
              {scoreResult.wrongCount} 題）
            </span>
            <button
              type="button"
              onClick={handleReshuffleSubject}
              className="min-h-[38px] inline-flex items-center gap-1 rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white hover:bg-stone-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              再戰一輪
            </button>
          </div>
        </div>
      )}

      {activeQuestions.map((q, qIdx) => {
        const chosen = roundAnswers[q.id];
        const streak = wrongRecords?.[q.id]?.streak || 0;
        const isWrong =
          Boolean(wrongAiMap[q.id]) || (chosen !== undefined && !isCorrectOption(q, chosen));

        return (
          <div
            key={`${q.id}-seed${sessionSeed}`}
            className="rounded-2xl border-2 border-amber-900/15 bg-white p-4 sm:p-5 shadow-sm space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-amber-800">
              <span>
                第 {qIdx + 1} 題 • {q.year} • {q.subject}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {wrongRecords?.[q.id] && (
                  <span className="rounded-md bg-orange-100 px-2 py-0.5 text-[11px] font-extrabold text-orange-900">
                    連對進度：{streak} / 3
                  </span>
                )}
                <span className="rounded-md bg-amber-100 px-2 py-0.5 text-amber-950">
                  {q.lawName}・{q.articleKey}
                </span>
              </div>
            </div>

            <h3 className="text-sm font-extrabold text-stone-900 leading-relaxed">
              {q.question}
            </h3>

            <div className="grid gap-2 grid-cols-1 sm:grid-cols-2">
              {q.options.map((opt, idx) => {
                const isPicked = chosen === idx;
                const isRight = isCorrectOption(q, idx);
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
                    key={idx}
                    onClick={() => handleAnswerQuestion(q, idx)}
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
                  <span>解析：</span>
                </div>
                <div>{q.explanation}</div>
              </div>
            )}

            {isWrong && (
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-black text-rose-950">
                    <GraduationCap className="h-4 w-4 text-rose-700" />
                    AI 夫子錯題教學解析
                  </span>
                  <button
                    type="button"
                    onClick={() => handleFetchWrongAi(q, true)}
                    disabled={wrongAiLoadingId === q.id}
                    className="min-h-[34px] inline-flex items-center gap-1 rounded-lg bg-rose-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-800 disabled:opacity-50"
                  >
                    <RefreshCw className="h-3 w-3" />
                    {wrongAiLoadingId === q.id
                      ? '解析生成中...'
                      : wrongAiMap[q.id]?.data
                      ? '重新解析'
                      : '呼叫／重試 AI 教學'}
                  </button>
                </div>

                {wrongAiLoadingId === q.id && (
                  <p className="text-xs text-rose-800">AI 夫子正在拆解本題考點與陷阱...</p>
                )}

                {wrongAiMap[q.id]?.error && (
                  <p className="text-xs font-semibold text-rose-900">
                    {wrongAiMap[q.id].error}（請點右上角「呼叫／重試 AI 教學」再試一次）
                  </p>
                )}

                {wrongAiMap[q.id]?.data?.plainSegments?.length > 0 && (
                  <div className="space-y-2 rounded-lg bg-white p-3 border border-rose-200">
                    {wrongAiMap[q.id].data.plainSegments.map((seg, sIdx) => (
                      <div key={sIdx} className="space-y-1">
                        <div className="text-xs font-black text-rose-950">【{seg.title}】</div>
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
            )}
          </div>
        );
      })}

      {activeQuestions.length > 0 && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-2">
          <button
            type="button"
            onClick={handleReshuffleSubject}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 border-amber-900/25 bg-white px-5 py-3 text-xs font-extrabold text-amber-950 hover:bg-amber-50 transition cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            再戰一輪（清空作答重來）
          </button>
          <button
            type="button"
            onClick={handleGradeExam}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-900 px-6 py-3 text-sm font-black text-amber-50 shadow-md hover:bg-amber-950 transition cursor-pointer"
          >
            <Trophy className="h-4 w-4 text-amber-300" />
            交卷浮誇打分（100分制）＋ 錯題 AI 解析
          </button>
        </div>
      )}

      {activeQuestions.length === 0 && (
        <div className="rounded-2xl border-2 border-amber-900/15 bg-white p-8 text-center text-xs text-stone-600">
          目前篩選條件下沒有題目（若在本科錯題模式，表示此考科目前無待複習錯題）。
        </div>
      )}
    </div>
  );
}
