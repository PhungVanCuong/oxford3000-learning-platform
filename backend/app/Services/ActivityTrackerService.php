<?php

namespace App\Services;

use App\Models\User;
use App\Models\UserDailyActivity;
use App\Models\UserStudyLog;
use App\Models\UserXpLog;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class ActivityTrackerService
{
    public const TZ = 'Asia/Ho_Chi_Minh';

    /**
     * Record a learning action atomically inside a DB transaction:
     * - Updates users.xp_points, streak_days, last_study_date
     * - Appends to user_xp_logs
     * - Upserts user_daily_activities & user_study_logs for Asia/Ho_Chi_Minh today
     */
    public static function record(User $user, string $actionType, int $xpAmount, array $opts = []): array
    {
        $xpAmount = max(0, $xpAmount);
        $wordsLearned = max(0, (int) ($opts['words_learned'] ?? 0));
        $quizzesCompleted = max(0, (int) ($opts['quizzes_completed'] ?? 0));
        $arenaMatches = max(0, (int) ($opts['arena_matches'] ?? 0));
        $studyMinutes = max(0, (int) ($opts['study_minutes'] ?? 0));
        $referenceId = isset($opts['reference_id']) ? mb_substr((string) $opts['reference_id'], 0, 128) : null;
        $description = isset($opts['description']) ? mb_substr((string) $opts['description'], 0, 255) : null;
        $forceLog = (bool) ($opts['force_log'] ?? false);

        return DB::transaction(function () use (
            $user,
            $actionType,
            $xpAmount,
            $wordsLearned,
            $quizzesCompleted,
            $arenaMatches,
            $studyMinutes,
            $referenceId,
            $description,
            $forceLog
        ) {
            $freshUser = User::where('id', $user->id)->lockForUpdate()->first() ?? $user;

            $nowTz = Carbon::now(self::TZ);
            $today = $nowTz->toDateString();
            $yesterday = $nowTz->copy()->subDay()->toDateString();

            $lastDate = null;
            if ($freshUser->last_study_date) {
                $lastDate = Carbon::parse($freshUser->last_study_date)->toDateString();
            }

            $currentStreak = max(0, (int) ($freshUser->streak_days ?? 0));
            if ($lastDate === null) {
                $newStreak = max(1, $currentStreak);
            } elseif ($lastDate === $today) {
                $newStreak = max(1, $currentStreak);
            } elseif ($lastDate === $yesterday) {
                $newStreak = max(1, $currentStreak) + 1;
            } else {
                $newStreak = 1;
            }

            $freshUser->xp_points = (int) ($freshUser->xp_points ?? 0) + $xpAmount;
            $freshUser->streak_days = $newStreak;
            if (isset($freshUser->longest_streak) || \Illuminate\Support\Facades\Schema::hasColumn('users', 'longest_streak')) {
                $freshUser->longest_streak = max((int) ($freshUser->longest_streak ?? 0), $newStreak);
            }
            $freshUser->last_study_date = $today;
            $freshUser->save();

            // Keep caller reference synchronized
            $user->xp_points = $freshUser->xp_points;
            $user->streak_days = $freshUser->streak_days;
            $user->last_study_date = $freshUser->last_study_date;

            if ($xpAmount > 0 || $forceLog) {
                UserXpLog::create([
                    'user_id' => $freshUser->id,
                    'action_type' => $actionType,
                    'xp_amount' => $xpAmount,
                    'reference_id' => $referenceId,
                    'description' => $description,
                    'created_at' => now(),
                ]);
            }

            // Daily activity upsert (uses ON DUPLICATE KEY UPDATE on MySQL, atomic row lock otherwise)
            if (DB::getDriverName() === 'mysql') {
                DB::statement(
                    'INSERT INTO user_daily_activities
                        (user_id, activity_date, xp_earned, words_learned, quizzes_completed, arena_matches, study_minutes, streak_count, created_at, updated_at)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
                     ON DUPLICATE KEY UPDATE
                        xp_earned = xp_earned + VALUES(xp_earned),
                        words_learned = words_learned + VALUES(words_learned),
                        quizzes_completed = quizzes_completed + VALUES(quizzes_completed),
                        arena_matches = arena_matches + VALUES(arena_matches),
                        study_minutes = study_minutes + VALUES(study_minutes),
                        streak_count = VALUES(streak_count),
                        updated_at = NOW()',
                    [
                        $freshUser->id,
                        $today,
                        $xpAmount,
                        $wordsLearned,
                        $quizzesCompleted,
                        $arenaMatches,
                        $studyMinutes,
                        $newStreak,
                    ]
                );
                $daily = UserDailyActivity::where('user_id', $freshUser->id)
                    ->whereDate('activity_date', $today)
                    ->first();
            } else {
                $daily = UserDailyActivity::firstOrCreate(
                    ['user_id' => $freshUser->id, 'activity_date' => $today],
                    [
                        'xp_earned' => 0,
                        'words_learned' => 0,
                        'quizzes_completed' => 0,
                        'arena_matches' => 0,
                        'study_minutes' => 0,
                        'streak_count' => $newStreak,
                    ]
                );
                $daily->xp_earned += $xpAmount;
                $daily->words_learned += $wordsLearned;
                $daily->quizzes_completed += $quizzesCompleted;
                $daily->arena_matches += $arenaMatches;
                $daily->study_minutes += $studyMinutes;
                $daily->streak_count = $newStreak;
                $daily->save();
            }

            // Keep legacy user_study_logs table synced
            $legacy = UserStudyLog::firstOrCreate(
                ['user_id' => $freshUser->id, 'study_date' => $today],
                ['minutes_spent' => 0, 'words_learned' => 0, 'xp_earned' => 0, 'exercises_done' => 0]
            );
            if ($xpAmount > 0) {
                $legacy->xp_earned = (int) $legacy->xp_earned + $xpAmount;
            }
            if ($wordsLearned > 0) {
                $legacy->words_learned = (int) $legacy->words_learned + $wordsLearned;
            }
            if ($studyMinutes > 0) {
                $legacy->minutes_spent = (int) $legacy->minutes_spent + $studyMinutes;
            }
            $legacy->exercises_done = (int) $legacy->exercises_done + max(1, $quizzesCompleted + $arenaMatches);
            $legacy->save();

            return [
                'xp_points' => (int) $freshUser->xp_points,
                'streak_days' => (int) $freshUser->streak_days,
                'activity_date' => $today,
                'daily_xp' => $daily ? (int) $daily->xp_earned : $xpAmount,
            ];
        });
    }
}
