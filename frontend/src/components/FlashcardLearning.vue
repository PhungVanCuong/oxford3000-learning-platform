<template>
  <FlashcardPlayer
    :words="normalizedWords"
    :initial-index="0"
    category-title="OXFORD 3000 • THẺ 3D"
    @status-updated="handleStatusUpdated"
  />
</template>

<script setup>
import { computed } from 'vue'
import FlashcardPlayer from '@/components/FlashcardPlayer.vue'

const props = defineProps({
  vocabularies: {
    type: Array,
    default: () => []
  },
  words: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['mark-remembered', 'status-updated'])

const normalizedWords = computed(() => {
  return props.words?.length ? props.words : props.vocabularies
})

const handleStatusUpdated = (payload) => {
  emit('status-updated', payload)
  if (payload?.status === 'mastered') {
    emit('mark-remembered', payload.wordId)
  }
}
</script>
