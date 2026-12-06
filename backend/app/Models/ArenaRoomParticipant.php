<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ArenaRoomParticipant extends Model
{
    protected $fillable = [
        'room_id',
        'user_id',
        'is_ready',
        'score',
        'correct_count',
        'wrong_count',
        'current_question_index',
        'avg_response_ms',
        'total_time_ms',
        'answered_orders_json',
        'xp_awarded',
        'status',
        'joined_at',
        'last_ping_at',
    ];

    protected function casts(): array
    {
        return [
            'is_ready' => 'boolean',
            'score' => 'integer',
            'correct_count' => 'integer',
            'wrong_count' => 'integer',
            'current_question_index' => 'integer',
            'avg_response_ms' => 'integer',
            'total_time_ms' => 'integer',
            'answered_orders_json' => 'array',
            'xp_awarded' => 'boolean',
            'joined_at' => 'datetime',
            'last_ping_at' => 'datetime',
        ];
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(ArenaRoom::class, 'room_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
