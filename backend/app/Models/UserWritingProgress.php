<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserWritingProgress extends Model
{
    protected $table = 'user_writing_progress';

    protected $fillable = [
        'user_id',
        'lesson_id',
        'lesson_title',
        'mode',
        'completed_items_json',
        'completed_count',
        'total_items',
        'progress_percent',
        'best_score',
        'last_stroke_count',
        'status',
        'last_practiced_at',
    ];

    protected function casts(): array
    {
        return [
            'completed_items_json' => 'array',
            'completed_count' => 'integer',
            'total_items' => 'integer',
            'progress_percent' => 'integer',
            'best_score' => 'integer',
            'last_stroke_count' => 'integer',
            'last_practiced_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
