<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DailyStudyController;
use App\Http\Controllers\Api\TopicController;
use App\Http\Controllers\Api\GrammarController;
use App\Http\Controllers\Api\IpaController;
use App\Http\Controllers\Api\LearningTipController;
use App\Http\Controllers\Api\ProgressController;
use App\Http\Controllers\Api\DictionaryController;
use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\PhrasalVerbController;
use App\Http\Controllers\Api\CurriculumRoadmapController;
use App\Http\Controllers\Api\ArenaController;
use App\Http\Controllers\Api\ActivityController;
use App\Http\Controllers\Api\GoogleAuthController;
use App\Http\Controllers\Api\AiController;
use App\Http\Controllers\Api\DictationController;
use App\Http\Controllers\Api\HistoryController;
use App\Http\Controllers\Api\LearningHistoryController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\WritingController;
use App\Http\Controllers\Api\AudioSettingController;

// 0. Healthcheck (dùng cho Mobile App LAN & start-mobile.bat dò API)
Route::get('/health', function () {
    return response()->json([
        'status' => 'ok',
        'service' => 'OxVocab API',
        'timestamp' => now()->toIso8601String(),
    ]);
});

// 1. Authentication & Profile
Route::post('/auth/login', [AuthController::class, 'login']);
Route::post('/auth/register', [AuthController::class, 'register']);
Route::post('/auth/register-send-otp', [AuthController::class, 'sendRegisterOtp']);
Route::post('/auth/send-register-otp', [AuthController::class, 'sendRegisterOtp']);
Route::post('/auth/register-with-otp', [AuthController::class, 'registerWithOtp']);
Route::post('/auth/forgot-password-send-otp', [AuthController::class, 'sendForgotPasswordOtp']);
Route::post('/auth/send-forgot-password-otp', [AuthController::class, 'sendForgotPasswordOtp']);
Route::post('/auth/reset-password-with-otp', [AuthController::class, 'resetPasswordWithOtp']);
Route::post('/auth/reset-progress', [AuthController::class, 'resetMyProgress']);
Route::get('/auth/me', [AuthController::class, 'me']);
Route::post('/auth/profile', [AuthController::class, 'updateProfile']);
Route::post('/auth/logout', [AuthController::class, 'logout']);
Route::get('/profile/audio-settings', [AudioSettingController::class, 'show']);
Route::put('/profile/audio-settings', [AudioSettingController::class, 'update']);
Route::get('/profile/full-progress', [ActivityController::class, 'getFullProgress']);
Route::get('/users/{id}/public-profile', [ActivityController::class, 'getPublicProfile']);
Route::post('/activity/checkin', [ActivityController::class, 'dailyCheckin']);
Route::get('/rank/tiers', [ActivityController::class, 'getRankTiers']);
Route::match(['get', 'post'], '/tts/speak', [AudioSettingController::class, 'speakFallback']);

// 1.1 Google OAuth 2.0 Endpoints
Route::get('/auth/google/url', [GoogleAuthController::class, 'getAuthUrl']);
Route::get('/auth/google/redirect', [GoogleAuthController::class, 'redirect']);
Route::post('/auth/google/callback', [GoogleAuthController::class, 'handleApiCallback']);
Route::post('/auth/google/one-tap', [GoogleAuthController::class, 'handleApiCallback']);

// 2. Dynamic Daily Chunking (15 words = 200 days, 20 words = 150 days, 100% unlocked)
Route::get('/daily-study', [DailyStudyController::class, 'index']);
Route::get('/daily-study/day/{day}', [DailyStudyController::class, 'showDay']);
Route::get('/daily-study/quiz/{day}', [DailyStudyController::class, 'generateDayQuiz']);
Route::get('/daily-study/custom', [DailyStudyController::class, 'customMultiDay']);

// 3. Topic-based Roadmap (100% unlocked)
Route::get('/topics', [TopicController::class, 'index']);
Route::get('/topics/{idOrSlug}', [TopicController::class, 'show']);
Route::get('/topics/quiz/{idOrSlug}', [TopicController::class, 'generateTopicQuiz']);

// 4. Grammar Lessons (Chuyên đề Ngữ pháp)
Route::get('/grammars', [GrammarController::class, 'index']);
Route::post('/grammars/check-translation', [GrammarController::class, 'checkTranslation']);
Route::get('/grammars/{id}', [GrammarController::class, 'show']);
Route::post('/grammars/{id}/quiz', [GrammarController::class, 'submitQuiz']);
Route::get('/grammars/quiz/{id}', [GrammarController::class, 'getQuestions']);

// 4.1 Classroom Quiz Arena & 10-Tier Leaderboard (Đấu trường & BXH Liên Server)
Route::get('/leaderboard', [ArenaController::class, 'leaderboard']);
Route::get('/arena/leaderboard', [ArenaController::class, 'leaderboard']);
Route::get('/arena/rooms', [ArenaController::class, 'index']);
Route::post('/arena/rooms', [ArenaController::class, 'store']);
Route::post('/arena/rooms/join', [ArenaController::class, 'join']);
Route::post('/arena/rooms/{id}/join', [ArenaController::class, 'join']);
Route::get('/arena/rooms/{id}', [ArenaController::class, 'show']);
Route::post('/arena/rooms/{id}/sync', [ArenaController::class, 'syncRoom']);
Route::post('/arena/rooms/{id}/leave', [ArenaController::class, 'leave']);
Route::post('/arena/rooms/{id}/toggle-ready', [ArenaController::class, 'toggleReady']);
Route::put('/arena/rooms/{id}/settings', [ArenaController::class, 'updateSettings']);
Route::post('/arena/rooms/{id}/transfer-host', [ArenaController::class, 'transferHost']);
Route::post('/arena/rooms/{id}/kick', [ArenaController::class, 'kickPlayer']);
Route::post('/arena/rooms/{id}/chat', [ArenaController::class, 'sendChat']);
Route::post('/arena/rooms/{id}/start', [ArenaController::class, 'start']);
Route::post('/arena/rooms/{id}/answer', [ArenaController::class, 'submitAnswer']);

// 4.2 User Activity, Productivity Charts, Tree, History & Notebook Sync
Route::get('/user/study-stats', [ActivityController::class, 'getStudyStats']);
Route::get('/user/contribution-heatmap', [ActivityController::class, 'getContributionHeatmap']);
Route::get('/user/daily-dashboard', [ActivityController::class, 'getDailyDashboard']);
Route::get('/user/xp-logs', [ActivityController::class, 'getXpLogs']);
Route::get('/user/tree-state', [ActivityController::class, 'getTreeState']);
Route::post('/user/study-action', [ActivityController::class, 'logStudyAction']);
Route::get('/user/notebook', [ActivityController::class, 'getNotebook']);
Route::post('/user/notebook/sync', [ActivityController::class, 'syncNotebook']);
Route::get('/user/history', [HistoryController::class, 'index']);
Route::post('/user/history', [HistoryController::class, 'store']);
Route::delete('/user/history', [HistoryController::class, 'clearAll']);
Route::delete('/user/history/{id}', [HistoryController::class, 'destroy']);

// 4.3 Real-Time Learning Histories (All 5 Modules + Detailed Payloads) & Persistent Notifications
Route::get('/learning-history', [LearningHistoryController::class, 'index']);
Route::get('/learning-history/latest', [LearningHistoryController::class, 'latest']);
Route::get('/learning-history/{id}', [LearningHistoryController::class, 'show']);
Route::post('/learning-history', [LearningHistoryController::class, 'store']);
Route::delete('/learning-history', [LearningHistoryController::class, 'clearAll']);
Route::delete('/learning-history/{id}', [LearningHistoryController::class, 'destroy']);

Route::get('/notifications', [NotificationController::class, 'index']);
Route::get('/notifications/poll', [NotificationController::class, 'poll']);
Route::put('/notifications/read-all', [NotificationController::class, 'markAllRead']);
Route::delete('/notifications/clear-read', [NotificationController::class, 'clearRead']);
Route::put('/notifications/{id}/read', [NotificationController::class, 'markRead']);
Route::delete('/notifications/{id}', [NotificationController::class, 'destroy']);
Route::get('/cefr/overrides', [ActivityController::class, 'getCefrOverrides']);

// 5. 44 IPA Sounds
Route::get('/ipa-sounds', [IpaController::class, 'index']);

// 6. Learning Tips
Route::get('/learning-tips', [LearningTipController::class, 'index']);

// 7. Progress & Quiz Submissions
Route::post('/progress/quiz-submit', [ProgressController::class, 'submitQuiz']);
Route::post('/progress/word-status', [ProgressController::class, 'updateWordStatus']);

// 8. Phrasal Verbs & Collocations (Học theo Cụm từ)
Route::get('/phrasal-verbs', [PhrasalVerbController::class, 'index']);
Route::get('/phrasal-verbs/methods', [PhrasalVerbController::class, 'getMethods']);
Route::get('/phrasal-verbs/exercises', [PhrasalVerbController::class, 'getExercises']);
Route::post('/phrasal-verbs/check-exercise', [PhrasalVerbController::class, 'checkExercise']);
Route::get('/phrasal-verbs/stats', [PhrasalVerbController::class, 'getStats']);
Route::post('/phrasal-verbs/status', [PhrasalVerbController::class, 'updateStatus']);
Route::post('/phrasal-verbs', [PhrasalVerbController::class, 'store']);
Route::put('/phrasal-verbs/{id}', [PhrasalVerbController::class, 'update']);
Route::delete('/phrasal-verbs/{id}', [PhrasalVerbController::class, 'destroy']);

// 9. Dictionary Search (3000+ words) & Aliases
Route::get('/dictionary/search', [DictionaryController::class, 'search']);
Route::get('/dictionary/lookup', [DictionaryController::class, 'lookup']);
Route::get('/vocabulary/search', [DictionaryController::class, 'search']);

// 10. Gemini AI Integration (Chatbot & Assistant for Students & Admin)
Route::post('/ai/chat', [AiController::class, 'chat']);
Route::post('/ai/explain', [AiController::class, 'explain']);
Route::post('/ai/translate', [AiController::class, 'translate']);
Route::get('/ai/sessions', [AiController::class, 'listSessions']);
Route::post('/ai/sessions', [AiController::class, 'createSession']);
Route::get('/ai/sessions/{id}', [AiController::class, 'showSession']);
Route::delete('/ai/sessions/{id}', [AiController::class, 'destroySession']);
Route::post('/ai/generate-examples', [AdminController::class, 'generateAiExamples']);

// 10.1 Dictation (Nghe chép chính tả & Lưu tiến độ)
Route::get('/dictation/categories', [DictationController::class, 'getCategories']);
Route::get('/dictation/lessons', [DictationController::class, 'getLessons']);
Route::get('/dictation/progress', [DictationController::class, 'getProgress']);
Route::post('/dictation/progress', [DictationController::class, 'saveProgress']);
Route::get('/dictation/lesson/{slug}', [DictationController::class, 'getLesson']);
Route::post('/dictation/submit-challenge', [DictationController::class, 'submitChallenge']);

// 10.2 Writing Studio (Luyện viết Canvas HiDPI & Viết câu + Lưu tiến độ)
Route::get('/writing/lessons', [WritingController::class, 'getLessons']);
Route::get('/writing/progress', [WritingController::class, 'getProgress']);
Route::post('/writing/progress', [WritingController::class, 'saveProgress']);
Route::post('/writing/evaluate', [WritingController::class, 'evaluateSentence']);

// 11. NEW CURRICULUM ROADMAP (Lộ trình 25 Chủ đề Chuyên sâu từ 25 files CSV x 10 Giai đoạn x 200 câu)
Route::get('/curriculum', [CurriculumRoadmapController::class, 'index']);
Route::get('/curriculum/{topicId}/all-terms', [CurriculumRoadmapController::class, 'getAllTopicTerms']);
Route::get('/curriculum/{idOrSlug}', [CurriculumRoadmapController::class, 'show']);
Route::get('/curriculum/{topicId}/stage/{stageNum}', [CurriculumRoadmapController::class, 'getStage']);
Route::post('/curriculum/stage-submit', [CurriculumRoadmapController::class, 'submitStage']);
Route::post('/curriculum/term-status', [CurriculumRoadmapController::class, 'updateTermStatus']);

// 12. Admin Dashboard Management & Role Permissions
Route::prefix('admin')->group(function () {
    Route::get('/stats', [AdminController::class, 'getDashboardStats']);
    Route::get('/users', [AdminController::class, 'getUsers']);
    Route::get('/users/{id}', [AdminController::class, 'getUserDetails']);
    Route::get('/users/{id}/learning-history', [LearningHistoryController::class, 'adminUserHistory']);
    Route::post('/notifications/broadcast', [NotificationController::class, 'adminBroadcast']);
    Route::post('/users', [AdminController::class, 'createUser']);
    Route::put('/users/{id}', [AdminController::class, 'updateUser']);
    Route::delete('/users/{id}', [AdminController::class, 'deleteUser']);
    Route::post('/users/{id}/reset-progress', [AdminController::class, 'resetUserProgress']);
    Route::post('/users/{id}/toggle-lock', [AdminController::class, 'toggleLockUser']);
    Route::get('/permissions', [AdminController::class, 'getPermissionsList']);
    Route::put('/roles/{roleKey}', [AdminController::class, 'updateRolePackage']);
    Route::put('/users/{id}/role-permissions', [AdminController::class, 'updateUserRoleAndPermissions']);

    Route::get('/vocabularies', [AdminController::class, 'getVocabularies']);
    Route::post('/vocabularies', [AdminController::class, 'createVocabulary']);
    Route::put('/vocabularies/{id}', [AdminController::class, 'updateVocabulary']);
    Route::delete('/vocabularies/{id}', [AdminController::class, 'deleteVocabulary']);
    Route::post('/cefr/overrides', [AdminController::class, 'saveCefrOverrides']);

    Route::post('/grammars', [AdminController::class, 'createGrammar']);
    Route::put('/grammars/{id}', [AdminController::class, 'updateGrammar']);
    Route::delete('/grammars/{id}', [AdminController::class, 'deleteGrammar']);

    // Admin Dictation & Writing Sync Management
    Route::post('/dictation/lessons', [DictationController::class, 'adminSaveLesson']);
    Route::delete('/dictation/lessons/{id}', [DictationController::class, 'adminDeleteLesson']);
    Route::post('/writing/lessons', [WritingController::class, 'adminSaveLesson']);
    Route::delete('/writing/lessons/{id}', [WritingController::class, 'adminDeleteLesson']);

    // Admin Curriculum Management
    Route::get('/curriculum/topics', [CurriculumRoadmapController::class, 'adminGetTopics']);
    Route::put('/curriculum/topics/{id}', [CurriculumRoadmapController::class, 'adminUpdateTopic']);
    Route::get('/curriculum/topics/{id}/terms', [CurriculumRoadmapController::class, 'adminGetTerms']);
    Route::post('/curriculum/terms', [CurriculumRoadmapController::class, 'adminCreateTerm']);
    Route::put('/curriculum/terms/{id}', [CurriculumRoadmapController::class, 'adminUpdateTerm']);
    Route::delete('/curriculum/terms/{id}', [CurriculumRoadmapController::class, 'adminDeleteTerm']);

    // Admin Arena Quiz Room Management & Question Bank
    Route::get('/arena/rooms', [ArenaController::class, 'adminIndex']);
    Route::post('/arena/rooms/{id}/close', [ArenaController::class, 'closeRoom']);
    Route::delete('/arena/rooms/{id}', [ArenaController::class, 'destroy']);
    Route::get('/arena/questions', [ArenaController::class, 'adminGetQuestions']);
    Route::post('/arena/questions', [ArenaController::class, 'adminSaveQuestion']);
    Route::delete('/arena/questions/{id}', [ArenaController::class, 'adminDeleteQuestion']);

    // Admin System Settings (AI Tutor & Audio Defaults)
    Route::get('/system-settings', [AdminController::class, 'getSystemSettings']);
    Route::put('/system-settings', [AdminController::class, 'saveSystemSettings']);
});
