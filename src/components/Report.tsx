import { useState } from 'react'
import { Bookmark, BookmarkCheck, ChevronDown, Copy, Download, FileSearch, RotateCcw } from 'lucide-react'
import { type Entry, type Section, ref, sections, hours, predecessor, taskId } from '../analysis/schema'
import { details, formatMarkdown, memoryRows } from '../analysis/output'
import { type Dialog, TileIcon } from './common'

interface Props {
  entry: Entry
  update: (entry: Entry) => void
  setDialog: (dialog: Dialog) => void
  rerun: () => void
  notify: (msg: string) => void
}

export function ReportView({ entry, update, setDialog, rerun, notify }: Props) {
  const [active, select] = useState<Section>(entry.selected[0])
  const { report, completed, selected } = entry
  const [role, setRole] = useState('')
  const byRole = new Map<string, number>()
  for (const feature of report.features) for (const task of feature.tasks) {
    byRole.set(task.role, (byRole.get(task.role) ?? 0) + task.hours)
  }
  const total = report.features.flatMap(f => f.tasks).length
  const memory = memoryRows(entry)
  function toggleTask(id: string) {
    update({ ...entry, completed: completed.includes(id) ? completed.filter(t => t !== id) : [...completed, id] })
  }
  function editTask(i: number, j: number, person: string, estimate: number) {
    const next = structuredClone(entry)
    next.assignees[taskId(i, j)] = person.trim()
    next.report.features[i].tasks[j].hours = estimate
    update(next)
    notify('Penugasan diperbarui.')
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(formatMarkdown(entry, active))
      notify('Bagian disalin sebagai Markdown.')
    } catch { notify('Akses clipboard ditolak. Gunakan Ekspor untuk mengunduh.') }
  }
  return <>
    <div className="page-title result-title">
      <p className="eyebrow">{entry.project.name} · {entry.engine}</p>
      <h1>{report.title}</h1><p>{report.summary}</p>
    </div>
    <div className="actions row wrap">
      <button className="btn" onClick={() => setDialog('source')}><FileSearch />Sumber</button>
      <button className="btn" onClick={rerun}><RotateCcw />Analisis ulang</button>
      <button className="btn" onClick={() => update({ ...entry, favorite: !entry.favorite })}>
        {entry.favorite ? <BookmarkCheck /> : <Bookmark />}{entry.favorite ? 'Tersimpan' : 'Simpan'}</button>
      <button className="btn primary" onClick={() => setDialog('export')}><Download />Ekspor</button>
    </div>
    <p className="notice">Draf untuk ditinjau. Kutipan berasal dari dokumen. Rancangan, dependensi, dan estimasi perlu dikonfirmasi tim.</p>
    {memory.length > 0 && <details className="context card" open={active === 'technical'}>
      <summary>Konteks proyek untuk validasi</summary>
      {memory.map(([label, val]) => <p key={label}><strong>{label}</strong> · {val}</p>)}
    </details>}
    <div className="report-layout">
      <div className="section-nav card">
        {selected.map(key => <button key={key} aria-pressed={key === active} onClick={() => select(key)}>
          <TileIcon name={key} />{sections[key][0]}</button>)}
      </div>
      <div className="report card">
        <div className="row between">
          <h2>{sections[active][0]}</h2>
          <button className="icon" title="Salin bagian ini" aria-label="Salin bagian" onClick={copy}><Copy /></button>
        </div>
        {active === 'tasks' && <p className="notice">{completed.length} dari {total} tugas selesai · Estimasi {hours(report)} jam orang. Kerjakan tugas tiap requirement sesuai urutan.</p>}
        {active === 'tasks' && <div className="role-filters row wrap">
          <button aria-pressed={!role} onClick={() => setRole('')}>Semua peran</button>
          {[...byRole].map(([key, amount]) => <button key={key} aria-pressed={role === key} onClick={() => setRole(key)}>{key} · {amount} jam</button>)}
        </div>}
        {report.features.map((feature, i) => active === 'tasks' && role && !feature.tasks.some(t => t.role === role) ? null : <article key={i}>
          <div className="quote"><b>{ref(i)}</b><span>{feature.source}</span></div>
          {details(feature, active).map(([label, content]) => active === 'flow'
            ? <div className="flow-line" key={label}><b>{label}</b><p>{content}</p></div>
            : <div className="detail" key={label}><strong>{label}</strong><p>{content}</p></div>)}
          {active === 'tasks' && feature.tasks.map((task, j) => {
            const id = taskId(i, j)
            if (role && task.role !== role) return null
            const prior = predecessor(report, i, j)
            return <div className="task" key={id}>
              <input aria-label={'Selesai ' + id} type="checkbox" checked={completed.includes(id)} onChange={() => toggleTask(id)} />
              <div><strong>{id} · {task.role} · {task.hours} jam</strong>
                <span>{task.title}</span>
                <p>Peninjau {task.reviewer}{prior && ' · Setelah ' + prior}</p>
                <details>
                  <summary>{entry.assignees[id] || 'Tetapkan PIC'} · Edit estimasi</summary>
                  <form onSubmit={event => {
                    event.preventDefault()
                    const form = new FormData(event.currentTarget)
                    editTask(i, j, String(form.get('person')), Number(form.get('hours')))
                    event.currentTarget.closest('details')!.open = false
                  }}>
                    <label>PIC<input aria-label={'PIC ' + id} name="person" maxLength={60} placeholder="Nama anggota tim" defaultValue={entry.assignees[id]} /></label>
                    <label>Jam<input name="hours" aria-label={'Jam ' + id} type="number" min={1} max={500} required defaultValue={task.hours} /></label>
                    <button className="btn">Terapkan</button>
                  </form>
                </details>
              </div>
            </div>
          })}
          {active !== 'risks' && <details className="question"><summary>Perlu dikonfirmasi <ChevronDown size={14} /></summary><p>{feature.question}</p></details>}
        </article>)}
      </div>
    </div>
  </>
}
