const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash'];

function formatAiResponse(rawText, lawName, articleNum) {
  const clean = String(rawText || '').trim();
  const lines = clean
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const paragraphs = lines.length > 0 ? lines : [clean || '夫子已整理本題重點。'];

  return {
    plainSegments: [
      {
        badge: '核心考點',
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
    throw new Error('尚未設定 VITE_GEMINI_API_KEY 環境變數，請至 Vercel 設定後重新部署。');
  }

  const prompt = [
    '你是一位台灣不動產經紀人考試的專業房仲夫子，請用繁體中文、白話且精準的方式解說以下內容：',
    `法規／題源：${lawName || ''} ${articleNum || ''}`,
    articleText || '',
    '請分成兩段說明：1. 核心法條與考點邏輯；2. 考場易錯陷阱與速記口訣。',
  ].join('\n');

  let lastError = null;

  for (const model of GEMINI_MODELS) {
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
        lastError = new Error(data?.error?.message || `Gemini API 錯誤 (${res.status})`);
        continue;
      }

      const text =
        data?.candidates?.[0]?.content?.parts
          ?.map((p) => p?.text || '')
          .join('\n')
          .trim() || '';

      if (!text) {
        lastError = new Error('AI 回傳內容為空，請再試一次。');
        continue;
      }

      return formatAiResponse(text, lawName, articleNum);
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('AI 夫子目前無法連線，請稍後再試。');
}
