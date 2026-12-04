<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('user_learning_histories')) {
            Schema::create('user_learning_histories', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
                $table->string('activity_type', 40)->index(); // flashcard, listening, writing, quiz, grammar, curriculum
                $table->string('reference_id', 140)->nullable()->index();
                $table->string('title');
                $table->string('category', 100)->default('Tổng hợp');
                $table->string('route_path')->nullable();
                $table->integer('score')->default(0);
                $table->integer('total_items')->default(0);
                $table->float('accuracy_percent')->default(0);
                $table->integer('progress_percent')->default(0);
                $table->integer('xp_earned')->default(0);
                $table->string('status', 30)->default('completed'); // completed, in_progress, needs_review
                $table->string('difficulty', 50)->default('Trung bình');
                $table->longText('meta_json')->nullable();
                $table->timestamp('last_interacted_at')->nullable()->index();
                $table->timestamps();

                $table->index(['user_id', 'activity_type']);
                $table->index(['user_id', 'last_interacted_at']);
            });
        }

        if (!Schema::hasTable('user_listening_progress')) {
            Schema::create('user_listening_progress', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
                $table->string('lesson_id', 120);
                $table->string('lesson_slug', 120)->nullable();
                $table->string('lesson_title')->nullable();
                $table->string('category_id', 100)->nullable();
                $table->integer('current_challenge_index')->default(0);
                $table->float('audio_current_time')->default(0);
                $table->float('audio_duration')->default(0);
                $table->json('completed_challenges_json')->nullable();
                $table->integer('completed_count')->default(0);
                $table->integer('total_challenges')->default(0);
                $table->integer('progress_percent')->default(0);
                $table->string('status', 30)->default('not_started'); // not_started, in_progress, completed
                $table->timestamp('last_listened_at')->nullable();
                $table->timestamps();

                $table->unique(['user_id', 'lesson_id']);
            });
        }

        if (!Schema::hasTable('user_writing_progress')) {
            Schema::create('user_writing_progress', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
                $table->string('lesson_id', 120);
                $table->string('lesson_title')->nullable();
                $table->string('mode', 30)->default('canvas'); // canvas | sentence
                $table->json('completed_items_json')->nullable();
                $table->integer('completed_count')->default(0);
                $table->integer('total_items')->default(0);
                $table->integer('progress_percent')->default(0);
                $table->integer('best_score')->default(0);
                $table->integer('last_stroke_count')->default(0);
                $table->string('status', 30)->default('not_started'); // not_started, in_progress, completed
                $table->timestamp('last_practiced_at')->nullable();
                $table->timestamps();

                $table->unique(['user_id', 'lesson_id']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('user_writing_progress');
        Schema::dropIfExists('user_listening_progress');
        Schema::dropIfExists('user_learning_histories');
    }
};
