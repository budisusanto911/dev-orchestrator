import type { Feature } from './schema'

export function identifyActors(source: string, candidate: string) {
  const found = source.match(/\b(admin(?:istrator)?|pelanggan|pembeli|penjual|atasan|karyawan|pengguna|sistem|pemilik|kasir|manajer|kurir|petugas|operator|supervisor|customer|user|manager|seller|buyer|system|reviewer|vendor|merchant|member)\b/gi)
  const actors = found?.map(a => a[0].toUpperCase() + a.slice(1).toLowerCase()) || [candidate]
  if (found && !candidate.includes('terkait') && !found.some(a => candidate.toLowerCase().includes(a.toLowerCase()))) actors.unshift(candidate)
  return [...new Set(actors)]
}

export function planTasks(subject: string, design: boolean, effort: number, actor: string, action: string): Feature['tasks'] {
  const task = (role: string, reviewer: string, hours: number, title: string) => ({ role, reviewer, hours, title })
  const automated = /^(sistem|system|aplikasi)$/i.test(actor)
  const tasks = [task('Business Analyst', 'Product Owner', 2, 'Konfirmasi aturan dan contoh penerimaan untuk “' + subject + '”')]
  if (design) {
    tasks.push(task('UI/UX Designer', 'Business Analyst', 3, 'Tinjau state, komponen, dan transisi untuk ' + subject))
  } else {
    tasks.push(task('Backend', 'Tech Lead', effort, action + ' · ' + subject))
  }
  if (!automated || design) {
    tasks.push(task('Frontend', design ? 'UI/UX Designer' : 'Tech Lead', Math.ceil(effort / 2), 'Implementasikan tampilan, validasi, serta kondisi gagal untuk “' + subject + '”'))
  }
  tasks.push(task('QA', 'Business Analyst', Math.ceil(effort / 3), 'Uji alur utama, izin, dan batas untuk “' + subject + '”'))
  return tasks
}

export function designFeature(source: string, i: number, sources: string[]): Feature {
  const [title, ...parts] = source.split(' | ')
  const screen = title.replace(/^\[Figma .*?\] /, '')
  const id = title.match(/^\[Figma (.*?)\]/)?.[1]
  const previous = sources.slice(0, i).findIndex(s => s.startsWith('[Figma ') && s.split('Navigasi ke node ')[1]?.split(', ').includes(id!))
  const ui = parts.filter(s => !s.startsWith('Navigasi ke')).join(' · ') || 'Elemen visual perlu diperiksa di Figma'
  const navigation = parts.find(s => s.startsWith('Navigasi ke'))
  return {
    actors: ['Pengguna antarmuka (perlu konfirmasi)'],
    source, specification: 'Tampilkan layar “' + screen + '”. ' + ui,
    acceptance: 'Saat layar “' + screen + '” dibuka, elemen yang tercantum terlihat dan dapat diakses. ' + (navigation || 'Konfirmasi langkah selanjutnya dengan desainer.'),
    technical: 'Petakan frame ke komponen UI yang dapat digunakan ulang. Periksa tata letak, fokus keyboard, dan status loading serta gagal. ' + ui,
    flow: ['Pengguna membuka “' + screen + '”.', ui, navigation || 'Tujuan interaksi perlu dikonfirmasi.'],
    api: 'Kontrak API tidak terlihat dari frame. Konfirmasi data dinamis dan aksi tulis untuk “' + screen + '”.',
    database: 'Struktur penyimpanan belum dapat disimpulkan dari elemen visual.',
    dependency: 'Desain final dan aturan bisnis untuk ' + screen, dependsOn: previous + 1,
    tasks: planTasks(screen, true, 8, 'Pengguna', 'Antarmuka'),
    positive: 'Buka “' + screen + '” dan cocokkan konten serta navigasi dengan node ' + id + '.',
    negative: 'Uji data kosong dan teks panjang. Pastikan aksi utama tidak tertutup atau terpotong.',
    risk: 'Frame statis dapat melewatkan kondisi gagal atau hak akses.',
    mitigation: 'Tinjau varian antarmuka bersama desainer dan pemilik proses.',
    question: 'Siapa yang dapat membuka “' + screen + '” dan apa syarat untuk melanjutkan?'
  }
}
