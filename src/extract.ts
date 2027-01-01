import { MAX_FILE, MAX_CHARS } from './analysis/schema'

export function checkText(value: string) {
  const text = value.trim()
  if (text.length < 3 || !/[\p{L}\p{N}]/u.test(text)) throw Error('Tambahkan isi requirement yang ingin dianalisis.')
  if (text.length > MAX_CHARS) throw Error('Teks melebihi 45.000 karakter. Bagi dokumen menjadi beberapa bagian.')
  return text
}

async function readPdf(data: Uint8Array) {
  const [pdf, worker] = await Promise.all([
    import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  ])
  pdf.GlobalWorkerOptions.workerSrc = worker.default
  const loading = pdf.getDocument({ data, useSystemFonts: true })
  try {
    const document = await loading.promise
    if (document.numPages > 200) throw Error('Maksimal 200 halaman per PDF.')
    let result = ''
    for (let i = 1; i <= document.numPages; i++) {
      const page = await document.getPage(i)
      const content = await page.getTextContent()
      result += content.items.map(it => 'str' in it ? it.str + (it.hasEOL ? '\n' : ' ') : '').join('') + '\n'
      page.cleanup()
      if (result.length > MAX_CHARS + 200) break
    }
    if (!result.trim()) throw Error('PDF tidak berisi teks yang terbaca. Gunakan OCR pada hasil pindai sebelum mengunggah.')
    return result
  } catch (error) {
    if (error instanceof Error && error.name === 'PasswordException') throw Error('PDF terkunci. Unggah salinan tanpa kata sandi.')
    if (error instanceof Error && /^(Maksimal|PDF tidak)/.test(error.message)) throw error
    throw Error('PDF tidak dapat dibaca. Periksa kembali berkasnya.')
  } finally {
    await loading.destroy()
  }
}

async function readDocx(data: Uint8Array) {
  const { unzipSync, strFromU8 } = await import('fflate')
  try {
    const file = 'word/document.xml'
    let found = false
    const entries = unzipSync(data, { filter: entry => {
      if (entry.name !== file) return false
      if (found || entry.originalSize > 12 * 1024 * 1024) throw Error()
      found = true
      return true
    } })
    const xml = strFromU8(entries[file])
    if (/<!DOCTYPE/i.test(xml)) throw Error()
    const doc = new DOMParser().parseFromString(xml, 'application/xml')
    if (doc.querySelector('parsererror')) throw Error()
    return Array.from(doc.getElementsByTagNameNS('*', 'p'), p =>
      Array.from(p.getElementsByTagNameNS('*', 't'), node => node.textContent).join('')
    ).join('\n')
  } catch {
    throw Error('DOCX tidak dapat dibaca. Simpan ulang dokumen sebagai DOCX tanpa proteksi atau TXT.')
  }
}

export async function extract(file: File) {
  if (file.size > MAX_FILE) throw Error('Ukuran dokumen melebihi 10 MB.')
  const ext = file.name.split('.').pop()?.toLowerCase()
  if (!ext || !['txt', 'md', 'pdf', 'docx'].includes(ext)) throw Error('Gunakan format PDF, DOCX, TXT, atau MD.')
  if (!file.size) throw Error('Dokumen kosong. Pilih dokumen lain.')
  const data = new Uint8Array(await file.arrayBuffer())
  if (ext === 'pdf') return checkText(await readPdf(data))
  if (ext === 'docx') return checkText(await readDocx(data))
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(data)
    if (text.includes('\0')) throw Error()
    return checkText(text)
  } catch (error) {
    if (error instanceof Error && /^(Teks|Tambahkan)/.test(error.message)) throw error
    throw Error('Dokumen harus berupa teks UTF-8.')
  }
}
