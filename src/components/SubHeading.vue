<script setup>
defineProps({ index: String, title: String, count: Number })
</script>

<template>
  <div class="sub-head" v-reveal:up>
    <div class="sh-left">
      <span class="mono idx">{{ index }}</span>
      <h3>{{ title }}</h3>
    </div>
    <span class="mono count">{{ String(count).padStart(2, '0') }} item</span>
  </div>
</template>

<style scoped>
.sub-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 1rem;
  padding-bottom: 1rem;
  margin-bottom: 2.5rem;
  border-bottom: 1px solid var(--line);
}
.sh-left {
  display: flex;
  align-items: baseline;
  gap: 0.85rem;
}
.idx {
  font-size: 0.78rem;
  color: var(--accent);
}
h3 {
  font-size: clamp(1.35rem, 2.6vw, 1.85rem);
  font-weight: 600;
}
.count {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--muted);
}
</style>
