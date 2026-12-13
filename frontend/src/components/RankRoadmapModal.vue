<template>
  <Teleport to="body">
    <div v-if="visible" class="ox-modal-backdrop" @click.self="$emit('close')">
      <div class="ox-modal-sheet">
        <div class="ox-modal-head">
          <div>
            <div class="text-uppercase fw-bold" style="font-size: 11px; color: #34d399; letter-spacing: 0.08em;">
              HỆ THỐNG XẾP HẠNG 10 BẬC CHUẨN LMHT
            </div>
            <h5 class="fw-black mb-0 mt-1">Lộ Trình Thăng Hạng OxVocab</h5>
          </div>
          <button type="button" class="btn-close-circle" @click="$emit('close')">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>

        <div class="ox-modal-current">
          <RankBadge :xp="currentXp" size="lg" />
          <div class="flex-grow-1">
            <div class="fw-bold" style="font-size: 13.5px;">
              Hạng hiện tại: <span :style="{ color: myRank.secondary_color }">{{ myRank.full_name_vi }}</span>
            </div>
            <div class="text-muted" style="font-size: 12px;">
              {{ myRank.current_points.toLocaleString('vi-VN') }} XP
              <span v-if="myRank.points_to_next > 0">
                • Cần thêm <strong>{{ myRank.points_to_next.toLocaleString('vi-VN') }} XP</strong> để lên mốc tiếp theo
              </span>
              <span v-else>• Đã chạm đỉnh Thách Đấu!</span>
            </div>
            <div class="progress mt-2" style="height: 8px; border-radius: 999px;">
              <div
                class="progress-bar"
                :style="{
                  width: `${myRank.progress_percent}%`,
                  background: `linear-gradient(90deg, ${myRank.primary_color}, ${myRank.secondary_color})`,
                }"
              ></div>
            </div>
          </div>
        </div>

        <div class="ox-modal-body">
          <div
            v-for="t in RANK_TIERS"
            :key="t.key"
            class="tier-row"
            :class="{ active: t.key === myRank.tier_key }"
            :style="t.key === myRank.tier_key ? { borderColor: t.secondary, background: `${t.primary}18` } : undefined"
          >
            <RankBadge :tier-key="t.key" :show-label="false" size="md" />
            <div class="flex-grow-1">
              <div class="d-flex align-items-center gap-2">
                <span class="fw-bold" :style="{ color: t.secondary }">{{ t.index }}. {{ t.name_vi }} ({{ t.name }})</span>
                <span class="badge rounded-pill" style="font-size: 10.5px; background: rgba(148,163,184,0.18);">
                  {{ t.has_divisions ? 'IV → III → II → I' : 'Điểm LP vượt mốc' }}
                </span>
              </div>
              <div class="text-muted" style="font-size: 12px;">
                {{ t.max !== null ? `${t.min.toLocaleString('vi-VN')} – ${t.max.toLocaleString('vi-VN')} XP` : `≥ ${t.min.toLocaleString('vi-VN')} XP` }}
              </div>
            </div>
            <span v-if="t.key === myRank.tier_key" class="badge bg-success rounded-pill">Đang ở đây</span>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed } from 'vue'
import RankBadge from './RankBadge.vue'
import { RANK_TIERS, calculateRank } from '@/utils/rankTiers'

const props = defineProps({
  visible: { type: Boolean, default: false },
  currentXp: { type: Number, default: 0 },
})
defineEmits(['close'])

const myRank = computed(() => calculateRank(props.currentXp))
</script>

<style scoped>
.ox-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 10050;
  background: rgba(2, 6, 23, 0.72);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}
.ox-modal-sheet {
  width: 100%;
  max-width: 600px;
  max-height: 86vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 20px;
  background: var(--bg-card, #111f1b);
  border: 1px solid var(--border-color, rgba(52, 211, 153, 0.22));
  color: var(--text-primary, #f8fafc);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
}
.ox-modal-head {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border-color, rgba(148, 163, 184, 0.16));
}
.btn-close-circle {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1px solid var(--border-color, rgba(148, 163, 184, 0.25));
  background: transparent;
  color: inherit;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ox-modal-current {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 20px;
  border-bottom: 1px solid var(--border-color, rgba(148, 163, 184, 0.16));
}
.ox-modal-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 20px 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.tier-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 14px;
  border: 1px solid var(--border-color, rgba(148, 163, 184, 0.16));
}
</style>
