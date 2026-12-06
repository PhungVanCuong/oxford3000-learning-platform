import { useToastStore } from '@/stores/toastStore'

export function useToast() {
  const toastStore = useToastStore()

  return {
    success(message, title = 'Thành công', opts = {}) {
      return toastStore.addToast({
        type: 'success',
        message,
        title,
        icon: 'bi-check2-circle',
        ...opts,
      })
    },

    error(message, title = 'Thông báo lỗi', opts = {}) {
      return toastStore.addToast({
        type: 'error',
        message,
        title,
        icon: 'bi-exclamation-octagon-fill',
        duration: 4800,
        ...opts,
      })
    },

    xp(message, xpAmount = 0, title = 'Nhận điểm thưởng XP!', opts = {}) {
      return toastStore.addToast({
        type: 'xp',
        message,
        title,
        icon: 'bi-lightning-charge-fill',
        xpAmount: Number(xpAmount || 0),
        duration: 4600,
        ...opts,
      })
    },

    edit(message, title = 'Đã cập nhật thay đổi', opts = {}) {
      return toastStore.addToast({
        type: 'edit',
        message,
        title,
        icon: 'bi-sliders2',
        duration: 4200,
        ...opts,
      })
    },

    saved(message, title = 'Đã lưu thành công', opts = {}) {
      return toastStore.addToast({
        type: 'saved',
        message,
        title,
        icon: 'bi-bookmark-check-fill',
        ...opts,
      })
    },

    review(message, title = 'Cần ôn tập', opts = {}) {
      return toastStore.addToast({
        type: 'review',
        message,
        title,
        icon: 'bi-arrow-clockwise',
        ...opts,
      })
    },

    mastered(message, title = 'Đã ghi nhớ', opts = {}) {
      return toastStore.addToast({
        type: 'mastered',
        message,
        title,
        icon: 'bi-stars',
        ...opts,
      })
    },

    remembered(message, title = 'Đã ghi nhớ', opts = {}) {
      return toastStore.addToast({
        type: 'mastered',
        message,
        title,
        icon: 'bi-stars',
        ...opts,
      })
    },

    info(message, title = 'Thông báo', opts = {}) {
      return toastStore.addToast({
        type: 'info',
        message,
        title,
        icon: 'bi-info-circle-fill',
        ...opts,
      })
    },

    warning(message, title = 'Lưu ý', opts = {}) {
      return toastStore.addToast({
        type: 'warning',
        message,
        title,
        icon: 'bi-exclamation-triangle-fill',
        duration: 4500,
        ...opts,
      })
    },

    streak(days, message = null, opts = {}) {
      return toastStore.addToast({
        type: 'streak',
        message: message || `Bạn đã duy trì chuỗi học ${days} ngày liên tiếp! Tuyệt vời! 🔥`,
        title: `Chuỗi Học Tập • ${days} Ngày 🔥`,
        icon: 'bi-fire',
        duration: 4500,
        ...opts,
      })
    },

    fromNotification(notif) {
      if (!notif || !(notif.toast_message || notif.message)) return null
      const xpAmt = notif.toast_xp !== undefined ? Number(notif.toast_xp || 0) : Number(notif.xp_amount || 0)
      let type = 'info'
      if (xpAmt > 0 || notif.level === 'xp' || notif.category === 'xp') {
        type = 'xp'
      } else if (notif.category === 'edit') {
        type = 'edit'
      } else if (notif.level === 'success' || notif.category === 'achievement' || notif.category === 'learning') {
        type = 'success'
      } else if (notif.level === 'warning') {
        type = 'warning'
      } else if (notif.level === 'error') {
        type = 'error'
      }

      return toastStore.addToast({
        type,
        title: notif.toast_title || notif.title || 'Thông báo mới',
        message: notif.toast_message || notif.message,
        xpAmount: xpAmt,
        actionUrl: notif.action_url || null,
        actionLabel: notif.action_url?.includes('/history') ? 'Xem lịch sử' : 'Xem chi tiết',
        duration: xpAmt > 0 ? 4800 : 4200,
      })
    },

    dismiss(id) {
      toastStore.removeToast(id)
    },

    clear() {
      toastStore.clearAll()
    },
  }
}

export default useToast
