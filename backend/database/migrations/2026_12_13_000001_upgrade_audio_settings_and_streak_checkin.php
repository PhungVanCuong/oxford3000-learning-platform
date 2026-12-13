<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('user_audio_settings')) {
            Schema::table('user_audio_settings', function (Blueprint $table) {
                if (!Schema::hasColumn('user_audio_settings', 'en_gender')) {
                    $table->string('en_gender', 16)->default('female')->after('vi_voice');
                }
                if (!Schema::hasColumn('user_audio_settings', 'vi_gender')) {
                    $table->string('vi_gender', 16)->default('female')->after('en_gender');
                }
                if (!Schema::hasColumn('user_audio_settings', 'emotion_style')) {
                    $table->string('emotion_style', 32)->default('cute')->after('vi_gender');
                }
            });
        }

        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                if (!Schema::hasColumn('users', 'longest_streak')) {
                    $table->unsignedInteger('longest_streak')->default(0)->after('streak_days');
                }
                if (!Schema::hasColumn('users', 'last_checkin_date')) {
                    $table->date('last_checkin_date')->nullable()->after('last_study_date');
                }
                if (!Schema::hasColumn('users', 'bio')) {
                    $table->string('bio', 300)->nullable()->after('avatar_url');
                }
                if (!Schema::hasColumn('users', 'phone')) {
                    $table->string('phone', 32)->nullable()->after('bio');
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('user_audio_settings')) {
            Schema::table('user_audio_settings', function (Blueprint $table) {
                foreach (['emotion_style', 'vi_gender', 'en_gender'] as $col) {
                    if (Schema::hasColumn('user_audio_settings', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }

        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                foreach (['last_checkin_date', 'longest_streak'] as $col) {
                    if (Schema::hasColumn('users', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
