<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserLearningHistory extends Model
{
    protected $fillable = [
        'user_id',
        'activity_type',
        'reference_id',
        'title',
        'category',
        'route_path',
        'score',
        'total_items',
        'accuracy_percent',
        'progress_percent',
        'xp_earned',
        'status',
        'difficulty',
        'meta_json',
        'last_interacted_at',
    ];

    protected function casts(): array
    {
        return [
            'score' => 'integer',
            'total_items' => 'integer',
            'accuracy_percent' => 'float',
            'progress_percent' => 'integer',
            'xp_earned' => 'integer',
            'meta_json' => 'array',
            'last_interacted_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Upsert or create a clean unified activity history record for any learning action.
     */
    public static function recordActivity(
        int $userId,
        string $activityType,
        string $title,
        array $attributes = [],
        ?string $upsertReferenceId = null
    ): self {
        $payload = array_merge([
            'user_id' => $userId,
            'activity_type' => $activityType,
            'title' => $title,
            'category' => 'Học tập',
            'score' => 0,
            'total_items' => 0,
            'accuracy_percent' => 0,
            'progress_percent' => 0,
            'xp_earned' => 0,
            'status' => 'completed',
            'difficulty' => 'Trung bình',
            'last_interacted_at' => now(),
        ], $attributes);

        if ($upsertReferenceId !== null) {
            return static::updateOrCreate(
                [
                    'user_id' => $userId,
                    'activity_type' => $activityType,
                    'reference_id' => $upsertReferenceId,
                ],
                $payload
            );
        }

        return static::create($payload);
    }
}
