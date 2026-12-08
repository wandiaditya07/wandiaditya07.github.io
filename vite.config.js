import { fileURLToPath, URL } from 'node:url'
import fs from 'node:fs'
import path from 'node:path'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

const ROOT = fileURLToPath(new URL('.', import.meta.url))
const DATA_FILE = path.join(ROOT, 'src', 'data.json')
const IMG_DIR = path.join(ROOT, 'public', 'images')
const DEMOS_DIR = path.join(ROOT, 'demos')
const DIST_DIR = path.join(ROOT, 'dist')
const ALLOWED_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'])

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

function readBody(req, maxBytes = 12 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (c) => {
      size += c.length
      if (size > maxBytes) {
        reject(new Error('Payload terlalu besar'))
        req.destroy()
        return
      }
      chunks.push(c)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function sendJson(res, status, data) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(data))
}

function portfolioAdminPlugin() {
  let lastAdminSaveAt = 0
  return {
    name: 'portfolio-admin-dev-api',
    handleHotUpdate({ file }) {
      if (path.resolve(file) === path.resolve(DATA_FILE) && Date.now() - lastAdminSaveAt < 1500) {
        return []
      }
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/__admin/')) return next()

        if (req.url === '/__admin/ping' && req.method === 'GET') {
          return sendJson(res, 200, { ok: true, mode: 'file' })
        }

        if (req.url === '/__admin/save' && req.method === 'POST') {
          try {
            const raw = await readBody(req, 2 * 1024 * 1024)
            const parsed = JSON.parse(raw)
            if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
              return sendJson(res, 400, { ok: false, error: 'Format data tidak valid' })
            }
            lastAdminSaveAt = Date.now()
            fs.writeFileSync(DATA_FILE, JSON.stringify(parsed, null, 2) + '\n', 'utf8')
            return sendJson(res, 200, { ok: true })
          } catch (err) {
            return sendJson(res, 500, { ok: false, error: err.message })
          }
        }

        if (req.url === '/__admin/upload' && req.method === 'POST') {
          try {
            const raw = await readBody(req, 12 * 1024 * 1024)
            const { filename, dataUrl } = JSON.parse(raw)
            if (!filename || typeof dataUrl !== 'string') {
              return sendJson(res, 400, { ok: false, error: 'Data gambar tidak lengkap' })
            }
            const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/)
            if (!match) {
              return sendJson(res, 400, { ok: false, error: 'Format gambar tidak valid' })
            }
            const ext = path.extname(filename).toLowerCase() || '.png'
            if (!ALLOWED_EXT.has(ext)) {
              return sendJson(res, 400, { ok: false, error: 'Ekstensi file tidak didukung' })
            }
            const base = path
              .basename(filename, ext)
              .toLowerCase()
              .replace(/[^a-z0-9-_]+/g, '-')
              .replace(/^-+|-+$/g, '')
              .slice(0, 48) || 'image'
            const finalName = `${base}-${Date.now().toString(36)}${ext}`
            fs.mkdirSync(IMG_DIR, { recursive: true })
            fs.writeFileSync(path.join(IMG_DIR, finalName), Buffer.from(match[2], 'base64'))
            return sendJson(res, 200, { ok: true, url: `/images/${finalName}` })
          } catch (err) {
            return sendJson(res, 500, { ok: false, error: err.message })
          }
        }

        next()
      })
    },
  }
}

function getDemoDirs() {
  if (!fs.existsSync(DEMOS_DIR)) return []
  return fs
    .readdirSync(DEMOS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
}

function serveDemosMiddleware(req, res, next) {
  const urlPath = (req.url || '/').split('?')[0].split('#')[0]
  const demos = getDemoDirs()
  if (demos.length === 0) return next()

  for (const name of demos) {
    const prefix = `/${name}`
    if (urlPath === prefix) {
      res.statusCode = 302
      res.setHeader('Location', `${prefix}/`)
      res.end()
      return
    }
    if (urlPath.startsWith(`${prefix}/`)) {
      const demoRoot = path.resolve(DEMOS_DIR, name)
      const rel = urlPath.slice(prefix.length + 1) || 'index.html'
      const candidate = path.resolve(demoRoot, rel)
      if (!candidate.startsWith(demoRoot)) {
        res.statusCode = 403
        res.end('Forbidden')
        return
      }
      const target =
        fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()
          ? path.join(candidate, 'index.html')
          : candidate
      if (fs.existsSync(target) && fs.statSync(target).isFile()) {
        const ext = path.extname(target).toLowerCase()
        res.statusCode = 200
        res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream')
        fs.createReadStream(target).pipe(res)
        return
      }
      break
    }
  }
  next()
}

function subprojectsPlugin() {
  return {
    name: 'portfolio-subprojects-demos',
    configureServer(server) {
      server.middlewares.use(serveDemosMiddleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(serveDemosMiddleware)
    },
    closeBundle() {
      if (!fs.existsSync(DIST_DIR)) return
      const indexFile = path.join(DIST_DIR, 'index.html')
      const fallbackFile = path.join(DIST_DIR, '404.html')
      if (fs.existsSync(indexFile)) {
        fs.copyFileSync(indexFile, fallbackFile)
      }
      for (const name of getDemoDirs()) {
        const srcDir = path.join(DEMOS_DIR, name)
        const outDir = path.join(DIST_DIR, name)
        fs.cpSync(srcDir, outDir, { recursive: true, force: true })
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    portfolioAdminPlugin(),
    subprojectsPlugin(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
