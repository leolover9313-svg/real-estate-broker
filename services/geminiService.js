const PREFERRED_MODEL_ORDER = [
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-3-flash',
  'gemini-3.5-flash',
  'gemini-4-hydrogen',
  'gemini-4-argon',
  'gemini-2.5-pro',
];

let cachedOrderedModels = null;
let lastSuccessfulModel = null;

async function fetchWithTimeout(url, options = {}, timeoutMs = 6000) {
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
      4500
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
        .filter((name) => name.startsWith('gemini-'));

      if (supported.length > 0) {
        const ranked = [];
        const seen = new Set();

        for (const target of PREFERRED_MODEL_ORDER) {
          const exact = supported.find((s) => s === target);
          if (exact && !seen.has(exact)) {
            seen.add(exact);
            ranked.push(exact);
          }
          const variant = supported.find(
            (s) => s.startsWith(`${target}-`) && !seen.has(s)
          );
          if (variant) {
            seen.add(variant);
            ranked.push(variant);
          }
        }

        for (const name of supported) {
          if (
            !seen.has(name) &&
            !/image|audio|tts|embedding|veo|lyria|imagen|nano-banana|omni|genie/i.test(
              name
            )
          ) {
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
    // 查詢逾時或受限時改走預設清單
  }

  cachedOrderedModels = [...PREFERRED_MODEL_ORDER];
  return cachedOrderedModels;
}

function formatAiResponse(rawText, lawName, articleNum, usedModel) {
  const clean = String(rawText || '').trim();
  const lines = clean
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const paragraphs = lines.length > 0 ? lines : [clean || '夫子已整理本題重點。'];

  return {
    usedModel,
    plainSegments: [
      {
        badge: `AI 解答（${usedModel}）`,
        badgeClass: 'bg-amber-100 text-amber-950 border-amber-300',
        title: `${lawName || '法規'} ${articleNum || ''} 關鍵拆解`,
        paragraphs: paragraphs.slice(0, 3),
      },
      {
        badge: '陷阱提醒',
        badgeClass: 'bg-rose-100 text-rose-950 border-rose-300',
        title: '考場常見干擾與記憶重點',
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
    throw new Error(
      '尚未設定 VITE_GEMINI_API_KEY 環境變數，請至 Vercel 設定後重新部署。'
    );
  }

  const prompt = [
    '你是一位台灣不動產經紀人考試的專業房仲夫子，請用繁體中文、白話且精準的方式解說以下內容：',
    `法規／題源：${lawName || ''} ${articleNum || ''}`,
    articleText || '',
    '請簡潔分成兩段：1. 核心法條與考點邏輯；2. 考場易錯陷阱與速記口訣。',
  ].join('\n');

  const available = await resolveAvailableModels(apiKey);
  const queue = lastSuccessfulModel
    ? [lastSuccessfulModel, ...available.filter((m) => m !== lastSuccessfulModel)]
    : available;

  const errors = [];

  for (const model of queue.slice(0, 5)) {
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
          }),
        },
        6000
      );

      const data = await res.json();
      if (!res.ok) {
        const msg = data?.error?.message || `HTTP ${res.status}`;
        errors.push(`${model}: ${msg}`);
        continue;
      }

      const text =
        data?.candidates?.[0]?.content?.parts
          ?.map((p) => p?.text || '')
          .join('\n')
          .trim() || '';

      if (!text) {
        errors.push(`${model}: 回傳內容為空`);
        continue;
      }

      lastSuccessfulModel = model;
      return formatAiResponse(text, lawName, articleNum, model);
    } catch (err) {
      const reason =
        err?.name === 'AbortError'
          ? '連線逾時（6秒）'
          : err?.message || '網路連線異常';
      errors.push(`${model}: ${reason}`);
    }
  }

  const summary = errors.slice(0, 3).join(' ｜ ');
  throw new Error(
    `AI 夫子暫時無法取得回應。${summary ? `（${summary}）` : '請稍後再試。'}`
  );
}
