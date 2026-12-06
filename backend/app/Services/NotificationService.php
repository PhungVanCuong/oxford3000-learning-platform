<?php

namespace App\Services;

use App\Models\User;
use App\Models\UserNotification;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class NotificationService
{
    public const TZ = 'Asia/Ho_Chi_Minh';

    /**
     * Push a persistent notification to a user and return formatted payload + live unread_count.
     */
    public static function push(int|User $user, array $payload): array
    {
        $userId = $user instanceof User ? (int) $user->id : (int) $user;

        $category = $payload['category'] ?? 'system';
        if (!in_array($category, ['xp', 'learning', 'edit', 'achievement', 'arena', 'system'], true)) {
            $category = 'system';
        }

        $level = $payload['level'] ?? ($category === 'xp' ? 'xp' : ($category === 'edit' ? 'info' : 'success'));
        if (!in_array($level, ['success', 'info', 'warning', 'error', 'xp'], true)) {
            $level = 'info';
        }

        $xpAmount = max(0, (int) ($payload['xp_amount'] ?? 0));
        if ($xpAmount > 0 && $level === 'info') {
            $level = 'xp';
        }

        $now = Carbon::now(self::TZ);

        $notification = UserNotification::create([
            'user_id' => $userId,
            'category' => $category,
            'level' => $level,
            'title' => mb_substr((string) ($payload['title'] ?? 'Thông báo mới'), 0, 255),
            'message' => (string) ($payload['message'] ?? ''),
            'xp_amount' => $xpAmount,
            'module_type' => isset($payload['module_type']) ? mb_substr((string) $payload['module_type'], 0, 50) : null,
            'reference_id' => isset($payload['reference_id']) ? mb_substr((string) $payload['reference_id'], 0, 100) : null,
            'metadata_json' => isset($payload['metadata']) && is_array($payload['metadata']) ? $payload['metadata'] : null,
            'action_url' => isset($payload['action_url']) ? mb_substr((string) $payload['action_url'], 0, 255) : null,
            'is_read' => false,
            'read_at' => null,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        return self::format($notification);
    }

    /**
     * Broadcast a system notification to all users or specific user IDs.
     */
    public static function broadcast(array $payload, ?array $userIds = null): array
    {
        $category = in_array($payload['category'] ?? 'system', ['xp', 'learning', 'edit', 'achievement', 'arena', 'system'], true)
            ? ($payload['category'] ?? 'system')
            : 'system';
        $level = in_array($payload['level'] ?? 'info', ['success', 'info', 'warning', 'error', 'xp'], true)
            ? ($payload['level'] ?? 'info')
            : 'info';

        $targetIds = $userIds && count($userIds) > 0
            ? User::whereIn('id', $userIds)->pluck('id')->all()
            : User::pluck('id')->all();

        if (empty($targetIds)) {
            return ['sent_count' => 0, 'target_user_ids' => []];
        }

        $now = Carbon::now(self::TZ)->format('Y-m-d H:i:s');
        $metadataEncoded = isset($payload['metadata']) && is_array($payload['metadata'])
            ? json_encode($payload['metadata'], JSON_UNESCAPED_UNICODE)
            : null;

        $rows = [];
        foreach ($targetIds as $uid) {
            $rows[] = [
                'user_id' => (int) $uid,
                'category' => $category,
                'level' => $level,
                'title' => mb_substr((string) ($payload['title'] ?? 'Thông báo từ Quản trị viên'), 0, 255),
                'message' => (string) ($payload['message'] ?? ''),
                'xp_amount' => max(0, (int) ($payload['xp_amount'] ?? 0)),
                'module_type' => $payload['module_type'] ?? 'system',
                'reference_id' => $payload['reference_id'] ?? ('broadcast_' . time()),
                'metadata_json' => $metadataEncoded,
                'action_url' => isset($payload['action_url']) && $payload['action_url'] !== '' ? mb_substr((string) $payload['action_url'], 0, 255) : null,
                'is_read' => 0,
                'read_at' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        DB::transaction(function () use ($rows) {
            foreach (array_chunk($rows, 200) as $chunk) {
                DB::table('user_notifications')->insert($chunk);
            }
        });

        return [
            'sent_count' => count($targetIds),
            'target_user_ids' => $targetIds,
        ];
    }

    public static function getUnreadCount(int $userId): int
    {
        return UserNotification::where('user_id', $userId)
            ->where('is_read', false)
            ->count();
    }

    public static function getCategoryCounts(int $userId): array
    {
        $rows = UserNotification::where('user_id', $userId)
            ->selectRaw('category, COUNT(*) as total, SUM(CASE WHEN is_read = 0 THEN 1 ELSE 0 END) as unread')
            ->groupBy('category')
            ->get();

        $counts = [
            'all' => 0,
            'unread' => 0,
            'xp' => 0,
            'learning' => 0,
            'xp_learning' => 0,
            'edit' => 0,
            'achievement' => 0,
            'arena' => 0,
            'system' => 0,
        ];

        foreach ($rows as $row) {
            $cat = (string) $row->category;
            $tot = (int) $row->total;
            $unr = (int) $row->unread;
            $counts['all'] += $tot;
            $counts['unread'] += $unr;
            if (array_key_exists($cat, $counts)) {
                $counts[$cat] = $tot;
            }
            if (in_array($cat, ['xp', 'learning', 'achievement', 'arena'], true)) {
                $counts['xp_learning'] += $tot;
            }
        }

        return $counts;
    }

    public static function format(UserNotification $n): array
    {
        $dt = $n->created_at ? Carbon::parse($n->created_at)->timezone(self::TZ) : Carbon::now(self::TZ);

        return [
            'id' => (int) $n->id,
            'user_id' => (int) $n->user_id,
            'category' => (string) $n->category,
            'level' => (string) $n->level,
            'title' => (string) $n->title,
            'message' => (string) $n->message,
            'xp_amount' => (int) ($n->xp_amount ?? 0),
            'module_type' => $n->module_type,
            'reference_id' => $n->reference_id,
            'metadata' => is_array($n->metadata_json) ? $n->metadata_json : [],
            'action_url' => $n->action_url,
            'is_read' => (bool) $n->is_read,
            'read_at' => $n->read_at ? Carbon::parse($n->read_at)->timezone(self::TZ)->toIso8601String() : null,
            'created_at' => $dt->toIso8601String(),
            'formatted_time' => $dt->format('H:i d/m/Y'),
            'relative_time' => self::humanRelativeVi($dt),
        ];
    }

    public static function humanRelativeVi(Carbon $dt): string
    {
        $now = Carbon::now(self::TZ);
        $diffSec = max(0, $now->getTimestamp() - $dt->getTimestamp());

        if ($diffSec < 45) return 'Vừa xong';
        if ($diffSec < 3600) return floor($diffSec / 60) . ' phút trước';
        if ($diffSec < 86400) return floor($diffSec / 3600) . ' giờ trước';
        if ($diffSec < 604800) return floor($diffSec / 86400) . ' ngày trước';
        return $dt->format('d/m/Y');
    }
}
