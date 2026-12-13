<template>
  <span class="ox-rank-badge-wrap" :class="[`size-${size}`, { 'has-glow': isHighTier }]">
    <svg
      :width="svgPx"
      :height="svgPx"
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      class="ox-rank-svg"
      :style="isHighTier ? { filter: `drop-shadow(0 0 6px ${tier.glow_color})` } : undefined"
    >
      <defs>
        <linearGradient :id="`rk-wing-${uid}`" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" :stop-color="tier.secondary_color" />
          <stop offset="100%" :stop-color="tier.primary_color" />
        </linearGradient>
        <linearGradient :id="`rk-core-${uid}`" x1="32" y1="8" x2="32" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" :stop-color="tier.secondary_color" />
          <stop offset="55%" :stop-color="tier.primary_color" />
          <stop offset="100%" stop-color="#0F172A" />
        </linearGradient>
      </defs>

      <!-- Outer Wings (Scale up in complexity with tier_index) -->
      <path
        v-if="tier.tier_index >= 2"
        d="M14 20 L3 14 L8 27 L4 35 L16 39 Z"
        :fill="`url(#rk-wing-${uid})`"
        opacity="0.92"
      />
      <path
        v-if="tier.tier_index >= 2"
        d="M50 20 L61 14 L56 27 L60 35 L48 39 Z"
        :fill="`url(#rk-wing-${uid})`"
        opacity="0.92"
      />

      <!-- Secondary Upper Feathers for Gold+ -->
      <path
        v-if="tier.tier_index >= 4"
        d="M17 16 L8 7 L19 11 L24 17 Z"
        :fill="tier.secondary_color"
      />
      <path
        v-if="tier.tier_index >= 4"
        d="M47 16 L56 7 L45 11 L40 17 Z"
        :fill="tier.secondary_color"
      />

      <!-- Apex Crown Spires for Master / Grandmaster / Challenger -->
      <path
        v-if="tier.tier_index >= 8"
        d="M22 14 L26 4 L32 10 L38 4 L42 14 Z"
        :fill="tier.secondary_color"
        :stroke="tier.primary_color"
        stroke-width="1.2"
      />

      <!-- Main Armored Shield Crest -->
      <path
        d="M32 9 L49 16 L46 39 L32 56 L18 39 L15 16 Z"
        :fill="`url(#rk-core-${uid})`"
        :stroke="tier.secondary_color"
        stroke-width="2.2"
        stroke-linejoin="round"
      />

      <!-- Inner Bevel -->
      <path
        d="M32 14 L44 19 L42 36 L32 49 L22 36 L20 19 Z"
        fill="rgba(15,23,42,0.45)"
        :stroke="tier.secondary_color"
        stroke-opacity="0.6"
        stroke-width="1.1"
      />

      <!-- Center Gem -->
      <polygon
        points="32,19 39,29 32,42 25,29"
        :fill="tier.secondary_color"
        stroke="#FFFFFF"
        stroke-opacity="0.7"
        stroke-width="1"
      />
      <polygon
        points="32,22 36,29 32,37 28,29"
        fill="#FFFFFF"
        fill-opacity="0.45"
      />
    </svg>

    <span v-if="showLabel" class="ox-rank-pill" :style="pillStyle">
      <span class="ox-rank-name">{{ tier.tier_vi }}</span>
      <span v-if="tier.division_label" class="ox-rank-div">{{ tier.division_label }}</span>
    </span>
  </span>
</template>

<script setup>
import { computed } from 'vue'
import { calculateRank, RANK_TIERS } from '@/utils/rankTiers'

const props = defineProps({
  xp: { type: Number, default: 0 },
  rankInfo: { type: Object, default: null },
  tierKey: { type: String, default: '' },
  size: { type: String, default: 'md' }, // sm | md | lg | xl
  showLabel: { type: Boolean, default: true },
})

const uid = Math.random().toString(36).slice(2, 8)

const tier = computed(() => {
  if (props.rankInfo && props.rankInfo.tier_key) {
    return {
      tier_index: props.rankInfo.tier_index || 1,
      tier_key: props.rankInfo.tier_key,
      tier_vi: props.rankInfo.tier_vi || props.rankInfo.tier_name || 'Sắt',
      division_label: props.rankInfo.division_label || props.rankInfo.division || '',
      primary_color: props.rankInfo.primary_color || '#5C5852',
      secondary_color: props.rankInfo.secondary_color || '#8C857B',
      glow_color: props.rankInfo.glow_color || 'rgba(140,133,123,0.3)',
    }
  }
  if (props.tierKey) {
    const found = RANK_TIERS.find((t) => t.key === props.tierKey)
    if (found) {
      return {
        tier_index: found.index,
        tier_key: found.key,
        tier_vi: found.name_vi,
        division_label: found.has_divisions ? 'IV–I' : 'LP',
        primary_color: found.primary,
        secondary_color: found.secondary,
        glow_color: found.glow,
      }
    }
  }
  return calculateRank(props.xp)
})

const isHighTier = computed(() => (tier.value.tier_index || 1) >= 6)

const svgPx = computed(() => {
  if (props.size === 'sm') return 24
  if (props.size === 'lg') return 48
  if (props.size === 'xl') return 68
  return 32
})

const pillStyle = computed(() => ({
  borderColor: tier.value.secondary_color,
  background: `linear-gradient(135deg, ${tier.value.primary_color}26, ${tier.value.secondary_color}22)`,
  color: tier.value.secondary_color,
}))
</script>

<style scoped>
.ox-rank-badge-wrap {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  vertical-align: middle;
}
.ox-rank-svg {
  flex-shrink: 0;
}
.ox-rank-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid;
  font-size: 11.5px;
  font-weight: 800;
  white-space: nowrap;
  line-height: 1.25;
}
.size-sm .ox-rank-pill {
  font-size: 10.5px;
  padding: 1px 6px;
}
.size-lg .ox-rank-pill,
.size-xl .ox-rank-pill {
  font-size: 13px;
  padding: 4px 11px;
}
.ox-rank-div {
  opacity: 0.92;
  font-weight: 900;
}
</style>
