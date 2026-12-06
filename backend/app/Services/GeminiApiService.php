<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use App\Models\Vocabulary;
use App\Models\PhrasalVerb;
use App\Models\CurriculumTerm;

class GeminiApiService
{
    protected ?string $apiKey;
    protected string $baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models';

    public function __construct()
    {
        $this->apiKey = config('services.gemini.api_key') ?? env('GEMINI_API_KEY');
    }

    /**
     * Tự động sinh câu ví dụ song ngữ Anh - Việt cho từ vựng
     */
    public function generateExamples(string $word, string $partOfSpeech, string $meaningVi): array
    {
        if (empty($this->apiKey)) {
            return [
                'example_en' => "This is a practical example sentence using the word {$word}.",
                'example_vi' => "Đây là câu ví dụ thực tế sử dụng từ {$word} ({$meaningVi}).",
                'source' => 'fallback',
            ];
        }

        $prompt = "Bạn là chuyên gia giảng dạy từ vựng tiếng Anh Oxford. Hãy tạo đúng 01 câu ví dụ tiếng Anh tự nhiên, thực tế chứa từ '{$word}' (loại từ: {$partOfSpeech}, nghĩa tiếng Việt: '{$meaningVi}') và câu dịch tiếng Việt chuẩn xác.\n"
            . "Chỉ trả về duy nhất định dạng JSON thuần túy (không markdown, không giải thích thêm):\n"
            . "{\"example_en\": \"...\", \"example_vi\": \"...\"}";

        try {
            $response = Http::timeout(10)->post("{$this->baseUrl}/gemini-2.5-flash:generateContent?key={$this->apiKey}", [
                'contents' => [
                    [
                        'parts' => [
                            ['text' => $prompt]
                        ]
                    ]
                ],
                'generationConfig' => [
                    'temperature' => 0.4,
                    'maxOutputTokens' => 200,
                ]
            ]);

            if ($response->successful()) {
                $content = $response->json('candidates.0.content.parts.0.text', '');
                // Clean markdown code blocks if any
                $cleaned = preg_replace('/```json\s*|\s*```/', '', trim($content));
                $json = json_decode($cleaned, true);

                if (is_array($json) && !empty($json['example_en']) && !empty($json['example_vi'])) {
                    return [
                        'example_en' => trim($json['example_en']),
                        'example_vi' => trim($json['example_vi']),
                        'source' => 'gemini_ai',
                    ];
                }
            }
        } catch (\Exception $e) {
            Log::warning('Gemini API generateExamples failed: ' . $e->getMessage());
        }

        return [
            'example_en' => "Learning how to use '{$word}' properly will improve your English fluency.",
            'example_vi' => "Học cách sử dụng từ '{$word}' ({$meaningVi}) đúng chuẩn sẽ nâng cao độ lưu loát tiếng Anh của bạn.",
            'source' => 'fallback',
        ];
    }

    /**
     * Nhận diện ngôn ngữ đầu vào để tự động chọn chiều dịch Anh -> Việt hoặc Việt -> Anh
     */
    public function detectDirection(string $text, string $requested = 'auto'): string
    {
        if (in_array($requested, ['en2vi', 'vi2en'], true)) {
            return $requested;
        }

        $trimmed = trim($text);
        if ($trimmed === '') {
            return 'en2vi';
        }

        // 1. Có dấu tiếng Việt đặc trưng -> chắc chắn là Việt -> Anh
        if (preg_match('/[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựýỳỷỹỵ]/iu', $trimmed)) {
            return 'vi2en';
        }

        // 2. Nhận diện cụm từ tiếng Việt không dấu phổ biến (từ 2 từ trở lên)
        $tokens = preg_split('/[^\p{L}]+/u', mb_strtolower($trimmed, 'UTF-8'), -1, PREG_SPLIT_NO_EMPTY);
        if (count($tokens) >= 2) {
            $viMarkers = [
                'khong', 'toi', 'ban', 'minh', 'chung', 'nguoi', 'hoc', 'tieng', 'viet',
                'chao', 'cam', 'xin', 'ngay', 'thang', 'nam', 'nha', 'lam', 'viec', 'di',
                'cua', 'cho', 'voi', 'nhung', 'duoc', 'rat', 'nhieu', 'muon', 'biet',
                'thich', 'yeu', 'vui', 'buon', 'dep', 'tot', 'nhanh', 'cham', 'trong',
                'ngoai', 'tren', 'duoi', 'nay', 'kia', 'gi', 'sao', 'dau', 'nao', 'tu', 'vung',
                'cau', 'dich', 'nghia', 'bai', 'tap', 'thi', 'diem', 'truong', 'lop',
            ];
            $hits = 0;
            foreach ($tokens as $tok) {
                if (in_array($tok, $viMarkers, true)) {
                    $hits++;
                }
            }
            if ($hits >= 2 && ($hits / count($tokens)) >= 0.45) {
                return 'vi2en';
            }
        }

        return 'en2vi';
    }

    /**
     * Dịch & phân tích chi tiết hai chiều Anh <-> Việt bằng Gemini AI
     * (Hỗ trợ từ đơn, cụm từ, thành ngữ, câu hoàn chỉnh & đoạn văn, có dấu tiếng Việt đầy đủ)
     */
    public function translateAndExplain(string $text, string $requestedDirection = 'auto'): array
    {
        $cleanText = trim(preg_replace('/\s+/u', ' ', $text));
        $cleanText = mb_substr($cleanText, 0, 800, 'UTF-8');
        $direction = $this->detectDirection($cleanText, $requestedDirection);
        $detectedLang = $direction === 'vi2en' ? 'vi' : 'en';
        $wordCount = count(preg_split('/\s+/u', $cleanText, -1, PREG_SPLIT_NO_EMPTY));
        $isSentence = $wordCount >= 5 || (bool) preg_match('/[.?!;]/u', $cleanText);

        $cacheKey = 'ox_ai_translate_v3:' . md5($direction . '|' . mb_strtolower($cleanText, 'UTF-8'));
        $cached = Cache::get($cacheKey);
        if (is_array($cached) && !empty($cached['translated_text'])) {
            return array_merge($cached, ['cached' => true]);
        }

        // 1. Primary: Gemini AI structured JSON translation & detailed linguistic analysis
        if (!empty($this->apiKey)) {
            $aiResult = $this->callGeminiTranslate($cleanText, $direction, $detectedLang, $isSentence);
            if ($aiResult !== null) {
                Cache::put($cacheKey, $aiResult, now()->addDays(7));
                return $aiResult;
            }
        }

        // 2. Secondary: Resilient machine translation (Google Translate gtx + Free Dictionary API)
        $fallbackResult = $this->callPublicTranslateFallback($cleanText, $direction, $detectedLang, $isSentence);
        if (!empty($fallbackResult['translated_text']) && $fallbackResult['source'] !== 'offline_fallback') {
            Cache::put($cacheKey, $fallbackResult, now()->addHours(12));
        }
        return $fallbackResult;
    }

    protected function callGeminiTranslate(string $cleanText, string $direction, string $detectedLang, bool $isSentence): ?array
    {
        $directionDesc = $direction === 'vi2en'
            ? 'TIẾNG VIỆT sang TIẾNG ANH (Việt -> Anh)'
            : 'TIẾNG ANH sang TIẾNG VIỆT (Anh -> Việt)';

        $prompt = "Bạn là chuyên gia ngôn ngữ học và từ điển song ngữ Anh–Việt hàng đầu của nền tảng OxVocab.\n"
            . "Nhiệm vụ: Dịch và phân tích ĐẦY ĐỦ, CHÍNH XÁC, CHI TIẾT NHẤT cho đoạn văn bản sau theo chiều {$directionDesc}.\n"
            . "Văn bản nguồn: \"{$cleanText}\"\n\n"
            . "Yêu cầu bắt buộc:\n"
            . "- Dịch tự nhiên, chuẩn xác theo ngữ cảnh (kể cả từ chuyên ngành, tiếng lóng, thành ngữ, cụm động từ, hay cả câu/đoạn văn dài có dấu tiếng Việt).\n"
            . "- Nếu là chiều Anh -> Việt: 'word_en' là văn bản tiếng Anh chuẩn hóa; 'translated_text' và 'meaning_vi' là nghĩa/bản dịch tiếng Việt đầy đủ nhất.\n"
            . "- Nếu là chiều Việt -> Anh: 'word_en' và 'translated_text' là bản dịch tiếng Anh chuẩn & tự nhiên nhất; 'meaning_vi' là nội dung tiếng Việt gốc kèm giải nghĩa ngắn nếu cần.\n"
            . "- Cung cấp phiên âm IPA chuẩn Mỹ ('phonetic_us') và Anh ('phonetic_uk') cho 'word_en' (nếu là từ/cụm ngắn <= 5 từ; nếu là câu dài có thể để trống hoặc ghi phiên âm từ khóa trong word_breakdown).\n"
            . "- 'all_meanings': liệt kê 1-4 nét nghĩa/ngữ cảnh quan trọng nhất (pos, meaning, nuance).\n"
            . "- 'alternative_translations': 2-3 cách dịch/diễn đạt thay thế tự nhiên (thông dụng, trang trọng, giao tiếp).\n"
            . "- 'word_breakdown': nếu văn bản là cụm từ/câu/thành ngữ, phân tích 2-6 từ khóa quan trọng ({term, phonetic, meaning}).\n"
            . "- 'grammar_note': giải thích ngắn gọn nhưng sâu sắc về cấu trúc ngữ pháp, giới từ đi kèm, sắc thái hoặc lỗi thường gặp bằng tiếng Việt.\n"
            . "- 'collocations': 2-4 cụm từ đi kèm hay dùng (có kèm nghĩa Việt ngắn gọn trong ngoặc).\n"
            . "- 'synonyms' & 'antonyms': từ đồng nghĩa / trái nghĩa tiếng Anh (nếu phù hợp).\n"
            . "- 'examples': đúng 2 câu ví dụ song ngữ thực tế ({en, vi}).\n\n"
            . "Trả về DUY NHẤT 1 JSON object hợp lệ với cấu trúc chính xác sau:\n"
            . "{\n"
            . "  \"word_en\": \"...\",\n"
            . "  \"translated_text\": \"...\",\n"
            . "  \"meaning_vi\": \"...\",\n"
            . "  \"definition_en\": \"...\",\n"
            . "  \"phonetic_us\": \"/.../\",\n"
            . "  \"phonetic_uk\": \"/.../\",\n"
            . "  \"part_of_speech\": \"...\",\n"
            . "  \"cefr_level\": \"A1|A2|B1|B2|C1|C2|Giao tiếp\",\n"
            . "  \"all_meanings\": [{\"pos\": \"...\", \"meaning\": \"...\", \"nuance\": \"...\"}],\n"
            . "  \"alternative_translations\": [\"...\"],\n"
            . "  \"word_breakdown\": [{\"term\": \"...\", \"phonetic\": \"/.../\", \"meaning\": \"...\"}],\n"
            . "  \"grammar_note\": \"...\",\n"
            . "  \"collocations\": [\"...\"],\n"
            . "  \"synonyms\": [\"...\"],\n"
            . "  \"antonyms\": [\"...\"],\n"
            . "  \"examples\": [{\"en\": \"...\", \"vi\": \"...\"}]\n"
            . "}";

        $models = ['gemini-2.5-flash', 'gemini-flash-latest', 'gemini-flash-lite-latest'];
        foreach ($models as $model) {
            try {
                $genConfig = [
                    'temperature' => 0.25,
                    'maxOutputTokens' => 1400,
                    'responseMimeType' => 'application/json',
                ];
                if (str_contains($model, '2.5')) {
                    $genConfig['thinkingConfig'] = ['thinkingBudget' => 0];
                }

                $response = Http::timeout(12)->post("{$this->baseUrl}/{$model}:generateContent?key={$this->apiKey}", [
                    'contents' => [
                        ['parts' => [['text' => $prompt]]],
                    ],
                    'generationConfig' => $genConfig,
                ]);

                if (!$response->successful()) {
                    Log::warning("Gemini translate {$model} status {$response->status()}");
                    continue;
                }

                $raw = trim((string) $response->json('candidates.0.content.parts.0.text', ''));
                if ($raw === '') {
                    continue;
                }

                $cleaned = preg_replace('/^```(?:json)?\s*|\s*```$/m', '', $raw);
                $json = json_decode($cleaned, true);
                if (!is_array($json) && preg_match('/\{[\s\S]*\}/u', $cleaned, $m)) {
                    $json = json_decode($m[0], true);
                }

                if (is_array($json) && (!empty($json['translated_text']) || !empty($json['meaning_vi']) || !empty($json['word_en']))) {
                    $rawWordEn = trim((string) ($json['word_en'] ?? ''));
                    $rawMeaningVi = trim((string) ($json['meaning_vi'] ?? ''));
                    $rawTranslated = trim((string) ($json['translated_text'] ?? ''));
                    $cleanLower = mb_strtolower($cleanText, 'UTF-8');

                    if ($direction === 'vi2en') {
                        // Never allow Vietnamese source text to overwrite English translation
                        $hasViDiacritics = fn (string $s) => (bool) preg_match('/[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựýỳỷỹỵ]/iu', $s);
                        $wordEn = ($rawWordEn !== '' && mb_strtolower($rawWordEn, 'UTF-8') !== $cleanLower && !$hasViDiacritics($rawWordEn))
                            ? $rawWordEn
                            : (($rawTranslated !== '' && mb_strtolower($rawTranslated, 'UTF-8') !== $cleanLower && !$hasViDiacritics($rawTranslated))
                                ? $rawTranslated
                                : ($rawWordEn !== '' ? $rawWordEn : $rawTranslated));
                        $translated = ($rawTranslated !== '' && mb_strtolower($rawTranslated, 'UTF-8') !== $cleanLower && !$hasViDiacritics($rawTranslated))
                            ? $rawTranslated
                            : $wordEn;
                        $meaningVi = $rawMeaningVi !== '' ? $rawMeaningVi : $cleanText;
                    } else {
                        $wordEn = $rawWordEn !== '' ? $rawWordEn : $cleanText;
                        $meaningVi = ($rawMeaningVi !== '' && mb_strtolower($rawMeaningVi, 'UTF-8') !== $cleanLower)
                            ? $rawMeaningVi
                            : ($rawTranslated !== '' ? $rawTranslated : $rawMeaningVi);
                        $translated = ($rawTranslated !== '' && mb_strtolower($rawTranslated, 'UTF-8') !== $cleanLower)
                            ? $rawTranslated
                            : $meaningVi;
                    }

                    $examples = [];
                    if (!empty($json['examples']) && is_array($json['examples'])) {
                        foreach (array_slice($json['examples'], 0, 3) as $ex) {
                            if (is_array($ex) && !empty($ex['en'])) {
                                $examples[] = [
                                    'en' => trim((string) $ex['en']),
                                    'vi' => trim((string) ($ex['vi'] ?? '')),
                                ];
                            }
                        }
                    }

                    return [
                        'source' => 'gemini_ai',
                        'model' => $model,
                        'detected_lang' => $detectedLang,
                        'direction' => $direction,
                        'is_sentence' => $isSentence,
                        'source_text' => $cleanText,
                        'word' => $wordEn,
                        'word_en' => $wordEn,
                        'translated_text' => $translated,
                        'meaning_vi' => $meaningVi,
                        'definition_en' => trim((string) ($json['definition_en'] ?? '')),
                        'phonetic_us' => trim((string) ($json['phonetic_us'] ?? '')),
                        'phonetic_uk' => trim((string) ($json['phonetic_uk'] ?? '')),
                        'part_of_speech' => trim((string) ($json['part_of_speech'] ?? ($isSentence ? 'câu / cụm từ' : ''))),
                        'cefr_level' => trim((string) ($json['cefr_level'] ?? 'AI')),
                        'all_meanings' => is_array($json['all_meanings'] ?? null) ? array_slice($json['all_meanings'], 0, 5) : [],
                        'alternative_translations' => is_array($json['alternative_translations'] ?? null)
                            ? array_values(array_filter(array_map('trim', array_slice($json['alternative_translations'], 0, 4))))
                            : [],
                        'word_breakdown' => is_array($json['word_breakdown'] ?? null) ? array_slice($json['word_breakdown'], 0, 6) : [],
                        'grammar_note' => trim((string) ($json['grammar_note'] ?? '')),
                        'collocations' => is_array($json['collocations'] ?? null)
                            ? array_values(array_filter(array_map('trim', array_slice($json['collocations'], 0, 5))))
                            : [],
                        'synonyms' => is_array($json['synonyms'] ?? null)
                            ? array_values(array_filter(array_map('trim', array_slice($json['synonyms'], 0, 5))))
                            : [],
                        'antonyms' => is_array($json['antonyms'] ?? null)
                            ? array_values(array_filter(array_map('trim', array_slice($json['antonyms'], 0, 4))))
                            : [],
                        'examples' => $examples,
                        'example_en' => $examples[0]['en'] ?? '',
                        'example_vi' => $examples[0]['vi'] ?? '',
                    ];
                }
            } catch (\Exception $e) {
                Log::warning("Gemini translate {$model} failed: " . $e->getMessage());
            }
        }

        return null;
    }

    /**
     * Dịch dự phòng chính xác hai chiều Anh <-> Việt khi Gemini bận / giới hạn quota
     */
    protected function callPublicTranslateFallback(string $cleanText, string $direction, string $detectedLang, bool $isSentence): array
    {
        $sl = $direction === 'vi2en' ? 'vi' : 'en';
        $tl = $direction === 'vi2en' ? 'en' : 'vi';

        $translatedText = '';
        $allMeanings = [];
        $alternatives = [];
        $posDetected = '';

        try {
            $url = 'https://translate.googleapis.com/translate_a/single'
                . '?client=gtx&sl=' . $sl . '&tl=' . $tl . '&dt=t&dt=bd&q=' . rawurlencode($cleanText);
            $resp = Http::timeout(5)->get($url);
            if ($resp->successful()) {
                $data = $resp->json();
                if (is_array($data)) {
                    // Main translation segments
                    if (!empty($data[0]) && is_array($data[0])) {
                        $chunks = [];
                        foreach ($data[0] as $seg) {
                            if (is_array($seg) && isset($seg[0]) && is_string($seg[0])) {
                                $chunks[] = $seg[0];
                            }
                        }
                        $translatedText = trim(implode('', $chunks));
                    }

                    // Bilingual dictionary breakdown (dt=bd)
                    if (!empty($data[1]) && is_array($data[1])) {
                        foreach (array_slice($data[1], 0, 4) as $group) {
                            if (!is_array($group) || empty($group[0])) {
                                continue;
                            }
                            $gPos = (string) $group[0];
                            if ($posDetected === '') {
                                $posDetected = $gPos;
                            }
                            $terms = is_array($group[1] ?? null) ? array_slice($group[1], 0, 5) : [];
                            if (!empty($terms)) {
                                $allMeanings[] = [
                                    'pos' => $gPos,
                                    'meaning' => implode(', ', $terms),
                                    'nuance' => $direction === 'vi2en' ? 'Từ tương đương tiếng Anh' : 'Nghĩa thông dụng tiếng Việt',
                                ];
                                foreach (array_slice($terms, 0, 3) as $t) {
                                    if (mb_strtolower($t, 'UTF-8') !== mb_strtolower($translatedText, 'UTF-8')) {
                                        $alternatives[] = $t;
                                    }
                                }
                            }
                        }
                    }
                }
            }
        } catch (\Exception $e) {
            Log::warning('Public translate fallback failed: ' . $e->getMessage());
        }

        // Secondary free translate fallback (MyMemory) if Google GTX failed
        if ($translatedText === '') {
            try {
                $mm = Http::timeout(5)->get('https://api.mymemory.translated.net/get', [
                    'q' => $cleanText,
                    'langpair' => "{$sl}|{$tl}",
                ]);
                if ($mm->successful()) {
                    $mmText = trim((string) $mm->json('responseData.translatedText', ''));
                    if ($mmText !== '' && !str_contains(strtoupper($mmText), 'MYMEMORY WARNING')) {
                        $translatedText = $mmText;
                    }
                }
            } catch (\Exception $e) {
                Log::warning('MyMemory fallback failed: ' . $e->getMessage());
            }
        }

        $wordEn = $direction === 'vi2en' ? ($translatedText !== '' ? $translatedText : $cleanText) : $cleanText;
        $meaningVi = $direction === 'en2vi' ? $translatedText : $cleanText;
        $phoneticUs = '';
        $definitionEn = '';
        $exampleEn = '';
        $synonyms = [];

        // Enrich English single word with IPA, POS, English definition & example via Free Dictionary API
        if (!$isSentence && preg_match('/^[a-zA-Z\-]{2,32}$/', trim($wordEn))) {
            try {
                $dictResp = Http::timeout(3)->get('https://api.dictionaryapi.dev/api/v2/entries/en/' . rawurlencode(trim($wordEn)));
                if ($dictResp->successful()) {
                    $first = $dictResp->json('0');
                    if (is_array($first)) {
                        $phoneticUs = (string) ($first['phonetic'] ?? '');
                        if ($phoneticUs === '' && !empty($first['phonetics']) && is_array($first['phonetics'])) {
                            foreach ($first['phonetics'] as $p) {
                                if (!empty($p['text'])) {
                                    $phoneticUs = (string) $p['text'];
                                    break;
                                }
                            }
                        }
                        $m0 = $first['meanings'][0] ?? null;
                        if (is_array($m0)) {
                            if ($posDetected === '' && !empty($m0['partOfSpeech'])) {
                                $posDetected = (string) $m0['partOfSpeech'];
                            }
                            $d0 = $m0['definitions'][0] ?? null;
                            if (is_array($d0)) {
                                $definitionEn = (string) ($d0['definition'] ?? '');
                                $exampleEn = (string) ($d0['example'] ?? '');
                            }
                            if (!empty($m0['synonyms']) && is_array($m0['synonyms'])) {
                                $synonyms = array_slice($m0['synonyms'], 0, 5);
                            }
                        }
                    }
                }
            } catch (\Exception $e) {
                // Silent optional enrichment
            }
        }

        $examples = [];
        if ($exampleEn !== '') {
            $examples[] = ['en' => $exampleEn, 'vi' => ''];
        }

        $alternatives = array_values(array_unique(array_slice($alternatives, 0, 4)));

        if ($translatedText === '') {
            return $this->buildLocalGlossaryFallback($cleanText, $direction, $detectedLang, $isSentence);
        }

        return [
            'source' => 'ai_translate_fallback',
            'model' => 'oxvocab-smart-translate',
            'detected_lang' => $detectedLang,
            'direction' => $direction,
            'is_sentence' => $isSentence,
            'source_text' => $cleanText,
            'word' => $wordEn,
            'word_en' => $wordEn,
            'translated_text' => $translatedText,
            'meaning_vi' => $meaningVi,
            'definition_en' => $definitionEn,
            'phonetic_us' => $phoneticUs,
            'phonetic_uk' => '',
            'part_of_speech' => $posDetected !== '' ? $posDetected : ($isSentence ? 'câu / cụm từ' : ''),
            'cefr_level' => 'AI',
            'all_meanings' => $allMeanings,
            'alternative_translations' => $alternatives,
            'word_breakdown' => [],
            'grammar_note' => $direction === 'vi2en'
                ? 'Bản dịch tự động từ tiếng Việt sang tiếng Anh. Bạn có thể bấm nghe phát âm hoặc lưu cụm từ vào Sổ từ cá nhân.'
                : 'Bản dịch tự động từ tiếng Anh sang tiếng Việt. Bấm "Hỏi sâu hơn với Gia sư AI" nếu muốn phân tích thêm ngữ pháp.',
            'collocations' => [],
            'synonyms' => $synonyms,
            'antonyms' => [],
            'examples' => $examples,
            'example_en' => $exampleEn,
            'example_vi' => '',
        ];
    }

    /**
     * Phân tích & ghép nghĩa dự phòng từ kho 5.000+ từ nội bộ khi máy chủ không kết nối được API ngoài
     */
    protected function buildLocalGlossaryFallback(string $cleanText, string $direction, string $detectedLang, bool $isSentence): array
    {
        $breakdown = [];
        $matchedPieces = [];
        $firstPhonetic = '';
        $firstExampleEn = '';
        $firstExampleVi = '';

        $tokens = preg_split('/[^\p{L}\p{N}\'-]+/u', $cleanText, -1, PREG_SPLIT_NO_EMPTY);
        $seen = [];

        if ($direction === 'en2vi') {
            $stop = ['the', 'a', 'an', 'is', 'am', 'are', 'was', 'were', 'to', 'of', 'in', 'on', 'at', 'for', 'and', 'or', 'it'];
            foreach ($tokens as $tok) {
                $low = mb_strtolower($tok, 'UTF-8');
                if (isset($seen[$low]) || mb_strlen($low, 'UTF-8') < 2 || in_array($low, $stop, true)) {
                    continue;
                }
                $seen[$low] = true;
                $v = Vocabulary::whereRaw('LOWER(word) = ?', [$low])->first();
                if (!$v && preg_match('/^[a-z]{4,}$/', $low)) {
                    $candidates = [
                        preg_replace('/ies$/', 'y', $low),
                        preg_replace('/(es|s|ed|ing)$/', '', $low),
                        preg_replace('/(ed|ing)$/', 'e', $low),
                    ];
                    foreach (array_unique($candidates) as $stem) {
                        if ($stem && $stem !== $low) {
                            $v = Vocabulary::whereRaw('LOWER(word) = ?', [$stem])->first();
                            if ($v) break;
                        }
                    }
                }
                if ($v) {
                    $shortMeaning = trim(explode(',', (string) $v->meaning_vi)[0]);
                    $breakdown[] = [
                        'term' => $v->word,
                        'phonetic' => (string) ($v->phonetic_us ?? ''),
                        'meaning' => (string) $v->meaning_vi,
                    ];
                    $matchedPieces[] = "{$v->word}: {$shortMeaning}";
                    if ($firstPhonetic === '' && $v->phonetic_us) $firstPhonetic = (string) $v->phonetic_us;
                    if ($firstExampleEn === '' && $v->example_en) {
                        $firstExampleEn = (string) $v->example_en;
                        $firstExampleVi = (string) ($v->example_vi ?? '');
                    }
                }
                if (count($breakdown) >= 6) break;
            }
        } else {
            // Try matching 2-word Vietnamese compounds first, then 1-word tokens against DB meanings
            $ngrams = [];
            $count = count($tokens);
            for ($i = 0; $i < $count - 1; $i++) {
                $ngrams[] = $tokens[$i] . ' ' . $tokens[$i + 1];
            }
            foreach ($tokens as $tok) {
                if (mb_strlen($tok, 'UTF-8') >= 2) {
                    $ngrams[] = $tok;
                }
            }
            $viStop = ['tôi', 'bạn', 'anh', 'chị', 'em', 'và', 'là', 'của', 'cho', 'với', 'một', 'các', 'những', 'đang', 'đã', 'sẽ', 'khi', 'này', 'đó', 'mỗi', 'ngày'];
            foreach ($ngrams as $ng) {
                $low = mb_strtolower($ng, 'UTF-8');
                if (isset($seen[$low]) || in_array($low, $viStop, true)) {
                    continue;
                }
                $seen[$low] = true;
                $candidates = Vocabulary::where('meaning_vi', 'like', '%' . $ng . '%')->take(25)->get();
                $quoted = preg_quote($low, '/');
                $best = null;
                $bestScore = 0;
                foreach ($candidates as $cand) {
                    $mLow = preg_replace('/\([^)]*\)/u', '', mb_strtolower((string) $cand->meaning_vi, 'UTF-8'));
                    $segs = array_values(array_filter(array_map('trim', preg_split('/[,;\/]+/u', $mLow))));
                    $sc = 0;
                    foreach ($segs as $seg) {
                        $segClean = preg_replace('/^(sự|cái|con|việc|tính|người)\s+/u', '', $seg);
                        if ($seg === $low || $segClean === $low) {
                            $sc = max($sc, 100);
                        } elseif (preg_match('/(?<!\p{L})' . $quoted . '(?!\p{L})/u', $seg) && mb_strlen($seg, 'UTF-8') <= mb_strlen($low, 'UTF-8') + 10) {
                            $sc = max($sc, 70);
                        }
                    }
                    if ($sc > $bestScore) {
                        $bestScore = $sc;
                        $best = $cand;
                    }
                }
                if ($best && $bestScore >= 70) {
                    $wk = mb_strtolower((string) $best->word, 'UTF-8');
                    if (!isset($seen['en:' . $wk])) {
                        $seen['en:' . $wk] = true;
                        $breakdown[] = [
                            'term' => $best->word,
                            'phonetic' => (string) ($best->phonetic_us ?? ''),
                            'meaning' => (string) $best->meaning_vi,
                        ];
                        $matchedPieces[] = "{$ng} → {$best->word}";
                        if ($firstPhonetic === '' && $best->phonetic_us) $firstPhonetic = (string) $best->phonetic_us;
                        if ($firstExampleEn === '' && $best->example_en) {
                            $firstExampleEn = (string) $best->example_en;
                            $firstExampleVi = (string) ($best->example_vi ?? '');
                        }
                    }
                }
                if (count($breakdown) >= 6) break;
            }
        }

        $primaryEn = $direction === 'vi2en'
            ? (!empty($breakdown) ? implode(' / ', array_slice(array_column($breakdown, 'term'), 0, 3)) : $cleanText)
            : $cleanText;

        $translatedSummary = !empty($matchedPieces)
            ? implode(' • ', array_slice($matchedPieces, 0, 5))
            : ($direction === 'vi2en'
                ? 'Chưa kết nối được máy chủ AI dịch trực tuyến — hãy bấm "Dịch lại bằng AI" khi mạng/API sẵn sàng.'
                : 'Chưa tìm thấy trong kho từ nội bộ và máy chủ AI đang ngoại tuyến — vui lòng thử lại sau.');

        $examples = $firstExampleEn !== '' ? [['en' => $firstExampleEn, 'vi' => $firstExampleVi]] : [];

        return [
            'source' => 'offline_fallback',
            'model' => 'oxvocab-local-glossary',
            'detected_lang' => $detectedLang,
            'direction' => $direction,
            'is_sentence' => $isSentence,
            'source_text' => $cleanText,
            'word' => $primaryEn,
            'word_en' => $primaryEn,
            'translated_text' => $translatedSummary,
            'meaning_vi' => $direction === 'en2vi' ? $translatedSummary : $cleanText,
            'definition_en' => '',
            'phonetic_us' => $firstPhonetic,
            'phonetic_uk' => '',
            'part_of_speech' => $isSentence ? 'câu / cụm từ' : '',
            'cefr_level' => 'Local',
            'all_meanings' => [],
            'alternative_translations' => [],
            'word_breakdown' => $breakdown,
            'grammar_note' => 'Máy chủ AI trực tuyến hiện chưa phản hồi (lỗi mạng hoặc chứng chỉ SSL cục bộ). Hệ thống đã tự động phân tích các từ khóa tìm thấy trong kho 5.000+ từ OxVocab.',
            'collocations' => [],
            'synonyms' => [],
            'antonyms' => [],
            'examples' => $examples,
            'example_en' => $firstExampleEn,
            'example_vi' => $firstExampleVi,
        ];
    }

    /**
     * Giải thích ngữ pháp / sửa lỗi chính tả / gợi ý câu
     */
    public function explainOrCorrect(string $text): array
    {
        if (empty($this->apiKey)) {
            return [
                'success' => true,
                'explanation' => "Giải thích cơ bản cho '{$text}': Đây là cấu trúc thông dụng trong tiếng Anh giao tiếp hàng ngày.",
                'corrected' => $text,
            ];
        }

        $prompt = "Bạn là trợ lý AI học tiếng Anh thông minh. Hãy phân tích đoạn sau của người học: '{$text}'.\n"
            . "Hãy kiểm tra lỗi chính tả/ngữ pháp (nếu có), cung cấp bản sửa chuẩn xác nhất và giải thích ngắn gọn, xúc tích, dễ hiểu bằng tiếng Việt trong khoảng 3-4 câu.\n"
            . "Trả về định dạng JSON thuần túy:\n"
            . "{\"corrected\": \"...\", \"explanation\": \"...\"}";

        try {
            $response = Http::timeout(12)->post("{$this->baseUrl}/gemini-2.5-flash:generateContent?key={$this->apiKey}", [
                'contents' => [
                    [
                        'parts' => [
                            ['text' => $prompt]
                        ]
                    ]
                ],
                'generationConfig' => [
                    'temperature' => 0.3,
                    'maxOutputTokens' => 350,
                ]
            ]);

            if ($response->successful()) {
                $content = $response->json('candidates.0.content.parts.0.text', '');
                $cleaned = preg_replace('/```json\s*|\s*```/', '', trim($content));
                $json = json_decode($cleaned, true);

                if (is_array($json) && !empty($json['explanation'])) {
                    return [
                        'success' => true,
                        'corrected' => $json['corrected'] ?? $text,
                        'explanation' => $json['explanation'],
                    ];
                }
            }
        } catch (\Exception $e) {
            Log::warning('Gemini API explainOrCorrect failed: ' . $e->getMessage());
        }

        return [
            'success' => true,
            'corrected' => $text,
            'explanation' => "Đoạn văn '{$text}' đã được ghi nhận. Để sử dụng tốt nhất, hãy luyện tập đặt câu thường xuyên trong các ngữ cảnh đời sống hàng ngày.",
        ];
    }

    /**
     * Chấm điểm và giải thích câu dịch bài tập ngữ pháp từ tiếng Việt sang tiếng Anh
     */
    public function checkTranslation(string $viPrompt, string $userAnswer, string $expectedAnswer, string $tense = ''): array
    {
        // 1. Chuẩn hóa chuỗi: bỏ toàn bộ dấu câu, đưa về chữ thường
        $normalizeText = function($str) {
            $str = mb_strtolower(trim($str), 'UTF-8');
            $str = preg_replace('/[.,?!:;"\'`\-_()]/u', ' ', $str);
            $str = preg_replace('/\s+/u', ' ', $str);
            $str = trim($str);

            $replacements = [
                "don t" => "do not", "doesn t" => "does not", "didn t" => "did not",
                "haven t" => "have not", "hasn t" => "has not", "hadn t" => "had not",
                "won t" => "will not", "isn t" => "is not", "aren t" => "are not",
                "wasn t" => "was not", "weren t" => "were not", "can t" => "cannot",
                "i m" => "i am", "you re" => "you are", "we re" => "we are", "they re" => "they are",
                "he s" => "he is", "she s" => "she is", "it s" => "it is",
                "there s" => "there is", "that s" => "that is",
                "everyday" => "every day", "lots of" => "a lot of"
            ];
            return str_replace(array_keys($replacements), array_values($replacements), $str);
        };

        $normUser = $normalizeText($userAnswer);
        $normExp = $normalizeText($expectedAnswer);

        // 2. Tách nếu đáp án có nhiều lựa chọn (ngăn cách bởi dấu / hoặc ngoặc đơn)
        $expectedVariants = [$normExp];
        if (str_contains($expectedAnswer, '/')) {
            $parts = explode('/', $expectedAnswer);
            foreach ($parts as $p) {
                $expectedVariants[] = $normalizeText($p);
            }
        }
        if (str_contains($expectedAnswer, '(')) {
            $cleanNoParen = preg_replace('/\([^\)]+\)/', '', $expectedAnswer);
            $expectedVariants[] = $normalizeText($cleanNoParen);
            $cleanOnlyParen = str_replace(['(', ')'], '', $expectedAnswer);
            $expectedVariants[] = $normalizeText($cleanOnlyParen);
        }

        // 3. So sánh trực tiếp với các biến thể đáp án
        foreach ($expectedVariants as $exp) {
            if ($normUser === $exp) {
                return [
                    'score' => 100,
                    'is_passed' => true,
                    'corrected' => $expectedAnswer,
                    'explanation' => "Xuất sắc! Bạn đã dịch hoàn toàn chính xác theo đúng ngữ pháp thì {$tense}.",
                    'tips' => "Rất chuẩn xác, hãy duy trì tốc độ và sự tự tin này nhé!",
                ];
            }

            // 3b. Kiểm tra trường hợp nhiều từ nối bằng "and", ",", "&" (VD: "reading and booking" vs "reading, booking")
            $stripConnectors = function($tokens) {
                $stop = ['and', '&', 'or', 'a', 'an', 'the', 'with', 'to'];
                return array_values(array_filter($tokens, fn($t) => !in_array($t, $stop)));
            };
            $uTokens = $stripConnectors(explode(' ', $normUser));
            $eTokens = $stripConnectors(explode(' ', $exp));
            if (!empty($uTokens) && !empty($eTokens)) {
                $uSorted = $uTokens; sort($uSorted);
                $eSorted = $eTokens; sort($eSorted);
                if ($uSorted === $eSorted) {
                    return [
                        'score' => 100,
                        'is_passed' => true,
                        'corrected' => $expectedAnswer,
                        'explanation' => "Chính xác tuyệt đối! Bạn đã dịch đúng tất cả các từ và động từ cần chia.",
                        'tips' => "Rất tốt! Hệ thống tự nhận diện các cách viết linh hoạt giữa dấu phẩy và từ 'and'.",
                    ];
                }
            }
        }

        // 4. Tính toán độ tương đồng Fuzzy (Dice, Levenshtein, Substring Overlap)
        $bestScore = 0;
        foreach ($expectedVariants as $exp) {
            $userWords = array_values(array_filter(explode(' ', $normUser)));
            $expWords = array_values(array_filter(explode(' ', $exp)));

            $matchCount = 0;
            $tempExp = $expWords;
            foreach ($userWords as $w) {
                $idx = array_search($w, $tempExp);
                if ($idx !== false) {
                    $matchCount++;
                    unset($tempExp[$idx]);
                }
            }

            $precision = count($userWords) > 0 ? ($matchCount / count($userWords)) : 0;
            $recall = count($expWords) > 0 ? ($matchCount / count($expWords)) : 0;
            $tokenF1 = ($precision + $recall > 0) ? (2 * ($precision * $recall) / ($precision + $recall)) * 100 : 0;

            similar_text($normUser, $exp, $simText);

            $maxLen = max(strlen($normUser), strlen($exp));
            $lev = ($maxLen > 0) ? (1 - (levenshtein(substr($normUser, 0, 255), substr($exp, 0, 255)) / $maxLen)) * 100 : 100;

            $candidateScore = round(max($tokenF1, $simText, $lev));
            if ($candidateScore > $bestScore) {
                $bestScore = $candidateScore;
            }
        }

        $bestScore = min(100, max(0, $bestScore));

        // 5. Nếu đạt từ 80% trở lên -> ĐẠT
        if ($bestScore >= 80) {
            return [
                'score' => $bestScore,
                'is_passed' => true,
                'corrected' => $expectedAnswer,
                'explanation' => "Đạt yêu cầu ({$bestScore}%)! Câu dịch của bạn đã thể hiện đúng nghĩa cốt lõi và dạng thì {$tense}.",
                'tips' => "Góp ý nhẹ: Đáp án chuẩn nhất là: \"{$expectedAnswer}\".",
            ];
        }

        // 6. Nếu điểm < 80% và có API key, thử gọi Gemini AI với timeout ngắn 3s
        if (!empty($this->apiKey)) {
            $prompt = "Bạn là giáo viên tiếng Anh nhiệt huyết, thân thiện của OxVocab. Nhiệm vụ của bạn là chấm điểm bài tập học viên dịch câu từ Tiếng Việt sang Tiếng Anh.\n"
                . "Ngữ pháp mục tiêu: {$tense}\n"
                . "Câu tiếng Việt gốc: \"{$viPrompt}\"\n"
                . "Đáp án tham khảo: \"{$expectedAnswer}\"\n"
                . "Câu học viên gõ: \"{$userAnswer}\"\n\n"
                . "Quy tắc chấm điểm:\n"
                . "- Chấm điểm theo thang 0 - 100 điểm. Nếu học viên dịch đúng nghĩa hoặc đúng từ 80% trở lên (chỉ sai lỗi nhỏ như mạo từ a/the, chính tả 1 chữ, hoặc dùng từ đồng nghĩa hợp lý) thì cho từ 80-100 điểm và is_passed = true. Nếu sai nhiều thì cho đúng số điểm thực tế (< 80) và is_passed = false.\n"
                . "- Dùng từ ngữ tiếng Việt cực kỳ cơ bản, bình dân, dễ hiểu (không dùng thuật ngữ ngữ pháp phức tạp) để giải thích cho học viên hiểu ngay.\n\n"
                . "Chỉ trả về JSON thuần túy (không markdown):\n"
                . "{\n"
                . "  \"score\": 75,\n"
                . "  \"is_passed\": false,\n"
                . "  \"corrected\": \"...\",\n"
                . "  \"explanation\": \"... (giải thích ngắn gọn 2-3 câu dễ hiểu)\",\n"
                . "  \"tips\": \"... (1 mẹo ngắn để nhớ)\"\n"
                . "}";

            try {
                $response = Http::timeout(3)->post("{$this->baseUrl}/gemini-1.5-flash:generateContent?key={$this->apiKey}", [
                    'contents' => [
                        ['parts' => [['text' => $prompt]]]
                    ],
                    'generationConfig' => [
                        'temperature' => 0.2,
                        'maxOutputTokens' => 300,
                    ]
                ]);

                if ($response->successful()) {
                    $content = $response->json('candidates.0.content.parts.0.text', '');
                    $cleaned = preg_replace('/```json\s*|\s*```/', '', trim($content));
                    $json = json_decode($cleaned, true);

                    if (is_array($json) && isset($json['score'])) {
                        $aiScore = (int)$json['score'];
                        return [
                            'score' => $aiScore,
                            'is_passed' => $aiScore >= 80,
                            'corrected' => $json['corrected'] ?? $expectedAnswer,
                            'explanation' => $json['explanation'] ?? '',
                            'tips' => $json['tips'] ?? 'Hãy tiếp tục đối chiếu với câu mẫu nhé!',
                        ];
                    }
                }
            } catch (\Exception $e) {
                // Ignore API timeout/network failure and use smart algorithm score
            }
        }

        // 7. Fallback trả về điểm thực tế và lời giải thích thân thiện
        $isPassed = $bestScore >= 80;
        return [
            'score' => $bestScore,
            'is_passed' => $isPassed,
            'corrected' => $expectedAnswer,
            'explanation' => $bestScore >= 50
                ? "Chưa thật sự chính xác ({$bestScore}%). Bạn đã nắm được một số từ vựng nhưng cần xem lại cách chia thì {$tense}."
                : "Chưa đạt ({$bestScore}%). Hãy đối chiếu cấu trúc thì {$tense} với đáp án chuẩn bên dưới nhé!",
            'tips' => "Đáp án chuẩn: \"{$expectedAnswer}\". Chú ý cấu trúc thì {$tense}.",
        ];
    }

    /**
     * Trợ lý Chatbot AI Gia sư Tiếng Anh đa lượt theo ngữ cảnh trang học (Gemini 2.5 Flash)
     */
    public function chatAssistant(string $message, array $history = [], array $pageContext = [], array $aiConfig = []): array
    {
        $contextLines = [];
        if (!empty($pageContext['page_title'])) {
            $contextLines[] = "- Màn hình hiện tại: {$pageContext['page_title']}";
        }
        if (!empty($pageContext['topic'])) {
            $contextLines[] = "- Chủ đề / Bài đang học: {$pageContext['topic']}";
        }
        if (!empty($pageContext['cefr_level'])) {
            $contextLines[] = "- Cấp độ CEFR mục tiêu: {$pageContext['cefr_level']}";
        }
        if (!empty($pageContext['selected_word'])) {
            $contextLines[] = "- Từ đang chọn: {$pageContext['selected_word']}";
        }
        $contextBlock = !empty($contextLines)
            ? "\nNgữ cảnh học tập hiện tại của học viên:\n" . implode("\n", $contextLines) . "\n"
            : '';

        $extraPrompt = !empty($aiConfig['system_prompt_extra'])
            ? "\nCấu hình bổ sung từ hệ thống OxVocab:\n" . trim((string) $aiConfig['system_prompt_extra']) . "\n"
            : '';

        $systemInstruction = "Bạn là OxVocab AI Tutor — Gia sư Tiếng Anh chuyên nghiệp, thân thiện và chuẩn sư phạm trên nền tảng OxVocab.\n"
            . $contextBlock
            . $extraPrompt
            . "Nhiệm vụ cốt lõi:\n"
            . "1. Giải thích ngữ pháp & từ vựng dễ hiểu, bám sát ngữ cảnh bài học hiện tại nếu có.\n"
            . "2. Luôn kèm ít nhất 2 câu ví dụ song ngữ Anh–Việt thực tế, phiên âm IPA chuẩn khi giải thích từ mới.\n"
            . "3. Sửa lỗi ngữ pháp/chính tả nhẹ nhàng và nêu rõ lý do + cách diễn đạt tự nhiên hơn như người bản xứ.\n"
            . "4. Gợi ý mẹo nhớ từ (Mnemonics / Collocations / Word Family) và có thể tạo 1 câu mini-quiz trắc nghiệm ngắn ở cuối khi phù hợp.\n"
            . "5. Trình bày bằng Markdown rõ ràng (in đậm từ khóa, bảng so sánh khi phân biệt từ/thì, bullet points gọn gàng).";

        // Build contents payload from history + new message
        $contents = [];
        foreach ($history as $item) {
            $role = ($item['role'] ?? $item['sender'] ?? 'user') === 'user' ? 'user' : 'model';
            $text = $item['text'] ?? $item['content'] ?? '';
            if (!empty($text)) {
                $contents[] = [
                    'role' => $role,
                    'parts' => [
                        ['text' => (string) $text]
                    ]
                ];
            }
        }

        // Add current message
        $contents[] = [
            'role' => 'user',
            'parts' => [
                ['text' => $message]
            ]
        ];

        // Ensure we don't send excessive history (last 12 turns max)
        if (count($contents) > 13) {
            $contents = array_slice($contents, -13);
        }

        if (!empty($this->apiKey)) {
            $models = ['gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-2.5-flash'];
            foreach ($models as $model) {
                try {
                    $payload = [
                        'system_instruction' => [
                            'parts' => [
                                ['text' => $systemInstruction]
                            ]
                        ],
                        'contents' => $contents,
                        'generationConfig' => [
                            'temperature' => (float) ($aiConfig['temperature'] ?? 0.6),
                            'maxOutputTokens' => (int) ($aiConfig['max_tokens'] ?? 1200),
                        ]
                    ];

                    $response = Http::timeout(6)->post("{$this->baseUrl}/{$model}:generateContent?key={$this->apiKey}", $payload);

                    if ($response->successful()) {
                        $replyText = $response->json('candidates.0.content.parts.0.text', '');
                        if (!empty($replyText)) {
                            return [
                                'success' => true,
                                'reply' => trim($replyText),
                                'model' => $model,
                                'source' => 'gemini_api'
                            ];
                        }
                    } else {
                        Log::warning("Gemini API {$model} returned status {$response->status()}: " . $response->body());
                    }
                } catch (\Exception $e) {
                    Log::warning("Gemini API {$model} call failed: " . $e->getMessage());
                }
            }
        }

        // Contextual intelligent fallback if API key is not configured or network issue occurs
        return [
            'success' => true,
            'reply' => $this->generateFallbackResponse($message, $pageContext),
            'model' => 'oxvocab-tutor-fallback',
            'source' => 'local_fallback'
        ];
    }

    /**
     * Sinh câu trả lời dự phòng thông minh theo ngữ cảnh khi offline hoặc chưa gắn key
     */
    protected function generateFallbackResponse(string $message, array $pageContext = []): string
    {
        $lower = mb_strtolower(trim($message), 'UTF-8');
        $topicNote = !empty($pageContext['topic'])
            ? "\n> **Ngữ cảnh hiện tại:** Bài học **{$pageContext['topic']}**\n\n"
            : "\n";

        if (str_contains($lower, 'make') && str_contains($lower, 'do')) {
            return "### Phân biệt nhanh **Make** và **Do**\n" . $topicNote
                . "| Động từ | Quy tắc cốt lõi | Ví dụ song ngữ |\n"
                . "|---|---|---|\n"
                . "| **Do** | Hành động, công việc, nhiệm vụ hàng ngày | *I always **do** my homework carefully.* (Tôi luôn làm bài tập cẩn thận.) |\n"
                . "| **Make** | Tạo ra, chế biến hoặc gây ra kết quả mới | *She **made** a smart decision yesterday.* (Hôm qua cô ấy đã đưa ra quyết định sáng suốt.) |\n\n"
                . "**Mẹo nhớ nhanh:** *You **do** housework, but you **make** money!*";
        }

        if (str_contains($lower, 'chữa') || str_contains($lower, 'sửa') || str_contains($lower, 'sai') || str_contains($lower, 'check')) {
            return "### Hướng dẫn kiểm tra & nâng cấp câu tiếng Anh\n" . $topicNote
                . "1. **Thì động từ (Tense):** Kiểm tra dấu hiệu thời gian (*yesterday*, *every day*, *since/for*) để chia đúng động từ.\n"
                . "2. **Chủ ngữ – Động từ (S-V Agreement):** Chủ ngữ số ít đi với động từ chia (`is`, `has`, `V-s/es`).\n"
                . "3. **Ví dụ sửa mẫu:** *\"She go to school\"* → **\"She goes to school every morning.\"** (Cô ấy đi học mỗi sáng.)\n\n"
                . "**Thử thách mini:** Hãy gửi nguyên câu tiếng Anh của bạn để mình sửa trực tiếp nhé!";
        }

        if (str_contains($lower, 'quiz') || str_contains($lower, 'trắc nghiệm') || str_contains($lower, 'bài tập')) {
            return "### Mini-Quiz 1 câu luyện phản xạ\n" . $topicNote
                . "**Câu hỏi:** Chọn đáp án đúng hoàn thành câu: *\"Despite ___ tired, she continued studying vocabulary.\"* \n"
                . "- **A.** be\n"
                . "- **B.** being\n"
                . "- **C.** to be\n\n"
                . "> **Gợi ý:** Sau giới từ `Despite` dùng danh từ hoặc `V-ing` → **Đáp án B (being)**.";
        }

        if (str_contains($lower, 'present perfect') || str_contains($lower, 'hiện tại hoàn thành')) {
            return "### Thì Hiện tại Hoàn thành (*S + have/has + V3/ed*)\n" . $topicNote
                . "- **\"I have studied English for five years.\"** *(Tôi đã học tiếng Anh được 5 năm.)*\n"
                . "- **\"She has already mastered 500 Oxford words.\"** *(Cô ấy đã thuộc 500 từ Oxford rồi.)*\n\n"
                . "**Mẹo nhớ:** Gặp *since, for, already, yet, ever* → ưu tiên Hiện tại hoàn thành.";
        }

        return "### OxVocab AI Tutor\n" . $topicNote
            . "Mình đã ghi nhận câu hỏi: **\"{$message}\"**.\n\n"
            . "- **Cách học hiệu quả:** Hãy đặt ít nhất 1 câu ví dụ cá nhân và lưu từ khóa vào **Sổ tay từ vựng**.\n"
            . "- **Gợi ý câu hỏi nhanh:** Thử hỏi *\"Phân biệt make và do\"*, *\"Cho mini-quiz ngữ pháp\"*, hoặc *\"Sửa giúp mình câu: ...\"* để mình hỗ trợ ngay!";
    }
}
