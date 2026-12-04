import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'

export const useHistoryStore = defineStore('historyStore', () => {
  const STORAGE_KEY = 'oxford_study_history'

  const loadLocalRecords = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return []
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed : []
    } catch (e) {
      return []
    }
  }

  const localRecords = ref(loadLocalRecords())
  const serverRecords = ref([])
  const isSyncedWithServer = ref(false)
  const isLoading = ref(false)
  const isLoadingMore = ref(false)
  const errorMessage = ref('')

  // Filter & Pagination States
  const searchKeyword = ref('')
  const activeType = ref('all') // 'all' | 'flashcard' | 'listening' | 'writing' | 'quiz' | 'grammar' | 'curriculum'
  const activePeriod = ref('all') // 'all' | 'today' | '7d' | '30d'
  const pagination = ref({
    current_page: 1,
    last_page: 1,
    per_page: 15,
    total: 0
  })

  const serverSummary = ref(null)

  const saveToStorage = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(localRecords.value.slice(0, 150)))
    } catch (e) {}
  }

  const formatTimestampVi = (isoOrDate) => {
    if (!isoOrDate) {
      const now = new Date()
      return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} ${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`
    }
    const d = new Date(isoOrDate)
    if (Number.isNaN(d.getTime())) return String(isoOrDate)
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
  }

  const inferActivityType = (item) => {
    if (item.activity_type) return item.activity_type
    const cat = String(item.category || '').toLowerCase()
    if (cat.includes('nghe') || cat.includes('dictation')) return 'listening'
    if (cat.includes('viết') || cat.includes('writing')) return 'writing'
    if (cat.includes('thẻ') || cat.includes('flashcard') || cat.includes('sổ tay') || cat.includes('ôn tập')) return 'flashcard'
    if (cat.includes('ngữ pháp') || cat.includes('grammar')) return 'grammar'
    if (cat.includes('lộ trình') || cat.includes('curriculum')) return 'curriculum'
    return 'quiz'
  }

  const inferRoutePath = (item) => {
    if (item.route_path) return item.route_path
    const type = inferActivityType(item)
    const map = {
      flashcard: '/daily',
      listening: '/dictation',
      writing: '/writing',
      grammar: '/grammar',
      curriculum: '/curriculum',
      quiz: '/daily'
    }
    return map[type] || '/curriculum'
  }

  const normalizeRecord = (raw) => {
    const type = inferActivityType(raw)
    const meta = raw.meta && typeof raw.meta === 'object' ? raw.meta : {}
    const total = Number(raw.total_items ?? raw.total_questions ?? (Array.isArray(raw.questions) ? raw.questions.length : 0))
    const score = Number(raw.score ?? 0)
    const percentage = Number(
      raw.accuracy_percent ??
      raw.progress_percent ??
      raw.percentage ??
      (total > 0 ? Math.round((score / total) * 100) : 0)
    )
    const status = raw.status || (raw.passed || percentage >= 80 ? 'completed' : percentage > 0 ? 'in_progress' : 'failed')
    const passed = status === 'completed' || Boolean(raw.passed) || percentage >= 80
    const questions = Array.isArray(raw.questions)
      ? raw.questions
      : Array.isArray(meta.questions)
        ? meta.questions
        : []

    const createdIso = raw.created_at || raw.updated_at || raw._createdAt || null
    const dateLabel = raw.date || formatTimestampVi(createdIso)

    let statusNote = raw.status_note || meta.status_note || ''
    if (!statusNote) {
      if (type === 'listening') {
        const audioSec = Number(meta.audio_current_time || 0)
        const mm = String(Math.floor(audioSec / 60)).padStart(2, '0')
        const ss = String(Math.floor(audioSec % 60)).padStart(2, '0')
        statusNote = `${score}/${total || 1} câu • Mốc ${mm}:${ss} • ${Math.round(percentage)}%`
      } else if (type === 'writing') {
        statusNote = `${score}/${total || 1} mục • Độ chuẩn ${Math.round(percentage)}%`
      } else if (type === 'flashcard') {
        statusNote = `${score}/${total || Math.max(score, 1)} thẻ 3D • ${passed ? 'Đã thuộc' : 'Đang luyện'}`
      } else {
        statusNote = `${score}/${total || questions.length || 1} câu • ${passed ? 'Đạt chuẩn' : status === 'in_progress' ? 'Đang học' : 'Cần cải thiện'}`
      }
    }

    return {
      id: raw.id,
      is_server: typeof raw.id === 'number' || Boolean(raw._server),
      activity_type: type,
      reference_id: raw.reference_id || null,
      title: raw.title || 'Hoạt động học tập',
      category: raw.category || 'Học tập',
      route_path: inferRoutePath(raw),
      date: dateLabel,
      created_at: createdIso,
      total_questions: total,
      total_items: total,
      score,
      percentage: Math.round(percentage),
      progress_percent: Math.round(Number(raw.progress_percent ?? percentage)),
      xp_earned: Number(raw.xp_earned || 0),
      passed,
      status,
      status_note: statusNote,
      difficulty: raw.difficulty || 'Trung bình',
      stars: raw.stars ?? (percentage >= 90 ? 3 : percentage >= 80 ? 2 : percentage >= 50 ? 1 : 0),
      meta,
      questions
    }
  }

  // Fetch paginated & filtered records from Backend API (falls back gracefully to local records for guests)
  const fetchHistory = async ({ page = 1, append = false } = {}) => {
    const hasToken = Boolean(localStorage.getItem('oxford_token'))
    errorMessage.value = ''

    if (!hasToken) {
      isSyncedWithServer.value = false
      return
    }

    if (append) {
      isLoadingMore.value = true
    } else {
      isLoading.value = true
    }

    try {
      const res = await axios.get('/api/user/history', {
        params: {
          type: activeType.value,
          period: activePeriod.value,
          q: searchKeyword.value.trim() || undefined,
          page,
          per_page: pagination.value.per_page
        }
      })

      if (res.data?.status === 'success' && res.data?.data) {
        const incoming = (res.data.data.records || []).map(r => normalizeRecord({ ...r, _server: true }))
        if (append && page > 1) {
          const existingIds = new Set(serverRecords.value.map(item => item.id))
          serverRecords.value = [...serverRecords.value, ...incoming.filter(i => !existingIds.has(i.id))]
        } else {
          serverRecords.value = incoming
        }
        serverSummary.value = res.data.data.summary || null
        if (res.data.data.pagination) {
          pagination.value = res.data.data.pagination
        }
        isSyncedWithServer.value = true
      } else {
        isSyncedWithServer.value = false
      }
    } catch (err) {
      errorMessage.value = err.response?.data?.message || 'Không thể tải lịch sử từ máy chủ. Đang hiển thị dữ liệu lưu tạm trên thiết bị.'
      isSyncedWithServer.value = false
    } finally {
      isLoading.value = false
      isLoadingMore.value = false
    }
  }

  // Unified activity logger: updates local state immediately AND persists to Backend DB if authenticated
  const logActivity = async (payload, { syncBackend = true } = {}) => {
    if (!payload) return null
    const nowIso = new Date().toISOString()
    const total = Number(payload.total_items ?? payload.total ?? (payload.questions ? payload.questions.length : 1))
    const score = Number(payload.score ?? 0)
    const pct = Number(
      payload.accuracy_percent ??
      payload.progress_percent ??
      (total > 0 ? Math.round((score / total) * 100) : 0)
    )
    const status = payload.status || (pct >= 80 ? 'completed' : pct > 0 ? 'in_progress' : 'failed')

    const localEntry = normalizeRecord({
      id: payload.id || `hist_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      activity_type: inferActivityType(payload),
      reference_id: payload.reference_id || null,
      title: payload.title || 'Hoạt động học tập',
      category: payload.category || 'Học tập',
      route_path: inferRoutePath(payload),
      _createdAt: nowIso,
      date: formatTimestampVi(nowIso),
      total_items: total,
      score,
      accuracy_percent: pct,
      progress_percent: payload.progress_percent ?? pct,
      xp_earned: payload.xp_earned || 0,
      status,
      status_note: payload.status_note || '',
      difficulty: payload.difficulty || 'Trung bình',
      meta: {
        ...(payload.meta || {}),
        ...(Array.isArray(payload.questions) && payload.questions.length > 0 ? { questions: payload.questions } : {})
      },
      questions: payload.questions || []
    })

    if (payload.upsert_by_ref && payload.reference_id) {
      const idx = localRecords.value.findIndex(
        r => r.reference_id === payload.reference_id && inferActivityType(r) === localEntry.activity_type
      )
      if (idx !== -1) {
        localRecords.value.splice(idx, 1)
      }
    }
    localRecords.value.unshift(localEntry)
    saveToStorage()

    const hasToken = Boolean(localStorage.getItem('oxford_token'))
    if (syncBackend && hasToken) {
      try {
        const res = await axios.post('/api/user/history', {
          activity_type: localEntry.activity_type,
          reference_id: localEntry.reference_id,
          upsert_by_ref: Boolean(payload.upsert_by_ref),
          title: localEntry.title,
          category: localEntry.category,
          route_path: localEntry.route_path,
          score: localEntry.score,
          total_items: localEntry.total_items,
          accuracy_percent: localEntry.percentage,
          progress_percent: localEntry.progress_percent,
          xp_earned: localEntry.xp_earned,
          status: localEntry.status,
          difficulty: localEntry.difficulty,
          meta: {
            ...localEntry.meta,
            status_note: localEntry.status_note,
            ...(localEntry.questions?.length ? { questions: localEntry.questions } : {})
          }
        })
        if (res.data?.data) {
          const saved = normalizeRecord({ ...res.data.data, _server: true })
          const sIdx = serverRecords.value.findIndex(r => r.id === saved.id)
          if (sIdx !== -1) serverRecords.value.splice(sIdx, 1)
          serverRecords.value.unshift(saved)
        }
      } catch (e) {
        // Silent fallback: already stored in localStorage
      }
    }

    return localEntry
  }

  // Backward-compatible wrapper used by Quiz / Grammar / Stage views (where backend submit endpoint already records DB history, or optional sync)
  const addAttemptRecord = (attemptData, options = { syncBackend: false }) => {
    if (!attemptData) return null
    return logActivity({
      activity_type: attemptData.activity_type || inferActivityType(attemptData),
      reference_id: attemptData.reference_id || null,
      title: attemptData.title || 'Bài tập trắc nghiệm',
      category: attemptData.category || 'Trắc nghiệm',
      route_path: attemptData.route_path || inferRoutePath(attemptData),
      score: attemptData.score ?? 0,
      total_items: attemptData.total || (attemptData.questions ? attemptData.questions.length : 10),
      difficulty: attemptData.difficulty || 'Trung bình',
      status_note: attemptData.status_note || '',
      questions: attemptData.questions || [],
      meta: attemptData.meta || {}
    }, options)
  }

  const deleteRecord = async (id) => {
    localRecords.value = localRecords.value.filter(r => r.id !== id)
    saveToStorage()

    const isServerItem = serverRecords.value.some(r => r.id === id) || typeof id === 'number'
    serverRecords.value = serverRecords.value.filter(r => r.id !== id)

    if (isServerItem && localStorage.getItem('oxford_token')) {
      try {
        await axios.delete(`/api/user/history/${id}`)
        if (serverSummary.value && serverSummary.value.total_attempts > 0) {
          serverSummary.value.total_attempts = Math.max(0, serverSummary.value.total_attempts - 1)
        }
      } catch (e) {
        throw e
      }
    }
  }

  const clearHistory = async () => {
    localRecords.value = []
    serverRecords.value = []
    serverSummary.value = { total_attempts: 0, passed_attempts: 0, in_progress_count: 0, average_score: 0 }
    pagination.value = { current_page: 1, last_page: 1, per_page: 15, total: 0 }
    saveToStorage()

    if (localStorage.getItem('oxford_token')) {
      await axios.delete('/api/user/history')
    }
  }

  const records = computed(() => {
    if (isSyncedWithServer.value) {
      return serverRecords.value
    }
    return localRecords.value.map(r => normalizeRecord(r))
  })

  const filteredRecords = computed(() => {
    if (isSyncedWithServer.value) {
      return serverRecords.value
    }

    let list = records.value
    if (activeType.value && activeType.value !== 'all') {
      if (activeType.value === 'quiz') {
        list = list.filter(r => ['quiz', 'grammar', 'curriculum'].includes(r.activity_type))
      } else {
        list = list.filter(r => r.activity_type === activeType.value)
      }
    }

    if (activePeriod.value && activePeriod.value !== 'all') {
      const now = Date.now()
      const cutoffMs =
        activePeriod.value === 'today'
          ? new Date().setHours(0, 0, 0, 0)
          : activePeriod.value === '7d'
            ? now - 7 * 86400 * 1000
            : now - 30 * 86400 * 1000

      list = list.filter(r => {
        if (!r.created_at) return true
        const ts = new Date(r.created_at).getTime()
        return Number.isNaN(ts) ? true : ts >= cutoffMs
      })
    }

    if (searchKeyword.value.trim()) {
      const q = searchKeyword.value.toLowerCase().trim()
      list = list.filter(r =>
        (r.title && r.title.toLowerCase().includes(q)) ||
        (r.difficulty && r.difficulty.toLowerCase().includes(q)) ||
        (r.category && r.category.toLowerCase().includes(q)) ||
        (r.status_note && r.status_note.toLowerCase().includes(q))
      )
    }

    return list
  })

  const totalAttempts = computed(() => {
    if (isSyncedWithServer.value && serverSummary.value) {
      return Number(serverSummary.value.total_attempts || 0)
    }
    return records.value.length
  })

  const passedAttempts = computed(() => {
    if (isSyncedWithServer.value && serverSummary.value) {
      return Number(serverSummary.value.passed_attempts || 0)
    }
    return records.value.filter(r => r.passed || r.percentage >= 80).length
  })

  const inProgressCount = computed(() => {
    if (isSyncedWithServer.value && serverSummary.value) {
      return Number(serverSummary.value.in_progress_count || 0)
    }
    return records.value.filter(r => r.status === 'in_progress').length
  })

  const averageScore = computed(() => {
    if (isSyncedWithServer.value && serverSummary.value) {
      return Math.round(Number(serverSummary.value.average_score || 0))
    }
    if (records.value.length === 0) return 0
    const sum = records.value.reduce((acc, r) => acc + (r.percentage || 0), 0)
    return Math.round(sum / records.value.length)
  })

  const hasMorePages = computed(() => {
    return isSyncedWithServer.value && pagination.value.current_page < pagination.value.last_page
  })

  return {
    records,
    localRecords,
    serverRecords,
    isSyncedWithServer,
    isLoading,
    isLoadingMore,
    errorMessage,
    searchKeyword,
    activeType,
    activePeriod,
    pagination,
    hasMorePages,
    totalAttempts,
    passedAttempts,
    inProgressCount,
    averageScore,
    filteredRecords,
    fetchHistory,
    logActivity,
    addAttemptRecord,
    clearHistory,
    deleteRecord,
    saveToStorage
  }
}, {
  // overwrite safely
})
