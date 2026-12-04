<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserListeningProgress extends Model
{
    protected $table = 'user_listening_progress';

    protected $fillable = [
        'user_id',
        'lesson_id',
        'lesson_slug',
        'lesson_title',
        'category_id',
        'current_challenge_index',
        'audio_current_time',
        'audio_duration',
        'completed_challenges_json',
        'completed_count',
        'total_challenges',
        'progress_percent',
        'status',
        'last_listened_at',
    ];

    protected function casts(): array
    {
        return [
            'current_challenge_index' => 'integer',
            'audio_current_time' => 'float',
            'audio_duration' => 'float',
            'completed_challenges_json' => 'array',
            'completed_count' => 'integer',
            'total_challenges' => 'integer',
            'progress_percent' => 'integer',
            'last_listened_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
