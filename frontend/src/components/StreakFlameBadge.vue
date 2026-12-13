<template>
  <span
    class="ox-flame-badge"
    :class="[`lvl-${flame.level}`, `size-${size}`]"
    :style="{
      borderColor: flame.secondary,
      background: `linear-gradient(135deg, ${flame.primary}22, ${flame.secondary}26)`,
      boxShadow: flame.level >= 3 ? `0 0 ${6 + flame.level * 2}px ${flame.glow}` : 'none',
    }"
    :title="`${flame.days} ngày liên tiếp • ${flame.label}`"
  >
    <svg :width="iconPx" :height="iconPx" viewBox="0 0 32 32" fill="none" class="ox-flame-svg">
      <!-- Outer flame aura for high streak -->
      <path
        v-if="flame.level >= 3"
        d="M16 2 C21 9 27 13 27 20 C27 26.2 22 30 16 30 C10 30 5 26.2 5 20 C5 14 9 10 11 7 C11.5 10.5 13 11 13 11 C13 7 14.5 4 16 2 Z"
        :fill="flame.primary"
        opacity="0.38"
      />
      <!-- Main fire silhouette -->
      <path
        d="M16 4 C20 10 24.5 13.5 24.5 19.5 C24.5 24.8 20.7 28.5 16 28.5 C11.3 28.5 7.5 24.8 7.5 19.5 C7.5 15.2 10 12 12 9.5 C12.2 12 13.5 13 13.5 13 C13.5 9.5 14.7 6.5 16 4 Z"
        :fill="flame.primary"
      />
      <!-- Secondary blazing tongue -->
      <path
        v-if="flame.level >= 1"
        d="M16 10.5 C18.8 14 21.5 16.5 21.5 20.5 C21.5 24.2 19 27 16 27 C13 27 10.5 24.2 10.5 20.5 C10.5 17 12.6 14.8 14.2 13 C14.5 14.6 15.1 15 15.1 15 C15.1 13 15.5 11.7 16 10.5 Z"
        :fill="flame.secondary"
      />
      <!-- Hot core -->
      <path
        v-if="flame.level >= 2"
        d="M16 16.5 C17.8 18.6 19 20.2 19 22.3 C19 24.5 17.6 26 16 26 C14.4 26 13 24.5 13 22.3 C13 20.2 14.2 18.6 16 16.5 Z"
        :fill="flame.core"
      />
      <!-- Sparks for 14+ days -->
      <circle v-if="flame.level >= 4" cx="8" cy="9" r="1.4" :fill="flame.core" />
      <circle v-if="flame.level >= 4" cx="24" cy="8" r="1.3" :fill="flame.secondary" />
      <circle v-if="flame.level >= 5" cx="16" cy="2.2" r="1.4" :fill="flame.core" />
    </svg>
    <span class="ox-flame-num" :style="{ color: flame.secondary }">{{ flame.days }}</span>
    <span v-if="showLabel" class="ox-flame-label">{{ compact ? 'ngày' : flame.label }}</span>
  </span>
</template>

<script setup>
import { computed } from 'vue'
import { getStreakFlameInfo } from '@/utils/rankTiers'

const props = defineProps({
  days: { type: Number, default: 0 },
  flameInfo: { type: Object, default: null },
  size: { type: String, default: 'md' }, // sm | md | lg
  showLabel: { type: Boolean, default: true },
  compact: { type: Boolean, default: true },
})

const flame = computed(() => props.flameInfo || getStreakFlameInfo(props.days))
const iconPx = computed(() => (props.size === 'sm' ? 16 : props.size === 'lg' ? 26 : 20))
</script>

<style scoped>
.ox-flame-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid;
  font-weight: 800;
  white-space: nowrap;
  transition: transform 0.2s ease;
}
.size-sm {
  padding: 2px 7px;
  font-size: 11px;
}
.size-md {
  font-size: 12.5px;
}
.size-lg {
  padding: 5px 13px;
  font-size: 14px;
}
.ox-flame-svg {
  flex-shrink: 0;
}
.lvl-3 .ox-flame-svg,
.lvl-4 .ox-flame-svg,
.lvl-5 .ox-flame-svg,
.lvl-6 .ox-flame-svg {
  animation: oxFlamePulse 1.6s ease-in-out infinite;
}
.ox-flame-num {
  font-weight: 900;
}
.ox-flame-label {
  font-size: 0.88em;
  opacity: 0.9;
}
@keyframes oxFlamePulse {
  0%, 100% { transform: scale(1) translateY(0); }
  50% { transform: scale(1.12) translateY(-1px); }
}
</style>
