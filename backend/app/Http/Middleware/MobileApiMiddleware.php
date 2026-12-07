<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\Response;

/**
 * Chuẩn hóa kết nối REST API cho Mobile App (Expo Go LAN / Tunnel) & Web SPA.
 * - Xử lý preflight OPTIONS trả HTTP 200 kèm headers CORS đầy đủ.
 * - Giải mã Bearer Sanctum Token lên $request->setUserResolver() cho cả route public-optional.
 * - Trả kèm header Authorization trong CORS Allow/Expose để client đọc/ghi an toàn.
 */
class MobileApiMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        $origin = (string) $request->headers->get('Origin', '*');

        if ($request->isMethod('OPTIONS')) {
            return $this->applyCorsHeaders(response('', 200), $origin);
        }

        // Cho phép các route không gắn auth:sanctum (Dashboard, Dictionary, Roadmap, Vocab...) vẫn nhận diện user qua Bearer Token
        if ($request->bearerToken() && ! $request->user()) {
            $sanctumUser = auth('sanctum')->user();
            if (! $sanctumUser) {
                $accessToken = PersonalAccessToken::findToken($request->bearerToken());
                if ($accessToken && (! $accessToken->expires_at || $accessToken->expires_at->isFuture())) {
                    $sanctumUser = $accessToken->tokenable;
                }
            }
            if ($sanctumUser) {
                $request->setUserResolver(static fn () => $sanctumUser);
            }
        }

        $response = $next($request);

        return $this->applyCorsHeaders($response, $origin);
    }

    private function applyCorsHeaders(Response $response, string $origin): Response
    {
        $allowOrigin = $origin !== '' ? $origin : '*';

        if (! $response->headers->has('Access-Control-Allow-Origin')) {
            $response->headers->set('Access-Control-Allow-Origin', $allowOrigin);
        }
        $response->headers->set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
        $response->headers->set(
            'Access-Control-Allow-Headers',
            'Origin, Content-Type, Accept, Authorization, X-Requested-With, X-CSRF-TOKEN, X-XSRF-TOKEN'
        );
        $response->headers->set('Access-Control-Expose-Headers', 'Authorization, Content-Type');

        if ($allowOrigin !== '*') {
            $response->headers->set('Access-Control-Allow-Credentials', 'true');
            $response->headers->set('Vary', 'Origin');
        }

        return $response;
    }
}
