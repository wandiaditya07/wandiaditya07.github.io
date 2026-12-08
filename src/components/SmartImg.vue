<script setup>
import { ref, watch, computed } from 'vue'
import { resolveAssetUrl } from '../store/portfolio'

const props = defineProps({
  src: String,
  alt: String,
  label: String,
  hint: { type: String, default: 'IMAGE' },
  contain: Boolean,
})

const resolvedSrc = computed(() => resolveAssetUrl(props.src))
const failed = ref(!resolvedSrc.value)
watch(resolvedSrc, (v) => (failed.value = !v))

const fileHint = computed(() => {
  if (!props.src) return 'Tambahkan gambar via /admin'
  if (props.src.startsWith('data:') || /^https?:\/\//.test(props.src)) return 'Gambar gagal dimuat'
  return 'public/' + props.src.replace(/^\//, '')
})
</script>

<template>
  <img
    v-if="!failed"
    class="smart-img"
    :class="{ contain }"
    :src="resolvedSrc"
    :alt="alt || label"
    loading="lazy"
    @error="failed = true"
  />
  <div v-else class="smart-ph" role="img" :aria-label="alt || label">
    <span class="crop tl"></span>
    <span class="crop tr"></span>
    <span class="crop bl"></span>
    <span class="crop br"></span>
    <span class="ph-tag mono">{{ hint }}</span>
    <strong class="ph-title">{{ label || alt }}</strong>
    <span class="ph-path mono">{{ fileHint }}</span>
  </div>
</template>

<style scoped>
.smart-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.smart-img.contain {
  object-fit: contain;
}
.smart-ph {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 180px;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  text-align: center;
  background-color: #e4dfd4;
  background-image:
    linear-gradient(rgba(20, 19, 17, 0.045) 1px, transparent 1px),
    linear-gradient(90deg, rgba(20, 19, 17, 0.045) 1px, transparent 1px);
  background-size: 32px 32px;
  color: var(--ink-soft);
}
.crop {
  position: absolute;
  width: 12px;
  height: 12px;
  border-color: rgba(20, 19, 17, 0.28);
  border-style: solid;
  border-width: 0;
}
.tl { top: 14px; left: 14px; border-top-width: 1px; border-left-width: 1px; }
.tr { top: 14px; right: 14px; border-top-width: 1px; border-right-width: 1px; }
.bl { bottom: 14px; left: 14px; border-bottom-width: 1px; border-left-width: 1px; }
.br { bottom: 14px; right: 14px; border-bottom-width: 1px; border-right-width: 1px; }
.ph-tag {
  font-size: 0.68rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--muted);
}
.ph-title {
  font-size: 0.98rem;
  font-weight: 600;
  color: var(--ink);
  max-width: 24ch;
}
.ph-path {
  font-size: 0.7rem;
  color: var(--subtle);
}
</style>
