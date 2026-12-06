<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ArenaRoom extends Model
{
    protected $fillable = [
        'room_code',
        'room_name',
        'host_user_id',
        'category',
        'topic_id',
        'cefr_level',
        'question_count',
        'time_per_question',
        'xp_per_question',
        'max_players',
        'is_private',
        'password_hash',
        'status',
        'current_question_index',
        'countdown_ends_at',
        'started_at',
        'finished_at',
        'expires_at',
    ];

    protected $hidden = [
        'password_hash',
    ];

    protected function casts(): array
    {
        return [
            'topic_id' => 'integer',
            'question_count' => 'integer',
            'time_per_question' => 'integer',
            'xp_per_question' => 'integer',
            'max_players' => 'integer',
            'is_private' => 'boolean',
            'current_question_index' => 'integer',
            'countdown_ends_at' => 'datetime',
            'started_at' => 'datetime',
            'finished_at' => 'datetime',
            'expires_at' => 'datetime',
        ];
    }

    public function host(): BelongsTo
    {
        return $this->belongsTo(User::class, 'host_user_id');
    }

    public function participants(): HasMany
    {
        return $this->hasMany(ArenaRoomParticipant::class, 'room_id');
    }

    public function questions(): HasMany
    {
        return $this->hasMany(ArenaRoomQuestion::class, 'room_id')->orderBy('question_order');
    }

    public function messages(): HasMany
    {
        return $this->hasMany(ArenaRoomMessage::class, 'room_id')->orderBy('id');
    }
}
