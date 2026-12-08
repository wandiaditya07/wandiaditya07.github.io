<script setup>
import { computed } from 'vue'
import { portfolio, resolveAssetUrl } from '../store/portfolio'
import SectionHeading from './SectionHeading.vue'

const sec = computed(() => portfolio.sections.skills)
const hideImg = (e) => (e.target.style.display = 'none')
</script>

<template>
  <section id="skills" class="section alt">
    <div class="container">
      <SectionHeading
        num="02"
        :eyebrow="sec.eyebrow"
        :title="sec.title"
        :italic="sec.italic"
        :desc="sec.desc"
      />

      <!-- HARD SKILLS (no progress bars) -->
      <div class="skill-block">
        <div class="block-label mono" v-reveal:up>Hard Skills</div>

        <div class="group-rows">
          <div
            v-for="(g, gi) in portfolio.skillGroups"
            :key="g.title + gi"
            class="group-row"
            v-reveal:up="gi * 0.08"
          >
            <div class="group-meta">
              <h4>{{ g.title }}</h4>
              <span class="mono count">{{ String(g.items.length).padStart(2, '0') }}</span>
            </div>

            <div class="skill-grid">
              <div v-for="(s, si) in g.items" :key="s.name + si" class="skill-tile">
                <img
                  v-if="s.icon"
                  :src="resolveAssetUrl(s.icon)"
                  :alt="s.name"
                  loading="lazy"
                  @error="hideImg"
                />
                <span>{{ s.name }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- SOFT SKILLS -->
      <div class="soft-block">
        <div class="block-label mono" v-reveal:up>Soft Skills</div>

        <div class="soft-grid">
          <div
            v-for="(s, i) in portfolio.softSkills"
            :key="s.name + i"
            class="soft-item"
            v-reveal:up="(i % 3) * 0.07"
          >
            <span class="mono soft-num">{{ String(i + 1).padStart(2, '0') }}</span>
            <h4>{{ s.name }}</h4>
            <p>{{ s.desc }}</p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.block-label {
  font-size: 0.74rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--muted);
  margin-bottom: 1.5rem;
}

.group-rows {
  border-top: 1px solid var(--line);
}

.group-row {
  display: grid;
  grid-template-columns: 240px 1fr;
  gap: 2rem;
  padding: 2rem 0;
  border-bottom: 1px solid var(--line);
  align-items: start;
}

.group-meta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  padding-top: 0.35rem;
}

.group-meta h4 {
  font-size: 1.05rem;
  font-weight: 600;
}

.count {
  font-size: 0.74rem;
  color: var(--accent);
}

.skill-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 0.75rem;
}

.skill-tile {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.85rem 1rem;
  border-radius: 4px;
  background: var(--card);
  border: 1px solid var(--line);
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--ink);
  transition: border-color 0.25s var(--ease), transform 0.25s var(--ease), background-color 0.25s;
}

.skill-tile img {
  width: 22px;
  height: 22px;
  flex-shrink: 0;
}

.skill-tile:hover {
  border-color: var(--ink);
  transform: translateY(-2px);
  background: #fff;
}

.soft-block {
  margin-top: 5rem;
}

.soft-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 2.2rem 2rem;
}

.soft-item {
  padding-top: 1.25rem;
  border-top: 1px solid var(--line-strong);
}

.soft-num {
  display: block;
  font-size: 0.74rem;
  color: var(--accent);
  margin-bottom: 0.75rem;
}

.soft-item h4 {
  font-size: 1.1rem;
  margin-bottom: 0.5rem;
}

.soft-item p {
  font-size: 0.92rem;
  color: var(--muted);
  line-height: 1.6;
}

@media (max-width: 860px) {
  .group-row {
    grid-template-columns: 1fr;
    gap: 1.2rem;
  }
  .soft-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .soft-grid {
    grid-template-columns: 1fr;
  }
}
</style>
