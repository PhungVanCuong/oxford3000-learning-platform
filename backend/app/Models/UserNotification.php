<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserNotification extends Model
{
    protected $table = 'user_notifications';

    protected $fillable = [
        'user_id',
        'category',
        'level',
        'title',
        'message',
        'xp_amount',
        'module_type',
        'reference_id',
        'metadata_json',
        'action_url',
        'is_read',
        'read_at',
        'created_at',
        'updated_at',
    ];

    protected function casts(): array
    {
        return [
            'xp_amount' => 'integer',
            'metadata_json' => 'array',
            'is_read' => 'boolean',
            'read_at' => 'datetime',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
