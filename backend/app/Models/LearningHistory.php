<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LearningHistory extends Model
{
    protected $table = 'learning_histories';

    protected $fillable = [
        'user_id',
        'module_type',
        'sub_type',
        'reference_id',
        'title',
        'subtitle',
        'status',
        'score',
        'max_score',
        'correct_count',
        'total_items',
        'accuracy_percent',
        'duration_seconds',
        'xp_earned',
        'detail_payload',
        'action_url',
        'created_at',
        'updated_at',
    ];

    protected function casts(): array
    {
        return [
            'score' => 'float',
            'max_score' => 'float',
            'correct_count' => 'integer',
            'total_items' => 'integer',
            'accuracy_percent' => 'float',
            'duration_seconds' => 'integer',
            'xp_earned' => 'integer',
            'detail_payload' => 'array',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
