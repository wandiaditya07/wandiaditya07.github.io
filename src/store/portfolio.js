import { reactive, ref, watch } from 'vue'
import defaultData from '../data.json'

const STORAGE_KEY = 'portfolio_cms_data_v1'

function clone(obj) {
  return JSON.parse(JSON.stringify(obj))
}

function mergeWithDefaults(raw) {
  const base = clone(defaultData)
  if (!raw || typeof raw !== 'object') return base
  return {
    ...base,
    ...raw,
    sections: {
      ...base.sections,
      ...(raw.sections || {}),
      about: { ...base.sections.about, ...(raw.sections?.about || {}) },
      skills: { ...base.sections.skills, ...(raw.sections?.skills || {}) },
      portfolio: { ...base.sections.portfolio, ...(raw.sections?.portfolio || {}) },
      contact: { ...base.sections.contact, ...(raw.sections?.contact || {}) },
    },
    profile: { ...base.profile, ...(raw.profile || {}) },
    hobbies: Array.isArray(raw.hobbies) ? raw.hobbies : base.hobbies,
    skillGroups: Array.isArray(raw.skillGroups) ? raw.skillGroups : base.skillGroups,
    softSkills: Array.isArray(raw.softSkills) ? raw.softSkills : base.softSkills,
    experiences: Array.isArray(raw.experiences) ? raw.experiences : base.experiences,
    certificates: Array.isArray(raw.certificates) ? raw.certificates : base.certificates,
    projects: Array.isArray(raw.projects) ? raw.projects : base.projects,
  }
}

function loadInitial() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) return mergeWithDefaults(JSON.parse(saved))
  } catch {
    // ignore invalid storage
  }
  return clone(defaultData)
}

export const portfolio = reactive(loadInitial())
export const saveMode = ref('browser') // 'file' (Vite dev) | 'browser' (localStorage fallback)
export const isSaving = ref(false)
export const isDirty = ref(false)

let lastSavedSnapshot = JSON.stringify(portfolio)

watch(
  () => JSON.stringify(portfolio),
  (val) => {
    isDirty.value = val !== lastSavedSnapshot
    if (typeof document !== 'undefined' && portfolio.siteTitle) {
      document.title = portfolio.siteTitle
    }
  },
  { immediate: true },
)

export async function detectAdminMode() {
  try {
    const res = await fetch('/__admin/ping')
    if (res.ok) {
      const json = await res.json()
      if (json.ok) {
        saveMode.value = 'file'
        return 'file'
      }
    }
  } catch {
    // static mode
  }
  saveMode.value = 'browser'
  return 'browser'
}

export async function savePortfolio() {
  isSaving.value = true
  const payload = clone(portfolio)
  try {
    const res = await fetch('/__admin/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (res.ok) {
      const json = await res.json()
      if (json.ok) {
        saveMode.value = 'file'
        localStorage.removeItem(STORAGE_KEY)
        lastSavedSnapshot = JSON.stringify(portfolio)
        isDirty.value = false
        return { ok: true, mode: 'file' }
      }
    }
  } catch {
    // fallback to localStorage
  } finally {
    isSaving.value = false
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    saveMode.value = 'browser'
    lastSavedSnapshot = JSON.stringify(portfolio)
    isDirty.value = false
    return { ok: true, mode: 'browser' }
  } catch (err) {
    return { ok: false, error: 'Gagal menyimpan ke browser (kapasitas penuh?): ' + err.message }
  }
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Gagal membaca file'))
    reader.readAsDataURL(file)
  })
}

function compressImage(file, maxWidth = 1400, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const objUrl = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(objUrl)
      const scale = Math.min(1, maxWidth / img.width)
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      resolve(canvas.toDataURL('image/webp', quality))
    }
    img.onerror = () => {
      URL.revokeObjectURL(objUrl)
      reject(new Error('Gagal memproses gambar'))
    }
    img.src = objUrl
  })
}

export async function uploadImage(file) {
  const dataUrl = await fileToDataUrl(file)
  try {
    const res = await fetch('/__admin/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: file.name, dataUrl }),
    })
    if (res.ok) {
      const json = await res.json()
      if (json.ok && json.url) {
        return { ok: true, url: json.url, mode: 'file' }
      }
    }
  } catch {
    // fallback to compressed inline data URL
  }

  if (file.type === 'image/svg+xml') {
    return { ok: true, url: dataUrl, mode: 'browser' }
  }
  const compressed = await compressImage(file)
  return { ok: true, url: compressed, mode: 'browser' }
}

export function replacePortfolio(raw) {
  const next = mergeWithDefaults(raw)
  Object.keys(next).forEach((k) => {
    portfolio[k] = next[k]
  })
}

export function resetPortfolio() {
  localStorage.removeItem(STORAGE_KEY)
  replacePortfolio(clone(defaultData))
}

export function exportPortfolioJson() {
  const blob = new Blob([JSON.stringify(clone(portfolio), null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'data.json'
  a.click()
  URL.revokeObjectURL(url)
}
