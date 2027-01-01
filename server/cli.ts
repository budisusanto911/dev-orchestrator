import { readFile, stat } from 'node:fs/promises'
import { basename } from 'node:path'
import { analyzeLocal } from '../src/analysis/local'
import { readDesign } from '../src/figma'
import { blankMemory, MAX_FILE, requestSchema, sectionKeys } from '../src/analysis/schema'
import { formatMarkdown } from '../src/analysis/output'

async function run(files: string[]) {
  if (!files.length) throw Error('Gunakan npm run analyze -- file.md [figma.json]')
  const parts: string[] = []
  for (const file of files) {
    if ((await stat(file)).size > MAX_FILE) throw Error('Batas ukuran setiap sumber 10 MB.')
    const content = await readFile(file, 'utf8')
    if (/\.json$/i.test(file)) {
      const design = readDesign(JSON.parse(content))
      if (!parts.length) parts.push('# ' + design.name)
      parts.push(...design.screens)
    } else if (/\.(md|txt)$/i.test(file)) parts.push(content)
    else throw Error('Gunakan TXT, MD, atau JSON Figma. PDF dan DOCX tersedia melalui browser.')
  }
  const input = requestSchema.parse({ text: parts.join('\n'), memory: blankMemory })
  const report = analyzeLocal(input)
  process.stdout.write(formatMarkdown({
    project: { id: 'cli', name: 'Lokal', memory: blankMemory }, id: 'cli', created: Date.now(),
    text: input.text, filename: basename(files[0]), engine: 'Mode lokal', selected: sectionKeys,
    completed: [], assignees: {}, favorite: false, report
  }))
}
run(process.argv.slice(2)).catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
