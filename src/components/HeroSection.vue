<script setup>
import { computed } from 'vue'
import { useScroll } from '../composables/useScroll'
import { portfolio } from '../store/portfolio'
import Icon from './Icon.vue'

const { scrollY } = useScroll()
const year = new Date().getFullYear()
const profile = computed(() => portfolio.profile)

const headlineStyle = computed(() => {
  const y = Math.min(scrollY.value, 900)
  return {
    transform: `translate3d(0, ${(y * 0.18).toFixed(1)}px, 0)`,
    opacity: Math.max(0.15, 1 - y / 760),
  }
})

const bgNumStyle = computed(() => {
  const y = Math.min(scrollY.value, 900)
  return {
    transform: `translate3d(0, ${(y * 0.34).toFixed(1)}px, 0)`,
  }
})
</script>

<template>
  <section id="home" class="hero">
    <!-- subtle architectural column guides -->
    <div class="grid-lines" aria-hidden="true">
      <span></span><span></span><span></span><span></span>
    </div>

    <!-- parallax background editorial numeral -->
    <div class="bg-year serif" aria-hidden="true" :style="bgNumStyle">{{ year }}</div>

    <div class="container hero-inner">
      <div class="meta-bar mono">
        <span>PORTOFOLIO / {{ year }}</span>
        <span class="meta-mid">{{ profile.location }}</span>
        <span class="avail"><i aria-hidden="true"></i> {{ profile.availability }}</span>
      </div>

      <div class="hero-main" :style="headlineStyle">
        <p class="kicker mono">{{ profile.role }} — {{ profile.focus }}</p>
        <h1>
          {{ profile.name }}<span class="accent-dot">.</span>
        </h1>
        <p class="display-sub serif">
          {{ portfolio.sections.heroSub }}
        </p>
      </div>

      <div class="hero-foot">
        <div class="foot-left">
          <p class="tagline">{{ profile.tagline }}</p>
          <div class="actions">
            <a href="#portfolio" class="btn">
              Lihat Portofolio <Icon name="arrowRight" :size="16" />
            </a>
            <a href="#contact" class="btn outline">Hubungi Saya</a>
          </div>
        </div>

        <div class="foot-right">
          <div class="links">
            <a :href="profile.github" target="_blank" rel="noopener">
              GitHub <Icon name="arrowUpRight" :size="15" />
            </a>
            <a :href="profile.linkedin" target="_blank" rel="noopener">
              LinkedIn <Icon name="arrowUpRight" :size="15" />
            </a>
            <a :href="'mailto:' + profile.email">
              Email <Icon name="arrowUpRight" :size="15" />
            </a>
          </div>

          <a href="#about" class="scroll-cue mono">
            <span>Scroll untuk menjelajah</span>
            <Icon name="arrowDown" :size="14" />
          </a>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero {
  position: relative;
  min-height: 100svh;
  padding-top: 68px;
  display: flex;
  overflow: hidden;
  background: var(--bg);
}

.grid-lines {
  position: absolute;
  inset: 0;
  width: min(1180px, 90%);
  margin: 0 auto;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  pointer-events: none;
}
.grid-lines span {
  border-left: 1px solid rgba(20, 19, 17, 0.045);
}
.grid-lines span:last-child {
  border-right: 1px solid rgba(20, 19, 17, 0.045);
}

.bg-year {
  position: absolute;
  right: -2%;
  top: 10%;
  font-size: clamp(12rem, 28vw, 26rem);
  line-height: 0.85;
  color: rgba(20, 19, 17, 0.035);
  pointer-events: none;
  user-select: none;
  will-change: transform;
}

.hero-inner {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 2.2rem 0 3rem;
  gap: 3rem;
}

.meta-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
  padding-bottom: 1.2rem;
  border-bottom: 1px solid var(--line);
  font-size: 0.74rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--muted);
}

.avail {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  color: var(--ink-soft);
}
.avail i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--accent);
}

.hero-main {
  padding: clamp(1.5rem, 5vh, 4rem) 0;
  will-change: transform, opacity;
  animation: heroIn 0.9s var(--ease) both;
}

@keyframes heroIn {
  from {
    opacity: 0;
    transform: translateY(24px);
  }
}

.kicker {
  font-size: 0.78rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 1.1rem;
}

h1 {
  font-size: clamp(2.8rem, 8vw, 6.2rem);
  font-weight: 600;
  line-height: 1.02;
  letter-spacing: -0.04em;
  max-width: 14ch;
}

.accent-dot {
  color: var(--accent);
}

.display-sub {
  margin-top: 1.25rem;
  font-size: clamp(1.45rem, 3.2vw, 2.5rem);
  line-height: 1.25;
  color: var(--ink-soft);
  max-width: 30ch;
}

.hero-foot {
  display: grid;
  grid-template-columns: 1.2fr 0.8fr;
  gap: 2.5rem;
  align-items: end;
  padding-top: 2rem;
  border-top: 1px solid var(--line);
}

.tagline {
  color: var(--muted);
  max-width: 52ch;
  font-size: 0.98rem;
  margin-bottom: 1.5rem;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.8rem;
}

.foot-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 1.6rem;
}

.links {
  display: flex;
  flex-wrap: wrap;
  gap: 1.4rem;
}

.links a {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--ink);
  transition: color 0.25s;
}
.links a :deep(svg) {
  transition: transform 0.25s var(--ease);
}
.links a:hover {
  color: var(--accent);
}
.links a:hover :deep(svg) {
  transform: translate(2px, -2px);
}

.scroll-cue {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.72rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--muted);
  transition: color 0.25s;
}
.scroll-cue:hover {
  color: var(--ink);
}

@media (max-width: 820px) {
  .meta-mid {
    display: none;
  }
  .hero-foot {
    grid-template-columns: 1fr;
    gap: 2rem;
  }
  .foot-right {
    align-items: flex-start;
  }
}
</style>
