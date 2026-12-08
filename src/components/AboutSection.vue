<script setup>
import { computed } from 'vue'
import { portfolio } from '../store/portfolio'
import SectionHeading from './SectionHeading.vue'
import SmartImg from './SmartImg.vue'
import Icon from './Icon.vue'

const profile = computed(() => portfolio.profile)
const sec = computed(() => portfolio.sections.about)
</script>

<template>
  <section id="about" class="section">
    <div class="container">
      <SectionHeading
        num="01"
        :eyebrow="sec.eyebrow"
        :title="sec.title"
        :italic="sec.italic"
        :desc="sec.desc"
      />

      <div class="about-grid">
        <div class="about-copy">
          <p class="lead" v-reveal:up>{{ profile.aboutLead }}</p>

          <div class="bio">
            <p v-for="(p, i) in profile.about" :key="i" v-reveal:up="0.08 + i * 0.08">
              {{ p }}
            </p>
          </div>

          <div v-if="portfolio.hobbies.length" class="hobbies-block" v-reveal:up="0.2">
            <p class="label mono">Hobi & Minat</p>
            <ul class="hobby-list">
              <li v-for="(h, i) in portfolio.hobbies" :key="i">
                <span class="mono h-num">{{ String(i + 1).padStart(2, '0') }}</span>
                <span>{{ h }}</span>
              </li>
            </ul>
          </div>

          <div v-if="profile.cv" class="cv-wrap" v-reveal:up="0.25">
            <a :href="profile.cv" class="btn outline" download>
              <Icon name="download" :size="16" /> Unduh CV
            </a>
          </div>
        </div>

        <div class="about-media" v-parallax="{ y: -0.05, clamp: 36 }">
          <figure class="portrait-card" v-reveal:mask>
            <div class="p-frame portrait-frame">
              <div class="p-media" v-parallax="{ y: 0.14, clamp: 48 }">
                <SmartImg :src="profile.photo" :label="profile.name" alt="Foto profil" hint="PORTRAIT" />
              </div>
            </div>
            <figcaption class="portrait-cap mono">
              <span>{{ profile.name }}</span>
              <span>{{ profile.location }}</span>
            </figcaption>
          </figure>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.about-grid {
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  gap: clamp(2.5rem, 6vw, 5.5rem);
  align-items: start;
}

.lead {
  font-size: clamp(1.25rem, 2.2vw, 1.65rem);
  font-weight: 500;
  line-height: 1.4;
  letter-spacing: -0.015em;
  color: var(--ink);
  margin-bottom: 1.75rem;
}

.bio {
  display: grid;
  gap: 1.1rem;
  color: var(--muted);
  font-size: 0.98rem;
  max-width: 56ch;
}

.hobbies-block {
  margin-top: 2.8rem;
  padding-top: 2rem;
  border-top: 1px solid var(--line);
}

.label {
  font-size: 0.74rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--muted);
  margin-bottom: 1.2rem;
}

.hobby-list {
  list-style: none;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem 1.5rem;
}

.hobby-list li {
  display: flex;
  align-items: baseline;
  gap: 0.75rem;
  padding: 0.6rem 0;
  border-bottom: 1px solid var(--line);
  font-size: 0.94rem;
  color: var(--ink-soft);
  transition: color 0.25s, border-color 0.25s;
}

.hobby-list li:hover {
  color: var(--ink);
  border-bottom-color: var(--ink);
}

.h-num {
  font-size: 0.72rem;
  color: var(--accent);
}

.cv-wrap {
  margin-top: 2.2rem;
}

.portrait-card {
  border: 1px solid var(--line);
  background: var(--card);
  padding: 0.75rem;
  border-radius: 4px;
}

.portrait-frame {
  aspect-ratio: 4 / 5;
  border-radius: 2px;
}

.portrait-cap {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.85rem 0.25rem 0.2rem;
  font-size: 0.72rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
}

@media (max-width: 860px) {
  .about-grid {
    grid-template-columns: 1fr;
  }
  .about-media {
    max-width: 420px;
    width: 100%;
  }
}

@media (max-width: 520px) {
  .hobby-list {
    grid-template-columns: 1fr;
  }
}
</style>
