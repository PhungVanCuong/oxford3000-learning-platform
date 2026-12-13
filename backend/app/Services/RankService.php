<?php

namespace App\Services;

class RankService
{
    /**
     * 10-Tier League-of-Legends-inspired Rank Tiers (shared contract with Web & Mobile).
     */
    public const TIERS = [
        [
            'index' => 1,
            'key' => 'iron',
            'name' => 'Iron',
            'name_vi' => 'Sắt',
            'min' => 0,
            'max' => 499,
            'has_divisions' => true,
            'primary' => '#5C5852',
            'secondary' => '#8C857B',
            'glow' => 'rgba(140, 133, 123, 0.28)',
            'badge_emoji' => '🛡️',
        ],
        [
            'index' => 2,
            'key' => 'bronze',
            'name' => 'Bronze',
            'name_vi' => 'Đồng',
            'min' => 500,
            'max' => 1499,
            'has_divisions' => true,
            'primary' => '#8C5230',
            'secondary' => '#CD7F4E',
            'glow' => 'rgba(205, 127, 78, 0.32)',
            'badge_emoji' => '🥉',
        ],
        [
            'index' => 3,
            'key' => 'silver',
            'name' => 'Silver',
            'name_vi' => 'Bạc',
            'min' => 1500,
            'max' => 3499,
            'has_divisions' => true,
            'primary' => '#7B8FA1',
            'secondary' => '#D6E4F0',
            'glow' => 'rgba(214, 228, 240, 0.34)',
            'badge_emoji' => '🥈',
        ],
        [
            'index' => 4,
            'key' => 'gold',
            'name' => 'Gold',
            'name_vi' => 'Vàng',
            'min' => 3500,
            'max' => 6999,
            'has_divisions' => true,
            'primary' => '#B8860B',
            'secondary' => '#FACC15',
            'glow' => 'rgba(250, 204, 21, 0.36)',
            'badge_emoji' => '🌟',
        ],
        [
            'index' => 5,
            'key' => 'platinum',
            'name' => 'Platinum',
            'name_vi' => 'Bạch Kim',
            'min' => 7000,
            'max' => 11999,
            'has_divisions' => true,
            'primary' => '#0F766E',
            'secondary' => '#2DD4BF',
            'glow' => 'rgba(45, 212, 191, 0.38)',
            'badge_emoji' => '🏅',
        ],
        [
            'index' => 6,
            'key' => 'emerald',
            'name' => 'Emerald',
            'name_vi' => 'Lục Bảo',
            'min' => 12000,
            'max' => 19999,
            'has_divisions' => true,
            'primary' => '#059669',
            'secondary' => '#34D399',
            'glow' => 'rgba(52, 211, 153, 0.42)',
            'badge_emoji' => '❇️',
        ],
        [
            'index' => 7,
            'key' => 'diamond',
            'name' => 'Diamond',
            'name_vi' => 'Kim Cương',
            'min' => 20000,
            'max' => 31999,
            'has_divisions' => true,
            'primary' => '#4338CA',
            'secondary' => '#818CF8',
            'glow' => 'rgba(129, 140, 248, 0.45)',
            'badge_emoji' => '💠',
        ],
        [
            'index' => 8,
            'key' => 'master',
            'name' => 'Master',
            'name_vi' => 'Cao Thủ',
            'min' => 32000,
            'max' => 49999,
            'has_divisions' => false,
            'primary' => '#7E22CE',
            'secondary' => '#E879F9',
            'glow' => 'rgba(232, 121, 249, 0.48)',
            'badge_emoji' => '👑',
        ],
        [
            'index' => 9,
            'key' => 'grandmaster',
            'name' => 'Grandmaster',
            'name_vi' => 'Đại Cao Thủ',
            'min' => 50000,
            'max' => 79999,
            'has_divisions' => false,
            'primary' => '#B91C1C',
            'secondary' => '#FB7185',
            'glow' => 'rgba(251, 113, 133, 0.50)',
            'badge_emoji' => '🔥',
        ],
        [
            'index' => 10,
            'key' => 'challenger',
            'name' => 'Challenger',
            'name_vi' => 'Thách Đấu',
            'min' => 80000,
            'max' => null,
            'has_divisions' => false,
            'primary' => '#F59E0B',
            'secondary' => '#38BDF8',
            'glow' => 'rgba(56, 189, 248, 0.55)',
            'badge_emoji' => '⚡',
        ],
    ];

    public static function allTiers(): array
    {
        return self::TIERS;
    }

    public static function getTierBounds(string $tierKey): ?array
    {
        $key = strtolower(trim($tierKey));
        foreach (self::TIERS as $t) {
            if ($t['key'] === $key) {
                return [$t['min'], $t['max']];
            }
        }
        return null;
    }

    /**
     * Compute full Rank info (tier, division IV->I or LP, next milestone, progress %)
     */
    public static function calculate(int $xp): array
    {
        $points = max(0, $xp);
        $current = self::TIERS[0];
        $nextTier = self::TIERS[1];

        foreach (self::TIERS as $i => $tier) {
            $max = $tier['max'];
            if ($points >= $tier['min'] && ($max === null || $points <= $max)) {
                $current = $tier;
                $nextTier = self::TIERS[$i + 1] ?? null;
                break;
            }
        }

        $division = null;
        $divisionLabel = '';
        $lp = 0;
        $nextPoints = $nextTier ? $nextTier['min'] : $points;
        $pointsNeeded = $nextTier ? max(0, $nextTier['min'] - $points) : 0;
        $progressPercent = 100;

        if ($current['has_divisions'] && $current['max'] !== null) {
            $span = ($current['max'] - $current['min']) + 1;
            $step = $span / 4;
            $offset = $points - $current['min'];
            $divIdx = min(3, max(0, (int) floor($offset / $step)));
            $divMap = ['IV', 'III', 'II', 'I'];
            $division = $divMap[$divIdx];
            $divisionLabel = $division;

            $divStart = (int) floor($current['min'] + $divIdx * $step);
            $divEnd = $divIdx === 3
                ? ($nextTier ? $nextTier['min'] : ($current['max'] + 1))
                : (int) floor($current['min'] + ($divIdx + 1) * $step);
            $divSpan = max(1, $divEnd - $divStart);
            $lp = min(99, (int) floor((($points - $divStart) / $divSpan) * 100));
            $nextPoints = $divEnd;
            $pointsNeeded = max(0, $divEnd - $points);
            $progressPercent = min(100, max(0, (int) round((($points - $divStart) / $divSpan) * 100)));
        } else {
            // Apex tiers (Master, Grandmaster, Challenger) use LP above tier floor
            $lp = $points - $current['min'];
            $divisionLabel = $lp . ' LP';
            if ($nextTier) {
                $tierSpan = max(1, $nextTier['min'] - $current['min']);
                $progressPercent = min(100, max(0, (int) round((($points - $current['min']) / $tierSpan) * 100)));
            } else {
                $progressPercent = 100;
            }
        }

        $fullNameVi = $current['has_divisions']
            ? "{$current['name_vi']} {$division}"
            : "{$current['name_vi']} ({$lp} LP)";
        $fullNameEn = $current['has_divisions']
            ? "{$current['name']} {$division}"
            : "{$current['name']} ({$lp} LP)";

        return [
            'tier_index' => $current['index'],
            'tier_key' => $current['key'],
            'tier_name' => $current['name'],
            'tier_vi' => $current['name_vi'],
            'full_name_vi' => $fullNameVi,
            'full_name_en' => $fullNameEn,
            'division' => $division,
            'division_label' => $divisionLabel,
            'lp' => $lp,
            'has_divisions' => $current['has_divisions'],
            'current_points' => $points,
            'tier_min' => $current['min'],
            'tier_max' => $current['max'],
            'next_tier_key' => $nextTier ? $nextTier['key'] : null,
            'next_tier_vi' => $nextTier ? $nextTier['name_vi'] : 'Đỉnh Cao Thách Đấu',
            'next_tier_points' => $nextPoints,
            'points_to_next' => $pointsNeeded,
            'progress_percent' => $progressPercent,
            'primary_color' => $current['primary'],
            'secondary_color' => $current['secondary'],
            'glow_color' => $current['glow'],
            'badge_emoji' => $current['badge_emoji'],
        ];
    }

    /**
     * Evolving Streak Flame Intensity (càng nhiều ngày lửa càng cháy mạnh!)
     */
    public static function streakFlameInfo(int $streakDays): array
    {
        $days = max(0, $streakDays);

        if ($days >= 60) {
            return [
                'days' => $days,
                'level' => 6,
                'key' => 'mythic',
                'label' => 'Hỏa Thần Huyền Thoại',
                'primary' => '#A855F7',
                'secondary' => '#FACC15',
                'core' => '#FEF08A',
                'glow' => 'rgba(168, 85, 247, 0.55)',
                'next_milestone' => 100,
                'intensity' => 1.0,
            ];
        }
        if ($days >= 30) {
            return [
                'days' => $days,
                'level' => 5,
                'key' => 'plasma',
                'label' => 'Lửa Xanh Plasma',
                'primary' => '#0284C7',
                'secondary' => '#38BDF8',
                'core' => '#E0F2FE',
                'glow' => 'rgba(56, 189, 248, 0.52)',
                'next_milestone' => 60,
                'intensity' => 0.9,
            ];
        }
        if ($days >= 14) {
            return [
                'days' => $days,
                'level' => 4,
                'key' => 'supernova',
                'label' => 'Siêu Tân Tinh',
                'primary' => '#DC2626',
                'secondary' => '#F97316',
                'core' => '#FDE047',
                'glow' => 'rgba(239, 68, 68, 0.48)',
                'next_milestone' => 30,
                'intensity' => 0.8,
            ];
        }
        if ($days >= 7) {
            return [
                'days' => $days,
                'level' => 3,
                'key' => 'blazing',
                'label' => 'Ngọn Lửa Rực Cháy',
                'primary' => '#EA580C',
                'secondary' => '#FB923C',
                'core' => '#FEF08A',
                'glow' => 'rgba(249, 115, 22, 0.42)',
                'next_milestone' => 14,
                'intensity' => 0.65,
            ];
        }
        if ($days >= 3) {
            return [
                'days' => $days,
                'level' => 2,
                'key' => 'steady',
                'label' => 'Lửa Đang Bùng',
                'primary' => '#F97316',
                'secondary' => '#FBBF24',
                'core' => '#FEF3C7',
                'glow' => 'rgba(251, 146, 60, 0.35)',
                'next_milestone' => 7,
                'intensity' => 0.48,
            ];
        }
        if ($days >= 1) {
            return [
                'days' => $days,
                'level' => 1,
                'key' => 'spark',
                'label' => 'Tia Lửa Khởi Đầu',
                'primary' => '#F59E0B',
                'secondary' => '#FCD34D',
                'core' => '#FFFBEB',
                'glow' => 'rgba(245, 158, 11, 0.3)',
                'next_milestone' => 3,
                'intensity' => 0.32,
            ];
        }

        return [
            'days' => 0,
            'level' => 0,
            'key' => 'dormant',
            'label' => 'Chưa thắp lửa',
            'primary' => '#64748B',
            'secondary' => '#94A3B8',
            'core' => '#CBD5E1',
            'glow' => 'rgba(100, 116, 139, 0.2)',
            'next_milestone' => 1,
            'intensity' => 0.1,
        ];
    }
}
