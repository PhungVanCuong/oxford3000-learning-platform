import React, { useMemo } from 'react';
import QuizEngine from './QuizEngine';
import { normalizeFlashcard } from '../utils/normalizers';

function buildQuestionsFromWords(words = [], count = 10) {
  const valid = (Array.isArray(words) ? words : [])
    .map((w, i) => normalizeFlashcard(w, { fallbackId: `sq_${i}` }))
    .filter((w) => w && w.word && w.meaningVi);
  if (valid.length === 0) return [];
  const shuffled = [...valid].sort(() => Math.random() - 0.5).slice(0, Math.min(count, valid.length));
  return shuffled.map((item, idx) => {
    const correct = item.meaningVi;
    const distractors = valid
      .filter((other) => other.meaningVi !== correct)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((d) => d.meaningVi);
    const options = Array.from(new Set([correct, ...distractors])).sort(() => Math.random() - 0.5);
    const explainParts = [];
    if (item.ipa) explainParts.push(`IPA: ${item.ipa}`);
    if (item.exampleEn) explainParts.push(`VD: "${item.exampleEn}"`);
    if (item.exampleVi) explainParts.push(`→ ${item.exampleVi}`);
    return {
      id: item.id || `sq_${idx}`,
      word: item.word,
      audio_text: item.word,
      question: `Nghĩa tiếng Việt của "${item.word}" ${item.ipa ? `(${item.ipa})` : ''} là gì?`,
      correct_answer: correct,
      options,
      explanation: explainParts.join(' • '),
    };
  });
}

export default function StudioQuizPanel({ words = [], questionCount = 10, onCompleted }) {
  const questions = useMemo(() => buildQuestionsFromWords(words, questionCount), [words, questionCount]);
  return <QuizEngine questions={questions} onFinish={onCompleted} />;
}
