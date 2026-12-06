<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use App\Models\User;
use App\Models\AppSetting;
use App\Models\UserWritingProgress;
use App\Models\UserStudyLog;
use App\Models\UserLearningHistory;
use App\Services\ActivityTrackerService;
use Carbon\Carbon;

class WritingController extends Controller
{
    private function resolveUser(Request $request): ?User
    {
        $user = auth('sanctum')->user() ?? $request->user();
        if (!$user && ($token = $request->bearerToken())) {
            $accessToken = PersonalAccessToken::findToken($token);
            if ($accessToken) {
                $user = $accessToken->tokenable;
            }
        }
        return $user;
    }

    /**
     * Curated built-in Writing lessons (Word/Phrase Calligraphy & IELTS Sentence Writing).
     */
    protected function getBaseLessons(): array
    {
        return [
            [
                'id' => 'writing-core-oxford-1',
                'title' => '1. Luyện viết Nét Chữ & Từ Vựng Cốt Lõi (Core Oxford)',
                'category' => 'Từ vựng nền tảng',
                'level' => 'A1 - A2',
                'mode' => 'canvas',
                'description' => 'Luyện viết tay sắc nét trên khung 4 dòng chuẩn Anh ngữ kèm phản xạ chính tả các từ vựng thông dụng nhất.',
                'items' => [
                    ['id' => 1, 'word' => 'achieve', 'phonetic' => '/əˈtʃiːv/', 'meaning' => 'đạt được, giành được', 'hint' => 'a-c-h-i-e-v-e (7 nét chữ thường liền mạch)', 'example' => 'She worked hard to achieve her goals.'],
                    ['id' => 2, 'word' => 'benefit', 'phonetic' => '/ˈbenɪfɪt/', 'meaning' => 'lợi ích, mang lại lợi ích', 'hint' => 'b nét sổ cao, kết thúc t gạch ngang rõ', 'example' => 'Daily reading brings huge benefits.'],
                    ['id' => 3, 'word' => 'creative', 'phonetic' => '/kriˈeɪtɪv/', 'meaning' => 'sáng tạo', 'hint' => 'Viết đều chữ e và t, giữ chiều cao x-height', 'example' => 'Creative thinking solves complex problems.'],
                    ['id' => 4, 'word' => 'diligent', 'phonetic' => '/ˈdɪlɪdʒənt/', 'meaning' => 'chăm chỉ, siêng năng', 'hint' => 'Chú ý nét móc chữ d, l cao và nét cong chữ g', 'example' => 'He is a diligent student at university.'],
                    ['id' => 5, 'word' => 'essential', 'phonetic' => '/ɪˈsenʃl/', 'meaning' => 'thiết yếu, cần thiết', 'hint' => '2 chữ s cân đối ở giữa từ', 'example' => 'Water is essential for all living things.'],
                ],
            ],
            [
                'id' => 'writing-ielts-academic-2',
                'title' => '2. Từ Vựng Học Thuật & IELTS Band 7.5+ (Calligraphy)',
                'category' => 'IELTS Academic',
                'level' => 'B2 - C1',
                'mode' => 'canvas',
                'description' => 'Rèn chữ đẹp kết hợp ghi nhớ sâu các động từ & tính từ học thuật thường xuyên dùng trong IELTS Writing Task 1 & 2.',
                'items' => [
                    ['id' => 1, 'word' => 'significant', 'phonetic' => '/sɪɡˈnɪfɪkənt/', 'meaning' => 'đáng kể, quan trọng', 'hint' => 's-i-g-n-i-f-i-c-a-n-t (11 ký tự)', 'example' => 'There was a significant increase in 2025.'],
                    ['id' => 2, 'word' => 'resilient', 'phonetic' => '/rɪˈzɪliənt/', 'meaning' => 'kiên cường, bền bỉ', 'hint' => 'Chữ r mở đầu tròn, l cao thanh thoát', 'example' => 'Resilient learners never give up easily.'],
                    ['id' => 3, 'word' => 'meticulous', 'phonetic' => '/məˈtɪkjələs/', 'meaning' => 'tỉ mỉ, kỹ lưỡng', 'hint' => 'Chữ m 3 chân đều nhau trên đường baseline', 'example' => 'Meticulous preparation leads to success.'],
                    ['id' => 4, 'word' => 'sustainable', 'phonetic' => '/səˈsteɪnəbl/', 'meaning' => 'bền vững', 'hint' => 'Kết thúc bằng hậu tố -able rõ nét', 'example' => 'Countries invest in sustainable energy.'],
                ],
            ],
            [
                'id' => 'writing-daily-sentences-3',
                'title' => '3. Luyện Viết Câu Giao Tiếp & Email Công Sở',
                'category' => 'Viết câu ứng dụng',
                'level' => 'B1 - B2',
                'mode' => 'sentence',
                'description' => 'Thực hành viết câu hoàn chỉnh theo ngữ cảnh thực tế, kiểm tra ngữ pháp, từ khóa bắt buộc và nhận điểm thưởng XP.',
                'items' => [
                    [
                        'id' => 1,
                        'prompt_vi' => 'Tôi viết email này để hỏi về tiến độ dự án mới.',
                        'sample_en' => 'I am writing this email to inquire about the progress of the new project.',
                        'keywords' => ['writing', 'email', 'progress', 'project'],
                        'tip' => 'Dùng cấu trúc mở đầu trang trọng: "I am writing to inquire about..."',
                    ],
                    [
                        'id' => 2,
                        'prompt_vi' => 'Việc học từ vựng mỗi ngày giúp bạn cải thiện kỹ năng giao tiếp nhanh chóng.',
                        'sample_en' => 'Learning vocabulary every day helps you improve your communication skills quickly.',
                        'keywords' => ['vocabulary', 'improve', 'communication', 'skills'],
                        'tip' => 'Chú ý động từ chia số ít "helps" sau chủ ngữ V-ing ("Learning...").',
                    ],
                    [
                        'id' => 3,
                        'prompt_vi' => 'Mặc dù lịch trình bận rộn, cô ấy luôn dành 20 phút luyện nghe.',
                        'sample_en' => 'Despite her busy schedule, she always spends twenty minutes practicing listening.',
                        'keywords' => ['despite', 'schedule', 'always', 'listening'],
                        'tip' => 'Sau "Despite" dùng cụm danh từ ("her busy schedule"), không dùng mệnh đề.',
                    ],
                    [
                        'id' => 4,
                        'prompt_vi' => 'Cảm ơn bạn rất nhiều vì sự hỗ trợ nhiệt tình trong tuần qua.',
                        'sample_en' => 'Thank you very much for your enthusiastic support over the past week.',
                        'keywords' => ['thank', 'support', 'week'],
                        'tip' => 'Cấu trúc: "Thank you for + Noun Phrase".',
                    ],
                ],
            ],
            [
                'id' => 'writing-ielts-task2-4',
                'title' => '4. Viết Câu Luận Điểm IELTS Writing Task 2',
                'category' => 'IELTS Writing',
                'level' => 'B2 - C2',
                'mode' => 'sentence',
                'description' => 'Chinh phục cách diễn đạt câu luận điểm sắc bén về Công nghệ, Giáo dục và Môi trường chuẩn IELTS 7.5+.',
                'items' => [
                    [
                        'id' => 1,
                        'prompt_vi' => 'Công nghệ hiện đại đóng một vai trò không thể thiếu trong giáo dục đại học.',
                        'sample_en' => 'Modern technology plays an indispensable role in higher education.',
                        'keywords' => ['technology', 'plays', 'role', 'education'],
                        'tip' => 'Collocation đắt giá: "play an indispensable role in..."',
                    ],
                    [
                        'id' => 2,
                        'prompt_vi' => 'Chính phủ nên khuyến khích sử dụng giao thông công cộng để giảm ô nhiễm không khí.',
                        'sample_en' => 'Governments should encourage the use of public transport to reduce air pollution.',
                        'keywords' => ['governments', 'encourage', 'public', 'pollution'],
                        'tip' => 'Dùng "to reduce air pollution" để diễn đạt mục đích.',
                    ],
                    [
                        'id' => 3,
                        'prompt_vi' => 'Làm việc từ xa giúp nhân viên cân bằng giữa công việc và cuộc sống tốt hơn.',
                        'sample_en' => 'Working remotely enables employees to achieve a better work-life balance.',
                        'keywords' => ['working', 'employees', 'balance'],
                        'tip' => 'Động từ học thuật "enable someone to do something" thay cho "help".',
                    ],
                ],
            ],
        ];
    }

    /**
     * Merge base lessons with Admin custom lessons from AppSetting.
     */
    protected function getMergedLessons(): array
    {
        $base = $this->getBaseLessons();
        $customConfig = AppSetting::getJson('writing_custom_lessons', [
            'items' => [],
            'deleted_ids' => [],
        ]);

        $deleted = array_map('strval', $customConfig['deleted_ids'] ?? []);
        $customItems = collect($customConfig['items'] ?? [])->keyBy(fn ($l) => (string) ($l['id'] ?? ''));

        $merged = [];
        foreach ($base as $lesson) {
            $idStr = (string) $lesson['id'];
            if (in_array($idStr, $deleted, true)) {
                continue;
            }
            if ($customItems->has($idStr)) {
                $merged[] = array_merge($lesson, $customItems->get($idStr));
                $customItems->forget($idStr);
            } else {
                $merged[] = $lesson;
            }
        }

        foreach ($customItems as $extra) {
            if (!in_array((string) ($extra['id'] ?? ''), $deleted, true)) {
                $merged[] = $extra;
            }
        }

        return array_values($merged);
    }

    /**
     * GET /api/writing/lessons
     */
    public function getLessons(Request $request)
    {
        $lessons = $this->getMergedLessons();
        $user = $this->resolveUser($request);

        $progressMap = $user
            ? UserWritingProgress::where('user_id', $user->id)->get()->keyBy('lesson_id')
            : collect();

        $formatted = array_map(function ($lesson) use ($progressMap) {
            $prog = $progressMap->get($lesson['id']);
            $totalItems = count($lesson['items'] ?? []);
            $completedCount = $prog ? min($totalItems, (int) $prog->completed_count) : 0;
            $percent = $prog ? (int) $prog->progress_percent : 0;

            return array_merge($lesson, [
                'total_items' => $totalItems,
                'completed_count' => $completedCount,
                'completed_items_ids' => $prog ? ($prog->completed_items_json ?? []) : [],
                'progress_percent' => $percent,
                'best_score' => $prog ? (int) $prog->best_score : 0,
                'status' => $prog ? $prog->status : 'not_started',
                'last_practiced_at' => $prog && $prog->last_practiced_at ? $prog->last_practiced_at->toIso8601String() : null,
            ]);
        }, $lessons);

        return response()->json([
            'status' => 'success',
            'data' => $formatted,
        ]);
    }

    /**
     * GET /api/writing/progress
     */
    public function getProgress(Request $request)
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json([
                'status' => 'success',
                'data' => [
                    'lessons' => new \stdClass(),
                    'summary' => ['completed_lessons' => 0, 'completed_items' => 0],
                ],
            ]);
        }

        $rows = UserWritingProgress::where('user_id', $user->id)->get();
        $map = [];
        $totalCompletedItems = 0;
        $completedLessons = 0;

        foreach ($rows as $row) {
            $map[$row->lesson_id] = [
                'lesson_id' => $row->lesson_id,
                'completed_items_ids' => $row->completed_items_json ?? [],
                'completed_count' => $row->completed_count,
                'total_items' => $row->total_items,
                'progress_percent' => $row->progress_percent,
                'best_score' => $row->best_score,
                'status' => $row->status,
            ];
            $totalCompletedItems += (int) $row->completed_count;
            if ($row->status === 'completed') {
                $completedLessons++;
            }
        }

        return response()->json([
            'status' => 'success',
            'data' => [
                'lessons' => $map,
                'summary' => [
                    'completed_lessons' => $completedLessons,
                    'completed_items' => $totalCompletedItems,
                ],
            ],
        ]);
    }

    /**
     * POST /api/writing/progress
     */
    public function saveProgress(Request $request)
    {
        $validated = $request->validate([
            'lesson_id' => 'required|string|max:120',
            'lesson_title' => 'nullable|string|max:255',
            'mode' => 'nullable|string|in:canvas,sentence',
            'completed_item_ids' => 'required|array',
            'total_items' => 'required|integer|min:1',
            'score' => 'nullable|integer|min:0|max:100',
            'stroke_count' => 'nullable|integer|min:0',
            'item_label' => 'nullable|string|max:255',
            'prompt' => 'nullable|string|max:1000',
            'submitted_text' => 'nullable|string|max:5000',
            'corrected_text' => 'nullable|string|max:5000',
            'feedback' => 'nullable|string|max:2000',
            'feedback_items' => 'nullable|array',
            'duration_seconds' => 'nullable|integer|min:0',
        ]);

        $user = $this->resolveUser($request);
        $completedIds = array_values(array_unique(array_map('strval', $validated['completed_item_ids'])));
        $totalItems = (int) $validated['total_items'];
        $completedCount = min($totalItems, count($completedIds));
        $progressPercent = $totalItems > 0 ? min(100, (int) round(($completedCount / $totalItems) * 100)) : 0;
        $status = $completedCount >= $totalItems ? 'completed' : ($completedCount > 0 ? 'in_progress' : 'not_started');
        $score = (int) ($validated['score'] ?? $progressPercent);

        $xpAwarded = 0;
        $totalXp = $user ? (int) $user->xp_points : 0;

        if ($user) {
            $existing = UserWritingProgress::where('user_id', $user->id)
                ->where('lesson_id', $validated['lesson_id'])
                ->first();

            $prevCompleted = $existing ? (int) $existing->completed_count : 0;
            $deltaNew = max(0, $completedCount - $prevCompleted);
            if ($deltaNew > 0) {
                $xpAwarded = $deltaNew * 15;
            } elseif (($validated['stroke_count'] ?? 0) >= 3 && !$existing) {
                $xpAwarded = 10;
            }

            $prog = UserWritingProgress::updateOrCreate(
                [
                    'user_id' => $user->id,
                    'lesson_id' => $validated['lesson_id'],
                ],
                [
                    'lesson_title' => $validated['lesson_title'] ?? $validated['lesson_id'],
                    'mode' => $validated['mode'] ?? 'canvas',
                    'completed_items_json' => $completedIds,
                    'completed_count' => $completedCount,
                    'total_items' => $totalItems,
                    'progress_percent' => $progressPercent,
                    'best_score' => max($existing ? (int) $existing->best_score : 0, $score),
                    'last_stroke_count' => max($existing ? (int) $existing->last_stroke_count : 0, (int) ($validated['stroke_count'] ?? 0)),
                    'status' => $status,
                    'last_practiced_at' => now(),
                ]
            );

            ActivityTrackerService::record($user, 'writing', $xpAwarded, [
                'quizzes_completed' => $deltaNew > 0 ? 1 : 0,
                'study_minutes' => 1,
                'reference_id' => $validated['lesson_id'],
                'description' => 'Luyện viết: ' . ($validated['lesson_title'] ?? $validated['lesson_id']),
            ]);
            $totalXp = (int) $user->xp_points;

            // Record in unified Learning History
            UserLearningHistory::recordActivity(
                $user->id,
                'writing',
                $validated['lesson_title'] ?? 'Luyện viết OxVocab',
                [
                    'reference_id' => $validated['lesson_id'],
                    'category' => ($validated['mode'] ?? 'canvas') === 'canvas' ? 'Luyện viết nét & Từ' : 'Luyện viết câu',
                    'route_path' => '/writing?lesson=' . urlencode($validated['lesson_id']),
                    'score' => $completedCount,
                    'total_items' => $totalItems,
                    'accuracy_percent' => max($score, $progressPercent),
                    'progress_percent' => $progressPercent,
                    'xp_earned' => $xpAwarded,
                    'status' => $status === 'completed' ? 'completed' : 'in_progress',
                    'difficulty' => ($validated['mode'] ?? 'canvas') === 'sentence' ? 'Trung cấp' : 'Cơ bản',
                    'meta_json' => [
                        'mode' => $validated['mode'] ?? 'canvas',
                        'last_item' => $validated['item_label'] ?? null,
                        'completed_items' => $completedIds,
                    ],
                ],
                $validated['lesson_id']
            );
            $submittedText = trim((string) ($validated['submitted_text'] ?? $validated['item_label'] ?? ''));
            $wordCount = $submittedText !== '' ? count(array_filter(preg_split('/\s+/u', $submittedText) ?: [])) : 0;

            $lhRecorded = \App\Services\LearningHistoryService::record($user, [
                'module_type' => 'writing',
                'sub_type' => $validated['mode'] ?? 'sentence',
                'reference_id' => $validated['lesson_id'],
                'title' => $validated['lesson_title'] ?? 'Luyện viết OxVocab',
                'subtitle' => (($validated['mode'] ?? 'canvas') === 'canvas' ? 'Luyện viết nét & từ vựng' : 'Luyện viết câu & đoạn văn') . " • {$completedCount}/{$totalItems} mục",
                'status' => $status === 'completed' ? 'passed' : 'in_progress',
                'score' => (float) $score,
                'max_score' => 100,
                'correct_count' => $completedCount,
                'total_items' => $totalItems,
                'accuracy_percent' => (float) max($score, $progressPercent),
                'duration_seconds' => max(15, (int) ($validated['duration_seconds'] ?? 60)),
                'xp_earned' => $xpAwarded,
                'detail_payload' => [
                    'mode' => $validated['mode'] ?? 'canvas',
                    'prompt' => $validated['prompt'] ?? ($validated['item_label'] ?? $validated['lesson_title'] ?? ''),
                    'submitted_text' => $submittedText,
                    'word_count' => $wordCount,
                    'corrected_text' => $validated['corrected_text'] ?? '',
                    'feedback' => $validated['feedback'] ?? '',
                    'feedback_items' => $validated['feedback_items'] ?? [],
                    'items' => [[
                        'id' => (string) ($validated['item_label'] ?? $completedCount),
                        'prompt' => $validated['prompt'] ?? ($validated['item_label'] ?? ''),
                        'submitted_text' => $submittedText,
                        'word_count' => $wordCount,
                        'score' => $score,
                        'corrected_text' => $validated['corrected_text'] ?? '',
                        'feedback' => $validated['feedback'] ?? '',
                    ]],
                ],
                'action_url' => '/writing?lesson=' . urlencode($validated['lesson_id']),
                'merge_recent_minutes' => 25,
                'award_xp' => false,
            ]);
        }

        return response()->json([
            'status' => 'success',
            'notification' => $lhRecorded['notification'] ?? null,
            'unread_count' => $lhRecorded['unread_count'] ?? null,
            'data' => [
                'lesson_id' => $validated['lesson_id'],
                'completed_count' => $completedCount,
                'total_items' => $totalItems,
                'progress_percent' => $progressPercent,
                'status' => $status,
                'xp_awarded' => $xpAwarded,
                'total_xp' => $totalXp,
                'history_item' => $lhRecorded['history_item'] ?? null,
                'notification' => $lhRecorded['notification'] ?? null,
                'unread_count' => $lhRecorded['unread_count'] ?? null,
            ],
        ]);
    }

    /**
     * POST /api/writing/evaluate
     * Fast bilingual sentence & keyword evaluation
     */
    public function evaluateSentence(Request $request)
    {
        $validated = $request->validate([
            'user_text' => 'required|string|max:1200',
            'sample_en' => 'required|string|max:1200',
            'keywords' => 'nullable|array',
        ]);

        $normalize = fn (string $s) => preg_replace('/\s+/', ' ', trim(preg_replace('/[^\p{L}\p{N}\s\'-]/u', ' ', mb_strtolower($s))));

        $cleanUser = $normalize($validated['user_text']);
        $cleanSample = $normalize($validated['sample_en']);
        $keywords = array_map(fn ($k) => mb_strtolower(trim((string) $k)), $validated['keywords'] ?? []);

        $userWords = array_values(array_filter(explode(' ', $cleanUser)));
        $sampleWords = array_values(array_filter(explode(' ', $cleanSample)));

        $matchedKeywords = [];
        $missingKeywords = [];
        foreach ($keywords as $kw) {
            if ($kw === '') continue;
            if (str_contains($cleanUser, $kw)) {
                $matchedKeywords[] = $kw;
            } else {
                $missingKeywords[] = $kw;
            }
        }

        $keywordScore = count($keywords) > 0 ? (count($matchedKeywords) / count($keywords)) * 55 : 55;
        similar_text($cleanUser, $cleanSample, $simPct);
        $simScore = ($simPct / 100) * 45;
        $finalScore = (int) min(100, round($keywordScore + $simScore));

        // Ensure minimum length guard
        if (count($userWords) < max(2, (int) floor(count($sampleWords) * 0.45))) {
            $finalScore = min($finalScore, 45);
        }

        $passed = $finalScore >= 75;
        $feedback = $passed
            ? 'Câu viết rất tự nhiên, đúng trọng tâm ngữ pháp và đủ từ khóa học thuật!'
            : (count($missingKeywords) > 0
                ? 'Câu của bạn chưa có các từ khóa gợi ý: ' . implode(', ', $missingKeywords) . '. Hãy bổ sung và kiểm tra lại cấu trúc thì nhé.'
                : 'Ý chính đã gần đạt! Hãy điều chỉnh trật tự từ theo câu mẫu để đạt độ tự nhiên cao hơn.');

        return response()->json([
            'status' => 'success',
            'data' => [
                'score' => $finalScore,
                'passed' => $passed,
                'matched_keywords' => $matchedKeywords,
                'missing_keywords' => $missingKeywords,
                'feedback' => $feedback,
                'sample_en' => $validated['sample_en'],
            ],
        ]);
    }

    /**
     * POST /api/admin/writing/lessons
     */
    public function adminSaveLesson(Request $request)
    {
        $user = $this->resolveUser($request);
        if (!$user || (!$user->isAdmin() && !$user->hasPermission('manage_curriculum') && !$user->hasPermission('manage_vocab'))) {
            return response()->json(['status' => 'error', 'message' => 'Không có quyền quản lý bài Luyện viết.'], 403);
        }

        $validated = $request->validate([
            'id' => 'nullable|string|max:120',
            'title' => 'required|string|max:255',
            'category' => 'nullable|string|max:100',
            'level' => 'nullable|string|max:40',
            'mode' => 'required|in:canvas,sentence',
            'description' => 'nullable|string|max:600',
            'items' => 'required|array|min:1',
        ]);

        $lessonId = $validated['id'] ?: ('writing-custom-' . time());
        $config = AppSetting::getJson('writing_custom_lessons', ['items' => [], 'deleted_ids' => []]);
        $items = array_values(array_filter($config['items'] ?? [], fn ($l) => ($l['id'] ?? '') !== $lessonId));

        $newLesson = [
            'id' => $lessonId,
            'title' => $validated['title'],
            'category' => $validated['category'] ?? 'Tùy chỉnh',
            'level' => $validated['level'] ?? 'B1 - B2',
            'mode' => $validated['mode'],
            'description' => $validated['description'] ?? 'Bài luyện viết do Quản trị viên biên soạn.',
            'items' => array_values($validated['items']),
        ];

        array_unshift($items, $newLesson);
        $config['items'] = $items;
        $config['deleted_ids'] = array_values(array_diff($config['deleted_ids'] ?? [], [$lessonId]));
        AppSetting::setJson('writing_custom_lessons', $config);

        return response()->json([
            'status' => 'success',
            'message' => 'Đã lưu & đồng bộ bài Luyện viết thành công!',
            'data' => $newLesson,
        ]);
    }

    /**
     * DELETE /api/admin/writing/lessons/{id}
     */
    public function adminDeleteLesson(Request $request, string $id)
    {
        $user = $this->resolveUser($request);
        if (!$user || (!$user->isAdmin() && !$user->hasPermission('manage_curriculum') && !$user->hasPermission('manage_vocab'))) {
            return response()->json(['status' => 'error', 'message' => 'Không có quyền xóa bài Luyện viết.'], 403);
        }

        $config = AppSetting::getJson('writing_custom_lessons', ['items' => [], 'deleted_ids' => []]);
        $config['items'] = array_values(array_filter($config['items'] ?? [], fn ($l) => ($l['id'] ?? '') !== $id));
        $deleted = $config['deleted_ids'] ?? [];
        if (!in_array($id, $deleted, true)) {
            $deleted[] = $id;
        }
        $config['deleted_ids'] = $deleted;
        AppSetting::setJson('writing_custom_lessons', $config);

        return response()->json([
            'status' => 'success',
            'message' => 'Đã xóa bài Luyện viết!',
        ]);
    }
}
