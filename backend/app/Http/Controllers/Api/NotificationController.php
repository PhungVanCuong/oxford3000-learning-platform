<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\UserNotification;
use App\Services\NotificationService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;

class NotificationController extends Controller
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
     * GET /api/notifications?category=all|unread|xp|learning|xp_learning|edit|system&page=1&per_page=15
     * Also supports cursor / rolling pagination: ?limit=15&before_id=123 or ?limit=15&offset=15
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
                    'unread_count' => 0,
                    'counts_by_category' => ['all' => 0, 'unread' => 0, 'xp' => 0, 'learning' => 0, 'xp_learning' => 0, 'edit' => 0, 'system' => 0],
                    'has_more' => false,
                    'next_before_id' => null,
                    'pagination' => ['page' => 1, 'current_page' => 1, 'per_page' => 15, 'limit' => 15, 'total' => 0, 'last_page' => 1, 'total_pages' => 1, 'has_more' => false],
                ],
            ]);
        }

        $category = trim((string) $request->query('category', 'all'));
        $search = trim((string) $request->query('search', ''));
        $limitParam = $request->query('limit');
        $perPage = max(5, min(50, (int) ($limitParam !== null ? $limitParam : $request->query('per_page', 15))));
        $beforeId = $request->query('before_id') !== null ? max(0, (int) $request->query('before_id')) : null;
        $offsetParam = $request->query('offset') !== null ? max(0, (int) $request->query('offset')) : null;
        $page = max(1, (int) $request->query('page', 1));

        $baseQuery = UserNotification::where('user_id', $user->id);

        if ($category === 'unread') {
            $baseQuery->where('is_read', false);
        } elseif ($category === 'xp_learning') {
            $baseQuery->whereIn('category', ['xp', 'learning', 'achievement', 'arena']);
        } elseif ($category !== '' && $category !== 'all') {
            $baseQuery->where('category', $category);
        }

        if ($search !== '') {
            $baseQuery->where(function ($sub) use ($search) {
                $sub->where('title', 'like', "%{$search}%")
                    ->orWhere('message', 'like', "%{$search}%");
            });
        }

        $total = (clone $baseQuery)->count();
        $lastPage = max(1, (int) ceil($total / $perPage));
        $hasMore = false;

        if ($beforeId !== null && $beforeId > 0) {
            // Cursor-based rolling pagination (O(log N) via idx_notif_user_created)
            $cursorRow = UserNotification::where('user_id', $user->id)->where('id', $beforeId)->first();
            $cursorQuery = clone $baseQuery;
            if ($cursorRow && $cursorRow->created_at) {
                $cursorTs = $cursorRow->created_at;
                $cursorQuery->where(function ($q) use ($cursorTs, $beforeId) {
                    $q->where('created_at', '<', $cursorTs)
                        ->orWhere(function ($q2) use ($cursorTs, $beforeId) {
                            $q2->where('created_at', '=', $cursorTs)
                                ->where('id', '<', $beforeId);
                        });
                });
            } else {
                $cursorQuery->where('id', '<', $beforeId);
            }

            $fetched = $cursorQuery
                ->orderByDesc('created_at')
                ->orderByDesc('id')
                ->limit($perPage + 1)
                ->get();

            $hasMore = $fetched->count() > $perPage;
            $rows = $hasMore ? $fetched->slice(0, $perPage)->values() : $fetched;
        } elseif ($offsetParam !== null) {
            $fetched = (clone $baseQuery)
                ->orderByDesc('created_at')
                ->orderByDesc('id')
                ->offset($offsetParam)
                ->limit($perPage + 1)
                ->get();

            $hasMore = $fetched->count() > $perPage;
            $rows = $hasMore ? $fetched->slice(0, $perPage)->values() : $fetched;
            $page = (int) floor($offsetParam / $perPage) + 1;
        } else {
            $page = min($page, $lastPage);
            $rows = (clone $baseQuery)
                ->orderByDesc('created_at')
                ->orderByDesc('id')
                ->forPage($page, $perPage)
                ->get();
            $hasMore = ($page * $perPage) < $total;
        }

        $lastRow = $rows->last();
        $nextBeforeId = ($hasMore && $lastRow) ? (int) $lastRow->id : null;
        $counts = NotificationService::getCategoryCounts($user->id);

        return $this->noCacheJson([
            'status' => 'success',
            'data' => [
                'items' => $rows->map(fn ($n) => NotificationService::format($n))->values(),
                'unread_count' => $counts['unread'],
                'counts_by_category' => $counts,
                'latest_id' => (int) (UserNotification::where('user_id', $user->id)->max('id') ?? 0),
                'has_more' => $hasMore,
                'next_before_id' => $nextBeforeId,
                'pagination' => [
                    'page' => $page,
                    'current_page' => $page,
                    'per_page' => $perPage,
                    'limit' => $perPage,
                    'total' => $total,
                    'last_page' => $lastPage,
                    'total_pages' => $lastPage,
                    'has_more' => $hasMore,
                    'next_before_id' => $nextBeforeId,
                ],
            ],
        ]);
    }

    /**
     * GET /api/notifications/poll?after_id=0
     */
    public function poll(Request $request)
    {
        $this->closeSessionLock();
        $user = $this->resolveUser($request);
        if (!$user) {
            return $this->noCacheJson([
                'status' => 'guest',
                'data' => ['new_items' => [], 'unread_count' => 0, 'latest_id' => 0],
            ]);
        }

        $afterId = max(0, (int) $request->query('after_id', 0));
        $newItems = [];

        if ($afterId > 0) {
            $newItems = UserNotification::where('user_id', $user->id)
                ->where('id', '>', $afterId)
                ->orderByDesc('id')
                ->limit(15)
                ->get()
                ->map(fn ($n) => NotificationService::format($n))
                ->values()
                ->all();
        }

        $counts = NotificationService::getCategoryCounts($user->id);
        $latestId = (int) (UserNotification::where('user_id', $user->id)->max('id') ?? $afterId);

        return $this->noCacheJson([
            'status' => 'success',
            'data' => [
                'new_items' => $newItems,
                'unread_count' => $counts['unread'],
                'counts_by_category' => $counts,
                'latest_id' => $latestId,
                'total_xp' => (int) ($user->xp_points ?? 0),
            ],
        ]);
    }

    /**
     * PUT /api/notifications/{id}/read
     */
    public function markRead(Request $request, int $id)
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Bạn cần đăng nhập.'], 401);
        }

        $notif = UserNotification::where('user_id', $user->id)->where('id', $id)->first();
        if (!$notif) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Không tìm thấy thông báo.'], 404);
        }

        if (!$notif->is_read) {
            $notif->is_read = true;
            $notif->read_at = Carbon::now();
            $notif->save();
        }

        $counts = NotificationService::getCategoryCounts($user->id);

        return $this->noCacheJson([
            'status' => 'success',
            'data' => [
                'item' => NotificationService::format($notif),
                'unread_count' => $counts['unread'],
                'counts_by_category' => $counts,
            ],
        ]);
    }

    /**
     * PUT /api/notifications/read-all
     */
    public function markAllRead(Request $request)
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Bạn cần đăng nhập.'], 401);
        }

        UserNotification::where('user_id', $user->id)
            ->where('is_read', false)
            ->update([
                'is_read' => true,
                'read_at' => Carbon::now(),
            ]);

        $counts = NotificationService::getCategoryCounts($user->id);

        return $this->noCacheJson([
            'status' => 'success',
            'message' => 'Đã đánh dấu đọc tất cả thông báo!',
            'data' => [
                'unread_count' => 0,
                'counts_by_category' => $counts,
            ],
        ]);
    }

    /**
     * DELETE /api/notifications/clear-read
     */
    public function clearRead(Request $request)
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Bạn cần đăng nhập.'], 401);
        }

        $deleted = UserNotification::where('user_id', $user->id)
            ->where('is_read', true)
            ->delete();

        $counts = NotificationService::getCategoryCounts($user->id);

        return $this->noCacheJson([
            'status' => 'success',
            'message' => "Đã dọn {$deleted} thông báo đã đọc.",
            'data' => [
                'deleted_count' => $deleted,
                'unread_count' => $counts['unread'],
                'counts_by_category' => $counts,
            ],
        ]);
    }

    /**
     * DELETE /api/notifications/{id}
     */
    public function destroy(Request $request, int $id)
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Bạn cần đăng nhập.'], 401);
        }

        $deleted = UserNotification::where('user_id', $user->id)->where('id', $id)->delete();
        if (!$deleted) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Không tìm thấy thông báo.'], 404);
        }

        $counts = NotificationService::getCategoryCounts($user->id);

        return $this->noCacheJson([
            'status' => 'success',
            'message' => 'Đã xóa thông báo.',
            'data' => [
                'unread_count' => $counts['unread'],
                'counts_by_category' => $counts,
            ],
        ]);
    }

    /**
     * POST /api/admin/notifications/broadcast
     */
    public function adminBroadcast(Request $request)
    {
        $admin = $this->resolveUser($request);
        if (!$admin || (!$admin->isAdmin() && !$admin->hasPermission('manage_users') && !$admin->hasPermission('manage_roles'))) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Bạn không có quyền gửi thông báo hệ thống.'], 403);
        }

        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'message' => 'required|string|max:2000',
            'category' => 'nullable|in:system,achievement,learning,xp,arena,edit',
            'level' => 'nullable|in:info,success,warning,error,xp',
            'action_url' => 'nullable|string|max:255',
            'target_scope' => 'nullable|in:all,specific',
            'user_ids' => 'nullable|array',
            'user_ids.*' => 'integer|exists:users,id',
        ]);

        $targetIds = ($validated['target_scope'] ?? 'all') === 'specific' && !empty($validated['user_ids'])
            ? $validated['user_ids']
            : null;

        $result = NotificationService::broadcast([
            'category' => $validated['category'] ?? 'system',
            'level' => $validated['level'] ?? 'info',
            'title' => $validated['title'],
            'message' => $validated['message'],
            'action_url' => $validated['action_url'] ?? null,
            'metadata' => [
                'sender_id' => $admin->id,
                'sender_name' => $admin->name,
                'scope' => $targetIds ? 'specific' : 'all',
            ],
        ], $targetIds);

        return $this->noCacheJson([
            'status' => 'success',
            'message' => "Đã gửi thông báo thành công tới {$result['sent_count']} học viên!",
            'data' => $result,
        ]);
    }
}
