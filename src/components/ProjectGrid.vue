<script setup>
import { ref, computed } from 'vue'
import { portfolio } from '../store/portfolio'
import SmartImg from './SmartImg.vue'
import Icon from './Icon.vue'

const cats = computed(() => ['Semua', ...new Set(portfolio.projects.map((p) => p.category).filter(Boolean))])
const cat = ref('Semua')
const filtered = computed(() =>
  cat.value === 'Semua' ? portfolio.projects : portfolio.projects.filter((p) => p.category === cat.value),
)
const countOf = (c) =>
  c === 'Semua' ? portfolio.projects.length : portfolio.projects.filter((p) => p.category === c).length
</script>

<template>
  <div class="tabs" role="tablist" aria-label="Filter kategori project" v-reveal:up>
    <button
      v-for="c in cats"
      :key="c"
      role="tab"
      :aria-selected="c === cat"
      :class="{ on: c === cat }"
      @click="cat = c"
    >
      {{ c }} <sup class="mono">{{ countOf(c) }}</sup>
    </button>
  </div>

  <TransitionGroup name="pj" tag="div" class="proj-grid">
    <article v-for="(p, i) in filtered" :key="p.title" class="proj" v-reveal:up="(i % 2) * 0.08">
      <div class="proj-media-wrap">
        <div class="p-frame proj-frame">
          <div class="p-media" v-parallax="{ y: 0.12, clamp: 40 }">
            <SmartImg :src="p.image" :label="p.title" hint="PROJECT" />
          </div>
        </div>
      </div>

      <div class="proj-body">
        <div class="proj-meta mono">
          <span>{{ p.category }}</span>
          <span v-if="p.year">{{ p.year }}</span>
        </div>

        <h4>{{ p.title }}</h4>
        <p>{{ p.desc }}</p>

        <div class="tags">
          <span v-for="t in p.tech" :key="t">{{ t }}</span>
        </div>

        <div class="proj-links">
          <a
            v-if="p.github"
            :href="p.github"
            target="_blank"
            rel="noopener"
            class="plink"
          >
            <Icon name="github" :size="15" />
            <span>GitHub</span>
            <Icon name="arrowUpRight" :size="14" class="arr" />
          </a>

          <a
            v-if="p.demo"
            :href="p.demo"
            target="_blank"
            rel="noopener"
            class="plink"
          >
            <span>Live Demo</span>
            <Icon name="arrowUpRight" :size="14" class="arr" />
          </a>

          <span v-if="!p.github && !p.demo" class="na mono">Private / Case Study</span>
        </div>
      </div>
    </article>
  </TransitionGroup>
</template>

<style scoped>
.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 1.6rem;
  margin-bottom: 2.4rem;
  border-bottom: 1px solid var(--line);
}

.tabs button {
  position: relative;
  padding: 0 0 0.85rem;
  font-size: 0.92rem;
  color: var(--muted);
  transition: color 0.25s;
}

.tabs button sup {
  font-size: 0.68rem;
  margin-left: 0.15rem;
  color: var(--subtle);
}

.tabs button::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 2px;
  background: var(--accent);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.3s var(--ease);
}

.tabs button:hover,
.tabs button.on {
  color: var(--ink);
}

.tabs button.on {
  font-weight: 600;
}

.tabs button.on::after {
  transform: scaleX(1);
}

.proj-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 2rem;
}

.proj {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--line);
  background: var(--card);
  border-radius: 4px;
  overflow: hidden;
  transition: border-color 0.25s var(--ease);
}

.proj:hover {
  border-color: var(--ink);
}

.proj-media-wrap {
  padding: 0.7rem;
  background: var(--bg-alt);
  border-bottom: 1px solid var(--line);
}

.proj-frame {
  aspect-ratio: 16 / 10;
  border-radius: 2px;
}

.proj-frame :deep(.smart-img),
.proj-frame :deep(.smart-ph) {
  transition: transform 0.7s var(--ease);
}

.proj:hover .proj-frame :deep(.smart-img),
.proj:hover .proj-frame :deep(.smart-ph) {
  transform: scale(1.04);
}

.proj-body {
  display: flex;
  flex-direction: column;
  flex: 1;
  padding: 1.5rem;
}

.proj-meta {
  display: flex;
  justify-content: space-between;
  font-size: 0.72rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--muted);
  margin-bottom: 0.6rem;
}

.proj-body h4 {
  font-size: 1.3rem;
  margin-bottom: 0.55rem;
}

.proj-body p {
  color: var(--muted);
  font-size: 0.94rem;
  margin-bottom: 1.25rem;
}

.proj-body .tags {
  margin-bottom: 1.4rem;
}

.proj-links {
  display: flex;
  flex-wrap: wrap;
  gap: 1.4rem;
  margin-top: auto;
  padding-top: 1.25rem;
  border-top: 1px solid var(--line);
}

.plink {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.88rem;
  font-weight: 500;
  color: var(--ink);
  transition: color 0.25s;
}

.plink .arr {
  transition: transform 0.25s var(--ease);
}

.plink:hover {
  color: var(--accent);
}

.plink:hover .arr {
  transform: translate(2px, -2px);
}

.na {
  font-size: 0.76rem;
  color: var(--subtle);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.pj-enter-active {
  transition: opacity 0.4s var(--ease), transform 0.4s var(--ease);
}
.pj-enter-from {
  opacity: 0;
  transform: translateY(16px);
}
.pj-move {
  transition: transform 0.4s var(--ease);
}
.pj-leave-active {
  display: none;
}

@media (max-width: 820px) {
  .proj-grid {
    grid-template-columns: 1fr;
  }
}
</style>
