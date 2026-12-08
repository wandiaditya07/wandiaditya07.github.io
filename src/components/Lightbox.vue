<script setup>
import { watch, onMounted, onBeforeUnmount } from 'vue'
import SmartImg from './SmartImg.vue'
import Icon from './Icon.vue'

const props = defineProps({ item: Object })
const emit = defineEmits(['close'])

const onKey = (e) => e.key === 'Escape' && emit('close')
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  document.body.style.overflow = ''
})
watch(() => props.item, (v) => (document.body.style.overflow = v ? 'hidden' : ''))
</script>

<template>
  <Teleport to="body">
    <Transition name="lb">
      <div v-if="item" class="lb" role="dialog" aria-modal="true" @click.self="emit('close')">
        <div class="lb-box">
          <button class="lb-close" aria-label="Tutup" @click="emit('close')">
            <Icon name="x" :size="20" />
          </button>

          <div class="lb-img">
            <SmartImg :src="item.image" :label="item.title" hint="CERTIFICATE" contain />
          </div>

          <div class="lb-info">
            <div>
              <p class="mono lb-meta">{{ item.issuer }} — {{ item.date }}</p>
              <h4>{{ item.title }}</h4>
            </div>
            <a
              v-if="item.credential && item.credential !== '#'"
              :href="item.credential"
              target="_blank"
              rel="noopener"
              class="btn sm"
            >
              Lihat Kredensial <Icon name="arrowUpRight" :size="15" />
            </a>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.lb {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: grid;
  place-items: center;
  padding: 1.5rem;
  background: rgba(20, 19, 17, 0.82);
  backdrop-filter: blur(6px);
}

.lb-box {
  position: relative;
  width: min(880px, 100%);
  border-radius: 4px;
  overflow: hidden;
  background: var(--card);
  border: 1px solid var(--line-strong);
}

.lb-img {
  aspect-ratio: 16 / 11;
  max-height: 70vh;
  width: 100%;
  background: var(--bg-alt);
  border-bottom: 1px solid var(--line);
}

.lb-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
  padding: 1.25rem 1.5rem;
}

.lb-meta {
  font-size: 0.72rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--muted);
  margin-bottom: 0.25rem;
}

.lb-info h4 {
  font-size: 1.15rem;
}

.lb-close {
  position: absolute;
  top: 0.85rem;
  right: 0.85rem;
  z-index: 2;
  width: 38px;
  height: 38px;
  border-radius: 4px;
  display: grid;
  place-items: center;
  background: var(--bg);
  color: var(--ink);
  border: 1px solid var(--line-strong);
  transition: background-color 0.2s, color 0.2s;
}

.lb-close:hover {
  background: var(--ink);
  color: var(--bg);
}

.lb-enter-active,
.lb-leave-active {
  transition: opacity 0.25s ease;
}
.lb-enter-active .lb-box,
.lb-leave-active .lb-box {
  transition: transform 0.35s var(--ease);
}
.lb-enter-from,
.lb-leave-to {
  opacity: 0;
}
.lb-enter-from .lb-box,
.lb-leave-to .lb-box {
  transform: translateY(16px) scale(0.97);
}
</style>
