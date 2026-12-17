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

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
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
      8000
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

  const prompt = `
你是一位熟悉台灣不動產經紀人國家考試的「隔壁專業房仲夫子」，請針對以下法條進行深入淺出、利於考生記憶與應試的解析：

【法規名稱】${lawName}
【條號】${articleNum}
【條文原文】
${articleText}

請嚴格遵守以下規則：
1. 引用任何「數字、比例、金額、期間、門檻」時，務必明確標註對應的「條號出處」（例如：依土地法第 34 條之 1、民法第 758 條等）。
2. 若本條存在「例外情形、但書、除外規定、不適用情形或實務易混點」，必須特別拉出來提醒，並說明構成要件與效果差異；禁止只給簡短記憶口訣而省略法律要件。
3. 請善用清楚的段落層次（例如使用 **粗體** 標示關鍵要件與數字、用清單條列差異、用引用區塊 > 強調考場提醒與例外情形），以利閱讀與吸收。
`;

  const available = await resolveAvailableModels(apiKey);
  const queue = lastSuccessfulModel
    ? [lastSuccessfulModel, ...available.filter((m) => m !== lastSuccessfulModel)]
    : available;

  const errors = [];

  for (const model of queue.slice(0, 6)) {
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
        15000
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
          ? '連線逾時（15秒）'
          : err?.message || '網路連線異常';
      errors.push(`${model}: ${reason}`);
    }
  }

  const summary = errors.slice(0, 3).join(' ｜ ');
  throw new Error(
    `AI 夫子暫時無法取得回應。${summary ? `（${summary}）` : '請稍後再試。'}`
  );
}

function parseEssaySections(rawText) {
  const text = String(rawText || '').trim();
  const splitMarker = /===教學解析分隔線===/;
  const parts = text.split(splitMarker);

  const structuredAnswer = (parts[0] || text)
    .replace(/^===國考結構式擬答===\s*/i, '')
    .trim();

  const teachingAnalysis = (parts[1] || '').trim();

  return {
    structuredAnswer:
      structuredAnswer || 'AI 夫子已完成擬答整理，請參考下方重點說明。',
    teachingAnalysis:
      teachingAnalysis ||
      '【1. 審題破題引導】申論作答請先抓出題目爭點與請求/法律效果，再依「法條要件 → 涵攝推演 → 結論」展開。',
  };
}

function isEssayOutputTooShallow(parsed) {
  const ansLen = String(parsed?.structuredAnswer || '').trim().length;
  const teachLen = String(parsed?.teachingAnalysis || '').trim().length;
  return ansLen < 350 || teachLen < 220;
}

async function streamGeminiContent({
  apiKey,
  model,
  prompt,
  onProgress,
  idleTimeoutMs = 25000,
  totalTimeoutMs = 90000,
}) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(
    apiKey
  )}`;

  const controller = new AbortController();
  let gotAnyChunk = false;
  let timedOutReason = '';

  let idleTimer = null;
  const resetIdleTimer = () => {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      timedOutReason = gotAnyChunk
        ? `串流中斷超過 ${Math.round(idleTimeoutMs / 1000)} 秒未收到新字元`
        : `首字回應等待超過 ${Math.round(idleTimeoutMs / 1000)} 秒`;
      controller.abort();
    }, idleTimeoutMs);
  };

  resetIdleTimer();

  const totalTimer = setTimeout(() => {
    timedOutReason = `單次生成超過 ${Math.round(totalTimeoutMs / 1000)} 秒上限`;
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
          maxOutputTokens: 8192,
        },
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try {
        const errData = await res.json();
        msg = errData?.error?.message || msg;
      } catch {
        // ignore json parse error
      }
      throw new Error(msg);
    }

    if (!res.body) {
      throw new Error('瀏覽器不支援串流讀取');
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let accumulated = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      gotAnyChunk = true;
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
              onProgress(accumulated, model);
            }
          }
        } catch {
          // 忽略不完整的 JSON 片段，等下一段補齊
        }
      }
    }

    if (!accumulated.trim()) {
      throw new Error('回傳內容為空');
    }

    return accumulated.trim();
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error(timedOutReason || '連線逾時');
    }
    throw err;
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
    throw new Error(
      '尚未設定 VITE_GEMINI_API_KEY 環境變數，請至 Vercel 設定後重新部署。'
    );
  }

  const prompt = [
    '你是一位台灣考選部「不動產經紀人」國家考試的閱卷級名師，同時也是擅長帶領非本科系考生逐步拆解申論題的「房仲夫子」。',
    '請針對以下申論題，提供**完整、穩定、具引導性且不偷懶簡略**的「國家考試申論結構式擬答」，並在分隔線之後，提供有深度教學引導的「AI 夫子教學解析」。',
    '',
    '【最低內容深度與引導規範（務必遵守，嚴禁敷衍或只列幾行大綱）】',
    '- 第一部分「國家考試申論結構式擬答」總字數建議至少 750～1,200 字，必須逐段完整展開，不可只寫一句話帶過或跳過子題。',
    '- 第二部分「AI 夫子教學解析」總字數建議至少 600～1,000 字，必須以循序漸進的教學口吻引導考生「怎麼審題、怎麼抓法條、怎麼寫出給分點、怎麼避開扣分地雷」。',
    '',
    '【輸出格式嚴格要求】',
    '請務必使用標記 `===教學解析分隔線===` 將兩大區塊分開，不要省略該分隔線：',
    '',
    '第一部分（放在分隔線之前）：國家考試申論結構式擬答',
    '請依下列國考標準架構分層書寫，每段都要有具體引導說明與完整論述，法條名稱與條號精準，並適度使用 **粗體** 標註關鍵詞彙：',
    '一、破題與結論摘要（先點出核心爭點與法律關係，並給出明確答題方向與核心結論）',
    '二、法規依據與要件分析（引導考生對齊相關法規與條號，逐一拆解構成要件、定義、期間／比例／計算基準或例外規定）',
    '三、本題涵攝與分項詳解（針對題目情境與各子題逐項進行法條涵攝與論理推演，說明為何成立或不成立、如何計算或如何處理）',
    '四、結論綜整（將各子題結論整合成考場可直接抄寫的收尾段落，並點出核心爭點摘要）',
    '',
    '===教學解析分隔線===',
    '',
    '第二部分（放在分隔線之後）：AI 夫子教學解析',
    '請以清楚的項目與粗體標註完整引導拆解，包含：',
    '1. 【審題破題引導】：教考生看到題目時，如何從題幹關鍵字、當事人身分或數字條件拆解出命題意圖與答題架構。',
    '2. 【核心法條與要件地圖】：整理本題牽涉的法規條號與要件關聯，引導考生建立「看到某個關鍵字就聯想到哪條法規」的反射能力。',
    '3. 【閱卷給分關鍵字與高分加分點】：逐點列出批改老師最看重的專有名詞、法定要件、期限／稅率／比例或實務見解，並說明如何寫出層次。',
    '4. 【常見扣分地雷與易混觀念對比】：逐點說明考生最容易混淆、漏寫或寫錯的盲點（例如原則與例外顛倒、請求權與效力混為一談、計算公式漏項等），並做清楚對比。',
    userDraft.trim()
      ? '5. 【考生草稿診斷與考場時間分配】：針對下方考生草稿逐一指出已掌握的亮點、缺漏的法條或論理斷點，並提供具體修改建議與答題時間分配。'
      : '5. 【自我練習引導與考場時間分配】：引導考生先不看擬答試寫 3 分鐘大綱再對照修正，並提供本題在考場上的建議作答時間分配與速記口訣。',
    '夫子叮嚀：用一段溫暖且精準的考前叮嚀作結，鼓勵考生穩紮穩打。',
    '',
    `考試年度與科目：${year || ''} ${subject || ''}（${questionNum || '申論題'}）`,
    `申論題目：\n${questionText || ''}`,
    userDraft.trim() ? `\n考生目前草稿：\n${userDraft.trim()}` : '',
  ].join('\n');

  const available = await resolveAvailableModels(apiKey);
  const queue = lastSuccessfulModel
    ? [lastSuccessfulModel, ...available.filter((m) => m !== lastSuccessfulModel)]
    : available;

  const errors = [];
  let bestShallowResult = null;

  for (const model of queue.slice(0, 6)) {
    try {
      const rawText = await streamGeminiContent({
        apiKey,
        model,
        prompt,
        onProgress: (partialText, activeModel) => {
          if (typeof onProgress === 'function') {
            const partialParsed = parseEssaySections(partialText);
            onProgress({
              usedModel: activeModel,
              streaming: true,
              ...partialParsed,
            });
          }
        },
        idleTimeoutMs: 25000,
        totalTimeoutMs: 90000,
      });

      const parsed = parseEssaySections(rawText);
      const candidateResult = {
        usedModel: model,
        streaming: false,
        ...parsed,
      };

      if (isEssayOutputTooShallow(parsed)) {
        bestShallowResult = candidateResult;
        errors.push(`${model}: 內容過簡，嘗試下一個模型`);
        continue;
      }

      lastSuccessfulModel = model;
      return candidateResult;
    } catch (err) {
      errors.push(`${model}: ${err?.message || '連線異常'}`);
    }
  }

  if (bestShallowResult) {
    return bestShallowResult;
  }

  const summary = errors.slice(0, 3).join(' ｜ ');
  throw new Error(
    `申論 AI 夫子暫時無法取得回應。${summary ? `（${summary}）` : '請稍後再試。'}`
  );
}

export async function generateQuickLoginLawCard({ lawName, articleNum, articleText }) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  const fallback = {
    lawTitle: `${lawName || '不動產相關法規'} ${articleNum || ''}`.trim(),
    plain:
      String(articleText || '').trim().slice(0, 120) ||
      '本條規範不動產交易與權利義務核心原則，建議對照實務情境理解要件。',
    examTip: '留意法條中的法定期間、比例門檻、例外情形與當事人權利義務主體。',
  };

  if (!apiKey) return fallback;

  const prompt = [
    '你是台灣不動產經紀人考試的「房仲夫子」。請用極精簡、白話、好讀的繁體中文，替考生快速拆解以下法條（總字數控制在 160 字內）：',
    `法規：${lawName || ''}`,
    `條號：${articleNum || ''}`,
    `條文：${String(articleText || '').slice(0, 600)}`,
    '請嚴格只回傳 JSON（不要加 markdown 圍欄）：',
    '{"plain":"用1~2句口語白話說出這條在講什麼（約60~90字）","examTip":"1句點出國考最常考的重點或陷阱（約40~70字）"}',
  ].join('\n');

  const available = await resolveAvailableModels(apiKey);
  const fastQueue = [
    ...available.filter((m) => /flash|lite/i.test(m)),
    ...available.filter((m) => !/flash|lite/i.test(m)),
  ].slice(0, 4);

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
              temperature: 0.5,
              maxOutputTokens: 400,
              responseMimeType: 'application/json',
            },
          }),
        },
        4500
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
      if (parsed?.plain) {
        return {
          lawTitle: fallback.lawTitle,
          plain: String(parsed.plain).trim(),
          examTip: String(parsed.examTip || fallback.examTip).trim(),
        };
      }
    } catch {
      // 逾時或解析失敗則嘗試下一個快速模型
    }
  }

  return fallback;
}
