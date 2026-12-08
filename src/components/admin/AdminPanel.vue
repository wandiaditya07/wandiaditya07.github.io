<script setup>
import { ref, reactive, onMounted, onBeforeUnmount } from 'vue'
import {
  portfolio,
  saveMode,
  githubCfg,
  lastPublish,
  hasLocalDevApi,
  isSaving,
  isDirty,
  detectAdminMode,
  savePortfolio,
  connectGithub,
  disconnectGithub,
  syncFromGithub,
  hasBrowserDraft,
  replacePortfolio,
  resetPortfolio,
  exportPortfolioJson,
  uploadImage,
  resolveAssetUrl,
} from '../../store/portfolio'
import ImageField from './ImageField.vue'
import Icon from '../Icon.vue'

const emit = defineEmits(['exit'])

const tabs = [
  { id: 'home', num: '01', label: 'Home & Profil' },
  { id: 'about', num: '02', label: 'About & Hobi' },
  { id: 'skills', num: '03', label: 'Skills' },
  { id: 'experience', num: '04', label: 'Experience' },
  { id: 'certificates', num: '05', label: 'Certificates' },
  { id: 'projects', num: '06', label: 'Projects' },
  { id: 'contact', num: '07', label: 'Contact & Judul' },
]

const activeTab = ref(sessionStorage.getItem('admin_tab') || 'home')
const setTab = (id) => {
  activeTab.value = id
  sessionStorage.setItem('admin_tab', id)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const toast = ref('')
let toastTimer
function notify(msg) {
  toast.value = msg
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 3200)
}

async function handleSave() {
  const res = await savePortfolio()
  if (res.ok) {
    if (res.mode === 'file') {
      notify('Perubahan tersimpan permanen ke src/data.json')
    } else if (res.mode === 'github') {
      notify(`Publish ke ${res.branch} sukses (${res.shortSha})! Live ±30–60 detik.`)
    } else {
      notify('Perubahan tersimpan di browser (localStorage)')
    }
  } else {
    notify(res.error || 'Gagal menyimpan perubahan')
  }
}

const showGithubModal = ref(false)
const showToken = ref(false)
const ghConnecting = ref(false)
const ghSyncing = ref(false)
const ghError = ref('')
const bannerDismissed = ref(false)
const ghForm = reactive({
  owner: githubCfg.owner,
  repo: githubCfg.repo,
  branch: githubCfg.branch,
  token: githubCfg.token,
})

function openGithubModal() {
  ghForm.owner = githubCfg.owner
  ghForm.repo = githubCfg.repo
  ghForm.branch = githubCfg.branch
  ghForm.token = githubCfg.token
  ghError.value = ''
  showToken.value = false
  showGithubModal.value = true
}

function closeGithubModal() {
  showGithubModal.value = false
}

async function handleConnectGithub() {
  ghConnecting.value = true
  ghError.value = ''
  const res = await connectGithub(ghForm)
  ghConnecting.value = false
  if (res.ok) {
    closeGithubModal()
    notify(`Terhubung ke ${res.fullName} (branch ${res.branch})`)
    if (!isDirty.value && !hasBrowserDraft()) {
      await syncFromGithub()
    }
  } else {
    ghError.value = res.error
  }
}

async function handleSyncGithub() {
  if (isDirty.value && !confirm('Perubahan belum disimpan akan tertimpa data terbaru dari GitHub. Lanjutkan?')) {
    return
  }
  ghSyncing.value = true
  ghError.value = ''
  const res = await syncFromGithub()
  ghSyncing.value = false
  if (res.ok) {
    closeGithubModal()
    notify(`Data terbaru dimuat dari branch ${res.branch}`)
  } else {
    ghError.value = res.error
  }
}

function handleDisconnectGithub() {
  disconnectGithub()
  ghForm.token = ''
  closeGithubModal()
  notify('Koneksi GitHub diputus')
}

function handleExit() {
  if (isDirty.value && !confirm('Ada perubahan yang belum disimpan. Tetap kembali ke website?')) {
    return
  }
  emit('exit')
}

function handleReset() {
  if (!confirm('Reset semua konten ke data awal (src/data.json)?')) return
  resetPortfolio()
  notify('Konten dikembalikan ke data awal')
}

const importInput = ref(null)
async function handleImport(e) {
  const file = e.target.files?.[0]
  if (!file) return
  try {
    const text = await file.text()
    const parsed = JSON.parse(text)
    replacePortfolio(parsed)
    notify('File JSON dimuat. Klik Simpan Perubahan untuk menyimpan.')
  } catch {
    notify('File JSON tidak valid')
  } finally {
    if (importInput.value) importInput.value.value = ''
  }
}

// Array helpers
function move(arr, index, delta) {
  const target = index + delta
  if (target < 0 || target >= arr.length) return
  const [item] = arr.splice(index, 1)
  arr.splice(target, 0, item)
}

function removeAt(arr, index) {
  arr.splice(index, 1)
}

// Comma / newline helpers
const joinLines = (arr) => (arr || []).join('\n')
const splitLines = (str) =>
  str
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)

const joinCsv = (arr) => (arr || []).join(', ')
const splitCsv = (str) =>
  str
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

// Add item factories
const addParagraph = () => portfolio.profile.about.push('')
const addHobby = () => portfolio.hobbies.push('Hobi Baru')
const addSkillGroup = () =>
  portfolio.skillGroups.push({
    title: 'Kategori Baru',
    items: [{ name: 'Skill Baru', icon: '' }],
  })
const addSkillItem = (group) => group.items.push({ name: 'Skill Baru', icon: '' })
const addSoftSkill = () =>
  portfolio.softSkills.push({
    name: 'Soft Skill Baru',
    desc: 'Deskripsi singkat tentang kemampuan ini.',
  })
const addExperience = () =>
  portfolio.experiences.unshift({
    role: 'Posisi Baru',
    company: 'Nama Perusahaan / Organisasi',
    type: 'Internship',
    location: 'Indonesia',
    date: '2025 — Sekarang',
    image: '',
    desc: 'Deskripsi singkat pengalaman.',
    points: ['Pencapaian atau tanggung jawab utama'],
    tags: ['Skill 1', 'Skill 2'],
  })
const addCertificate = () =>
  portfolio.certificates.unshift({
    title: 'Nama Sertifikat Baru',
    issuer: 'Penyelenggara',
    date: '2025',
    image: '',
    credential: '',
  })
const addProject = () =>
  portfolio.projects.unshift({
    title: 'Judul Project Baru',
    category: 'Web App',
    year: String(new Date().getFullYear()),
    desc: 'Deskripsi singkat tentang project yang dibuat.',
    image: '',
    tech: ['Vue.js', 'CSS'],
    github: '',
    demo: '',
  })

async function uploadSkillIcon(item, e) {
  const file = e.target.files?.[0]
  if (!file) return
  try {
    const res = await uploadImage(file)
    if (res.ok) {
      item.icon = res.url
      notify('Ikon skill berhasil diunggah')
    }
  } catch {
    notify('Gagal mengunggah ikon')
  } finally {
    e.target.value = ''
  }
}

function onKeydown(e) {
  if (e.key === 'Escape' && showGithubModal.value) {
    closeGithubModal()
    return
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault()
    handleSave()
  }
}

onMounted(() => {
  detectAdminMode()
  window.addEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  clearTimeout(toastTimer)
})
</script>

<template>
  <div class="admin">
    <!-- SIDEBAR -->
    <aside class="sidebar">
      <div class="side-top">
        <div class="side-brand">
          <span class="mono badge-admin">ADMIN MODE</span>
          <strong>{{ portfolio.profile.shortName || 'Portofolio' }}</strong>
        </div>

        <button class="back-btn" @click="handleExit">
          <Icon name="arrowLeft" :size="15" />
          <span>Lihat Website</span>
        </button>
      </div>

      <nav class="side-nav" aria-label="Menu editor">
        <button
          v-for="t in tabs"
          :key="t.id"
          :class="{ on: activeTab === t.id }"
          @click="setTab(t.id)"
        >
          <span class="mono t-num">{{ t.num }}</span>
          <span>{{ t.label }}</span>
        </button>
      </nav>

      <div class="side-foot">
        <div class="mode-pill mono">
          <i :class="{ dev: saveMode === 'file' || saveMode === 'github' }"></i>
          <span>
            {{
              saveMode === 'file'
                ? 'Lokal (src/data.json)'
                : saveMode === 'github'
                  ? `GitHub (${githubCfg.branch})`
                  : 'Mode Browser (localStorage)'
            }}
          </span>
        </div>

        <button type="button" class="gh-btn" @click="openGithubModal">
          <Icon name="github" :size="14" />
          <span>{{ githubCfg.token ? `GitHub Publish (${githubCfg.branch})` : 'Hubungkan GitHub' }}</span>
        </button>

        <div class="util-btns">
          <button type="button" @click="exportPortfolioJson">Export JSON</button>
          <button type="button" @click="importInput?.click()">Import JSON</button>
          <button type="button" class="danger" @click="handleReset">Reset</button>
        </div>
        <input ref="importInput" type="file" accept="application/json" class="sr-only" @change="handleImport" />
      </div>
    </aside>

    <!-- MAIN EDITOR -->
    <div class="main">
      <header class="topbar">
        <div class="top-left">
          <span class="mono top-tag">EDITOR KONTEN</span>
          <h1>{{ tabs.find((t) => t.id === activeTab)?.label }}</h1>
        </div>

        <div class="top-right">
          <span class="status mono" :class="{ dirty: isDirty }">
            {{ isDirty ? '● Belum disimpan' : '✓ Tersimpan' }}
          </span>
          <a href="/" target="_blank" rel="noopener" class="btn outline sm">
            Pratinjau <Icon name="arrowUpRight" :size="14" />
          </a>
          <button class="btn sm" :disabled="isSaving" @click="handleSave">
            {{
              isSaving
                ? saveMode === 'github'
                  ? 'Mempublish...'
                  : 'Menyimpan...'
                : saveMode === 'github'
                  ? 'Simpan & Publish'
                  : 'Simpan Perubahan'
            }}
          </button>
        </div>
      </header>

      <div class="content">
        <div v-if="saveMode === 'browser' && !hasLocalDevApi && !bannerDismissed" class="pub-banner">
          <div class="pub-banner-text">
            <strong class="mono">MODE BROWSER (LOKAL SAJA)</strong>
            <p>
              Perubahan saat ini hanya tersimpan di browser ini. Hubungkan token GitHub agar tombol simpan langsung publish ke website live.
            </p>
          </div>
          <div class="pub-banner-actions">
            <button type="button" class="mini-action" @click="openGithubModal">
              <Icon name="github" :size="14" /> Hubungkan GitHub
            </button>
            <button type="button" class="icon-btn" aria-label="Tutup info" @click="bannerDismissed = true">
              <Icon name="x" :size="14" />
            </button>
          </div>
        </div>

        <div v-else-if="lastPublish && saveMode === 'github'" class="pub-banner success">
          <div class="pub-banner-text">
            <strong class="mono">TERPUBLISH KE {{ lastPublish.branch.toUpperCase() }} ({{ lastPublish.shortSha }})</strong>
            <p>
              Commit berhasil dibuat. GitHub Actions sedang membangun ulang halaman live (±30–60 detik).
            </p>
          </div>
          <div class="pub-banner-actions">
            <a :href="lastPublish.actionsUrl" target="_blank" rel="noopener" class="mini-action">
              Cek Actions <Icon name="arrowUpRight" :size="14" />
            </a>
            <button type="button" class="icon-btn" aria-label="Tutup" @click="lastPublish = null">
              <Icon name="x" :size="14" />
            </button>
          </div>
        </div>
        <!-- 1. HOME & PROFIL -->
        <section v-if="activeTab === 'home'" class="panel">
          <div class="card">
            <h3>Identitas & Hero</h3>
            <div class="grid2">
              <label class="field">
                <span class="mono">Judul Tab Browser</span>
                <input v-model="portfolio.siteTitle" type="text" />
              </label>
              <label class="field">
                <span class="mono">Nama Pendek (Navbar)</span>
                <input v-model="portfolio.profile.shortName" type="text" />
              </label>
              <label class="field">
                <span class="mono">Nama Lengkap (Judul Hero)</span>
                <input v-model="portfolio.profile.name" type="text" />
              </label>
              <label class="field">
                <span class="mono">Role / Profesi</span>
                <input v-model="portfolio.profile.role" type="text" />
              </label>
              <label class="field">
                <span class="mono">Fokus Keahlian</span>
                <input v-model="portfolio.profile.focus" type="text" />
              </label>
              <label class="field">
                <span class="mono">Lokasi</span>
                <input v-model="portfolio.profile.location" type="text" />
              </label>
            </div>

            <label class="field">
              <span class="mono">Status Ketersediaan (Baris Atas Hero)</span>
              <input v-model="portfolio.profile.availability" type="text" />
            </label>

            <label class="field">
              <span class="mono">Subjudul Utama Hero (Gaya Serif Miring)</span>
              <input v-model="portfolio.sections.heroSub" type="text" />
            </label>

            <label class="field">
              <span class="mono">Tagline / Deskripsi Singkat Hero</span>
              <textarea v-model="portfolio.profile.tagline" rows="3"></textarea>
            </label>
          </div>
        </section>

        <!-- 2. ABOUT & HOBI -->
        <section v-else-if="activeTab === 'about'" class="panel">
          <div class="card">
            <h3>Judul Bagian About</h3>
            <div class="grid3">
              <label class="field">
                <span class="mono">Label Kecil (Eyebrow)</span>
                <input v-model="portfolio.sections.about.eyebrow" type="text" />
              </label>
              <label class="field">
                <span class="mono">Judul Utama</span>
                <input v-model="portfolio.sections.about.title" type="text" />
              </label>
              <label class="field">
                <span class="mono">Kata Miring (Serif)</span>
                <input v-model="portfolio.sections.about.italic" type="text" />
              </label>
            </div>
          </div>

          <div class="card">
            <h3>Foto & Perkenalan</h3>
            <ImageField
              v-model="portfolio.profile.photo"
              label="Foto Profil (Rasio 4:5)"
              :preview-label="portfolio.profile.name"
              aspect="4 / 5"
              @uploaded="notify('Foto profil diunggah. Klik Simpan Perubahan.')"
            />

            <label class="field">
              <span class="mono">Kalimat Pembuka (Lead)</span>
              <textarea v-model="portfolio.profile.aboutLead" rows="2"></textarea>
            </label>

            <div class="sub-box">
              <div class="sub-bar">
                <span class="mono">Paragraf Tentang Saya</span>
                <button type="button" class="mini-action" @click="addParagraph">
                  <Icon name="plus" :size="14" /> Tambah Paragraf
                </button>
              </div>
              <div v-for="(p, i) in portfolio.profile.about" :key="i" class="row-inline">
                <textarea v-model="portfolio.profile.about[i]" rows="3"></textarea>
                <button
                  type="button"
                  class="icon-btn danger"
                  title="Hapus paragraf"
                  @click="removeAt(portfolio.profile.about, i)"
                >
                  <Icon name="trash" :size="15" />
                </button>
              </div>
            </div>

            <label class="field">
              <span class="mono">Link / Path File CV (opsional, mis. /cv.pdf)</span>
              <input v-model="portfolio.profile.cv" type="text" placeholder="Kosongkan jika belum ada" />
            </label>
          </div>

          <div class="card">
            <div class="card-head">
              <h3>Hobi & Minat</h3>
              <button type="button" class="mini-action" @click="addHobby">
                <Icon name="plus" :size="14" /> Tambah Hobi
              </button>
            </div>

            <div class="stack-sm">
              <div v-for="(h, i) in portfolio.hobbies" :key="i" class="row-inline">
                <span class="mono row-idx">{{ String(i + 1).padStart(2, '0') }}</span>
                <input v-model="portfolio.hobbies[i]" type="text" />
                <button type="button" class="icon-btn" title="Naik" @click="move(portfolio.hobbies, i, -1)">
                  <Icon name="arrowUp" :size="14" />
                </button>
                <button type="button" class="icon-btn" title="Turun" @click="move(portfolio.hobbies, i, 1)">
                  <Icon name="arrowDown" :size="14" />
                </button>
                <button type="button" class="icon-btn danger" title="Hapus" @click="removeAt(portfolio.hobbies, i)">
                  <Icon name="trash" :size="14" />
                </button>
              </div>
            </div>
          </div>
        </section>

        <!-- 3. SKILLS -->
        <section v-else-if="activeTab === 'skills'" class="panel">
          <div class="card">
            <h3>Judul Bagian Skills</h3>
            <div class="grid3">
              <label class="field">
                <span class="mono">Label Kecil</span>
                <input v-model="portfolio.sections.skills.eyebrow" type="text" />
              </label>
              <label class="field">
                <span class="mono">Judul Utama</span>
                <input v-model="portfolio.sections.skills.title" type="text" />
              </label>
              <label class="field">
                <span class="mono">Kata Miring (Serif)</span>
                <input v-model="portfolio.sections.skills.italic" type="text" />
              </label>
            </div>
            <label class="field">
              <span class="mono">Deskripsi Singkat</span>
              <textarea v-model="portfolio.sections.skills.desc" rows="2"></textarea>
            </label>
          </div>

          <div class="card">
            <div class="card-head">
              <h3>Hard Skills (Per Kategori)</h3>
              <button type="button" class="mini-action" @click="addSkillGroup">
                <Icon name="plus" :size="14" /> Tambah Kategori
              </button>
            </div>

            <div class="stack">
              <div v-for="(g, gi) in portfolio.skillGroups" :key="gi" class="nested-card">
                <div class="nested-head">
                  <input v-model="g.title" type="text" class="title-input" placeholder="Nama kategori" />
                  <div class="item-tools">
                    <button type="button" class="mini-action" @click="addSkillItem(g)">
                      <Icon name="plus" :size="13" /> Tambah Skill
                    </button>
                    <button type="button" class="icon-btn" @click="move(portfolio.skillGroups, gi, -1)">
                      <Icon name="arrowUp" :size="14" />
                    </button>
                    <button type="button" class="icon-btn" @click="move(portfolio.skillGroups, gi, 1)">
                      <Icon name="arrowDown" :size="14" />
                    </button>
                    <button type="button" class="icon-btn danger" @click="removeAt(portfolio.skillGroups, gi)">
                      <Icon name="trash" :size="14" />
                    </button>
                  </div>
                </div>

                <div class="stack-sm">
                  <div v-for="(s, si) in g.items" :key="si" class="skill-row">
                    <div class="skill-preview">
                      <img v-if="s.icon" :src="resolveAssetUrl(s.icon)" alt="" />
                      <span v-else class="mono">—</span>
                    </div>
                    <input v-model="s.name" type="text" placeholder="Nama skill (mis. React)" />
                    <input v-model="s.icon" type="text" class="mono-input" placeholder="URL ikon SVG/PNG (opsional)" />
                    <label class="icon-btn" title="Upload ikon">
                      <Icon name="upload" :size="14" />
                      <input type="file" accept="image/*" class="sr-only" @change="uploadSkillIcon(s, $event)" />
                    </label>
                    <button type="button" class="icon-btn danger" title="Hapus" @click="removeAt(g.items, si)">
                      <Icon name="trash" :size="14" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-head">
              <h3>Soft Skills</h3>
              <button type="button" class="mini-action" @click="addSoftSkill">
                <Icon name="plus" :size="14" /> Tambah Soft Skill
              </button>
            </div>

            <div class="stack">
              <div v-for="(s, i) in portfolio.softSkills" :key="i" class="nested-card">
                <div class="nested-head">
                  <span class="mono row-idx">{{ String(i + 1).padStart(2, '0') }}</span>
                  <input v-model="s.name" type="text" class="title-input" placeholder="Nama soft skill" />
                  <div class="item-tools">
                    <button type="button" class="icon-btn" @click="move(portfolio.softSkills, i, -1)">
                      <Icon name="arrowUp" :size="14" />
                    </button>
                    <button type="button" class="icon-btn" @click="move(portfolio.softSkills, i, 1)">
                      <Icon name="arrowDown" :size="14" />
                    </button>
                    <button type="button" class="icon-btn danger" @click="removeAt(portfolio.softSkills, i)">
                      <Icon name="trash" :size="14" />
                    </button>
                  </div>
                </div>
                <textarea v-model="s.desc" rows="2" placeholder="Deskripsi singkat"></textarea>
              </div>
            </div>
          </div>
        </section>

        <!-- 4. EXPERIENCE -->
        <section v-else-if="activeTab === 'experience'" class="panel">
          <div class="panel-bar">
            <p class="hint">Tambahkan foto kegiatan, magang, organisasi, atau pengalaman kerja beserta detailnya.</p>
            <button type="button" class="btn sm" @click="addExperience">
              <Icon name="plus" :size="15" /> Tambah Experience
            </button>
          </div>

          <div v-for="(e, i) in portfolio.experiences" :key="i" class="card">
            <div class="card-head">
              <h3>
                <span class="mono row-idx">{{ String(i + 1).padStart(2, '0') }}</span>
                {{ e.role || 'Pengalaman Tanpa Judul' }}
              </h3>
              <div class="item-tools">
                <button type="button" class="icon-btn" title="Naik" @click="move(portfolio.experiences, i, -1)">
                  <Icon name="arrowUp" :size="14" />
                </button>
                <button type="button" class="icon-btn" title="Turun" @click="move(portfolio.experiences, i, 1)">
                  <Icon name="arrowDown" :size="14" />
                </button>
                <button type="button" class="icon-btn danger" title="Hapus" @click="removeAt(portfolio.experiences, i)">
                  <Icon name="trash" :size="14" />
                </button>
              </div>
            </div>

            <ImageField
              v-model="e.image"
              label="Foto Pengalaman (Rasio 16:10)"
              :preview-label="e.company || e.role"
              aspect="16 / 10"
              @uploaded="notify('Foto pengalaman diunggah. Klik Simpan Perubahan.')"
            />

            <div class="grid2">
              <label class="field">
                <span class="mono">Posisi / Role</span>
                <input v-model="e.role" type="text" />
              </label>
              <label class="field">
                <span class="mono">Perusahaan / Organisasi</span>
                <input v-model="e.company" type="text" />
              </label>
              <label class="field">
                <span class="mono">Tipe (Internship / Organisasi / Freelance)</span>
                <input v-model="e.type" type="text" />
              </label>
              <label class="field">
                <span class="mono">Periode / Tanggal</span>
                <input v-model="e.date" type="text" />
              </label>
              <label class="field">
                <span class="mono">Lokasi</span>
                <input v-model="e.location" type="text" />
              </label>
              <label class="field">
                <span class="mono">Tags (pisahkan dengan koma)</span>
                <input
                  type="text"
                  :value="joinCsv(e.tags)"
                  @input="e.tags = splitCsv($event.target.value)"
                />
              </label>
            </div>

            <label class="field">
              <span class="mono">Deskripsi Singkat</span>
              <textarea v-model="e.desc" rows="2"></textarea>
            </label>

            <label class="field">
              <span class="mono">Poin Pencapaian (1 baris = 1 poin)</span>
              <textarea
                rows="3"
                :value="joinLines(e.points)"
                @input="e.points = splitLines($event.target.value)"
              ></textarea>
            </label>
          </div>
        </section>

        <!-- 5. CERTIFICATES -->
        <section v-else-if="activeTab === 'certificates'" class="panel">
          <div class="panel-bar">
            <p class="hint">Upload gambar sertifikat asli agar pengunjung bisa klik untuk memperbesar.</p>
            <button type="button" class="btn sm" @click="addCertificate">
              <Icon name="plus" :size="15" /> Tambah Sertifikat
            </button>
          </div>

          <div v-for="(c, i) in portfolio.certificates" :key="i" class="card">
            <div class="card-head">
              <h3>
                <span class="mono row-idx">{{ String(i + 1).padStart(2, '0') }}</span>
                {{ c.title || 'Sertifikat Baru' }}
              </h3>
              <div class="item-tools">
                <button type="button" class="icon-btn" @click="move(portfolio.certificates, i, -1)">
                  <Icon name="arrowUp" :size="14" />
                </button>
                <button type="button" class="icon-btn" @click="move(portfolio.certificates, i, 1)">
                  <Icon name="arrowDown" :size="14" />
                </button>
                <button type="button" class="icon-btn danger" @click="removeAt(portfolio.certificates, i)">
                  <Icon name="trash" :size="14" />
                </button>
              </div>
            </div>

            <ImageField
              v-model="c.image"
              label="Gambar Sertifikat (Rasio 16:11)"
              :preview-label="c.title"
              aspect="16 / 11"
              @uploaded="notify('Gambar sertifikat diunggah. Klik Simpan Perubahan.')"
            />

            <div class="grid2">
              <label class="field">
                <span class="mono">Judul Sertifikat</span>
                <input v-model="c.title" type="text" />
              </label>
              <label class="field">
                <span class="mono">Penerbit / Lembaga</span>
                <input v-model="c.issuer" type="text" />
              </label>
              <label class="field">
                <span class="mono">Tahun / Tanggal</span>
                <input v-model="c.date" type="text" />
              </label>
              <label class="field">
                <span class="mono">Link Kredensial (opsional)</span>
                <input v-model="c.credential" type="url" placeholder="https://..." />
              </label>
            </div>
          </div>
        </section>

        <!-- 6. PROJECTS -->
        <section v-else-if="activeTab === 'projects'" class="panel">
          <div class="panel-bar">
            <p class="hint">Kelola daftar proyek beserta screenshot, kategori, tech stack, dan link GitHub.</p>
            <button type="button" class="btn sm" @click="addProject">
              <Icon name="plus" :size="15" /> Tambah Project
            </button>
          </div>

          <div v-for="(p, i) in portfolio.projects" :key="i" class="card">
            <div class="card-head">
              <h3>
                <span class="mono row-idx">{{ String(i + 1).padStart(2, '0') }}</span>
                {{ p.title || 'Project Baru' }}
              </h3>
              <div class="item-tools">
                <button type="button" class="icon-btn" @click="move(portfolio.projects, i, -1)">
                  <Icon name="arrowUp" :size="14" />
                </button>
                <button type="button" class="icon-btn" @click="move(portfolio.projects, i, 1)">
                  <Icon name="arrowDown" :size="14" />
                </button>
                <button type="button" class="icon-btn danger" @click="removeAt(portfolio.projects, i)">
                  <Icon name="trash" :size="14" />
                </button>
              </div>
            </div>

            <ImageField
              v-model="p.image"
              label="Gambar / Screenshot Project (Rasio 16:10)"
              :preview-label="p.title"
              aspect="16 / 10"
              @uploaded="notify('Gambar project diunggah. Klik Simpan Perubahan.')"
            />

            <div class="grid3">
              <label class="field">
                <span class="mono">Judul Project</span>
                <input v-model="p.title" type="text" />
              </label>
              <label class="field">
                <span class="mono">Kategori (untuk tab filter)</span>
                <input v-model="p.category" type="text" placeholder="Web App / Landing Page / UI/UX" />
              </label>
              <label class="field">
                <span class="mono">Tahun</span>
                <input v-model="p.year" type="text" />
              </label>
            </div>

            <label class="field">
              <span class="mono">Deskripsi</span>
              <textarea v-model="p.desc" rows="2"></textarea>
            </label>

            <div class="grid3">
              <label class="field">
                <span class="mono">Tech Stack (pisahkan koma)</span>
                <input
                  type="text"
                  :value="joinCsv(p.tech)"
                  @input="p.tech = splitCsv($event.target.value)"
                />
              </label>
              <label class="field">
                <span class="mono">Link GitHub</span>
                <input v-model="p.github" type="url" placeholder="https://github.com/..." />
              </label>
              <label class="field">
                <span class="mono">Link Live Demo (opsional)</span>
                <input v-model="p.demo" type="url" placeholder="https://..." />
              </label>
            </div>
          </div>
        </section>

        <!-- 7. CONTACT & JUDUL -->
        <section v-else-if="activeTab === 'contact'" class="panel">
          <div class="card">
            <h3>Informasi Kontak</h3>
            <div class="grid2">
              <label class="field">
                <span class="mono">Alamat Gmail / Email</span>
                <input v-model="portfolio.profile.email" type="email" />
              </label>
              <label class="field">
                <span class="mono">URL LinkedIn</span>
                <input v-model="portfolio.profile.linkedin" type="url" />
              </label>
              <label class="field">
                <span class="mono">URL GitHub</span>
                <input v-model="portfolio.profile.github" type="url" />
              </label>
            </div>
          </div>

          <div class="card">
            <h3>Judul Bagian Portfolio</h3>
            <div class="grid3">
              <label class="field">
                <span class="mono">Label Kecil</span>
                <input v-model="portfolio.sections.portfolio.eyebrow" type="text" />
              </label>
              <label class="field">
                <span class="mono">Judul Utama</span>
                <input v-model="portfolio.sections.portfolio.title" type="text" />
              </label>
              <label class="field">
                <span class="mono">Kata Miring (Serif)</span>
                <input v-model="portfolio.sections.portfolio.italic" type="text" />
              </label>
            </div>
            <label class="field">
              <span class="mono">Deskripsi Singkat</span>
              <textarea v-model="portfolio.sections.portfolio.desc" rows="2"></textarea>
            </label>
          </div>

          <div class="card">
            <h3>Judul Bagian Contact</h3>
            <div class="grid3">
              <label class="field">
                <span class="mono">Label Kecil</span>
                <input v-model="portfolio.sections.contact.eyebrow" type="text" />
              </label>
              <label class="field">
                <span class="mono">Judul Utama</span>
                <input v-model="portfolio.sections.contact.title" type="text" />
              </label>
              <label class="field">
                <span class="mono">Kata Miring (Serif)</span>
                <input v-model="portfolio.sections.contact.italic" type="text" />
              </label>
            </div>
            <label class="field">
              <span class="mono">Deskripsi Singkat</span>
              <textarea v-model="portfolio.sections.contact.desc" rows="2"></textarea>
            </label>
          </div>
        </section>
      </div>
    </div>

    <Transition name="toast">
      <div v-if="toast" class="toast mono" role="status">{{ toast }}</div>
    </Transition>

    <Teleport to="body">
      <Transition name="toast">
        <div
          v-if="showGithubModal"
          class="gh-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gh-modal-title"
          @click.self="closeGithubModal"
        >
          <div class="gh-modal">
            <div class="gh-modal-head">
              <div>
                <span class="mono top-tag">DIRECT GITHUB PUBLISH</span>
                <h2 id="gh-modal-title">Hubungkan Repository GitHub</h2>
              </div>
              <button type="button" class="icon-btn" aria-label="Tutup" @click="closeGithubModal">
                <Icon name="x" :size="16" />
              </button>
            </div>

            <p class="hint">
              Token hanya disimpan di browser ini (<code>localStorage</code>) agar tombol Simpan di mode live bisa langsung meng-update <code>src/data.json</code> dan gambar di GitHub.
            </p>

            <form class="gh-form" @submit.prevent="handleConnectGithub">
              <div class="grid2">
                <label class="field">
                  <span class="mono">GitHub Username</span>
                  <input v-model="ghForm.owner" type="text" placeholder="wandiaditya07" />
                </label>
                <label class="field">
                  <span class="mono">Nama Repository</span>
                  <input v-model="ghForm.repo" type="text" placeholder="wandiaditya07.github.io" />
                </label>
              </div>

              <div class="grid2">
                <label class="field">
                  <span class="mono">Target Branch Publish</span>
                  <select v-model="ghForm.branch">
                    <option value="Prod">Prod (Live Website)</option>
                    <option value="Dev">Dev (Staging)</option>
                  </select>
                </label>
                <label class="field">
                  <span class="mono">Fine-grained Access Token</span>
                  <div class="token-wrap">
                    <input
                      v-model="ghForm.token"
                      :type="showToken ? 'text' : 'password'"
                      autocomplete="off"
                      placeholder="github_pat_..."
                    />
                    <button type="button" class="token-toggle mono" @click="showToken = !showToken">
                      {{ showToken ? 'Hide' : 'Show' }}
                    </button>
                  </div>
                </label>
              </div>

              <div v-if="ghError" class="gh-error mono">{{ ghError }}</div>

              <details class="gh-guide">
                <summary class="mono">Cara membuat Fine-grained Token (1 menit)</summary>
                <ol>
                  <li>
                    Buka
                    <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">
                      GitHub Fine-grained Tokens ↗
                    </a>
                  </li>
                  <li>Isi Token name (mis. <em>Portfolio Admin</em>) dan Expiration (mis. 90 days / 1 year).</li>
                  <li>Di <strong>Repository access</strong>, pilih <strong>Only select repositories</strong> -> pilih <code>{{ ghForm.repo || 'wandiaditya07.github.io' }}</code>.</li>
                  <li>Di <strong>Permissions -> Repository permissions</strong>, ubah <strong>Contents</strong> menjadi <strong>Read and write</strong>.</li>
                  <li>Klik <strong>Generate token</strong>, lalu salin dan tempel di kolom token di atas.</li>
                </ol>
              </details>

              <div class="gh-modal-foot">
                <div class="gh-foot-left">
                  <button
                    v-if="githubCfg.token"
                    type="button"
                    class="mini-action"
                    :disabled="ghSyncing"
                    @click="handleSyncGithub"
                  >
                    {{ ghSyncing ? 'Memuat...' : 'Sync dari GitHub' }}
                  </button>
                  <button
                    v-if="githubCfg.token"
                    type="button"
                    class="mini-action danger-text"
                    @click="handleDisconnectGithub"
                  >
                    Putuskan
                  </button>
                </div>
                <div class="gh-foot-right">
                  <button type="button" class="mini-action" @click="closeGithubModal">Batal</button>
                  <button type="submit" class="btn sm" :disabled="ghConnecting">
                    {{ ghConnecting ? 'Memeriksa...' : 'Simpan & Hubungkan' }}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.admin {
  min-height: 100svh;
  display: grid;
  grid-template-columns: 260px 1fr;
  background: var(--bg);
  color: var(--ink);
}

.sidebar {
  position: sticky;
  top: 0;
  height: 100svh;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 1.5rem 1.25rem;
  background: var(--bg-alt);
  border-right: 1px solid var(--line);
  overflow-y: auto;
}

.side-top {
  display: grid;
  gap: 1rem;
  padding-bottom: 1.25rem;
  border-bottom: 1px solid var(--line);
}

.side-brand {
  display: grid;
  gap: 0.35rem;
}

.badge-admin {
  font-size: 0.68rem;
  letter-spacing: 0.14em;
  color: var(--accent);
}

.side-brand strong {
  font-size: 1.1rem;
}

.back-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.55rem 0.8rem;
  border-radius: 4px;
  border: 1px solid var(--line-strong);
  background: var(--card);
  font-size: 0.85rem;
  font-weight: 500;
  transition: border-color 0.2s, background-color 0.2s, color 0.2s;
}

.back-btn:hover {
  background: var(--ink);
  border-color: var(--ink);
  color: var(--bg);
}

.side-nav {
  display: grid;
  gap: 0.3rem;
  margin: 1.25rem 0 auto;
}

.side-nav button {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  width: 100%;
  text-align: left;
  padding: 0.65rem 0.8rem;
  border-radius: 4px;
  font-size: 0.9rem;
  color: var(--ink-soft);
  transition: background-color 0.2s, color 0.2s;
}

.side-nav button:hover {
  background: rgba(20, 19, 17, 0.05);
  color: var(--ink);
}

.side-nav button.on {
  background: var(--ink);
  color: var(--bg);
  font-weight: 500;
}

.t-num {
  font-size: 0.72rem;
  opacity: 0.65;
}

.side-nav button.on .t-num {
  color: var(--accent);
  opacity: 1;
}

.side-foot {
  display: grid;
  gap: 0.75rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--line);
}

.mode-pill {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.68rem;
  color: var(--muted);
}

.mode-pill i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--subtle);
  flex-shrink: 0;
}

.mode-pill i.dev {
  background: #2f7d4b;
}

.gh-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  width: 100%;
  padding: 0.48rem 0.7rem;
  border-radius: 4px;
  font-size: 0.78rem;
  font-weight: 500;
  border: 1px solid var(--line-strong);
  background: var(--card);
  color: var(--ink);
  transition: background-color 0.2s, color 0.2s, border-color 0.2s;
}

.gh-btn:hover {
  background: var(--ink);
  border-color: var(--ink);
  color: var(--bg);
}

.util-btns {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.util-btns button {
  padding: 0.38rem 0.65rem;
  border-radius: 4px;
  font-size: 0.76rem;
  border: 1px solid var(--line-strong);
  background: var(--card);
  color: var(--ink-soft);
  transition: border-color 0.2s, color 0.2s;
}

.util-btns button:hover {
  border-color: var(--ink);
  color: var(--ink);
}

.util-btns button.danger:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.main {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
  padding: 1rem 2rem;
  background: rgba(245, 242, 235, 0.94);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--line);
}

.top-tag {
  display: block;
  font-size: 0.68rem;
  letter-spacing: 0.14em;
  color: var(--muted);
}

.topbar h1 {
  font-size: 1.35rem;
}

.top-right {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.status {
  font-size: 0.72rem;
  color: var(--muted);
}

.status.dirty {
  color: var(--accent);
}

.content {
  width: min(920px, 100%);
  padding: 2rem;
}

.panel {
  display: grid;
  gap: 1.5rem;
}

.panel-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}

.hint {
  font-size: 0.9rem;
  color: var(--muted);
}

.card {
  display: grid;
  gap: 1.2rem;
  padding: 1.5rem;
  border-radius: 4px;
  background: var(--card);
  border: 1px solid var(--line);
}

.card h3 {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
  font-size: 1.08rem;
}

.card-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
  padding-bottom: 0.8rem;
  border-bottom: 1px solid var(--line);
}

.grid2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.grid3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
}

.field {
  display: grid;
  gap: 0.4rem;
}

.field span {
  font-size: 0.7rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--muted);
}

input[type='text'],
input[type='email'],
input[type='url'],
input[type='password'],
select,
textarea {
  width: 100%;
  padding: 0.65rem 0.8rem;
  border-radius: 4px;
  border: 1px solid var(--line-strong);
  background: #fff;
  color: var(--ink);
  font-family: var(--font-sans);
  font-size: 0.9rem;
  line-height: 1.5;
  transition: border-color 0.2s;
}

textarea {
  resize: vertical;
}

input:focus,
select:focus,
textarea:focus {
  outline: none;
  border-color: var(--accent);
}

.pub-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
  padding: 0.9rem 1.15rem;
  margin-bottom: 1.25rem;
  border-radius: 4px;
  border: 1px solid var(--line-strong);
  background: var(--bg-alt);
}

.pub-banner.success {
  border-color: rgba(47, 125, 75, 0.45);
  background: rgba(47, 125, 75, 0.08);
}

.pub-banner-text {
  display: grid;
  gap: 0.25rem;
}

.pub-banner-text strong {
  font-size: 0.7rem;
  letter-spacing: 0.1em;
  color: var(--ink);
}

.pub-banner.success .pub-banner-text strong {
  color: #216139;
}

.pub-banner-text p {
  font-size: 0.84rem;
  color: var(--muted);
}

.pub-banner-actions {
  display: flex;
  align-items: center;
  gap: 0.45rem;
}

.gh-backdrop {
  position: fixed;
  inset: 0;
  z-index: 220;
  display: grid;
  place-items: center;
  padding: 1.25rem;
  background: rgba(20, 19, 17, 0.68);
  backdrop-filter: blur(5px);
}

.gh-modal {
  width: min(620px, 100%);
  max-height: 92svh;
  overflow-y: auto;
  display: grid;
  gap: 1.1rem;
  padding: 1.5rem;
  border-radius: 4px;
  background: var(--card);
  border: 1px solid var(--line-strong);
  color: var(--ink);
  box-shadow: 0 20px 50px rgba(20, 19, 17, 0.25);
}

.gh-form {
  display: grid;
  gap: 1.1rem;
}

.gh-modal-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  padding-bottom: 0.85rem;
  border-bottom: 1px solid var(--line);
}

.gh-modal-head h2 {
  font-size: 1.2rem;
  margin-top: 0.2rem;
}

.gh-modal code {
  font-family: var(--font-mono);
  font-size: 0.8em;
  padding: 0.1rem 0.35rem;
  border-radius: 3px;
  background: var(--bg-alt);
}

.token-wrap {
  display: flex;
  gap: 0.4rem;
  align-items: center;
}

.token-toggle {
  padding: 0.65rem 0.65rem;
  border-radius: 4px;
  border: 1px solid var(--line-strong);
  background: var(--bg);
  font-size: 0.72rem;
  color: var(--ink-soft);
  flex-shrink: 0;
}

.token-toggle:hover {
  border-color: var(--ink);
  color: var(--ink);
}

.gh-error {
  padding: 0.65rem 0.85rem;
  border-radius: 4px;
  border: 1px solid rgba(185, 58, 43, 0.35);
  background: rgba(185, 58, 43, 0.08);
  color: #a12c1f;
  font-size: 0.78rem;
}

.gh-guide {
  padding: 0.75rem 0.95rem;
  border-radius: 4px;
  background: var(--bg);
  border: 1px solid var(--line);
  font-size: 0.84rem;
  color: var(--ink-soft);
}

.gh-guide summary {
  cursor: pointer;
  font-size: 0.74rem;
  letter-spacing: 0.06em;
  color: var(--ink);
}

.gh-guide ol {
  margin-top: 0.65rem;
  padding-left: 1.2rem;
  display: grid;
  gap: 0.35rem;
}

.gh-guide a {
  color: var(--accent);
  text-decoration: underline;
}

.gh-modal-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
  padding-top: 0.85rem;
  border-top: 1px solid var(--line);
}

.gh-foot-left,
.gh-foot-right {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.danger-text {
  color: var(--accent);
}

.mono-input {
  font-family: var(--font-mono) !important;
  font-size: 0.78rem !important;
}

.sub-box {
  display: grid;
  gap: 0.75rem;
}

.sub-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}

.sub-bar span {
  font-size: 0.7rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--muted);
}

.mini-action {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.42rem 0.75rem;
  border-radius: 4px;
  font-size: 0.8rem;
  font-weight: 500;
  border: 1px solid var(--line-strong);
  background: var(--bg);
  color: var(--ink);
  transition: background-color 0.2s, color 0.2s, border-color 0.2s;
}

.mini-action:hover {
  background: var(--ink);
  border-color: var(--ink);
  color: var(--bg);
}

.stack {
  display: grid;
  gap: 1rem;
}

.stack-sm {
  display: grid;
  gap: 0.6rem;
}

.row-inline {
  display: flex;
  align-items: flex-start;
  gap: 0.55rem;
}

.row-idx {
  font-size: 0.74rem;
  color: var(--accent);
  padding-top: 0.6rem;
}

.card-head .row-idx {
  padding-top: 0;
}

.nested-card {
  display: grid;
  gap: 0.9rem;
  padding: 1rem;
  border-radius: 4px;
  background: var(--bg);
  border: 1px solid var(--line);
}

.nested-head {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
}

.title-input {
  flex: 1;
  min-width: 180px;
  font-weight: 600;
}

.item-tools {
  display: flex;
  align-items: center;
  gap: 0.35rem;
}

.icon-btn {
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 4px;
  border: 1px solid var(--line-strong);
  background: var(--card);
  color: var(--ink-soft);
  cursor: pointer;
  transition: border-color 0.2s, color 0.2s, background-color 0.2s;
}

.icon-btn:hover {
  border-color: var(--ink);
  color: var(--ink);
}

.icon-btn.danger:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.skill-row {
  display: grid;
  grid-template-columns: 36px 1fr 1.3fr 34px 34px;
  gap: 0.5rem;
  align-items: center;
}

.skill-preview {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 4px;
  border: 1px solid var(--line);
  background: #fff;
}

.skill-preview img {
  width: 20px;
  height: 20px;
  object-fit: contain;
}

.sr-only {
  display: none;
}

.toast {
  position: fixed;
  right: 1.5rem;
  bottom: 1.5rem;
  z-index: 200;
  padding: 0.75rem 1.15rem;
  border-radius: 4px;
  background: var(--dark-bg);
  color: var(--dark-ink);
  font-size: 0.78rem;
  border: 1px solid var(--dark-line);
  box-shadow: 0 12px 30px rgba(20, 19, 17, 0.22);
}

.toast-enter-active,
.toast-leave-active {
  transition: opacity 0.25s, transform 0.25s var(--ease);
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(12px);
}

@media (max-width: 960px) {
  .admin {
    grid-template-columns: 1fr;
  }
  .sidebar {
    position: static;
    height: auto;
    border-right: 0;
    border-bottom: 1px solid var(--line);
  }
  .side-nav {
    display: flex;
    flex-wrap: wrap;
    margin: 1rem 0;
  }
  .side-nav button {
    width: auto;
  }
  .topbar,
  .content {
    padding: 1.25rem;
  }
  .grid2,
  .grid3 {
    grid-template-columns: 1fr;
  }
  .skill-row {
    grid-template-columns: 36px 1fr 34px 34px;
  }
  .skill-row .mono-input {
    grid-column: 1 / -1;
  }
}
</style>
