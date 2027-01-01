import { importDesign } from './figma'
import express from 'express'
import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
import { analyzeAI, modelSettings } from './analyze'
import { requestSchema } from '../src/analysis/schema'

if (existsSync('.env')) loadEnvFile('.env')
const dev = process.argv.includes('--dev')
const port = Number(process.env.PORT || 5173)
const settings = modelSettings()
const app = express()
app.disable('x-powered-by')
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  const host = req.get('host') || ''
  const origin = req.get('origin')
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) || (origin && origin !== 'http://' + host)) {
    return res.sendStatus(403)
  }
  next()
})
app.get('/api/config', (_req, res) => {
  res.json({ model: settings.enabled ? settings.model : null, host: settings.host, figma: !!process.env.FIGMA_TOKEN })
})
app.post('/api/figma', express.json({ limit: '8kb' }), async (req, res) => {
  const { url, token } = req.body ?? {}
  if (typeof url !== 'string' || (token != null && typeof token !== 'string')) return res.status(400).json({ error: 'Tautan tidak valid.' })
  const controller = new AbortController()
  res.on('close', () => controller.abort())
  try {
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(30_000)])
    res.json(await importDesign(url, token?.trim() || process.env.FIGMA_TOKEN || '', signal))
  } catch (error) {
    const message = error instanceof Error && error.constructor === Error ? error.message : 'Gagal membaca data Figma. Periksa jaringan dan format file.'
    res.status(400).json({ error: message })
  }
})
app.post('/api/analyze', express.json({ limit: '400kb' }), async (req, res) => {
  const input = requestSchema.safeParse(req.body)
  if (!input.success) return res.status(400).json({ error: 'Dokumen atau memori tidak valid.' })
  if (!settings.enabled) return res.status(503).json({ error: 'Mode AI belum disiapkan. Gunakan mode lokal.' })
  const controller = new AbortController()
  res.on('close', () => controller.abort())
  try {
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(180_000)])
    res.json(await analyzeAI(input.data, settings, signal))
  } catch {
    if (!controller.signal.aborted) res.status(502).json({ error: 'Model gagal merespons atau hasil tidak cocok dengan sumber. Periksa konfigurasi, coba dokumen lebih pendek, atau gunakan mode lokal.' })
  }
})
app.use('/api', ((_error, _req, res, _next) => {
  res.status(400).json({ error: 'Permintaan tidak dapat dibaca.' })
}) as express.ErrorRequestHandler)
const server = app.listen(port, '127.0.0.1')
if (dev) {
  const { createServer } = await import('vite')
  const vite = await createServer({ server: { middlewareMode: true, hmr: { server } } })
  app.use(vite.middlewares)
} else {
  app.use(express.static('dist', { dotfiles: 'deny' }))
}
console.log('Spektra · http://localhost:' + port)
