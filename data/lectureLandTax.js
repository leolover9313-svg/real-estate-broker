// 由本機 lecture-land-tax.md 轉出之離線資料檔（章名與內容以講義原文為準）
export const LECTURE_META = {
  title: '土地法與土地相關稅法概要',
  offlineBundled: true,
};

/**
 * 每個章節結構：
 * {
 *   id: string,
 *   title: string, // 講義原文標題
 *   oneLiner: string, // 本章一句話
 *   examMap: { headers: string[], rows: string[][] }, // 考點地圖表格
 *   plainExplanation: Array<{ heading: string, body: string }>, // 白話講解
 *   lawComparison: Array<{ heading: string, body: string }>, // 法條對照
 *   traps: Array<{ tone: 'gold'|'red'|'blue'|'gray'|'green', label: string, text: string }>, // 眉註／易錯陷阱
 *   samples: Array<{ question: string, answer: string }>, // 範例題（答案預設遮罩）
 * }
 */
export const LECTURE_SECTIONS = [];
