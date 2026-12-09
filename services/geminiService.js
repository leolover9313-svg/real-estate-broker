const MODELS = ['gemini-3.5-flash-lite', 'gemini-3-flash-preview'];

export async function askMasterGemini({ lawName, articleNum, articleText }) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('尚未偵測到 VITE_GEMINI_API_KEY，請確認 Vercel 環境變數設定並重新部署。');
  }

  const prompt = `你是一位專精台灣「不動產經紀人國家考試」的資深私塾夫子。請嚴格依據以下來自「全國法規資料庫」的法規原文，為非本科系備考考生進行精準拆解，禁止自行編造未規定的要件或數字。

【法規名稱】：${lawName}
【條號】：${articleNum}
【法條原文】：
${articleText}

請嚴格按照以下 JSON 格式回覆（不要加 \`\`\`json 標記，直接輸出純 JSON）：
{
  "plain": "用白話文拆解本條核心規範、關鍵數字/期限/金額與主體（約 80~150 字，條理分明）",
  "caseStudy": "舉一個不動產經紀人考試常見的選擇題或申論實務情境案例，並說明依本條規定該如何判斷對錯或法律效果（約 100~180 字）"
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
              temperature: 0.3,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const cleaned = rawText.replace(/```json|```/g, '').trim();
        return JSON.parse(cleaned);
      }

      const errData = await response.json().catch(() => ({}));
      lastError = errData?.error?.message || `Gemini API 呼叫失敗 (${response.status})`;

      // 若為暫時高負載 (503) 或速率限制 (429)，等待 1.5 秒後重試或切換下一個模型
      if (response.status === 503 || response.status === 429) {
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      break;
    }
  }

  throw new Error(lastError);
}
