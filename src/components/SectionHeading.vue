<script setup>
defineProps({
  num: String,
  eyebrow: String,
  title: String,
  italic: String,
  desc: String,
  dark: Boolean,
})
</script>

<template>
  <div class="sec-head" :class="{ dark }">
    <div class="sh-main" v-reveal:up>
      <p class="eyebrow mono">
        <span class="idx">{{ num }}</span>
        <span class="dash" aria-hidden="true"></span>
        <span>{{ eyebrow }}</span>
      </p>
      <h2>
        {{ title }}<template v-if="italic"> <span class="serif">{{ italic }}</span></template>
      </h2>
    </div>
    <p v-if="desc" class="sh-desc" v-reveal:up="0.1">{{ desc }}</p>
  </div>
</template>

<style scoped>
.sec-head {
  display: grid;
  grid-template-columns: 1.2fr 0.8fr;
  gap: 2rem;
  align-items: end;
  margin-bottom: clamp(3rem, 6vw, 4.5rem);
}
.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.74rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--muted);
  margin-bottom: 1rem;
}
.idx {
  color: var(--accent);
  font-weight: 500;
}
.dash {
  width: 28px;
  height: 1px;
  background: currentColor;
  opacity: 0.45;
}
h2 {
  font-size: clamp(2.1rem, 4.6vw, 3.5rem);
  font-weight: 600;
  letter-spacing: -0.03em;
}
h2 .serif {
  font-size: 1.12em;
  font-weight: 400;
}
.sh-desc {
  color: var(--muted);
  font-size: 0.96rem;
  max-width: 44ch;
  justify-self: end;
}
.dark .eyebrow { color: var(--dark-muted); }
.dark h2 { color: var(--dark-ink); }
.dark .sh-desc { color: var(--dark-muted); }

@media (max-width: 820px) {
  .sec-head {
    grid-template-columns: 1fr;
    gap: 1rem;
  }
  .sh-desc {
    justify-self: start;
  }
}
</style>
