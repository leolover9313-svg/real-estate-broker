// 依「最新旗艦／高效主力 -> 次世代主力 -> 經典保底」排列的 API 模型代號
const PREFERRED_MODEL_ORDER = [
  // Gemini 4 系列
  'gemini-4-hydrogen',
  'gemini-4-argon',
  'gemini-4-carbon',
  // Gemini 3 系列
  'gemini-3.7-flash',
  'gemini-3.6-flash',
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.5-pro',
  'gemini-3.1-pro',
  'gemini-3-flash',
  'gemini-3-pro',
  // Gemini 2.5 / 2.0 保底系列
  'gemini-2.5-flash',
  'gemini-2.5-pro',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
];

let cachedOrderedModels = null;
let lastSuccessfulModel = null;

async function resolveAvailableModels(apiKey) {
  if (cachedOrderedModels && cachedOrderedModels.length > 0) {
    return cachedOrderedModels;
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
        apiKey
      )}`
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

        // 1. 先按我們設定的最佳優先順序納入可用模型
        for (const target of PREFERRED_MODEL_ORDER) {
          const exact = supported.find((s) => s === target);
          if (exact && !seen.has(exact)) {
            seen.add(exact);
            ranked.push(exact);
          }
          // 若有對應的 preview / latest 別名也一併納入
          const variant = supported.find(
            (s) => s.startsWith(`${target}-`) && !seen.has(s)
          );
          if (variant) {
            seen.add(variant);
            ranked.push(variant);
          }
        }

        // 2. 其餘支援 generateContent 的 Gemini 文字模型（排除圖像/音訊/嵌入專用）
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
    // 若清單查詢受限，直接退回靜態優先清單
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
        badge: `核心考點（${usedModel}）`,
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
    '請分成兩段說明：1. 核心法條與考點邏輯；2. 考場易錯陷阱與速記口訣。',
  ].join('\n');

  const available = await resolveAvailableModels(apiKey);
  const queue = lastSuccessfulModel
    ? [lastSuccessfulModel, ...available.filter((m) => m !== lastSuccessfulModel)]
    : available;

  const errors = [];

  for (const model of queue) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      });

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
      errors.push(`${model}: ${err?.message || '網路連線異常'}`);
    }
  }

  const summary = errors.slice(0, 3).join(' ｜ ');
  throw new Error(
    `已嘗試多組模型皆未成功。${summary ? `（${summary}）` : '請稍後再試。'}`
  );
}
