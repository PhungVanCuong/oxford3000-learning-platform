<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppSetting;
use App\Models\User;
use App\Models\UserAudioSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\PersonalAccessToken;

class AudioSettingController extends Controller
{
    public const VALID_EMOTIONS = ['cute', 'cheerful', 'tutor', 'warm', 'calm', 'energetic'];

    private function resolveUser(Request $request): ?User
    {
        $user = auth('sanctum')->user() ?? $request->user();
        if (!$user && ($token = $request->bearerToken())) {
            $accessToken = PersonalAccessToken::findToken($token);
            if ($accessToken) {
                $user = $accessToken->tokenable;
            }
        }
        return $user;
    }

    private function defaultConfig(): array
    {
        $sys = AppSetting::getJson('default_audio_settings', []);
        return [
            'en_voice' => $sys['en_voice'] ?? '',
            'vi_voice' => $sys['vi_voice'] ?? '',
            'en_gender' => $sys['en_gender'] ?? 'female',
            'vi_gender' => $sys['vi_gender'] ?? 'female',
            'emotion_style' => $sys['emotion_style'] ?? 'cute',
            'speech_rate' => isset($sys['speech_rate']) ? (float) $sys['speech_rate'] : 1.0,
            'speech_pitch' => isset($sys['speech_pitch']) ? (float) $sys['speech_pitch'] : 1.05,
            'speech_volume' => isset($sys['speech_volume']) ? (float) $sys['speech_volume'] : 1.0,
            'auto_play' => isset($sys['auto_play']) ? (bool) $sys['auto_play'] : true,
            'sound_effects' => isset($sys['sound_effects']) ? (bool) $sys['sound_effects'] : true,
        ];
    }

    /**
     * GET /api/profile/audio-settings
     */
    public function show(Request $request)
    {
        $user = $this->resolveUser($request);
        $defaults = $this->defaultConfig();

        if (!$user) {
            return response()->json([
                'status' => 'success',
                'data' => array_merge($defaults, ['is_guest' => true]),
            ])->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        }

        $setting = UserAudioSetting::where('user_id', $user->id)->first();
        $data = $setting ? [
            'en_voice' => $setting->en_voice ?? $defaults['en_voice'],
            'vi_voice' => $setting->vi_voice ?? $defaults['vi_voice'],
            'en_gender' => $setting->en_gender ?: $defaults['en_gender'],
            'vi_gender' => $setting->vi_gender ?: $defaults['vi_gender'],
            'emotion_style' => $setting->emotion_style ?: $defaults['emotion_style'],
            'speech_rate' => (float) ($setting->speech_rate ?? $defaults['speech_rate']),
            'speech_pitch' => (float) ($setting->speech_pitch ?? $defaults['speech_pitch']),
            'speech_volume' => (float) ($setting->speech_volume ?? $defaults['speech_volume']),
            'auto_play' => (bool) $setting->auto_play,
            'sound_effects' => (bool) $setting->sound_effects,
            'updated_at' => $setting->updated_at ? $setting->updated_at->toIso8601String() : null,
            'is_guest' => false,
        ] : array_merge($defaults, ['is_guest' => false]);

        return response()->json([
            'status' => 'success',
            'data' => $data,
        ])->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    }

    /**
     * PUT /api/profile/audio-settings
     */
    public function update(Request $request)
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Bạn cần đăng nhập để lưu cài đặt giọng đọc theo hồ sơ.',
            ], 401);
        }

        // Normalize optional camelCase payloads from older mobile clients seamlessly
        $request->merge([
            'en_voice' => $request->input('en_voice', $request->input('enVoice')),
            'vi_voice' => $request->input('vi_voice', $request->input('viVoice')),
            'en_gender' => $request->input('en_gender', $request->input('enGender')),
            'vi_gender' => $request->input('vi_gender', $request->input('viGender')),
            'emotion_style' => $request->input('emotion_style', $request->input('emotionStyle')),
            'speech_rate' => $request->input('speech_rate', $request->input('speechRate')),
            'speech_pitch' => $request->input('speech_pitch', $request->input('speechPitch')),
            'speech_volume' => $request->input('speech_volume', $request->input('speechVolume')),
            'auto_play' => $request->input('auto_play', $request->input('autoPlay')),
            'sound_effects' => $request->input('sound_effects', $request->input('soundEffects')),
        ]);

        $validated = $request->validate([
            'en_voice' => 'nullable|string|max:191',
            'vi_voice' => 'nullable|string|max:191',
            'en_gender' => 'nullable|string|in:female,male',
            'vi_gender' => 'nullable|string|in:female,male',
            'emotion_style' => 'nullable|string|in:cute,cheerful,tutor,warm,calm,energetic',
            'speech_rate' => 'nullable|numeric|min:0.5|max:2.0',
            'speech_pitch' => 'nullable|numeric|min:0.5|max:1.5',
            'speech_volume' => 'nullable|numeric|min:0|max:1',
            'auto_play' => 'nullable|boolean',
            'sound_effects' => 'nullable|boolean',
        ]);

        $prev = UserAudioSetting::where('user_id', $user->id)->first();
        $setting = UserAudioSetting::updateOrCreate(
            ['user_id' => $user->id],
            [
                'en_voice' => $validated['en_voice'] ?? ($prev->en_voice ?? ''),
                'vi_voice' => $validated['vi_voice'] ?? ($prev->vi_voice ?? ''),
                'en_gender' => $validated['en_gender'] ?? ($prev->en_gender ?? 'female'),
                'vi_gender' => $validated['vi_gender'] ?? ($prev->vi_gender ?? 'female'),
                'emotion_style' => $validated['emotion_style'] ?? ($prev->emotion_style ?? 'cute'),
                'speech_rate' => round((float) ($validated['speech_rate'] ?? ($prev->speech_rate ?? 1.0)), 2),
                'speech_pitch' => round((float) ($validated['speech_pitch'] ?? ($prev->speech_pitch ?? 1.05)), 2),
                'speech_volume' => round((float) ($validated['speech_volume'] ?? ($prev->speech_volume ?? 1.0)), 2),
                'auto_play' => array_key_exists('auto_play', $validated) && $validated['auto_play'] !== null
                    ? (bool) $validated['auto_play']
                    : ($prev ? (bool) $prev->auto_play : true),
                'sound_effects' => array_key_exists('sound_effects', $validated) && $validated['sound_effects'] !== null
                    ? (bool) $validated['sound_effects']
                    : ($prev ? (bool) $prev->sound_effects : true),
            ]
        );

        $emotionLabels = [
            'cute' => 'Dễ thương',
            'cheerful' => 'Vui vẻ',
            'tutor' => 'Gia sư chuẩn mực',
            'warm' => 'Ấm áp',
            'calm' => 'Chậm rãi luyện nghe',
            'energetic' => 'Hào hứng',
        ];
        $enG = $setting->en_gender === 'male' ? 'Nam' : 'Nữ';
        $viG = $setting->vi_gender === 'male' ? 'Nam' : 'Nữ';
        $emoLabel = $emotionLabels[$setting->emotion_style] ?? $setting->emotion_style;

        $notif = \App\Services\NotificationService::push($user->id, [
            'category' => 'edit',
            'level' => 'info',
            'title' => 'Đã cập nhật giọng đọc Anh–Việt',
            'message' => "Anh ({$enG}) • Việt ({$viG}) • Cảm xúc: {$emoLabel} • Tốc độ {$setting->speech_rate}x",
            'action_url' => '/profile',
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Đã lưu và đồng bộ giọng đọc biểu cảm Anh–Việt!',
            'notification' => $notif,
            'unread_count' => \App\Services\NotificationService::getUnreadCount($user->id),
            'data' => [
                'en_voice' => $setting->en_voice ?? '',
                'vi_voice' => $setting->vi_voice ?? '',
                'en_gender' => $setting->en_gender ?? 'female',
                'vi_gender' => $setting->vi_gender ?? 'female',
                'emotion_style' => $setting->emotion_style ?? 'cute',
                'speech_rate' => (float) $setting->speech_rate,
                'speech_pitch' => (float) $setting->speech_pitch,
                'speech_volume' => (float) $setting->speech_volume,
                'auto_play' => (bool) $setting->auto_play,
                'sound_effects' => (bool) $setting->sound_effects,
                'updated_at' => $setting->updated_at ? $setting->updated_at->toIso8601String() : null,
                'notification' => $notif,
            ],
        ])->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    }

    /**
     * Bilingual TTS Proxy with lightweight disk cache (supports GET & POST).
     * GET/POST /api/tts/speak (accepts q or text, lang, gender, emotion, rate)
     */
    public function speakFallback(Request $request)
    {
        if (function_exists('session_write_close')) {
            @session_write_close();
        }

        $text = trim((string) ($request->input('text', $request->query('q', $request->query('text', '')))));
        $lang = strtolower(trim((string) ($request->input('lang', $request->query('lang', 'vi-VN')))));
        $gender = strtolower(trim((string) ($request->input('gender', $request->query('gender', 'female')))));
        $emotion = strtolower(trim((string) ($request->input('emotion', $request->query('emotion', 'cute')))));
        $rate = max(0.5, min(2.0, (float) ($request->input('rate', $request->query('rate', 1.0)))));

        if ($text === '') {
            return response()->json([
                'status' => 'empty',
                'fallback_native' => true,
            ], 200);
        }

        $text = mb_substr($text, 0, 220, 'UTF-8');
        $tl = str_starts_with($lang, 'vi')
            ? 'vi'
            : (str_contains($lang, 'gb') ? 'en-GB' : (str_contains($lang, 'au') ? 'en-AU' : 'en'));

        $cacheDir = storage_path('app/tts_cache');
        if (!File::isDirectory($cacheDir)) {
            @File::makeDirectory($cacheDir, 0755, true);
        }

        $cacheKey = md5($tl . '|' . $gender . '|' . $text);
        $cacheFile = $cacheDir . DIRECTORY_SEPARATOR . $cacheKey . '.mp3';

        if (File::exists($cacheFile) && (time() - File::lastModified($cacheFile)) < 86400 * 7) {
            return response(File::get($cacheFile), 200, [
                'Content-Type' => 'audio/mpeg',
                'Cache-Control' => 'public, max-age=86400',
                'X-TTS-Cache' => 'HIT',
                'X-TTS-Lang' => $tl,
                'X-TTS-Gender' => $gender,
                'X-TTS-Emotion' => $emotion,
                'X-TTS-Rate' => (string) $rate,
            ]);
        }

        try {
            $resp = Http::timeout(4)
                ->withHeaders([
                    'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
                    'Referer' => 'https://translate.google.com/',
                ])
                ->get('https://translate.google.com/translate_tts', [
                    'ie' => 'UTF-8',
                    'client' => 'tw-ob',
                    'tl' => $tl,
                    'q' => $text,
                ]);

            if ($resp->successful() && strlen($resp->body()) > 64) {
                @File::put($cacheFile, $resp->body());
                return response($resp->body(), 200, [
                    'Content-Type' => 'audio/mpeg',
                    'Cache-Control' => 'public, max-age=86400',
                    'X-TTS-Cache' => 'MISS',
                    'X-TTS-Lang' => $tl,
                    'X-TTS-Gender' => $gender,
                    'X-TTS-Emotion' => $emotion,
                    'X-TTS-Rate' => (string) $rate,
                ]);
            }
        } catch (\Throwable $e) {
            // Fall through to structured fallback metadata
        }

        if ($request->isMethod('post') || $request->expectsJson()) {
            return response()->json([
                'status' => 'fallback',
                'fallback_native' => true,
                'lang' => $tl,
                'gender' => $gender,
                'emotion' => $emotion,
                'rate' => $rate,
            ], 200);
        }

        return response('', 204);
    }
}
