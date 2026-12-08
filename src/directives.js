const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// ---------- v-reveal:[type]="delay" ----------
// type: up (default) | mask
let revealIO
const getRevealIO = () =>
  (revealIO ||= new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in')
          revealIO.unobserve(e.target)
        }
      }),
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
  ))

export const reveal = {
  mounted(el, b) {
    el.classList.add('rv', 'rv-' + (b.arg || 'up'))
    if (b.value != null) el.style.setProperty('--d', b.value + 's')
    if (reducedMotion()) {
      el.classList.add('in')
      return
    }
    getRevealIO().observe(el)
  },
  unmounted(el) {
    revealIO?.unobserve(el)
  },
}

// ---------- v-parallax="{ x, y, scale, clamp }" or number (y speed) ----------
// Smooth scroll-linked parallax relative to viewport center.
const pItems = new Set()
let pTicking = false
let pInit = false

function updateParallax() {
  if (reducedMotion()) {
    pTicking = false
    return
  }
  const vh = window.innerHeight
  pItems.forEach(({ el, opts }) => {
    const ref = (opts.refParent === false ? el : el.parentElement || el).getBoundingClientRect()
    if (ref.bottom < -250 || ref.top > vh + 250) return
    const off = -(ref.top + ref.height / 2 - vh / 2)
    const limit = opts.clamp ?? 90
    const clampVal = (v) => Math.max(-limit, Math.min(limit, v))
    const x = opts.x ? clampVal(opts.x * off) : 0
    const y = opts.y ? clampVal(opts.y * off) : 0
    const scale = opts.scale ? ` scale(${opts.scale})` : ''
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)${scale}`
  })
  pTicking = false
}

const requestParallax = () => {
  if (pTicking) return
  pTicking = true
  requestAnimationFrame(updateParallax)
}

export const parallax = {
  mounted(el, b) {
    if (reducedMotion()) return
    const opts = typeof b.value === 'number' ? { y: b.value } : b.value || { y: 0.12 }
    el.style.willChange = 'transform'
    pItems.add({ el, opts })
    if (!pInit) {
      pInit = true
      window.addEventListener('scroll', requestParallax, { passive: true })
      window.addEventListener('resize', requestParallax)
    }
    requestParallax()
  },
  unmounted(el) {
    pItems.forEach((it) => it.el === el && pItems.delete(it))
  },
}
