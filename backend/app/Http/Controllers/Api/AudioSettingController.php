<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppSetting;
use App\Models\User;
use App\Models\UserAudioSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\PersonalAccessToken;

class AudioSettingController extends Controller
{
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
            'speech_rate' => isset($sys['speech_rate']) ? (float) $sys['speech_rate'] : 1.0,
            'speech_pitch' => isset($sys['speech_pitch']) ? (float) $sys['speech_pitch'] : 1.0,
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

        $validated = $request->validate([
            'en_voice' => 'nullable|string|max:191',
            'vi_voice' => 'nullable|string|max:191',
            'speech_rate' => 'nullable|numeric|min:0.5|max:1.75',
            'speech_pitch' => 'nullable|numeric|min:0.5|max:1.5',
            'speech_volume' => 'nullable|numeric|min:0|max:1',
            'auto_play' => 'nullable|boolean',
            'sound_effects' => 'nullable|boolean',
        ]);

        $setting = UserAudioSetting::updateOrCreate(
            ['user_id' => $user->id],
            [
                'en_voice' => $validated['en_voice'] ?? '',
                'vi_voice' => $validated['vi_voice'] ?? '',
                'speech_rate' => round((float) ($validated['speech_rate'] ?? 1.0), 2),
                'speech_pitch' => round((float) ($validated['speech_pitch'] ?? 1.0), 2),
                'speech_volume' => round((float) ($validated['speech_volume'] ?? 1.0), 2),
                'auto_play' => array_key_exists('auto_play', $validated) ? (bool) $validated['auto_play'] : true,
                'sound_effects' => array_key_exists('sound_effects', $validated) ? (bool) $validated['sound_effects'] : true,
            ]
        );

        return response()->json([
            'status' => 'success',
            'message' => 'Đã lưu và đồng bộ cài đặt giọng đọc lên tài khoản!',
            'data' => [
                'en_voice' => $setting->en_voice ?? '',
                'vi_voice' => $setting->vi_voice ?? '',
                'speech_rate' => (float) $setting->speech_rate,
                'speech_pitch' => (float) $setting->speech_pitch,
                'speech_volume' => (float) $setting->speech_volume,
                'auto_play' => (bool) $setting->auto_play,
                'sound_effects' => (bool) $setting->sound_effects,
                'updated_at' => $setting->updated_at ? $setting->updated_at->toIso8601String() : null,
            ],
        ])->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    }

    /**
     * Lightweight Vietnamese/English TTS fallback proxy when a device lacks native vi-VN voices.
     * GET /api/tts/speak?lang=vi-VN&q=...
     */
    public function speakFallback(Request $request)
    {
        $text = trim((string) $request->query('q', ''));
        $lang = strtolower(trim((string) $request->query('lang', 'vi-VN')));
        $tl = str_starts_with($lang, 'vi') ? 'vi' : (str_contains($lang, 'gb') ? 'en-GB' : 'en');

        if ($text === '') {
            return response('', 204);
        }

        $text = mb_substr($text, 0, 220, 'UTF-8');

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
                return response($resp->body(), 200, [
                    'Content-Type' => 'audio/mpeg',
                    'Cache-Control' => 'public, max-age=86400',
                ]);
            }
        } catch (\Throwable $e) {
            // Silent graceful fallback
        }

        return response('', 204);
    }
}
