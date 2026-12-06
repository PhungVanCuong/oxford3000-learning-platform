<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LearningHistory;
use App\Models\User;
use App\Services\LearningHistoryService;
use App\Services\NotificationService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;

class LearningHistoryController extends Controller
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

    private function closeSessionLock(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            @session_write_close();
        }
    }

    private function noCacheJson(array $payload, int $status = 200)
    {
        return response()->json($payload, $status)
            ->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    }

    /**
     * GET /api/learning-history
     */
    public function index(Request $request)
    {
        $this->closeSessionLock();
        $user = $this->resolveUser($request);
        if (!$user) {
            return $this->noCacheJson([
                'status' => 'guest',
                'data' => [
                    'items' => [],
                    'records' => [],
                    'summary' => $this->emptySummary(),
                    'pagination' => ['page' => 1, 'current_page' => 1, 'per_page' => 15, 'total' => 0, 'last_page' => 1, 'total_pages' => 1],
                ],
            ]);
        }

        return $this->queryForUser($user->id, $request);
    }

    /**
     * GET /api/learning-history/{id}
     */
    public function show(Request $request, int $id)
    {
        $this->closeSessionLock();
        $user = $this->resolveUser($request);
        if (!$user) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Bạn cần đăng nhập.'], 401);
        }

        $query = LearningHistory::where('id', $id);
        if (!$user->isAdmin() && !$user->hasPermission('view_students') && !$user->hasPermission('manage_users')) {
            $query->where('user_id', $user->id);
        }

        $item = $query->first();
        if (!$item) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Không tìm thấy bản ghi lịch sử học tập.'], 404);
        }

        return $this->noCacheJson([
            'status' => 'success',
            'data' => LearningHistoryService::format($item, true),
        ]);
    }

    /**
     * GET /api/learning-history/latest?after_id=0
     */
    public function latest(Request $request)
    {
        $this->closeSessionLock();
        $user = $this->resolveUser($request);
        if (!$user) {
            return $this->noCacheJson(['status' => 'guest', 'data' => ['items' => [], 'latest_id' => 0]]);
        }

        $afterId = max(0, (int) $request->query('after_id', 0));
        $rows = LearningHistory::where('user_id', $user->id)
            ->when($afterId > 0, fn ($q) => $q->where('id', '>', $afterId))
            ->orderByDesc('id')
            ->limit(20)
            ->get();

        $latestId = $rows->isNotEmpty()
            ? (int) $rows->max('id')
            : (int) (LearningHistory::where('user_id', $user->id)->max('id') ?? 0);

        return $this->noCacheJson([
            'status' => 'success',
            'data' => [
                'items' => $rows->map(fn ($r) => LearningHistoryService::format($r, false))->values(),
                'latest_id' => $latestId,
                'summary' => $this->buildSummary($user->id),
            ],
        ]);
    }

    /**
     * POST /api/learning-history
     * Record a rich learning session directly from frontend modules (CEFR, custom practice, etc.)
     */
    public function store(Request $request)
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Bạn cần đăng nhập để lưu lịch sử.'], 401);
        }

        $validated = $request->validate([
            'module_type' => 'required|string|max:40',
            'sub_type' => 'nullable|string|max:64',
            'reference_id' => 'nullable|string|max:100',
            'title' => 'required|string|max:255',
            'subtitle' => 'nullable|string|max:255',
            'status' => 'nullable|in:completed,passed,needs_review,in_progress',
            'score' => 'nullable|numeric|min:0',
            'max_score' => 'nullable|numeric|min:0',
            'correct_count' => 'nullable|integer|min:0',
            'total_items' => 'nullable|integer|min:0',
            'accuracy_percent' => 'nullable|numeric|min:0|max:100',
            'duration_seconds' => 'nullable|integer|min:0',
            'xp_earned' => 'nullable|integer|min:0|max:2000',
            'detail_payload' => 'nullable|array',
            'action_url' => 'nullable|string|max:255',
            'merge_recent_minutes' => 'nullable|integer|min:0|max:120',
            'award_xp' => 'nullable|boolean',
            'skip_notification' => 'nullable|boolean',
        ]);

        $recorded = LearningHistoryService::record($user, $validated);

        return $this->noCacheJson([
            'status' => 'success',
            'message' => 'Đã ghi nhận lịch sử học tập thành công!',
            'data' => $recorded,
            'notification' => $recorded['notification'],
            'unread_count' => $recorded['unread_count'],
        ], 201);
    }

    /**
     * DELETE /api/learning-history/{id}
     */
    public function destroy(Request $request, int $id)
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Bạn cần đăng nhập.'], 401);
        }

        $deleted = LearningHistory::where('user_id', $user->id)->where('id', $id)->delete();
        if (!$deleted) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Không tìm thấy bản ghi.'], 404);
        }

        return $this->noCacheJson(['status' => 'success', 'message' => 'Đã xóa bản ghi lịch sử học tập.']);
    }

    /**
     * DELETE /api/learning-history
     */
    public function clearAll(Request $request)
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Bạn cần đăng nhập.'], 401);
        }

        LearningHistory::where('user_id', $user->id)->delete();

        $notif = NotificationService::push($user->id, [
            'category' => 'edit',
            'level' => 'info',
            'title' => 'Đã dọn sạch lịch sử học tập',
            'message' => 'Toàn bộ bản ghi trong Lịch sử học tập của bạn đã được làm mới.',
            'action_url' => '/history',
        ]);

        return $this->noCacheJson([
            'status' => 'success',
            'message' => 'Đã xóa toàn bộ lịch sử học tập!',
            'notification' => $notif,
            'unread_count' => NotificationService::getUnreadCount($user->id),
        ]);
    }

    /**
     * GET /api/admin/users/{id}/learning-history
     */
    public function adminUserHistory(Request $request, int $id)
    {
        $this->closeSessionLock();
        $admin = $this->resolveUser($request);
        if (!$admin || (!$admin->isAdmin() && !$admin->hasPermission('manage_users') && !$admin->hasPermission('view_students'))) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Bạn không có quyền xem lịch sử học viên.'], 403);
        }

        $targetUser = User::find($id);
        if (!$targetUser) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Không tìm thấy học viên.'], 404);
        }

        return $this->queryForUser($targetUser->id, $request, true);
    }

    private function queryForUser(int $userId, Request $request, bool $includeDetail = false)
    {
        $moduleType = trim((string) $request->query('module_type', $request->query('type', 'all')));
        $status = trim((string) $request->query('status', 'all'));
        $period = trim((string) $request->query('period', 'all'));
        $dateFrom = trim((string) $request->query('date_from', ''));
        $dateTo = trim((string) $request->query('date_to', ''));
        $search = trim((string) $request->query('search', $request->query('q', '')));
        $page = max(1, (int) $request->query('page', 1));
        $perPage = max(5, min(100, (int) $request->query('per_page', 15)));

        $query = LearningHistory::where('user_id', $userId);

        if ($moduleType !== '' && $moduleType !== 'all') {
            if ($moduleType === 'quiz_arena') {
                $query->whereIn('module_type', ['quiz', 'arena']);
            } else {
                $query->where('module_type', LearningHistoryService::normalizeModuleType($moduleType));
            }
        }

        if ($status !== '' && $status !== 'all') {
            if ($status === 'completed') {
                $query->whereIn('status', ['completed', 'passed']);
            } else {
                $query->where('status', $status);
            }
        }

        $nowTz = Carbon::now(LearningHistoryService::TZ);
        if ($period === 'today') {
            $query->where('created_at', '>=', $nowTz->copy()->startOfDay());
        } elseif ($period === '7d') {
            $query->where('created_at', '>=', $nowTz->copy()->subDays(7));
        } elseif ($period === '30d') {
            $query->where('created_at', '>=', $nowTz->copy()->subDays(30));
        }

        if ($dateFrom !== '') {
            $query->whereDate('created_at', '>=', $dateFrom);
        }
        if ($dateTo !== '') {
            $query->whereDate('created_at', '<=', $dateTo);
        }

        if ($search !== '') {
            $query->where(function ($sub) use ($search) {
                $sub->where('title', 'like', "%{$search}%")
                    ->orWhere('subtitle', 'like', "%{$search}%")
                    ->orWhere('sub_type', 'like', "%{$search}%")
                    ->orWhere('detail_payload', 'like', "%{$search}%");
            });
        }

        $total = (clone $query)->count();
        $lastPage = max(1, (int) ceil($total / $perPage));
        $page = min($page, $lastPage);

        $rows = $query
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->forPage($page, $perPage)
            ->get();

        $formatted = $rows->map(fn ($r) => LearningHistoryService::format($r, $includeDetail))->values();

        return $this->noCacheJson([
            'status' => 'success',
            'data' => [
                'items' => $formatted,
                'records' => $formatted,
                'summary' => $this->buildSummary($userId),
                'latest_id' => (int) (LearningHistory::where('user_id', $userId)->max('id') ?? 0),
                'pagination' => [
                    'page' => $page,
                    'current_page' => $page,
                    'per_page' => $perPage,
                    'total' => $total,
                    'last_page' => $lastPage,
                    'total_pages' => $lastPage,
                ],
            ],
        ]);
    }

    private function buildSummary(int $userId): array
    {
        $todayStart = Carbon::now(LearningHistoryService::TZ)->startOfDay();
        $rows = LearningHistory::where('user_id', $userId)
            ->get(['module_type', 'status', 'accuracy_percent', 'duration_seconds', 'xp_earned', 'created_at']);

        $counts = [
            'all' => $rows->count(),
            'flashcard_3d' => 0,
            'dictation' => 0,
            'writing' => 0,
            'grammar' => 0,
            'quiz' => 0,
            'arena' => 0,
            'quiz_arena' => 0,
        ];

        $totalXp = 0;
        $todayXp = 0;
        $totalDuration = 0;
        $passedCount = 0;
        $inProgressCount = 0;

        foreach ($rows as $r) {
            $mt = (string) $r->module_type;
            if (isset($counts[$mt])) {
                $counts[$mt]++;
            }
            if ($mt === 'quiz' || $mt === 'arena') {
                $counts['quiz_arena']++;
            }
            $xp = (int) $r->xp_earned;
            $totalXp += $xp;
            if ($r->created_at && Carbon::parse($r->created_at)->timezone(LearningHistoryService::TZ)->gte($todayStart)) {
                $todayXp += $xp;
            }
            $totalDuration += (int) $r->duration_seconds;
            if (in_array($r->status, ['completed', 'passed'], true)) {
                $passedCount++;
            } elseif ($r->status === 'in_progress') {
                $inProgressCount++;
            }
        }

        $avgAcc = $rows->count() > 0 ? round((float) $rows->avg('accuracy_percent'), 1) : 0;

        return [
            'total_sessions' => $rows->count(),
            'total_attempts' => $rows->count(),
            'passed_count' => $passedCount,
            'in_progress_count' => $inProgressCount,
            'total_xp' => $totalXp,
            'today_xp' => $todayXp,
            'avg_accuracy' => $avgAcc,
            'total_duration_seconds' => $totalDuration,
            'total_duration_minutes' => (int) round($totalDuration / 60),
            'counts_by_module' => $counts,
        ];
    }

    private function emptySummary(): array
    {
        return [
            'total_sessions' => 0,
            'total_attempts' => 0,
            'passed_count' => 0,
            'in_progress_count' => 0,
            'total_xp' => 0,
            'today_xp' => 0,
            'avg_accuracy' => 0,
            'total_duration_seconds' => 0,
            'total_duration_minutes' => 0,
            'counts_by_module' => [
                'all' => 0, 'flashcard_3d' => 0, 'dictation' => 0,
                'writing' => 0, 'grammar' => 0, 'quiz' => 0, 'arena' => 0, 'quiz_arena' => 0,
            ],
        ];
    }
}
