<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserDailyActivity extends Model
{
    protected $fillable = [
        'user_id',
        'activity_date',
        'xp_earned',
        'words_learned',
        'quizzes_completed',
        'arena_matches',
        'study_minutes',
        'streak_count',
    ];

    protected function casts(): array
    {
        return [
            'activity_date' => 'string',
            'xp_earned' => 'integer',
            'words_learned' => 'integer',
            'quizzes_completed' => 'integer',
            'arena_matches' => 'integer',
            'study_minutes' => 'integer',
            'streak_count' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
