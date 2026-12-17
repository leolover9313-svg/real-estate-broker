const FRIENDLY_BUSY_MESSAGE = '夫子暫時忙碌，請稍後再試';

const PREFERRED_MODEL_ORDER = [
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-3.7-flash',
  'gemini-3.6-flash',
  'gemini-3-flash',
  'gemini-4-hydrogen',
  'gemini-4-argon',
  'gemini-3.5-pro',
  'gemini-3.1-pro',
  'gemini-3-pro',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
];

const EXCLUDED_MODEL_PATTERN =
  /image|audio|tts|embedding|veo|lyria|imagen|nano-banana|omni|genie|live|computer-use|robotics|aqa/i;

let cachedOrderedModels = null;
let lastSuccessfulModel = null;

async function fetchWithTimeout(url, options = {}, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function resolveAvailableModels(apiKey) {
  if (cachedOrderedModels && cachedOrderedModels.length > 0) {
    return cachedOrderedModels;
  }

  try {
    const res = await fetchWithTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
        apiKey
      )}`,
      { method: 'GET' },
      5000
    );
    if (res.ok) {
      const data = await res.json();
      const supported = (data?.models || [])
        .filter(
          (m) =>
            Array.isArray(m.supportedGenerationMethods) &&
            m.supportedGenerationMethods.includes('generateContent')
        )
        .map((m) => String(m.name || '').replace(/^models\//, ''))
        .filter(
          (name) =>
            name.startsWith('gemini-') && !EXCLUDED_MODEL_PATTERN.test(name)
        );

      if (supported.length > 0) {
        const ranked = [];
        const seen = new Set();

        for (const target of PREFERRED_MODEL_ORDER) {
          const exact = supported.find((s) => s === target);
          if (exact && !seen.has(exact)) {
            seen.add(exact);
            ranked.push(exact);
          }
          const variants = supported.filter(
            (s) => s.startsWith(`${target}-`) && !seen.has(s)
          );
          for (const v of variants) {
            seen.add(v);
            ranked.push(v);
          }
        }

        for (const name of supported) {
          if (!seen.has(name)) {
            seen.add(name);
            ranked.push(name);
          }
        }

        if (ranked.length > 0) {
          cachedOrderedModels = ranked;
          return ranked;
        }
      }
    }
  } catch {
    // 查詢受限時改走預設清單
  }

  cachedOrderedModels = [...PREFERRED_MODEL_ORDER];
  return cachedOrderedModels;
}

function sanitizePlainText(rawText) {
  let s = String(rawText || '');
  s = s.replace(/\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '$1/$2');
  s = s.replace(/\$\$([\s\S]*?)\$\$/g, '$1');
  s = s.replace(/\$([^$\n]+)\$/g, '$1');
  s = s.replace(/\\rightarrow/g, ' → ');
  s = s.replace(/\\[a-zA-Z]+/g, '');
  s = s.replace(/[{}]/g, '');
  s = s.replace(/^\s*>\s*(?:⚠️\s*)?/gm, '');
  s = s.replace(/⚠️/g, '');
  return s.trim();
}

function formatAiResponse(rawText, lawName, articleNum) {
  const clean = sanitizePlainText(rawText);
  const lines = clean
    .split('\n')
    .map((l) => l.replace(/^\s*>\s*/, '').trim())
    .filter(Boolean);

  const paragraphs = lines.length > 0 ? lines : [clean || '夫子已整理本題重點。'];

  return {
    usedModel: 'AI 生成',
    plainSegments: [
      {
        badge: '白話拆解',
        badgeClass: 'bg-amber-100 text-amber-950 border-amber-300',
        title: `${lawName || '法規'} ${articleNum || ''} 關鍵拆解`,
        paragraphs: paragraphs.slice(0, 3),
      },
      {
        badge: '考場提醒與例外',
        badgeClass: 'bg-rose-100 text-rose-950 border-rose-300',
        title: '考場常見干擾與例外重點',
        paragraphs:
          paragraphs.length > 3
            ? paragraphs.slice(3)
            : ['留意法條例外規定、數字期限與權利義務主體，避免將原則與例外混淆。'],
      },
    ],
    practicalParagraphs: [],
    simulatedParagraphs: [],
  };
}

export async function askMasterGemini({ lawName, articleNum, articleText }) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(FRIENDLY_BUSY_MESSAGE);
  }

  const prompt = [
    '你是台灣不動產經紀人考試的「隔壁專業房仲夫子」，請精簡扼要拆解以下法條：',
    `法規：${lawName}｜條號：${articleNum}`,
    `原文：${articleText}`,
    '嚴格格式規定：',
    '1. 禁止使用任何 LaTeX 語法（不可用 \\frac、\\text、$ 符號），分數請直接寫成 1/2、1/3。',
    '2. 禁止在任何行首使用 > 符號或 ⚠️ 符號。',
    '3. 引用數字、比例、金額、期間必須標註條號出處，並提醒例外情形與但書，使用 **粗體** 與 - 清單排版。',
  ].join('\n');

  const available = await resolveAvailableModels(apiKey);
  const queue = lastSuccessfulModel
    ? [lastSuccessfulModel, ...available.filter((m) => m !== lastSuccessfulModel)]
    : available;

  for (const model of queue.slice(0, 3)) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    try {
      const res = await fetchWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.3,
              maxOutputTokens: 2048,
            },
          }),
        },
        10000
      );

      if (!res.ok) continue;
      const data = await res.json();
      const text =
        data?.candidates?.[0]?.content?.parts
          ?.map((p) => p?.text || '')
          .join('\n')
          .trim() || '';

      if (!text) continue;

      lastSuccessfulModel = model;
      return formatAiResponse(text, lawName, articleNum);
    } catch {
      // 單一模型逾時或失敗時快速切換下一個
    }
  }

  throw new Error(FRIENDLY_BUSY_MESSAGE);
}

function parseEssaySections(rawText) {
  const text = sanitizePlainText(rawText);
  const splitMarker = /===教學解析分隔線===/;
  const parts = text.split(splitMarker);

  const structuredAnswer = (parts[0] || text)
    .replace(/^===國考結構式擬答===\s*/i, '')
    .trim();

  const teachingAnalysis = (parts[1] || '').trim();

  return {
    structuredAnswer:
      structuredAnswer || '夫子已完成重點擬答整理，請對照法條與爭點練習。',
    teachingAnalysis:
      teachingAnalysis ||
      '【1. 審題破題】先抓出爭點與法律關係，再依「法條要件 → 涵攝與例外 → 結論」作答。',
  };
}

async function streamGeminiContent({
  apiKey,
  model,
  prompt,
  onProgress,
  idleTimeoutMs = 12000,
  totalTimeoutMs = 30000,
}) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(
    apiKey
  )}`;

  const controller = new AbortController();
  let idleTimer = null;
  const resetIdleTimer = () => {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      controller.abort();
    }, idleTimeoutMs);
  };

  resetIdleTimer();

  const totalTimer = setTimeout(() => {
    controller.abort();
  }, totalTimeoutMs);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 3072,
        },
      }),
      signal: controller.signal,
    });

    if (!res.ok || !res.body) {
      throw new Error(FRIENDLY_BUSY_MESSAGE);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let accumulated = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      resetIdleTimer();
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;

        try {
          const parsed = JSON.parse(payload);
          const chunkText =
            parsed?.candidates?.[0]?.content?.parts
              ?.map((p) => p?.text || '')
              .join('') || '';
          if (chunkText) {
            accumulated += chunkText;
            if (typeof onProgress === 'function') {
              const partialParsed = parseEssaySections(accumulated);
              onProgress({
                usedModel: 'AI 生成',
                streaming: true,
                ...partialParsed,
              });
            }
          }
        } catch {
          // 等待後續資料片段補齊
        }
      }
    }

    if (!accumulated.trim()) {
      throw new Error(FRIENDLY_BUSY_MESSAGE);
    }

    return accumulated.trim();
  } catch {
    throw new Error(FRIENDLY_BUSY_MESSAGE);
  } finally {
    if (idleTimer) clearTimeout(idleTimer);
    clearTimeout(totalTimer);
  }
}

export async function askEssayMasterGemini({
  year,
  subject,
  questionNum,
  questionText,
  userDraft = '',
  onProgress,
}) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(FRIENDLY_BUSY_MESSAGE);
  }

  const prompt = [
    '你是台灣不動產經紀人國考閱卷名師與房仲夫子，請精煉回答以下申論題，總字數控制在約 600～900 字以內以利快速吸收：',
    '嚴格格式規定：禁止使用任何 LaTeX 語法（如 \\frac、\\text、$ 符號），分數請寫成 1/2；禁止在行首使用 > 符號或 ⚠️ 符號。',
    '請務必以 `===教學解析分隔線===` 分隔兩段：',
    '前半段：國考結構式擬答（一、破題與結論、二、法規依據與要件、三、涵攝與例外、四、結論綜整），數字與期間必標條號出處。',
    '===教學解析分隔線===',
    userDraft.trim()
      ? '後半段：AI 夫子解析與草稿批改（審題關鍵、法條出處、例外提醒、草稿優化建議）。'
      : '後半段：AI 夫子解析（審題關鍵、法條出處、例外提醒、考場時間分配）。',
    `題目：${year || ''} ${subject || ''}（${questionNum || ''}）\n${questionText || ''}`,
    userDraft.trim() ? `考生草稿：\n${userDraft.trim()}` : '',
  ].join('\n');

  const available = await resolveAvailableModels(apiKey);
  const queue = lastSuccessfulModel
    ? [lastSuccessfulModel, ...available.filter((m) => m !== lastSuccessfulModel)]
    : available;

  for (const model of queue.slice(0, 3)) {
    try {
      const rawText = await streamGeminiContent({
        apiKey,
        model,
        prompt,
        onProgress,
        idleTimeoutMs: 12000,
        totalTimeoutMs: 30000,
      });

      const parsed = parseEssaySections(rawText);
      lastSuccessfulModel = model;
      return {
        usedModel: 'AI 生成',
        streaming: false,
        ...parsed,
      };
    } catch {
      // 快速切換下一個候選模型
    }
  }

  throw new Error(FRIENDLY_BUSY_MESSAGE);
}

function buildSmartGateFallback({ lawName, articleNum, articleText }) {
  const cleanOrigin = sanitizePlainText(articleText);
  const label = `${lawName || '不動產相關法規'} ${articleNum || ''}`.trim();

  const numbersMatch = cleanOrigin.match(
    /(?:\d+(?:\.\d+)?%|[一二三四五六七八九十百千]+(?:日|天|個月|年|分之[一二三四五六七八九十]+|倍|元|萬元))/g
  );
  const keyFigures = numbersMatch
    ? Array.from(new Set(numbersMatch)).slice(0, 5).join('、')
    : '';

  const hasException = /但|除.{0,12}外|不得|例外|免/.test(cleanOrigin);
  const hasDutyOrRight = /應|得|有權|義務|負|不得/.test(cleanOrigin);

  const keyPoints = [
    keyFigures
      ? `核心數值與期間：本條出現「${keyFigures}」等關鍵指標，命題時常把數字或期間放大／縮小，務必精準記憶。`
      : `核心規範焦點：${label} 聚焦於特定法律要件與權利義務配置，先抓出「誰在什麼條件下可以做什麼或必須做什麼」。`,
    hasDutyOrRight
      ? '權利與義務分際：留意條文中「應（強制義務）」與「得（裁量或權利）」的差異，考題常把「得」改成「應」或反之。'
      : '要件與效力關聯：確認條文規定屬於成立要件、生效要件或程序／登記對抗要件。',
  ];

  const myths = [
    '迷思一：看到法條字面順眼就當成無條件適用，忽略前面主詞或前提條件。',
    '迷思二：把一般原則直接套用到所有實務情境，忘記先檢查是否符合法定例外。',
  ];

  const traps = [
    hasException
      ? '考試陷阱：本條含有「但書、除外或限制規定」，選擇題常把例外當原則、或把原則套在例外身上。'
      : '考試陷阱：留意題幹是否偷偷變更當事人身分、標的性質或期間起算點，造成法條適用錯誤。',
    '作答提醒：審題時先圈出「不正確／錯誤／何者為非」與時間、比例關鍵字，避免粗心失分。',
  ];

  return {
    lawTitle: label,
    plain: keyPoints.join('\n'),
    myth: myths.join('\n'),
    examTip: traps.join('\n'),
  };
}

export async function generateQuickLoginLawCard({ lawName, articleNum, articleText }) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  const cleanOrigin = sanitizePlainText(articleText);
  const fallback = buildSmartGateFallback({
    lawName,
    articleNum,
    articleText: cleanOrigin,
  });

  if (!apiKey || !cleanOrigin) return fallback;

  const prompt = [
    '你是台灣不動產經紀人考試的「房仲夫子」。請針對以下法條做白話拆解，不要直接照抄原條文（禁用 LaTeX 與 $ 符號，分數寫 1/2）：',
    `法規：${lawName || ''}｜條號：${articleNum || ''}`,
    `條文：${cleanOrigin}`,
    '請嚴格只回傳 JSON（不要加 markdown 圍欄）：',
    '{"plain":"白話重點拆解（2點精簡說明）","myth":"常見備考迷思（1～2點）","examTip":"考試陷阱與例外提醒（1～2點）"}',
  ].join('\n');

  const available = await resolveAvailableModels(apiKey);
  const fastQueue = [
    ...available.filter((m) => /flash|lite/i.test(m)),
    ...available.filter((m) => !/flash|lite/i.test(m)),
  ].slice(0, 3);

  for (const model of fastQueue) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;
    try {
      const res = await fetchWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.4,
              maxOutputTokens: 700,
              responseMimeType: 'application/json',
            },
          }),
        },
        6000
      );
      if (!res.ok) continue;
      const data = await res.json();
      const raw =
        data?.candidates?.[0]?.content?.parts
          ?.map((p) => p?.text || '')
          .join('')
          .trim() || '';
      const cleaned = raw
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();
      const parsed = JSON.parse(cleaned);
      if (parsed?.plain || parsed?.examTip) {
        return {
          lawTitle: fallback.lawTitle,
          plain: sanitizePlainText(parsed.plain) || fallback.plain,
          myth: sanitizePlainText(parsed.myth) || fallback.myth,
          examTip: sanitizePlainText(parsed.examTip) || fallback.examTip,
        };
      }
    } catch {
      // 逾時或解析失敗則嘗試下一個快速模型
    }
  }

  return fallback;
}
