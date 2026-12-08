import { reactive, ref, watch } from 'vue'
import defaultData from '../data.json'

const STORAGE_KEY = 'portfolio_cms_data_v1'
const GITHUB_CFG_KEY = 'portfolio_github_cfg_v1'
const DEFAULT_GITHUB_CFG = {
  owner: 'wandiaditya07',
  repo: 'wandiaditya07.github.io',
  branch: 'Prod',
  token: '',
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj))
}

function loadGithubCfg() {
  try {
    const raw = localStorage.getItem(GITHUB_CFG_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        owner: String(parsed.owner || DEFAULT_GITHUB_CFG.owner).trim(),
        repo: String(parsed.repo || DEFAULT_GITHUB_CFG.repo).trim(),
        branch: String(parsed.branch || DEFAULT_GITHUB_CFG.branch).trim() || 'Prod',
        token: String(parsed.token || '').trim(),
      }
    }
  } catch {
    // ignore invalid storage
  }
  return { ...DEFAULT_GITHUB_CFG }
}

function persistGithubCfg() {
  try {
    localStorage.setItem(GITHUB_CFG_KEY, JSON.stringify({ ...githubCfg }))
  } catch {
    // ignore storage errors
  }
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return btoa(binary)
}

function base64ToUtf8(b64) {
  const binary = atob(b64.replace(/\s+/g, ''))
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

function mapGithubError(status, msg) {
  if (status === 401) return 'Token GitHub tidak valid atau sudah kadaluarsa.'
  if (status === 403) return 'Token ditolak: pastikan izin Contents diset ke Read and write.'
  if (status === 404) return 'Repository atau branch tidak ditemukan (cek akses token ke repo).'
  if (status === 409 || status === 422) return `Konflik branch GitHub (${msg || status}). Coba Sync dari GitHub dulu.`
  return msg || `GitHub API error (${status})`
}

async function githubRequest(endpoint, token, options = {}) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    Authorization: `Bearer ${token}`,
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
  }
  const res = await fetch(`https://api.github.com${endpoint}`, { ...options, headers })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(mapGithubError(res.status, data.message))
  }
  return data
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
export const saveMode = ref('browser') // 'file' (Vite dev) | 'github' (GitHub API) | 'browser' (localStorage)
export const hasLocalDevApi = ref(false)
export const githubCfg = reactive(loadGithubCfg())
export const lastPublish = ref(null)
export const isSaving = ref(false)
export const isDirty = ref(false)

const pendingAssets = reactive({})
const ALLOWED_IMG_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'])

export function resolveAssetUrl(src) {
  if (!src) return ''
  return pendingAssets[src]?.previewUrl || src
}

export function hasBrowserDraft() {
  try {
    return Boolean(localStorage.getItem(STORAGE_KEY))
  } catch {
    return false
  }
}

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

/**
 * Syncs portfolio state from src/data.json on the configured GitHub branch.
 */
export async function syncFromGithub() {
  const { owner, repo, branch, token } = githubCfg
  if (!owner || !repo || !token) {
    return { ok: false, error: 'Konfigurasi GitHub belum lengkap.' }
  }
  try {
    const encodedRef = encodeURIComponent(branch)
    const data = await githubRequest(
      `/repos/${owner}/${repo}/contents/src/data.json?ref=${encodedRef}`,
      token,
    )
    if (!data?.content) {
      return { ok: false, error: 'File src/data.json tidak ditemukan di branch tersebut.' }
    }
    const parsed = JSON.parse(base64ToUtf8(data.content))
    localStorage.removeItem(STORAGE_KEY)
    replacePortfolio(parsed)
    lastSavedSnapshot = JSON.stringify(portfolio)
    isDirty.value = false
    return { ok: true, branch }
  } catch (err) {
    return { ok: false, error: err.message || 'Gagal memuat data dari GitHub' }
  }
}

export async function detectAdminMode() {
  try {
    const res = await fetch('/__admin/ping')
    if (res.ok) {
      const json = await res.json()
      if (json.ok) {
        hasLocalDevApi.value = true
        saveMode.value = 'file'
        return 'file'
      }
    }
  } catch {
    // static mode
  }
  hasLocalDevApi.value = false
  if (githubCfg.token) {
    saveMode.value = 'github'
    if (!localStorage.getItem(STORAGE_KEY)) {
      await syncFromGithub()
    }
    return 'github'
  }
  saveMode.value = 'browser'
  return 'browser'
}

/**
 * Verifies a Fine-grained PAT against the target GitHub repo/branch and saves config locally.
 */
export async function connectGithub(input) {
  const owner = String(input?.owner || '').trim()
  const repo = String(input?.repo || '').trim()
  const branch = String(input?.branch || '').trim() || 'Prod'
  const token = String(input?.token || '').trim()

  if (!owner || !repo || !token) {
    return { ok: false, error: 'Owner, repo, dan GitHub token wajib diisi.' }
  }

  try {
    const repoInfo = await githubRequest(`/repos/${owner}/${repo}`, token)
    if (repoInfo.permissions && repoInfo.permissions.push === false) {
      return {
        ok: false,
        error: 'Token hanya punya akses baca. Ubah permission Contents menjadi Read and write.',
      }
    }
    await githubRequest(`/repos/${owner}/${repo}/branches/${encodeURIComponent(branch)}`, token)

    githubCfg.owner = owner
    githubCfg.repo = repo
    githubCfg.branch = branch
    githubCfg.token = token
    persistGithubCfg()

    if (!hasLocalDevApi.value) {
      saveMode.value = 'github'
    }
    return { ok: true, branch, fullName: repoInfo.full_name }
  } catch (err) {
    return { ok: false, error: err.message || 'Gagal menghubungkan ke GitHub' }
  }
}

export function disconnectGithub() {
  githubCfg.token = ''
  persistGithubCfg()
  if (!hasLocalDevApi.value) {
    saveMode.value = 'browser'
  }
}

async function publishPortfolioToGithub(payload) {
  const { owner, repo, branch, token } = githubCfg
  const jsonText = JSON.stringify(payload, null, 2) + '\n'
  const usedAssets = Object.entries(pendingAssets).filter(
    ([url, asset]) => !asset.committed && jsonText.includes(url),
  )

  const refData = await githubRequest(
    `/repos/${owner}/${repo}/git/ref/heads/${encodeURIComponent(branch)}`,
    token,
  )
  const latestCommitSha = refData.object.sha
  const commitData = await githubRequest(`/repos/${owner}/${repo}/git/commits/${latestCommitSha}`, token)
  const baseTreeSha = commitData.tree.sha

  const filesToCommit = [
    { path: 'src/data.json', base64: utf8ToBase64(jsonText) },
    ...usedAssets.map(([, asset]) => ({ path: asset.repoPath, base64: asset.base64 })),
  ]

  const treeEntries = await Promise.all(
    filesToCommit.map(async (file) => {
      const blob = await githubRequest(`/repos/${owner}/${repo}/git/blobs`, token, {
        method: 'POST',
        body: JSON.stringify({ content: file.base64, encoding: 'base64' }),
      })
      return { path: file.path, mode: '100644', type: 'blob', sha: blob.sha }
    }),
  )

  const newTree = await githubRequest(`/repos/${owner}/${repo}/git/trees`, token, {
    method: 'POST',
    body: JSON.stringify({ base_tree: baseTreeSha, tree: treeEntries }),
  })

  const newCommit = await githubRequest(`/repos/${owner}/${repo}/git/commits`, token, {
    method: 'POST',
    body: JSON.stringify({
      message: 'chore(portfolio): update content via /admin',
      tree: newTree.sha,
      parents: [latestCommitSha],
    }),
  })

  await githubRequest(`/repos/${owner}/${repo}/git/refs/heads/${encodeURIComponent(branch)}`, token, {
    method: 'PATCH',
    body: JSON.stringify({ sha: newCommit.sha }),
  })

  usedAssets.forEach(([, asset]) => {
    asset.committed = true
  })

  localStorage.removeItem(STORAGE_KEY)
  lastSavedSnapshot = JSON.stringify(portfolio)
  isDirty.value = false
  lastPublish.value = {
    sha: newCommit.sha,
    shortSha: newCommit.sha.slice(0, 7),
    branch,
    actionsUrl: `https://github.com/${owner}/${repo}/actions`,
    at: new Date().toISOString(),
  }
  return { ok: true, mode: 'github', ...lastPublish.value }
}

export async function savePortfolio() {
  isSaving.value = true
  const payload = clone(portfolio)
  try {
    if (hasLocalDevApi.value || saveMode.value === 'file') {
      try {
        const res = await fetch('/__admin/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        if (res.ok) {
          const json = await res.json()
          if (json.ok) {
            hasLocalDevApi.value = true
            saveMode.value = 'file'
            localStorage.removeItem(STORAGE_KEY)
            lastSavedSnapshot = JSON.stringify(portfolio)
            isDirty.value = false
            return { ok: true, mode: 'file' }
          }
        }
      } catch {
        // fallback if dev server stopped
      }
    }

    if (githubCfg.token && saveMode.value === 'github') {
      try {
        return await publishPortfolioToGithub(payload)
      } catch (err) {
        return { ok: false, error: err.message || 'Gagal publish ke GitHub' }
      }
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    saveMode.value = 'browser'
    lastSavedSnapshot = JSON.stringify(portfolio)
    isDirty.value = false
    return { ok: true, mode: 'browser' }
  } catch (err) {
    return { ok: false, error: 'Gagal menyimpan ke browser (kapasitas penuh?): ' + err.message }
  } finally {
    isSaving.value = false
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

function buildPublicImageName(filename, overrideExt) {
  const dotIdx = filename.lastIndexOf('.')
  const rawExt = dotIdx >= 0 ? filename.slice(dotIdx).toLowerCase() : '.png'
  const ext = overrideExt || (ALLOWED_IMG_EXT.has(rawExt) ? rawExt : '.png')
  const rawBase = dotIdx >= 0 ? filename.slice(0, dotIdx) : filename
  const base =
    rawBase
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'image'
  return `${base}-${Date.now().toString(36)}${ext}`
}

export async function uploadImage(file) {
  const dataUrl = await fileToDataUrl(file)
  if (hasLocalDevApi.value || saveMode.value === 'file') {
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
      // fallback to GitHub/browser mode
    }
  }

  if (saveMode.value === 'github') {
    const isSvg = file.type === 'image/svg+xml'
    const shouldCompress = !isSvg && file.size > 900 * 1024
    const finalDataUrl = shouldCompress ? await compressImage(file, 1600, 0.85) : dataUrl
    const finalName = buildPublicImageName(file.name, shouldCompress ? '.webp' : undefined)
    const publicUrl = `/images/${finalName}`
    const base64 = finalDataUrl.split(',')[1] || ''
    pendingAssets[publicUrl] = {
      repoPath: `public/images/${finalName}`,
      base64,
      previewUrl: finalDataUrl,
      committed: false,
    }
    return { ok: true, url: publicUrl, mode: 'github' }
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
