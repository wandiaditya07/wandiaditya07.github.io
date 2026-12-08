<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useScroll } from '../composables/useScroll'
import { portfolio } from '../store/portfolio'
import Icon from './Icon.vue'

const { scrollY, scrollProgress } = useScroll()
const links = [
  ['home', 'Home'],
  ['about', 'About'],
  ['skills', 'Skills'],
  ['portfolio', 'Portfolio'],
  ['contact', 'Contact'],
]
const active = ref('home')
const open = ref(false)

let io
onMounted(() => {
  io = new IntersectionObserver(
    (es) => es.forEach((e) => e.isIntersecting && (active.value = e.target.id)),
    { rootMargin: '-45% 0px -50% 0px' },
  )
  links.forEach(([id]) => {
    const el = document.getElementById(id)
    el && io.observe(el)
  })
})
onBeforeUnmount(() => io?.disconnect())
</script>

<template>
  <header class="nav" :class="{ solid: scrollY > 30 }">
    <div class="container nav-inner">
      <a href="#home" class="brand">{{ portfolio.profile.shortName }}</a>

      <nav :class="{ open }" aria-label="Navigasi utama">
        <a
          v-for="[id, label] in links"
          :key="id"
          :href="'#' + id"
          :class="{ active: active === id }"
          @click="open = false"
        >
          {{ label }}
        </a>
      </nav>

      <button class="burger" :aria-label="open ? 'Tutup menu' : 'Buka menu'" @click="open = !open">
        <Icon :name="open ? 'x' : 'menu'" :size="22" />
      </button>
    </div>

    <div class="progress-track" aria-hidden="true">
      <div class="progress" :style="{ transform: `scaleX(${scrollProgress})` }"></div>
    </div>
  </header>
</template>

<style scoped>
.nav {
  position: fixed;
  inset: 0 0 auto 0;
  z-index: 90;
  background: rgba(245, 242, 235, 0.72);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid transparent;
  transition: background-color 0.3s, border-color 0.3s;
}
.nav.solid {
  background: rgba(245, 242, 235, 0.94);
  border-bottom-color: var(--line);
}
.nav-inner {
  height: 68px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.brand {
  font-weight: 600;
  font-size: 0.98rem;
  letter-spacing: -0.015em;
}
nav {
  display: flex;
  align-items: center;
  gap: 2rem;
}
nav a {
  position: relative;
  font-size: 0.88rem;
  color: var(--muted);
  padding: 0.25rem 0;
  transition: color 0.25s;
}
nav a::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -2px;
  height: 1.5px;
  background: var(--ink);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.3s var(--ease);
}
nav a:hover,
nav a.active {
  color: var(--ink);
}
nav a.active::after {
  transform: scaleX(1);
  background: var(--accent);
}
.burger {
  display: none;
  z-index: 95;
}
.progress-track {
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 2px;
  pointer-events: none;
}
.progress {
  height: 100%;
  background: var(--accent);
  transform-origin: left;
}

@media (max-width: 760px) {
  .burger {
    display: grid;
    place-items: center;
  }
  nav {
    position: fixed;
    inset: 0;
    flex-direction: column;
    justify-content: center;
    gap: 1.5rem;
    background: var(--bg);
    opacity: 0;
    pointer-events: none;
    transform: translateY(-10px);
    transition: opacity 0.3s var(--ease), transform 0.3s var(--ease);
  }
  nav.open {
    opacity: 1;
    pointer-events: auto;
    transform: none;
  }
  nav a {
    font-size: 1.5rem;
    font-weight: 500;
  }
}
</style>
