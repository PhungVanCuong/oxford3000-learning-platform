import cefrManifest from './cefr/manifest.json';
import a1Words from './cefr/a1.json';
import a2Words from './cefr/a2.json';
import b1Words from './cefr/b1.json';
import b2Words from './cefr/b2.json';
import c1Words from './cefr/c1.json';
import c2Words from './cefr/c2.json';
import dictationDataset from './dictation_dataset.json';

const LEVEL_DATA_MAP = {
  a1: a1Words,
  A1: a1Words,
  a2: a2Words,
  A2: a2Words,
  b1: b1Words,
  B1: b1Words,
  b2: b2Words,
  B2: b2Words,
  c1: c1Words,
  C1: c1Words,
  c2: c2Words,
  C2: c2Words,
};

export function getCefrManifest() {
  return cefrManifest;
}

export function getCefrLevels() {
  return Array.isArray(cefrManifest?.levels) ? cefrManifest.levels : [];
}

export function getCefrWordsByLevel(levelId) {
  const raw = LEVEL_DATA_MAP[String(levelId || 'a1').toLowerCase()];
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.words)) return raw.words;
  return [];
}

export function getAllCefrWords() {
  return ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'].flatMap((lvl) =>
    getCefrWordsByLevel(lvl).map((w) => ({
      ...w,
      cefr_level: w.cefr_level || lvl.toUpperCase(),
    }))
  );
}

export function getLocalDictationDataset() {
  return Array.isArray(dictationDataset) ? dictationDataset : [];
}
