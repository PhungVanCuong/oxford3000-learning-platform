<?php

namespace Tests\Feature;

use App\Models\ArenaRoomQuestion;
use App\Models\User;
use App\Models\Vocabulary;
use App\Services\ActivityTrackerService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OxVocabMasterUpgradeTest extends TestCase
{
    use RefreshDatabase;

    private function asToken(string $token): self
    {
        $this->app['auth']->forgetGuards();
        return $this->withHeaders([
            'Authorization' => 'Bearer ' . $token,
            'Accept' => 'application/json',
        ]);
    }

    public function test_profile_audio_settings_get_and_put_sync(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('audio-test')->plainTextToken;

        $getRes = $this->asToken($token)->getJson('/api/profile/audio-settings');
        $getRes->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.speech_rate', 1);

        $putRes = $this->asToken($token)->putJson('/api/profile/audio-settings', [
            'en_voice' => 'Google US English',
            'vi_voice' => 'Microsoft HoaiMy Online (Natural) - Vietnamese (Vietnam)',
            'speech_rate' => 1.25,
            'speech_pitch' => 1.1,
            'speech_volume' => 0.85,
            'auto_play' => false,
            'sound_effects' => true,
        ]);

        $putRes->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.en_voice', 'Google US English')
            ->assertJsonPath('data.vi_voice', 'Microsoft HoaiMy Online (Natural) - Vietnamese (Vietnam)')
            ->assertJsonPath('data.auto_play', false);

        $verifyRes = $this->asToken($token)->getJson('/api/profile/audio-settings');
        $verifyRes->assertStatus(200);
        $this->assertEqualsWithDelta(1.25, (float) $verifyRes->json('data.speech_rate'), 0.01);
        $this->assertEqualsWithDelta(0.85, (float) $verifyRes->json('data.speech_volume'), 0.01);
    }

    public function test_activity_tracker_updates_xp_logs_daily_dashboard_and_heatmap(): void
    {
        $user = User::factory()->create(['xp_points' => 100, 'streak_days' => 2]);
        $token = $user->createToken('xp-test')->plainTextToken;

        $vocab = Vocabulary::create([
            'word' => 'resilient',
            'phonetic_us' => '/rɪˈzɪl.jənt/',
            'part_of_speech' => 'adjective',
            'cefr_level' => 'C1',
            'meaning_vi' => 'Kiên cường, bền bỉ',
            'example_en' => 'She remained resilient throughout the crisis.',
            'example_vi' => 'Cô ấy vẫn kiên cường trong suốt cuộc khủng hoảng.',
        ]);

        // Study 3D Flashcard -> triggers ActivityTrackerService
        $wordRes = $this->asToken($token)->postJson('/api/progress/word-status', [
            'vocabulary_id' => $vocab->id,
            'status' => 'mastered',
        ]);
        $wordRes->assertStatus(200)->assertJsonPath('status', 'success');

        // Direct Quiz/Grammar reward check
        ActivityTrackerService::record($user->fresh(), 'quiz', 40, [
            'quizzes_completed' => 1,
            'words_learned' => 5,
            'study_minutes' => 4,
            'reference_id' => 'quiz_day_1',
            'description' => 'Hoàn thành bài kiểm tra Ngày 1',
        ]);

        $user->refresh();
        $this->assertGreaterThanOrEqual(145, (int) $user->xp_points);

        $dashRes = $this->asToken($token)->getJson('/api/user/daily-dashboard?range=7d');
        $dashRes->assertStatus(200)
            ->assertJsonPath('status', 'success');
        $this->assertGreaterThanOrEqual(45, (int) $dashRes->json('data.summary.today_xp'));
        $this->assertGreaterThanOrEqual(6, (int) $dashRes->json('data.summary.today_words'));

        $logsRes = $this->asToken($token)->getJson('/api/user/xp-logs?page=1&per_page=10');
        $logsRes->assertStatus(200);
        $this->assertGreaterThanOrEqual(2, (int) $logsRes->json('pagination.total'));

        // Quick dictionary lookup check
        $lookupRes = $this->getJson('/api/dictionary/lookup?q=resilient');
        $lookupRes->assertStatus(200)
            ->assertJsonPath('data.exact.word', 'resilient')
            ->assertJsonPath('data.exact.meaning_vi', 'Kiên cường, bền bỉ');
    }

    public function test_leaderboard_pagination_search_and_period_filters(): void
    {
        for ($i = 1; $i <= 15; $i++) {
            $u = User::factory()->create([
                'name' => sprintf('Learner %02d', $i),
                'xp_points' => $i * 100,
                'streak_days' => $i,
            ]);
            if ($i === 15) {
                ActivityTrackerService::record($u, 'daily_checkin', 50, [
                    'words_learned' => 3,
                    'description' => 'Điểm danh tuần này',
                ]);
            }
        }

        $page1 = $this->getJson('/api/arena/leaderboard?page=1&per_page=10&period=all');
        $page1->assertStatus(200)
            ->assertJsonPath('data.pagination.page', 1)
            ->assertJsonPath('data.pagination.per_page', 10)
            ->assertJsonPath('data.pagination.total', 15);
        $this->assertCount(10, $page1->json('data.leaderboard'));

        $page2 = $this->getJson('/api/arena/leaderboard?page=2&per_page=10&period=all');
        $page2->assertStatus(200)
            ->assertJsonPath('data.pagination.page', 2);
        $this->assertCount(5, $page2->json('data.leaderboard'));

        $searchRes = $this->getJson('/api/arena/leaderboard?search=Learner%2015');
        $searchRes->assertStatus(200);
        $this->assertCount(1, $searchRes->json('data.leaderboard'));
        $this->assertSame('Learner 15', $searchRes->json('data.leaderboard.0.name'));

        $weekRes = $this->getJson('/api/arena/leaderboard?period=week&page=1&per_page=10');
        $weekRes->assertStatus(200)
            ->assertJsonPath('data.leaderboard.0.name', 'Learner 15');
    }

    public function test_critical_multiplayer_arena_two_users_see_each_other_ready_start_same_questions_and_leave(): void
    {
        $userA = User::factory()->create(['name' => 'Host User A', 'xp_points' => 500]);
        $userB = User::factory()->create(['name' => 'Challenger User B', 'xp_points' => 350]);

        $tokenA = $userA->createToken('arena-a')->plainTextToken;
        $tokenB = $userB->createToken('arena-b')->plainTextToken;

        // 1. User A creates room
        $createRes = $this->asToken($tokenA)->postJson('/api/arena/rooms', [
            'room_name' => 'Phòng Thi Đấu E2E',
            'category' => 'vocab_3000',
            'cefr_level' => 'B2',
            'question_count' => 5,
            'time_per_question' => 15,
            'max_players' => 10,
        ]);
        $createRes->assertStatus(201)->assertJsonPath('status', 'success');
        $roomCode = $createRes->json('data.room_code');
        $roomId = $createRes->json('data.id');
        $this->assertNotEmpty($roomCode);

        // 2. User B joins the room
        $joinRes = $this->asToken($tokenB)->postJson("/api/arena/rooms/{$roomCode}/join", [
            'room_code' => $roomCode,
        ]);
        $joinRes->assertStatus(200)->assertJsonPath('status', 'success');

        // 3. CRITICAL ASSERT: Both User A and User B call sync and MUST see exact 2 online players [A, B]
        $syncA = $this->asToken($tokenA)->postJson("/api/arena/rooms/{$roomCode}/sync");
        $syncB = $this->asToken($tokenB)->postJson("/api/arena/rooms/{$roomCode}/sync");

        $syncA->assertStatus(200);
        $syncB->assertStatus(200);

        $idsSeenByA = collect($syncA->json('data.participants'))->pluck('user_id')->sort()->values()->all();
        $idsSeenByB = collect($syncB->json('data.participants'))->pluck('user_id')->sort()->values()->all();
        $expectedIds = collect([$userA->id, $userB->id])->sort()->values()->all();

        $this->assertCount(2, $idsSeenByA);
        $this->assertSame($expectedIds, $idsSeenByA);
        $this->assertSame($expectedIds, $idsSeenByB);

        // 4. User B toggles Ready -> User A syncs and sees User B is_ready === true
        $readyRes = $this->asToken($tokenB)->postJson("/api/arena/rooms/{$roomCode}/toggle-ready");
        $readyRes->assertStatus(200);

        $syncAAfterReady = $this->asToken($tokenA)->postJson("/api/arena/rooms/{$roomCode}/sync");
        $bStateForA = collect($syncAAfterReady->json('data.participants'))->firstWhere('user_id', $userB->id);
        $this->assertNotNull($bStateForA);
        $this->assertTrue((bool) $bStateForA['is_ready']);

        // 5. Lobby Chat sync check
        $this->asToken($tokenB)->postJson("/api/arena/rooms/{$roomCode}/chat", [
            'message' => 'Sẵn sàng chiến đấu!',
        ])->assertStatus(200);

        // 6. User A starts match -> Both A and B receive the EXACT SAME question_id sequence
        $startRes = $this->asToken($tokenA)->postJson("/api/arena/rooms/{$roomCode}/start", [
            'immediate' => true,
        ]);
        $startRes->assertStatus(200)->assertJsonPath('data.status', 'playing');

        $gameSyncA = $this->asToken($tokenA)->postJson("/api/arena/rooms/{$roomCode}/sync");
        $gameSyncB = $this->asToken($tokenB)->postJson("/api/arena/rooms/{$roomCode}/sync");

        $qDeckA = collect($gameSyncA->json('data.questions'))->map(fn ($q) => [$q['question_order'], $q['question_id']])->all();
        $qDeckB = collect($gameSyncB->json('data.questions'))->map(fn ($q) => [$q['question_order'], $q['question_id']])->all();

        $this->assertCount(5, $qDeckA);
        $this->assertSame($qDeckA, $qDeckB);

        // Submit answer on Q1 for User A and verify server-side speed bonus grading
        $firstDbQuestion = ArenaRoomQuestion::where('room_id', $roomId)->where('question_order', 1)->firstOrFail();
        $ansRes = $this->asToken($tokenA)->postJson("/api/arena/rooms/{$roomCode}/answer", [
            'question_order' => 1,
            'selected_option' => $firstDbQuestion->correct_answer,
            'time_taken_ms' => 2200,
        ]);
        $ansRes->assertStatus(200)->assertJsonPath('data.is_correct', true);
        $this->assertGreaterThan(15, (int) $ansRes->json('data.earned_points'));

        // 7. User B leaves (simulating sendBeacon JSON token payload without Authorization header!)
        $this->app['auth']->forgetGuards();
        $leaveRes = $this->postJson("/api/arena/rooms/{$roomCode}/leave", [
            'token' => $tokenB,
        ], ['Authorization' => '']);
        $leaveRes->assertStatus(200);

        // User A syncs -> ONLY 1 participant [User A] remains in the room!
        $syncAfterLeave = $this->asToken($tokenA)->postJson("/api/arena/rooms/{$roomCode}/sync");
        $syncAfterLeave->assertStatus(200);
        $remainingIds = collect($syncAfterLeave->json('data.participants'))->pluck('user_id')->all();
        $this->assertSame([$userA->id], $remainingIds);
    }

    public function test_ai_chat_sessions_and_admin_sync_endpoints(): void
    {
        $admin = User::factory()->create([
            'role' => 'admin',
            'email' => 'admin_test@oxvocab.test',
        ]);
        $student = User::factory()->create(['role' => 'user']);
        $adminToken = $admin->createToken('admin-tok')->plainTextToken;
        $studentToken = $student->createToken('student-tok')->plainTextToken;

        // AI Chat creates session & stores messages
        $chatRes = $this->asToken($studentToken)->postJson('/api/ai/chat', [
            'message' => 'Giải thích từ resilient ngắn gọn',
            'page_context' => [
                'route' => '/curriculum',
                'title' => 'Education & Learning',
                'cefr_level' => 'B2',
            ],
        ]);
        $chatRes->assertStatus(200)->assertJsonPath('status', 'success');
        $sessionId = $chatRes->json('data.session_id');
        $this->assertNotNull($sessionId);

        $sessionsRes = $this->asToken($studentToken)->getJson('/api/ai/sessions');
        $sessionsRes->assertStatus(200);
        $this->assertGreaterThanOrEqual(1, count($sessionsRes->json('data') ?? []));

        // Admin lock/unlock + system settings + user details
        $lockRes = $this->asToken($adminToken)->postJson("/api/admin/users/{$student->id}/toggle-lock");
        $lockRes->assertStatus(200)->assertJsonPath('data.is_locked', true);

        $unlockRes = $this->asToken($adminToken)->postJson("/api/admin/users/{$student->id}/toggle-lock");
        $unlockRes->assertStatus(200)->assertJsonPath('data.is_locked', false);

        $detailRes = $this->asToken($adminToken)->getJson("/api/admin/users/{$student->id}");
        $detailRes->assertStatus(200);
        $this->assertCount(30, $detailRes->json('data.daily_activities'));
        $this->assertCount(365, $detailRes->json('data.heatmap_365'));

        $sysSave = $this->asToken($adminToken)->putJson('/api/admin/system-settings', [
            'ai_config' => ['temperature' => 0.55, 'max_tokens' => 1500, 'enable_context_aware' => true],
            'audio_defaults' => ['speech_rate' => 1.05, 'auto_play' => true],
        ]);
        $sysSave->assertStatus(200)->assertJsonPath('status', 'success');
    }
}
