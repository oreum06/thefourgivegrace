// 브라우저 저장소 (사생활 보호 모드 등에서 실패해도 앱은 계속 동작)
const P = 'byeolsai:'
export const store = {
  get(k, fallback = null) {
    try {
      const v = localStorage.getItem(P + k)
      return v == null ? fallback : JSON.parse(v)
    } catch { return fallback }
  },
  set(k, v) {
    try {
      if (v == null) localStorage.removeItem(P + k)
      else localStorage.setItem(P + k, JSON.stringify(v))
    } catch { /* 저장 못 해도 괜찮아요 */ }
  },
  clearAll() {
    try {
      for (const k of Object.keys(localStorage)) if (k.startsWith(P)) localStorage.removeItem(k)
    } catch { /* noop */ }
  },
}
