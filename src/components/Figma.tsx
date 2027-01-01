import { useEffect, useRef, useState } from 'react'
import { Download, FileJson, LoaderCircle, X } from 'lucide-react'
import { readDesign, type Design } from '../figma'
import { MAX_FILE } from '../analysis/schema'

export function FigmaIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
    <path fill="#f24e1e" d="M12 0H8a4 4 0 1 0 0 8h4z" />
    <path fill="#ff7262" d="M12 0h4a4 4 0 1 1 0 8h-4z" />
    <path fill="#a259ff" d="M12 8H8a4 4 0 1 0 0 8h4z" />
    <circle cx="16" cy="12" r="4" fill="#1abcfe" />
    <path fill="#0acf83" d="M12 16H8a4 4 0 1 0 4 4z" />
  </svg>
}

export function FigmaSource({ configured, design, attach }: {
  configured: boolean, design?: Design, attach: (design?: Design) => void
}) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])
  if (design) return <div className="figma-form">
    <div className="row between"><h3><FigmaIcon /> {design.name}</h3>
      <button className="link" onClick={() => attach()}><X />Lepas desain</button></div>
    <p>{design.screens.length} node dilampirkan. Tambahkan dokumen atau teks untuk melengkapi konteks bisnis.</p>
    <pre>{design.screens.join('\n\n')}</pre>
  </div>
  return <form className="figma-form" onSubmit={async event => {
    event.preventDefault()
    setBusy(true)
    setError('')
    request.current = new AbortController()
    try {
      const body = JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)))
      const response = await fetch('/api/figma', { method: 'POST', body, signal: request.current.signal, headers: { 'Content-Type': 'application/json' } })
      const data = await response.json()
      if (!response.ok) throw Error(data.error)
      attach(data)
    } catch (e) { setError((e as Error).message) }
    finally { setBusy(false) }
  }}>
    <h3>Impor dari Figma</h3>
    <p>Gunakan tautan file atau frame untuk membaca teks, komponen, dan navigasi.</p>
    <input aria-label="Tautan Figma" type="url" name="url" required placeholder="https://www.figma.com/design/…" />
    {!configured && <input type="password" name="token" required autoComplete="off" placeholder="Token Figma (tidak disimpan) · file_content:read" aria-label="Token Figma" />}
    <div className="row wrap">
      <button className="btn" disabled={busy}>{busy ? <LoaderCircle className="spin" /> : <Download />}Impor Figma</button>
      <button className="link" type="button" disabled={busy} onClick={() => file.current?.click()}><FileJson />Unggah JSON Figma</button>
    </div>
    <input hidden accept=".json" ref={file} type="file" onChange={async e => {
      const f = e.target.files?.[0]
      if (!f) return
      e.target.value = ''
      if (f.size > MAX_FILE) return setError('Ukuran JSON melebihi 10 MB.')
      try { attach(readDesign(JSON.parse(await f.text()))) }
      catch (err) { setError(err instanceof TypeError || err instanceof SyntaxError ? 'Gunakan JSON respons API Figma Files atau Nodes.' : (err as Error).message) }
    }} />
    {error && <p className="error" role="alert">{error}</p>}
  </form>
}
