<script setup>
import { ref, computed } from 'vue'
import { portfolio } from '../store/portfolio'
import { useScroll } from '../composables/useScroll'
import SmartImg from './SmartImg.vue'

const { scrollY } = useScroll()
const wrap = ref(null)

const progress = computed(() => {
  scrollY.value
  if (!wrap.value) return 0
  const r = wrap.value.getBoundingClientRect()
  const trigger = window.innerHeight * 0.65
  return Math.min(1, Math.max(0, (trigger - r.top) / r.height))
})
</script>

<template>
  <div ref="wrap" class="exp-list">
    <div class="rail" aria-hidden="true">
      <div class="rail-fill" :style="{ transform: `scaleY(${progress})` }"></div>
    </div>

    <article
      v-for="(e, i) in portfolio.experiences"
      :key="e.role + i"
      class="exp-row"
    >
      <div class="exp-marker" aria-hidden="true">
        <span class="dot"></span>
      </div>

      <div class="exp-media" v-reveal:mask>
        <div class="media-shell">
          <div class="p-frame exp-frame">
            <div class="p-media" v-parallax="{ y: 0.12, clamp: 40 }">
              <SmartImg :src="e.image" :label="e.company" :alt="e.role + ' — ' + e.company" hint="EXPERIENCE" />
            </div>
          </div>
          <span class="type-tag mono">{{ e.type }}</span>
        </div>
      </div>

      <div class="exp-body" v-reveal:up="0.1">
        <div class="exp-meta mono">
          <span>{{ e.date }}</span>
          <span class="sep">/</span>
          <span>{{ e.location }}</span>
        </div>

        <h4>{{ e.role }}</h4>
        <p class="company">{{ e.company }}</p>
        <p class="desc">{{ e.desc }}</p>

        <ul class="points">
          <li v-for="pt in e.points" :key="pt">{{ pt }}</li>
        </ul>

        <div class="tags">
          <span v-for="t in e.tags" :key="t">{{ t }}</span>
        </div>
      </div>
    </article>
  </div>
</template>

<style scoped>
.exp-list {
  position: relative;
  display: grid;
  gap: clamp(3rem, 6vw, 4.5rem);
}

.rail {
  position: absolute;
  left: 7px;
  top: 10px;
  bottom: 10px;
  width: 1px;
  background: var(--line);
}

.rail-fill {
  position: absolute;
  inset: 0;
  background: var(--accent);
  transform-origin: top;
}

.exp-row {
  position: relative;
  display: grid;
  grid-template-columns: 28px minmax(0, 0.95fr) minmax(0, 1.05fr);
  gap: clamp(1.5rem, 4vw, 3rem);
  align-items: start;
}

.exp-marker {
  padding-top: 0.45rem;
}

.dot {
  display: block;
  width: 15px;
  height: 15px;
  border-radius: 50%;
  background: var(--bg);
  border: 2px solid var(--ink);
  transition: border-color 0.3s;
}

.exp-row:hover .dot {
  border-color: var(--accent);
}

.media-shell {
  position: relative;
  padding: 0.6rem;
  border: 1px solid var(--line);
  background: var(--card);
  border-radius: 4px;
}

.exp-frame {
  aspect-ratio: 16 / 10;
  border-radius: 2px;
}

.type-tag {
  position: absolute;
  top: 1.25rem;
  left: 1.25rem;
  padding: 0.28rem 0.65rem;
  font-size: 0.68rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  background: var(--bg);
  color: var(--ink);
  border: 1px solid var(--line-strong);
  border-radius: 2px;
}

.exp-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.74rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
  margin-bottom: 0.75rem;
}

.sep {
  color: var(--accent);
}

.exp-body h4 {
  font-size: clamp(1.3rem, 2.2vw, 1.6rem);
  margin-bottom: 0.25rem;
}

.company {
  font-size: 0.98rem;
  font-weight: 500;
  color: var(--ink-soft);
  margin-bottom: 1rem;
}

.desc {
  color: var(--muted);
  font-size: 0.94rem;
  margin-bottom: 1rem;
}

.points {
  list-style: none;
  display: grid;
  gap: 0.45rem;
  margin-bottom: 1.35rem;
}

.points li {
  position: relative;
  padding-left: 1.15rem;
  font-size: 0.9rem;
  color: var(--ink-soft);
}

.points li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0.65em;
  width: 6px;
  height: 1px;
  background: var(--accent);
}

@media (max-width: 860px) {
  .exp-row {
    grid-template-columns: 24px 1fr;
    row-gap: 1.25rem;
    column-gap: 1.15rem;
  }
  .exp-marker {
    grid-row: 1 / span 2;
  }
  .exp-media,
  .exp-body {
    grid-column: 2;
  }
}
</style>
