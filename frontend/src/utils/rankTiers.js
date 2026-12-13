// Shared 10-Tier LoL Rank System, 7-Level Streak Flame & 6 Expressive TTS Styles (Web + Mobile Parity)

export const RANK_TIERS = [
  { index: 1, key: 'iron', name: 'Iron', name_vi: 'Sắt', min: 0, max: 499, has_divisions: true, primary: '#5C5852', secondary: '#8C857B', glow: 'rgba(140, 133, 123, 0.30)' },
  { index: 2, key: 'bronze', name: 'Bronze', name_vi: 'Đồng', min: 500, max: 1499, has_divisions: true, primary: '#8C5230', secondary: '#CD7F4E', glow: 'rgba(205, 127, 78, 0.34)' },
  { index: 3, key: 'silver', name: 'Silver', name_vi: 'Bạc', min: 1500, max: 3499, has_divisions: true, primary: '#7B8FA1', secondary: '#D6E4F0', glow: 'rgba(214, 228, 240, 0.36)' },
  { index: 4, key: 'gold', name: 'Gold', name_vi: 'Vàng', min: 3500, max: 6999, has_divisions: true, primary: '#B8860B', secondary: '#FACC15', glow: 'rgba(250, 204, 21, 0.40)' },
  { index: 5, key: 'platinum', name: 'Platinum', name_vi: 'Bạch Kim', min: 7000, max: 11999, has_divisions: true, primary: '#0F766E', secondary: '#2DD4BF', glow: 'rgba(45, 212, 191, 0.42)' },
  { index: 6, key: 'emerald', name: 'Emerald', name_vi: 'Lục Bảo', min: 12000, max: 19999, has_divisions: true, primary: '#059669', secondary: '#34D399', glow: 'rgba(52, 211, 153, 0.46)' },
  { index: 7, key: 'diamond', name: 'Diamond', name_vi: 'Kim Cương', min: 20000, max: 31999, has_divisions: true, primary: '#4338CA', secondary: '#818CF8', glow: 'rgba(129, 140, 248, 0.48)' },
  { index: 8, key: 'master', name: 'Master', name_vi: 'Cao Thủ', min: 32000, max: 49999, has_divisions: false, primary: '#7E22CE', secondary: '#E879F9', glow: 'rgba(232, 121, 249, 0.52)' },
  { index: 9, key: 'grandmaster', name: 'Grandmaster', name_vi: 'Đại Cao Thủ', min: 50000, max: 79999, has_divisions: false, primary: '#B91C1C', secondary: '#FB7185', glow: 'rgba(251, 113, 133, 0.54)' },
  { index: 10, key: 'challenger', name: 'Challenger', name_vi: 'Thách Đấu', min: 80000, max: null, has_divisions: false, primary: '#F59E0B', secondary: '#38BDF8', glow: 'rgba(56, 189, 248, 0.58)' },
]

export function calculateRank(xp = 0) {
  const points = Math.max(0, Number(xp) || 0)
  let current = RANK_TIERS[0]
  let nextTier = RANK_TIERS[1]

  for (let i = 0; i < RANK_TIERS.length; i++) {
    const t = RANK_TIERS[i]
    if (points >= t.min && (t.max === null || points <= t.max)) {
      current = t
      nextTier = RANK_TIERS[i + 1] || null
      break
    }
  }

  let division = null
  let divisionLabel = ''
  let lp = 0
  let nextPoints = nextTier ? nextTier.min : points
  let pointsToNext = nextTier ? Math.max(0, nextTier.min - points) : 0
  let progressPercent = 100

  if (current.has_divisions && current.max !== null) {
    const span = current.max - current.min + 1
    const step = span / 4
    const offset = points - current.min
    const divIdx = Math.min(3, Math.max(0, Math.floor(offset / step)))
    const divMap = ['IV', 'III', 'II', 'I']
    division = divMap[divIdx]
    divisionLabel = division

    const divStart = Math.floor(current.min + divIdx * step)
    const divEnd = divIdx === 3
      ? (nextTier ? nextTier.min : current.max + 1)
      : Math.floor(current.min + (divIdx + 1) * step)
    const divSpan = Math.max(1, divEnd - divStart)
    lp = Math.min(99, Math.floor(((points - divStart) / divSpan) * 100))
    nextPoints = divEnd
    pointsToNext = Math.max(0, divEnd - points)
    progressPercent = Math.min(100, Math.max(0, Math.round(((points - divStart) / divSpan) * 100)))
  } else {
    lp = points - current.min
    divisionLabel = `${lp.toLocaleString('vi-VN')} LP`
    if (nextTier) {
      const span = Math.max(1, nextTier.min - current.min)
      progressPercent = Math.min(100, Math.max(0, Math.round(((points - current.min) / span) * 100)))
    }
  }

  return {
    tier_index: current.index,
    tier_key: current.key,
    tier_name: current.name,
    tier_vi: current.name_vi,
    full_name_vi: current.has_divisions ? `${current.name_vi} ${division}` : `${current.name_vi} (${lp.toLocaleString('vi-VN')} LP)`,
    full_name_en: current.has_divisions ? `${current.name} ${division}` : `${current.name} (${lp} LP)`,
    division,
    division_label: divisionLabel,
    lp,
    has_divisions: current.has_divisions,
    current_points: points,
    tier_min: current.min,
    tier_max: current.max,
    next_tier_key: nextTier ? nextTier.key : null,
    next_tier_vi: nextTier ? nextTier.name_vi : 'Đỉnh Cao Thách Đấu',
    next_tier_points: nextPoints,
    points_to_next: pointsToNext,
    progress_percent: progressPercent,
    primary_color: current.primary,
    secondary_color: current.secondary,
    glow_color: current.glow,
  }
}

export function getStreakFlameInfo(streakDays = 0) {
  const days = Math.max(0, Number(streakDays) || 0)
  if (days >= 60) return { days, level: 6, key: 'mythic', label: 'Hỏa Thần Huyền Thoại', primary: '#A855F7', secondary: '#FACC15', core: '#FEF08A', glow: 'rgba(168, 85, 247, 0.55)', next_milestone: 100, intensity: 1.0 }
  if (days >= 30) return { days, level: 5, key: 'plasma', label: 'Lửa Xanh Plasma', primary: '#0284C7', secondary: '#38BDF8', core: '#E0F2FE', glow: 'rgba(56, 189, 248, 0.52)', next_milestone: 60, intensity: 0.9 }
  if (days >= 14) return { days, level: 4, key: 'supernova', label: 'Siêu Tân Tinh', primary: '#DC2626', secondary: '#F97316', core: '#FDE047', glow: 'rgba(239, 68, 68, 0.48)', next_milestone: 30, intensity: 0.8 }
  if (days >= 7) return { days, level: 3, key: 'blazing', label: 'Ngọn Lửa Rực Cháy', primary: '#EA580C', secondary: '#FB923C', core: '#FEF08A', glow: 'rgba(249, 115, 22, 0.42)', next_milestone: 14, intensity: 0.65 }
  if (days >= 3) return { days, level: 2, key: 'steady', label: 'Lửa Đang Bùng', primary: '#F97316', secondary: '#FBBF24', core: '#FEF3C7', glow: 'rgba(251, 146, 60, 0.35)', next_milestone: 7, intensity: 0.48 }
  if (days >= 1) return { days, level: 1, key: 'spark', label: 'Tia Lửa Khởi Đầu', primary: '#F59E0B', secondary: '#FCD34D', core: '#FFFBEB', glow: 'rgba(245, 158, 11, 0.30)', next_milestone: 3, intensity: 0.32 }
  return { days: 0, level: 0, key: 'dormant', label: 'Chưa thắp lửa', primary: '#64748B', secondary: '#94A3B8', core: '#CBD5E1', glow: 'rgba(100, 116, 139, 0.20)', next_milestone: 1, intensity: 0.1 }
}

export const TTS_EMOTION_PRESETS = [
  { key: 'cute', label: 'Dễ thương', desc: 'Nhẹ nhàng, sáng giọng, thân thiện', pitchOffset: 0.14, rateFactor: 1.0, badge: '🌸', color: '#EC4899' },
  { key: 'cheerful', label: 'Vui vẻ', desc: 'Tươi vui, truyền năng lượng học tập', pitchOffset: 0.10, rateFactor: 1.06, badge: '✨', color: '#F59E0B' },
  { key: 'tutor', label: 'Gia sư chuẩn', desc: 'Tròn vành rõ chữ, chuẩn IELTS/CEFR', pitchOffset: 0.0, rateFactor: 0.96, badge: '🎓', color: '#10B981' },
  { key: 'warm', label: 'Ấm áp', desc: 'Êm ái, truyền cảm, dễ nghe lâu', pitchOffset: -0.08, rateFactor: 0.94, badge: '☀️', color: '#EA580C' },
  { key: 'calm', label: 'Chậm luyện nghe', desc: 'Tách rõ từng từ cho nghe chép', pitchOffset: -0.04, rateFactor: 0.80, badge: '🎧', color: '#0EA5E9' },
  { key: 'energetic', label: 'Nhanh phản xạ', desc: 'Nhịp nhanh rèn phản xạ tự nhiên', pitchOffset: 0.06, rateFactor: 1.18, badge: '⚡', color: '#8B5CF6' },
]

export const TTS_SPEED_OPTIONS = [0.5, 0.75, 0.85, 1.0, 1.15, 1.25, 1.5, 1.75, 2.0]
