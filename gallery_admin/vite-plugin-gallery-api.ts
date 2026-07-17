/**
 * Vite dev plugin: filesystem-backed API for gallery_admin.
 * Reads/writes gallery_photo/public/photos/index.json and serves images.
 */
import type { Plugin } from 'vite'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif'])
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const photosDir = path.resolve(__dirname, '../gallery_photo/public/photos')

export function galleryApiPlugin(): Plugin {
  return {
    name: 'gallery-api',
    configureServer(server) {
      if (!fs.existsSync(photosDir)) {
        fs.mkdirSync(photosDir, { recursive: true })
      }

      server.middlewares.use('/api/gallery', (req, res, next) => {
        const url = req.url ?? '/'

        if (req.method === 'GET' && url === '/index') {
          const indexPath = path.join(photosDir, 'index.json')
          const data = fs.existsSync(indexPath)
            ? fs.readFileSync(indexPath, 'utf-8')
            : JSON.stringify({ version: 1, photos: [], albums: [], textTags: [], homepage: [], photographer: {} })
          res.setHeader('Content-Type', 'application/json')
          res.end(data)
          return
        }

        if (req.method === 'GET' && url === '/photos') {
          const files = fs.readdirSync(photosDir).filter((f) => {
            const ext = path.extname(f).toLowerCase()
            return IMAGE_EXT.has(ext)
          })
          const stats = files.map((filename) => {
            const full = path.join(photosDir, filename)
            const stat = fs.statSync(full)
            return { filename, size: stat.size, createdAt: stat.birthtime.toISOString() }
          })
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(stats))
          return
        }

        if (req.method === 'POST' && url === '/index') {
          let body = ''
          req.on('data', (chunk) => { body += chunk })
          req.on('end', () => {
            fs.writeFileSync(path.join(photosDir, 'index.json'), body, 'utf-8')
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ ok: true }))
          })
          return
        }

        if (req.method === 'GET' && url.startsWith('/photo/')) {
          const filename = decodeURIComponent(url.slice('/photo/'.length))
          const full = path.join(photosDir, filename)
          if (!full.startsWith(photosDir) || !fs.existsSync(full)) {
            res.statusCode = 404
            res.end('Not found')
            return
          }
          res.setHeader('Content-Type', 'image/*')
          fs.createReadStream(full).pipe(res)
          return
        }

        next()
      })

      server.middlewares.use('/photos', (req, res, next) => {
        const rel = decodeURIComponent((req.url ?? '/').slice(1))
        const full = path.join(photosDir, rel)
        if (!full.startsWith(photosDir) || !fs.existsSync(full)) {
          next()
          return
        }
        fs.createReadStream(full).pipe(res)
      })
    },
  }
}
