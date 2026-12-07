import { useCallback, useEffect, useRef } from 'react';

/**
 * Queue tuần tự để đảm bảo trạng thái Thẻ 3D (Quên / Cần ôn / Đã nhớ / Hủy nhớ)
 * luôn đồng bộ chính xác theo thứ tự thao tác khi bấm liên tiếp nhanh trên điện thoại.
 */
export function useCardStatusQueue() {
  const queueRef = useRef([]);
  const runningRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const drainQueue = useCallback(async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    try {
      while (queueRef.current.length > 0 && mountedRef.current) {
        const task = queueRef.current.shift();
        if (task) {
          try {
            const res = await task.fn();
            task.resolve(res);
          } catch (err) {
            task.reject(err);
          }
        }
      }
    } finally {
      runningRef.current = false;
    }
  }, []);

  const enqueueCardTask = useCallback(
    (key, fn) => {
      return new Promise((resolve, reject) => {
        // Loại bỏ tác vụ cũ cùng key đang chờ để tránh ghi đè ngược thứ tự
        const pendingIdx = queueRef.current.findIndex((t) => t.key === key);
        if (pendingIdx !== -1) {
          const [dropped] = queueRef.current.splice(pendingIdx, 1);
          dropped.resolve({ skipped: true });
        }
        queueRef.current.push({ key, fn, resolve, reject });
        drainQueue();
      });
    },
    [drainQueue]
  );

  const clearCardQueue = useCallback(() => {
    queueRef.current = [];
  }, []);

  return {
    enqueueCardTask,
    clearCardQueue,
  };
}
