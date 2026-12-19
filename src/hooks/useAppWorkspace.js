import { useState, useMemo, useCallback } from 'react';
import { askMasterGemini } from '../../services/geminiService.js';
import { saveUserProgressData } from '../../services/userCloudService.js';
import { isCorrectOption, pickRealPastExamQuiz } from '../utils/lawLibrary.js';
import { consumeAiUse, refundAiUse, serializePointsWallet } from '../utils/points.js';
import { trackAiCall } from '../utils/analytics.js';
import { writePreviewWorkspace } from '../utils/viewAs.js';
import {
  BUILT_IN_SUBJECT_NOTEBOOKS,
  inferCanonicalSubject,
  buildCombinedContentFromEntries,
  normalizeNotebooksWithBuiltIns,
  parseSnippetIntoEntry,
} from '../utils/notebookStorage.js';

export function useAppWorkspace({ db, user, defaultLaw, showToast, getAiTier, onAiLimitBlocked, isOuterPreview = () => false }) {
  const [checkInModalOpen, setCheckInModalOpen] = useState(false);
  const [checkInDates, setCheckInDates] = useState([]);
  const [qualified25Subjects, setQualified25Subjects] = useState({});

  const [examTargetDate, setExamTargetDate] = useState('2027-11-13');
  const [studyEvents, setStudyEvents] = useState([]);

  const [activeHallSubject, setActiveHallSubject] = useState('土地法及相關稅法概要');

  const [aiCache, setAiCache] = useState({});
  const [aiLoadingKey, setAiLoadingKey] = useState('');
  const [aiError, setAiError] = useState('');
  const [drawnQuizByKey, setDrawnQuizByKey] = useState({});
  const [drawnAnswerByKey, setDrawnAnswerByKey] = useState({});
  const [drawSeedByKey, setDrawSeedByKey] = useState({});

  const [selectedSubject, setSelectedSubject] = useState('土地法及相關稅法概要');
  const [onlyWrongMode, setOnlyWrongMode] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [wrongRecords, setWrongRecords] = useState({});
  const [notebooks, setNotebooks] = useState(() => normalizeNotebooksWithBuiltIns([]));
  const [activeNotebookId, setActiveNotebookId] = useState(
    BUILT_IN_SUBJECT_NOTEBOOKS[0].id
  );
  const [abacusTab, setAbacusTab] = useState('landTax');

  const activeNotebook = useMemo(
    () => notebooks.find((nb) => nb.id === activeNotebookId) || notebooks[0],
    [notebooks, activeNotebookId]
  );

  const noteText = activeNotebook?.content || '';

  const setNoteText = (nextContent) => {
    setNotebooks((prev) =>
      prev.map((nb) =>
        nb.id === activeNotebook?.id ? { ...nb, content: nextContent } : nb
      )
    );
  };

  const saveUserCloudData = useCallback(
    async (
      nextNotebooks = notebooks,
      nextWrongRecords = wrongRecords,
      nextActiveId = activeNotebook?.id || BUILT_IN_SUBJECT_NOTEBOOKS[0].id,
      nextExamDate = examTargetDate,
      nextStudyEvents = studyEvents,
      notifySuccess = false,
      nextCheckInDates = checkInDates,
      nextQualified25 = qualified25Subjects
    ) => {
      const safeBooks = normalizeNotebooksWithBuiltIns(nextNotebooks);
      // 外門弟子視角（掌門人副帳號）：只寫本機副帳號快照，
      // 絕不寫 Firestore、也不寫訪客本機資料，避免污染掌門人雲端資料。
      if (isOuterPreview()) {
        writePreviewWorkspace({
          notebooks: safeBooks,
          activeNotebookId: nextActiveId,
          wrongRecords: nextWrongRecords,
          examTargetDate: nextExamDate,
          studyEvents: nextStudyEvents,
          checkInDates: nextCheckInDates,
          qualified25Subjects: nextQualified25,
          savedAt: new Date().toISOString(),
        });
        if (notifySuccess) showToast?.('已儲存至外門副帳號（本機隔離，不影響掌門人資料）');
        return;
      }
      try {
        const { mode } = await saveUserProgressData({
          db,
          user,
          safeBooks,
          activeId: nextActiveId,
          wrongRecords: nextWrongRecords,
          examTargetDate: nextExamDate,
          studyEvents: nextStudyEvents,
          checkInDates: nextCheckInDates,
          qualified25Subjects: nextQualified25,
          // v3 點數雲端同步：錢包跟著既有使用者文件一起存
          pointsWallet: serializePointsWallet(),
        });
        if (notifySuccess) {
          showToast?.(
            mode === 'cloud'
              ? '已同步至個人 Firebase 雲端'
              : '已儲存至本機（清除瀏覽器資料會消失）'
          );
        }
      } catch (err) {
        console.error(err);
        if (notifySuccess) showToast?.('雲端同步失敗，請稍後再試');
      }
    },
    [
      db,
      user,
      notebooks,
      wrongRecords,
      activeNotebook?.id,
      examTargetDate,
      studyEvents,
      checkInDates,
      qualified25Subjects,
      showToast,
      isOuterPreview,
    ]
  );

  const handleCheckInToday = async () => {
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    if (checkInDates.includes(todayStr)) return;
    const nextDates = Array.from(new Set([...checkInDates, todayStr])).sort();
    setCheckInDates(nextDates);
    await saveUserCloudData(
      notebooks,
      wrongRecords,
      activeNotebook?.id,
      examTargetDate,
      studyEvents,
      true,
      nextDates,
      qualified25Subjects
    );
    showToast?.(`已完成今日簽到（${todayStr}）`);
  };

  const handleMakeUpYesterday = async (yesterdayYmd) => {
    if (!yesterdayYmd) return;
    const nextDates = Array.from(new Set([...checkInDates, yesterdayYmd])).sort();
    setCheckInDates(nextDates);
    await saveUserCloudData(
      notebooks,
      wrongRecords,
      activeNotebook?.id,
      examTargetDate,
      studyEvents,
      true,
      nextDates,
      qualified25Subjects
    );
    showToast?.(`已完成昨日補簽（${yesterdayYmd}）`);
  };

  const handleComplete25QuizScore = async (subjectName, scoreValue) => {
    if (!subjectName) return;
    const nextQualified = {
      ...qualified25Subjects,
      [subjectName]: {
        completed25: true,
        score: Number(scoreValue) || 0,
        updatedAt: new Date().toISOString(),
      },
    };
    setQualified25Subjects(nextQualified);
    await saveUserCloudData(
      notebooks,
      wrongRecords,
      activeNotebook?.id,
      examTargetDate,
      studyEvents,
      false,
      checkInDates,
      nextQualified
    );
  };

  const handleManualSave = async (nextNote, nextWrong) => {
    const updatedNotebooks = notebooks.map((nb) => {
      if (nb.id !== activeNotebook?.id) return nb;
      if (typeof nextNote === 'string') {
        const splitEntries = nextNote
          .trim()
          .split(/\n{2,}---\n{2,}|\n{2,}(?=【)/)
          .map((chunk, i) => ({
            id: nb.entries?.[i]?.id || `manual-${nb.id}-${Date.now()}-${i}`,
            title: `${nb.title} 紀錄 ${i + 1}`,
            source: '筆記編輯',
            body: chunk.trim(),
            createdAt: nb.entries?.[i]?.createdAt || new Date().toISOString(),
          }))
          .filter((x) => x.body);
        return { ...nb, content: nextNote, entries: splitEntries };
      }
      return { ...nb, content: buildCombinedContentFromEntries(nb.entries || []) };
    });
    setNotebooks(updatedNotebooks);
    await saveUserCloudData(
      updatedNotebooks,
      nextWrong || wrongRecords,
      activeNotebook?.id,
      examTargetDate,
      studyEvents,
      true
    );
  };

  const handleQuickSaveNote = async (snippet, meta = {}) => {
    const canonicalSubject = inferCanonicalSubject(meta.subject, snippet);
    const sourceLabel = String(snippet || '').includes('藏經閣收藏')
      ? '藏經閣收錄'
      : String(snippet || '').includes('申論練習')
      ? '申論閣收錄'
      : String(snippet || '').includes('雪恥試煉場錯題')
      ? '雪恥場收錄'
      : '快速收錄';
    const newEntry = parseSnippetIntoEntry(snippet, sourceLabel);
    const baseList = normalizeNotebooksWithBuiltIns(notebooks);
    const targetNb =
      baseList.find((n) => n.isBuiltIn && n.subject === canonicalSubject) ||
      baseList.find((n) => n.subject === canonicalSubject) ||
      baseList[0];
    const updatedNotebooks = baseList.map((nb) => {
      if (nb.id !== targetNb.id) return nb;
      const nextEntries = [newEntry, ...(Array.isArray(nb.entries) ? nb.entries : [])];
      return {
        ...nb,
        entries: nextEntries,
        content: buildCombinedContentFromEntries(nextEntries),
      };
    });
    setNotebooks(updatedNotebooks);
    setActiveNotebookId(targetNb.id);
    await saveUserCloudData(
      updatedNotebooks,
      wrongRecords,
      targetNb.id,
      examTargetDate,
      studyEvents,
      true
    );
  };

  const updateNotebookEntries = async (notebookId, updater) => {
    const updatedNotebooks = notebooks.map((nb) => {
      if (nb.id !== notebookId) return nb;
      const nextEntries = updater(Array.isArray(nb.entries) ? nb.entries : []);
      return {
        ...nb,
        entries: nextEntries,
        content: buildCombinedContentFromEntries(nextEntries),
      };
    });
    setNotebooks(updatedNotebooks);
    await saveUserCloudData(
      updatedNotebooks,
      wrongRecords,
      notebookId,
      examTargetDate,
      studyEvents,
      true
    );
  };

  const handleAddEntryToNotebook = (notebookId, entryInput) =>
    updateNotebookEntries(notebookId, (entries) => [
      {
        id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: entryInput?.title || '新增筆記',
        source: entryInput?.source || '手動新增',
        body: entryInput?.body || '',
        createdAt: new Date().toISOString(),
      },
      ...entries,
    ]);

  const handleDeleteEntryFromNotebook = (notebookId, entryId) =>
    updateNotebookEntries(notebookId, (entries) =>
      entries.filter((item) => item.id !== entryId)
    );

  const handleCreateNotebook = async ({ title, subject }) => {
    const newId = `nb-custom-${Date.now()}`;
    const nextList = [
      ...notebooks,
      { id: newId, title, subject, isBuiltIn: false, content: '', entries: [] },
    ];
    setNotebooks(nextList);
    setActiveNotebookId(newId);
    await saveUserCloudData(
      nextList,
      wrongRecords,
      newId,
      examTargetDate,
      studyEvents,
      true
    );
  };

  const handleDeleteNotebook = async (targetId) => {
    const target = notebooks.find((n) => n.id === targetId);
    if (!target || target.isBuiltIn) return;
    const filtered = notebooks.filter((n) => n.id !== targetId);
    const nextActive =
      activeNotebookId === targetId
        ? filtered[0]?.id || BUILT_IN_SUBJECT_NOTEBOOKS[0].id
        : activeNotebookId;
    setNotebooks(filtered);
    setActiveNotebookId(nextActive);
    await saveUserCloudData(
      filtered,
      wrongRecords,
      nextActive,
      examTargetDate,
      studyEvents,
      true
    );
  };

  const handleAskMaster = async (lawObj, article, forceRefresh = false) => {
    if (!article) return;
    const targetLaw = lawObj || defaultLaw;
    const cacheKey = `${targetLaw.id}_${article.num}`;
    setAiError('');
    const nextSeed = (drawSeedByKey[cacheKey] || 0) + 1;
    setDrawSeedByKey((prev) => ({ ...prev, [cacheKey]: nextSeed }));
    setDrawnQuizByKey((prev) => ({
      ...prev,
      [cacheKey]: pickRealPastExamQuiz({
        lawName: targetLaw.name,
        articleNum: article.num,
        seed: nextSeed,
      }),
    }));
    setDrawnAnswerByKey((prev) => {
      const next = { ...prev };
      delete next[cacheKey];
      return next;
    });
    if (aiCache[cacheKey] && !forceRefresh) return;
    // v3 AI 每日上限：真的要打 API 前先扣次數（快取命中不扣），失敗退回。
    const gate = consumeAiUse({ tier: getAiTier?.() || 'outer' });
    if (!gate.ok) {
      setAiError(gate.message);
      onAiLimitBlocked?.({
        message: gate.message,
        retry: () => handleAskMaster(lawObj, article, forceRefresh),
      });
      return;
    }
    if (!isOuterPreview()) trackAiCall(db, 'library'); // 外門視角測試不灌後台統計
    setAiLoadingKey(cacheKey);
    try {
      const aiResult = await askMasterGemini({
        lawName: targetLaw.name,
        articleNum: article.num,
        articleText: article.text,
      });
      setAiCache((prev) => ({ ...prev, [cacheKey]: aiResult }));
    } catch (err) {
      refundAiUse({ usedCredit: gate.usedCredit });
      setAiError(err?.message || '夫子暫時忙碌，請稍後再試');
    } finally {
      setAiLoadingKey('');
    }
  };

  const handleRedrawInstantQuiz = (cacheKey, lawObj, article) => {
    if (!cacheKey || !article) return;
    const targetLaw = lawObj || defaultLaw;
    const nextSeed = (drawSeedByKey[cacheKey] || 0) + 1;
    setDrawSeedByKey((prev) => ({ ...prev, [cacheKey]: nextSeed }));
    setDrawnQuizByKey((prev) => ({
      ...prev,
      [cacheKey]: pickRealPastExamQuiz({
        lawName: targetLaw.name,
        articleNum: article.num,
        seed: nextSeed,
      }),
    }));
    setDrawnAnswerByKey((prev) => {
      const next = { ...prev };
      delete next[cacheKey];
      return next;
    });
  };

  const handleRecordWrongQuestion = async (questionId) => {
    if (!questionId) return;
    const nextWrong = { ...wrongRecords, [questionId]: { streak: 0 } };
    setWrongRecords(nextWrong);
    await saveUserCloudData(notebooks, nextWrong, activeNotebook?.id);
  };

  const handleRemoveWrongQuestion = async (questionId) => {
    if (!questionId) return;
    const nextWrong = { ...wrongRecords };
    delete nextWrong[questionId];
    setWrongRecords(nextWrong);
    await saveUserCloudData(notebooks, nextWrong, activeNotebook?.id);
  };

  // 演武場專用：寫入演武作答狀態 selectedAnswers，並更新錯題紀錄。
  const handleSelectOption = async (question, optIdx) => {
    setSelectedAnswers((prev) => ({ ...prev, [question.id]: optIdx }));
    const correct = isCorrectOption(question, optIdx);
    const existing = wrongRecords[question.id];
    const nextWrong = { ...wrongRecords };
    if (correct) {
      if (existing) {
        const nextStreak = (existing.streak || 0) + 1;
        if (nextStreak >= 3) delete nextWrong[question.id];
        else nextWrong[question.id] = { streak: nextStreak };
      }
    } else {
      nextWrong[question.id] = { streak: 0 };
    }
    setWrongRecords(nextWrong);
    await saveUserCloudData(notebooks, nextWrong, activeNotebook?.id);
  };

  // 雪恥場專用（缺陷 2 修正）：只更新錯題連對紀錄，
  // 絕不寫入演武場的 selectedAnswers，避免回演武場時答案被改掉。
  const handleWrongBookSelectOption = async (question, optIdx) => {
    const correct = isCorrectOption(question, optIdx);
    const existing = wrongRecords[question.id];
    const nextWrong = { ...wrongRecords };
    if (correct) {
      if (existing) {
        const nextStreak = (existing.streak || 0) + 1;
        if (nextStreak >= 3) delete nextWrong[question.id];
        else nextWrong[question.id] = { streak: nextStreak };
      }
    } else {
      nextWrong[question.id] = { streak: 0 };
    }
    setWrongRecords(nextWrong);
    await saveUserCloudData(notebooks, nextWrong, activeNotebook?.id);
  };

  const updateCalendarEvents = async (nextList) => {
    setStudyEvents(nextList);
    await saveUserCloudData(
      notebooks,
      wrongRecords,
      activeNotebook?.id,
      examTargetDate,
      nextList
    );
  };

  return {
    checkInModalOpen,
    setCheckInModalOpen,
    checkInDates,
    setCheckInDates,
    qualified25Subjects,
    setQualified25Subjects,
    examTargetDate,
    setExamTargetDate,
    studyEvents,
    setStudyEvents,
    activeHallSubject,
    setActiveHallSubject,
    aiCache,
    aiLoadingKey,
    aiError,
    setAiError,
    drawnQuizByKey,
    setDrawnQuizByKey,
    drawnAnswerByKey,
    setDrawnAnswerByKey,
    selectedSubject,
    setSelectedSubject,
    onlyWrongMode,
    setOnlyWrongMode,
    selectedAnswers,
    setSelectedAnswers,
    wrongRecords,
    setWrongRecords,
    notebooks,
    setNotebooks,
    activeNotebook,
    activeNotebookId,
    setActiveNotebookId,
    noteText,
    setNoteText,
    abacusTab,
    setAbacusTab,
    saveUserCloudData,
    handleCheckInToday,
    handleMakeUpYesterday,
    handleComplete25QuizScore,
    handleManualSave,
    handleQuickSaveNote,
    handleAddEntryToNotebook,
    handleDeleteEntryFromNotebook,
    handleCreateNotebook,
    handleDeleteNotebook,
    handleAskMaster,
    handleRedrawInstantQuiz,
    handleRecordWrongQuestion,
    handleRemoveWrongQuestion,
    handleSelectOption,
    handleWrongBookSelectOption,
    updateCalendarEvents,
  };
}
