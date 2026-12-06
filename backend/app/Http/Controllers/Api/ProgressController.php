<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use App\Models\UserVocabularyProgress;
use App\Models\UserGrammarProgress;
use App\Models\QuizHistory;
use App\Models\UserLearningHistory;
use App\Services\ActivityTrackerService;
use Carbon\Carbon;

class ProgressController extends Controller
{
    /**
     * Submit Quiz results (Daily, Multi-day, Topic, or Grammar)
     */
    public function submitQuiz(Request $request)
    {
        $user = auth('sanctum')->user();
        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Bạn cần đăng nhập để lưu kết quả bài kiểm tra và nhận điểm thưởng XP.',
            ], 401);
        }

        $validated = $request->validate([
            'quiz_type' => 'required|in:daily_vocab,multi_day_review,topic_vocab,grammar',
            'reference_info' => 'required|string',
            'answers' => 'required|array',
            'answers.*.prompt' => 'nullable|string',
            'answers.*.user_answer' => 'nullable|string',
            'answers.*.correct_answer' => 'required|string',
            'answers.*.is_correct' => 'required|boolean',
            'answers.*.explanation' => 'nullable|string',
            'answers.*.vocabulary_id' => 'nullable|integer',
            'answers.*.grammar_id' => 'nullable|integer',
        ]);

        $answers = $validated['answers'];
        $totalQuestions = count($answers);
        $correctCount = collect($answers)->where('is_correct', true)->count();
        $accuracyPercent = $totalQuestions > 0 ? round(($correctCount / $totalQuestions) * 100, 1) : 0;

        // XP Calculation
        $xpEarned = ($correctCount * 10);
        if ($accuracyPercent >= 80) {
            $xpEarned += 50; // Bonus for high accuracy
        }

        // 1. Save Quiz History
        $history = QuizHistory::create([
            'user_id' => $user->id,
            'quiz_type' => $validated['quiz_type'],
            'reference_info' => $validated['reference_info'],
            'total_questions' => $totalQuestions,
            'correct_answers' => $correctCount,
            'accuracy_percent' => $accuracyPercent,
            'xp_earned' => $xpEarned,
            'details_json' => $answers,
        ]);

        // 2. Update Vocabulary or Grammar Progress for this exact user
        $now = Carbon::now();
        foreach ($answers as $ans) {
            if (!empty($ans['vocabulary_id'])) {
                $prog = UserVocabularyProgress::firstOrNew([
                    'user_id' => $user->id,
                    'vocabulary_id' => $ans['vocabulary_id'],
                ]);

                if ($ans['is_correct']) {
                    $prog->correct_count = ($prog->correct_count ?? 0) + 1;
                    // If answered correctly in quiz, mark as mastered if >= 2 correct, or promote from unlearned
                    if ($prog->correct_count >= 2 || $accuracyPercent >= 80) {
                        $prog->status = 'mastered';
                    } elseif ($prog->status === 'unlearned') {
                        $prog->status = 'learning';
                    }
                } else {
                    $prog->wrong_count = ($prog->wrong_count ?? 0) + 1;
                    $prog->status = 'learning';
                }
                $prog->last_reviewed_at = $now;
                $prog->save();
            }

            if (!empty($ans['grammar_id']) && $validated['quiz_type'] === 'grammar') {
                $gProg = UserGrammarProgress::firstOrNew([
                    'user_id' => $user->id,
                    'grammar_id' => $ans['grammar_id'],
                ]);

                $gProg->best_score = max($gProg->best_score ?? 0, (int)$accuracyPercent);
                if ($accuracyPercent >= 80) {
                    $gProg->is_completed = true;
                }
                $gProg->save();
            }
        }

        // 3. Update User XP, Streak, XP Logs & Daily Activity Atomically
        ActivityTrackerService::record($user, 'quiz', $xpEarned, [
            'quizzes_completed' => 1,
            'words_learned' => $correctCount,
            'study_minutes' => 2,
            'reference_id' => 'quiz_' . $history->id,
            'description' => "Hoàn thành bài kiểm tra: {$validated['reference_info']} ({$accuracyPercent}%)",
        ]);

        // Sync unified UserLearningHistory
        $routePath = match ($validated['quiz_type']) {
            'grammar' => '/grammar',
            'topic_vocab' => '/topics',
            default => '/daily',
        };
        $catLabel = match ($validated['quiz_type']) {
            'grammar' => 'Ngữ pháp',
            'topic_vocab' => 'Chủ đề Từ vựng',
            default => 'Học theo ngày',
        };

        $mappedQuestions = [];
        foreach ($answers as $qIdx => $ans) {
            $isCorrect = !empty($ans['is_correct']);
            $hasAns = isset($ans['user_answer']) && $ans['user_answer'] !== '' && $ans['user_answer'] !== null;
            $mappedQuestions[] = [
                'num' => $qIdx + 1,
                'status' => $isCorrect ? 'correct' : (!$hasAns ? 'unanswered' : 'incorrect'),
                'status_label' => $isCorrect ? 'Đúng' : (!$hasAns ? 'Chưa làm' : 'Sai'),
                'type_label' => 'Trắc nghiệm từ vựng',
                'prompt' => $ans['prompt'] ?? '',
                'user_answer' => $ans['user_answer'] ?? null,
                'correct_answer' => $ans['correct_answer'] ?? '',
                'explanation' => $ans['explanation'] ?? '',
            ];
        }

        UserLearningHistory::recordActivity(
            $user->id,
            $validated['quiz_type'] === 'grammar' ? 'grammar' : 'quiz',
            $validated['reference_info'],
            [
                'reference_id' => 'quiz_' . $history->id,
                'category' => $catLabel,
                'route_path' => $routePath,
                'score' => $correctCount,
                'total_items' => $totalQuestions,
                'accuracy_percent' => $accuracyPercent,
                'progress_percent' => 100,
                'xp_earned' => $xpEarned,
                'status' => ($accuracyPercent >= 80) ? 'completed' : 'needs_review',
                'difficulty' => 'Trắc nghiệm',
                'meta_json' => ['questions' => $mappedQuestions],
            ]
        );

        $lhRecorded = \App\Services\LearningHistoryService::record($user, [
            'module_type' => $validated['quiz_type'] === 'grammar' ? 'grammar' : 'quiz',
            'sub_type' => $validated['quiz_type'],
            'reference_id' => 'quiz_' . $history->id,
            'title' => $validated['reference_info'],
            'subtitle' => "{$catLabel} • Trắc nghiệm {$totalQuestions} câu",
            'status' => $accuracyPercent >= 80 ? 'passed' : 'needs_review',
            'score' => (float) $correctCount,
            'max_score' => (float) $totalQuestions,
            'correct_count' => $correctCount,
            'total_items' => $totalQuestions,
            'accuracy_percent' => $accuracyPercent,
            'duration_seconds' => (int) ($request->input('duration_seconds', 90)),
            'xp_earned' => $xpEarned,
            'detail_payload' => [
                'quiz_type' => $validated['quiz_type'],
                'questions' => array_map(fn ($q) => [
                    'question' => $q['prompt'],
                    'user_answer' => $q['user_answer'],
                    'correct_answer' => $q['correct_answer'],
                    'is_correct' => $q['status'] === 'correct',
                    'explanation' => $q['explanation'],
                ], $mappedQuestions),
            ],
            'action_url' => $routePath,
            'award_xp' => false,
        ]);

        return response()->json([
            'status' => 'success',
            'notification' => $lhRecorded['notification'],
            'unread_count' => $lhRecorded['unread_count'],
            'data' => [
                'history_id' => $history->id,
                'total_questions' => $totalQuestions,
                'correct_answers' => $correctCount,
                'accuracy_percent' => $accuracyPercent,
                'xp_earned' => $xpEarned,
                'current_total_xp' => $user->xp_points,
                'streak_days' => $user->streak_days,
                'details' => $answers,
                'history_item' => $lhRecorded['history_item'],
                'notification' => $lhRecorded['notification'],
                'unread_count' => $lhRecorded['unread_count'],
            ],
        ]);
    }

    /**
     * Update Word status (Flashcard shortcuts: [S] Mastered, [W] Learning) — idempotent & race-safe
     */
    public function updateWordStatus(Request $request)
    {
        $user = auth('sanctum')->user() ?? $request->user();
        if (!$user && $request->bearerToken()) {
            $accessToken = \Laravel\Sanctum\PersonalAccessToken::findToken($request->bearerToken());
            if ($accessToken) {
                $user = $accessToken->tokenable;
            }
        }
        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Bạn cần đăng nhập để lưu trạng thái từ vựng.',
            ], 401);
        }

        $validated = $request->validate([
            'vocabulary_id' => 'required|integer|exists:vocabularies,id',
            'status' => 'required|in:unlearned,learning,mastered',
        ]);

        $vocabId = (int) $validated['vocabulary_id'];
        $newStatus = $validated['status'];

        $result = \Illuminate\Support\Facades\DB::transaction(function () use ($user, $vocabId, $newStatus) {
            $now = Carbon::now();
            $existing = UserVocabularyProgress::where('user_id', $user->id)
                ->where('vocabulary_id', $vocabId)
                ->lockForUpdate()
                ->first();

            $wasMastered = $existing && $existing->status === 'mastered';
            $nextCorrect = $existing ? (int) ($existing->correct_count ?? 0) : 0;
            if ($newStatus === 'mastered') {
                $nextCorrect = max(3, $nextCorrect + 1);
            }

            if (\Illuminate\Support\Facades\DB::getDriverName() === 'mysql') {
                \Illuminate\Support\Facades\DB::statement(
                    'INSERT INTO user_vocabulary_progress
                        (user_id, vocabulary_id, status, correct_count, wrong_count, last_reviewed_at, created_at, updated_at)
                     VALUES (?, ?, ?, ?, 0, ?, ?, ?)
                     ON DUPLICATE KEY UPDATE
                        status = VALUES(status),
                        correct_count = VALUES(correct_count),
                        last_reviewed_at = VALUES(last_reviewed_at),
                        updated_at = VALUES(updated_at)',
                    [
                        $user->id,
                        $vocabId,
                        $newStatus,
                        $nextCorrect,
                        $now,
                        $now,
                        $now,
                    ]
                );
            } else {
                UserVocabularyProgress::updateOrCreate(
                    [
                        'user_id' => $user->id,
                        'vocabulary_id' => $vocabId,
                    ],
                    [
                        'status' => $newStatus,
                        'correct_count' => $nextCorrect,
                        'last_reviewed_at' => $now,
                    ]
                );
            }

            // Only award XP on first transition to 'mastered' (prevents duplicate XP on rapid clicks)
            $xpGain = ($newStatus === 'mastered' && !$wasMastered) ? 5 : 0;
            if ($xpGain > 0) {
                ActivityTrackerService::record($user, 'flashcard', $xpGain, [
                    'words_learned' => 1,
                    'reference_id' => 'vocab_' . $vocabId,
                    'description' => "Thuộc từ vựng thẻ 3D (#{$vocabId})",
                ]);
            }

            $vocab = \App\Models\Vocabulary::find($vocabId);
            $lhRecorded = \App\Services\LearningHistoryService::record($user, [
                'module_type' => 'flashcard_3d',
                'sub_type' => 'daily',
                'reference_id' => 'vocab_session_' . Carbon::now(\App\Services\ActivityTrackerService::TZ)->toDateString(),
                'title' => 'Học Thẻ 3D • Từ vựng Oxford 3000',
                'subtitle' => 'Phiên luyện thẻ ngày ' . Carbon::now(\App\Services\ActivityTrackerService::TZ)->format('d/m/Y'),
                'status' => $newStatus === 'mastered' ? 'completed' : 'in_progress',
                'score' => $newStatus === 'mastered' ? 1 : 0,
                'max_score' => 1,
                'correct_count' => $newStatus === 'mastered' ? 1 : 0,
                'total_items' => 1,
                'accuracy_percent' => $newStatus === 'mastered' ? 100 : 0,
                'duration_seconds' => 10,
                'xp_earned' => $xpGain,
                'detail_payload' => [
                    'cards' => [[
                        'id' => $vocabId,
                        'word' => $vocab?->word ?? "#{$vocabId}",
                        'ipa' => $vocab?->phonetic_us ?? '',
                        'meaning' => $vocab?->meaning_vi ?? '',
                        'part_of_speech' => $vocab?->part_of_speech ?? '',
                        'example' => $vocab?->example_en ?? '',
                        'status' => $newStatus === 'mastered' ? 'remembered' : 'review',
                    ]],
                ],
                'action_url' => '/daily',
                'merge_recent_minutes' => 30,
                'award_xp' => false,
                'skip_notification' => $xpGain === 0,
                'notification_group_key' => 'fc_vocab_' . Carbon::now(\App\Services\ActivityTrackerService::TZ)->toDateString(),
                'notification_group_minutes' => 5,
                'notification_group_title' => 'Học Thẻ 3D • Từ vựng Oxford 3000',
                'notification_group_message' => 'Đã ghi nhớ {count} từ trong phiên gần đây (mới nhất: "' . ($vocab?->word ?? "#{$vocabId}") . '") • +{total_xp} XP',
                'notification_toast_title' => 'Đã ghi nhớ "' . ($vocab?->word ?? "Từ #{$vocabId}") . '" (+' . $xpGain . ' XP)',
                'notification_toast_message' => ($vocab?->meaning_vi ? "{$vocab->word}: {$vocab->meaning_vi} • " : '') . "Đã lưu vào tiến độ học Thẻ 3D!",
                'notification_title' => 'Học Thẻ 3D • Từ vựng Oxford 3000',
                'notification_message' => ($vocab?->meaning_vi ? "{$vocab->word}: {$vocab->meaning_vi} • " : '') . "Đã lưu vào tiến độ học Thẻ 3D!",
            ]);

            $freshUser = \App\Models\User::find($user->id) ?? $user;

            return [
                'card_id' => $vocabId,
                'vocabulary_id' => $vocabId,
                'status' => $newStatus,
                'total_xp' => (int) ($freshUser->xp_points ?? 0),
                'xp_points' => (int) ($freshUser->xp_points ?? 0),
                'xp_gained' => $xpGain,
                'streak_days' => (int) ($freshUser->streak_days ?? 0),
                'history_item' => $lhRecorded['history_item'],
                'notification' => $lhRecorded['notification'],
                'unread_count' => $lhRecorded['unread_count'],
            ];
        });

        return response()->json([
            'status' => 'success',
            'message' => 'Đã lưu trạng thái từ vựng thành công!',
            'notification' => $result['notification'] ?? null,
            'unread_count' => $result['unread_count'] ?? null,
            'data' => $result,
        ]);
    }
}
