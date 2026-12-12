import cefrManifest from './cefr/manifest.json';
import a1Data from './cefr/a1.json';
import a2Data from './cefr/a2.json';
import b1Data from './cefr/b1.json';
import b2Data from './cefr/b2.json';
import c1Data from './cefr/c1.json';
import c2Data from './cefr/c2.json';
import dictationDataset from './dictation_dataset.json';
import { normalizeFlashcard, normalizeDictationLesson } from '../utils/normalizers';

const LEVEL_DATA_MAP = {
  a1: a1Data,
  A1: a1Data,
  a2: a2Data,
  A2: a2Data,
  b1: b1Data,
  B1: b1Data,
  b2: b2Data,
  B2: b2Data,
  c1: c1Data,
  C1: c1Data,
  c2: c2Data,
  C2: c2Data,
};

const LEVEL_IDS = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];

export function getCefrManifest() {
  return cefrManifest;
}

export function getCefrLevels() {
  if (Array.isArray(cefrManifest?.levels) && cefrManifest.levels.length > 0) {
    return cefrManifest.levels;
  }
  return LEVEL_IDS.map((id) => {
    const raw = LEVEL_DATA_MAP[id] || {};
    return {
      id,
      code: raw.code || id.toUpperCase(),
      title: raw.title || `Từ vựng ${id.toUpperCase()}`,
      description: raw.description || '',
      color: raw.color || '#00b074',
      total_words: raw.total_words || 0,
      total_lessons: raw.total_lessons || (Array.isArray(raw.lessons) ? raw.lessons.length : 0),
    };
  });
}

export function getCefrLevelDetail(levelId) {
  const key = String(levelId || 'a1').toLowerCase();
  return LEVEL_DATA_MAP[key] || LEVEL_DATA_MAP.a1;
}

export function getCefrLessonsByLevel(levelId) {
  const raw = getCefrLevelDetail(levelId);
  if (!raw || !Array.isArray(raw.lessons)) return [];
  const levelCode = raw.code || String(levelId || 'a1').toUpperCase();
  return raw.lessons.map((lesson, idx) => {
    const lessonNum = Number(lesson.lesson_number || idx + 1);
    const words = Array.isArray(lesson.words)
      ? lesson.words.map((w, wIdx) =>
          normalizeFlashcard(
            {
              ...w,
              lesson_number: lessonNum,
              lesson: lessonNum,
              level_code: w.level_code || levelCode,
              cefr_level: w.cefr_level || w.level_code || levelCode,
              category_label: `TỪ VỰNG ${levelCode} • BÀI ${lessonNum}`,
            },
            { fallbackId: `${levelCode.toLowerCase()}_l${lessonNum}_${wIdx + 1}` }
          )
        )
      : [];
    return {
      lesson_number: lessonNum,
      title: lesson.title || `Bài ${lessonNum}`,
      word_count: lesson.word_count || words.length,
      words,
    };
  });
}

export function getCefrLessonWords(levelId, lessonNumber = 1) {
  const lessons = getCefrLessonsByLevel(levelId);
  const targetNum = Number(lessonNumber || 1);
  const found = lessons.find((l) => l.lesson_number === targetNum);
  return found ? found.words : lessons[0]?.words || [];
}

export function getCefrWordsByLevel(levelId) {
  const raw = getCefrLevelDetail(levelId);
  if (!raw) return [];
  const levelCode = raw.code || String(levelId || 'a1').toUpperCase();

  if (Array.isArray(raw.lessons) && raw.lessons.length > 0) {
    return getCefrLessonsByLevel(levelId).flatMap((lesson) => lesson.words);
  }
  const flat = Array.isArray(raw) ? raw : Array.isArray(raw.words) ? raw.words : [];
  return flat.map((w, idx) =>
    normalizeFlashcard(
      {
        ...w,
        level_code: w.level_code || levelCode,
        cefr_level: w.cefr_level || w.level_code || levelCode,
      },
      { fallbackId: `${levelCode.toLowerCase()}_${idx + 1}` }
    )
  );
}

export function getAllCefrWords() {
  return LEVEL_IDS.flatMap((lvl) => getCefrWordsByLevel(lvl));
}

export function getDictationCategories() {
  if (Array.isArray(dictationDataset?.categories)) {
    return dictationDataset.categories;
  }
  return [];
}

export function getLocalDictationTips() {
  if (Array.isArray(dictationDataset?.tips)) {
    return dictationDataset.tips;
  }
  return [];
}

export function getLocalDictationLessons() {
  const rawLessons = Array.isArray(dictationDataset?.lessons)
    ? dictationDataset.lessons
    : Array.isArray(dictationDataset)
    ? dictationDataset
    : [];
  return rawLessons.map((lesson, idx) => normalizeDictationLesson(lesson, idx));
}

// Backward-compatible alias used across older mobile imports
export function getLocalDictationDataset() {
  return getLocalDictationLessons();
}
