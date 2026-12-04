<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class HistoryListeningWritingSyncTest extends TestCase
{
    use RefreshDatabase;

    public function test_history_crud_and_filters_work_end_to_end(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $storeRes = $this->postJson('/api/user/history', [
            'activity_type' => 'flashcard',
            'reference_id' => 'flashcard_daily_1',
            'upsert_by_ref' => true,
            'title' => 'Học Thẻ 3D Ngày 1',
            'category' => 'Thẻ 3D',
            'route_path' => '/daily',
            'score' => 16,
            'total_items' => 20,
            'accuracy_percent' => 80,
            'progress_percent' => 80,
            'xp_earned' => 80,
            'status' => 'completed',
        ]);

        $storeRes->assertStatus(201)->assertJsonPath('status', 'success');
        $recordId = $storeRes->json('data.id');
        $this->assertNotNull($recordId);

        $listRes = $this->getJson('/api/user/history?type=flashcard&period=today');
        $listRes->assertStatus(200)
            ->assertJsonPath('data.summary.total_attempts', 1)
            ->assertJsonPath('data.records.0.title', 'Học Thẻ 3D Ngày 1');

        $delRes = $this->deleteJson("/api/user/history/{$recordId}");
        $delRes->assertStatus(200);

        $afterDel = $this->getJson('/api/user/history');
        $afterDel->assertStatus(200)->assertJsonPath('data.summary.total_attempts', 0);
    }

    public function test_listening_progress_persists_resumes_and_syncs_to_history(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $saveRes = $this->postJson('/api/dictation/progress', [
            'lesson_id' => 'first-snowfall',
            'lesson_slug' => 'first-snowfall',
            'lesson_title' => 'First Snowfall',
            'category_id' => 'short-stories',
            'current_challenge_index' => 3,
            'audio_current_time' => 14.75,
            'audio_duration' => 42.5,
            'completed_challenge_ids' => [1, 2, 3],
            'total_challenges' => 10,
        ]);

        $saveRes->assertStatus(200)
            ->assertJsonPath('data.progress_percent', 30)
            ->assertJsonPath('data.status', 'in_progress');

        $progRes = $this->getJson('/api/dictation/progress');
        $progRes->assertStatus(200)
            ->assertJsonPath('data.lessons.first-snowfall.current_challenge_index', 3)
            ->assertJsonPath('data.lessons.first-snowfall.completed_count', 3);

        $histRes = $this->getJson('/api/user/history?type=listening');
        $histRes->assertStatus(200)
            ->assertJsonPath('data.records.0.activity_type', 'listening')
            ->assertJsonPath('data.records.0.route_path', '/dictation/first-snowfall');
    }

    public function test_writing_progress_evaluation_and_admin_sync_work_end_to_end(): void
    {
        $admin = User::factory()->create([
            'role' => 'admin',
            'email' => 'admin-sync@example.com',
        ]);
        Sanctum::actingAs($admin);

        // Admin creates a new Writing lesson
        $adminSave = $this->postJson('/api/admin/writing/lessons', [
            'id' => 'custom-writing-tech',
            'title' => 'Chuyên đề Công nghệ AI',
            'mode' => 'canvas',
            'category' => 'Technology',
            'level' => 'B2',
            'description' => 'Từ vựng AI thực chiến',
            'items' => [
                ['id' => 1, 'word' => 'algorithm', 'phonetic' => '/ˈælɡərɪðəm/', 'meaning' => 'thuật toán'],
                ['id' => 2, 'word' => 'neural', 'phonetic' => '/ˈnjʊərəl/', 'meaning' => 'thuộc thần kinh'],
            ],
        ]);
        $adminSave->assertStatus(200);

        // Student sees the Admin-created lesson immediately and saves progress
        $student = User::factory()->create(['role' => 'user']);
        Sanctum::actingAs($student);

        $lessonsRes = $this->getJson('/api/writing/lessons');
        $lessonsRes->assertStatus(200);
        $ids = collect($lessonsRes->json('data.lessons') ?? $lessonsRes->json('data'))->pluck('id')->all();
        $this->assertContains('custom-writing-tech', $ids);

        $evalRes = $this->postJson('/api/writing/evaluate', [
            'user_text' => 'Modern technology plays an indispensable role in higher education.',
            'sample_en' => 'Modern technology plays an indispensable role in higher education.',
            'keywords' => ['technology', 'plays', 'role', 'education'],
        ]);
        $evalRes->assertStatus(200)->assertJsonPath('data.passed', true);

        $progRes = $this->postJson('/api/writing/progress', [
            'lesson_id' => 'custom-writing-tech',
            'lesson_title' => 'Chuyên đề Công nghệ AI',
            'mode' => 'canvas',
            'completed_item_ids' => [1, 2],
            'total_items' => 2,
            'score' => 92,
            'stroke_count' => 14,
            'item_label' => 'neural',
        ]);
        $progRes->assertStatus(200)->assertJsonPath('data.status', 'completed');

        $meRes = $this->getJson('/api/auth/me');
        $meRes->assertStatus(200)
            ->assertJsonPath('data.stats.writing_completed_lessons', 1)
            ->assertJsonPath('data.stats.writing_completed_items', 2);
    }
}
