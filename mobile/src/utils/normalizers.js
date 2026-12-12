/**
 * Tập trung chuẩn hóa 1-1 dữ liệu giữa Laravel Backend API, static JSON (CEFR/Dictation)
 * và mọi màn hình/component Mobile để không bao giờ bị mất nghĩa tiếng Việt hay ví dụ.
 */

export function stripHtml(html) {
  if (!html) return '';
  return String(html)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h1|h2|h3|h4|h5|h6)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function safeJsonParse(value, fallback = null) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(String(value));
  } catch {
    return fallback;
  }
}

export function extractExamplesList(rawExamples) {
  if (!rawExamples) return [];
  if (Array.isArray(rawExamples)) {
    return rawExamples.map((s) => String(s || '').trim()).filter(Boolean);
  }
  return String(rawExamples)
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Chuẩn hóa mọi item thẻ từ vựng từ:
 * - Curriculum Stage (`/api/curriculum/{id}/stage/{stage}`) -> { term, definition, part_of_speech, pattern, examples, is_remembered, is_learning }
 * - Daily Study (`/api/daily-study/day/{day}`) -> { word, phonetic_us, part_of_speech, meaning_vi, example_en, example_vi, cefr_level, status }
 * - Topic Detail (`/api/topics/{id}`) -> { word, phonetic_us, part_of_speech, meaning_vi, example_en, example_vi, cefr_level, status }
 * - CEFR Static JSON (`a1..c2.json`) -> { id, term, definition, meaning_vi, part_of_speech, pattern, example_en, example_vi, level_code }
 * - Phrasal Verbs (`/api/phrasal-verbs`) -> { id, phrase, type, category, meaning_vi, example_en, example_vi, cefr_level, status }
 * - Notebook / Review -> { id, word, ipa, meaning_vi, example_en, example_vi, ... }
 */
export function normalizeFlashcard(raw, options = {}) {
  if (!raw || typeof raw !== 'object') return null;

  const word = String(
    raw.word ?? raw.term ?? raw.english ?? raw.phrase ?? raw.front ?? ''
  ).trim();

  const ipa = String(
    raw.phonetic_us ?? raw.ipa ?? raw.phonetic ?? raw.pronunciation ?? raw.uk_ipa ?? ''
  ).trim();

  const partOfSpeech = String(
    raw.part_of_speech ?? raw.pos ?? raw.word_type ?? raw.type ?? ''
  ).trim();

  // Ưu tiên tuyệt đối nghĩa tiếng Việt từ mọi nguồn (meaning_vi, vietnamese, definition của curriculum...)
  const meaningVi = String(
    raw.meaning_vi ??
      raw.vietnamese ??
      raw.vi ??
      raw.meaning ??
      raw.translation ??
      raw.definition_vi ??
      raw.definition ??
      raw.back ??
      raw.nghia ??
      ''
  ).trim();

  // Nếu vừa có meaning_vi vừa có definition khác nhau (như CEFR JSON có cả definition tiếng Anh lẫn meaning_vi tiếng Việt)
  const rawDef = String(raw.definition || '').trim();
  const definitionEn = rawDef && rawDef !== meaningVi ? rawDef : '';

  const examplesList = extractExamplesList(raw.examples);

  const exampleEn = String(
    raw.example_en ??
      raw.example ??
      raw.example_sentence ??
      raw.sample_en ??
      examplesList[0] ??
      ''
  ).trim();

  const exampleVi = String(
    raw.example_vi ??
      raw.example_meaning ??
      raw.example_translation ??
      raw.sample_vi ??
      raw.example_vietnamese ??
      ''
  ).trim();

  const pattern = String(raw.pattern ?? raw.structure ?? '').trim();
  const note = String(raw.note ?? raw.notes ?? raw.memory_tip ?? raw.explanation ?? '').trim();
  const cefrLevel = String(raw.cefr_level ?? raw.level_code ?? raw.level ?? '').trim().toUpperCase();
  const categoryLabel = String(
    raw.category_label ??
      (raw.topic_title ? `CHỦ ĐỀ • ${String(raw.topic_title).toUpperCase()}` : '') ??
      raw.category ??
      ''
  ).trim();

  let status = raw.status || null;
  if (!status) {
    if (raw.is_remembered === true || raw.mastered === true) status = 'mastered';
    else if (raw.is_learning === true) status = 'learning';
  }

  return {
    ...raw,
    id: raw.id ?? options.fallbackId ?? word,
    // Canonical camelCase properties
    word,
    english: word,
    term: word,
    ipa,
    phonetic: ipa,
    phonetic_us: ipa,
    partOfSpeech,
    part_of_speech: partOfSpeech,
    meaningVi,
    meaning_vi: meaningVi,
    meaning: meaningVi,
    definitionEn,
    exampleEn,
    example_en: exampleEn,
    example: exampleEn,
    exampleVi,
    example_vi: exampleVi,
    examplesList,
    pattern,
    note,
    cefrLevel,
    cefr_level: cefrLevel,
    categoryLabel,
    status,
    isMastered: status === 'mastered' || status === 'remembered' || raw.is_remembered === true,
    isLearning: status === 'learning' || status === 'needs_review' || raw.is_learning === true,
    audioUrl: raw.audio_url || raw.audioUrl || '',
  };
}

export function normalizeVocabItem(raw, options = {}) {
  return normalizeFlashcard(raw, options);
}

export function normalizePhrasalVerb(raw, idx = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const card = normalizeFlashcard(
    {
      ...raw,
      word: raw.phrase || raw.word || raw.term || '',
      part_of_speech: raw.type || raw.part_of_speech || 'Phrasal Verb',
    },
    { fallbackId: raw.id ?? `pv_${idx}` }
  );
  return {
    ...card,
    phrase: card.word,
    type: raw.type || 'phrasal_verb',
    category: raw.category || 'General',
    part_number: Number(raw.part_number || 1),
    componentWords: safeJsonParse(raw.component_words_json, []),
  };
}

export function normalizeDictationChallenge(raw, idx = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const sentence = String(
    raw.content ?? raw.sentence ?? raw.text ?? raw.english ?? raw.example_en ?? ''
  ).trim();
  const meaning = String(
    raw.vietnamese ?? raw.meaning_vi ?? raw.meaning ?? raw.translation ?? raw.vi ?? ''
  ).trim();
  return {
    ...raw,
    id: raw.id ?? `ch_${idx + 1}`,
    position: Number(raw.position ?? idx + 1),
    content: sentence,
    sentence,
    vietnamese: meaning,
    meaning,
    meaning_vi: meaning,
    timeStart: raw.timeStart ?? raw.time_start ?? null,
    timeEnd: raw.timeEnd ?? raw.time_end ?? null,
    hint: raw.hint || '',
  };
}

export function normalizeDictationLesson(raw, idx = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const rawChallenges = Array.isArray(raw.challenges)
    ? raw.challenges
    : Array.isArray(raw.sentences)
    ? raw.sentences
    : Array.isArray(raw.items)
    ? raw.items
    : [];
  const challenges = rawChallenges
    .map((ch, cIdx) => normalizeDictationChallenge(ch, cIdx))
    .filter((ch) => ch && ch.sentence);

  return {
    ...raw,
    id: raw.id ?? raw.slug ?? `dict_${idx + 1}`,
    slug: raw.slug || String(raw.id || `dict_${idx + 1}`),
    categoryId: raw.categoryId ?? raw.category_id ?? 'general',
    categoryName: raw.categoryName ?? raw.category_name ?? 'Luyện nghe',
    title: raw.title || `Bài nghe ${idx + 1}`,
    level: raw.level || 'A2',
    color: raw.color || '#00b074',
    audioSrc: raw.audioSrc || raw.audio_src || raw.audio_url || '',
    totalChallenges: Number(raw.totalChallenges ?? raw.total_challenges ?? challenges.length),
    challenges,
    sentences: challenges,
    fullTranscript: raw.fullTranscript || raw.full_transcript || '',
    progressPercent: Number(raw.progress_percent ?? 0),
    completedCount: Number(raw.completed_count ?? 0),
  };
}

export function normalizeGrammarLesson(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const rawExamples = Array.isArray(raw.examples)
    ? raw.examples
    : safeJsonParse(raw.examples_json, []);
  const examples = (Array.isArray(rawExamples) ? rawExamples : []).map((ex) => {
    if (typeof ex === 'string') return { en: ex, vi: '' };
    return {
      en: String(ex?.en ?? ex?.english ?? ex?.sentence ?? '').trim(),
      vi: String(ex?.vi ?? ex?.vietnamese ?? ex?.meaning ?? ex?.translation ?? '').trim(),
    };
  });

  const exercisesObj =
    (raw.exercises && typeof raw.exercises === 'object' ? raw.exercises : null) ||
    safeJsonParse(raw.exercises_json, {}) ||
    {};

  return {
    ...raw,
    id: raw.id,
    title: raw.title || '',
    slug: raw.slug || '',
    level: String(raw.level || 'B1').toUpperCase(),
    summary: raw.summary || '',
    topicName: raw.topic_name || '',
    badgeColor: raw.badge_color || '#00b074',
    formulaPositive: raw.formula_positive || '',
    formulaNegative: raw.formula_negative || '',
    formulaQuestion: raw.formula_question || '',
    theoryText: stripHtml(raw.theory_html || raw.theory || ''),
    activePassiveText: stripHtml(raw.active_passive_html || ''),
    pronunciationNotes: stripHtml(raw.pronunciation_notes || ''),
    examples,
    exercises: {
      practiceWords: Array.isArray(exercisesObj.practice_words_ed_s)
        ? exercisesObj.practice_words_ed_s
        : [],
      translations: Array.isArray(exercisesObj.translations) ? exercisesObj.translations : [],
      verbConjugations: Array.isArray(exercisesObj.verb_conjugations)
        ? exercisesObj.verb_conjugations
        : [],
      sentenceBuildings: Array.isArray(exercisesObj.sentence_buildings)
        ? exercisesObj.sentence_buildings
        : [],
    },
    questionsCount: Number(raw.questions_count ?? 0),
    isCompleted: Boolean(raw.is_completed),
    bestScore: Number(raw.best_score ?? 0),
  };
}

export function normalizeIpaSound(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const parsedExamples = safeJsonParse(raw.examples_json, []);
  const examples = Array.isArray(parsedExamples)
    ? parsedExamples.map((ex) => {
        if (typeof ex === 'string') return { word: ex, ipa: '', meaning: '' };
        return {
          word: String(ex?.word ?? ex?.term ?? '').trim(),
          ipa: String(ex?.ipa ?? ex?.phonetic ?? '').trim(),
          meaning: String(ex?.meaning ?? ex?.meaning_vi ?? ex?.vi ?? '').trim(),
        };
      })
    : [];
  return {
    ...raw,
    id: raw.id,
    symbol: raw.symbol || '',
    category: raw.category || '',
    voicedType: raw.voiced_type || '',
    mouthGuideVi: raw.mouth_guide_vi || '',
    examples,
  };
}

export function normalizeLearningTip(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    ...raw,
    id: raw.id,
    title: raw.title || '',
    category: raw.category || 'Mẹo học tập',
    contentText: stripHtml(raw.content_html || raw.content || ''),
  };
}

export function normalizeHistoryItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const payload =
    raw.detail_payload && typeof raw.detail_payload === 'object'
      ? raw.detail_payload
      : safeJsonParse(raw.detail_payload, null);
  return {
    ...raw,
    id: raw.id,
    moduleType: raw.module_type || raw.activity_type || 'flashcard_3d',
    title: raw.title || 'Bài học OxVocab',
    subtitle: raw.subtitle || raw.category || '',
    status: raw.status || 'completed',
    score: Number(raw.score ?? 0),
    maxScore: Number(raw.max_score ?? raw.total_items ?? 0),
    correctCount: Number(raw.correct_count ?? raw.score ?? 0),
    totalItems: Number(raw.total_items ?? 0),
    accuracyPercent: Number(raw.accuracy_percent ?? 0),
    xpEarned: Number(raw.xp_earned ?? 0),
    detailPayload: payload,
    actionUrl: raw.action_url || raw.route_path || '',
    createdAt: raw.created_at || '',
  };
}

export function normalizeArenaRoom(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    ...raw,
    id: raw.id,
    roomCode: raw.room_code || raw.code || '',
    roomName: raw.room_name || raw.title || raw.name || 'Phòng Đấu trường',
    hostName: raw.host_name || raw.host?.name || 'Chủ phòng',
    hostEmail: raw.host_email || raw.host?.email || '',
    status: raw.status || 'waiting',
    cefrLevel: raw.cefr_level || 'ALL',
    participantsCount: Number(raw.participants_count ?? raw.players_count ?? 0),
    maxPlayers: Number(raw.max_players ?? 10),
    questionCount: Number(raw.total_questions ?? raw.question_count ?? 10),
    timePerQuestion: Number(raw.time_per_question ?? 15),
    hasPassword: Boolean(raw.has_password || raw.is_private),
  };
}

export function normalizeUser(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    ...raw,
    id: raw.id,
    name: raw.name || 'Học viên',
    email: raw.email || '',
    role: String(raw.role || (raw.is_admin ? 'admin' : 'user')).toLowerCase(),
    isLocked: Boolean(raw.is_locked),
    permissions: Array.isArray(raw.permissions) ? raw.permissions : [],
    xpPoints: Number(raw.xp_points ?? raw.xp ?? 0),
    streakDays: Number(raw.streak_days ?? 0),
    masteredWords: Number(raw.total_mastered_words ?? raw.mastered_words ?? 0),
    completedGrammars: Number(raw.completed_grammars ?? 0),
    totalQuizzes: Number(raw.total_quizzes ?? 0),
    avgAccuracy: Number(raw.avg_accuracy ?? 0),
  };
}
