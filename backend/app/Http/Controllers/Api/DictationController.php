<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Laravel\Sanctum\PersonalAccessToken;
use App\Models\User;
use App\Models\AppSetting;
use App\Models\UserStudyLog;
use App\Models\UserListeningProgress;
use App\Models\UserLearningHistory;
use App\Services\ActivityTrackerService;
use Carbon\Carbon;
use Illuminate\Support\Facades\File;

class DictationController extends Controller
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
     * Load raw dataset from JSON file merged with Admin custom overrides.
     */
    protected function getDataset(): array
    {
        $path = database_path('data/dictation_dataset.json');
        if (!File::exists($path)) {
            $path = base_path('../frontend/src/data/dictation_dataset.json');
        }

        $base = File::exists($path)
            ? (json_decode(File::get($path), true) ?: ['categories' => [], 'lessons' => [], 'tips' => []])
            : ['categories' => [], 'lessons' => [], 'tips' => []];

        $custom = AppSetting::getJson('dictation_custom_lessons', ['items' => [], 'deleted_ids' => []]);
        $deleted = array_map('strval', $custom['deleted_ids'] ?? []);
        $customById = collect($custom['items'] ?? [])->keyBy(fn ($l) => (string) ($l['id'] ?? ''));

        $lessons = [];
        foreach ($base['lessons'] ?? [] as $lesson) {
            $idStr = (string) ($lesson['id'] ?? '');
            if (in_array($idStr, $deleted, true)) {
                continue;
            }
            if ($customById->has($idStr)) {
                $lessons[] = array_merge($lesson, $customById->get($idStr));
                $customById->forget($idStr);
            } else {
                $lessons[] = $lesson;
            }
        }

        foreach ($customById as $extra) {
            if (!in_array((string) ($extra['id'] ?? ''), $deleted, true)) {
                array_unshift($lessons, $extra);
            }
        }

        $base['lessons'] = array_values($lessons);
        return $base;
    }

    /**
     * GET /api/dictation/categories
     */
    public function getCategories()
    {
        $data = $this->getDataset();
        $categories = $data['categories'] ?? [];
        $lessons = $data['lessons'] ?? [];

        // Count lessons per category
        foreach ($categories as &$cat) {
            $cat['lessonCount'] = count(array_filter($lessons, fn($l) => ($l['categoryId'] ?? '') === $cat['id']));
            $cat['totalChallenges'] = array_sum(array_map(
                fn($l) => ($l['categoryId'] ?? '') === $cat['id'] ? ($l['totalChallenges'] ?? 0) : 0,
                $lessons
            ));
        }

        return response()->json([
            'status' => 'success',
            'data' => [
                'categories' => $categories,
                'tips' => $data['tips'] ?? [],
                'totalLessons' => count($lessons),
            ]
        ]);
    }

    /**
     * GET /api/dictation/lessons
     */
    public function getLessons(Request $request)
    {
        $data = $this->getDataset();
        $lessons = $data['lessons'] ?? [];
        $categoryId = $request->query('category');

        if ($categoryId && $categoryId !== 'all') {
            $lessons = array_values(array_filter($lessons, fn($l) => ($l['categoryId'] ?? '') === $categoryId));
        }

        $user = $this->resolveUser($request);
        $progressMap = $user
            ? UserListeningProgress::where('user_id', $user->id)->get()->keyBy('lesson_id')
            : collect();

        // Return summary without heavy challenge arrays for fast listing, enriched with User progress
        $summary = array_map(function($l) use ($progressMap) {
            $prog = $progressMap->get($l['id']);
            $totalChallenges = (int) ($l['totalChallenges'] ?? count($l['challenges'] ?? []));
            $completedCount = $prog ? min($totalChallenges, (int) $prog->completed_count) : 0;
            $progressPercent = $prog ? (int) $prog->progress_percent : 0;

            return [
                'id' => $l['id'],
                'slug' => $l['slug'] ?? $l['id'],
                'categoryId' => $l['categoryId'] ?? 'short-stories',
                'categoryName' => $l['categoryName'] ?? 'Luyện Nghe',
                'title' => $l['title'],
                'level' => $l['level'] ?? 'A1 - B2',
                'color' => $l['color'] ?? '#00b074',
                'totalChallenges' => $totalChallenges,
                'completed_count' => $completedCount,
                'progress_percent' => $progressPercent,
                'status' => $prog ? $prog->status : 'not_started',
                'current_challenge_index' => $prog ? (int) $prog->current_challenge_index : 0,
                'audio_current_time' => $prog ? (float) $prog->audio_current_time : 0.0,
                'completed_challenge_ids' => $prog ? ($prog->completed_challenges_json ?? []) : [],
                'last_listened_at' => $prog && $prog->last_listened_at ? $prog->last_listened_at->toIso8601String() : null,
            ];
        }, $lessons);

        return response()->json([
            'status' => 'success',
            'data' => $summary
        ]);
    }

    /**
     * GET /api/dictation/progress
     */
    public function getProgress(Request $request)
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json([
                'status' => 'success',
                'data' => [
                    'lessons' => new \stdClass(),
                    'summary' => [
                        'total_completed_challenges' => 0,
                        'lessons_in_progress' => 0,
                        'lessons_completed' => 0,
                    ],
                ],
            ]);
        }

        $rows = UserListeningProgress::where('user_id', $user->id)->get();
        $map = [];
        $totalCompletedChallenges = 0;
        $inProgress = 0;
        $completed = 0;

        foreach ($rows as $row) {
            $map[$row->lesson_id] = [
                'lesson_id' => $row->lesson_id,
                'lesson_slug' => $row->lesson_slug,
                'current_challenge_index' => $row->current_challenge_index,
                'audio_current_time' => (float) $row->audio_current_time,
                'audio_duration' => (float) $row->audio_duration,
                'completed_challenge_ids' => $row->completed_challenges_json ?? [],
                'completed_count' => $row->completed_count,
                'total_challenges' => $row->total_challenges,
                'progress_percent' => $row->progress_percent,
                'status' => $row->status,
                'last_listened_at' => optional($row->last_listened_at)->toIso8601String(),
            ];
            $totalCompletedChallenges += (int) $row->completed_count;
            if ($row->status === 'completed') {
                $completed++;
            } elseif ($row->status === 'in_progress') {
                $inProgress++;
            }
        }

        return response()->json([
            'status' => 'success',
            'data' => [
                'lessons' => $map,
                'summary' => [
                    'total_completed_challenges' => $totalCompletedChallenges,
                    'lessons_in_progress' => $inProgress,
                    'lessons_completed' => $completed,
                ],
            ],
        ]);
    }

    /**
     * POST /api/dictation/progress
     */
    public function saveProgress(Request $request)
    {
        $validated = $request->validate([
            'lesson_id' => 'required|string|max:120',
            'lesson_slug' => 'nullable|string|max:120',
            'lesson_title' => 'nullable|string|max:255',
            'category_id' => 'nullable|string|max:100',
            'current_challenge_index' => 'required|integer|min:0',
            'audio_current_time' => 'nullable|numeric|min:0',
            'audio_duration' => 'nullable|numeric|min:0',
            'completed_challenge_ids' => 'nullable|array',
            'total_challenges' => 'required|integer|min:1',
        ]);

        $user = $this->resolveUser($request);
        $completedIds = array_values(array_unique(array_map('strval', $validated['completed_challenge_ids'] ?? [])));
        $total = (int) $validated['total_challenges'];
        $completedCount = min($total, count($completedIds));
        $progressPercent = $total > 0 ? min(100, (int) round(($completedCount / $total) * 100)) : 0;

        // If user has started listening or completed sentences, track active status cleanly
        $audioTime = (float) ($validated['audio_current_time'] ?? 0);
        $status = $completedCount >= $total
            ? 'completed'
            : (($completedCount > 0 || $audioTime > 0.5 || $validated['current_challenge_index'] > 0) ? 'in_progress' : 'not_started');

        if ($user) {
            $existing = UserListeningProgress::where('user_id', $user->id)
                ->where('lesson_id', $validated['lesson_id'])
                ->first();

            // Merge completed challenge IDs so client tabs never lose earlier completions
            if ($existing && is_array($existing->completed_challenges_json)) {
                $completedIds = array_values(array_unique(array_merge(
                    array_map('strval', $existing->completed_challenges_json),
                    $completedIds
                )));
                $completedCount = min($total, count($completedIds));
                $progressPercent = $total > 0 ? min(100, (int) round(($completedCount / $total) * 100)) : 0;
                $status = $completedCount >= $total ? 'completed' : (($completedCount > 0 || $audioTime > 0.5 || $validated['current_challenge_index'] > 0) ? 'in_progress' : 'not_started');
            }

            UserListeningProgress::updateOrCreate(
                [
                    'user_id' => $user->id,
                    'lesson_id' => $validated['lesson_id'],
                ],
                [
                    'lesson_slug' => $validated['lesson_slug'] ?? $validated['lesson_id'],
                    'lesson_title' => $validated['lesson_title'] ?? $validated['lesson_id'],
                    'category_id' => $validated['category_id'] ?? null,
                    'current_challenge_index' => (int) $validated['current_challenge_index'],
                    'audio_current_time' => round($audioTime, 2),
                    'audio_duration' => round((float) ($validated['audio_duration'] ?? 0), 2),
                    'completed_challenges_json' => $completedIds,
                    'completed_count' => $completedCount,
                    'total_challenges' => $total,
                    'progress_percent' => $progressPercent,
                    'status' => $status,
                    'last_listened_at' => now(),
                ]
            );

            $slug = $validated['lesson_slug'] ?? $validated['lesson_id'];
            UserLearningHistory::recordActivity(
                $user->id,
                'listening',
                $validated['lesson_title'] ?? ('Bài nghe ' . $validated['lesson_id']),
                [
                    'reference_id' => $validated['lesson_id'],
                    'category' => 'Luyện nghe Dictation',
                    'route_path' => '/dictation/' . urlencode($slug),
                    'score' => $completedCount,
                    'total_items' => $total,
                    'accuracy_percent' => $progressPercent,
                    'progress_percent' => $progressPercent,
                    'xp_earned' => $completedCount * 20,
                    'status' => $status === 'completed' ? 'completed' : 'in_progress',
                    'difficulty' => 'Nghe & Chép',
                    'meta_json' => [
                        'audio_current_time' => round($audioTime, 2),
                        'current_challenge_index' => (int) $validated['current_challenge_index'],
                        'completed_challenge_ids' => $completedIds,
                    ],
                ],
                $validated['lesson_id']
            );
        }

        return response()->json([
            'status' => 'success',
            'data' => [
                'lesson_id' => $validated['lesson_id'],
                'completed_count' => $completedCount,
                'total_challenges' => $total,
                'progress_percent' => $progressPercent,
                'status' => $status,
                'current_challenge_index' => (int) $validated['current_challenge_index'],
                'audio_current_time' => round($audioTime, 2),
                'completed_challenge_ids' => $completedIds,
            ],
        ]);
    }

    /**
     * GET /api/dictation/lesson/{slug}
     */
    public function getLesson($slug)
    {
        $data = $this->getDataset();
        $lessons = $data['lessons'] ?? [];

        $found = null;
        foreach ($lessons as $l) {
            if ($l['slug'] === $slug || $l['id'] === $slug) {
                $found = $l;
                break;
            }
        }

        if (!$found && !empty($lessons)) {
            $found = $lessons[0];
        }

        if (!$found) {
            return response()->json([
                'status' => 'error',
                'message' => 'Lesson not found'
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data' => [
                'lesson' => $found,
                'tips' => $data['tips'] ?? []
            ]
        ]);
    }

    /**
     * POST /api/dictation/submit-challenge
     */
    public function submitChallenge(Request $request)
    {
        $validated = $request->validate([
            'lesson_id' => 'required|string',
            'lesson_title' => 'nullable|string|max:255',
            'lesson_slug' => 'nullable|string|max:120',
            'total_challenges' => 'nullable|integer|min:1',
            'current_challenge_index' => 'nullable|integer|min:0',
            'audio_current_time' => 'nullable|numeric|min:0',
            'challenge_id' => 'required',
            'accuracy' => 'nullable|numeric',
            'attempts' => 'nullable|integer',
            'time_spent' => 'nullable|numeric',
            'expected_text' => 'nullable|string|max:2000',
            'user_text' => 'nullable|string|max:2000',
            'listen_count' => 'nullable|integer|min:0',
            'playback_rate' => 'nullable|numeric|min:0.5|max:2',
        ]);

        $earnedXp = 20;
        $user = $this->resolveUser($request);

        $totalXp = $user ? $user->xp_points : 0;
        $xpAwardedNow = 0;

        if ($user) {
            $cacheKey = "dictation_reward_{$user->id}_{$validated['lesson_id']}_{$validated['challenge_id']}";
            if (!Cache::has($cacheKey)) {
                Cache::put($cacheKey, true, now()->addDays(7));
                $xpAwardedNow = $earnedXp;
            }

            ActivityTrackerService::record($user, 'listening', $xpAwardedNow, [
                'quizzes_completed' => $xpAwardedNow > 0 ? 1 : 0,
                'study_minutes' => max(1, (int) round(($validated['time_spent'] ?? 30) / 60)),
                'reference_id' => $validated['lesson_id'] . '_' . $validated['challenge_id'],
                'description' => "Nghe chép chính tả: " . ($validated['lesson_title'] ?? $validated['lesson_id']),
            ]);

            // Persist per-lesson listening progress & history
            $prog = UserListeningProgress::firstOrNew([
                'user_id' => $user->id,
                'lesson_id' => $validated['lesson_id'],
            ]);
            $completedIds = is_array($prog->completed_challenges_json) ? array_map('strval', $prog->completed_challenges_json) : [];
            $chIdStr = (string) $validated['challenge_id'];
            if (!in_array($chIdStr, $completedIds, true)) {
                $completedIds[] = $chIdStr;
            }
            $totalChallenges = (int) ($validated['total_challenges'] ?? max(1, $prog->total_challenges ?: count($completedIds)));
            $completedCount = min($totalChallenges, count($completedIds));
            $pct = $totalChallenges > 0 ? min(100, (int) round(($completedCount / $totalChallenges) * 100)) : 0;
            $status = $completedCount >= $totalChallenges ? 'completed' : 'in_progress';

            $prog->lesson_slug = $validated['lesson_slug'] ?? $prog->lesson_slug ?? $validated['lesson_id'];
            $prog->lesson_title = $validated['lesson_title'] ?? $prog->lesson_title ?? $validated['lesson_id'];
            $prog->completed_challenges_json = $completedIds;
            $prog->completed_count = $completedCount;
            $prog->total_challenges = $totalChallenges;
            $prog->progress_percent = $pct;
            $prog->status = $status;
            if (isset($validated['current_challenge_index'])) {
                $prog->current_challenge_index = (int) $validated['current_challenge_index'];
            }
            if (isset($validated['audio_current_time'])) {
                $prog->audio_current_time = (float) $validated['audio_current_time'];
            }
            $prog->last_listened_at = now();
            $prog->save();

            UserLearningHistory::recordActivity(
                $user->id,
                'listening',
                $prog->lesson_title ?: ('Bài nghe ' . $validated['lesson_id']),
                [
                    'reference_id' => $validated['lesson_id'],
                    'category' => 'Luyện nghe Dictation',
                    'route_path' => '/dictation/' . urlencode($prog->lesson_slug ?: $validated['lesson_id']),
                    'score' => $completedCount,
                    'total_items' => $totalChallenges,
                    'accuracy_percent' => $pct,
                    'progress_percent' => $pct,
                    'xp_earned' => $xpAwardedNow,
                    'status' => $status === 'completed' ? 'completed' : 'in_progress',
                    'difficulty' => 'Nghe & Chép',
                    'meta_json' => [
                        'audio_current_time' => $prog->audio_current_time,
                        'current_challenge_index' => $prog->current_challenge_index,
                        'completed_challenge_ids' => $completedIds,
                    ],
                ],
                $validated['lesson_id']
            );

            $expectedText = trim((string) ($validated['expected_text'] ?? ''));
            $userText = trim((string) ($validated['user_text'] ?? $expectedText));
            $wordDiff = $expectedText !== ''
                ? \App\Services\LearningHistoryService::buildWordDiff($expectedText, $userText)
                : ['words' => [], 'matched_count' => 0, 'expected_count' => 0, 'accuracy' => (float) ($validated['accuracy'] ?? 100)];

            $lhRecorded = \App\Services\LearningHistoryService::record($user, [
                'module_type' => 'dictation',
                'sub_type' => 'sentence',
                'reference_id' => (string) $validated['lesson_id'],
                'title' => $prog->lesson_title ?: ('Nghe chép: ' . $validated['lesson_id']),
                'subtitle' => "Nghe chép chính tả • {$completedCount}/{$totalChallenges} câu",
                'status' => $status === 'completed' ? 'passed' : 'in_progress',
                'score' => (float) $completedCount,
                'max_score' => (float) $totalChallenges,
                'correct_count' => $completedCount,
                'total_items' => $totalChallenges,
                'accuracy_percent' => (float) ($validated['accuracy'] ?? $wordDiff['accuracy'] ?? $pct),
                'duration_seconds' => max(10, (int) round($validated['time_spent'] ?? 30)),
                'xp_earned' => $xpAwardedNow,
                'detail_payload' => [
                    'lesson_id' => $validated['lesson_id'],
                    'expected_text' => $expectedText,
                    'user_text' => $userText,
                    'word_diff' => $wordDiff['words'],
                    'listen_count' => (int) ($validated['listen_count'] ?? $validated['attempts'] ?? 1),
                    'playback_rate' => (float) ($validated['playback_rate'] ?? 1.0),
                    'items' => [[
                        'id' => (string) $validated['challenge_id'],
                        'expected_text' => $expectedText,
                        'user_text' => $userText,
                        'word_diff' => $wordDiff['words'],
                        'accuracy' => (float) ($validated['accuracy'] ?? $wordDiff['accuracy'] ?? 100),
                        'listen_count' => (int) ($validated['listen_count'] ?? $validated['attempts'] ?? 1),
                        'playback_rate' => (float) ($validated['playback_rate'] ?? 1.0),
                    ]],
                ],
                'action_url' => '/dictation/' . urlencode($prog->lesson_slug ?: $validated['lesson_id']),
                'merge_recent_minutes' => 30,
                'award_xp' => false,
            ]);

            $totalXp = $user->xp_points;
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Ghi nhận hoàn thành câu chính tả!',
            'notification' => $lhRecorded['notification'] ?? null,
            'unread_count' => $lhRecorded['unread_count'] ?? null,
            'data' => [
                'earned_xp' => $xpAwardedNow ?: $earnedXp,
                'xp_awarded_now' => $xpAwardedNow,
                'total_xp' => $totalXp,
                'accuracy' => $validated['accuracy'] ?? 100,
                'history_item' => $lhRecorded['history_item'] ?? null,
                'notification' => $lhRecorded['notification'] ?? null,
                'unread_count' => $lhRecorded['unread_count'] ?? null,
            ]
        ]);
    }

    /**
     * POST /api/admin/dictation/lessons
     */
    public function adminSaveLesson(Request $request)
    {
        $user = $this->resolveUser($request);
        if (!$user || (!$user->isAdmin() && !$user->hasPermission('manage_curriculum') && !$user->hasPermission('manage_vocab'))) {
            return response()->json(['status' => 'error', 'message' => 'Không có quyền quản lý bài nghe.'], 403);
        }

        $validated = $request->validate([
            'id' => 'nullable|string|max:120',
            'title' => 'required|string|max:255',
            'categoryId' => 'required|string|max:100',
            'categoryName' => 'nullable|string|max:120',
            'level' => 'nullable|string|max:40',
            'audioSrc' => 'nullable|string|max:500',
            'challenges' => 'required|array|min:1',
        ]);

        $id = $validated['id'] ?: ('dictation-custom-' . time());
        $config = AppSetting::getJson('dictation_custom_lessons', ['items' => [], 'deleted_ids' => []]);
        $items = array_values(array_filter($config['items'] ?? [], fn ($l) => ($l['id'] ?? '') !== $id));

        $challenges = [];
        foreach (array_values($validated['challenges']) as $idx => $ch) {
            $challenges[] = [
                'id' => $ch['id'] ?? ($idx + 1),
                'position' => $idx + 1,
                'content' => $ch['content'] ?? '',
                'vietnamese' => $ch['vietnamese'] ?? '',
                'audioSrc' => $ch['audioSrc'] ?? ($validated['audioSrc'] ?? null),
            ];
        }

        $lesson = [
            'id' => $id,
            'slug' => $id,
            'categoryId' => $validated['categoryId'],
            'categoryName' => $validated['categoryName'] ?? 'Bài Nghe Tùy Chỉnh',
            'title' => $validated['title'],
            'level' => $validated['level'] ?? 'B1 - B2',
            'color' => '#00b074',
            'audioSrc' => $validated['audioSrc'] ?? null,
            'totalChallenges' => count($challenges),
            'challenges' => $challenges,
        ];

        array_unshift($items, $lesson);
        $config['items'] = $items;
        $config['deleted_ids'] = array_values(array_diff($config['deleted_ids'] ?? [], [$id]));
        AppSetting::setJson('dictation_custom_lessons', $config);

        return response()->json([
            'status' => 'success',
            'message' => 'Đã lưu & đồng bộ bài Nghe Chép Chính Tả thành công!',
            'data' => $lesson,
        ]);
    }

    /**
     * DELETE /api/admin/dictation/lessons/{id}
     */
    public function adminDeleteLesson(Request $request, string $id)
    {
        $user = $this->resolveUser($request);
        if (!$user || (!$user->isAdmin() && !$user->hasPermission('manage_curriculum') && !$user->hasPermission('manage_vocab'))) {
            return response()->json(['status' => 'error', 'message' => 'Không có quyền xóa bài nghe.'], 403);
        }

        $config = AppSetting::getJson('dictation_custom_lessons', ['items' => [], 'deleted_ids' => []]);
        $config['items'] = array_values(array_filter($config['items'] ?? [], fn ($l) => ($l['id'] ?? '') !== $id));
        $deleted = $config['deleted_ids'] ?? [];
        if (!in_array($id, $deleted, true)) {
            $deleted[] = $id;
        }
        $config['deleted_ids'] = $deleted;
        AppSetting::setJson('dictation_custom_lessons', $config);

        return response()->json([
            'status' => 'success',
            'message' => 'Đã xóa bài Nghe!',
        ]);
    }
}
