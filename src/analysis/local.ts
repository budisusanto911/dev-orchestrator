import { designFeature, identifyActors, planTasks } from './roles'
import { classify } from './intents'
import { type AnalysisRequest, type Feature, type Report, validateReport } from './schema'

function segments(text: string) {
  const lines = text.split(/\r?\n/).map(line => line.replace(/^\s*(?:[-*•#>]+|\d+[.)])\s*/, '').trim())
    .filter(line => /[\p{L}\p{N}]/u.test(line))
  const hasTitle = lines.length > 1 && (/^\s*#/.test(text) || (lines[0].length < 95 &&
    !/[.?!]$/.test(lines[0]) && /^.+\r?\n\s*\r?\n/.test(text) &&
    !/\b(dapat|bisa|harus|wajib|can|must|shall|sebagai|as a)\b/i.test(lines[0])))
  const title = hasTitle ? lines.shift()! : lines[0]
  const clauses = lines.flatMap(line => line.startsWith('[Figma ') ? [line] : line.split(/(?<=[.!?;])\s+/))
    .filter(line => line.length >= 3 && !line.endsWith(':'))
  const unique = [...new Set(clauses)]
  if (unique.length > 60) throw Error('Lebih dari 60 pernyataan. Pisahkan requirement per fitur agar analisis lokal tetap mudah diperiksa.')
  if (!title) throw Error('Tidak ada requirement yang bisa dianalisis.')
  return { title: title.length > 74 ? title.slice(0, 71) + '…' : title.replace(/[.:]$/, ''), sources: unique.length ? unique : [text.trim()] }
}

function buildFeature(source: string, i: number, sources: string[]): Feature {
  if (source.startsWith('[Figma ')) return designFeature(source, i, sources)
  const intent = classify(source)
  const clean = source.replace(/^[\s*]+|[\s*.]+$/g, '')
  const match = clean.match(/^(?:sebagai\s+)?(.{2,42}?)\s*,?\s+(?:dapat|bisa|harus|perlu|wajib|ingin|can|must|should|shall|I want to)\s+(.+)$/i)
  const actor = match?.[1] || clean.match(/^(sistem|admin|pengguna|pelanggan|user|system|aplikasi)\b/i)?.[0] || 'Aktor terkait'
  const action = match?.[2] || (actor === 'Aktor terkait' ? clean : clean.slice(actor.length).trim()) || clean
  const subject = action.length > 94 ? action.slice(0, 91) + '…' : action
  const after = /\b(setelah|sesudah|kemudian|when|after|then|saat|jika)\b/i.test(source)
  const shared = (s: string) => s.toLowerCase().match(/[\p{L}]{4,}/gu)?.filter(word =>
    !/^(sistem|harus|dapat|menjadi|bisa|melalui|admin|user|untuk|aplikasi|dengan|yang|pengguna|pelanggan|ketika|karyawan|dari|sebagai|pada)$/.test(word)) ?? []
  const terms = new Set(shared(source))
  const related = sources.slice(0, i).findLastIndex(prev => shared(prev).some(word => terms.has(word)))
  const dependsOn = related >= 0 ? related + 1 : after ? i : 0
  const integration = /\b(api|eksternal|integrasi|gateway|pihak ketiga|third.party)\b/i.test(source)
  const effort = intent.effort + (integration ? 4 : 0)
  const qualifier = source.match(/\b(?:maksimal|minimal|paling (?:banyak|sedikit)|lebih dari|dalam|maximum|minimum|within|at most)\s+\d+[.,]?\d*\s*[\p{L}%]+/iu)?.[0]
  const bound = qualifier ? ' Verifikasi batas “' + qualifier + '” tepat di ambang serta di kedua sisinya.' : ''
  const object = action.toLowerCase()
    .replace(/^(?:menyetujui atau menolak|[a-z]+)\s+/, '')
    .split(/[,.:]|\s+(?:dan|atau|dari|dalam|dengan|berdasarkan|untuk|melalui|di|yang|sesuai|pada|by|with|from|the|to|for)\b/)[0]
  const resource = object.split(/\s+/).slice(0, 3).join('-').replace(/[^a-z0-9-]/g, '')
  const negative = /\b(tidak (?:boleh|dapat|bisa)|dilarang|must not|cannot)\b/i.test(source)
  const expected = negative ? 'Sistem menolak operasi terlarang tanpa mengubah data.' : intent.pass
  const failure = negative ? 'Pastikan operasi lain yang memang diizinkan tetap berfungsi.' : intent.fail
  return {
    source,
    actors: identifyActors(source, actor),
    specification: clean,
    acceptance: 'Dengan prasyarat yang valid, uji “' + clean + '”. ' + expected + bound,
    technical: (negative ? 'Tambahkan pemeriksaan yang menolak operasi terlarang. ' : '') + intent.design + (integration ? ' Uji kontrak integrasi saat layanan tidak tersedia.' : ''),
    flow: [actor + ' memenuhi prasyarat proses.', clean, expected],
    api: negative ? 'Periksa otorisasi endpoint terkait. Tolak operasi terlarang dengan 403 tanpa perubahan data.' : intent.contract.replace('{resource}', resource || '{resource}'),
    database: intent.db,
    dependency: intent.prerequisite,
    dependsOn,
    tasks: planTasks(negative ? clean : subject, false, effort, actor, intent.action),
    positive: 'Jalankan skenario “' + clean + '” dengan data valid. ' + expected + bound,
    negative: failure,
    risk: intent.risk,
    mitigation: intent.mitigation,
    question: intent.question
  }
}

export function analyzeLocal({ text }: AnalysisRequest): Report {
  const { title, sources } = segments(text)
  const features = sources.map(buildFeature)
  const categories = [...new Set(sources.map(source => source.startsWith('[Figma ') ? 'antarmuka Figma' : classify(source).action.toLowerCase()))]
  const summary = 'Analisis ' + features.length + ' requirement mencakup ' + categories.join(', ') + '.'
  return validateReport({ title, summary, features }, text)
}
