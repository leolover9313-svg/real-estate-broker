export const LECTURE_FALLBACK_SECTIONS = [
  {
    id: 'ch-01',
    title: '第 1 章 土地法總論與地權',
    blocks: [
      {
        type: 'note',
        tone: 'gold',
        label: '重點',
        text: '尚未載入 lecture-land-tax.md 內容，請確認檔案已部署於 public/lecture-land-tax.md 或可由 GitHub Raw 讀取。',
      },
    ],
  },
  { id: 'ch-02', title: '第 2 章 地籍測量與土地登記', blocks: [] },
  { id: 'ch-03', title: '第 3 章 地價與規定地價', blocks: [] },
  { id: 'ch-04', title: '第 4 章 土地使用管制', blocks: [] },
  { id: 'ch-05', title: '第 5 章 土地徵收與區段徵收', blocks: [] },
  { id: 'ch-06', title: '第 6 章 市地重劃與農地重劃', blocks: [] },
  { id: 'ch-07', title: '第 7 章 地價稅與田賦', blocks: [] },
  { id: 'ch-08', title: '第 8 章 土地增值稅', blocks: [] },
  { id: 'ch-09', title: '第 9 章 房屋稅與契稅', blocks: [] },
  { id: 'ch-10', title: '第 10 章 房地合一稅與其他稅費', blocks: [] },
  { id: 'appendix', title: '附錄 法規索引與速查表', blocks: [] },
];

const TONE_RULES = [
  { tone: 'gold', label: '重點', regex: /^(?:[\s>*•\-]*)(?:\[?重點\]?|考點|關鍵|核心|★|⭐|💡)(?:[:：｜\s]+)?/i },
  { tone: 'red', label: '陷阱', regex: /^(?:[\s>*•\-]*)(?:\[?陷阱\]?|地雷|注意|易錯|警告|⚠+|🚨)(?:[:：｜\s]+)?/i },
  { tone: 'blue', label: '法條', regex: /^(?:[\s>*•\-]*)(?:\[?法條\]?|依據|條文|法規|📜)(?:[:：｜\s]+)?/i },
  { tone: 'gray', label: '函釋', regex: /^(?:[\s>*•\-]*)(?:\[?函釋\]?|解釋|令釋|判解|台財稅|🗂️)(?:[:：｜\s]+)?/i },
  { tone: 'green', label: '試算', regex: /^(?:[\s>*•\-]*)(?:\[?試算\]?|計算|算式|公式|🧮)(?:[:：｜\s]+)?/i },
];

function stripMarkdownHeadingMarkers(text) {
  return String(text || '')
    .replace(/^#{1,6}\s*/, '')
    .replace(/\*\*/g, '')
    .replace(/__/g, '')
    .replace(/`/g, '')
    .trim();
}

function isChapterLevelHeading(line) {
  const trimmed = line.trim();
  if (/^#\s+/.test(trimmed) && !/^##/.test(trimmed)) return true;
  const cleaned = stripMarkdownHeadingMarkers(trimmed);
  if (/^第\s*[一二三四五六七八九十0-9]+\s*章\b/.test(cleaned)) return true;
  if (/^附錄(?:\s|[一二三四五六七八九十0-9、：:]|$)/.test(cleaned)) return true;
  return false;
}

function parseTableRow(line) {
  const raw = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  const cells = [];
  let current = '';
  let escaped = false;

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (escaped) {
      current += ch;
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      escaped = true;
      continue;
    }
    if (ch === '|') {
      cells.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  cells.push(current.trim());
  return cells;
}

function isTableSeparator(line) {
  const t = line.trim();
  if (!t.includes('-')) return false;
  return /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(t);
}

function matchToneNote(line) {
  const cleaned = line.replace(/^>\s*/, '').trim();
  for (const rule of TONE_RULES) {
    if (rule.regex.test(cleaned)) {
      const body = cleaned.replace(rule.regex, '').trim();
      if (body) {
        return { tone: rule.tone, label: rule.label, text: body };
      }
    }
  }
  return null;
}

function mergeChaptersToTenPlusAppendix(rawSections) {
  // 若講義已有明確的「第 1 章～第 10 章」或「附錄」，將前置前言併入第 1 章或保留
  const chapterSections = [];
  let preambleBlocks = [];

  for (const sec of rawSections) {
    const title = sec.title || '';
    const isMajor =
      /^第\s*[一二三四五六七八九十0-9]+\s*章\b/.test(title) ||
      /^附錄(?:\s|[一二三四五六七八九十0-9、：:]|$)/.test(title);

    if (!isMajor && chapterSections.length === 0) {
      preambleBlocks = preambleBlocks.concat(sec.blocks || []);
      continue;
    }

    if (!isMajor && chapterSections.length > 0) {
      const last = chapterSections[chapterSections.length - 1];
      last.blocks.push({ type: 'subheading', level: 2, text: title });
      last.blocks.push(...(sec.blocks || []));
      continue;
    }

    chapterSections.push({
      id: sec.id,
      title,
      blocks: [...(sec.blocks || [])],
    });
  }

  if (chapterSections.length > 0 && preambleBlocks.length > 0) {
    chapterSections[0].blocks = [
      { type: 'subheading', level: 2, text: '章前導讀' },
      ...preambleBlocks,
      ...chapterSections[0].blocks,
    ];
  }

  return chapterSections;
}

export function parseLectureMarkdown(markdown = '') {
  const normalizedText = String(markdown || '')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n');

  const lines = normalizedText.split('\n');
  const sections = [];
  let current = null;
  let i = 0;

  const ensureSection = (title = '第 1 章 講義導讀') => {
    if (!current) {
      current = {
        id: `sec-${sections.length + 1}`,
        title,
        blocks: [],
      };
      sections.push(current);
    }
    return current;
  };

  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line || /^-{3,}$/.test(line) || /^\*{3,}$/.test(line)) {
      i += 1;
      continue;
    }

    // 跳過程式碼圍欄符號，保留內部文字
    if (/^```/.test(line)) {
      i += 1;
      const codeLines = [];
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (codeLines.length) {
        ensureSection().blocks.push({
          type: 'paragraph',
          text: codeLines.join('\n').trim(),
        });
      }
      i += 1;
      continue;
    }

    // 僅一級標題或章節標題列入左側目錄
    if (isChapterLevelHeading(line)) {
      const title = stripMarkdownHeadingMarkers(line);
      current = {
        id: `sec-${sections.length + 1}`,
        title,
        blocks: [],
      };
      sections.push(current);
      i += 1;
      continue;
    }

    const sec = ensureSection();

    // 章內次標題（##、###、####...）全部留在同一章內分段
    if (/^#{2,6}\s+/.test(line)) {
      const level = (line.match(/^#+/)?.[0] || '##').length;
      sec.blocks.push({
        type: 'subheading',
        level,
        text: stripMarkdownHeadingMarkers(line),
      });
      i += 1;
      continue;
    }

    // Markdown 表格
    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = parseTableRow(lines[i]);
      i += 2;
      const rows = [];
      while (
        i < lines.length &&
        lines[i].trim().includes('|') &&
        !isTableSeparator(lines[i]) &&
        !/^#{1,6}\s+/.test(lines[i].trim())
      ) {
        rows.push(parseTableRow(lines[i]));
        i += 1;
      }
      sec.blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // 範例題區塊（支援遮罩揭曉）
    const cleanForQ = line.replace(/^>\s*/, '').trim();
    if (/^(?:\*\*)?(?:範例題|例題|試題|隨堂演練)(?:\*\*)?[:：]/.test(cleanForQ)) {
      const question = cleanForQ;
      const answerLines = [];
      i += 1;
      while (i < lines.length) {
        const nextRaw = lines[i];
        const nextTrim = nextRaw.trim();
        if (!nextTrim) {
          // 若空行後緊接答案或解析，繼續吃；否則結束題目
          const lookAhead = lines[i + 1]?.trim() || '';
          if (/^(?:>\s*)?(?:\*\*)?(?:答|答案|解析| Ans|詳解)(?:\*\*)?[:：]/i.test(lookAhead)) {
            i += 1;
            continue;
          }
          i += 1;
          break;
        }
        if (isChapterLevelHeading(nextTrim) || /^#{2,6}\s+/.test(nextTrim)) {
          break;
        }
        if (
          /^(?:>\s*)?(?:\*\*)?(?:答|答案|解析| Ans|詳解)(?:\*\*)?[:：]/i.test(nextTrim) ||
          answerLines.length > 0
        ) {
          if (
            answerLines.length > 0 &&
            /^(?:\*\*)?(?:範例題|例題|試題|隨堂演練)(?:\*\*)?[:：]/.test(
              nextTrim.replace(/^>\s*/, '')
            )
          ) {
            break;
          }
          answerLines.push(nextTrim.replace(/^>\s*/, ''));
          i += 1;
        } else {
          break;
        }
      }

      sec.blocks.push({
        type: 'question',
        question,
        answer:
          answerLines.join('\n').trim() ||
          '（本題未附獨立解答段落，請對照章節法條複習）',
      });
      continue;
    }

    // 五色眉註彩色小卡
    const note = matchToneNote(line);
    if (note) {
      const extraLines = [note.text];
      i += 1;
      while (i < lines.length) {
        const nextTrim = lines[i].trim();
        if (!nextTrim) break;
        if (
          isChapterLevelHeading(nextTrim) ||
          /^#{2,6}\s+/.test(nextTrim) ||
          matchToneNote(nextTrim) ||
          /^[-*+]\s+/.test(nextTrim) ||
          (nextTrim.includes('|') &&
            i + 1 < lines.length &&
            isTableSeparator(lines[i + 1]))
        ) {
          break;
        }
        if (/^>\s*/.test(nextTrim)) {
          extraLines.push(nextTrim.replace(/^>\s*/, '').trim());
          i += 1;
        } else {
          break;
        }
      }
      sec.blocks.push({
        type: 'note',
        tone: note.tone,
        label: note.label,
        text: extraLines.join('\n'),
      });
      continue;
    }

    // 清單項目
    if (/^[-*+]\s+/.test(line) || /^\d+[.)、]\s+/.test(line)) {
      const items = [];
      while (i < lines.length) {
        const cur = lines[i].trim();
        if (/^[-*+]\s+/.test(cur)) {
          items.push(cur.replace(/^[-*+]\s+/, '').trim());
          i += 1;
        } else if (/^\d+[.)、]\s+/.test(cur)) {
          items.push(cur.replace(/^\d+[.)、]\s+/, '').trim());
          i += 1;
        } else {
          break;
        }
      }
      sec.blocks.push({ type: 'list', items });
      continue;
    }

    // 一般段落（合併連續非特殊行）
    const paraLines = [line.replace(/^>\s*/, '').trim()];
    i += 1;
    while (i < lines.length) {
      const nextTrim = lines[i].trim();
      if (
        !nextTrim ||
        isChapterLevelHeading(nextTrim) ||
        /^#{2,6}\s+/.test(nextTrim) ||
        /^[-*+]\s+/.test(nextTrim) ||
        /^\d+[.)、]\s+/.test(nextTrim) ||
        matchToneNote(nextTrim) ||
        /^(?:>\s*)?(?:\*\*)?(?:範例題|例題|試題|隨堂演練)(?:\*\*)?[:：]/.test(nextTrim) ||
        (nextTrim.includes('|') &&
          i + 1 < lines.length &&
          isTableSeparator(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(nextTrim.replace(/^>\s*/, '').trim());
      i += 1;
    }

    sec.blocks.push({
      type: 'paragraph',
      text: paraLines.join(' '),
    });
  }

  const merged = mergeChaptersToTenPlusAppendix(sections);
  return merged.length ? merged : LECTURE_FALLBACK_SECTIONS;
}
