<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AiChatMessage;
use App\Models\AiChatSession;
use App\Models\AppSetting;
use App\Models\User;
use App\Services\GeminiApiService;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;

class AiController extends Controller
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

    /**
     * Contextual Multi-turn AI Tutor Chat
     * POST /api/ai/chat
     */
    public function chat(Request $request, GeminiApiService $gemini)
    {
        $validated = $request->validate([
            'message' => 'required|string|max:3000',
            'history' => 'nullable|array|max:20',
            'session_id' => 'nullable|integer',
            'page_context' => 'nullable|array',
        ]);

        $user = $this->resolveUser($request);
        $message = trim($validated['message']);
        $pageContext = $validated['page_context'] ?? [];
        $aiConfig = AppSetting::getJson('system_ai_config', []);
        $session = null;
        $history = $validated['history'] ?? [];

        if ($user) {
            if (!empty($validated['session_id'])) {
                $session = AiChatSession::where('id', $validated['session_id'])
                    ->where('user_id', $user->id)
                    ->first();
            }

            if (!$session) {
                $session = AiChatSession::create([
                    'user_id' => $user->id,
                    'title' => mb_substr($message, 0, 75, 'UTF-8'),
                    'context_type' => (string) ($pageContext['context_type'] ?? $pageContext['route'] ?? 'general'),
                    'context_id' => isset($pageContext['context_id']) ? (string) $pageContext['context_id'] : null,
                ]);
            }

            // Load recent DB conversation turns so multi-turn memory is guaranteed
            $dbTurns = AiChatMessage::where('session_id', $session->id)
                ->orderByDesc('id')
                ->take(12)
                ->get()
                ->reverse()
                ->values();

            if ($dbTurns->isNotEmpty()) {
                $history = $dbTurns->map(fn ($m) => [
                    'role' => $m->role === 'user' ? 'user' : 'model',
                    'content' => $m->content,
                ])->toArray();
            }

            AiChatMessage::create([
                'session_id' => $session->id,
                'role' => 'user',
                'content' => $message,
            ]);
        }

        $result = $gemini->chatAssistant($message, $history, $pageContext, $aiConfig);

        if ($session && !empty($result['reply'])) {
            AiChatMessage::create([
                'session_id' => $session->id,
                'role' => 'assistant',
                'content' => (string) $result['reply'],
            ]);
            $session->touch();
        }

        return response()->json([
            'status' => 'success',
            'data' => array_merge($result, [
                'session_id' => $session?->id,
                'session' => $session,
            ]),
        ])->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    }

    /**
     * Quick word/phrase explanation endpoint (accepts both 'text' and legacy 'word')
     * POST /api/ai/explain
     */
    public function explain(Request $request, GeminiApiService $gemini)
    {
        $validated = $request->validate([
            'text' => 'required_without:word|nullable|string|max:1000',
            'word' => 'required_without:text|nullable|string|max:1000',
            'direction' => 'nullable|in:auto,en2vi,vi2en',
        ]);

        $input = trim((string) ($validated['text'] ?? $validated['word'] ?? ''));
        if (!empty($validated['word']) && empty($validated['text'])) {
            $result = $gemini->translateAndExplain($input, (string) ($validated['direction'] ?? 'auto'));
        } else {
            $result = $gemini->explainOrCorrect($input);
        }

        return response()->json([
            'status' => 'success',
            'data' => $result,
        ]);
    }

    /**
     * Bidirectional EN <-> VI AI Translation & Detailed Analysis
     * POST /api/ai/translate
     */
    public function translate(Request $request, GeminiApiService $gemini)
    {
        $validated = $request->validate([
            'text' => 'required|string|max:800',
            'direction' => 'nullable|in:auto,en2vi,vi2en',
        ]);

        $result = $gemini->translateAndExplain(
            trim($validated['text']),
            (string) ($validated['direction'] ?? 'auto')
        );

        return response()->json([
            'status' => 'success',
            'data' => $result,
        ]);
    }

    /**
     * GET /api/ai/sessions
     */
    public function listSessions(Request $request)
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json([
                'status' => 'success',
                'data' => ['sessions' => []],
            ]);
        }

        $sessions = AiChatSession::where('user_id', $user->id)
            ->withCount('messages')
            ->orderByDesc('updated_at')
            ->take(30)
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => ['sessions' => $sessions],
        ])->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    }

    /**
     * POST /api/ai/sessions
     */
    public function createSession(Request $request)
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'Bạn cần đăng nhập.'], 401);
        }

        $validated = $request->validate([
            'title' => 'nullable|string|max:255',
            'context_type' => 'nullable|string|max:64',
            'context_id' => 'nullable|string|max:128',
        ]);

        $session = AiChatSession::create([
            'user_id' => $user->id,
            'title' => $validated['title'] ?: 'Cuộc trò chuyện mới',
            'context_type' => $validated['context_type'] ?? 'general',
            'context_id' => $validated['context_id'] ?? null,
        ]);

        return response()->json([
            'status' => 'success',
            'data' => $session,
        ], 201);
    }

    /**
     * GET /api/ai/sessions/{id}
     */
    public function showSession(Request $request, int $id)
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'Unauthorized'], 401);
        }

        $session = AiChatSession::where('id', $id)
            ->where('user_id', $user->id)
            ->with('messages')
            ->firstOrFail();

        return response()->json([
            'status' => 'success',
            'data' => $session,
        ])->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    }

    /**
     * DELETE /api/ai/sessions/{id}
     */
    public function destroySession(Request $request, int $id)
    {
        $user = $this->resolveUser($request);
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'Unauthorized'], 401);
        }

        $deleted = AiChatSession::where('id', $id)
            ->where('user_id', $user->id)
            ->delete();

        return response()->json([
            'status' => 'success',
            'deleted' => $deleted > 0,
        ]);
    }
}
