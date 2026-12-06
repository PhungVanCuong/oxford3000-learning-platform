import { ref } from 'vue'

/**
 * Sequential per-card status synchronization queue.
 * - Guarantees rapid card-status actions execute one-by-one in FIFO order without race conditions.
 * - Coalesces multiple rapid toggles on the SAME cardKey so only the latest intended status is sent.
 * - Never blocks optimistic UI card transitions or resets card index on API responses.
 */
export function useCardStatusQueue(defaultOptions = {}) {
  const pendingMap = new Map()
  const orderQueue = []
  const isSyncing = ref(false)
  const pendingCount = ref(0)
  const lastError = ref(null)

  let isDraining = false

  const updateCounts = () => {
    pendingCount.value = orderQueue.length + (isDraining ? 1 : 0)
    isSyncing.value = isDraining || orderQueue.length > 0
  }

  const drainQueue = async () => {
    if (isDraining) return
    isDraining = true
    updateCounts()

    while (orderQueue.length > 0) {
      const key = orderQueue.shift()
      const task = pendingMap.get(key)
      if (!task) continue
      pendingMap.delete(key)
      updateCounts()

      try {
        const res = await task.executor()
        lastError.value = null
        if (typeof task.onSuccess === 'function') {
          task.onSuccess(res)
        }
      } catch (err) {
        lastError.value = err
        const retry = () => enqueue(key, task.executor, {
          onSuccess: task.onSuccess,
          onError: task.onError,
        })
        if (typeof task.onError === 'function') {
          task.onError(err, retry)
        } else if (typeof defaultOptions.onError === 'function') {
          defaultOptions.onError(err, retry)
        }
      }
    }

    isDraining = false
    updateCounts()
  }

  /**
   * Enqueue a card status API save.
   * @param {string|number} cardKey Unique identifier of the card/term/vocab
   * @param {Function} executor Async function returning the API promise
   * @param {{ onSuccess?: Function, onError?: Function }} callbacks
   */
  const enqueue = (cardKey, executor, callbacks = {}) => {
    const key = String(cardKey)
    const alreadyQueued = pendingMap.has(key)
    pendingMap.set(key, {
      key,
      executor,
      onSuccess: callbacks.onSuccess,
      onError: callbacks.onError,
    })

    if (!alreadyQueued) {
      orderQueue.push(key)
    }

    updateCounts()
    drainQueue()
  }

  const clear = () => {
    pendingMap.clear()
    orderQueue.length = 0
    updateCounts()
  }

  return {
    enqueue,
    clear,
    isSyncing,
    pendingCount,
    lastError,
  }
}
