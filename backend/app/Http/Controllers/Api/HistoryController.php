<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use App\Models\User;
use App\Models\QuizHistory;
use App\Models\UserLearningHistory;
use Carbon\Carbon;

class HistoryController extends Controller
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
     * Backfill legacy quiz_histories records into unified user_learning_histories once.
     */
    private function syncLegacyQuizHistories(User $user): void
    {
        $legacyQuizzes = QuizHistory::where('user_id', $user->id)
            ->orderBy('created_at', 'desc')
            ->limit(50)
            ->get();

        foreach ($legacyQuizzes as $qh) {
            $refId = 'legacy_quiz_' . $qh->id;
            $exists = UserLearningHistory::where('user_id', $user->id)
                ->where('reference_id', $refId)
                ->exists();

            if ($exists) {
                continue;
            }

            $routePath = match ($qh->quiz_type) {
                'grammar' => '/grammar',
                'topic_vocab' => '/topics',
                default => '/daily',
            };

            $category = match ($qh->quiz_type) {
                'grammar' => 'Ngữ pháp',
                'topic_vocab' => 'Chủ đề Từ vựng',
                default => 'Học theo ngày',
            };

            UserLearningHistory::create([
                'user_id' => $user->id,
                'activity_type' => $qh->quiz_type === 'grammar' ? 'grammar' : 'quiz',
                'reference_id' => $refId,
                'title' => $qh->reference_info ?: 'Bài kiểm tra trắc nghiệm',
                'category' => $category,
                'route_path' => $routePath,
                'score' => (int) $qh->correct_answers,
                'total_items' => (int) $qh->total_questions,
                'accuracy_percent' => (float) $qh->accuracy_percent,
                'progress_percent' => 100,
                'xp_earned' => (int) $qh->xp_earned,
                'status' => ($qh->accuracy_percent >= 80) ? 'completed' : 'needs_review',
                'difficulty' => 'Trung bình',
                'meta_json' => [
                    'questions' => $qh->details_json ?? [],
                    'quiz_type' => $qh->quiz_type,
                ],
                'last_interacted_at' => $qh->created_at ?? now(),
            ]);
        }
    }

    /**
     * GET /api/user/history
     */
    public function index(Request $request)
    {
        if (function_exists('session_write_close')) {
            @session_write_close();
        }
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json([
                'status' => 'guest',
                'message' => 'Khách vãng lai sử dụng dữ liệu cục bộ.',
                'data' => [
                    'records' => [],
                    'summary' => [
                        'total_attempts' => 0,
                        'passed_attempts' => 0,
                        'in_progress_count' => 0,
                        'average_score' => 0,
                    ],
                    'pagination' => [
                        'current_page' => 1,
                        'last_page' => 1,
                        'per_page' => 20,
                        'total' => 0,
                    ],
                ],
            ]);
        }

        $this->syncLegacyQuizHistories($user);

        $type = $request->query('type', 'all');
        $period = $request->query('period', 'all');
        $search = trim((string) $request->query('q', ''));
        $perPage = max(5, min(100, (int) $request->query('per_page', 15)));

        $baseQuery = UserLearningHistory::where('user_id', $user->id);

        // Compute aggregate summary across all user history
        $allRecords = (clone $baseQuery)->get(['id', 'status', 'accuracy_percent', 'progress_percent']);
        $totalAll = $allRecords->count();
        $passedAll = $allRecords->filter(fn ($r) => $r->status === 'completed' || $r->accuracy_percent >= 80 || $r->progress_percent >= 100)->count();
        $inProgressAll = $allRecords->filter(fn ($r) => $r->status === 'in_progress')->count();
        $avgScoreAll = $totalAll > 0 ? round($allRecords->avg('accuracy_percent')) : 0;

        $filteredQuery = clone $baseQuery;

        if ($type && $type !== 'all') {
            if ($type === 'quiz_all') {
                $filteredQuery->whereIn('activity_type', ['quiz', 'grammar', 'curriculum']);
            } else {
                $filteredQuery->where('activity_type', $type);
            }
        }

        if ($period === 'today') {
            $filteredQuery->where('last_interacted_at', '>=', Carbon::today());
        } elseif ($period === '7d') {
            $filteredQuery->where('last_interacted_at', '>=', Carbon::now()->subDays(7));
        } elseif ($period === '30d') {
            $filteredQuery->where('last_interacted_at', '>=', Carbon::now()->subDays(30));
        }

        if ($search !== '') {
            $filteredQuery->where(function ($sub) use ($search) {
                $sub->where('title', 'like', "%{$search}%")
                    ->orWhere('category', 'like', "%{$search}%")
                    ->orWhere('difficulty', 'like', "%{$search}%");
            });
        }

        $paginator = $filteredQuery
            ->orderByDesc('last_interacted_at')
            ->orderByDesc('id')
            ->paginate($perPage);

        $records = collect($paginator->items())->map(function (UserLearningHistory $rec) {
            return [
                'id' => $rec->id,
                'activity_type' => $rec->activity_type,
                'reference_id' => $rec->reference_id,
                'title' => $rec->title,
                'category' => $rec->category,
                'route_path' => $rec->route_path,
                'score' => $rec->score,
                'total_items' => $rec->total_items,
                'accuracy_percent' => round((float) $rec->accuracy_percent, 1),
                'progress_percent' => $rec->progress_percent,
                'xp_earned' => $rec->xp_earned,
                'status' => $rec->status,
                'difficulty' => $rec->difficulty,
                'meta' => $rec->meta_json ?? [],
                'last_interacted_at' => optional($rec->last_interacted_at ?? $rec->created_at)->toIso8601String(),
                'formatted_date' => optional($rec->last_interacted_at ?? $rec->created_at)->format('H:i d/m/Y'),
            ];
        });

        return response()->json([
            'status' => 'success',
            'data' => [
                'records' => $records,
                'summary' => [
                    'total_attempts' => $totalAll,
                    'passed_attempts' => $passedAll,
                    'in_progress_count' => $inProgressAll,
                    'average_score' => $avgScoreAll,
                ],
                'pagination' => [
                    'current_page' => $paginator->currentPage(),
                    'last_page' => $paginator->lastPage(),
                    'per_page' => $paginator->perPage(),
                    'total' => $paginator->total(),
                ],
            ],
        ]);
    }

    /**
     * POST /api/user/history
     */
    public function store(Request $request)
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'Bạn cần đăng nhập để lưu lịch sử.'], 401);
        }

        $validated = $request->validate([
            'activity_type' => 'required|string|in:flashcard,listening,writing,quiz,grammar,curriculum',
            'reference_id' => 'nullable|string|max:140',
            'upsert_by_ref' => 'nullable|boolean',
            'title' => 'required|string|max:255',
            'category' => 'nullable|string|max:100',
            'route_path' => 'nullable|string|max:255',
            'score' => 'nullable|integer|min:0',
            'total_items' => 'nullable|integer|min:0',
            'accuracy_percent' => 'nullable|numeric|min:0|max:100',
            'progress_percent' => 'nullable|integer|min:0|max:100',
            'xp_earned' => 'nullable|integer|min:0',
            'status' => 'nullable|string|in:completed,in_progress,needs_review,failed',
            'difficulty' => 'nullable|string|max:50',
            'meta' => 'nullable|array',
        ]);

        $upsertRef = !empty($validated['upsert_by_ref']) ? ($validated['reference_id'] ?? null) : null;

        $record = UserLearningHistory::recordActivity(
            $user->id,
            $validated['activity_type'],
            $validated['title'],
            [
                'reference_id' => $validated['reference_id'] ?? null,
                'category' => $validated['category'] ?? 'Học tập',
                'route_path' => $validated['route_path'] ?? null,
                'score' => $validated['score'] ?? 0,
                'total_items' => $validated['total_items'] ?? 0,
                'accuracy_percent' => $validated['accuracy_percent'] ?? 0,
                'progress_percent' => $validated['progress_percent'] ?? 100,
                'xp_earned' => $validated['xp_earned'] ?? 0,
                'status' => $validated['status'] ?? 'completed',
                'difficulty' => $validated['difficulty'] ?? 'Trung bình',
                'meta_json' => $validated['meta'] ?? [],
                'last_interacted_at' => now(),
            ],
            $upsertRef
        );

        return response()->json([
            'status' => 'success',
            'data' => [
                'id' => $record->id,
                'activity_type' => $record->activity_type,
                'title' => $record->title,
                'formatted_date' => optional($record->last_interacted_at)->format('H:i d/m/Y'),
            ],
        ], 201);
    }

    /**
     * DELETE /api/user/history/{id}
     */
    public function destroy(Request $request, $id)
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'Bạn cần đăng nhập để xóa.'], 401);
        }

        $record = UserLearningHistory::where('user_id', $user->id)->where('id', $id)->first();
        if (!$record) {
            return response()->json(['status' => 'error', 'message' => 'Không tìm thấy bản ghi lịch sử.'], 404);
        }

        $record->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Đã xóa bản ghi lịch sử thành công.',
        ]);
    }

    /**
     * DELETE /api/user/history
     */
    public function clearAll(Request $request)
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'Bạn cần đăng nhập để xóa.'], 401);
        }

        UserLearningHistory::where('user_id', $user->id)->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Đã xóa toàn bộ lịch sử hoạt động của bạn.',
        ]);
    }
}
