<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('learning_histories')) {
            Schema::create('learning_histories', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
                $table->enum('module_type', ['flashcard_3d', 'dictation', 'writing', 'grammar', 'quiz', 'arena']);
                $table->string('sub_type', 64)->nullable();
                $table->string('reference_id', 100)->nullable();
                $table->string('title', 255);
                $table->string('subtitle', 255)->nullable();
                $table->enum('status', ['completed', 'passed', 'needs_review', 'in_progress'])->default('completed');
                $table->decimal('score', 8, 2)->default(0);
                $table->decimal('max_score', 8, 2)->default(0);
                $table->integer('correct_count')->default(0);
                $table->integer('total_items')->default(0);
                $table->decimal('accuracy_percent', 5, 2)->default(0);
                $table->integer('duration_seconds')->default(0);
                $table->integer('xp_earned')->default(0);
                $table->longText('detail_payload')->nullable();
                $table->string('action_url', 255)->nullable();
                $table->dateTime('created_at')->useCurrent();
                $table->dateTime('updated_at')->nullable()->useCurrentOnUpdate();

                $table->index(['user_id', 'created_at'], 'idx_lh_user_created');
                $table->index(['user_id', 'module_type', 'created_at'], 'idx_lh_user_module');
                $table->index(['user_id', 'reference_id'], 'idx_lh_user_ref');
            });
        }

        if (!Schema::hasTable('user_notifications')) {
            Schema::create('user_notifications', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
                $table->enum('category', ['xp', 'learning', 'edit', 'achievement', 'arena', 'system']);
                $table->enum('level', ['success', 'info', 'warning', 'error', 'xp'])->default('info');
                $table->string('title', 255);
                $table->text('message');
                $table->integer('xp_amount')->default(0);
                $table->string('module_type', 50)->nullable();
                $table->string('reference_id', 100)->nullable();
                $table->longText('metadata_json')->nullable();
                $table->string('action_url', 255)->nullable();
                $table->boolean('is_read')->default(false);
                $table->dateTime('read_at')->nullable();
                $table->dateTime('created_at')->useCurrent();
                $table->dateTime('updated_at')->nullable()->useCurrentOnUpdate();

                $table->index(['user_id', 'is_read', 'created_at'], 'idx_notif_user_read');
                $table->index(['user_id', 'category', 'created_at'], 'idx_notif_user_cat');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('user_notifications');
        Schema::dropIfExists('learning_histories');
    }
};
