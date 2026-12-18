import { CORE_SUBJECTS } from './lawLibrary.js';

export const GUEST_LOCAL_DATA_KEY = 'qbro_guest_local_data_v1';

export const BUILT_IN_SUBJECT_NOTEBOOKS = [
  {
    id: 'nb-land',
    title: '土地法及相關稅法概要',
    subject: '土地法及相關稅法概要',
    isBuiltIn: true,
    content: '',
    entries: [],
  },
  {
    id: 'nb-civil',
    title: '民法概要',
    subject: '民法概要',
    isBuiltIn: true,
    content: '',
    entries: [],
  },
  {
    id: 'nb-broker',
    title: '不動產經紀相關法規概要',
    subject: '不動產經紀相關法規概要',
    isBuiltIn: true,
    content: '',
    entries: [],
  },
  {
    id: 'nb-appraisal',
    title: '不動產估價概要',
    subject: '不動產估價概要',
    isBuiltIn: true,
    content: '',
    entries: [],
  },
];

export function loadGuestLocalData() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(GUEST_LOCAL_DATA_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function persistGuestLocalData(payload) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(GUEST_LOCAL_DATA_KEY, JSON.stringify(payload));
  } catch {
    // 忽略儲存空間例外
  }
}

export function inferCanonicalSubject(rawSubject = '', snippet = '') {
  const combined = `${String(rawSubject || '')} ${String(snippet || '').slice(0, 120)}`;
  if (/土地|稅|地價|增值|契稅|房屋稅|房地合一|平均地權|徵收|34-1|34條之1/.test(combined)) {
    return '土地法及相關稅法概要';
  }
  if (/民法|物權|租賃|抵押|共有|買賣|侵權|繼承|債編/.test(combined)) {
    return '民法概要';
  }
  if (/經紀|營業員|經紀人|說明書|保證金|委託|懲戒/.test(combined)) {
    return '不動產經紀相關法規概要';
  }
  if (/估價|成本法|比較法|收益法|開發分析|折舊/.test(combined)) {
    return '不動產估價概要';
  }
  return String(rawSubject || '').trim() || CORE_SUBJECTS[0] || '土地法及相關稅法概要';
}

export function buildCombinedContentFromEntries(entries = []) {
  return (Array.isArray(entries) ? entries : [])
    .map((e) => {
      const head = e.title ? `【${e.title}】` : '';
      return [head, e.body || ''].filter(Boolean).join('\n');
    })
    .filter(Boolean)
    .join('\n\n---\n\n');
}

export function normalizeNotebooksWithBuiltIns(rawList = [], legacyNote = '') {
  const list = Array.isArray(rawList) ? rawList : [];

  const builtIns = BUILT_IN_SUBJECT_NOTEBOOKS.map((defNb, idx) => {
    const matched =
      list.find((item) => item?.id === defNb.id) ||
      list.find((item) => item?.subject === defNb.subject) ||
      null;

    const baseContent =
      typeof matched?.content === 'string'
        ? matched.content
        : idx === 0 && typeof legacyNote === 'string'
        ? legacyNote
        : '';

    const normalizedEntries = Array.isArray(matched?.entries)
      ? matched.entries
      : baseContent.trim()
      ? baseContent
          .trim()
          .split(/\n{2,}(?=【)/)
          .map((chunk, cIdx) => ({
            id: `init-${defNb.id}-${cIdx}`,
            title: `${defNb.title} 紀錄 ${cIdx + 1}`,
            source: '既有筆記',
            body: chunk.trim(),
            createdAt: '',
          }))
          .filter((x) => x.body)
      : [];

    return {
      ...defNb,
      content:
        normalizedEntries.length > 0
          ? buildCombinedContentFromEntries(normalizedEntries)
          : baseContent,
      entries: normalizedEntries,
      isBuiltIn: true,
    };
  });

  const builtInIds = new Set(builtIns.map((b) => b.id));
  const customBooks = list
    .filter((item) => item && !item.isBuiltIn && !builtInIds.has(item.id))
    .map((item, idx) => {
      const cContent = typeof item.content === 'string' ? item.content : '';
      const cEntries = Array.isArray(item.entries)
        ? item.entries
        : cContent.trim()
        ? [
            {
              id: `custom-init-${item.id || idx}`,
              title: item.title || '自訂筆記',
              source: '自訂筆記',
              body: cContent.trim(),
              createdAt: '',
            },
          ]
        : [];
      return {
        id: item.id || `nb-custom-${Date.now()}-${idx}`,
        title: item.title || `自訂筆記 ${idx + 1}`,
        subject: item.subject || CORE_SUBJECTS[0] || '土地法及相關稅法概要',
        isBuiltIn: false,
        content:
          cEntries.length > 0
            ? buildCombinedContentFromEntries(cEntries)
            : cContent,
        entries: cEntries,
      };
    });

  return [...builtIns, ...customBooks];
}

export function parseSnippetIntoEntry(snippet = '', fallbackSource = '快速收錄') {
  const clean = String(snippet || '').trim();
  const lines = clean.split('\n');
  const firstLine = String(lines[0] || '').trim();
  const hasBracketTitle = /^【.+】$/.test(firstLine);
  const title = hasBracketTitle
    ? firstLine.slice(1, -1).trim()
    : firstLine.slice(0, 36) || fallbackSource;
  const body = hasBracketTitle ? lines.slice(1).join('\n').trim() : clean;

  return {
    id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    source: fallbackSource,
    body: body || clean,
    createdAt: new Date().toISOString(),
  };
}
