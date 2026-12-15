const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.flash-preview'];

function ensureArray(val, fallback) {
  return Array.isArray(val) && val.length > 0 ? val : fallback;
}

export async function askMasterGemini({ lawName, articleNum, articleText }) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      '尚未偵測到 VITE_GEMINI_API_KEY，請確認 Vercel 環境變數設定並重新部署。'
    );
  }

  const prompt = `你是一位專精台灣「不動產經紀人國家考試」的資深私塾夫子，同時也是經驗豐富的「隔壁專業房仲／經紀人」。
請嚴格依據以下來自「全國法規資料庫」的法規原文進行深度拆解，禁止自行編造法條未規定的數字、期限、稅率、公式或要件。
若法條內容包含公式、數學計算或係數參數，請務必逐一拆解每個變數意義、分子分母關係、正反比邏輯，以及最容易誤算或搞混的考點。

【法規名稱】：${lawName}
【條號】：${articleNum}
【法條原文】：
${articleText}

請用接地氣、口語但不失專業的語氣撰寫，每一個段落都要寫清楚、有厚度，避免空泛套話。
請嚴格按照以下 JSON 格式回覆（不要加 \`\`\`json 標記，直接輸出純 JSON）：
{
  "plainSegments": [
    {
      "badge": "隔壁房仲白話",
      "title": "用一句話點出本條在講什麼",
      "paragraphs": [
        "第一段：用隔壁房仲跟客戶／新手聊天的白話，拆解本條核心規定與適用主體（若有公式請先講清算式目的與變數意義，約 70~120 字）。",
        "第二段：把條文裡的關鍵條件、期限、比例、例外但書或公式加減乘除細節講清楚，讓初學者一看就懂（約 70~120 字）。"
      ]
    },
    {
      "badge": "考場與實務秘笈",
      "title": "競合條文、公式陷阱與交叉聯想",
      "paragraphs": [
        "深入聯想本條常與哪些法條或估價方法／稅法觀念一起考，並點出考題最愛下的陷阱或計算盲點（約 90~150 字）。"
      ]
    }
  ],
  "practicalView": "【實務面】聚焦「第一線遇到與本條相關的實務卡關時怎麼解」。寫出具體查核動作（查什麼資料、看哪些要件、如何帶入數據或檢核條件、如何與買賣方／地政士／估價師／稅捐機關應對），不要講空話（約 120~180 字）。",
  "simulatedScenario": "【模擬情境面】先寫一個貼近生活的虛擬故事（有具體人物與交易、估價或稅務情境），接著以「【拆題】」抓出爭點與法條要件／公式條件，最後以「【解題】」依本條規定推論出正確處理方式與結果（約 140~220 字）。"
}`;

  let lastError = '夫子目前沉思中，請稍後再試';

  for (const model of MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.35,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const cleaned = rawText.replace(/```json|```/g, '').trim();
        const parsed = JSON.parse(cleaned);

        const normalizedSegments = ensureArray(parsed?.plainSegments, []).map(
          (seg, idx) => ({
            badge:
              seg?.badge ||
              (idx === 0 ? '隔壁房仲白話' : '考場與實務秘笈'),
            badgeClass:
              idx === 0
                ? 'bg-amber-100 text-amber-900 border-amber-300'
                : 'bg-indigo-100 text-indigo-900 border-indigo-300',
            title: seg?.title || '核心重點拆解',
            paragraphs: ensureArray(
              seg?.paragraphs,
              seg?.body ? [String(seg.body)] : []
            ).map((p) => String(p).trim()),
          })
        );

        const practicalText = String(parsed?.practicalView || '').trim();
        const scenarioText = String(parsed?.simulatedScenario || '').trim();

        return {
          plainSegments: normalizedSegments,
          practicalParagraphs: practicalText
            ? practicalText
                .split(/\n+/)
                .map((s) => s.trim())
                .filter(Boolean)
            : [],
          simulatedParagraphs: scenarioText
            ? scenarioText
                .split(/\n+/)
                .map((s) => s.trim())
                .filter(Boolean)
            : [],
        };
      }

      const errData = await response.json().catch(() => ({}));
      lastError =
        errData?.error?.message || `Gemini API 呼叫失敗 (${response.status})`;

      if (response.status === 503 || response.status === 429) {
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      break;
    }
  }

  throw new Error(lastError);
}
