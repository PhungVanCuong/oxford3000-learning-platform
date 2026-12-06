<template>
  <div
    v-if="resolvedTotal > 0"
    class="base-pagination d-flex flex-column flex-md-row justify-content-between align-items-center gap-2.5 p-3 border-top bg-card-custom"
  >
    <!-- Left Summary & Page Size -->
    <div class="d-flex align-items-center gap-2 flex-wrap fs-8 text-muted w-100 w-md-auto justify-content-between justify-content-md-start">
      <span>
        Đang xem <strong class="text-teal">{{ startItem }}–{{ endItem }}</strong> trên tổng <strong class="text-dark-emphasis">{{ resolvedTotal }}</strong>
      </span>

      <div class="d-inline-flex align-items-center gap-1.5">
        <label class="text-nowrap mb-0 fs-8">Hiển thị:</label>
        <select
          :value="resolvedPerPage"
          @change="changePerPage($event.target.value)"
          class="form-select form-select-sm py-1 px-2 rounded-3 border fs-8 fw-semibold"
          style="width: auto; min-width: 68px;"
        >
          <option v-for="opt in pageSizeOptions" :key="opt" :value="opt">{{ opt }}</option>
        </select>
      </div>
    </div>

    <!-- Mobile Controls -->
    <div class="d-flex d-md-none align-items-center justify-content-between w-100 gap-2 pt-2 border-top">
      <button
        type="button"
        @click="goTo(resolvedPage - 1)"
        :disabled="resolvedPage <= 1"
        class="btn btn-sm btn-outline-secondary rounded-pill px-3 py-1.5 fs-8 fw-bold d-inline-flex align-items-center gap-1"
      >
        <i class="bi bi-chevron-left"></i>
        <span>Trước</span>
      </button>

      <span class="fs-8 fw-bold text-dark-emphasis px-3 py-1 rounded-pill bg-body-tertiary border">
        Trang <strong class="text-teal">{{ resolvedPage }}</strong> / {{ totalPages }}
      </span>

      <button
        type="button"
        @click="goTo(resolvedPage + 1)"
        :disabled="resolvedPage >= totalPages"
        class="btn btn-sm btn-outline-secondary rounded-pill px-3 py-1.5 fs-8 fw-bold d-inline-flex align-items-center gap-1"
      >
        <span>Sau</span>
        <i class="bi bi-chevron-right"></i>
      </button>
    </div>

    <!-- Desktop Controls -->
    <div class="d-none d-md-flex align-items-center gap-1 flex-wrap">
      <button
        type="button"
        @click="goTo(1)"
        :disabled="resolvedPage <= 1"
        class="btn btn-sm btn-outline-secondary rounded-3 px-2.5 py-1 fs-8 fw-bold d-inline-flex align-items-center gap-1"
        title="Trang đầu"
      >
        <i class="bi bi-chevron-double-left"></i>
        <span class="d-none d-xl-inline">Đầu</span>
      </button>

      <button
        type="button"
        @click="goTo(resolvedPage - 1)"
        :disabled="resolvedPage <= 1"
        class="btn btn-sm btn-outline-secondary rounded-3 px-2.5 py-1 fs-8 fw-bold d-inline-flex align-items-center gap-1"
        title="Trang trước"
      >
        <i class="bi bi-chevron-left"></i>
        <span>Trước</span>
      </button>

      <div class="d-inline-flex align-items-center gap-1">
        <template v-for="(p, idx) in visiblePages" :key="idx">
          <span v-if="p === '...'" class="px-1.5 text-muted fs-8 user-select-none">…</span>
          <button
            v-else
            type="button"
            @click="goTo(p)"
            class="btn btn-sm rounded-3 px-2.5 py-1 fs-8 fw-bold"
            :class="resolvedPage === p ? 'btn-teal text-white shadow-2xs' : 'btn-outline-secondary'"
            style="min-width: 34px;"
          >
            {{ p }}
          </button>
        </template>
      </div>

      <button
        type="button"
        @click="goTo(resolvedPage + 1)"
        :disabled="resolvedPage >= totalPages"
        class="btn btn-sm btn-outline-secondary rounded-3 px-2.5 py-1 fs-8 fw-bold d-inline-flex align-items-center gap-1"
        title="Trang sau"
      >
        <span>Sau</span>
        <i class="bi bi-chevron-right"></i>
      </button>

      <button
        type="button"
        @click="goTo(totalPages)"
        :disabled="resolvedPage >= totalPages"
        class="btn btn-sm btn-outline-secondary rounded-3 px-2.5 py-1 fs-8 fw-bold d-inline-flex align-items-center gap-1"
        title="Trang cuối"
      >
        <span class="d-none d-xl-inline">Cuối</span>
        <i class="bi bi-chevron-double-right"></i>
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick } from 'vue'

const props = defineProps({
  page: { type: Number, default: null },
  currentPage: { type: Number, default: 1 },
  perPage: { type: Number, default: null },
  pageSize: { type: Number, default: 20 },
  total: { type: Number, default: null },
  totalItems: { type: Number, default: 0 },
  pageSizeOptions: {
    type: Array,
    default: () => [10, 20, 50]
  },
  autoScroll: { type: Boolean, default: true }
})

const emit = defineEmits([
  'update:page',
  'update:currentPage',
  'update:perPage',
  'update:pageSize',
  'change'
])

const resolvedTotal = computed(() => Math.max(0, Number(props.total ?? props.totalItems ?? 0)))
const resolvedPerPage = computed(() => Math.max(1, Number(props.perPage ?? props.pageSize ?? 20)))
const resolvedPage = computed(() => Math.max(1, Number(props.page ?? props.currentPage ?? 1)))

const totalPages = computed(() => Math.max(1, Math.ceil(resolvedTotal.value / resolvedPerPage.value)))

const startItem = computed(() => {
  if (resolvedTotal.value === 0) return 0
  return (resolvedPage.value - 1) * resolvedPerPage.value + 1
})

const endItem = computed(() => {
  return Math.min(resolvedPage.value * resolvedPerPage.value, resolvedTotal.value)
})

const visiblePages = computed(() => {
  const totalP = totalPages.value
  const current = Math.min(resolvedPage.value, totalP)
  const pages = []

  if (totalP <= 7) {
    for (let i = 1; i <= totalP; i++) pages.push(i)
    return pages
  }

  pages.push(1)
  if (current > 3) pages.push('...')

  const start = Math.max(2, current - 1)
  const end = Math.min(totalP - 1, current + 1)
  for (let i = start; i <= end; i++) pages.push(i)

  if (current < totalP - 2) pages.push('...')
  pages.push(totalP)
  return pages
})

const goTo = (p) => {
  const target = Math.max(1, Math.min(totalPages.value, Number(p)))
  if (target === resolvedPage.value) return
  emit('update:page', target)
  emit('update:currentPage', target)
  emit('change', { page: target, pageSize: resolvedPerPage.value, per_page: resolvedPerPage.value })

  if (props.autoScroll) {
    nextTick(() => {
      window.scrollTo({ top: Math.max(0, window.scrollY - 120), behavior: 'smooth' })
    })
  }
}

const changePerPage = (newSize) => {
  const size = Math.max(1, parseInt(newSize, 10) || 20)
  emit('update:perPage', size)
  emit('update:pageSize', size)
  emit('update:page', 1)
  emit('update:currentPage', 1)
  emit('change', { page: 1, pageSize: size, per_page: size })
}
</script>
