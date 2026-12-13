<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasFactory, Notifiable, HasApiTokens;

    protected $fillable = [
        'name',
        'email',
        'password',
        'google_id',
        'role',
        'permissions_json',
        'avatar_url',
        'bio',
        'phone',
        'birth_date',
        'xp_points',
        'streak_days',
        'longest_streak',
        'last_study_date',
        'last_checkin_date',
        'words_per_day',
        'is_locked',
        'theme_mode',
        'header_nav_json',
        'more_nav_order_json',
        'notebook_words_json',
    ];

    protected $hidden = [
        'password',
        'remember_token',
        'notebook_words_json',
    ];

    protected $appends = [
        'permissions',
    ];

    public static array $roleDefaultPermissions = [
        'admin' => [
            'manage_vocab', 'ai_generation', 'manage_curriculum',
            'manage_grammar', 'manage_phrases', 'manage_arena', 'manage_users', 'manage_roles',
            'reset_progress', 'view_reports', 'view_students', 'view_student_progress'
        ],
        'moderator' => [
            'manage_vocab', 'ai_generation', 'manage_curriculum',
            'manage_grammar', 'manage_phrases', 'manage_arena', 'view_reports'
        ],
        'editor' => [
            'manage_vocab', 'ai_generation', 'manage_grammar', 'manage_phrases'
        ],
        'tutor' => [
            'view_students', 'view_student_progress', 'view_reports'
        ],
        'user' => [
            'learn_curriculum', 'learn_daily', 'practice_voice', 'bookmark_words'
        ],
    ];

    public static function getRoleDefaultsMap(): array
    {
        $map = self::$roleDefaultPermissions;
        $overrides = AppSetting::getJson('rbac_role_packages', []);
        foreach ($overrides as $roleKey => $perms) {
            if (is_string($roleKey) && is_array($perms)) {
                $map[$roleKey] = array_values(array_unique($perms));
            }
        }
        return $map;
    }

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'birth_date' => 'date',
            'last_study_date' => 'date',
            'words_per_day' => 'integer',
            'xp_points' => 'integer',
            'streak_days' => 'integer',
            'is_locked' => 'boolean',
            'permissions_json' => 'array',
            'header_nav_json' => 'array',
            'more_nav_order_json' => 'array',
            'notebook_words_json' => 'array',
        ];
    }

    public function getPermissionsAttribute(): array
    {
        $defaultsMap = self::getRoleDefaultsMap();

        if ($this->isAdmin()) {
            return $defaultsMap['admin'];
        }

        $base = $defaultsMap[$this->role] ?? $defaultsMap['user'];
        if (!empty($this->permissions_json) && is_array($this->permissions_json)) {
            return array_values(array_unique(array_merge($base, $this->permissions_json)));
        }
        return $base;
    }

    public function hasPermission(string $permission): bool
    {
        if ($this->isAdmin()) {
            return true;
        }
        return in_array($permission, $this->permissions);
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin' || $this->email === 'cuongphung1810@gmail.com';
    }

    public function vocabularyProgress(): HasMany
    {
        return $this->hasMany(UserVocabularyProgress::class);
    }

    public function grammarProgress(): HasMany
    {
        return $this->hasMany(UserGrammarProgress::class);
    }

    public function curriculumProgress(): HasMany
    {
        return $this->hasMany(CurriculumUserProgress::class, 'user_id');
    }

    public function learningHistories(): HasMany
    {
        return $this->hasMany(LearningHistory::class, 'user_id');
    }

    public function quizHistories(): HasMany
    {
        return $this->hasMany(QuizHistory::class)->orderBy('created_at', 'desc');
    }

    public function quizRoomParticipants(): HasMany
    {
        return $this->hasMany(QuizRoomParticipant::class, 'user_id');
    }

    public function arenaRoomParticipants(): HasMany
    {
        return $this->hasMany(ArenaRoomParticipant::class, 'user_id');
    }

    public function audioSetting(): \Illuminate\Database\Eloquent\Relations\HasOne
    {
        return $this->hasOne(UserAudioSetting::class, 'user_id');
    }

    public function xpLogs(): HasMany
    {
        return $this->hasMany(UserXpLog::class, 'user_id')->orderByDesc('created_at');
    }

    public function dailyActivities(): HasMany
    {
        return $this->hasMany(UserDailyActivity::class, 'user_id')->orderByDesc('activity_date');
    }

    public function getXpAttribute(): int
    {
        return (int) ($this->xp_points ?? 0);
    }
}
