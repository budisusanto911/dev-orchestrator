import { type Entry, type Feature, type Section, ref, predecessor, hours, sections, taskId, memoryLabels } from './schema'

export function details(feature: Feature, key: Section): [string, string][] {
  const f = feature
  switch (key) {
    case 'functional': return [['Aktor', f.actors.join(', ')], ['Kebutuhan', f.specification], ['Kriteria penerimaan', f.acceptance]]
    case 'technical': return [['Usulan implementasi', f.technical], ['Dependensi', f.dependency]]
    case 'flow': return f.flow.map((step, index) => [String(index + 1), step])
    case 'api': return [['Usulan kontrak', f.api]]
    case 'database': return [['Usulan perubahan', f.database]]
    case 'tasks': return [['Prasyarat', (f.dependsOn ? ref(f.dependsOn - 1) + ' · ' : '') + f.dependency]]
    case 'qa': return [['Uji positif', f.positive], ['Uji negatif', f.negative]]
    case 'risks': return [['Risiko', f.risk], ['Mitigasi', f.mitigation], ['Perlu dikonfirmasi', f.question]]
  }
}

export function memoryRows(entry: Entry) {
  const memory = entry.project.memory
  return (Object.keys(memoryLabels) as (keyof typeof memory)[]).filter(k => memory[k].trim())
    .map(k => [memoryLabels[k], memory[k]])
}

export function formatMarkdown(entry: Entry, section?: Section) {
  const r = entry.report
  const keys = section ? [section] : entry.selected
  // Escape document and model text so exported Markdown cannot embed images or raw HTML.
  const escape = (s: string) => s.replace(/[\r\n]+/g, ' ').replace(/([\\*_[\]<>#`!|])/g, '\\$1')
  const lines = ['# ' + escape(r.title), '', 'Proyek ' + escape(entry.project.name) + ' · ' + escape(entry.engine), '', escape(r.summary), '',
    'Draf untuk ditinjau. Kutipan berasal dari dokumen. Rancangan dan estimasi merupakan usulan.', '']
  if (entry.figmaUrl) lines.push('Sumber Figma · ' + entry.figmaUrl, '')
  if (keys.includes('tasks')) lines.push('Estimasi total ' + hours(r) + ' jam orang. Urutan tugas mengikuti nomor per requirement.', '')
  if (memoryRows(entry).length) {
    lines.push('## Konteks proyek', '')
    for (const [label, value] of memoryRows(entry)) lines.push('- **' + label + '** — ' + escape(value))
  }
  for (const key of keys) {
    lines.push('', '## ' + sections[key][0], '')
    r.features.forEach((f, i) => {
      lines.push('### ' + ref(i), '', '> ' + escape(f.source), '')
      for (const [label, text] of details(f, key)) lines.push('- **' + label + '** — ' + escape(text))
      if (key === 'tasks') f.tasks.forEach((task, j) => {
        const id = taskId(i, j)
        lines.push('- [' + (entry.completed.includes(id) ? 'x' : ' ') + '] ' + id + ' · ' + escape(task.role) + ' · ' + escape(entry.assignees[id] || 'Belum ditugaskan') + ' · Peninjau ' + escape(task.reviewer) + ' · Setelah ' + (predecessor(r, i, j) || '—') + ' · ' + task.hours + ' jam — ' + escape(task.title))
      })
      lines.push('')
    })
  }
  return lines.join('\n')
}

export function formatTasks(entry: Entry) {
  const rows = [['ID', 'Requirement', 'Aktor bisnis', 'Pekerjaan', 'Peran', 'PIC', 'Peninjau', 'Setelah', 'Dependensi', 'Estimasi jam', 'Status', 'Kriteria penerimaan', 'Sumber']]
  entry.report.features.forEach((feature, i) => {
    feature.tasks.forEach((task, j) => {
      const id = taskId(i, j)
      rows.push([id, ref(i), feature.actors.join(', '), task.title, task.role, entry.assignees[id] || '',
        task.reviewer, predecessor(entry.report, i, j), feature.dependency, String(task.hours),
        entry.completed.includes(id) ? 'Selesai' : 'Terbuka', feature.acceptance, feature.source])
    })
  })
  const cell = (value: string) => {
    const safe = /^\s*[=+@-]/.test(value) ? "'" + value : value
    return '"' + safe.replaceAll('"', '""') + '"'
  }
  return '\uFEFF' + rows.map(row => row.map(cell).join(',')).join('\r\n')
}

export function download(entry: Entry, kind: 'md' | 'json' | 'csv') {
  const content = kind === 'csv' ? formatTasks(entry) : kind === 'json' ? JSON.stringify(entry, null, 2) : formatMarkdown(entry)
  const url = URL.createObjectURL(new Blob([content], { type: kind === 'csv' ? 'text/csv;charset=utf-8' : kind === 'json' ? 'application/json' : 'text/markdown' }))
  const link = document.createElement('a')
  link.href = url
  link.download = (entry.report.title.replace(/[^a-z0-9_-]+/gi, '-').slice(0, 80) || 'analisis') + '.' + kind
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
