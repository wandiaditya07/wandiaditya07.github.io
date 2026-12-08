<script setup>
import { computed } from 'vue'
import { portfolio } from '../store/portfolio'
import SectionHeading from './SectionHeading.vue'
import SubHeading from './SubHeading.vue'
import ExperienceTimeline from './ExperienceTimeline.vue'
import CertificateGrid from './CertificateGrid.vue'
import ProjectGrid from './ProjectGrid.vue'

const sec = computed(() => portfolio.sections.portfolio)
const quick = [
  ['exp', '01', 'Experience'],
  ['cert', '02', 'Certificates'],
  ['proj', '03', 'Projects'],
]
</script>

<template>
  <section id="portfolio" class="section">
    <div class="container">
      <SectionHeading
        num="03"
        :eyebrow="sec.eyebrow"
        :title="sec.title"
        :italic="sec.italic"
        :desc="sec.desc"
      />

      <nav class="quick-nav" aria-label="Bagian portofolio" v-reveal:up>
        <a v-for="[id, num, label] in quick" :key="id" :href="'#' + id">
          <span class="mono">{{ num }}</span> {{ label }}
        </a>
      </nav>

      <div id="exp" class="block">
        <SubHeading index="03.1" title="Experience" :count="portfolio.experiences.length" />
        <ExperienceTimeline />
      </div>

      <div id="cert" class="block">
        <SubHeading index="03.2" title="Certificates" :count="portfolio.certificates.length" />
        <CertificateGrid />
      </div>

      <div id="proj" class="block">
        <SubHeading index="03.3" title="Projects" :count="portfolio.projects.length" />
        <ProjectGrid />
      </div>
    </div>
  </section>
</template>

<style scoped>
.quick-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-bottom: 4.5rem;
}

.quick-nav a {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.55rem 1rem;
  border: 1px solid var(--line);
  border-radius: 4px;
  background: var(--card);
  font-size: 0.88rem;
  color: var(--ink-soft);
  transition: border-color 0.25s, color 0.25s;
}

.quick-nav a span {
  font-size: 0.72rem;
  color: var(--accent);
}

.quick-nav a:hover {
  border-color: var(--ink);
  color: var(--ink);
}

.block {
  scroll-margin-top: 96px;
}

.block + .block {
  margin-top: clamp(5rem, 9vw, 7.5rem);
}
</style>
