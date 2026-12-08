<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import NavBar from './components/NavBar.vue'
import HeroSection from './components/HeroSection.vue'
import AboutSection from './components/AboutSection.vue'
import SkillsSection from './components/SkillsSection.vue'
import PortfolioSection from './components/PortfolioSection.vue'
import ContactSection from './components/ContactSection.vue'
import AdminPanel from './components/admin/AdminPanel.vue'

const path = ref(window.location.pathname)
const hash = ref(window.location.hash)

const syncLocation = () => {
  path.value = window.location.pathname
  hash.value = window.location.hash
}

const isAdmin = computed(
  () =>
    path.value === '/admin' ||
    path.value.startsWith('/admin/') ||
    hash.value === '#/admin' ||
    hash.value.startsWith('#/admin/'),
)

function exitAdmin() {
  window.history.pushState({}, '', '/')
  syncLocation()
  window.scrollTo({ top: 0 })
}

onMounted(() => {
  window.addEventListener('popstate', syncLocation)
  window.addEventListener('hashchange', syncLocation)
})
onBeforeUnmount(() => {
  window.removeEventListener('popstate', syncLocation)
  window.removeEventListener('hashchange', syncLocation)
})
</script>

<template>
  <AdminPanel v-if="isAdmin" @exit="exitAdmin" />
  <template v-else>
    <NavBar />
    <main>
      <HeroSection />
      <AboutSection />
      <SkillsSection />
      <PortfolioSection />
      <ContactSection />
    </main>
  </template>
</template>
