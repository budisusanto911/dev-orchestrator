import { useRef, useState, type DragEvent } from 'react'
import {
  ArrowUpRight, Check, ChevronDown, CircleAlert, FileCheck2, FileText, FileUp, Folder,
  LoaderCircle, Sparkles, TextAlignStart, X, WandSparkles
} from 'lucide-react'
import { type Design } from '../figma'
import { FigmaIcon, FigmaSource } from './Figma'
import { checkText, extract } from '../extract'
import { type Project, type Section, MAX_CHARS, sectionKeys, sections } from '../analysis/schema'
import { type Config, type Dialog, TileIcon } from './common'

export type Draft = { mode: 'upload' | 'text' | 'figma', design?: Design, filename: string, text: string, selected: Section[] }
export function combined(draft: Draft) {
  const parts = [draft.text.trim()]
  if (draft.design) {
    if (!parts[0]) parts.push('# ' + draft.design.name)
    parts.push(...draft.design.screens)
  }
  return parts.filter(Boolean).join('\n')
}
export const emptyDraft: Draft = { mode: 'upload', filename: '', text: '', selected: sectionKeys }

interface Props {
  project: Project
  draft: Draft
  change: (draft: Draft) => void
  setDialog: (dialog: Dialog) => void
  run: () => Promise<void>
  busy: boolean
  cancel: () => void
  config: Config
}

export function Composer({ project, draft, change, setDialog, run, busy, cancel, config }: Props) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [drag, setDrag] = useState(false)
  const [reading, setReading] = useState(false)
  const [error, setError] = useState('')
  const { mode, filename, text, selected } = draft
  function edit(patch: Partial<Draft>) {
    setError('')
    change({ ...draft, ...patch })
  }
  async function readFiles(files: FileList | null) {
    if (!files?.length || reading || busy) return
    if (files.length > 1) { setError('Pilih satu dokumen untuk setiap analisis.'); return }
    const file = files[0]
    setReading(true)
    setError('')
    try {
      const content = await extract(file)
      edit({ text: content, filename: file.name, mode: 'upload' })
    } catch (err) { setError((err as Error).message) }
    finally { setReading(false) }
  }
  function drop(event: DragEvent) {
    event.preventDefault()
    setDrag(false)
    void readFiles(event.dataTransfer.files)
  }
  async function submit() {
    setError('')
    if (mode === 'figma' && !draft.design) { setError('Impor tautan atau JSON Figma terlebih dahulu.'); return }
    if (mode === 'upload' && !filename && !draft.design) { setError('Pilih dokumen atau buka tab Tulis teks untuk memasukkan requirement.'); return }
    if (!selected.length) { setError('Pilih minimal satu output analisis.'); return }
    try {
      checkText(combined(draft))
      await run()
    } catch (err) {
      if ((err as Error).name !== 'AbortError') setError((err as Error).message)
    }
  }
  const locked = busy || reading
  return <>
    <div className="hero">
      <div><h1>Analisis Requirement</h1>
        <p>Ubah dokumen requirement menjadi rencana pengembangan dengan AI.</p></div>
      <img src="/blueprint.svg" alt="" />
    </div>
    <section className="composer card" aria-label="Masukan requirement">
      <div className="compose-head row between">
        <div className="tablist row">
          <button disabled={locked} aria-pressed={mode === 'upload'} onClick={() => edit({ mode: 'upload' })}>
            <FileUp /><span>Unggah<span className="wide-tab"> dokumen</span></span></button>
          <button disabled={locked} aria-pressed={mode === 'text'} onClick={() => edit({ mode: 'text' })}>
            <TextAlignStart /><span><span className="wide-tab">Tulis </span>teks</span></button>
          <button disabled={locked} aria-pressed={mode === 'figma'} onClick={() => edit({ mode: 'figma' })}>
            <FigmaIcon />Figma{draft.design && <Check size={12} />}</button>
        </div>
        <button aria-label="Coba contoh" className="example link" disabled={locked} onClick={() => setDialog('sample')}><WandSparkles /><span>Coba contoh</span><ArrowUpRight /></button>
      </div>
      <div className="compose-body">
        <input ref={fileInput} type="file" accept=".txt,.md,.pdf,.docx" hidden
          onChange={event => { void readFiles(event.target.files); event.target.value = '' }} />
        {mode === 'figma' ? <FigmaSource configured={!!config.figma} design={draft.design} attach={design => edit({ design })} />
          : mode === 'text' ?
          <div className="text-wrap">
            <textarea autoFocus disabled={locked} aria-label="Teks requirement" placeholder={'Tulis atau tempel requirement di sini…\n\nContoh: Pelanggan dapat melacak status pesanan secara real-time.'}
              value={text} onChange={e => edit({ text: e.target.value, filename: '' })} />
            <div className="text-foot row between"><span>{text.length.toLocaleString('id-ID')} / {MAX_CHARS.toLocaleString('id-ID')} karakter</span>
              <button disabled={locked || !text} className="link" onClick={() => edit({ text: '', filename: '' })}>Bersihkan</button></div>
          </div>
          : <div className={'dropzone' + (drag ? ' dragging' : '')}
            onDragOver={e => { e.preventDefault(); setDrag(true) }}
            onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDrag(false) }}
            onDrop={drop}>
            {reading ? <><LoaderCircle className="spin" /><h3>Membaca dokumen…</h3></> : filename ?
              <><FileCheck2 className="file-ready" size={45} />
                <h3>{filename}</h3><p>{text.length.toLocaleString('id-ID')} karakter terbaca</p>
                <div className="row wrap"><button className="btn" disabled={locked} onClick={() => edit({ mode: 'text' })}><FileText />Tinjau teks</button>
                  <button className="btn" disabled={locked} onClick={() => edit({ text: '', filename: '' })}><X />Hapus</button></div></>
              : <>
                <img draggable={false} src="/upload.svg" alt="" />
                <h3>{drag ? 'Lepaskan untuk mengunggah' : 'Seret dan lepas dokumen di sini'}</h3>
                <p>atau <button disabled={locked} className="link" onClick={() => fileInput.current?.click()}>pilih file</button> dari perangkat Anda</p>
                <small>PDF, DOCX, TXT, MD <span>•</span> Maks. 10 MB</small>
                <button className="cover-drop" aria-label="Unggah file dari perangkat" onClick={() => fileInput.current?.click()} tabIndex={-1} />
              </>}
          </div>}
        {draft.design && <p className="notice">Sumber analisis · Figma {draft.design.name}{text.trim() && ' + ' + (filename || 'teks requirement')}</p>}
        {error && <p className="error" role="alert"><CircleAlert size={17} />{error}</p>}
        {config.model && <p className="notice">Analisis memakai 4 panggilan AI. Teks dan memori proyek akan dikirim ke {config.host} ({config.model}).</p>}
        <div className="compose-foot row between">
          <button className="project-picker" disabled={locked} onClick={() => setDialog('project')}>
            <Folder /><span>{project.name}</span><ChevronDown size={15} /></button>
          {busy ? <button className="btn" onClick={cancel}><LoaderCircle className="spin" />Batalkan analisis</button>
            : <button className="btn primary analyze" disabled={reading} onClick={submit}><Sparkles />Mulai analisis</button>}
        </div>
      </div>
    </section>
    <section className="outputs">
      <div className="row between">
        <div className="row"><h2>Output analisis</h2><span className="count">{selected.length} dipilih</span></div>
        <button className="link" disabled={locked} onClick={() => edit({ selected: selected.length === sectionKeys.length ? [] : sectionKeys })}>
          {selected.length === sectionKeys.length ? 'Hapus pilihan' : 'Pilih semua'}</button>
      </div>
      <div className="output-grid">
        {sectionKeys.map(key => {
          const checked = selected.includes(key)
          return <button key={key} disabled={locked} className="tile" title={sections[key][1]} aria-pressed={checked}
            onClick={() => edit({ selected: sectionKeys.filter(k => key === k ? !checked : selected.includes(k)) })}>
            <TileIcon name={key} /><span className="tile-label">{sections[key][0]}</span>
            <span className="tick">{checked && <Check strokeWidth={3} />}</span>
          </button>
        })}
      </div>
    </section>
  </>
}
