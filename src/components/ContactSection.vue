<script setup>
import { ref, computed } from 'vue'
import { portfolio } from '../store/portfolio'
import SectionHeading from './SectionHeading.vue'
import Icon from './Icon.vue'

const profile = computed(() => portfolio.profile)
const sec = computed(() => portfolio.sections.contact)
const copied = ref(false)
async function copyEmail() {
  try {
    await navigator.clipboard.writeText(profile.value.email)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    window.location.href = 'mailto:' + profile.value.email
  }
}

const cleanUrl = (url) => (url || '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
</script>

<template>
  <section id="contact" class="section contact">
    <div class="container">
      <SectionHeading
        num="04"
        :eyebrow="sec.eyebrow"
        :title="sec.title"
        :italic="sec.italic"
        :desc="sec.desc"
        dark
      />

      <div class="channels">
        <!-- Email row -->
        <div class="ch-row" v-reveal:up>
          <span class="mono ch-idx">01 / EMAIL</span>
          <a :href="'mailto:' + profile.email" class="ch-val">
            {{ profile.email }}
          </a>
          <div class="ch-actions">
            <a :href="'mailto:' + profile.email" class="ch-btn primary">
              Kirim Email <Icon name="arrowUpRight" :size="15" />
            </a>
            <button class="ch-btn" @click="copyEmail">
              <Icon :name="copied ? 'check' : 'copy'" :size="15" />
              {{ copied ? 'Tersalin' : 'Salin' }}
            </button>
          </div>
        </div>

        <!-- LinkedIn row -->
        <a
          :href="profile.linkedin"
          target="_blank"
          rel="noopener"
          class="ch-row link"
          v-reveal:up="0.08"
        >
          <span class="mono ch-idx">02 / LINKEDIN</span>
          <span class="ch-val">{{ cleanUrl(profile.linkedin) }}</span>
          <span class="ch-go">
            <Icon name="linkedin" :size="16" />
            <span>Kunjungi Profil</span>
            <Icon name="arrowUpRight" :size="16" class="arr" />
          </span>
        </a>

        <!-- GitHub row -->
        <a
          :href="profile.github"
          target="_blank"
          rel="noopener"
          class="ch-row link"
          v-reveal:up="0.16"
        >
          <span class="mono ch-idx">03 / GITHUB</span>
          <span class="ch-val">{{ cleanUrl(profile.github) }}</span>
          <span class="ch-go">
            <Icon name="github" :size="16" />
            <span>Lihat Repository</span>
            <Icon name="arrowUpRight" :size="16" class="arr" />
          </span>
        </a>
      </div>

      <footer class="foot">
        <span class="mono">© {{ new Date().getFullYear() }} {{ profile.name }}</span>
        <a href="#home" class="back-top mono">
          Kembali ke atas <Icon name="arrowUp" :size="14" />
        </a>
      </footer>
    </div>
  </section>
</template>

<style scoped>
.contact {
  background: var(--dark-bg);
  color: var(--dark-ink);
  border-top: 0;
  padding-bottom: 2.5rem;
}

.channels {
  border-top: 1px solid var(--dark-line);
}

.ch-row {
  display: grid;
  grid-template-columns: 180px 1fr auto;
  gap: 1.5rem 2rem;
  align-items: center;
  padding: 2rem 0;
  border-bottom: 1px solid var(--dark-line);
  transition: border-color 0.25s;
}

.ch-idx {
  font-size: 0.74rem;
  letter-spacing: 0.12em;
  color: var(--dark-muted);
}

.ch-val {
  font-size: clamp(1.1rem, 2.4vw, 1.75rem);
  font-weight: 500;
  letter-spacing: -0.02em;
  word-break: break-word;
  transition: color 0.25s;
}

.ch-val:hover,
.ch-row.link:hover .ch-val {
  color: var(--accent);
}

.ch-actions {
  display: flex;
  gap: 0.65rem;
  flex-wrap: wrap;
}

.ch-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.6rem 1.05rem;
  border-radius: 4px;
  font-size: 0.85rem;
  font-weight: 500;
  border: 1px solid var(--dark-line);
  color: var(--dark-ink);
  transition: background-color 0.25s, border-color 0.25s, color 0.25s;
}

.ch-btn:hover {
  border-color: var(--dark-ink);
  background: rgba(245, 242, 235, 0.08);
}

.ch-btn.primary {
  background: var(--dark-ink);
  color: var(--dark-bg);
  border-color: var(--dark-ink);
}

.ch-btn.primary:hover {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}

.ch-go {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  font-size: 0.9rem;
  color: var(--dark-muted);
  transition: color 0.25s;
}

.ch-go .arr {
  transition: transform 0.25s var(--ease);
}

.ch-row.link:hover .ch-go {
  color: var(--dark-ink);
}

.ch-row.link:hover .arr {
  transform: translate(3px, -3px);
}

.foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
  margin-top: 5rem;
  padding-top: 1.8rem;
  border-top: 1px solid var(--dark-line);
  font-size: 0.76rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--dark-muted);
}

.back-top {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  transition: color 0.25s;
}

.back-top:hover {
  color: var(--dark-ink);
}

@media (max-width: 860px) {
  .ch-row {
    grid-template-columns: 1fr;
    gap: 0.85rem;
    padding: 1.6rem 0;
  }
}
</style>
