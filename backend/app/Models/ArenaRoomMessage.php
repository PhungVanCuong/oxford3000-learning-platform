<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ArenaRoomMessage extends Model
{
    protected $fillable = [
        'room_id',
        'user_id',
        'message',
    ];

    public function room(): BelongsTo
    {
        return $this->belongsTo(ArenaRoom::class, 'room_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
