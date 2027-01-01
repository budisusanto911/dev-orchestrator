import { useEffect, useRef, type ReactNode } from 'react'
import {
  ArrowUpRight, Blocks, CodeXml, Database, FileText, FlaskConical, ListChecks, Network, TriangleAlert, X,
  ShoppingBag, CalendarDays, ChartNoAxesCombined
} from 'lucide-react'
import { type Section } from '../analysis/schema'
import checkout from '../../examples/checkout.md?raw'
import leave from '../../examples/leave.md?raw'
import dashboard from '../../examples/dashboard.md?raw'

export const samples = [
  { name: 'Checkout Belanja', text: checkout, icon: ShoppingBag },
  { name: 'Pengajuan Cuti', text: leave, icon: CalendarDays },
  { name: 'Dashboard Penjualan', text: dashboard, icon: ChartNoAxesCombined }
]

const icons = {
  functional: FileText, technical: CodeXml, flow: Network, api: Blocks,
  database: Database, tasks: ListChecks, qa: FlaskConical, risks: TriangleAlert
}

export function TileIcon({ name }: { name: Section }) {
  const Icon = icons[name]
  return <span className={'tile-icon ' + name}><Icon size={20} /></span>
}

export function Modal({ title, close, children }: { title: string, close: () => void, children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} aria-labelledby="modal-title" onCancel={close}
    onClick={event => { if (event.target === ref.current) close() }}>
    <div className="dialog-body">
      <div className="row between"><h2 id="modal-title">{title}</h2><button className="icon" onClick={close} aria-label="Tutup"><X /></button></div>
      {children}
    </div>
  </dialog>
}

export function Samples({ choose }: { choose: (text: string) => void }) {
  return <div className="sample-list">{samples.map(({ name, icon: Icon, text }) =>
    <button key={name} onClick={() => choose(text)}><Icon size={18} /><span>{name}</span><ArrowUpRight className="trail" size={15} /></button>
  )}</div>
}

export type Config = { model: string | null, host?: string, figma?: boolean }
export type Page = 'new' | 'history' | 'saved' | 'memory' | 'result'
export type Dialog = 'settings' | 'help' | 'sample' | 'project' | 'delete' | 'source' | 'export' | null
