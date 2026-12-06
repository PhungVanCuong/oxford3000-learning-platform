<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Add is_locked to users if missing
        if (Schema::hasTable('users') && !Schema::hasColumn('users', 'is_locked')) {
            Schema::table('users', function (Blueprint $table) {
                $table->boolean('is_locked')->default(false);
            });
        }

        // 2. Profile Audio & TTS Settings
        if (!Schema::hasTable('user_audio_settings')) {
            Schema::create('user_audio_settings', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();
                $table->string('en_voice', 191)->nullable();
                $table->string('vi_voice', 191)->nullable();
                $table->decimal('speech_rate', 3, 2)->default(1.00);
                $table->decimal('speech_pitch', 3, 2)->default(1.00);
                $table->decimal('speech_volume', 3, 2)->default(1.00);
                $table->boolean('auto_play')->default(true);
                $table->boolean('sound_effects')->default(true);
                $table->timestamps();
            });
        }

        // 3. Multi-turn Contextual AI Chat Sessions & Messages
        if (!Schema::hasTable('ai_chat_sessions')) {
            Schema::create('ai_chat_sessions', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->nullable()->constrained('users')->cascadeOnDelete();
                $table->string('title', 255)->default('Cuộc trò chuyện mới');
                $table->string('context_type', 64)->nullable();
                $table->string('context_id', 128)->nullable();
                $table->timestamps();
                $table->index(['user_id', 'updated_at'], 'idx_ai_sessions_user_updated');
            });
        }

        if (!Schema::hasTable('ai_chat_messages')) {
            Schema::create('ai_chat_messages', function (Blueprint $table) {
                $table->id();
                $table->foreignId('session_id')->constrained('ai_chat_sessions')->cascadeOnDelete();
                $table->string('role', 20)->default('user'); // 'user' | 'assistant'
                $table->longText('content');
                $table->timestamp('created_at')->useCurrent();
                $table->timestamp('updated_at')->nullable();
                $table->index(['session_id', 'id'], 'idx_ai_messages_session_id');
            });
        }

        // 4. Granular XP Logs & Daily Activity Aggregation
        if (!Schema::hasTable('user_xp_logs')) {
            Schema::create('user_xp_logs', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('action_type', 40);
                $table->integer('xp_amount')->default(0);
                $table->string('reference_id', 128)->nullable();
                $table->string('description', 255)->nullable();
                $table->timestamp('created_at')->useCurrent();
                $table->index(['user_id', 'created_at'], 'idx_user_xp_created');
            });
        }

        if (!Schema::hasTable('user_daily_activities')) {
            Schema::create('user_daily_activities', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->date('activity_date');
                $table->integer('xp_earned')->default(0);
                $table->integer('words_learned')->default(0);
                $table->integer('quizzes_completed')->default(0);
                $table->integer('arena_matches')->default(0);
                $table->integer('study_minutes')->default(0);
                $table->integer('streak_count')->default(1);
                $table->timestamps();
                $table->unique(['user_id', 'activity_date'], 'uk_user_date');
            });

            // Backfill legacy user_study_logs if present
            if (Schema::hasTable('user_study_logs')) {
                $legacyLogs = DB::table('user_study_logs')->get();
                foreach ($legacyLogs as $log) {
                    if (!$log->user_id || !$log->study_date) {
                        continue;
                    }
                    $exists = DB::table('user_daily_activities')
                        ->where('user_id', $log->user_id)
                        ->where('activity_date', $log->study_date)
                        ->exists();
                    if (!$exists) {
                        DB::table('user_daily_activities')->insert([
                            'user_id' => $log->user_id,
                            'activity_date' => $log->study_date,
                            'xp_earned' => (int) ($log->xp_earned ?? 0),
                            'words_learned' => (int) ($log->words_learned ?? 0),
                            'quizzes_completed' => (int) ($log->exercises_done ?? 0),
                            'arena_matches' => 0,
                            'study_minutes' => (int) ($log->minutes_spent ?? 0),
                            'streak_count' => 1,
                            'created_at' => $log->created_at ?? now(),
                            'updated_at' => $log->updated_at ?? now(),
                        ]);
                    }
                }
            }
        }

        // 5. Real-Time Multiplayer Arena Normalized Tables
        if (!Schema::hasTable('arena_rooms')) {
            Schema::create('arena_rooms', function (Blueprint $table) {
                $table->id();
                $table->string('room_code', 20)->unique();
                $table->string('room_name', 180);
                $table->foreignId('host_user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('category', 40)->default('vocab_3000');
                $table->unsignedBigInteger('topic_id')->nullable();
                $table->string('cefr_level', 10)->nullable();
                $table->integer('question_count')->default(10);
                $table->integer('time_per_question')->default(15);
                $table->integer('xp_per_question')->default(15);
                $table->integer('max_players')->default(20);
                $table->boolean('is_private')->default(false);
                $table->string('password_hash', 255)->nullable();
                $table->string('status', 20)->default('waiting')->index(); // waiting|countdown|playing|finished|closed
                $table->integer('current_question_index')->default(0);
                $table->timestamp('countdown_ends_at')->nullable();
                $table->timestamp('started_at')->nullable();
                $table->timestamp('finished_at')->nullable();
                $table->timestamp('expires_at')->nullable();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('arena_room_participants')) {
            Schema::create('arena_room_participants', function (Blueprint $table) {
                $table->id();
                $table->foreignId('room_id')->constrained('arena_rooms')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->boolean('is_ready')->default(false);
                $table->integer('score')->default(0);
                $table->integer('correct_count')->default(0);
                $table->integer('wrong_count')->default(0);
                $table->integer('current_question_index')->default(0);
                $table->integer('avg_response_ms')->default(0);
                $table->integer('total_time_ms')->default(0);
                $table->json('answered_orders_json')->nullable();
                $table->boolean('xp_awarded')->default(false);
                $table->string('status', 20)->default('online')->index(); // online|finished|left
                $table->timestamp('joined_at')->nullable();
                $table->timestamp('last_ping_at')->nullable();
                $table->timestamps();
                $table->unique(['room_id', 'user_id'], 'uk_room_user');
            });
        }

        if (!Schema::hasTable('arena_room_questions')) {
            Schema::create('arena_room_questions', function (Blueprint $table) {
                $table->id();
                $table->foreignId('room_id')->constrained('arena_rooms')->cascadeOnDelete();
                $table->integer('question_order');
                $table->unsignedBigInteger('question_id')->nullable();
                $table->json('question_payload_json');
                $table->string('correct_answer', 500);
                $table->timestamps();
                $table->unique(['room_id', 'question_order'], 'uk_room_q_order');
            });
        }

        if (!Schema::hasTable('arena_room_messages')) {
            Schema::create('arena_room_messages', function (Blueprint $table) {
                $table->id();
                $table->foreignId('room_id')->constrained('arena_rooms')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('message', 500);
                $table->timestamp('created_at')->useCurrent();
                $table->timestamp('updated_at')->nullable();
                $table->index(['room_id', 'id'], 'idx_arena_msg_room_id');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('arena_room_messages');
        Schema::dropIfExists('arena_room_questions');
        Schema::dropIfExists('arena_room_participants');
        Schema::dropIfExists('arena_rooms');
        Schema::dropIfExists('user_daily_activities');
        Schema::dropIfExists('user_xp_logs');
        Schema::dropIfExists('ai_chat_messages');
        Schema::dropIfExists('ai_chat_sessions');
        Schema::dropIfExists('user_audio_settings');
    }
};
