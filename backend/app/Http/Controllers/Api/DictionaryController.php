<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Vocabulary;
use App\Models\Topic;
use App\Models\User;
use App\Models\UserVocabularyProgress;
use App\Models\CurriculumTerm;
use App\Models\PhrasalVerb;
use App\Services\GeminiApiService;

class DictionaryController extends Controller
{
    public function search(Request $request)
    {
        if (function_exists('session_write_close')) {
            @session_write_close();
        }
        $user = auth('sanctum')->user() ?? $request->user() ?? User::where('email', 'cuongphung1810@gmail.com')->first() ?? User::first();
        $userId = $user ? $user->id : 1;

        $q = trim($request->input('q', ''));
        $topicId = $request->input('topic_id', '');
        $pos = $request->input('part_of_speech', '');
        $status = $request->input('status', 'all');
        $level = $request->input('cefr_level', '');
        $letter = strtoupper(trim($request->input('letter', '')));
        $idRange = $request->input('id_range', '');
        $sort = $request->input('sort', 'default');
        $perPage = min(50, max(12, (int) $request->input('per_page', 24)));

        $query = Vocabulary::query();

        // 1. Text Search
        if (!empty($q)) {
            $query->where(function ($sub) use ($q) {
                $sub->where('word', 'like', "%{$q}%")
                    ->orWhere('meaning_vi', 'like', "%{$q}%")
                    ->orWhere('phonetic_us', 'like', "%{$q}%");
            });
        }

        // 2. Topic Filter
        if (!empty($topicId)) {
            $query->where('topic_id', $topicId);
        }

        // 3. Part of speech
        if (!empty($pos)) {
            $query->where('part_of_speech', 'like', "%{$pos}%");
        }

        // 4. CEFR Level
        if (!empty($level)) {
            $query->where('cefr_level', $level);
        }

        // 5. Alphabetical Letter filter (A-Z)
        if (!empty($letter) && strlen($letter) === 1 && ctype_alpha($letter)) {
            $query->where('word', 'like', "{$letter}%");
        }

        // 6. Sequential ID range (e.g. 1-100, 101-200)
        if (!empty($idRange) && str_contains($idRange, '-')) {
            [$minId, $maxId] = explode('-', $idRange);
            $query->whereBetween('id', [(int) $minId, (int) $maxId]);
        }

        // 7. Status filter
        if ($status !== 'all') {
            if ($status === 'unlearned') {
                $learnedIds = UserVocabularyProgress::where('user_id', $userId)
                    ->whereIn('status', ['learning', 'mastered'])
                    ->pluck('vocabulary_id');
                $query->whereNotIn('id', $learnedIds);
            } else {
                $targetIds = UserVocabularyProgress::where('user_id', $userId)
                    ->where('status', $status)
                    ->pluck('vocabulary_id');
                $query->whereIn('id', $targetIds);
            }
        }

        // 8. Sorting
        switch ($sort) {
            case 'alphabetical':
                $query->orderBy('word', 'asc');
                break;
            case 'alphabetical_desc':
                $query->orderBy('word', 'desc');
                break;
            case 'newest':
                $query->orderBy('id', 'desc');
                break;
            case 'frequency':
                // A1 first, then A2, B1, B2
                $query->orderByRaw("CASE WHEN cefr_level = 'A1' THEN 1 WHEN cefr_level = 'A2' THEN 2 WHEN cefr_level = 'B1' THEN 3 WHEN cefr_level = 'B2' THEN 4 WHEN cefr_level = 'C1' THEN 5 WHEN cefr_level = 'C2' THEN 6 ELSE 7 END ASC")->orderBy('id', 'asc');
                break;
            case 'default':
            default:
                $query->orderBy('id', 'asc');
                break;
        }

        $results = $query->paginate($perPage);

        // Attach user progress map
        $pageIds = collect($results->items())->pluck('id');
        $progressMap = UserVocabularyProgress::where('user_id', $userId)
            ->whereIn('vocabulary_id', $pageIds)
            ->get()
            ->keyBy('vocabulary_id');

        $transformed = collect($results->items())->map(function ($w) use ($progressMap) {
            $prog = $progressMap->get($w->id);
            return [
                'id' => $w->id,
                'word' => $w->word,
                'phonetic_us' => $w->phonetic_us,
                'part_of_speech' => $w->part_of_speech,
                'meaning_vi' => $w->meaning_vi,
                'example_en' => $w->example_en,
                'example_vi' => $w->example_vi,
                'audio_url' => $w->audio_url,
                'cefr_level' => $w->cefr_level,
                'topic_id' => $w->topic_id,
                'status' => $prog ? $prog->status : 'unlearned',
                'correct_count' => $prog ? $prog->correct_count : 0,
            ];
        });

        // Get topics for quick filter options
        $topics = Topic::select('id', 'name', 'icon')->orderBy('order_index')->get();

        return response()->json([
            'status' => 'success',
            'data' => [
                'current_page' => $results->currentPage(),
                'last_page' => $results->lastPage(),
                'total' => $results->total(),
                'per_page' => $results->perPage(),
                'items' => $transformed,
                'topics' => $topics,
            ],
        ]);
    }

    /**
     * Quick Lookup (Từ điển tra nhanh hai chiều Anh <-> Việt OxVocab)
     * GET /api/dictionary/lookup?q=resilient&direction=auto
     * Supports English -> Vietnamese AND Vietnamese (with/without diacritics) -> English.
     * Returns needs_ai=true when not found in internal dictionary or when query is a sentence.
     */
    public function lookup(Request $request, GeminiApiService $gemini)
    {
        $rawQ = trim((string) $request->query('q', ''));
        $q = mb_substr(preg_replace('/\s+/u', ' ', $rawQ), 0, 500, 'UTF-8');
        $requestedDirection = (string) $request->query('direction', 'auto');
        if (!in_array($requestedDirection, ['auto', 'en2vi', 'vi2en'], true)) {
            $requestedDirection = 'auto';
        }

        if ($q === '') {
            return response()->json([
                'status' => 'error',
                'message' => 'Vui lòng nhập từ hoặc câu cần tra.',
            ], 422);
        }

        $direction = $gemini->detectDirection($q, $requestedDirection);
        $detectedLang = $direction === 'vi2en' ? 'vi' : 'en';
        $lower = mb_strtolower($q, 'UTF-8');
        $wordTokens = preg_split('/\s+/u', $q, -1, PREG_SPLIT_NO_EMPTY);
        $wordCount = count($wordTokens);
        $isLongSentence = $wordCount >= 5 || (bool) preg_match('/[.?!;]/u', $q);

        $exact = null;
        $suggestions = collect();

        if ($direction === 'en2vi') {
            if (!$isLongSentence) {
                $exact = $this->findExactEnglish($lower);

                // Try basic English inflection stems for single words (running -> run, books -> book, studied -> study)
                if (!$exact && $wordCount === 1 && preg_match('/^[a-z]{4,}$/', $lower)) {
                    foreach ($this->generateEnglishStems($lower) as $stem) {
                        $stemMatch = $this->findExactEnglish($stem);
                        if ($stemMatch) {
                            $stemMatch['matched_lemma'] = $stem;
                            $stemMatch['queried_form'] = $q;
                            $exact = $stemMatch;
                            break;
                        }
                    }
                }

                $suggestions = Vocabulary::where('word', 'like', $q . '%')
                    ->whereRaw('LOWER(word) <> ?', [$lower])
                    ->orderByRaw('LENGTH(word) ASC')
                    ->take(6)
                    ->get(['id', 'word', 'phonetic_us', 'part_of_speech', 'cefr_level', 'meaning_vi', 'example_en', 'example_vi'])
                    ->values();

                if ($suggestions->count() < 6) {
                    $more = Vocabulary::where('word', 'like', '%' . $q . '%')
                        ->whereRaw('LOWER(word) <> ?', [$lower])
                        ->whereNotIn('id', $suggestions->pluck('id'))
                        ->take(6 - $suggestions->count())
                        ->get(['id', 'word', 'phonetic_us', 'part_of_speech', 'cefr_level', 'meaning_vi', 'example_en', 'example_vi']);
                    $suggestions = $suggestions->concat($more)->values();
                }
            }
        } else {
            // VIETNAMESE -> ENGLISH bidirectional dictionary search (accent-aware scoring)
            if (!$isLongSentence) {
                [$viExact, $viSuggestions] = $this->searchVietnameseToEnglish($q, $lower);
                $exact = $viExact;
                $suggestions = $viSuggestions;
            }
        }

        if ($exact) {
            $exact['direction'] = $direction;
            $exact['detected_lang'] = $detectedLang;
            $exact['source_text'] = $q;
            $exact['word_en'] = $exact['word'] ?? '';
            $exact['translated_text'] = $direction === 'vi2en'
                ? ($exact['word'] ?? '')
                : ($exact['meaning_vi'] ?? '');
        }

        return response()->json([
            'status' => 'success',
            'data' => [
                'query' => $q,
                'direction' => $direction,
                'detected_lang' => $detectedLang,
                'is_sentence' => $isLongSentence,
                'needs_ai' => $exact === null,
                'exact' => $exact,
                'suggestions' => $suggestions,
            ],
        ]);
    }

    protected function findExactEnglish(string $lower): ?array
    {
        $vocab = Vocabulary::whereRaw('LOWER(word) = ?', [$lower])->first();
        if ($vocab) {
            return [
                'id' => $vocab->id,
                'source' => 'oxford_3000',
                'word' => $vocab->word,
                'phonetic_us' => $vocab->phonetic_us,
                'part_of_speech' => $vocab->part_of_speech,
                'cefr_level' => $vocab->cefr_level,
                'meaning_vi' => $vocab->meaning_vi,
                'example_en' => $vocab->example_en,
                'example_vi' => $vocab->example_vi,
                'audio_url' => $vocab->audio_url,
            ];
        }

        $term = CurriculumTerm::whereRaw('LOWER(term) = ?', [$lower])->first();
        if ($term) {
            $examples = $term->examples ? array_values(array_filter(array_map('trim', explode('|', (string) $term->examples)))) : [];
            return [
                'id' => $term->id,
                'source' => 'curriculum',
                'word' => $term->term,
                'phonetic_us' => '',
                'part_of_speech' => $term->part_of_speech,
                'cefr_level' => '',
                'meaning_vi' => $term->definition,
                'example_en' => $examples[0] ?? '',
                'example_vi' => '',
                'pattern' => $term->pattern,
            ];
        }

        $phrase = PhrasalVerb::whereRaw('LOWER(phrase) = ?', [$lower])->first();
        if ($phrase) {
            return [
                'id' => $phrase->id,
                'source' => 'phrasal_verb',
                'word' => $phrase->phrase,
                'phonetic_us' => '',
                'part_of_speech' => $phrase->type,
                'cefr_level' => $phrase->cefr_level,
                'meaning_vi' => $phrase->meaning_vi,
                'example_en' => $phrase->example_en,
                'example_vi' => $phrase->example_vi,
            ];
        }

        return null;
    }

    protected function generateEnglishStems(string $lower): array
    {
        $stems = [];
        if (str_ends_with($lower, 'ies') && strlen($lower) > 4) {
            $stems[] = substr($lower, 0, -3) . 'y';
        }
        if (str_ends_with($lower, 'es') && strlen($lower) > 3) {
            $stems[] = substr($lower, 0, -2);
        }
        if (str_ends_with($lower, 's') && !str_ends_with($lower, 'ss') && strlen($lower) > 3) {
            $stems[] = substr($lower, 0, -1);
        }
        if (str_ends_with($lower, 'ied') && strlen($lower) > 4) {
            $stems[] = substr($lower, 0, -3) . 'y';
        }
        if (str_ends_with($lower, 'ed') && strlen($lower) > 4) {
            $base = substr($lower, 0, -2);
            $stems[] = $base;
            $stems[] = $base . 'e';
            if (strlen($base) >= 3 && substr($base, -1) === substr($base, -2, 1)) {
                $stems[] = substr($base, 0, -1);
            }
        }
        if (str_ends_with($lower, 'ing') && strlen($lower) > 5) {
            $base = substr($lower, 0, -3);
            $stems[] = $base;
            $stems[] = $base . 'e';
            if (strlen($base) >= 3 && substr($base, -1) === substr($base, -2, 1)) {
                $stems[] = substr($base, 0, -1);
            }
        }
        return array_values(array_unique(array_filter($stems)));
    }

    protected function stripVietnameseDiacritics(string $str): string
    {
        $str = mb_strtolower($str, 'UTF-8');
        $map = [
            '/[àáạảãâầấậẩẫăằắặẳẵ]/u' => 'a',
            '/[èéẹẻẽêềếệểễ]/u' => 'e',
            '/[ìíịỉĩ]/u' => 'i',
            '/[òóọỏõôồốộổỗơờớợởỡ]/u' => 'o',
            '/[ùúụủũưừứựửữ]/u' => 'u',
            '/[ỳýỵỷỹ]/u' => 'y',
            '/đ/u' => 'd',
        ];
        return preg_replace(array_keys($map), array_values($map), $str);
    }

    protected function searchVietnameseToEnglish(string $q, string $lower): array
    {
        $hasDiacritics = (bool) preg_match('/[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựýỳỷỹỵ]/iu', $lower);
        $queryAscii = $this->stripVietnameseDiacritics($lower);

        $candidates = collect();

        $vocabs = Vocabulary::where('meaning_vi', 'like', '%' . $q . '%')
            ->take(40)
            ->get(['id', 'word', 'phonetic_us', 'part_of_speech', 'cefr_level', 'meaning_vi', 'example_en', 'example_vi', 'audio_url']);

        foreach ($vocabs as $v) {
            $candidates->push([
                'id' => $v->id,
                'source' => 'oxford_3000',
                'word' => $v->word,
                'phonetic_us' => $v->phonetic_us,
                'part_of_speech' => $v->part_of_speech,
                'cefr_level' => $v->cefr_level,
                'meaning_vi' => $v->meaning_vi,
                'example_en' => $v->example_en,
                'example_vi' => $v->example_vi,
                'audio_url' => $v->audio_url,
            ]);
        }

        $phrases = PhrasalVerb::where('meaning_vi', 'like', '%' . $q . '%')
            ->take(15)
            ->get(['id', 'phrase', 'type', 'cefr_level', 'meaning_vi', 'example_en', 'example_vi']);

        foreach ($phrases as $p) {
            $candidates->push([
                'id' => $p->id,
                'source' => 'phrasal_verb',
                'word' => $p->phrase,
                'phonetic_us' => '',
                'part_of_speech' => $p->type,
                'cefr_level' => $p->cefr_level,
                'meaning_vi' => $p->meaning_vi,
                'example_en' => $p->example_en,
                'example_vi' => $p->example_vi,
            ]);
        }

        $terms = CurriculumTerm::where('definition', 'like', '%' . $q . '%')
            ->take(15)
            ->get(['id', 'term', 'part_of_speech', 'definition', 'examples', 'pattern']);

        foreach ($terms as $t) {
            $examples = $t->examples ? array_values(array_filter(array_map('trim', explode('|', (string) $t->examples)))) : [];
            $candidates->push([
                'id' => $t->id,
                'source' => 'curriculum',
                'word' => $t->term,
                'phonetic_us' => '',
                'part_of_speech' => $t->part_of_speech,
                'cefr_level' => '',
                'meaning_vi' => $t->definition,
                'example_en' => $examples[0] ?? '',
                'example_vi' => '',
                'pattern' => $t->pattern,
            ]);
        }

        $scored = [];
        $quotedLower = preg_quote($lower, '/');
        foreach ($candidates as $cand) {
            $meaning = trim((string) ($cand['meaning_vi'] ?? ''));
            if ($meaning === '') {
                continue;
            }
            $meaningLower = preg_replace('/\([^)]*\)/u', '', mb_strtolower($meaning, 'UTF-8'));
            $segments = array_values(array_filter(array_map('trim', preg_split('/[,;\/]+/u', $meaningLower))));

            $score = 0;
            foreach ($segments as $seg) {
                $segClean = preg_replace('/^(sự|cái|con|việc|tính|người|làm)\s+/u', '', $seg);
                if ($seg === $lower) {
                    $score = max($score, 100);
                } elseif ($segClean === $lower) {
                    $score = max($score, 90);
                } elseif (!$hasDiacritics && $this->stripVietnameseDiacritics($seg) === $queryAscii) {
                    $score = max($score, 85);
                } elseif (preg_match('/(?<!\p{L})' . $quotedLower . '(?!\p{L})/u', $seg)) {
                    // Whole-word Vietnamese match with exact diacritics
                    $segWordCount = count(preg_split('/\s+/u', $seg, -1, PREG_SPLIT_NO_EMPTY));
                    $qWordCount = count(preg_split('/\s+/u', $lower, -1, PREG_SPLIT_NO_EMPTY));
                    if ($segWordCount <= $qWordCount + 1) {
                        $score = max($score, 75);
                    } else {
                        $score = max($score, 45);
                    }
                }
            }

            if ($score > 0) {
                // Slight preference for core oxford_3000 entries on tie
                $sourceBonus = $cand['source'] === 'oxford_3000' ? 2 : 0;
                $scored[] = ['score' => $score + $sourceBonus, 'item' => $cand];
            }
        }

        usort($scored, fn ($a, $b) => $b['score'] <=> $a['score']);

        // Deduplicate by lowercase English word
        $unique = [];
        $seenWords = [];
        foreach ($scored as $row) {
            $wk = mb_strtolower((string) $row['item']['word'], 'UTF-8');
            if (isset($seenWords[$wk])) {
                continue;
            }
            $seenWords[$wk] = true;
            $unique[] = $row;
        }

        $exact = null;
        $suggestions = collect();

        if (!empty($unique) && $unique[0]['score'] >= 85) {
            $exact = $unique[0]['item'];
            $suggestions = collect(array_slice($unique, 1, 6))->map(fn ($r) => $r['item'])->values();
        } else {
            // No strict exact Vietnamese meaning match -> let AI translate thoroughly, while still offering related DB hints
            $suggestions = collect(array_slice($unique, 0, 6))->map(fn ($r) => $r['item'])->values();
        }

        return [$exact, $suggestions];
    }
}
