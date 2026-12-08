import { ref } from 'vue'

export const scrollY = ref(0)
export const scrollProgress = ref(0)

let initialized = false

export function useScroll() {
  if (!initialized && typeof window !== 'undefined') {
    initialized = true
    const update = () => {
      scrollY.value = window.scrollY
      const max = document.documentElement.scrollHeight - window.innerHeight
      scrollProgress.value = max > 0 ? scrollY.value / max : 0
    }
    let ticking = false
    window.addEventListener(
      'scroll',
      () => {
        if (ticking) return
        ticking = true
        requestAnimationFrame(() => {
          update()
          ticking = false
        })
      },
      { passive: true },
    )
    window.addEventListener('resize', update)
    update()
  }
  return { scrollY, scrollProgress }
}
