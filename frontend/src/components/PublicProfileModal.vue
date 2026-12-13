<template>
  <Teleport to="body">
    <div v-if="visible" class="ox-pub-backdrop" @click.self="$emit('close')">
      <div class="ox-pub-sheet">
        <div class="ox-pub-head">
          <div class="d-flex align-items-center gap-2">
            <i class="bi bi-person-badge-fill text-success fs-5"></i>
            <h6 class="fw-black mb-0">Hồ Sơ Học Viên Công Khai</h6>
          </div>
          <button type="button" class="btn-x" @click="$emit('close')">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>

        <div class="ox-pub-body">
          <div v-if="loading" class="text-center py-5">
            <div class="spinner-border text-success" role="status"></div>
            <div class="text-muted mt-2 fs-8">Đang tải hồ sơ học viên...</div>
          </div>

          <div v-else-if="errorMsg" class="alert alert-danger rounded-3 fs-8 mb-0">
            {{ errorMsg }}
          </div>

          <template v-else-if="profile">
            <!-- Hero Card -->
            <div class="pub-hero">
              <img :src="profile.user.avatar_url" class="pub-avatar" alt="Avatar" />
              <div class="flex-grow-1 min-w-0">
                <div class="d-flex align-items-center flex-wrap gap-2">
                  <h5 class="fw-black mb-0 text-truncate">{{ profile.user.name }}</h5>
                  <span class="badge rounded-pill bg-success-subtle text-success fs-8">
                    {{ profile.user.role_badge }}
                  </span>
                  <span class="badge rounded-pill bg-warning-subtle text-warning fs-8">
                    Hạng #{{ profile.user.global_rank }}
                  </span>
                </div>
                <div class="text-muted fs-8 mt-1">
                  Tham gia: {{ profile.user.joined_at || 'OxVocab' }}
                  <span v-if="profile.user.bio"> • {{ profile.user.bio }}</span>
                </div>
                <div class="d-flex flex-wrap align-items-center gap-2 mt-2">
                  <RankBadge :rank-info="profile.rank_info" size="md" />
                  <StreakFlameBadge :flame-info="profile.streak_flame" :compact="false" size="sm" />
                </div>
              </div>
            </div>

            <!-- Rank Progress Bar -->
            <div class="pub-box mt-3">
              <div class="d-flex justify-content-between align-items-center fs-8 mb-1">
                <span class="fw-bold">Tiến độ thăng bậc ({{ profile.rank_info.full_name_vi }})</span>
                <span class="fw-bold text-success">{{ profile.user.xp_points.toLocaleString('vi-VN') }} XP</span>
              </div>
              <div class="progress" style="height: 8px; border-radius: 999px;">
                <div
                  class="progress-bar"
                  :style="{
                    width: `${profile.rank_info.progress_percent}%`,
                    background: `linear-gradient(90deg, ${profile.rank_info.primary_color}, ${profile.rank_info.secondary_color})`,
                  }"
                ></div>
              </div>
              <div class="d-flex justify-content-between text-muted mt-1" style="font-size: 11px;">
                <span>Kỷ lục Streak: {{ profile.user.longest_streak }} ngày</span>
                <span v-if="profile.rank_info.points_to_next > 0">
                  Còn {{ profile.rank_info.points_to_next.toLocaleString('vi-VN') }} XP tới mốc tiếp theo
                </span>
                <span v-else>Đỉnh cao Thách Đấu</span>
              </div>
            </div>

            <!-- Quick 4 KPIs -->
            <div class="row g-2 mt-2">
              <div class="col-6 col-sm-3">
                <div class="kpi-mini">
                  <div class="kpi-val text-success">{{ profile.summary.mastered_words_total }}</div>
                  <div class="kpi-lbl">Từ đã thuộc</div>
                </div>
              </div>
              <div class="col-6 col-sm-3">
                <div class="kpi-mini">
                  <div class="kpi-val text-primary">{{ profile.summary.completed_grammars }}</div>
                  <div class="kpi-lbl">Bài ngữ pháp</div>
                </div>
              </div>
              <div class="col-6 col-sm-3">
                <div class="kpi-mini">
                  <div class="kpi-val text-warning">{{ profile.summary.arena_wins }}/{{ profile.summary.arena_matches }}</div>
                  <div class="kpi-lbl">Thắng Đấu trường</div>
                </div>
              </div>
              <div class="col-6 col-sm-3">
                <div class="kpi-mini">
                  <div class="kpi-val text-info">{{ profile.summary.avg_accuracy }}%</div>
                  <div class="kpi-lbl">Chính xác TB</div>
                </div>
              </div>
            </div>

            <!-- All Module Progress Bars -->
            <div class="pub-box mt-3">
              <div class="fw-bold fs-7 mb-2">Thanh tiến độ học tập công khai</div>
              <div class="d-flex flex-column gap-2">
                <div v-for="bar in profile.progress_bars" :key="bar.key">
                  <div class="d-flex justify-content-between align-items-center" style="font-size: 12px;">
                    <span class="fw-semibold">{{ bar.label }}</span>
                    <span class="text-muted">
                      {{ bar.completed }}/{{ bar.total }} {{ bar.unit }} ({{ bar.percent }}%)
                    </span>
                  </div>
                  <div class="progress mt-1" style="height: 6px; border-radius: 999px;">
                    <div class="progress-bar" :style="{ width: `${bar.percent}%`, backgroundColor: bar.color }"></div>
                  </div>
                </div>
              </div>
            </div>

            <!-- CEFR A1-C2 Mini Bars -->
            <div class="pub-box mt-3" v-if="profile.cefr_progress?.length">
              <div class="fw-bold fs-7 mb-2">Từ vựng theo chuẩn CEFR (A1 → C2)</div>
              <div class="row g-2">
                <div v-for="c in profile.cefr_progress" :key="c.level" class="col-4 col-sm-2">
                  <div class="cefr-mini">
                    <div class="fw-black fs-7">{{ c.level }}</div>
                    <div class="text-muted" style="font-size: 10.5px;">{{ c.completed }}/{{ c.total }}</div>
                    <div class="progress mt-1" style="height: 5px;">
                      <div class="progress-bar bg-success" :style="{ width: `${c.percent}%` }"></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Achievements -->
            <div class="pub-box mt-3" v-if="profile.achievements?.length">
              <div class="fw-bold fs-7 mb-2">Huy hiệu thành tích</div>
              <div class="d-flex flex-wrap gap-2">
                <span
                  v-for="a in profile.achievements"
                  :key="a.key"
                  class="badge rounded-pill px-2.5 py-1.5"
                  :style="{ background: `${a.color}22`, color: a.color, border: `1px solid ${a.color}55`, fontSize: '11.5px' }"
                >
                  ★ {{ a.title }}
                </span>
              </div>
            </div>

            <!-- Recent 7d Summary -->
            <div class="pub-box mt-3" v-if="profile.recent_histories?.length">
              <div class="fw-bold fs-7 mb-2">Hoạt động học tập gần đây</div>
              <div class="d-flex flex-column gap-1.5">
                <div
                  v-for="h in profile.recent_histories"
                  :key="h.id"
                  class="d-flex justify-content-between align-items-center py-1 border-bottom border-secondary-subtle"
                  style="font-size: 12px;"
                >
                  <div class="text-truncate pe-2">
                    <span class="fw-semibold">{{ h.title }}</span>
                    <span class="text-muted ms-1">• {{ h.created_at }}</span>
                  </div>
                  <span v-if="h.xp_earned > 0" class="badge bg-warning-subtle text-warning">+{{ h.xp_earned }} XP</span>
                </div>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, watch } from 'vue'
import axios from 'axios'
import RankBadge from './RankBadge.vue'
import StreakFlameBadge from './StreakFlameBadge.vue'

const props = defineProps({
  visible: { type: Boolean, default: false },
  userId: { type: [Number, String], default: null },
})
defineEmits(['close'])

const loading = ref(false)
const errorMsg = ref('')
const profile = ref(null)

async function fetchPublicProfile(id) {
  if (!id) return
  loading.value = true
  errorMsg.value = ''
  profile.value = null
  try {
    const res = await axios.get(`/api/users/${id}/public-profile`)
    profile.value = res.data?.data || null
  } catch (err) {
    errorMsg.value = err?.response?.data?.message || 'Không tải được hồ sơ học viên này.'
  } finally {
    loading.value = false
  }
}

watch(
  () => [props.visible, props.userId],
  ([vis, uid]) => {
    if (vis && uid) fetchPublicProfile(uid)
  },
  { immediate: true }
)
</script>

<style scoped>
.ox-pub-backdrop {
  position: fixed;
  inset: 0;
  z-index: 10060;
  background: rgba(2, 6, 23, 0.72);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}
.ox-pub-sheet {
  width: 100%;
  max-width: 640px;
  max-height: 88vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 20px;
  background: var(--bg-card, #111f1b);
  border: 1px solid var(--border-color, rgba(52, 211, 153, 0.24));
  color: var(--text-primary, #f8fafc);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.48);
}
.ox-pub-head {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  border-bottom: 1px solid var(--border-color, rgba(148, 163, 184, 0.16));
}
.btn-x {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 1px solid var(--border-color, rgba(148, 163, 184, 0.25));
  background: transparent;
  color: inherit;
}
.ox-pub-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 16px 18px 20px;
}
.pub-hero {
  display: flex;
  align-items: center;
  gap: 14px;
}
.pub-avatar {
  width: 66px;
  height: 66px;
  border-radius: 18px;
  object-fit: cover;
  border: 2px solid #34d399;
  flex-shrink: 0;
}
.pub-box {
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(148, 163, 184, 0.07);
  border: 1px solid var(--border-color, rgba(148, 163, 184, 0.16));
}
.kpi-mini,
.cefr-mini {
  padding: 8px;
  border-radius: 12px;
  text-align: center;
  background: rgba(148, 163, 184, 0.08);
  border: 1px solid var(--border-color, rgba(148, 163, 184, 0.14));
}
.kpi-val {
  font-size: 16px;
  font-weight: 900;
}
.kpi-lbl {
  font-size: 11px;
  opacity: 0.78;
}
</style>
