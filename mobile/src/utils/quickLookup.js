import { getAllCefrWords } from '../data/cefrLoader';

let indexedCefrMap = null;

function ensureLocalIndex() {
  if (indexedCefrMap) return indexedCefrMap;
  indexedCefrMap = new Map();
  const list = getAllCefrWords();
  list.forEach((item) => {
    const key = String(item.word || item.english || '').trim().toLowerCase();
    if (key && !indexedCefrMap.has(key)) {
      indexedCefrMap.set(key, item);
    }
  });
  return indexedCefrMap;
}

export function normalizeLookupQuery(text) {
  return String(text || '')
    .replace(/^[^a-zA-ZÀ-ỹ0-9'-]+|[^a-zA-ZÀ-ỹ0-9'-]+$/g, '')
    .trim();
}

export function isLikelyVietnamese(text) {
  return /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/.test(
    String(text || '')
  );
}

export function findLocalDictionaryMatch(query) {
  const clean = normalizeLookupQuery(query).toLowerCase();
  if (!clean) return null;
  const idx = ensureLocalIndex();
  if (idx.has(clean)) return idx.get(clean);
  if (isLikelyVietnamese(clean)) {
    for (const item of idx.values()) {
      const vi = String(item.meaningVi || item.meaning_vi || item.meaning || '').toLowerCase();
      if (!vi) continue;
      if (vi === clean || vi.split(/[,;/]/).some((part) => part.trim() === clean) || vi.includes(clean)) {
        return item;
      }
    }
  }
  for (const [k, item] of idx.entries()) {
    if (k.startsWith(clean)) return item;
  }
  return null;
}

export function extractTappableTokens(text) {
  const raw = String(text || '');
  return raw.split(/(\s+)/);
}
