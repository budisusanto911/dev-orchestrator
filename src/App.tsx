import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft, Bookmark, BookOpen, BrainCircuit, Braces, Check, ChevronDown, ChevronRight, ChevronsUpDown,
  CircleHelp, Download, FileText, FolderKanban, History, Menu, PanelLeft, Settings2, SquarePen, Table, Trash2, X
} from 'lucide-react'
import { createStore, get, set } from 'idb-keyval'
import { type Project, type Entry, blankMemory, validateReport } from './analysis/schema'
import { analyzeLocal } from './analysis/local'
import { download } from './analysis/output'
import { type Config, type Dialog, type Page, Modal, Samples } from './components/common'
import { Composer, combined, emptyDraft, type Draft } from './components/Composer'
import { ReportView } from './components/Report'
import { HistoryView, MemoryView, ProjectChooser, Settings } from './components/Workspace'

const navigation = [
  { key: 'new', icon: SquarePen, label: 'Analisis baru' },
  { key: 'history', icon: History, label: 'Riwayat analisis' },
  { key: 'saved', icon: Bookmark, label: 'Tersimpan' },
  { key: 'memory', icon: BrainCircuit, label: 'Memori proyek' }
] as const

type Workspace = { entries: Entry[], projects: Project[], current: string, name: string, ai: boolean }
const initial: Workspace = {
  entries: [], current: 'default', name: 'Akun Pribadi', ai: false,
  projects: [{ id: 'default', name: 'Proyek pribadi', memory: blankMemory }]
}
const store = createStore('spektra', 'workspace')
const local: Config = { model: null }

export default function App() {
  const [state, setState] = useState<Workspace>(initial)
  const [ready, setReady] = useState(false)
  const [storageError, setStorageError] = useState(false)
  const [available, setAvailable] = useState<Config>(local)
  const [page, setPage] = useState<Page>('new')
  const [dialog, setDialog] = useState<Dialog>(null)
  const [collapsed, collapse] = useState(false)
  const [mobileOpen, toggleMobile] = useState(false)
  const [draft, change] = useState<Draft>(emptyDraft)
  const [selected, select] = useState('')
  const [back, setBack] = useState<Page>('new')
  const [toast, setToast] = useState('')
  const [controller, setController] = useState<AbortController | null>(null)
  const timer = useRef<number>(0)
  const { current, projects, entries, name } = state
  const project = projects.find(p => p.id === current)!
  const config = state.ai && available.model ? available : { ...local, figma: available.figma }
  const entry = entries.find(e => e.id === selected)
  const title = navigation.find(item => item.key === page)?.label || 'Hasil analisis'
  const initials = name.split(/\s+/).slice(0, 2).map(s => s[0]).join('').toUpperCase()

  useEffect(() => {
    get<Workspace>('data', store).then(data => { if (data) setState(data) })
      .catch(() => setStorageError(true)).finally(() => setReady(true))
    fetch('/api/config').then(res => res.json()).then(setAvailable).catch(() => setAvailable(local))
  }, [])
  useEffect(() => {
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') toggleMobile(false) }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [])

  function persist(changes: Partial<Workspace>) {
    const next = { ...state, ...changes }
    setState(next)
    if (!storageError) set('data', next, store).catch(() => setStorageError(true))
  }
  function notify(message: string) {
    clearTimeout(timer.current)
    setToast(message)
    timer.current = window.setTimeout(() => setToast(''), 3000)
  }
  function go(next: Page) {
    if (controller && !controller.signal.aborted) controller.abort()
    toggleMobile(false)
    setDialog(null)
    setPage(next)
    window.scrollTo(0, 0)
  }
  function update(updated: Entry) {
    persist({ entries: entries.map(e => e.id === updated.id ? updated : e) })
    if (entry?.favorite !== updated.favorite || page !== 'result')
      notify(updated.favorite ? 'Ditambahkan ke Tersimpan.' : 'Dihapus dari Tersimpan.')
  }
  function useSample(text: string) {
    change({ ...draft, text: text.trim(), filename: '', mode: 'text' })
    go('new')
  }
  function choose(p: Project) {
    const list = projects.some(x => x.id === p.id) ? projects.map(x => x.id === p.id ? p : x) : [...projects, p]
    persist({ current: p.id, projects: list })
    setDialog(null)
  }
  async function run() {
    const request = new AbortController()
    setController(request)
    try {
      const input = { text: combined(draft), memory: project.memory }
      let report
      if (config.model) {
        const res = await fetch('/api/analyze', {
          method: 'POST', signal: request.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input)
        })
        const data = await res.json()
        if (!res.ok) throw Error(data.error || 'Analisis gagal. Coba lagi.')
        report = validateReport(data, input.text)
      } else report = analyzeLocal(input)
      if (request.signal.aborted) return
      const item: Entry = {
        id: crypto.randomUUID(), text: input.text, filename: draft.filename || draft.design?.name || '', figmaUrl: draft.design?.url, created: Date.now(),
        favorite: false, assignees: {}, completed: [], selected: draft.selected, engine: config.model || 'Mode lokal', report, project
      }
      persist({ entries: [item, ...entries] })
      select(item.id)
      setBack('new')
      change(emptyDraft)
      go('result')
    } finally { setController(null) }
  }
  if (!ready) return <div role="status" className="loading">Membuka ruang kerja…</div>
  return <div className={'app' + (collapsed ? ' collapsed' : '') + (mobileOpen ? ' open' : '')}>
    {mobileOpen && <button className="mobile-overlay" aria-label="Tutup menu" onClick={() => toggleMobile(false)} />}
    <aside>
      <div className="brand-row">
        <button className="brand" onClick={() => go('new')}><img src="/spektra.svg" alt="" />Spektra<span>AI</span></button>
        <button className="icon mobile" aria-label="Tutup" onClick={() => toggleMobile(false)}><X /></button>
      </div>
      <nav>
        <p className="nav-title">Workspace</p>
        {navigation.map(({ key, icon: Icon, label }) => <button key={key} className={page === key ? 'active' : ''} onClick={() => go(key)}>
          <Icon />{label}
          {key === 'history' && entries.length > 0 && <small>{entries.length}</small>}
        </button>)}
      </nav>
      <div className="templates">
        <p className="nav-title">Template</p><Samples choose={useSample} />
      </div>
      <div className="aside-footer">
        <button className="nav-button" onClick={() => setDialog('settings')}><Settings2 />Pengaturan</button>
        <button className="nav-button" onClick={() => setDialog('help')}><CircleHelp />Pusat bantuan</button>
        <button className="user" onClick={() => setDialog('settings')}>
          <span className="avatar">{initials}</span><span className="user-info"><b>{name}</b><small>Workspace pribadi</small></span><ChevronsUpDown size={16} />
        </button>
      </div>
    </aside>
    <div className="main">
      <header>
        <div className="row crumb">
          <button className="icon desktop" aria-label="Buka atau tutup sidebar" onClick={() => collapse(!collapsed)}><PanelLeft /></button>
          <button className="icon mobile" aria-label="Buka menu" onClick={() => toggleMobile(true)}><Menu /></button>
          <i /><span>Workspace</span><ChevronRight size={14} /><b>{title}</b>
        </div>
        <div className="row top-actions">
          <button className="status" disabled={!!controller} onClick={() => setDialog('settings')}><span />{config.model ? 'Mode AI' : 'Mode lokal'}<ChevronDown size={14} /></button>
          <i /><button className="guide" onClick={() => setDialog('help')}><BookOpen size={17} />Panduan</button>
        </div>
      </header>
      <main>
        {storageError && <p className="error" role="alert">Penyimpanan browser tidak tersedia. Ekspor hasil sebelum meninggalkan halaman.</p>}
        {page === 'new' && <Composer project={project} draft={draft} change={change} run={run}
          setDialog={setDialog} busy={!!controller} cancel={() => controller?.abort()} config={config} />}
        {(page === 'saved' || page === 'history') && <HistoryView key={page} entries={entries} update={update} saved={page === 'saved'}
          remove={e => { select(e.id); setDialog('delete') }} open={e => { select(e.id); setBack(page); go('result') }} start={() => go('new')} />}
        {page === 'memory' && <MemoryView key={project.id} project={project} pick={() => setDialog('project')}
          save={p => { choose(p); notify('Memori proyek disimpan.') }} />}
        {page === 'result' && entry && <>
          <button className="link back" onClick={() => go(back)}><ArrowLeft />{back === 'new' ? 'Analisis baru' : 'Kembali'}</button>
          <ReportView entry={entry} update={update} setDialog={setDialog} notify={notify} rerun={() => {
            persist({ current: entry.project.id })
            change({ mode: 'text', text: entry.text, selected: entry.selected, filename: entry.filename })
            go('new')
          }} />
        </>}
      </main>
    </div>
    {dialog && <Modal title={{
      sample: 'Coba contoh requirement', settings: 'Pengaturan', help: 'Panduan Spektra',
      project: 'Pilih proyek', source: 'Dokumen sumber', export: 'Ekspor analisis', delete: 'Hapus analisis?'
    }[dialog]} close={() => setDialog(null)}>
      {dialog === 'sample' && <><p>Pilih template untuk mengisi editor teks.</p><Samples choose={useSample} /></>}
      {dialog === 'project' && <ProjectChooser current={current} projects={projects} choose={choose} />}
      {dialog === 'settings' && <Settings available={available} name={name} ai={!!config.model}
        save={(username, ai) => { persist({ name: username, ai }); setDialog(null); notify('Pengaturan disimpan.') }} />}
      {dialog === 'help' && <div className="help">
        <h3><FileText />1. Masukkan requirement</h3><p>Unggah PDF berbasis teks, DOCX, TXT, atau MD hingga 10 MB dan 45.000 karakter. Gunakan satu pernyataan per baris untuk hasil lokal terbaik. PDF pindai perlu OCR terlebih dahulu. Tab Figma menerima tautan dengan token baca atau JSON API Files/Nodes. Anda dapat menggabungkan desain dengan teks atau dokumen.</p>
        <h3><FolderKanban />2. Pilih konteks dan output</h3><p>Atur proyek dan centang bagian yang ingin dibaca. Mode lokal mengelompokkan pola teks hingga 60 pernyataan. Untuk AI generatif, pilih model di Pengaturan setelah server dikonfigurasi.</p>
        <h3><Check />3. Tinjau hasil</h3><p>Periksa kutipan, syarat penerimaan, dan estimasi bersama tim. Hasil masuk ke Riwayat di browser ini. Gunakan Simpan untuk menandai atau Ekspor untuk mengunduh hasil.</p>
      </div>}
      {dialog === 'source' && entry && <><h3>{entry.filename || 'Teks requirement'}</h3>{entry.figmaUrl && <p><a href={entry.figmaUrl} target="_blank" rel="noreferrer">Lihat sumber Figma</a></p>}<pre>{entry.text}</pre></>}
      {dialog === 'export' && entry && <>
        <p>Markdown berisi output yang dipilih. CSV berisi daftar tugas untuk spreadsheet. JSON menyertakan seluruh analisis, teks asli, konteks, dan status tugas.</p>
        <div className="sample-list">{(['md', 'csv', 'json'] as const).map(format => <button key={format} onClick={() => { download(entry, format); setDialog(null) }}>
          {format === 'md' ? <FileText /> : format === 'csv' ? <Table /> : <Braces />}<span>{format === 'md' ? 'Markdown (.md)' : format === 'csv' ? 'Daftar tugas (.csv)' : 'Data lengkap (.json)'}</span><Download /></button>)}</div>
      </>}
      {dialog === 'delete' && entry && <>
        <p>“{entry.report.title}” beserta teks sumber dan status tugas akan dihapus dari browser ini.</p>
        <div className="row"><button className="btn" onClick={() => setDialog(null)}>Batal</button>
          <button className="btn destructive" onClick={() => { persist({ entries: entries.filter(e => e.id !== selected) }); setDialog(null) }}><Trash2 />Hapus</button>
        </div>
      </>}
    </Modal>}
    {toast && <div className="toast" role="status">{toast}</div>}
  </div>
}
