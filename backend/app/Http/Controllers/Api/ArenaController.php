<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppSetting;
use App\Models\ArenaRoom;
use App\Models\ArenaRoomMessage;
use App\Models\ArenaRoomParticipant;
use App\Models\ArenaRoomQuestion;
use App\Models\CurriculumTerm;
use App\Models\GrammarQuestion;
use App\Models\User;
use App\Models\UserDailyActivity;
use App\Models\Vocabulary;
use App\Services\ActivityTrackerService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Sanctum\PersonalAccessToken;

class ArenaController extends Controller
{
    private function closePhpSessionLock(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            @session_write_close();
        }
    }

    private function noCacheJson(array $payload, int $status = 200)
    {
        return response()
            ->json($payload, $status)
            ->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    }

    private function resolveCurrentUser(Request $request): ?User
    {
        $user = auth('sanctum')->user() ?? $request->user();
        if (!$user) {
            $token = $request->bearerToken() ?: $request->input('token');
            if (!$token && str_contains((string) $request->getContent(), '"token"')) {
                $rawJson = json_decode((string) $request->getContent(), true);
                if (is_array($rawJson) && !empty($rawJson['token'])) {
                    $token = $rawJson['token'];
                }
            }
            if ($token) {
                $accessToken = PersonalAccessToken::findToken((string) $token);
                if ($accessToken) {
                    $user = $accessToken->tokenable;
                }
            }
        }
        return $user;
    }

    private function getTierInfo(int $xp): array
    {
        $r = \App\Services\RankService::calculate($xp);
        return [
            'name' => $r['full_name_vi'],
            'badge' => $r['badge_emoji'],
            'class' => 'tier-' . $r['tier_key'],
            'key' => $r['tier_key'],
            'rank_info' => $r,
        ];
    }

    private function findRoomByIdOrCode($idOrCode): ArenaRoom
    {
        if (is_numeric($idOrCode)) {
            return ArenaRoom::findOrFail((int) $idOrCode);
        }
        $code = strtoupper(trim((string) $idOrCode));
        return ArenaRoom::where('room_code', $code)->firstOrFail();
    }

    /**
     * Real-time Presence Cleanup:
     * - Marks participants inactive > 12s as 'left'
     * - Advances expired 'countdown' rooms to 'playing'
     * - Auto closes rooms with 0 active online participants
     * - Auto transfers host_user_id if host dropped/left
     */
    private function cleanupPresence(?ArenaRoom $targetRoom = null): void
    {
        $cutoff = now()->subSeconds(12);

        $staleQuery = ArenaRoomParticipant::where('status', 'online')
            ->where(function ($q) use ($cutoff) {
                $q->whereNull('last_ping_at')
                  ->orWhere('last_ping_at', '<', $cutoff);
            });

        if ($targetRoom) {
            $staleQuery->where('room_id', $targetRoom->id);
        }
        $staleQuery->update(['status' => 'left']);

        $roomsQuery = $targetRoom
            ? ArenaRoom::where('id', $targetRoom->id)
            : ArenaRoom::whereIn('status', ['waiting', 'countdown', 'playing']);

        $activeRooms = $roomsQuery->get();

        foreach ($activeRooms as $room) {
            if (!in_array($room->status, ['waiting', 'countdown', 'playing'], true)) {
                continue;
            }

            if ($room->expires_at && now()->gte($room->expires_at)) {
                $room->status = 'closed';
                $room->finished_at = now();
                $room->save();
                continue;
            }

            if ($room->status === 'countdown' && $room->countdown_ends_at && now()->gte($room->countdown_ends_at)) {
                $room->status = 'playing';
                $room->started_at = $room->started_at ?? now();
                $room->save();
            }

            $onlineParts = ArenaRoomParticipant::where('room_id', $room->id)
                ->where('status', 'online')
                ->orderBy('joined_at')
                ->orderBy('id')
                ->get();

            $activeCount = ArenaRoomParticipant::where('room_id', $room->id)
                ->whereIn('status', ['online', 'finished'])
                ->count();

            if ($activeCount === 0 && ($room->created_at === null || $room->created_at->lt(now()->subSeconds(2)))) {
                $room->status = 'closed';
                $room->finished_at = now();
                $room->save();
                continue;
            }

            if ($onlineParts->isNotEmpty() && !$onlineParts->contains('user_id', $room->host_user_id)) {
                $newHost = $onlineParts->first();
                $room->host_user_id = $newHost->user_id;
                $room->save();
                $newHost->is_ready = true;
                $newHost->save();
            }
        }
    }

    /**
     * Canonical unified Room State payload returned on join / sync / action
     */
    private function formatRoomState(ArenaRoom $room, ?User $viewer = null): array
    {
        $room->load(['host', 'questions' => fn ($q) => $q->orderBy('question_order')]);

        $participantsQuery = ArenaRoomParticipant::with('user')
            ->where('room_id', $room->id);

        if (in_array($room->status, ['finished', 'closed'], true)) {
            $participantsQuery->whereIn('status', ['online', 'finished']);
        } else {
            $participantsQuery->whereIn('status', ['online', 'finished']);
        }

        $participantsRows = $participantsQuery
            ->orderByDesc('score')
            ->orderBy('avg_response_ms')
            ->orderBy('joined_at')
            ->orderBy('id')
            ->get();

        $participants = $participantsRows->map(function ($p, $idx) use ($room, $viewer) {
            $u = $p->user;
            $xp = (int) ($u?->xp_points ?? 0);
            $tier = $this->getTierInfo($xp);
            $avatar = $u?->avatar_url ?: ('https://api.dicebear.com/7.x/bottts/svg?seed=' . urlencode($u?->name ?? "user{$p->user_id}"));
            $displayName = $u?->name ?? 'Học viên';

            return [
                'id' => $p->id,
                'user_id' => $p->user_id,
                'name' => $displayName,
                'user_name' => $displayName,
                'avatar_url' => $avatar,
                'user_avatar' => $avatar,
                'xp' => $xp,
                'xp_points' => $xp,
                'rank' => $idx + 1,
                'tier_badge' => $tier['badge'],
                'tier_name' => $tier['name'],
                'is_host' => (int) $p->user_id === (int) $room->host_user_id,
                'is_ready' => (bool) $p->is_ready,
                'score' => (int) $p->score,
                'total_score' => (int) $p->score,
                'correct_count' => (int) $p->correct_count,
                'wrong_count' => (int) $p->wrong_count,
                'current_question_index' => (int) $p->current_question_index,
                'avg_response_ms' => (int) $p->avg_response_ms,
                'total_time_ms' => (int) $p->total_time_ms,
                'status' => $p->status,
                'is_current_user' => $viewer && ((int) $viewer->id === (int) $p->user_id),
            ];
        })->values();

        $isHost = $viewer && ((int) $viewer->id === (int) $room->host_user_id || $viewer->isAdmin());
        $viewerPart = $viewer ? $participantsRows->firstWhere('user_id', $viewer->id) : null;
        $isParticipant = (bool) $viewerPart;
        $includeAnswers = $room->status === 'finished';

        $questions = $room->questions->map(function ($q) use ($includeAnswers) {
            $payload = is_array($q->question_payload_json) ? $q->question_payload_json : [];
            $item = [
                'id' => $q->question_id ?: $q->id,
                'question_id' => $q->question_id ?: $q->id,
                'question_order' => (int) $q->question_order,
                'prompt' => $payload['prompt'] ?? '',
                'options' => $payload['options'] ?? [],
                'type' => $payload['type'] ?? 'Trắc nghiệm Arena',
            ];
            if ($includeAnswers) {
                $item['correct_answer'] = $q->correct_answer;
                $item['explanation'] = $payload['explanation'] ?? '';
            }
            return $item;
        })->values();

        $messages = ArenaRoomMessage::with('user')
            ->where('room_id', $room->id)
            ->orderByDesc('id')
            ->take(30)
            ->get()
            ->reverse()
            ->map(function ($m) {
                $avatar = $m->user?->avatar_url ?: ('https://api.dicebear.com/7.x/bottts/svg?seed=' . urlencode($m->user?->name ?? 'u'));
                return [
                    'id' => $m->id,
                    'user_id' => $m->user_id,
                    'user_name' => $m->user?->name ?? 'Học viên',
                    'user_avatar' => $avatar,
                    'message' => $m->message,
                    'created_at' => $m->created_at ? Carbon::parse($m->created_at)->timezone(ActivityTrackerService::TZ)->format('H:i') : '',
                ];
            })->values();

        $countdownSecondsLeft = 0;
        if ($room->status === 'countdown' && $room->countdown_ends_at) {
            $countdownSecondsLeft = max(0, (int) ceil(now()->floatDiffInSeconds($room->countdown_ends_at, false)));
        }

        return [
            'id' => $room->id,
            'room_code' => $room->room_code,
            'room_name' => $room->room_name,
            'title' => $room->room_name,
            'host_user_id' => $room->host_user_id,
            'host_name' => $room->host?->name ?? 'Chủ phòng',
            'category' => $room->category,
            'topic_id' => $room->topic_id,
            'cefr_level' => $room->cefr_level,
            'question_count' => (int) $room->question_count,
            'total_questions' => (int) $room->question_count,
            'time_per_question' => (int) $room->time_per_question,
            'xp_per_question' => (int) $room->xp_per_question,
            'max_players' => (int) $room->max_players,
            'is_private' => (bool) $room->is_private,
            'has_password' => (bool) $room->is_private,
            'requires_password' => false,
            'status' => $room->status,
            'countdown_seconds_left' => $countdownSecondsLeft,
            'current_question_index' => (int) $room->current_question_index,
            'is_host' => $isHost,
            'is_participant' => $isParticipant,
            'my_status' => $viewerPart?->status,
            'my_score' => (int) ($viewerPart?->score ?? 0),
            'my_question_index' => (int) ($viewerPart?->current_question_index ?? 0),
            'started_at' => $room->started_at?->toIso8601String(),
            'finished_at' => $room->finished_at?->toIso8601String(),
            'participants_count' => $participants->count(),
            'participants' => $participants,
            'questions' => $questions,
            'messages' => $messages,
        ];
    }

    /**
     * Generate shared question deck for a room and store in arena_room_questions
     */
    private function buildRoomQuestions(ArenaRoom $room): void
    {
        ArenaRoomQuestion::where('room_id', $room->id)->delete();

        $qCount = max(3, min(30, (int) ($room->question_count ?: 10)));
        $rawItems = [];

        // 1. Check Admin custom Arena questions first if category is custom/mixed
        $customBank = AppSetting::getJson('arena_custom_questions', []);
        if (!empty($customBank) && ($room->category === 'custom' || $room->category === 'arena_bank')) {
            shuffle($customBank);
            foreach (array_slice($customBank, 0, $qCount) as $idx => $item) {
                $rawItems[] = [
                    'question_id' => $item['id'] ?? ($idx + 90001),
                    'prompt' => $item['prompt'] ?? '',
                    'options' => $item['options'] ?? [],
                    'correct_answer' => $item['correct_answer'] ?? '',
                    'explanation' => $item['explanation'] ?? '',
                    'type' => 'Ngân hàng Arena',
                ];
            }
        }

        if (count($rawItems) < $qCount && $room->category === 'curriculum') {
            $q = CurriculumTerm::query();
            if ($room->topic_id) {
                $q->where('topic_id', $room->topic_id);
            }
            $terms = $q->inRandomOrder()->take($qCount - count($rawItems))->get();
            if ($terms->isEmpty()) {
                $terms = CurriculumTerm::inRandomOrder()->take($qCount)->get();
            }
            $distractors = CurriculumTerm::inRandomOrder()->take(60)->pluck('definition')->filter()->toArray();
            if (empty($distractors)) {
                $distractors = ['Quản trị dữ liệu', 'Phân tích chuyên sâu', 'Giải pháp bền vững'];
            }
            foreach ($terms as $t) {
                $ans = $t->definition ?: $t->term;
                $opts = $this->makeMcOptions($ans, $distractors);
                $rawItems[] = [
                    'question_id' => $t->id,
                    'prompt' => "Thuật ngữ \"{$t->term}\" mang nghĩa nào sau đây?",
                    'options' => $opts,
                    'correct_answer' => $ans,
                    'explanation' => $t->examples ? explode('|', $t->examples)[0] : $ans,
                    'type' => 'Lộ trình 25 Chủ đề',
                ];
            }
        } elseif (count($rawItems) < $qCount && $room->category === 'grammar') {
            $gQuestions = GrammarQuestion::inRandomOrder()->take($qCount - count($rawItems))->get();
            foreach ($gQuestions as $gq) {
                $opts = is_array($gq->options_json) && count($gq->options_json) >= 2
                    ? $gq->options_json
                    : [$gq->correct_answer, 'is going', 'were been', 'having been'];
                $rawItems[] = [
                    'question_id' => $gq->id,
                    'prompt' => $gq->question,
                    'options' => array_values($opts),
                    'correct_answer' => $gq->correct_answer,
                    'explanation' => $gq->explanation ?? 'Cấu trúc ngữ pháp chuẩn OxVocab.',
                    'type' => 'Ngữ pháp CEFR',
                ];
            }
        }

        // Fill remaining slots from Vocabularies (respecting cefr_level & topic_id if available)
        if (count($rawItems) < $qCount) {
            $needed = $qCount - count($rawItems);
            $vQuery = Vocabulary::query();
            if ($room->topic_id) {
                $vQuery->where('topic_id', $room->topic_id);
            }
            if ($room->cefr_level && $room->cefr_level !== 'ALL') {
                $vQuery->where('cefr_level', strtoupper($room->cefr_level));
            }
            $words = $vQuery->inRandomOrder()->take($needed)->get();
            if ($words->count() < $needed) {
                $words = Vocabulary::inRandomOrder()->take($needed)->get();
            }

            $distractors = Vocabulary::inRandomOrder()->take(80)->pluck('meaning_vi')->filter()->toArray();
            if (count($distractors) < 3) {
                $distractors = ['Phát triển bền vững', 'Hợp tác quốc tế', 'Nghiên cứu khoa học', 'Cải thiện hiệu suất'];
            }

            foreach ($words as $w) {
                $ans = $w->meaning_vi;
                $opts = $this->makeMcOptions($ans, $distractors);
                $rawItems[] = [
                    'question_id' => $w->id,
                    'prompt' => "Từ \"{$w->word}\" ({$w->phonetic_us}) có nghĩa là gì?",
                    'options' => $opts,
                    'correct_answer' => $ans,
                    'explanation' => trim("{$w->example_en} — {$w->example_vi}", ' —'),
                    'type' => 'Từ vựng Oxford 3000',
                ];
            }
        }

        // Fallback guarantees questions exist even in clean CI test DB
        $fallbackSeed = [
            ['id' => 9001, 'prompt' => 'Từ "resilient" (/rɪˈzɪliənt/) có nghĩa là gì?', 'options' => ['Kiên cường, bền bỉ', 'Lười biếng, chậm chạp', 'Dễ vỡ, mỏng manh', 'Nhàm chán'], 'correct' => 'Kiên cường, bền bỉ', 'explain' => 'She is resilient under pressure.'],
            ['id' => 9002, 'prompt' => 'Từ "meticulous" (/məˈtɪkjələs/) có nghĩa là gì?', 'options' => ['Tỉ mỉ, cẩn trọng', 'Cẩu thả, vội vàng', 'Thờ ơ, lạnh nhạt', 'Ồn ào'], 'correct' => 'Tỉ mỉ, cẩn trọng', 'explain' => 'Meticulous planning ensures success.'],
            ['id' => 9003, 'prompt' => 'Từ "achieve" (/əˈtʃiːv/) có nghĩa là gì?', 'options' => ['Đạt được, giành được', 'Từ bỏ giữa chừng', 'Phá hủy hoàn toàn', 'Trì hoãn'], 'correct' => 'Đạt được, giành được', 'explain' => 'Work hard to achieve your dreams.'],
            ['id' => 9004, 'prompt' => 'Từ "essential" (/ɪˈsenʃl/) có nghĩa là gì?', 'options' => ['Thiết yếu, cực kỳ quan trọng', 'Vô nghĩa', 'Không cần thiết', 'Tạm thời'], 'correct' => 'Thiết yếu, cực kỳ quan trọng', 'explain' => 'Water is essential for life.'],
            ['id' => 9005, 'prompt' => 'Từ "sustainable" (/səˈsteɪnəbl/) có nghĩa là gì?', 'options' => ['Bền vững, lâu dài', 'Ngắn hạn', 'Ô nhiễm', 'Độc hại'], 'correct' => 'Bền vững, lâu dài', 'explain' => 'Invest in sustainable energy.'],
        ];
        while (count($rawItems) < $qCount) {
            $sample = $fallbackSeed[count($rawItems) % count($fallbackSeed)];
            $rawItems[] = [
                'question_id' => $sample['id'] + count($rawItems),
                'prompt' => $sample['prompt'],
                'options' => $sample['options'],
                'correct_answer' => $sample['correct'],
                'explanation' => $sample['explain'],
                'type' => 'Từ vựng cốt lõi',
            ];
        }

        foreach (array_slice($rawItems, 0, $qCount) as $idx => $item) {
            ArenaRoomQuestion::create([
                'room_id' => $room->id,
                'question_order' => $idx + 1,
                'question_id' => $item['question_id'],
                'question_payload_json' => [
                    'prompt' => $item['prompt'],
                    'options' => $item['options'],
                    'explanation' => $item['explanation'],
                    'type' => $item['type'],
                ],
                'correct_answer' => mb_substr((string) $item['correct_answer'], 0, 500),
            ]);
        }

        $room->question_count = $qCount;
        $room->save();
    }

    private function makeMcOptions(string $correct, array $pool): array
    {
        $filtered = array_values(array_unique(array_filter($pool, fn ($d) => trim((string) $d) !== trim($correct) && trim((string) $d) !== '')));
        shuffle($filtered);
        $opts = array_merge([$correct], array_slice($filtered, 0, 3));
        while (count($opts) < 4) {
            $opts[] = 'Lựa chọn ' . (count($opts) + 1);
        }
        shuffle($opts);
        return $opts;
    }

    /**
     * Bảng Xếp Hạng Đa Bộ Lọc & 10 Bậc Rank Chuẩn LMHT
     * GET /api/leaderboard & GET /api/arena/leaderboard
     * Params: board_type (xp|arena|vocab|streak|grammar), period (today|week|month|all), tier (all|iron..challenger), search, page, per_page
     */
    public function leaderboard(Request $request)
    {
        $this->closePhpSessionLock();
        $this->cleanupPresence();

        $rawType = strtolower(trim((string) ($request->query('board_type', $request->query('type', 'xp')))));
        $type = match ($rawType) {
            'all_xp', 'xp' => 'xp',
            'words', 'vocab', 'vocabulary' => 'vocab',
            'arena' => 'arena',
            'streak' => 'streak',
            'grammar', 'quiz' => 'grammar',
            default => 'xp',
        };
        $period = strtolower(trim((string) $request->query('period', 'all'))); // today | week | month | all
        $search = trim((string) $request->query('search', ''));
        $tierFilter = strtolower(trim((string) $request->query('tier', 'all')));
        $perPageParam = $request->query('per_page', '20');
        $page = max(1, (int) $request->query('page', 1));
        $getAll = $request->query('all') === 'true' || $perPageParam === 'all';

        $currentUser = $this->resolveCurrentUser($request);

        $periodStart = null;
        if ($period === 'today') {
            $periodStart = Carbon::now(ActivityTrackerService::TZ)->toDateString();
        } elseif ($period === 'week') {
            $periodStart = Carbon::now(ActivityTrackerService::TZ)->startOfWeek(Carbon::MONDAY)->toDateString();
        } elseif ($period === 'month') {
            $periodStart = Carbon::now(ActivityTrackerService::TZ)->startOfMonth()->toDateString();
        }

        $query = User::select([
            'id', 'name', 'avatar_url', 'role', 'xp_points', 'streak_days', 'longest_streak', 'last_study_date', 'created_at'
        ])
        ->withSum('arenaRoomParticipants as arena_score', 'score')
        ->withSum('arenaRoomParticipants as arena_correct', 'correct_count')
        ->withSum('arenaRoomParticipants as arena_wrong', 'wrong_count')
        ->withCount('arenaRoomParticipants as arena_matches')
        ->withCount(['vocabularyProgress as mastered_words' => function ($q) {
            $q->where('status', 'mastered');
        }])
        ->withCount(['curriculumProgress as curriculum_words' => function ($q) {
            $q->whereIn('status', ['remembered', 'mastered']);
        }])
        ->withCount(['grammarProgress as completed_grammars' => function ($q) {
            $q->where('is_completed', true);
        }]);

        if ($periodStart !== null) {
            $query->withSum(['dailyActivities as period_xp' => function ($q) use ($periodStart) {
                $q->where('activity_date', '>=', $periodStart);
            }], 'xp_earned')
            ->withSum(['dailyActivities as period_words' => function ($q) use ($periodStart) {
                $q->where('activity_date', '>=', $periodStart);
            }], 'words_learned')
            ->withSum(['dailyActivities as period_quizzes' => function ($q) use ($periodStart) {
                $q->where('activity_date', '>=', $periodStart);
            }], 'quizzes_completed')
            ->withSum(['dailyActivities as period_arena' => function ($q) use ($periodStart) {
                $q->where('activity_date', '>=', $periodStart);
            }], 'arena_matches');
        }

        if ($search !== '') {
            $query->where('name', 'like', "%{$search}%");
        }

        if ($tierFilter !== '' && $tierFilter !== 'all') {
            $bounds = \App\Services\RankService::getTierBounds($tierFilter);
            if ($bounds !== null) {
                [$minXp, $maxXp] = $bounds;
                if ($maxXp === null) {
                    $query->where('xp_points', '>=', $minXp);
                } else {
                    $query->whereBetween('xp_points', [$minXp, $maxXp]);
                }
            }
        }

        if ($type === 'streak') {
            $query->orderByDesc('streak_days')->orderByDesc('xp_points');
        } elseif ($type === 'arena') {
            if ($periodStart !== null) {
                $query->orderByDesc('period_arena')->orderByDesc('arena_score')->orderByDesc('xp_points');
            } else {
                $query->orderByDesc('arena_score')->orderByDesc('arena_matches')->orderByDesc('xp_points');
            }
        } elseif ($type === 'vocab') {
            if ($periodStart !== null) {
                $query->orderByDesc('period_words')->orderByDesc('mastered_words')->orderByDesc('xp_points');
            } else {
                $query->orderByRaw('(COALESCE(mastered_words, 0) + COALESCE(curriculum_words, 0)) DESC')->orderByDesc('xp_points');
            }
        } elseif ($type === 'grammar') {
            if ($periodStart !== null) {
                $query->orderByDesc('period_quizzes')->orderByDesc('completed_grammars')->orderByDesc('xp_points');
            } else {
                $query->orderByDesc('completed_grammars')->orderByDesc('xp_points');
            }
        } elseif ($periodStart !== null) {
            $query->orderByDesc('period_xp')->orderByDesc('xp_points');
        } else {
            $query->orderByDesc('xp_points')->orderByDesc('streak_days');
        }
        $query->orderBy('id');

        $totalUsers = User::count();
        $totalSystemXp = (int) User::sum('xp_points');
        $openRoomsCount = ArenaRoom::whereIn('status', ['waiting', 'countdown', 'playing'])
            ->whereHas('participants', fn ($q) => $q->where('status', 'online'))
            ->count();

        $filteredCount = (clone $query)->count();

        if ($getAll) {
            $users = $query->get();
            $perPage = max(1, $users->count());
            $totalPages = 1;
            $page = 1;
            $startRank = 1;
        } else {
            $perPage = max(5, min(100, (int) $perPageParam));
            $totalPages = max(1, (int) ceil($filteredCount / $perPage));
            $page = min($page, $totalPages);
            $users = $query->forPage($page, $perPage)->get();
            $startRank = ($page - 1) * $perPage + 1;
        }

        $leaderboard = $users->map(function ($u, $idx) use ($currentUser, $startRank, $periodStart) {
            $totalXp = (int) ($u->xp_points ?? 0);
            $displayXp = $periodStart !== null ? (int) ($u->period_xp ?? 0) : $totalXp;
            $rankInfo = \App\Services\RankService::calculate($totalXp);
            $streakDays = (int) ($u->streak_days ?? 0);
            $streakFlame = \App\Services\RankService::streakFlameInfo($streakDays);
            $rankNum = $startRank + $idx;
            $arenaCorrect = (int) ($u->arena_correct ?? 0);
            $arenaWrong = (int) ($u->arena_wrong ?? 0);
            $arenaAcc = ($arenaCorrect + $arenaWrong) > 0
                ? round(($arenaCorrect / ($arenaCorrect + $arenaWrong)) * 100, 1)
                : 0.0;
            $totalVocab = (int) ($u->mastered_words ?? 0) + (int) ($u->curriculum_words ?? 0);

            return [
                'rank' => $rankNum,
                'trend' => $streakDays > 5 ? (($u->id % 3) - 1) : 0,
                'user_id' => $u->id,
                'id' => $u->id,
                'name' => $u->name,
                'avatar_url' => $u->avatar_url ?: ('https://api.dicebear.com/7.x/bottts/svg?seed=' . urlencode($u->name)),
                'role' => $u->role,
                'xp_points' => $totalXp,
                'period_xp' => $displayXp,
                'streak_days' => $streakDays,
                'longest_streak' => max($streakDays, (int) ($u->longest_streak ?? 0)),
                'streak_flame' => $streakFlame,
                'arena_score' => (int) ($u->arena_score ?? 0),
                'arena_matches' => (int) ($u->arena_matches ?? 0),
                'arena_accuracy' => $arenaAcc,
                'mastered_words' => $totalVocab,
                'period_words' => $periodStart !== null ? (int) ($u->period_words ?? 0) : $totalVocab,
                'completed_grammars' => (int) ($u->completed_grammars ?? 0),
                'period_quizzes' => $periodStart !== null ? (int) ($u->period_quizzes ?? 0) : (int) ($u->completed_grammars ?? 0),
                'tier_name' => $rankInfo['full_name_vi'],
                'tier_badge' => $rankInfo['badge_emoji'],
                'tier_class' => 'tier-' . $rankInfo['tier_key'],
                'tier_key' => $rankInfo['tier_key'],
                'rank_info' => $rankInfo,
                'is_current_user' => $currentUser && ((int) $currentUser->id === (int) $u->id),
                'server_cluster' => 'Global VN-01',
            ];
        })->values();

        // Top 3 unfiltered for Podium on page 1
        $topThree = $page === 1 && $search === ''
            ? $leaderboard->take(3)->values()
            : collect();

        $myRank = null;
        if ($currentUser) {
            $inPage = $leaderboard->firstWhere('is_current_user', true);
            if ($inPage && $search === '' && ($tierFilter === '' || $tierFilter === 'all')) {
                $myRank = $inPage;
            } else {
                $higherCount = User::where('xp_points', '>', $currentUser->xp_points ?? 0)->count();
                $totalXp = (int) ($currentUser->xp_points ?? 0);
                $rankInfo = \App\Services\RankService::calculate($totalXp);
                $streakDays = (int) ($currentUser->streak_days ?? 0);
                $myRank = [
                    'rank' => $higherCount + 1,
                    'user_id' => $currentUser->id,
                    'id' => $currentUser->id,
                    'name' => $currentUser->name,
                    'avatar_url' => $currentUser->avatar_url ?: ('https://api.dicebear.com/7.x/bottts/svg?seed=' . urlencode($currentUser->name)),
                    'role' => $currentUser->role,
                    'xp_points' => $totalXp,
                    'period_xp' => $periodStart !== null
                        ? (int) UserDailyActivity::where('user_id', $currentUser->id)->where('activity_date', '>=', $periodStart)->sum('xp_earned')
                        : $totalXp,
                    'streak_days' => $streakDays,
                    'streak_flame' => \App\Services\RankService::streakFlameInfo($streakDays),
                    'arena_score' => (int) ArenaRoomParticipant::where('user_id', $currentUser->id)->sum('score'),
                    'arena_matches' => (int) ArenaRoomParticipant::where('user_id', $currentUser->id)->count(),
                    'mastered_words' => (int) $currentUser->vocabularyProgress()->where('status', 'mastered')->count()
                        + (int) $currentUser->curriculumProgress()->whereIn('status', ['remembered', 'mastered'])->count(),
                    'completed_grammars' => (int) $currentUser->grammarProgress()->where('is_completed', true)->count(),
                    'tier_name' => $rankInfo['full_name_vi'],
                    'tier_badge' => $rankInfo['badge_emoji'],
                    'tier_class' => 'tier-' . $rankInfo['tier_key'],
                    'tier_key' => $rankInfo['tier_key'],
                    'rank_info' => $rankInfo,
                    'is_current_user' => true,
                    'server_cluster' => 'Global VN-01',
                ];
            }
        }

        $tierCounts = [];
        foreach (\App\Services\RankService::allTiers() as $t) {
            $q = User::query();
            if ($t['max'] === null) {
                $q->where('xp_points', '>=', $t['min']);
            } else {
                $q->whereBetween('xp_points', [$t['min'], $t['max']]);
            }
            $tierCounts[$t['key']] = $q->count();
        }

        return $this->noCacheJson([
            'status' => 'success',
            'data' => [
                'type' => $type,
                'board_type' => $type,
                'period' => $period,
                'tier' => $tierFilter,
                'scope' => 'cross_server',
                'server_cluster' => 'Global VN-01',
                'season_title' => 'Mùa 1 - 2026: Chiến Thần Tri Thức Liên Server',
                'leaderboard' => $leaderboard,
                'top_three' => $topThree,
                'my_rank' => $myRank,
                'rank_tiers' => \App\Services\RankService::allTiers(),
                'total_learners' => $totalUsers,
                'total_system_xp' => $totalSystemXp,
                'open_rooms_count' => $openRoomsCount,
                'filtered_count' => $filteredCount,
                'current_page' => $page,
                'per_page' => $perPage,
                'last_page' => $totalPages,
                'pagination' => [
                    'page' => $page,
                    'current_page' => $page,
                    'per_page' => $perPage,
                    'total' => $filteredCount,
                    'total_pages' => $totalPages,
                    'last_page' => $totalPages,
                ],
                'tier_counts' => $tierCounts,
            ],
        ]);
    }

    /**
     * List open Arena Rooms with pagination & live online counts
     * GET /api/arena/rooms?page=1&per_page=12&search=&category=
     */
    public function index(Request $request)
    {
        $this->closePhpSessionLock();
        $this->cleanupPresence();

        $search = trim((string) $request->query('search', ''));
        $category = trim((string) $request->query('category', ''));
        $cefr = trim((string) $request->query('cefr_level', ''));
        $page = max(1, (int) $request->query('page', 1));
        $perPage = max(5, min(50, (int) $request->query('per_page', 12)));

        $query = ArenaRoom::with(['host'])
            ->withCount(['participants as online_count' => fn ($q) => $q->where('status', 'online')])
            ->whereIn('status', ['waiting', 'countdown', 'playing'])
            ->whereHas('participants', fn ($q) => $q->where('status', 'online'));

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('room_name', 'like', "%{$search}%")
                  ->orWhere('room_code', 'like', "%{$search}%");
            });
        }
        if ($category !== '' && $category !== 'all') {
            $query->where('category', $category);
        }
        if ($cefr !== '' && $cefr !== 'all') {
            $query->where('cefr_level', strtoupper($cefr));
        }

        $query->orderByRaw("CASE WHEN status = 'waiting' THEN 0 WHEN status = 'countdown' THEN 1 ELSE 2 END")
              ->orderByDesc('id');

        $total = (clone $query)->count();
        $totalPages = max(1, (int) ceil($total / $perPage));
        $page = min($page, $totalPages);

        $rooms = $query->forPage($page, $perPage)->get()->map(function ($r) {
            return [
                'id' => $r->id,
                'room_code' => $r->room_code,
                'room_name' => $r->room_name,
                'title' => $r->room_name,
                'host_user_id' => $r->host_user_id,
                'host_name' => $r->host?->name ?? 'Học viên OxVocab',
                'host_avatar' => $r->host?->avatar_url ?: ('https://api.dicebear.com/7.x/bottts/svg?seed=' . urlencode($r->host?->name ?? 'host')),
                'category' => $r->category,
                'cefr_level' => $r->cefr_level ?: 'ALL',
                'status' => $r->status,
                'is_private' => (bool) $r->is_private,
                'has_password' => (bool) $r->is_private,
                'max_players' => (int) $r->max_players,
                'participants_count' => (int) ($r->online_count ?? 0),
                'total_questions' => (int) $r->question_count,
                'time_per_question' => (int) $r->time_per_question,
                'xp_per_question' => (int) $r->xp_per_question,
                'created_at' => $r->created_at ? $r->created_at->diffForHumans() : '',
            ];
        })->values();

        return $this->noCacheJson([
            'status' => 'success',
            'data' => $rooms,
            'rooms' => $rooms,
            'banner_stats' => [
                'total_learners' => User::count(),
                'total_system_xp' => (int) User::sum('xp_points'),
                'open_rooms_count' => $total,
            ],
            'pagination' => [
                'page' => $page,
                'current_page' => $page,
                'per_page' => $perPage,
                'total' => $total,
                'total_pages' => $totalPages,
                'last_page' => $totalPages,
            ],
        ]);
    }

    /**
     * Create a new Arena Room & auto-join host
     * POST /api/arena/rooms
     */
    public function store(Request $request)
    {
        $this->closePhpSessionLock();

        $user = $this->resolveCurrentUser($request);
        if (!$user) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Bạn cần đăng nhập để mở phòng thi đấu.'], 401);
        }

        $validated = $request->validate([
            'room_name' => 'nullable|string|max:180',
            'title' => 'nullable|string|max:180',
            'category' => 'nullable|string|in:vocab_3000,curriculum,grammar,daily,arena_bank,custom',
            'topic_id' => 'nullable|integer',
            'selected_topic_id' => 'nullable|integer',
            'cefr_level' => 'nullable|string|max:10',
            'question_count' => 'nullable|integer|min:3|max:30',
            'questions_count' => 'nullable|integer|min:3|max:30',
            'time_per_question' => 'nullable|integer|min:5|max:120',
            'xp_per_question' => 'nullable|integer|min:5|max:100',
            'max_players' => 'nullable|integer|min:2|max:100',
            'is_private' => 'nullable|boolean',
            'password' => 'nullable|string|max:60',
            'lifetime' => 'nullable|string|in:30_mins,1_hour,24_hours,permanent',
        ]);

        $roomName = trim((string) ($validated['room_name'] ?? $validated['title'] ?? ''));
        if ($roomName === '') {
            $roomName = 'Phòng Đấu Trí của ' . $user->name;
        }

        do {
            $roomCode = 'OX' . strtoupper(Str::random(4));
        } while (ArenaRoom::where('room_code', $roomCode)->exists());

        $qCount = (int) ($validated['question_count'] ?? $validated['questions_count'] ?? 10);
        $rawPwd = trim((string) ($validated['password'] ?? ''));
        $isPrivate = !empty($validated['is_private']) || $rawPwd !== '';

        $expiresAt = now()->addHours(6);
        if (!empty($validated['lifetime'])) {
            $expiresAt = match ($validated['lifetime']) {
                '30_mins' => now()->addMinutes(30),
                '1_hour' => now()->addHour(),
                '24_hours' => now()->addHours(24),
                default => null,
            };
        }

        $room = DB::transaction(function () use ($validated, $user, $roomCode, $roomName, $qCount, $isPrivate, $rawPwd, $expiresAt) {
            $room = ArenaRoom::create([
                'room_code' => $roomCode,
                'room_name' => $roomName,
                'host_user_id' => $user->id,
                'category' => $validated['category'] ?? 'vocab_3000',
                'topic_id' => $validated['topic_id'] ?? $validated['selected_topic_id'] ?? null,
                'cefr_level' => !empty($validated['cefr_level']) ? strtoupper($validated['cefr_level']) : 'ALL',
                'question_count' => $qCount,
                'time_per_question' => (int) ($validated['time_per_question'] ?? 15),
                'xp_per_question' => (int) ($validated['xp_per_question'] ?? 15),
                'max_players' => (int) ($validated['max_players'] ?? 20),
                'is_private' => $isPrivate,
                'password_hash' => $rawPwd !== '' ? Hash::make($rawPwd) : null,
                'status' => 'waiting',
                'current_question_index' => 0,
                'expires_at' => $expiresAt,
            ]);

            $this->buildRoomQuestions($room);

            ArenaRoomParticipant::create([
                'room_id' => $room->id,
                'user_id' => $user->id,
                'is_ready' => true,
                'score' => 0,
                'correct_count' => 0,
                'wrong_count' => 0,
                'current_question_index' => 0,
                'avg_response_ms' => 0,
                'total_time_ms' => 0,
                'status' => 'online',
                'joined_at' => now(),
                'last_ping_at' => now(),
            ]);

            return $room;
        });

        return $this->noCacheJson([
            'status' => 'success',
            'message' => 'Đã tạo phòng thi đấu thành công!',
            'data' => $this->formatRoomState($room, $user),
        ], 201);
    }

    /**
     * Join room by code or ID and return complete participant list immediately
     * POST /api/arena/rooms/join or POST /api/arena/rooms/{id}/join
     */
    public function join(Request $request, $id = null)
    {
        $this->closePhpSessionLock();

        $user = $this->resolveCurrentUser($request);
        if (!$user) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Bạn cần đăng nhập để tham gia phòng thi đấu.'], 401);
        }

        $roomKey = $id ?: $request->input('room_code');
        if (!$roomKey) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Vui lòng nhập mã phòng hợp lệ.'], 422);
        }

        $room = $this->findRoomByIdOrCode($roomKey);
        $this->cleanupPresence($room);
        $room->refresh();

        if (Cache::get("arena_kick_{$room->id}_{$user->id}")) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Bạn đã bị mời khỏi phòng này bởi Chủ phòng.'], 403);
        }

        if (in_array($room->status, ['finished', 'closed'], true)) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Phòng thi đấu này đã kết thúc hoặc đã đóng.'], 400);
        }

        $existing = ArenaRoomParticipant::where('room_id', $room->id)->where('user_id', $user->id)->first();
        $isHost = (int) $room->host_user_id === (int) $user->id;

        if ($room->is_private && !$isHost && (!$existing || $existing->status === 'left')) {
            $pwd = trim((string) ($request->input('password') ?? $request->header('X-Room-Password') ?? ''));
            if ($room->password_hash && !Hash::check($pwd, $room->password_hash)) {
                return $this->noCacheJson(['status' => 'error', 'message' => 'Mật khẩu phòng không chính xác!'], 403);
            }
        }

        $onlineCount = ArenaRoomParticipant::where('room_id', $room->id)->where('status', 'online')->count();
        if ((!$existing || $existing->status === 'left') && $room->max_players > 0 && $onlineCount >= $room->max_players) {
            return $this->noCacheJson(['status' => 'error', 'message' => "Phòng đã đạt giới hạn {$room->max_players} người chơi."], 400);
        }

        DB::transaction(function () use ($room, $user, $isHost) {
            $part = ArenaRoomParticipant::firstOrNew([
                'room_id' => $room->id,
                'user_id' => $user->id,
            ]);

            if (!$part->exists || $part->status === 'left') {
                $part->is_ready = $isHost;
                $part->score = 0;
                $part->correct_count = 0;
                $part->wrong_count = 0;
                $part->current_question_index = 0;
                $part->avg_response_ms = 0;
                $part->total_time_ms = 0;
                $part->answered_orders_json = [];
                $part->xp_awarded = false;
                $part->joined_at = $part->joined_at ?? now();
            }

            $part->status = 'online';
            $part->last_ping_at = now();
            $part->save();
        });

        $room->refresh();
        return $this->noCacheJson([
            'status' => 'success',
            'message' => 'Đã vào phòng thi đấu!',
            'data' => $this->formatRoomState($room, $user),
        ]);
    }

    /**
     * Unified Heartbeat / Real-Time Room Sync Endpoint (called every 1.5s & on load)
     * GET /api/arena/rooms/{id} & POST /api/arena/rooms/{id}/sync
     */
    public function show(Request $request, $id)
    {
        return $this->syncRoom($request, $id);
    }

    public function syncRoom(Request $request, $id)
    {
        $this->closePhpSessionLock();

        $room = $this->findRoomByIdOrCode($id);
        $user = $this->resolveCurrentUser($request);
        $isHost = $user && ((int) $user->id === (int) $room->host_user_id || $user->isAdmin());
        $existingPart = $user
            ? ArenaRoomParticipant::where('room_id', $room->id)->where('user_id', $user->id)->first()
            : null;

        // Password gate for private rooms when user is not yet an active member
        if ($room->is_private && !$isHost && (!$existingPart || $existingPart->status === 'left')) {
            $pwd = trim((string) ($request->query('pwd') ?? $request->input('password') ?? $request->header('X-Room-Password') ?? ''));
            if ($room->password_hash && !Hash::check($pwd, $room->password_hash)) {
                $onlineCount = ArenaRoomParticipant::where('room_id', $room->id)->where('status', 'online')->count();
                return $this->noCacheJson([
                    'status' => 'locked',
                    'message' => 'Phòng này yêu cầu mật khẩu.',
                    'data' => [
                        'id' => $room->id,
                        'room_code' => $room->room_code,
                        'room_name' => $room->room_name,
                        'title' => $room->room_name,
                        'has_password' => true,
                        'is_private' => true,
                        'requires_password' => true,
                        'host_name' => $room->host?->name ?? 'Chủ phòng',
                        'participants_count' => $onlineCount,
                        'participants' => [],
                        'questions' => [],
                    ],
                ]);
            }
        }

        // Update viewer heartbeat or auto-join on explicit flag / open waiting room entry
        if ($user) {
            $kicked = (bool) Cache::get("arena_kick_{$room->id}_{$user->id}");
            if ($kicked && !$isHost) {
                return $this->noCacheJson([
                    'status' => 'kicked',
                    'message' => 'Bạn đã bị mời khỏi phòng thi đấu này.',
                    'data' => ['kicked' => true],
                ], 403);
            }

            if ($existingPart && $existingPart->status !== 'left') {
                $existingPart->last_ping_at = now();
                $existingPart->save();
            } elseif ($request->boolean('auto_join') && in_array($room->status, ['waiting', 'countdown'], true)) {
                $onlineCount = ArenaRoomParticipant::where('room_id', $room->id)->where('status', 'online')->count();
                if ($room->max_players <= 0 || $onlineCount < $room->max_players) {
                    $part = ArenaRoomParticipant::firstOrNew([
                        'room_id' => $room->id,
                        'user_id' => $user->id,
                    ]);
                    $part->is_ready = $isHost;
                    $part->score = 0;
                    $part->correct_count = 0;
                    $part->wrong_count = 0;
                    $part->current_question_index = 0;
                    $part->avg_response_ms = 0;
                    $part->total_time_ms = 0;
                    $part->answered_orders_json = [];
                    $part->xp_awarded = false;
                    $part->status = 'online';
                    $part->joined_at = $part->joined_at ?? now();
                    $part->last_ping_at = now();
                    $part->save();
                }
            }
        }

        $this->cleanupPresence($room);
        $room->refresh();

        return $this->noCacheJson([
            'status' => 'success',
            'data' => $this->formatRoomState($room, $user),
        ]);
    }

    /**
     * Leave Room cleanly (supports Axios POST and navigator.sendBeacon)
     * POST /api/arena/rooms/{id}/leave
     */
    public function leave(Request $request, $id)
    {
        $this->closePhpSessionLock();

        $user = $this->resolveCurrentUser($request);
        if (!$user) {
            return $this->noCacheJson(['status' => 'success']);
        }

        $room = $this->findRoomByIdOrCode($id);
        ArenaRoomParticipant::where('room_id', $room->id)
            ->where('user_id', $user->id)
            ->update(['status' => 'left', 'is_ready' => false]);

        $this->cleanupPresence($room);
        $room->refresh();

        return $this->noCacheJson([
            'status' => 'success',
            'message' => 'Đã rời phòng.',
            'data' => $this->formatRoomState($room, $user),
        ]);
    }

    /**
     * Toggle Ready State in Lobby
     * POST /api/arena/rooms/{id}/toggle-ready
     */
    public function toggleReady(Request $request, $id)
    {
        $this->closePhpSessionLock();

        $user = $this->resolveCurrentUser($request);
        if (!$user) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Unauthorized'], 401);
        }

        $room = $this->findRoomByIdOrCode($id);
        $part = ArenaRoomParticipant::where('room_id', $room->id)
            ->where('user_id', $user->id)
            ->firstOrFail();

        $part->is_ready = $request->has('is_ready') ? $request->boolean('is_ready') : !$part->is_ready;
        $part->status = 'online';
        $part->last_ping_at = now();
        $part->save();

        $this->cleanupPresence($room);
        return $this->noCacheJson([
            'status' => 'success',
            'data' => $this->formatRoomState($room->fresh(), $user),
        ]);
    }

    /**
     * Host Updates Room Settings While in Waiting Lobby
     * PUT /api/arena/rooms/{id}/settings
     */
    public function updateSettings(Request $request, $id)
    {
        $this->closePhpSessionLock();

        $user = $this->resolveCurrentUser($request);
        if (!$user) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Unauthorized'], 401);
        }

        $room = $this->findRoomByIdOrCode($id);
        if ((int) $user->id !== (int) $room->host_user_id && !$user->isAdmin()) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Chỉ Chủ phòng mới có quyền chỉnh sửa cấu hình phòng.'], 403);
        }

        if ($room->status !== 'waiting') {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Chỉ có thể sửa cài đặt khi phòng đang ở trạng thái chờ.'], 422);
        }

        $validated = $request->validate([
            'room_name' => 'nullable|string|max:180',
            'title' => 'nullable|string|max:180',
            'category' => 'nullable|string|in:vocab_3000,curriculum,grammar,daily,arena_bank,custom',
            'topic_id' => 'nullable|integer',
            'cefr_level' => 'nullable|string|max:10',
            'question_count' => 'nullable|integer|min:3|max:30',
            'time_per_question' => 'nullable|integer|min:5|max:120',
            'xp_per_question' => 'nullable|integer|min:5|max:100',
            'max_players' => 'nullable|integer|min:2|max:100',
            'is_private' => 'nullable|boolean',
            'password' => 'nullable|string|max:60',
        ]);

        $needsRebuild = false;

        DB::transaction(function () use ($room, $validated, &$needsRebuild) {
            $newName = trim((string) ($validated['room_name'] ?? $validated['title'] ?? ''));
            if ($newName !== '') {
                $room->room_name = $newName;
            }

            if (isset($validated['category']) && $validated['category'] !== $room->category) {
                $room->category = $validated['category'];
                $needsRebuild = true;
            }
            if (array_key_exists('topic_id', $validated) && $validated['topic_id'] != $room->topic_id) {
                $room->topic_id = $validated['topic_id'] ?: null;
                $needsRebuild = true;
            }
            if (isset($validated['cefr_level'])) {
                $lvl = strtoupper(trim($validated['cefr_level'])) ?: 'ALL';
                if ($lvl !== $room->cefr_level) {
                    $room->cefr_level = $lvl;
                    $needsRebuild = true;
                }
            }
            if (isset($validated['question_count']) && (int) $validated['question_count'] !== (int) $room->question_count) {
                $room->question_count = (int) $validated['question_count'];
                $needsRebuild = true;
            }
            if (isset($validated['time_per_question'])) {
                $room->time_per_question = (int) $validated['time_per_question'];
            }
            if (isset($validated['xp_per_question'])) {
                $room->xp_per_question = (int) $validated['xp_per_question'];
            }
            if (isset($validated['max_players'])) {
                $room->max_players = (int) $validated['max_players'];
            }
            if (array_key_exists('is_private', $validated)) {
                $room->is_private = (bool) $validated['is_private'];
                if (!$room->is_private) {
                    $room->password_hash = null;
                }
            }
            if (array_key_exists('password', $validated)) {
                $rawPwd = trim((string) ($validated['password'] ?? ''));
                if ($rawPwd !== '') {
                    $room->is_private = true;
                    $room->password_hash = Hash::make($rawPwd);
                } elseif (isset($validated['is_private']) && !$validated['is_private']) {
                    $room->password_hash = null;
                }
            }

            $room->save();

            if ($needsRebuild) {
                $this->buildRoomQuestions($room);
            }
        });

        return $this->noCacheJson([
            'status' => 'success',
            'message' => 'Đã cập nhật cấu hình phòng thi đấu!',
            'data' => $this->formatRoomState($room->fresh(), $user),
        ]);
    }

    /**
     * Host Transfers Host Role to Another Online Participant
     * POST /api/arena/rooms/{id}/transfer-host
     */
    public function transferHost(Request $request, $id)
    {
        $this->closePhpSessionLock();

        $user = $this->resolveCurrentUser($request);
        $room = $this->findRoomByIdOrCode($id);
        if (!$user || ((int) $user->id !== (int) $room->host_user_id && !$user->isAdmin())) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Chỉ Chủ phòng mới có quyền chuyển quyền chủ phòng.'], 403);
        }

        $targetId = (int) $request->validate(['user_id' => 'required|integer'])['user_id'];
        $targetPart = ArenaRoomParticipant::where('room_id', $room->id)
            ->where('user_id', $targetId)
            ->where('status', 'online')
            ->first();

        if (!$targetPart) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Người chơi không còn trực tuyến trong phòng.'], 404);
        }

        $room->host_user_id = $targetId;
        $room->save();
        $targetPart->is_ready = true;
        $targetPart->save();

        return $this->noCacheJson([
            'status' => 'success',
            'message' => 'Đã chuyển quyền Chủ phòng thành công!',
            'data' => $this->formatRoomState($room->fresh(), $user),
        ]);
    }

    /**
     * Host Kicks a Player
     * POST /api/arena/rooms/{id}/kick
     */
    public function kickPlayer(Request $request, $id)
    {
        $this->closePhpSessionLock();

        $user = $this->resolveCurrentUser($request);
        $room = $this->findRoomByIdOrCode($id);
        if (!$user || ((int) $user->id !== (int) $room->host_user_id && !$user->isAdmin())) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Chỉ Chủ phòng mới có quyền mời người chơi ra ngoài.'], 403);
        }

        $targetId = (int) $request->validate(['user_id' => 'required|integer'])['user_id'];
        if ($targetId === (int) $user->id) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Không thể tự mời chính mình.'], 422);
        }

        ArenaRoomParticipant::where('room_id', $room->id)
            ->where('user_id', $targetId)
            ->update(['status' => 'left', 'is_ready' => false]);

        Cache::put("arena_kick_{$room->id}_{$targetId}", true, now()->addMinutes(10));
        $this->cleanupPresence($room);

        return $this->noCacheJson([
            'status' => 'success',
            'message' => 'Đã mời người chơi rời phòng.',
            'data' => $this->formatRoomState($room->fresh(), $user),
        ]);
    }

    /**
     * Send Lobby Chat Message
     * POST /api/arena/rooms/{id}/chat
     */
    public function sendChat(Request $request, $id)
    {
        $this->closePhpSessionLock();

        $user = $this->resolveCurrentUser($request);
        if (!$user) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Bạn cần đăng nhập để chat trong phòng.'], 401);
        }

        $validated = $request->validate([
            'message' => 'required|string|max:400',
        ]);

        $room = $this->findRoomByIdOrCode($id);
        ArenaRoomMessage::create([
            'room_id' => $room->id,
            'user_id' => $user->id,
            'message' => trim($validated['message']),
        ]);

        return $this->noCacheJson([
            'status' => 'success',
            'data' => $this->formatRoomState($room->fresh(), $user),
        ]);
    }

    /**
     * Host Starts Match (Countdown -> Playing)
     * POST /api/arena/rooms/{id}/start
     */
    public function start(Request $request, $id)
    {
        $this->closePhpSessionLock();

        $user = $this->resolveCurrentUser($request);
        $room = $this->findRoomByIdOrCode($id);

        if (!$user || ((int) $user->id !== (int) $room->host_user_id && !$user->isAdmin())) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Chỉ Chủ phòng mới có quyền bắt đầu trận đấu!'], 403);
        }

        DB::transaction(function () use ($room, $request) {
            if ($room->questions()->count() === 0 || $request->boolean('rematch')) {
                $this->buildRoomQuestions($room);
            }

            ArenaRoomParticipant::where('room_id', $room->id)
                ->whereIn('status', ['online', 'finished'])
                ->update([
                    'score' => 0,
                    'correct_count' => 0,
                    'wrong_count' => 0,
                    'current_question_index' => 0,
                    'avg_response_ms' => 0,
                    'total_time_ms' => 0,
                    'answered_orders_json' => json_encode([]),
                    'xp_awarded' => false,
                    'status' => 'online',
                    'last_ping_at' => now(),
                ]);

            $immediate = $request->boolean('immediate');
            $room->status = $immediate ? 'playing' : 'countdown';
            $room->current_question_index = 0;
            $room->countdown_ends_at = $immediate ? now() : now()->addSeconds(3);
            $room->started_at = $immediate ? now() : now()->addSeconds(3);
            $room->finished_at = null;
            $room->save();
        });

        return $this->noCacheJson([
            'status' => 'success',
            'message' => 'Trận đấu đã bắt đầu!',
            'data' => $this->formatRoomState($room->fresh(), $user),
        ]);
    }

    /**
     * Submit Server-Graded Answer + Live Speed Bonus + End-Match XP Rewards
     * POST /api/arena/rooms/{id}/answer
     */
    public function submitAnswer(Request $request, $id)
    {
        $this->closePhpSessionLock();

        $validated = $request->validate([
            'question_order' => 'nullable|integer|min:1',
            'question_index' => 'nullable|integer|min:0',
            'selected_option' => 'nullable|string',
            'user_answer' => 'nullable|string',
            'time_taken_ms' => 'nullable|integer|min:0',
            'time_taken_seconds' => 'nullable|numeric|min:0',
        ]);

        $user = $this->resolveCurrentUser($request);
        if (!$user) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Unauthorized'], 401);
        }

        $room = $this->findRoomByIdOrCode($id);
        $questionOrder = (int) ($validated['question_order'] ?? (isset($validated['question_index']) ? $validated['question_index'] + 1 : 1));

        $question = ArenaRoomQuestion::where('room_id', $room->id)
            ->where('question_order', $questionOrder)
            ->first();

        if (!$question) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Không tìm thấy câu hỏi tương ứng.'], 404);
        }

        $userAnswer = trim((string) ($validated['selected_option'] ?? $validated['user_answer'] ?? ''));
        $timeTakenMs = (int) ($validated['time_taken_ms'] ?? round(((float) ($validated['time_taken_seconds'] ?? 5)) * 1000));
        $timeTakenMs = max(200, min(120000, $timeTakenMs));

        $isCorrect = $userAnswer !== '' && mb_strtolower($userAnswer, 'UTF-8') === mb_strtolower(trim($question->correct_answer), 'UTF-8');

        $earnedPoints = 0;
        if ($isCorrect) {
            $basePoints = $room->xp_per_question ?: 15;
            $maxTimeMs = max(1000, ($room->time_per_question ?: 15) * 1000);
            $timeRatio = max(0, min(1, 1 - ($timeTakenMs / $maxTimeMs)));
            $speedBonus = (int) round($timeRatio * 15);
            $earnedPoints = $basePoints + $speedBonus;
        }

        $payload = is_array($question->question_payload_json) ? $question->question_payload_json : [];

        DB::transaction(function () use ($room, $user, $questionOrder, $isCorrect, $earnedPoints, $timeTakenMs) {
            $participant = ArenaRoomParticipant::where('room_id', $room->id)
                ->where('user_id', $user->id)
                ->lockForUpdate()
                ->first();

            if (!$participant) {
                $participant = ArenaRoomParticipant::create([
                    'room_id' => $room->id,
                    'user_id' => $user->id,
                    'status' => 'online',
                    'joined_at' => now(),
                    'last_ping_at' => now(),
                ]);
            }

            $answeredOrders = is_array($participant->answered_orders_json) ? $participant->answered_orders_json : [];
            if (!in_array($questionOrder, $answeredOrders, true)) {
                $answeredOrders[] = $questionOrder;
                $participant->answered_orders_json = $answeredOrders;

                if ($isCorrect) {
                    $participant->score += $earnedPoints;
                    $participant->correct_count += 1;
                } else {
                    $participant->wrong_count += 1;
                }

                $participant->total_time_ms += $timeTakenMs;
                $answeredCount = max(1, count($answeredOrders));
                $participant->avg_response_ms = (int) round($participant->total_time_ms / $answeredCount);
                $participant->current_question_index = max($participant->current_question_index, $questionOrder);

                if ($participant->current_question_index >= $room->question_count) {
                    $participant->status = 'finished';
                } else {
                    $participant->status = 'online';
                }
            }

            $participant->last_ping_at = now();
            $participant->save();

            // Check if all active online/finished players finished OR if current user finished and no other online player remains
            $stillPlaying = ArenaRoomParticipant::where('room_id', $room->id)
                ->where('status', 'online')
                ->where('current_question_index', '<', $room->question_count)
                ->count();

            if ($stillPlaying === 0 && $room->status !== 'finished') {
                $room->status = 'finished';
                $room->finished_at = now();
                $room->save();
            }

            // Award XP to newly finished participants who haven't been rewarded yet
            $finishedToReward = ArenaRoomParticipant::with('user')
                ->where('room_id', $room->id)
                ->where('status', 'finished')
                ->where('xp_awarded', false)
                ->orderByDesc('score')
                ->orderBy('avg_response_ms')
                ->get();

            foreach ($finishedToReward as $idx => $fp) {
                if (!$fp->user) {
                    continue;
                }
                $isTopWinner = $idx === 0 && $fp->score > 0;
                $xpGain = max(10, (int) $fp->score + ($isTopWinner ? 30 : 0));
                ActivityTrackerService::record($fp->user, $isTopWinner ? 'arena_win' : 'arena_play', $xpGain, [
                    'arena_matches' => 1,
                    'quizzes_completed' => 1,
                    'words_learned' => (int) $fp->correct_count,
                    'study_minutes' => 3,
                    'reference_id' => 'arena_' . $room->room_code,
                    'description' => ($isTopWinner ? 'Quán quân Đấu trường: ' : 'Tham gia Đấu trường: ') . $room->room_name,
                ]);

                $totalArenaPlayers = ArenaRoomParticipant::where('room_id', $room->id)->count();
                $arenaTotalQ = max(1, (int) $room->question_count);
                $arenaAcc = round(((int) $fp->correct_count / $arenaTotalQ) * 100, 1);
                $arenaQuestionsDetail = ArenaQuestion::where('room_id', $room->id)
                    ->orderBy('question_order')
                    ->get()
                    ->map(function ($aq) {
                        $pl = is_array($aq->payload_json) ? $aq->payload_json : [];
                        return [
                            'question' => $pl['prompt'] ?? $pl['question'] ?? '',
                            'options' => $pl['options'] ?? [],
                            'correct_answer' => $aq->correct_answer,
                            'explanation' => $pl['explanation'] ?? '',
                        ];
                    })->values()->all();

                \App\Services\LearningHistoryService::record($fp->user, [
                    'module_type' => 'arena',
                    'sub_type' => 'arena_match',
                    'reference_id' => 'arena_' . $room->room_code,
                    'title' => 'Đấu trường: ' . $room->room_name,
                    'subtitle' => "Phòng #{$room->room_code} • Hạng #" . ($idx + 1) . "/{$totalArenaPlayers} • {$fp->score} điểm",
                    'status' => $isTopWinner ? 'passed' : 'completed',
                    'score' => (float) $fp->score,
                    'max_score' => (float) max($fp->score, $arenaTotalQ * max(10, (int) $room->xp_per_question)),
                    'correct_count' => (int) $fp->correct_count,
                    'total_items' => $arenaTotalQ,
                    'accuracy_percent' => $arenaAcc,
                    'duration_seconds' => max(10, (int) round(((int) $fp->total_time_ms) / 1000)),
                    'xp_earned' => $xpGain,
                    'detail_payload' => [
                        'room_code' => $room->room_code,
                        'room_name' => $room->room_name,
                        'rank' => $idx + 1,
                        'total_players' => $totalArenaPlayers,
                        'avg_response_ms' => (int) $fp->avg_response_ms,
                        'correct_count' => (int) $fp->correct_count,
                        'wrong_count' => (int) $fp->wrong_count,
                        'questions' => $arenaQuestionsDetail,
                    ],
                    'action_url' => '/arena',
                    'award_xp' => false,
                    'notification_category' => 'arena',
                    'notification_title' => $isTopWinner
                        ? "🏆 Quán quân Đấu trường #{$room->room_code} (+{$xpGain} XP)"
                        : "Hoàn thành Đấu trường #{$room->room_code} (+{$xpGain} XP)",
                ]);

                $fp->xp_awarded = true;
                $fp->save();
            }
        });

        $room->refresh();
        $participant = ArenaRoomParticipant::where('room_id', $room->id)->where('user_id', $user->id)->first();

        return $this->noCacheJson([
            'status' => 'success',
            'data' => [
                'is_correct' => $isCorrect,
                'correct_answer' => $question->correct_answer,
                'explanation' => $payload['explanation'] ?? '',
                'earned_points' => $earnedPoints,
                'total_score' => (int) ($participant?->score ?? 0),
                'room_state' => $this->formatRoomState($room, $user),
            ],
        ]);
    }

    /**
     * Admin: Paginated Live Arena Rooms Overview
     */
    public function adminIndex(Request $request)
    {
        $this->closePhpSessionLock();
        $this->cleanupPresence();

        $user = $this->resolveCurrentUser($request);
        if (!$user || (!$user->isAdmin() && !$user->hasPermission('manage_arena'))) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Bạn không có quyền quản lý đấu trường.'], 403);
        }

        $page = max(1, (int) $request->query('page', 1));
        $perPage = max(5, min(100, (int) $request->query('per_page', 15)));
        $status = trim((string) $request->query('status', ''));

        $query = ArenaRoom::with(['host'])
            ->withCount(['participants as participants_count' => fn ($q) => $q->whereIn('status', ['online', 'finished'])])
            ->orderByDesc('id');

        if ($status !== '' && $status !== 'all') {
            $query->where('status', $status);
        }

        $total = (clone $query)->count();
        $totalPages = max(1, (int) ceil($total / $perPage));
        $page = min($page, $totalPages);

        $rooms = $query->forPage($page, $perPage)->get()->map(function ($r) {
            return [
                'id' => $r->id,
                'room_code' => $r->room_code,
                'room_name' => $r->room_name,
                'title' => $r->room_name,
                'category' => $r->category,
                'cefr_level' => $r->cefr_level,
                'status' => $r->status,
                'host_name' => $r->host?->name ?? 'Hệ thống',
                'host_email' => $r->host?->email ?? '',
                'participants_count' => (int) $r->participants_count,
                'max_players' => (int) $r->max_players,
                'time_per_question' => (int) $r->time_per_question,
                'xp_per_question' => (int) $r->xp_per_question,
                'total_questions' => (int) $r->question_count,
                'has_password' => (bool) $r->is_private,
                'expires_at' => $r->expires_at ? $r->expires_at->toDateTimeString() : 'Không giới hạn',
                'created_at' => $r->created_at ? $r->created_at->toDateTimeString() : '',
            ];
        })->values();

        return $this->noCacheJson([
            'status' => 'success',
            'data' => $rooms,
            'pagination' => [
                'page' => $page,
                'current_page' => $page,
                'per_page' => $perPage,
                'total' => $total,
                'total_pages' => $totalPages,
                'last_page' => $totalPages,
            ],
        ]);
    }

    public function closeRoom(Request $request, $id)
    {
        $this->closePhpSessionLock();

        $user = $this->resolveCurrentUser($request);
        if (!$user || (!$user->isAdmin() && !$user->hasPermission('manage_arena'))) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Bạn không có quyền đóng phòng này.'], 403);
        }

        $room = $this->findRoomByIdOrCode($id);
        $room->status = 'closed';
        $room->finished_at = now();
        $room->save();

        ArenaRoomParticipant::where('room_id', $room->id)
            ->where('status', 'online')
            ->update(['status' => 'left']);

        return $this->noCacheJson([
            'status' => 'success',
            'message' => 'Đã cưỡng chế đóng phòng thi đấu thành công.',
        ]);
    }

    public function destroy(Request $request, $id)
    {
        $this->closePhpSessionLock();

        $user = $this->resolveCurrentUser($request);
        if (!$user || (!$user->isAdmin() && !$user->hasPermission('manage_arena'))) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Bạn không có quyền xóa phòng này.'], 403);
        }

        $room = $this->findRoomByIdOrCode($id);
        $room->delete();

        return $this->noCacheJson([
            'status' => 'success',
            'message' => 'Đã xóa phòng thi đấu thành công.',
        ]);
    }

    /**
     * Admin: Arena Custom Question Bank CRUD
     */
    public function adminGetQuestions(Request $request)
    {
        $user = $this->resolveCurrentUser($request);
        if (!$user || (!$user->isAdmin() && !$user->hasPermission('manage_arena'))) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Unauthorized'], 403);
        }

        return $this->noCacheJson([
            'status' => 'success',
            'data' => AppSetting::getJson('arena_custom_questions', []),
        ]);
    }

    public function adminSaveQuestion(Request $request)
    {
        $user = $this->resolveCurrentUser($request);
        if (!$user || (!$user->isAdmin() && !$user->hasPermission('manage_arena'))) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Unauthorized'], 403);
        }

        $validated = $request->validate([
            'id' => 'nullable|integer',
            'prompt' => 'required|string|max:500',
            'options' => 'required|array|min:2|max:4',
            'correct_answer' => 'required|string|max:255',
            'explanation' => 'nullable|string|max:500',
        ]);

        $bank = AppSetting::getJson('arena_custom_questions', []);
        $id = $validated['id'] ?: (int) (time() . rand(10, 99));
        $bank = array_values(array_filter($bank, fn ($q) => (int) ($q['id'] ?? 0) !== (int) $id));
        array_unshift($bank, [
            'id' => $id,
            'prompt' => trim($validated['prompt']),
            'options' => array_values($validated['options']),
            'correct_answer' => trim($validated['correct_answer']),
            'explanation' => trim((string) ($validated['explanation'] ?? '')),
        ]);
        AppSetting::setJson('arena_custom_questions', $bank);

        return $this->noCacheJson([
            'status' => 'success',
            'message' => 'Đã lưu câu hỏi vào ngân hàng Đấu trường!',
            'data' => $bank,
        ]);
    }

    public function adminDeleteQuestion(Request $request, int $id)
    {
        $user = $this->resolveCurrentUser($request);
        if (!$user || (!$user->isAdmin() && !$user->hasPermission('manage_arena'))) {
            return $this->noCacheJson(['status' => 'error', 'message' => 'Unauthorized'], 403);
        }

        $bank = AppSetting::getJson('arena_custom_questions', []);
        $bank = array_values(array_filter($bank, fn ($q) => (int) ($q['id'] ?? 0) !== $id));
        AppSetting::setJson('arena_custom_questions', $bank);

        return $this->noCacheJson([
            'status' => 'success',
            'message' => 'Đã xóa câu hỏi khỏi ngân hàng Đấu trường!',
        ]);
    }
}
