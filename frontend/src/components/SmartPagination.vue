<template>
  <BasePagination
    v-if="totalItems > 0"
    :currentPage="currentPage"
    :pageSize="pageSize"
    :totalItems="totalItems"
    :pageSizeOptions="pageSizeOptions"
    :autoScroll="autoScroll"
    @update:currentPage="emit('update:currentPage', $event)"
    @update:pageSize="emit('update:pageSize', $event)"
    @change="onPageChange"
  />
</template>

<script setup>
import BasePagination from '@/components/BasePagination.vue'

defineProps({
  currentPage: { type: Number, default: 1 },
  pageSize: { type: Number, default: 25 },
  totalItems: { type: Number, default: 0 },
  pageSizeOptions: {
    type: Array,
    default: () => [10, 20, 50, 100]
  },
  autoScroll: { type: Boolean, default: true }
})

const emit = defineEmits(['update:currentPage', 'update:pageSize', 'change'])

const onPageChange = (info) => {
  emit('change', info?.page ?? 1)
}
</script>
