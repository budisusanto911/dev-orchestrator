import { z } from 'zod'

export const MAX_CHARS = 45_000
export const MAX_FILE = 10 * 1024 * 1024
export const memoryLabels = {
  architecture: 'Arsitektur dan stack',
  conventions: 'Konvensi tim',
  dependencies: 'Dependensi dan integrasi',
  constraints: 'Keputusan dan batasan keamanan'
}
export const blankMemory = { architecture: '', conventions: '', dependencies: '', constraints: '' }
const note = z.string().max(1500)
export const requestSchema = z.strictObject({
  text: z.string().trim().min(3).max(MAX_CHARS),
  memory: z.strictObject({
    architecture: note, conventions: note, dependencies: note, constraints: note
  })
})
export type AnalysisRequest = z.infer<typeof requestSchema>
export type Memory = AnalysisRequest['memory']

const field = z.string().trim().min(1)
export const featureSchema = z.strictObject({
  source: field,
  actors: z.array(field).min(1),
  specification: field,
  acceptance: field,
  technical: field,
  flow: z.array(field).min(2),
  api: field,
  database: field,
  dependency: field,
  dependsOn: z.number().int().nonnegative(),
  tasks: z.array(z.strictObject({
    title: field,
    role: field,
    reviewer: field,
    hours: z.number().int().min(1).max(500)
  })).min(1),
  positive: field,
  negative: field,
  risk: field,
  mitigation: field,
  question: field
})
export const reportSchema = z.strictObject({
  title: field,
  summary: field,
  features: z.array(featureSchema).min(1)
})
export type Feature = z.infer<typeof featureSchema>
export type Report = z.infer<typeof reportSchema>

export function validateReport(result: unknown, input: string): Report {
  const report = reportSchema.parse(result)
  const normalize = (value: string) => value.replace(/\s+/g, ' ').trim()
  const source = normalize(input)
  report.features.forEach((feature, index) => {
    if (!source.includes(normalize(feature.source))) throw Error('Kutipan tidak ditemukan di dokumen.')
    if (feature.tasks.some(t => t.role.toLowerCase() === t.reviewer.toLowerCase())) throw Error('Peran peninjau dan pelaksana harus berbeda.')
    if (feature.dependsOn > index) throw Error('Dependensi harus menunjuk ke requirement sebelumnya.')
  })
  return report
}

export const sections = {
  functional: ['Spesifikasi Fungsional', 'Fitur dan kriteria penerimaan'],
  technical: ['Spesifikasi Teknis', 'Arsitektur dan implementasi'],
  flow: ['User Flow', 'Alur interaksi pengguna'],
  api: ['Kebutuhan API', 'Endpoint dan kontrak data'],
  database: ['Dampak Database', 'Skema dan perubahan data'],
  tasks: ['Task Breakdown', 'Tugas, dependensi, dan estimasi'],
  qa: ['Skenario QA', 'Kasus uji positif dan negatif'],
  risks: ['Potensi Risiko', 'Risiko dan mitigasi']
} as const
export type Section = keyof typeof sections
export const sectionKeys = Object.keys(sections) as Section[]
export interface Project {
  id: string
  name: string
  memory: Memory
}
export interface Entry {
  id: string
  created: number
  project: Project
  selected: Section[]
  text: string
  filename: string
  figmaUrl?: string
  engine: string
  report: Report
  favorite: boolean
  assignees: Record<string, string>
  completed: string[]
}
export const ref = (index: number) => 'REQ-' + String(index + 1).padStart(2, '0')
export const taskId = (i: number, t: number) => "T" + (i + 1) + "." + (t + 1)
export function predecessor(report: Report, i: number, t: number) {
  const parent = report.features[i].dependsOn - 1
  if (t) return taskId(i, t - 1)
  return parent < 0 ? "" : taskId(parent, report.features[parent].tasks.length - 1)
}
export const hours = (report: Report) => report.features.flatMap(f => f.tasks).reduce((sum, task) => sum + task.hours, 0)
