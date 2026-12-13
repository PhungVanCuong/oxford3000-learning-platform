<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserAudioSetting extends Model
{
    protected $fillable = [
        'user_id',
        'en_voice',
        'vi_voice',
        'en_gender',
        'vi_gender',
        'emotion_style',
        'speech_rate',
        'speech_pitch',
        'speech_volume',
        'auto_play',
        'sound_effects',
    ];

    protected function casts(): array
    {
        return [
            'speech_rate' => 'float',
            'speech_pitch' => 'float',
            'speech_volume' => 'float',
            'auto_play' => 'boolean',
            'sound_effects' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
