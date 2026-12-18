export const LECTURE_FALLBACK_SECTIONS = [
  { id: 'ch-01', title: '第 1 章 土地法總論與地權', blocks: [{ type: 'note', tone: 'gold', label: '重點', text: '尚未載入 lecture-land-tax.md 內容，請確認檔案已部署於網站根目錄（/lecture-land-tax.md）。' }] },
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

const TONE_MAP = [
  { prefix: /^(重點|考點|關鍵)[:：]/, tone: 'gold', label: '重點' },
  { prefix: /^(陷阱|地雷|注意|易錯)[:：]/, tone: 'red', label: '陷阱' },
  { prefix: /^(法條|依據|條文)[:：]/, tone: 'blue', label: '法條' },
  { prefix: /^(函釋|解釋|令釋)[:：]/, tone: 'gray', label: '函釋' },
  { prefix: /^(試算|計算|範例算式)[:：]/, tone: 'green', label: '試算' },
];

function parseTableRow(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isSeparatorRow(line) {
  return /^\|?[\s:-]+\|[\s|:-]*$/.test(line.trim());
}

export function parseLectureMarkdown(markdown = '') {
  const lines = String(markdown || '').replace(/\r\n/g, '\n').split('\n');
  const sections = [];
  let current = null;
  let i = 0;

  const ensureSection = (title = '講義前言') => {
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
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      i += 1;
      continue;
    }

    // 章節標題（# 或 ## 開頭，視為章節列表項目）
    if (/^#{1,2}\s+/.test(line)) {
      const title = line.replace(/^#{1,2}\s+/, '').trim();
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

    // 小節標題（### 以下）
    if (/^#{3,6}\s+/.test(line)) {
      sec.blocks.push({
        type: 'subheading',
        level: (line.match(/^#+/)[0] || '###').length,
        text: line.replace(/^#+\s+/, '').trim(),
      });
      i += 1;
      continue;
    }

    // Markdown 表格
    if (line.includes('|') && i + 1 < lines.length && isSeparatorRow(lines[i + 1])) {
      const headers = parseTableRow(lines[i]);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().includes('|') && !isSeparatorRow(lines[i])) {
        rows.push(parseTableRow(lines[i]));
        i += 1;
      }
      sec.blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // 範例題區塊（支援 > 範例題 / 答案： 或 範例：/ 解答：）
    if (/^(範例題|例題|試題)[:：]/.test(line) || /^>\s*(範例題|例題)/.test(line)) {
      const question = line.replace(/^>\s*/, '').trim();
      const answerLines = [];
      i += 1;
      while (i < lines.length) {
        const nextTrim = lines[i].trim();
        if (!nextTrim) {
          i += 1;
          break;
        }
        if (/^(答|答案|解析| Ans)[:：]/.test(nextTrim) || /^>\s*(答|答案|解析)/.test(nextTrim)) {
          answerLines.push(nextTrim.replace(/^>\s*/, ''));
          i += 1;
        } else if (answerLines.length > 0 && (/^>\s*/.test(nextTrim) || !/^(#|範例題|例題|試題)/.test(nextTrim))) {
          answerLines.push(nextTrim.replace(/^>\s*/, ''));
          i += 1;
        } else {
          break;
        }
      }
      sec.blocks.push({
        type: 'question',
        question,
        answer: answerLines.join('\n') || '（本題未附獨立答案列，請對照章節法條複習）',
      });
      continue;
    }

    // 眉註彩色小卡（支援 blockquote 或行首標籤）
    const cleanQuote = line.replace(/^>\s*/, '').trim();
    const matchedTone = TONE_MAP.find((m) => m.prefix.test(cleanQuote));
    if (matchedTone) {
      sec.blocks.push({
        type: 'note',
        tone: matchedTone.tone,
        label: matchedTone.label,
        text: cleanQuote.replace(matchedTone.prefix, '').trim(),
      });
      i += 1;
      continue;
    }

    // 項目清單
    if (/^[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
        i += 1;
      }
      sec.blocks.push({ type: 'list', items });
      continue;
    }

    // 一般段落
    sec.blocks.push({ type: 'paragraph', text: cleanQuote });
    i += 1;
  }

  return sections.length ? sections : LECTURE_FALLBACK_SECTIONS;
}
