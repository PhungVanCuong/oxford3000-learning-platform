<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ArenaRoomQuestion extends Model
{
    protected $fillable = [
        'room_id',
        'question_order',
        'question_id',
        'question_payload_json',
        'correct_answer',
    ];

    protected function casts(): array
    {
        return [
            'question_order' => 'integer',
            'question_id' => 'integer',
            'question_payload_json' => 'array',
        ];
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(ArenaRoom::class, 'room_id');
    }
}
