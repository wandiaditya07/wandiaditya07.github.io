<script setup>
import { ref } from 'vue'
import { portfolio } from '../store/portfolio'
import SmartImg from './SmartImg.vue'
import Icon from './Icon.vue'
import Lightbox from './Lightbox.vue'

const active = ref(null)
</script>

<template>
  <div class="cert-grid">
    <div
      v-for="(c, i) in portfolio.certificates"
      :key="c.title + i"
      v-reveal:up="(i % 3) * 0.08"
    >
      <button class="cert" @click="active = c">
        <div class="cert-mat">
          <div class="cert-media">
            <SmartImg :src="c.image" :label="c.title" hint="CERTIFICATE" />
          </div>
        </div>

        <div class="cert-body">
          <div class="cert-top mono">
            <span>{{ c.issuer }}</span>
            <span>{{ c.date }}</span>
          </div>
          <h4>{{ c.title }}</h4>
          <span class="view-link">
            Lihat sertifikat <Icon name="arrowUpRight" :size="14" />
          </span>
        </div>
      </button>
    </div>
  </div>

  <Lightbox :item="active" @close="active = null" />
</template>

<style scoped>
.cert-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.5rem;
}

.cert {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  text-align: left;
  border-radius: 4px;
  background: var(--card);
  border: 1px solid var(--line);
  overflow: hidden;
  transition: border-color 0.25s var(--ease), transform 0.3s var(--ease);
}

.cert:hover {
  border-color: var(--ink);
  transform: translateY(-3px);
}

.cert-mat {
  padding: 0.75rem;
  background: var(--bg-alt);
  border-bottom: 1px solid var(--line);
}

.cert-media {
  aspect-ratio: 16 / 11;
  overflow: hidden;
  border: 1px solid var(--line);
  background: var(--card);
}

.cert-media :deep(.smart-img),
.cert-media :deep(.smart-ph) {
  transition: transform 0.6s var(--ease);
}

.cert:hover .cert-media :deep(.smart-img),
.cert:hover .cert-media :deep(.smart-ph) {
  transform: scale(1.04);
}

.cert-body {
  display: flex;
  flex-direction: column;
  flex: 1;
  padding: 1.25rem;
}

.cert-top {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  font-size: 0.72rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
  margin-bottom: 0.6rem;
}

.cert-body h4 {
  font-size: 1.05rem;
  line-height: 1.35;
  margin-bottom: 1.1rem;
}

.view-link {
  margin-top: auto;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.84rem;
  font-weight: 500;
  color: var(--ink-soft);
  transition: color 0.25s;
}

.cert:hover .view-link {
  color: var(--accent);
}

@media (max-width: 960px) {
  .cert-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .cert-grid {
    grid-template-columns: 1fr;
  }
}
</style>
