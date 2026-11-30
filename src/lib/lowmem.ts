// Single source of truth for "this device cannot afford iPad-class bitmaps".
// Android Chrome reports navigator.deviceMemory (approximate GiB, often
// rounded); some devices under-report or omit it entirely, so the user can
// force the low-memory path with ?lowmem=1 in the URL or via
//   localStorage.setItem('markup-web-lowmem', '1')
export const LOW_MEM = (() => {
  if (typeof navigator === 'undefined') return false
  try {
    const forced = localStorage.getItem('markup-web-lowmem')
    if (forced === '1') return true
    if (forced === '0') return false // explicit opt-out wins
    if (typeof location !== 'undefined') {
      if (/[?&]lowmem=1(&|$)/.test(location.search)) return true
      if (/[?&]lowmem=0(&|$)/.test(location.search)) return false
    }
  } catch { /* private mode */ }
  const ua = navigator.userAgent || ''
  const maxTouch = (navigator as Navigator & { maxTouchPoints?: number }).maxTouchPoints ?? 0
  // iOS Safari never reports deviceMemory and its canvas/tab memory ceilings
  // are the tightest of the supported browsers — always take the bounded path
  if (/iPhone|iPad|iPod/.test(ua)) return true
  if (navigator.platform === 'MacIntel' && maxTouch > 1) return true // iPadOS desktop-mode
  // Android Chrome tabs get a fraction of total RAM and deviceMemory is often
  // absent/rounded up — the export path crashed outright there, so take the
  // bounded path on Android too (?lowmem=0 opts out on high-end devices)
  if (/Android/.test(ua)) return true
  const dm = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
  return typeof dm === 'number' ? dm <= 4 : false
})()
