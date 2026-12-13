<?php

namespace App\Services;

use App\Models\ArenaRoomParticipant;
use App\Models\CurriculumTerm;
use App\Models\CurriculumTopic;
use App\Models\CurriculumUserProgress;
use App\Models\Grammar;
use App\Models\IpaSound;
use App\Models\LearningHistory;
use App\Models\PhrasalVerb;
use App\Models\User;
use App\Models\UserDailyActivity;
use App\Models\UserGrammarProgress;
use App\Models\UserListeningProgress;
use App\Models\UserPhraseProgress;
use App\Models\UserVocabularyProgress;
use App\Models\UserWritingProgress;
use App\Models\Vocabulary;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class ProfileProgressService
{
    /**
     * Build comprehensive, 100% MySQL-backed progress bars, rank, streak flame,
     * achievements & recent activity for both self-profile and public-profile views.
     */
    public static function buildForUser(User $user, bool $isPublic = false): array
    {
        $userId = (int) $user->id;
        $nowTz = Carbon::now(ActivityTrackerService::TZ);
        $todayStr = $nowTz->toDateString();

        $xpPoints = (int) ($user->xp_points ?? 0);
        $streakDays = (int) ($user->streak_days ?? 0);
        $longestStreak = max($streakDays, (int) ($user->longest_streak ?? 0));
        $lastCheckinDate = $user->last_checkin_date
            ? Carbon::parse($user->last_checkin_date)->toDateString()
            : null;
        $lastStudyDate = $user->last_study_date
            ? Carbon::parse($user->last_study_date)->toDateString()
            : null;
        $checkedInToday = ($lastCheckinDate === $todayStr);

        $rankInfo = RankService::calculate($xpPoints);
        $streakFlame = RankService::streakFlameInfo($streakDays);

        // Today's activity & daily goal
        $todayActivity = UserDailyActivity::where('user_id', $userId)
            ->whereDate('activity_date', $todayStr)
            ->first();
        $todayXp = (int) ($todayActivity->xp_earned ?? 0);
        $dailyXpGoal = max(50, ((int) ($user->words_per_day ?? 20)) * 5);
        $dailyGoalPercent = min(100, (int) round(($todayXp / $dailyXpGoal) * 100));

        // 1. Curriculum 25 Topics progress
        $curriculumTotalTerms = max(1, (int) CurriculumTerm::count());
        $curriculumTotalTopics = max(1, (int) CurriculumTopic::count());
        $curriculumMastered = (int) CurriculumUserProgress::where('user_id', $userId)
            ->whereIn('status', ['remembered', 'mastered'])
            ->count();
        $curriculumTopicsTouched = (int) CurriculumUserProgress::where('user_id', $userId)
            ->whereIn('status', ['remembered', 'mastered'])
            ->join('curriculum_terms', 'curriculum_terms.id', '=', 'curriculum_user_progress.term_id')
            ->distinct('curriculum_terms.topic_id')
            ->count('curriculum_terms.topic_id');
        $curriculumPct = min(100, (int) round(($curriculumMastered / $curriculumTotalTerms) * 100));

        // 2. Daily Study / Oxford 3000 progress
        $totalVocabs = max(1, (int) Vocabulary::count());
        $masteredVocabs = (int) UserVocabularyProgress::where('user_id', $userId)
            ->where('status', 'mastered')
            ->count();
        $learningVocabs = (int) UserVocabularyProgress::where('user_id', $userId)
            ->where('status', 'learning')
            ->count();
        $dailyVocabPct = min(100, (int) round(($masteredVocabs / $totalVocabs) * 100));

        // 3. CEFR Breakdown (A1..C2)
        $cefrLevels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
        $cefrTotals = Vocabulary::selectRaw('UPPER(cefr_level) as lvl, COUNT(*) as cnt')
            ->groupBy(DB::raw('UPPER(cefr_level)'))
            ->pluck('cnt', 'lvl')
            ->toArray();
        $cefrMasteredMap = UserVocabularyProgress::where('user_vocabulary_progress.user_id', $userId)
            ->where('user_vocabulary_progress.status', 'mastered')
            ->join('vocabularies', 'vocabularies.id', '=', 'user_vocabulary_progress.vocabulary_id')
            ->selectRaw('UPPER(vocabularies.cefr_level) as lvl, COUNT(*) as cnt')
            ->groupBy(DB::raw('UPPER(vocabularies.cefr_level)'))
            ->pluck('cnt', 'lvl')
            ->toArray();

        $cefrProgress = [];
        foreach ($cefrLevels as $lvl) {
            $tot = (int) ($cefrTotals[$lvl] ?? 0);
            $done = (int) ($cefrMasteredMap[$lvl] ?? 0);
            $cefrProgress[] = [
                'level' => $lvl,
                'completed' => $done,
                'total' => $tot,
                'percent' => $tot > 0 ? min(100, (int) round(($done / $tot) * 100)) : 0,
            ];
        }

        // 4. Grammar CEFR progress
        $totalGrammars = max(1, (int) Grammar::count());
        $completedGrammars = (int) UserGrammarProgress::where('user_id', $userId)
            ->where('is_completed', true)
            ->count();
        $grammarPct = min(100, (int) round(($completedGrammars / $totalGrammars) * 100));

        // 5. Phrasal Verbs, IPA, Dictation, Writing, Quiz, Arena
        $totalPhrasals = Schema::hasTable('phrasal_verbs') ? max(1, (int) PhrasalVerb::count()) : 100;
        $masteredPhrasals = Schema::hasTable('user_phrase_progress')
            ? (int) UserPhraseProgress::where('user_id', $userId)->whereIn('status', ['mastered', 'remembered'])->count()
            : 0;
        $totalIpa = Schema::hasTable('ipa_sounds') ? max(1, (int) IpaSound::count()) : 44;

        $dictationHist = Schema::hasTable('learning_histories')
            ? (int) LearningHistory::where('user_id', $userId)->where('module_type', 'dictation')->count()
            : 0;
        $dictationTable = Schema::hasTable('user_listening_progress')
            ? (int) UserListeningProgress::where('user_id', $userId)->count()
            : 0;
        $dictationDone = max($dictationHist, $dictationTable);

        $writingHist = Schema::hasTable('learning_histories')
            ? (int) LearningHistory::where('user_id', $userId)->where('module_type', 'writing')->count()
            : 0;
        $writingTable = Schema::hasTable('user_writing_progress')
            ? (int) UserWritingProgress::where('user_id', $userId)->count()
            : 0;
        $writingDone = max($writingHist, $writingTable);
        $quizDone = Schema::hasTable('learning_histories')
            ? (int) LearningHistory::where('user_id', $userId)->whereIn('module_type', ['quiz', 'grammar'])->count()
            : 0;
        $avgAccuracy = Schema::hasTable('learning_histories')
            ? round((float) LearningHistory::where('user_id', $userId)->where('total_items', '>', 0)->avg('accuracy_percent'), 1)
            : 0.0;

        $arenaMatches = (int) ArenaRoomParticipant::where('user_id', $userId)->count();
        $arenaScore = (int) ArenaRoomParticipant::where('user_id', $userId)->sum('score');
        $arenaCorrect = (int) ArenaRoomParticipant::where('user_id', $userId)->sum('correct_count');
        $arenaWrong = (int) ArenaRoomParticipant::where('user_id', $userId)->sum('wrong_count');
        $arenaAccuracy = ($arenaCorrect + $arenaWrong) > 0
            ? round(($arenaCorrect / ($arenaCorrect + $arenaWrong)) * 100, 1)
            : 0.0;

        // Count arena wins (highest score in finished rooms)
        $arenaWins = 0;
        if ($arenaMatches > 0) {
            $roomIds = ArenaRoomParticipant::where('user_id', $userId)->pluck('room_id');
            foreach ($roomIds as $rid) {
                $top = ArenaRoomParticipant::where('room_id', $rid)->orderByDesc('score')->first();
                if ($top && (int) $top->user_id === $userId && (int) $top->score > 0) {
                    $arenaWins++;
                }
            }
        }

        // 6. Recent 7-day & 30-day activity summary + chart
        $start7 = $nowTz->copy()->subDays(6)->toDateString();
        $start30 = $nowTz->copy()->subDays(29)->toDateString();
        $rows30 = UserDailyActivity::where('user_id', $userId)
            ->whereBetween('activity_date', [$start30, $todayStr])
            ->get()
            ->keyBy(fn ($r) => Carbon::parse($r->activity_date)->toDateString());

        $chart7 = [];
        $xp7d = 0;
        $words7d = 0;
        for ($i = 6; $i >= 0; $i--) {
            $d = $nowTz->copy()->subDays($i);
            $ds = $d->toDateString();
            $row = $rows30->get($ds);
            $dxp = (int) ($row->xp_earned ?? 0);
            $dw = (int) ($row->words_learned ?? 0);
            $xp7d += $dxp;
            $words7d += $dw;
            $chart7[] = [
                'date' => $ds,
                'label' => $d->format('d/m'),
                'weekday' => ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][$d->dayOfWeek],
                'xp' => $dxp,
                'words' => $dw,
                'quizzes' => (int) ($row->quizzes_completed ?? 0),
                'arena' => (int) ($row->arena_matches ?? 0),
            ];
        }

        $xp30d = (int) $rows30->sum('xp_earned');
        $activeDays30d = $rows30->filter(fn ($r) => ($r->xp_earned + $r->words_learned + $r->quizzes_completed) > 0)->count();

        // 7. Recent 365-day heatmap (only last 120 days compact + summary for mobile speed, full for web)
        $startYear = $nowTz->copy()->subDays(364)->toDateString();
        $heatmapRows = UserDailyActivity::where('user_id', $userId)
            ->whereBetween('activity_date', [$startYear, $todayStr])
            ->orderBy('activity_date')
            ->get(['activity_date', 'xp_earned', 'words_learned', 'quizzes_completed'])
            ->map(fn ($r) => [
                'date' => Carbon::parse($r->activity_date)->toDateString(),
                'xp' => (int) $r->xp_earned,
                'words' => (int) $r->words_learned,
                'level' => $r->xp_earned >= 200 ? 4 : ($r->xp_earned >= 100 ? 3 : ($r->xp_earned >= 30 ? 2 : ($r->xp_earned > 0 ? 1 : 0))),
            ])
            ->values();

        // 8. Achievements badges
        $achievements = [];
        if ($streakDays >= 1) $achievements[] = ['key' => 'streak_1', 'title' => 'Thắp Lửa Học Tập', 'desc' => "Chuỗi {$streakDays} ngày liên tiếp", 'icon' => 'flame', 'color' => '#F97316'];
        if ($streakDays >= 7) $achievements[] = ['key' => 'streak_7', 'title' => 'Chiến Binh 7 Ngày', 'desc' => 'Duy trì streak 7+ ngày', 'icon' => 'bonfire', 'color' => '#EF4444'];
        if ($streakDays >= 30) $achievements[] = ['key' => 'streak_30', 'title' => 'Lửa Xanh Plasma', 'desc' => 'Kỷ luật thép 30+ ngày', 'icon' => 'flash', 'color' => '#38BDF8'];
        if ($masteredVocabs + $curriculumMastered >= 50) $achievements[] = ['key' => 'vocab_50', 'title' => 'Kho Từ Khởi Sắc', 'desc' => 'Thuộc 50+ từ vựng', 'icon' => 'book', 'color' => '#10B981'];
        if ($masteredVocabs + $curriculumMastered >= 300) $achievements[] = ['key' => 'vocab_300', 'title' => 'Bậc Thầy Từ Vựng', 'desc' => 'Thuộc 300+ từ vựng', 'icon' => 'school', 'color' => '#34D399'];
        if ($completedGrammars >= 10) $achievements[] = ['key' => 'grammar_10', 'title' => 'Chuyên Gia Ngữ Pháp', 'desc' => "Hoàn thành {$completedGrammars} bài ngữ pháp", 'icon' => 'ribbon', 'color' => '#8B5CF6'];
        if ($arenaWins >= 1) $achievements[] = ['key' => 'arena_win', 'title' => 'Quán Quân Đấu Trường', 'desc' => "Thắng {$arenaWins} trận Đấu trường", 'icon' => 'trophy', 'color' => '#F59E0B'];
        if ($rankInfo['tier_index'] >= 4) $achievements[] = ['key' => 'rank_gold', 'title' => "Đạt Hạng {$rankInfo['tier_vi']}", 'desc' => $rankInfo['full_name_vi'], 'icon' => 'shield-checkmark', 'color' => $rankInfo['secondary_color']];

        // 9. Recent learning histories (safe summary)
        $recentHistories = Schema::hasTable('learning_histories')
            ? LearningHistory::where('user_id', $userId)
                ->orderByDesc('created_at')
                ->limit(6)
                ->get(['id', 'module_type', 'title', 'subtitle', 'accuracy_percent', 'xp_earned', 'created_at'])
                ->map(fn ($h) => [
                    'id' => $h->id,
                    'module_type' => $h->module_type,
                    'title' => $h->title,
                    'subtitle' => $h->subtitle,
                    'accuracy_percent' => (float) $h->accuracy_percent,
                    'xp_earned' => (int) $h->xp_earned,
                    'created_at' => $h->created_at ? $h->created_at->diffForHumans() : '',
                ])
                ->values()
            : [];

        // User Rank Position across system
        $globalRank = User::where('xp_points', '>', $xpPoints)->count() + 1;

        $userPayload = [
            'id' => $userId,
            'name' => $user->name,
            'avatar_url' => $user->avatar_url ?: ('https://api.dicebear.com/7.x/bottts/svg?seed=' . urlencode($user->name)),
            'role' => $user->role ?? 'user',
            'role_badge' => match ($user->role) {
                'admin' => 'Quản trị viên',
                'staff', 'moderator' => 'Điều hành viên',
                default => 'Học viên OxVocab',
            },
            'bio' => $user->bio ?? null,
            'joined_at' => $user->created_at ? $user->created_at->format('d/m/Y') : null,
            'xp_points' => $xpPoints,
            'streak_days' => $streakDays,
            'longest_streak' => $longestStreak,
            'global_rank' => $globalRank,
        ];

        if (!$isPublic) {
            $userPayload['email'] = $user->email;
            $userPayload['phone'] = $user->phone ?? null;
            $userPayload['words_per_day'] = (int) ($user->words_per_day ?? 20);
        }

        $overallPercent = (int) round(($curriculumPct + $dailyVocabPct + $grammarPct) / 3);

        return [
            'user' => $userPayload,
            'rank_info' => $rankInfo,
            'streak_flame' => $streakFlame,
            'checkin' => [
                'checked_in_today' => $checkedInToday,
                'last_checkin_date' => $lastCheckinDate,
                'last_study_date' => $lastStudyDate,
                'today_xp' => $todayXp,
                'daily_xp_goal' => $dailyXpGoal,
                'daily_goal_percent' => $dailyGoalPercent,
                'streak_days' => $streakDays,
                'longest_streak' => $longestStreak,
            ],
            'summary' => [
                'total_xp' => $xpPoints,
                'global_rank' => $globalRank,
                'overall_percent' => $overallPercent,
                'mastered_words_total' => $masteredVocabs + $curriculumMastered,
                'learning_words_srs' => $learningVocabs,
                'completed_grammars' => $completedGrammars,
                'total_quizzes' => $quizDone,
                'avg_accuracy' => $avgAccuracy,
                'arena_matches' => $arenaMatches,
                'arena_wins' => $arenaWins,
                'arena_score' => $arenaScore,
                'arena_accuracy' => $arenaAccuracy,
                'xp_7d' => $xp7d,
                'xp_30d' => $xp30d,
                'words_7d' => $words7d,
                'active_days_30d' => $activeDays30d,
            ],
            'progress_bars' => [
                [
                    'key' => 'daily_goal',
                    'label' => 'Mục tiêu XP hôm nay',
                    'completed' => $todayXp,
                    'total' => $dailyXpGoal,
                    'unit' => 'XP',
                    'percent' => $dailyGoalPercent,
                    'color' => '#F59E0B',
                    'icon' => 'flame',
                ],
                [
                    'key' => 'curriculum',
                    'label' => 'Lộ trình 25 Chủ đề',
                    'completed' => $curriculumMastered,
                    'total' => $curriculumTotalTerms,
                    'extra' => "{$curriculumTopicsTouched}/{$curriculumTotalTopics} chủ đề",
                    'unit' => 'từ',
                    'percent' => $curriculumPct,
                    'color' => '#10B981',
                    'icon' => 'map',
                ],
                [
                    'key' => 'daily_3000',
                    'label' => 'Từ vựng 3000 Oxford',
                    'completed' => $masteredVocabs,
                    'total' => $totalVocabs,
                    'unit' => 'từ',
                    'percent' => $dailyVocabPct,
                    'color' => '#3B82F6',
                    'icon' => 'calendar',
                ],
                [
                    'key' => 'grammar',
                    'label' => 'Ngữ pháp CEFR',
                    'completed' => $completedGrammars,
                    'total' => $totalGrammars,
                    'unit' => 'bài',
                    'percent' => $grammarPct,
                    'color' => '#8B5CF6',
                    'icon' => 'library',
                ],
                [
                    'key' => 'phrasal',
                    'label' => 'Cụm động từ & Collocations',
                    'completed' => $masteredPhrasals,
                    'total' => $totalPhrasals,
                    'unit' => 'cụm',
                    'percent' => min(100, (int) round(($masteredPhrasals / $totalPhrasals) * 100)),
                    'color' => '#EC4899',
                    'icon' => 'git-branch',
                ],
                [
                    'key' => 'skills',
                    'label' => 'Nghe chép, Luyện viết & Quiz',
                    'completed' => $dictationDone + $writingDone + $quizDone,
                    'total' => max(20, $dictationDone + $writingDone + $quizDone),
                    'extra' => "Nghe: {$dictationDone} • Viết: {$writingDone} • Quiz: {$quizDone}",
                    'unit' => 'lượt',
                    'percent' => min(100, (int) round((($dictationDone + $writingDone + $quizDone) / 20) * 100)),
                    'color' => '#14B8A6',
                    'icon' => 'headset',
                ],
                [
                    'key' => 'arena',
                    'label' => 'Đấu Trường Trắc Nghiệm',
                    'completed' => $arenaWins,
                    'total' => max(1, $arenaMatches),
                    'extra' => "{$arenaMatches} trận • Chính xác {$arenaAccuracy}%",
                    'unit' => 'thắng',
                    'percent' => $arenaMatches > 0 ? min(100, (int) round(($arenaWins / $arenaMatches) * 100)) : 0,
                    'color' => '#EF4444',
                    'icon' => 'trophy',
                ],
            ],
            'cefr_progress' => $cefrProgress,
            'ipa_total' => $totalIpa,
            'chart_7d' => $chart7,
            'heatmap' => $heatmapRows,
            'achievements' => $achievements,
            'recent_histories' => $recentHistories,
        ];
    }
}
