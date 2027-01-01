import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { analyzeLocal } from '../src/analysis/local'
import { blankMemory, hours, predecessor, validateReport } from '../src/analysis/schema'
import { parseFigmaUrl, readDesign } from '../src/figma'
import { analyzeAI, modelSettings } from '../server/analyze'
import { importDesign } from '../server/figma'

const example = readFileSync('examples/leave.md', 'utf8')
const figma = JSON.parse(readFileSync('examples/figma.json', 'utf8'))
const analyze = (text: string) => analyzeLocal({ text, memory: blankMemory })

test('aktor bisnis, kontrak, tugas lintas peran, dan rantai dependensi', () => {
  const report = analyze(example)
  const { features } = report
  assert.equal(features.length, 4)
  assert.deepEqual(features.at(-1)?.actors, ['Sistem', 'Karyawan'])
  assert.match(features[1].api, /^POST \/cuti /)
  assert.match(features[2].api, /^PATCH \/pengajuan-cuti/)
  assert.equal(features[2].dependsOn, 2)
  assert.equal(predecessor(report, 2, 0), 'T2.4')
  assert.equal(predecessor(report, 0, 1), 'T1.1')
  assert.equal(predecessor(report, 0, 0), '')
  assert.ok(hours(report) > 0)
  for (const f of features) {
    assert.ok(example.includes(f.source))
    assert.ok(f.tasks.every(t => t.role !== t.reviewer && t.hours > 0))
    assert.ok(new Set(f.tasks.map(t => t.role)).size > 1)
  }
})

test('batas, larangan, input tanpa judul dan batas jumlah requirement', () => {
  const report = analyze('Login dengan email\nAdmin tidak boleh menghapus data.\nUnggah berkas maksimal 5 MB.')
  assert.equal(report.features.length, 3)
  assert.match(report.features[1].api, /403/)
  assert.match(report.features[2].acceptance, /5 MB/)
  assert.throws(() => analyze(Array.from({ length: 61 }, (_, i) => 'Fitur ' + i).join('\n')), /60 pernyataan/)
})

test('menolak kutipan di luar dokumen dan siklus', () => {
  const report = analyze(example)
  assert.throws(() => validateReport(report, 'Lain'), /Kutipan/)
  report.features[0].dependsOn = 1
  assert.throws(() => validateReport(report, example), /Dependensi/)
})

test('Figma JSON mengambil frame, relasi dan label yang terlihat', () => {
  const doc = structuredClone(figma)
  doc.document.children[0].children[0].children.push({ type: 'TEXT', visible: false, characters: 'hidden' })
  const result = readDesign(doc)
  assert.equal(result.screens.length, 2)
  assert.doesNotMatch(result.screens.join(''), /hidden/)
  const report = analyze(['# Portal', ...result.screens].join('\n'))
  assert.equal(report.features[1].dependsOn, 1)
  assert.match(report.features[0].flow.join(' '), /12:35/)
  assert.throws(() => readDesign({}), /frame/)
  assert.throws(() => parseFigmaUrl('https://www.figma.com.other.test/design/123'))
})

test('impor link hanya menuju endpoint Figma terpilih dan menghapus parameter berbagi', async t => {
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(url, 'https://api.figma.com/v1/files/abc123/nodes?ids=12%3A34')
    assert.equal(new Headers(init.headers).get('X-Figma-Token'), 'example-token')
    return Response.json({ name: 'Cuti', nodes: { '12:34': { document: figma.document.children[0].children[0] } } })
  })
  const data = await importDesign('https://www.figma.com/design/abc123/Title?node-id=12-34&t=tracking', 'example-token', new AbortController().signal)
  assert.equal(data.screens.length, 1)
  assert.equal(data.url, 'https://www.figma.com/design/abc123?node-id=12-34')
  assert.ok(!JSON.stringify(data).includes('example-token'))
})

test('empat peran AI meneruskan keluaran yang telah divalidasi dan menolak ID yang hilang', async t => {
  const text = 'Admin dapat melihat grafik pendapatan.'
  const input = { text, memory: { ...blankMemory, architecture: 'Contoh arsitektur' } }
  const expected = analyze(text)
  const { source, actors, specification, acceptance, flow, technical, api, database, dependency, dependsOn, tasks, ...qa } = expected.features[0]
  const responses: Record<string, object> = {
    business_analyst: { ...expected, features: [{ source, actors, specification, acceptance, flow }] },
    solution_architect: { features: [{ id: 1, technical, api, database, dependency, dependsOn }] },
    delivery_lead: { features: [{ id: 1, tasks }] },
    qa_reviewer: { features: [{ id: 1, ...qa }] }
  }
  const calls: string[] = []
  t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
    const { messages, response_format } = JSON.parse(String(init.body))
    const payload = JSON.parse(messages[1].content)
    const name = response_format.json_schema.name
    assert.equal(response_format.json_schema.strict, true)
    assert.equal(response_format.json_schema.schema.additionalProperties, false)
    assert.equal(payload.memory.architecture, input.memory.architecture)
    if (name !== 'business_analyst') assert.equal(payload.features[0].source, source)
    if (name === 'qa_reviewer' || name === 'delivery_lead') assert.equal(payload.features[0].technical, technical)
    calls.push(name)
    return Response.json({ choices: [{ message: { content: JSON.stringify(responses[name]) } }] })
  })
  const config = modelSettings({ OPENAI_BASE_URL: 'http://localhost:11434/v1', OPENAI_MODEL: 'stub' })
  const run = () => analyzeAI(input, config, new AbortController().signal)
  assert.deepEqual(await run(), expected)
  assert.deepEqual(calls.sort(), Object.keys(responses).sort())
  responses.qa_reviewer = { features: [] }
  await assert.rejects(run(), /Pemetaan/)
})

test('hook SessionStart tiga agen memuat memori repo', () => {
  for (const path of ['.codex/hooks.json', '.claude/settings.json', '.gemini/settings.json']) {
    const { command } = JSON.parse(readFileSync(path, 'utf8')).hooks.SessionStart[0].hooks[0]
    const result = execFileSync('sh', ['-c', command], {
      encoding: 'utf8', env: { ...process.env, GEMINI_PROJECT_DIR: process.cwd(), CLAUDE_PROJECT_DIR: process.cwd() }
    })
    const { hookSpecificOutput } = JSON.parse(result)
    assert.equal(hookSpecificOutput.hookEventName, 'SessionStart')
    assert.match(hookSpecificOutput.additionalContext, /Spektra/)
  }
})
