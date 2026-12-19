// ============================================================
// 講義章節重要度分級（依考試配分／歷屆出題頻率）
// ------------------------------------------------------------
// ★★★ 核心必考 50 點：幾乎年年出、配分重（如房地合一、物權共有、
//     經紀業管理條例、比較法／收益法／成本法）
// ★★  重要考點 40 點：常出、觀念要熟
// ★   基礎補充 20 點：出題較少、實務補充或總複習
// 每科前三章免費的規則不變（LectureScene 以章節順序判斷），
// 星等照樣顯示，讓學員先知道這章在考試裡有多重要。
// 章節代號與 LectureScene 相同：科目 id + ':' + 'ch-' + 順序（0 起）。
// 之後講義增刪章節時，記得同步改這張表；沒標到的章節預設 ★★ 40 點，
// 不會因為漏標就免費或變成天價。
// ============================================================

export const LECTURE_TIER_DEFS = {
  1: { stars: 1, label: '基礎', points: 20, starText: '★' },
  2: { stars: 2, label: '重要', points: 40, starText: '★★' },
  3: { stars: 3, label: '核心必考', points: 50, starText: '★★★' },
};

// key: `${subjectId}:ch-${index}` → 星等（1/2/3）
export const LECTURE_CHAPTER_TIERS = {
  // ---- 土地法與土地相關稅法 ----
  'land:ch-0': 2, // 土地法總則與地權
  'land:ch-1': 2, // 地籍與土地登記
  'land:ch-2': 2, // 土地使用與管制
  'land:ch-3': 3, // 平均地權與土地開發
  'land:ch-4': 2, // 土地徵收
  'land:ch-5': 1, // 耕地與租賃保護
  'land:ch-6': 3, // 地價稅與田賦
  'land:ch-7': 3, // 土地增值稅
  'land:ch-8': 2, // 房屋稅 2.0 與契稅印花稅
  'land:ch-9': 3, // 房地合一稅與舊制
  'land:ch-10': 1, // 附錄：遺產稅與贈與稅（非命題大綱明列）
  'land:ch-11': 1, // 全科總複習
  // ---- 不動產經紀相關法規 ----
  'broker:ch-0': 3, // 經紀業管理條例總覽
  'broker:ch-1': 3, // 委託契約與報酬
  'broker:ch-2': 3, // 不動產說明書
  'broker:ch-3': 2, // 廣告與行銷規範
  'broker:ch-4': 3, // 公寓大廈管理條例
  'broker:ch-5': 2, // 消費者保護法
  'broker:ch-6': 2, // 公平交易法
  'broker:ch-7': 1, // 都市計畫法（實務補充）
  'broker:ch-8': 1, // 區域計畫、非都市土地與建築法基礎
  'broker:ch-9': 2, // 住宅法、租賃專法、個資與洗錢防制
  'broker:ch-10': 1, // 全科總複習
  // ---- 民法概要 ----
  'civil:ch-0': 2, // 總則：權利主體與行為能力
  'civil:ch-1': 3, // 法律行為與代理
  'civil:ch-2': 1, // 消滅時效與物
  'civil:ch-3': 2, // 債之發生與侵權、不當得利
  'civil:ch-4': 3, // 買賣與瑕疵擔保
  'civil:ch-5': 3, // 租賃與買賣不破租賃
  'civil:ch-6': 2, // 委任、居間與仲介報酬
  'civil:ch-7': 1, // 借貸、保證、合夥與債之消滅
  'civil:ch-8': 2, // 債務不履行、定金與違約金
  'civil:ch-9': 3, // 物權通則與所有權、共有
  'civil:ch-10': 2, // 用益物權
  'civil:ch-11': 3, // 抵押權與占有
  'civil:ch-12': 2, // 親屬與繼承
  'civil:ch-13': 1, // 全科總複習
  // ---- 不動產估價概要 ----
  'appraisal:ch-0': 2, // 估價基本概念與價格種類
  'appraisal:ch-1': 2, // 價格形成因素與估價原則
  'appraisal:ch-2': 1, // 估價程序與資料蒐集
  'appraisal:ch-3': 3, // 比較法
  'appraisal:ch-4': 3, // 收益法（一）直接資本化法
  'appraisal:ch-5': 2, // 收益法（二）折現現金流量與資本化率
  'appraisal:ch-6': 3, // 成本法與折舊
  'appraisal:ch-7': 2, // 土地開發分析法
  'appraisal:ch-8': 1, // 租金估計、估價報告書與特殊估價
  'appraisal:ch-9': 1, // 全科總複習
};

// chapterKey 形如 'land:ch-9'；回傳 { stars, label, points, starText }
export function getLectureChapterTier(chapterKey) {
  const stars = LECTURE_CHAPTER_TIERS[String(chapterKey || '')] || 2;
  return LECTURE_TIER_DEFS[stars];
}

// 近十年考頻（106–115 年題庫共 1,060 題，每科 265 題）：
// 以題幹＋選項關鍵字（輔以法規名稱）比對章節，每題只歸入得分最高的一章，
// 21 題關鍵字不足未配對。所以是「約考」不是官方統計，章節邊界相近時會有誤差。
// 總複習章不計（null，目錄不顯示）；補充章節 0 次代表近十年題庫未出現，照實顯示。
export const LECTURE_CHAPTER_EXAM_FREQ = {
  // 土地法及相關稅法概要
  'land:ch-0': 54,
  'land:ch-1': 22,
  'land:ch-2': 37,
  'land:ch-3': 38,
  'land:ch-4': 34,
  'land:ch-5': 4,
  'land:ch-6': 16,
  'land:ch-7': 21,
  'land:ch-8': 29,
  'land:ch-9': 10,
  'land:ch-10': 0,
  'land:ch-11': null,
  // 不動產經紀相關法規概要
  'broker:ch-0': 63,
  'broker:ch-1': 10,
  'broker:ch-2': 9,
  'broker:ch-3': 5,
  'broker:ch-4': 64,
  'broker:ch-5': 60,
  'broker:ch-6': 54,
  'broker:ch-7': 0,
  'broker:ch-8': 0,
  'broker:ch-9': 0,
  'broker:ch-10': null,
  // 民法概要
  'civil:ch-0': 27,
  'civil:ch-1': 24,
  'civil:ch-2': 13,
  'civil:ch-3': 6,
  'civil:ch-4': 32,
  'civil:ch-5': 15,
  'civil:ch-6': 3,
  'civil:ch-7': 11,
  'civil:ch-8': 10,
  'civil:ch-9': 33,
  'civil:ch-10': 9,
  'civil:ch-11': 18,
  'civil:ch-12': 58,
  'civil:ch-13': null,
  // 不動產估價概要
  'appraisal:ch-0': 29,
  'appraisal:ch-1': 25,
  'appraisal:ch-2': 27,
  'appraisal:ch-3': 52,
  'appraisal:ch-4': 33,
  'appraisal:ch-5': 13,
  'appraisal:ch-6': 25,
  'appraisal:ch-7': 19,
  'appraisal:ch-8': 27,
  'appraisal:ch-9': null,
};

export function getLectureChapterExamFreq(chapterKey) {
  const v = LECTURE_CHAPTER_EXAM_FREQ[String(chapterKey || '')];
  return typeof v === 'number' ? v : null;
}
