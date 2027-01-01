import { MAX_CHARS } from './analysis/schema'

export interface Design {
  name: string
  url?: string
  screens: string[]
}

export function parseFigmaUrl(raw: string) {
  const url = URL.parse(raw)
  const key = url?.pathname.match(/^\/(?:design|file|proto|board)\/([a-zA-Z0-9]+)(?:\/|$)/)?.[1]
  if (!url || url.protocol !== 'https:' || !['figma.com', 'www.figma.com'].includes(url.host) || !key ||
    url.username || url.password) throw Error('Gunakan tautan file atau frame https://www.figma.com/design/…')
  const node = url.searchParams.get('node-id')?.replaceAll('-', ':')
  if (node != null && !/^\d+:\d+$/.test(node)) throw Error('ID node Figma tidak valid. Salin tautan frame.')
  return { key, node, url: 'https://www.figma.com/design/' + key + (node ? '?node-id=' + node.replace(':', '-') : '') }
}

type FigmaNode = {
  id?: string, type: string, name?: string, visible?: boolean, characters?: string, children?: FigmaNode[],
  transitionNodeID?: string, interactions?: { actions?: { destinationId?: string }[] }[]
}
type FileData = { document?: FigmaNode, name?: string, nodes?: Record<string, { document?: FigmaNode } | null> }

const clean = (s: string) => s.replace(/\s+/g, ' ').trim()
export function readDesign(data: unknown, url?: string): Design {
  const raw = data as FileData
  const roots = raw?.document ? [raw.document] : Object.values(raw?.nodes ?? {}).map(n => n?.document)
  const name = clean(raw?.name || 'Desain Figma')
  const screens: string[] = []
  let count = 0
  function traverse(n: FigmaNode, visit: (n: FigmaNode) => void, depth = 0) {
    if (depth > 80 || ++count > 100_000) throw Error('Desain terlalu besar. Pilih satu frame.')
    if (n.visible === false) return
    visit(n)
    for (const child of n.children ?? []) traverse(child, visit, depth + 1)
  }
  function collect(node: FigmaNode, depth = 0) {
    if (node.visible === false) return
    if (depth > 80) throw Error('Struktur Figma terlalu dalam.')
    if (['DOCUMENT', 'CANVAS', 'SECTION'].includes(node.type)) {
      for (const child of node.children ?? []) collect(child, depth + 1)
      return
    }
    const labels = new Set<string>(), components = new Set<string>(), destinations = new Set<string>()
    traverse(node, n => {
      if (n.characters?.trim()) labels.add(clean(n.characters))
      if (n.name && ['INSTANCE', 'COMPONENT'].includes(n.type)) components.add(clean(n.name))
      if (n.transitionNodeID) destinations.add(n.transitionNodeID)
      for (const edge of n.interactions ?? []) for (const action of edge.actions ?? []) {
        if (action.destinationId) destinations.add(action.destinationId)
      }
    })
    if (!labels.size && !components.size && !destinations.size && !node.name) return
    const line = [
      '[Figma ' + (node.id || '?') + '] ' + clean(node.name || node.type),
      labels.size && 'Teks — ' + [...labels].join(' · '),
      components.size && 'Komponen — ' + [...components].join(' · '),
      destinations.size && 'Navigasi ke node ' + [...destinations].join(', ')
    ].filter(Boolean).join(' | ')
    screens.push(line)
  }
  for (const root of roots) if (root) collect(root)
  if (!screens.length) throw Error('Tidak menemukan frame yang terlihat. Periksa format JSON atau pilihan node.')
  if (screens.join('\n').length > MAX_CHARS) throw Error('Desain melebihi 45.000 karakter. Pilih frame yang lebih spesifik.')
  return { name, screens, url }
}
