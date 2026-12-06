<?php

namespace App\Services;

use App\Models\LearningHistory;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class LearningHistoryService
{
    public const TZ = 'Asia/Ho_Chi_Minh';

    public const MODULE_LABELS = [
        'flashcard_3d' => 'Thẻ 3D Flashcard',
        'dictation' => 'Nghe chép chính tả',
        'writing' => 'Luyện viết',
        'grammar' => 'Ngữ pháp',
        'quiz' => 'Kiểm tra Trắc nghiệm',
        'arena' => 'Đấu trường Tri thức',
    ];

    /**
     * Record a rich learning history item + optional XP sync + automatic notification push.
     *
     * @return array{history_item: array, notification: array|null, unread_count: int, total_xp: int, xp_gained: int}
     */
    public static function record(int|User $user, array $data): array
    {
        $userObj = $user instanceof User ? $user : User::findOrFail($user);
        $userId = (int) $userObj->id;

        $moduleType = self::normalizeModuleType((string) ($data['module_type'] ?? 'quiz'));
        $subType = isset($data['sub_type']) ? mb_substr((string) $data['sub_type'], 0, 64) : null;
        $referenceId = isset($data['reference_id']) ? mb_substr((string) $data['reference_id'], 0, 100) : null;
        $title = mb_substr((string) ($data['title'] ?? 'Hoạt động học tập OxVocab'), 0, 255);
        $subtitle = isset($data['subtitle']) ? mb_substr((string) $data['subtitle'], 0, 255) : null;
        $score = (float) ($data['score'] ?? 0);
        $maxScore = (float) ($data['max_score'] ?? max($score, (float) ($data['total_items'] ?? 0)));
        $correctCount = (int) ($data['correct_count'] ?? (int) round($score));
        $totalItems = max(0, (int) ($data['total_items'] ?? (int) round($maxScore)));
        $accuracy = isset($data['accuracy_percent'])
            ? min(100, max(0, round((float) $data['accuracy_percent'], 2)))
            : ($totalItems > 0 ? min(100, round(($correctCount / $totalItems) * 100, 2)) : 0);
        $durationSeconds = max(0, (int) ($data['duration_seconds'] ?? 0));
        $xpEarned = max(0, (int) ($data['xp_earned'] ?? 0));
        $detailPayload = is_array($data['detail_payload'] ?? null) ? $data['detail_payload'] : [];
        $actionUrl = isset($data['action_url']) ? mb_substr((string) $data['action_url'], 0, 255) : null;

        $status = (string) ($data['status'] ?? '');
        if (!in_array($status, ['completed', 'passed', 'needs_review', 'in_progress'], true)) {
            $status = $accuracy >= 80 ? 'passed' : ($accuracy > 0 ? 'completed' : 'needs_review');
        }

        $mergeMinutes = max(0, (int) ($data['merge_recent_minutes'] ?? 0));
        $awardXp = (bool) ($data['award_xp'] ?? false);
        $skipNotification = (bool) ($data['skip_notification'] ?? false);

        return DB::transaction(function () use (
            $userObj,
            $userId,
            $moduleType,
            $subType,
            $referenceId,
            $title,
            $subtitle,
            $status,
            $score,
            $maxScore,
            $correctCount,
            $totalItems,
            $accuracy,
            $durationSeconds,
            $xpEarned,
            $detailPayload,
            $actionUrl,
            $mergeMinutes,
            $awardXp,
            $skipNotification,
            $data
        ) {
            $now = Carbon::now();
            $history = null;

            // Smart session coalescing (e.g. rapid 3D flashcard study within 30 minutes on same deck)
            if ($mergeMinutes > 0 && $referenceId) {
                $cutoff = $now->copy()->subMinutes($mergeMinutes);
                $existing = LearningHistory::where('user_id', $userId)
                    ->where('module_type', $moduleType)
                    ->where('reference_id', $referenceId)
                    ->where('created_at', '>=', $cutoff)
                    ->orderByDesc('id')
                    ->lockForUpdate()
                    ->first();

                if ($existing) {
                    $mergedDetail = is_array($existing->detail_payload) ? $existing->detail_payload : [];

                    // Merge studied cards cleanly keyed by word/id
                    if (!empty($detailPayload['cards']) && is_array($detailPayload['cards'])) {
                        $cardsMap = [];
                        foreach ($mergedDetail['cards'] ?? [] as $c) {
                            $k = (string) ($c['id'] ?? $c['word'] ?? uniqid());
                            $cardsMap[$k] = $c;
                        }
                        foreach ($detailPayload['cards'] as $c) {
                            $k = (string) ($c['id'] ?? $c['word'] ?? uniqid());
                            $cardsMap[$k] = $c;
                        }
                        $mergedDetail['cards'] = array_values($cardsMap);
                    }

                    // Merge dictation sentences or writing items cleanly if supplied
                    if (!empty($detailPayload['items']) && is_array($detailPayload['items'])) {
                        $itemsMap = [];
                        foreach ($mergedDetail['items'] ?? [] as $it) {
                            $k = (string) ($it['id'] ?? $it['expected_text'] ?? $it['prompt'] ?? uniqid());
                            $itemsMap[$k] = $it;
                        }
                        foreach ($detailPayload['items'] as $it) {
                            $k = (string) ($it['id'] ?? $it['expected_text'] ?? $it['prompt'] ?? uniqid());
                            $itemsMap[$k] = $it;
                        }
                        $mergedDetail['items'] = array_values($itemsMap);
                    }

                    foreach ($detailPayload as $k => $v) {
                        if ($k !== 'cards' && $k !== 'items') {
                            $mergedDetail[$k] = $v;
                        }
                    }

                    // Recompute accurate counts when cards are merged
                    if ($moduleType === 'flashcard_3d' && !empty($mergedDetail['cards'])) {
                        $rememberedCards = count(array_filter(
                            $mergedDetail['cards'],
                            fn ($c) => in_array($c['status'] ?? '', ['remembered', 'mastered'], true)
                        ));
                        $correctCount = max($correctCount, $rememberedCards);
                        $totalItems = max($totalItems, count($mergedDetail['cards']));
                        $score = (float) $correctCount;
                        $maxScore = (float) $totalItems;
                        $accuracy = $totalItems > 0 ? min(100, round(($correctCount / $totalItems) * 100, 2)) : 0;
                    }

                    $existing->title = $title;
                    if ($subtitle !== null) $existing->subtitle = $subtitle;
                    $existing->status = $status;
                    $existing->score = $score;
                    $existing->max_score = $maxScore;
                    $existing->correct_count = $correctCount;
                    $existing->total_items = $totalItems;
                    $existing->accuracy_percent = $accuracy;
                    $existing->duration_seconds = (int) $existing->duration_seconds + $durationSeconds;
                    $existing->xp_earned = (int) $existing->xp_earned + $xpEarned;
                    $existing->detail_payload = $mergedDetail;
                    if ($actionUrl) $existing->action_url = $actionUrl;
                    $existing->updated_at = $now;
                    $existing->save();
                    $history = $existing;
                }
            }

            if (!$history) {
                $history = LearningHistory::create([
                    'user_id' => $userId,
                    'module_type' => $moduleType,
                    'sub_type' => $subType,
                    'reference_id' => $referenceId,
                    'title' => $title,
                    'subtitle' => $subtitle,
                    'status' => $status,
                    'score' => $score,
                    'max_score' => $maxScore,
                    'correct_count' => $correctCount,
                    'total_items' => $totalItems,
                    'accuracy_percent' => $accuracy,
                    'duration_seconds' => $durationSeconds,
                    'xp_earned' => $xpEarned,
                    'detail_payload' => $detailPayload,
                    'action_url' => $actionUrl,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            // Optional XP sync (when caller has NOT already invoked ActivityTrackerService::record)
            if ($awardXp && $xpEarned > 0) {
                $trackerType = match ($moduleType) {
                    'flashcard_3d' => 'flashcard',
                    'dictation' => 'listening',
                    'writing' => 'writing',
                    'grammar' => 'grammar',
                    'arena' => 'arena_play',
                    default => 'quiz',
                };
                ActivityTrackerService::record($userObj, $trackerType, $xpEarned, [
                    'words_learned' => $moduleType === 'flashcard_3d' ? max(1, $correctCount) : 0,
                    'quizzes_completed' => in_array($moduleType, ['quiz', 'grammar', 'dictation', 'writing'], true) ? 1 : 0,
                    'arena_matches' => $moduleType === 'arena' ? 1 : 0,
                    'study_minutes' => max(1, (int) ceil($durationSeconds / 60)),
                    'reference_id' => $referenceId ?: ('lh_' . $history->id),
                    'description' => $title,
                ]);
            }

            $notification = null;
            if (!$skipNotification) {
                $notifTitle = $data['notification_title'] ?? self::defaultNotifTitle($moduleType, $xpEarned);
                $notifMessage = $data['notification_message'] ?? self::defaultNotifMessage($moduleType, $title, $correctCount, $totalItems, $accuracy, $xpEarned);
                $notifCategory = $data['notification_category'] ?? ($moduleType === 'arena' ? 'arena' : ($xpEarned > 0 ? 'xp' : 'learning'));
                $notifLevel = $xpEarned > 0 ? 'xp' : ($accuracy >= 80 || $status === 'passed' || $status === 'completed' ? 'success' : 'info');

                $notifPayload = [
                    'category' => $notifCategory,
                    'level' => $notifLevel,
                    'title' => $notifTitle,
                    'message' => $notifMessage,
                    'group_title' => $data['notification_group_title'] ?? null,
                    'group_message' => $data['notification_group_message'] ?? null,
                    'toast_title' => $data['notification_toast_title'] ?? $notifTitle,
                    'toast_message' => $data['notification_toast_message'] ?? $notifMessage,
                    'xp_amount' => $xpEarned,
                    'module_type' => $moduleType,
                    'reference_id' => (string) $history->id,
                    'metadata' => [
                        'history_id' => (int) $history->id,
                        'module_type' => $moduleType,
                        'accuracy_percent' => $accuracy,
                        'correct_count' => $correctCount,
                        'total_items' => $totalItems,
                    ],
                    'action_url' => $data['notification_action_url'] ?? ("/history?open_id={$history->id}"),
                ];

                $groupKey = $data['notification_group_key'] ?? null;
                $groupWindow = (int) ($data['notification_group_minutes'] ?? 5);

                if ($groupKey) {
                    $notification = NotificationService::pushOrGroup($userId, $notifPayload, $groupKey, $groupWindow);
                } else {
                    $notification = NotificationService::push($userId, $notifPayload);
                }
            }

            $freshUser = User::find($userId) ?? $userObj;

            return [
                'history_item' => self::format($history, true),
                'notification' => $notification,
                'unread_count' => NotificationService::getUnreadCount($userId),
                'total_xp' => (int) ($freshUser->xp_points ?? 0),
                'xp_gained' => $xpEarned,
            ];
        });
    }

    public static function normalizeModuleType(string $raw): string
    {
        return match (strtolower(trim($raw))) {
            'flashcard', 'flashcard_3d', 'cards', 'vocab', 'cefr' => 'flashcard_3d',
            'dictation', 'listening' => 'dictation',
            'writing', 'essay' => 'writing',
            'grammar' => 'grammar',
            'arena', 'battle' => 'arena',
            default => 'quiz',
        };
    }

    public static function format(LearningHistory $h, bool $includeDetail = false): array
    {
        $dt = $h->created_at ? Carbon::parse($h->created_at)->timezone(self::TZ) : Carbon::now(self::TZ);
        $updatedDt = $h->updated_at ? Carbon::parse($h->updated_at)->timezone(self::TZ) : $dt;
        $detail = is_array($h->detail_payload) ? $h->detail_payload : [];

        $out = [
            'id' => (int) $h->id,
            'user_id' => (int) $h->user_id,
            'module_type' => (string) $h->module_type,
            'module_label' => self::MODULE_LABELS[$h->module_type] ?? 'Hoạt động học tập',
            'sub_type' => $h->sub_type,
            'reference_id' => $h->reference_id,
            'title' => (string) $h->title,
            'subtitle' => $h->subtitle,
            'status' => (string) $h->status,
            'score' => (float) $h->score,
            'max_score' => (float) $h->max_score,
            'correct_count' => (int) $h->correct_count,
            'total_items' => (int) $h->total_items,
            'accuracy_percent' => round((float) $h->accuracy_percent, 1),
            'duration_seconds' => (int) $h->duration_seconds,
            'xp_earned' => (int) $h->xp_earned,
            'action_url' => $h->action_url,
            'created_at' => $dt->toIso8601String(),
            'updated_at' => $updatedDt->toIso8601String(),
            'formatted_date' => $dt->format('H:i d/m/Y'),
            'relative_time' => NotificationService::humanRelativeVi($dt),
            'has_detail' => !empty($detail),
        ];

        if ($includeDetail) {
            $out['detail_payload'] = $detail;
        }

        return $out;
    }

    /**
     * Compute word-by-word diff between expected English text and user typed text for Dictation history.
     */
    public static function buildWordDiff(string $expected, string $actual): array
    {
        $cleanToken = fn (string $w) => preg_replace('/[^\p{L}\p{N}\'-]/u', '', mb_strtolower(trim($w)));

        $expWords = array_values(array_filter(preg_split('/\s+/u', trim($expected)) ?: []));
        $actWords = array_values(array_filter(preg_split('/\s+/u', trim($actual)) ?: []));

        $diff = [];
        $max = max(count($expWords), count($actWords));
        $matched = 0;

        for ($i = 0; $i < $max; $i++) {
            $ew = $expWords[$i] ?? null;
            $aw = $actWords[$i] ?? null;

            if ($ew !== null && $aw !== null) {
                if ($cleanToken($ew) === $cleanToken($aw)) {
                    $matched++;
                    $diff[] = ['expected' => $ew, 'actual' => $aw, 'status' => 'correct'];
                } else {
                    $diff[] = ['expected' => $ew, 'actual' => $aw, 'status' => 'wrong'];
                }
            } elseif ($ew !== null) {
                $diff[] = ['expected' => $ew, 'actual' => '', 'status' => 'missing'];
            } else {
                $diff[] = ['expected' => '', 'actual' => $aw, 'status' => 'extra'];
            }
        }

        $accuracy = count($expWords) > 0 ? round(($matched / count($expWords)) * 100, 1) : 100.0;

        return [
            'words' => $diff,
            'matched_count' => $matched,
            'expected_count' => count($expWords),
            'accuracy' => $accuracy,
        ];
    }

    private static function defaultNotifTitle(string $moduleType, int $xp): string
    {
        $label = self::MODULE_LABELS[$moduleType] ?? 'Bài học';
        return $xp > 0 ? "Hoàn thành {$label} (+{$xp} XP)" : "Đã lưu tiến độ {$label}";
    }

    private static function defaultNotifMessage(string $moduleType, string $title, int $correct, int $total, float $accuracy, int $xp): string
    {
        $xpTail = $xp > 0 ? " • Nhận +{$xp} XP!" : '';
        if ($moduleType === 'flashcard_3d') {
            return "Bạn vừa ôn tập \"{$title}\" ({$correct}/" . max(1, $total) . " thẻ đã nhớ){$xpTail}";
        }
        if ($total > 0) {
            return "Bài \"{$title}\": đạt {$correct}/{$total} (" . round($accuracy) . "%){$xpTail}";
        }
        return "Đã hoàn thành \"{$title}\" (" . round($accuracy) . "%){$xpTail}";
    }
}
