import { parseFigmaUrl, readDesign } from '../src/figma'
import { MAX_FILE } from '../src/analysis/schema'

export async function importDesign(link: string, token: string, signal: AbortSignal) {
  const { key, node, url } = parseFigmaUrl(link)
  if (!token) throw Error('Masukkan personal access token Figma atau gunakan JSON.')
  const path = '/v1/files/' + key + (node ? '/nodes?ids=' + encodeURIComponent(node) : '')
  const response = await fetch('https://api.figma.com' + path, {
    headers: { 'X-Figma-Token': token }, signal, redirect: 'error'
  })
  if (response.status === 429) throw Error('Batas permintaan Figma tercapai. Coba lagi nanti atau gunakan JSON.')
  if (!response.ok || !response.body) throw Error('Figma tidak bisa diakses. Periksa tautan, token, dan izin file_content:read.')
  const parts: Uint8Array[] = []
  let size = 0
  for await (const part of response.body) {
    size += part.length
    if (size > MAX_FILE) throw Error('Data Figma melebihi 10 MB. Gunakan tautan langsung ke frame.')
    parts.push(part)
  }
  return readDesign(JSON.parse(Buffer.concat(parts).toString('utf8')), url)
}
