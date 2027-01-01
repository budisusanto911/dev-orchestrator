import { useState, type FormEvent } from 'react'
import { Bookmark, Check, ChevronDown, ChevronRight, FileText, Folder, History, Plus, Save, Search, Trash2 } from 'lucide-react'
import { type Project, type Entry, memoryLabels, blankMemory } from '../analysis/schema'
import type { Config } from './common'

interface HistoryProps {
  entries: Entry[]
  saved: boolean
  update: (entry: Entry) => void
  open: (entry: Entry) => void
  remove: (entry: Entry) => void
  start: () => void
}

export function HistoryView({ entries, saved, update, open, remove, start }: HistoryProps) {
  const [query, setQuery] = useState('')
  const items = entries.filter(e => (!saved || e.favorite) &&
    [e.report.title, e.project.name, e.filename, e.text].some(s => s.toLowerCase().includes(query.toLowerCase().trim())))
  return <>
    <div className="page-title">
      <h1>{saved ? 'Tersimpan' : 'Riwayat analisis'}</h1>
      <p>{saved ? 'Analisis yang Anda tandai untuk ditinjau kembali.' : 'Semua hasil analisis di browser ini, dari seluruh proyek.'}</p>
    </div>
    <label className="search"><Search size={18} /><input type="search" placeholder="Cari analisis atau proyek…" value={query}
      onChange={event => setQuery(event.target.value)} /></label>
    <section className="card history">
      {items.map(entry => <div key={entry.id} className="history-item">
        <button className="history-link" onClick={() => open(entry)}><FileText />
          <div><h3>{entry.report.title}</h3><p>{entry.project.name} · {new Date(entry.created).toLocaleDateString('id-ID', { dateStyle: 'medium' })} · {entry.selected.length} output</p></div>
        </button>
        <button className="icon" aria-label={entry.favorite ? 'Hapus dari tersimpan' : 'Simpan'}
          onClick={() => update({ ...entry, favorite: !entry.favorite })}>
          <Bookmark className={entry.favorite ? 'favorited' : ''} /></button>
        <button className="icon danger" aria-label="Hapus analisis" onClick={() => remove(entry)}><Trash2 /></button>
        <button className="icon" aria-label="Buka hasil" onClick={() => open(entry)}><ChevronRight /></button>
      </div>)}
      {!items.length && <div className="empty">
        {saved ? <Bookmark /> : <History />}
        <h3>{query ? 'Analisis tidak ditemukan' : saved ? 'Belum ada analisis tersimpan' : 'Belum ada analisis'}</h3>
        <p>{query ? 'Coba kata kunci lain.' : saved ? 'Tekan Simpan di halaman hasil untuk menandai analisis.' : 'Mulai dari dokumen atau pilih salah satu template.'}</p>
        <button className="btn primary" onClick={start}><Plus />Analisis baru</button>
      </div>}
    </section>
  </>
}

export function MemoryView({ project, pick, save }: { project: Project, pick: () => void, save: (updated: Project) => void }) {
  const [draft, change] = useState(project)
  const fields = {
    architecture: 'Contoh: aplikasi Android, REST API, PostgreSQL',
    conventions: 'Contoh: setiap API memakai versi dan pagination berbasis cursor',
    dependencies: 'Contoh: layanan stok, ERP, payment gateway',
    constraints: 'Contoh: jangan catat nomor telepon di log'
  }
  return <>
    <div className="page-title">
      <h1>Memori proyek</h1>
      <p>Simpan konteks untuk analisis berikutnya. Hindari kredensial dan data pribadi.</p>
    </div>
    <form className="memory card" onSubmit={event => { event.preventDefault(); save(draft) }}>
      <button type="button" className="btn" onClick={pick}><Folder />{project.name}<ChevronDown /></button>
      <p className="notice">Dalam mode lokal, konteks disertakan sebagai acuan peninjauan. Dalam mode AI, model juga menggunakannya untuk menyusun usulan teknis.</p>
      {(Object.keys(memoryLabels) as (keyof typeof memoryLabels)[]).map(key =>
        <label className="field" key={key}>{memoryLabels[key]}
          <textarea placeholder={fields[key]} maxLength={1500} value={draft.memory[key]}
            onChange={event => change({ ...draft, memory: { ...draft.memory, [key]: event.target.value } })} />
        </label>)}
      <button className="btn primary"><Save />Simpan memori</button>
    </form>
  </>
}

export function ProjectChooser({ current, projects, choose }: { current: string, projects: Project[], choose: (p: Project) => void }) {
  const [name, setName] = useState('')
  const duplicate = projects.some(p => p.name.toLowerCase() === name.trim().toLowerCase())
  function submit(event: FormEvent) {
    event.preventDefault()
    if (name.trim() && !duplicate) choose({ id: crypto.randomUUID(), name: name.trim(), memory: blankMemory })
  }
  return <>
    <p>Setiap proyek memiliki memori terpisah.</p>
    <div className="sample-list projects">
      {projects.map(p => <button key={p.id} onClick={() => choose(p)}><Folder size={18} /><span>{p.name}</span>{p.id === current && <Check size={17} />}</button>)}
    </div>
    <form onSubmit={submit}>
      <label className="field">Proyek baru
        <input maxLength={50} value={name} placeholder="Nama proyek" onChange={event => setName(event.target.value)} />
      </label>
      {duplicate && <p role="alert">Nama tersebut sudah digunakan.</p>}
      <button className="btn primary" disabled={!name.trim() || duplicate}><Plus />Buat proyek</button>
    </form>
  </>
}

interface SettingsProps {
  available: Config
  ai: boolean
  name: string
  save: (name: string, ai: boolean) => void
}

export function Settings({ available, ai, name, save }: SettingsProps) {
  const [username, setUsername] = useState(name)
  const [useAI, setAI] = useState(ai)
  return <form onSubmit={event => { event.preventDefault(); save(username.trim(), useAI) }}>
    <label className="field">Nama tampilan<input maxLength={36} value={username} required onChange={e => setUsername(e.target.value)} /></label>
    <h3>Mesin analisis</h3>
    <label className="option"><input type="radio" name="engine" checked={!useAI} onChange={() => setAI(false)} />
      <span><strong>Mode lokal</strong>Identifikasi pola teks dengan TF-IDF dan aturan. Dokumen tetap di browser, tanpa model generatif.</span></label>
    <label className="option"><input type="radio" name="engine" disabled={!available.model} checked={useAI} onChange={() => setAI(true)} />
      <span><strong>Model AI {available.model}</strong>{available.model ? 'Kirim teks dan memori proyek ke ' + available.host + ' untuk 4 panggilan AI per analisis (analis bisnis, arsitek, lead, QA).' :
        'Atur OPENAI_API_KEY di berkas .env server atau hubungkan layanan lokal, lalu mulai ulang server.'}</span></label>
    <p>Riwayat dan pengaturan disimpan di browser ini. Ekspor hasil sebelum menghapus data situs.</p>
    <button disabled={!username.trim()} className="btn primary"><Save />Simpan pengaturan</button>
  </form>
}
