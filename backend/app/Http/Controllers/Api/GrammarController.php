<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Grammar;
use App\Models\User;
use App\Models\UserGrammarProgress;
use App\Models\UserStudyLog;
use App\Services\ActivityTrackerService;
use App\Services\GeminiApiService;

class GrammarController extends Controller
{
    private function resolveCurrentUser(Request $request): ?User
    {
        $user = auth('sanctum')->user() ?? $request->user();
        if (!$user) {
            $token = $request->bearerToken();
            if ($token) {
                $accessToken = \Laravel\Sanctum\PersonalAccessToken::findToken($token);
                if ($accessToken) {
                    $user = $accessToken->tokenable;
                }
            }
        }
        return $user;
    }

    public function index(Request $request)
    {
        $user = $this->resolveCurrentUser($request) ?? User::first();
        $userId = $user ? $user->id : 1;

        $grammars = Grammar::withCount('questions')->with('topic')->orderBy('order_index')->get();
        $userProgress = UserGrammarProgress::where('user_id', $userId)->get()->keyBy('grammar_id');

        $data = $grammars->map(function ($g) use ($userProgress) {
            $prog = $userProgress->get($g->id);
            $exercises = $g->exercises_json ?? [];
            $transCount = isset($exercises['translations']) ? count($exercises['translations']) : 0;
            $passiveCount = isset($exercises['passive_conversions']) ? count($exercises['passive_conversions']) : 0;
            $wordsCount = isset($exercises['practice_30_words']) ? count($exercises['practice_30_words']) : 0;
            $totalExercises = $g->questions_count + $transCount + $passiveCount + $wordsCount;

            return [
                'id' => $g->id,
                'title' => $g->title,
                'slug' => $g->slug,
                'level' => $g->level,
                'summary' => $g->summary,
                'badge_color' => $g->badge_color ?? '#00b074',
                'icon' => $g->icon ?? 'bi-journal-bookmark-fill',
                'topic_name' => $g->topic ? $g->topic->name : '12 Thì Tiếng Anh',
                'questions_count' => $g->questions_count,
                'total_exercises' => $totalExercises,
                'is_completed' => $prog ? (bool)$prog->is_completed : false,
                'best_score' => $prog ? $prog->best_score : 0,
                'order_index' => $g->order_index,
                'is_unlocked' => true,
            ];
        });

        return response()->json([
            'status' => 'success',
            'data' => $data,
        ]);
    }

    public function show(Request $request, $id)
    {
        $user = $this->resolveCurrentUser($request) ?? User::first();
        $userId = $user ? $user->id : 1;

        $grammar = Grammar::with(['topic', 'questions'])->findOrFail($id);
        $prog = UserGrammarProgress::where('user_id', $userId)->where('grammar_id', $grammar->id)->first();

        return response()->json([
            'status' => 'success',
            'data' => [
                'id' => $grammar->id,
                'title' => $grammar->title,
                'slug' => $grammar->slug,
                'level' => $grammar->level,
                'summary' => $grammar->summary,
                'badge_color' => $grammar->badge_color ?? '#00b074',
                'icon' => $grammar->icon ?? 'bi-journal-bookmark-fill',
                'topic_name' => $grammar->topic ? $grammar->topic->name : '12 Thì Tiếng Anh',
                'theory_html' => $grammar->theory_html,
                'active_passive_html' => $grammar->active_passive_html,
                'pronunciation_notes' => $grammar->pronunciation_notes,
                'examples' => $grammar->examples_json ?? [],
                'exercises' => $grammar->exercises_json ?? [],
                'exercises_json' => $grammar->exercises_json ?? [],
                'formula_positive' => $grammar->formula_positive,
                'formula_negative' => $grammar->formula_negative,
                'formula_question' => $grammar->formula_question,
                'questions_count' => $grammar->questions->count(),
                'is_completed' => $prog ? (bool)$prog->is_completed : false,
                'best_score' => $prog ? $prog->best_score : 0,
            ],
        ]);
    }

    public function getQuestions($id)
    {
        $grammar = Grammar::with('questions')->findOrFail($id);

        $questions = $grammar->questions->map(function ($q) {
            return [
                'id' => $q->id,
                'type' => $q->type,
                'title' => $q->type === 'multiple_choice' ? 'Trắc nghiệm ngữ pháp' : 'Điền dạng đúng của từ',
                'prompt' => $q->question,
                'options' => $q->options_json,
                'correct_answer' => $q->correct_answer,
                'explanation' => $q->explanation,
                'audio_text' => str_replace('___', $q->correct_answer, $q->question),
            ];
        });

        return response()->json([
            'status' => 'success',
            'data' => [
                'quiz_type' => 'grammar',
                'reference_info' => $grammar->title,
                'total_questions' => $questions->count(),
                'questions' => $questions,
            ],
        ]);
    }

    /**
     * Check translation via AI and Fuzzy matching (Pass if >= 80% accuracy)
     */
    public function checkTranslation(Request $request, GeminiApiService $gemini)
    {
        $request->validate([
            'grammar_id' => 'required|integer',
            'vi_prompt' => 'required|string',
            'user_answer' => 'required|string',
            'expected_answer' => 'required|string',
        ]);

        $grammar = Grammar::findOrFail($request->grammar_id);
        $result = $gemini->checkTranslation(
            $request->vi_prompt,
            $request->user_answer,
            $request->expected_answer,
            $grammar->title
        );

        $user = $this->resolveCurrentUser($request);
        $awardedXp = 0;

        if ($user && !empty($result['is_passed'])) {
            $awardedXp = 15;
            ActivityTrackerService::record($user, 'grammar', $awardedXp, [
                'quizzes_completed' => 1,
                'study_minutes' => 1,
                'reference_id' => 'grammar_trans_' . $grammar->id,
                'description' => "Dịch câu ngữ pháp: {$grammar->title}",
            ]);

            // Progress record
            $prog = UserGrammarProgress::firstOrCreate(
                ['user_id' => $user->id, 'grammar_id' => $grammar->id],
                ['is_completed' => false, 'best_score' => 0]
            );
            $prog->best_score = max($prog->best_score, $result['score']);
            if ($result['score'] >= 80) {
                $prog->is_completed = true;
            }
            $prog->save();

            \App\Models\UserLearningHistory::recordActivity(
                $user->id,
                'grammar',
                $grammar->title . ' (Dịch câu)',
                [
                    'reference_id' => 'grammar_trans_' . $grammar->id,
                    'category' => 'Ngữ pháp',
                    'route_path' => '/grammar/' . $grammar->id,
                    'score' => 1,
                    'total_items' => 1,
                    'accuracy_percent' => $result['score'] ?? 100,
                    'progress_percent' => 100,
                    'xp_earned' => $awardedXp,
                    'status' => 'completed',
                    'difficulty' => $grammar->level ?? 'Cơ bản',
                ],
                'grammar_trans_' . $grammar->id
            );
        }

        $lhRecorded = null;
        if ($user) {
            $lhRecorded = \App\Services\LearningHistoryService::record($user, [
                'module_type' => 'grammar',
                'sub_type' => strtolower((string) ($grammar->level ?? 'easy')),
                'reference_id' => 'grammar_trans_' . $grammar->id,
                'title' => $grammar->title . ' • Dịch câu AI',
                'subtitle' => "Bậc {$grammar->level} • Bài tập dịch câu Việt → Anh",
                'status' => !empty($result['is_passed']) ? 'passed' : 'needs_review',
                'score' => (float) ($result['score'] ?? 0),
                'max_score' => 100,
                'correct_count' => !empty($result['is_passed']) ? 1 : 0,
                'total_items' => 1,
                'accuracy_percent' => (float) ($result['score'] ?? 0),
                'duration_seconds' => 30,
                'xp_earned' => $awardedXp,
                'detail_payload' => [
                    'grammar_id' => $grammar->id,
                    'cefr_level' => $grammar->level ?? 'A1',
                    'questions' => [[
                        'question' => $request->vi_prompt,
                        'user_answer' => $request->user_answer,
                        'correct_answer' => $result['corrected'] ?? $request->expected_answer,
                        'is_correct' => !empty($result['is_passed']),
                        'explanation' => $result['explanation'] ?? '',
                    ]],
                ],
                'action_url' => "/grammar/{$grammar->id}?tab=dictation",
                'merge_recent_minutes' => 20,
                'award_xp' => false,
                'skip_notification' => empty($result['is_passed']),
            ]);
        }

        $score = $result['score'] ?? 0;
        $isPassed = !empty($result['is_passed']) || $score >= 80;

        $payload = array_merge($result, [
            'passed' => $isPassed,
            'is_passed' => $isPassed,
            'similarity_score' => $score,
            'score' => $score,
            'awarded_xp' => $awardedXp,
            'user_total_xp' => $user ? $user->xp_points : 0,
            'user_xp' => $user ? $user->xp_points : 0,
            'notification' => $lhRecorded['notification'] ?? null,
            'unread_count' => $lhRecorded['unread_count'] ?? null,
            'history_item' => $lhRecorded['history_item'] ?? null,
            'ai_result' => [
                'score' => $score,
                'is_passed' => $isPassed,
                'passed' => $isPassed,
                'corrected_answer' => $result['corrected'] ?? $request->expected_answer,
                'simple_explanation' => $result['explanation'] ?? '',
                'tips' => $result['tips'] ?? '',
            ],
        ]);

        return response()->json(array_merge([
            'status' => 'success',
            'notification' => $lhRecorded['notification'] ?? null,
            'unread_count' => $lhRecorded['unread_count'] ?? null,
            'data' => $payload,
        ], $payload));
    }

    /**
     * Complete grammar quiz
     */
    public function submitQuiz(Request $request, $id)
    {
        $request->validate([
            'score_percent' => 'required|numeric|min:0|max:100',
        ]);

        $grammar = Grammar::findOrFail($id);
        $user = $this->resolveCurrentUser($request);

        $earnedXp = 0;
        $bestScore = 0;
        $isCompleted = false;

        if ($user) {
            $score = round($request->score_percent);
            $prog = UserGrammarProgress::firstOrCreate(
                ['user_id' => $user->id, 'grammar_id' => $grammar->id],
                ['is_completed' => false, 'best_score' => 0]
            );
            $prog->best_score = max($prog->best_score, $score);
            if ($score >= 80) {
                $prog->is_completed = true;
            }
            $prog->save();
            $bestScore = (int) $prog->best_score;
            $isCompleted = (bool) $prog->is_completed;

            $earnedXp = ($score >= 80) ? 30 : 10;
            ActivityTrackerService::record($user, 'grammar', $earnedXp, [
                'quizzes_completed' => 1,
                'study_minutes' => 3,
                'reference_id' => 'grammar_quiz_' . $grammar->id,
                'description' => "Hoàn thành Quiz ngữ pháp: {$grammar->title} ({$score}%)",
            ]);

            \App\Models\UserLearningHistory::recordActivity(
                $user->id,
                'grammar',
                $grammar->title . ' (Quiz)',
                [
                    'reference_id' => 'grammar_quiz_' . $grammar->id,
                    'category' => 'Ngữ pháp',
                    'route_path' => '/grammar/' . $grammar->id,
                    'score' => (int) $score,
                    'total_items' => 100,
                    'accuracy_percent' => $score,
                    'progress_percent' => 100,
                    'xp_earned' => $earnedXp,
                    'status' => ($score >= 80) ? 'completed' : 'needs_review',
                    'difficulty' => $grammar->level ?? 'Cơ bản',
                ]
            );
        }

        $lhRecorded = null;
        if ($user) {
            $questionsDetail = is_array($request->input('questions')) ? $request->input('questions') : [];
            $totalQ = max(count($questionsDetail), (int) $request->input('total_questions', 10));
            $correctQ = (int) $request->input('correct_count', (int) round(($request->score_percent / 100) * $totalQ));

            $lhRecorded = \App\Services\LearningHistoryService::record($user, [
                'module_type' => 'grammar',
                'sub_type' => strtolower((string) ($request->input('difficulty', $grammar->level ?? 'medium'))),
                'reference_id' => 'grammar_quiz_' . $grammar->id,
                'title' => $grammar->title . ' • Trắc nghiệm Ngữ pháp',
                'subtitle' => "Bậc {$grammar->level} • {$correctQ}/{$totalQ} câu đúng",
                'status' => $request->score_percent >= 80 ? 'passed' : 'needs_review',
                'score' => (float) $correctQ,
                'max_score' => (float) $totalQ,
                'correct_count' => $correctQ,
                'total_items' => $totalQ,
                'accuracy_percent' => (float) round($request->score_percent, 1),
                'duration_seconds' => (int) $request->input('duration_seconds', 120),
                'xp_earned' => $earnedXp,
                'detail_payload' => [
                    'grammar_id' => $grammar->id,
                    'cefr_level' => $grammar->level ?? 'A1',
                    'difficulty' => $request->input('difficulty', 'Trung bình'),
                    'questions' => $questionsDetail,
                ],
                'action_url' => "/grammar/{$grammar->id}?tab=quiz",
                'award_xp' => false,
            ]);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Lưu tiến độ bài học ngữ pháp thành công!',
            'notification' => $lhRecorded['notification'] ?? null,
            'unread_count' => $lhRecorded['unread_count'] ?? null,
            'data' => [
                'grammar_id' => $grammar->id,
                'best_score' => $bestScore,
                'is_completed' => $isCompleted,
                'xp_gained' => $earnedXp,
                'total_xp' => $user ? (int) ($user->xp_points ?? 0) : 0,
                'history_item' => $lhRecorded['history_item'] ?? null,
                'notification' => $lhRecorded['notification'] ?? null,
                'unread_count' => $lhRecorded['unread_count'] ?? null,
            ],
        ]);
    }
}
