import { readFileSync } from 'node:fs'

const notes = [
  'projects/spektra/architecture', 'projects/spektra/conventions', 'projects/spektra/dependencies',
  'decisions/architecture-decisions', 'decisions/security-rules', 'decisions/user-constraints',
  'tasks/current-task', 'tasks/progress', 'tasks/blockers'
]
const additionalContext = notes.map(path => {
  const url = new URL('../memories/' + path + '.md', import.meta.url)
  return readFileSync(url, 'utf8').trim().slice(0, 1000)
}).join('\n\n')
console.log(process.argv.includes('--text') ? additionalContext :
  JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext } }))
