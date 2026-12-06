<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('user_notifications')) {
            return;
        }

        $indexes = collect(DB::select('SHOW INDEX FROM user_notifications'))
            ->pluck('Key_name')
            ->unique()
            ->all();

        Schema::table('user_notifications', function (Blueprint $table) use ($indexes) {
            if (!in_array('idx_notif_user_created', $indexes, true)) {
                $table->index(['user_id', 'created_at', 'id'], 'idx_notif_user_created');
            }
            if (!in_array('idx_notif_user_ref', $indexes, true)) {
                $table->index(['user_id', 'reference_id', 'updated_at'], 'idx_notif_user_ref');
            }
        });
    }

    public function down(): void
    {
        if (!Schema::hasTable('user_notifications')) {
            return;
        }

        $indexes = collect(DB::select('SHOW INDEX FROM user_notifications'))
            ->pluck('Key_name')
            ->unique()
            ->all();

        Schema::table('user_notifications', function (Blueprint $table) use ($indexes) {
            if (in_array('idx_notif_user_created', $indexes, true)) {
                $table->dropIndex('idx_notif_user_created');
            }
            if (in_array('idx_notif_user_ref', $indexes, true)) {
                $table->dropIndex('idx_notif_user_ref');
            }
        });
    }
};
