// Contoh frasa Indonesia dan Inggris untuk pencocokan TF–IDF di browser.
// Setiap kelas memiliki saran implementasi yang dapat ditinjau tim.
export interface Intent {
  examples: string
  action: string
  contract: string
  db: string
  design: string
  prerequisite: string
  pass: string
  fail: string
  risk: string
  mitigation: string
  question: string
  effort: number
}

const intents: Intent[] = [
  {
    examples: 'login log in masuk sign in autentikasi authentication sesi otp kode verifikasi kata sandi password sso',
    action: 'Autentikasi',
    contract: 'POST /sessions · kredensial atau bukti verifikasi → 201 sesi aktif, 401 bukti tidak valid',
    db: 'Periksa penyimpanan sesi, relasi ke akun dan waktu kedaluwarsa. Jangan simpan kode verifikasi dalam bentuk asli.',
    design: 'Verifikasi identitas di server, batasi percobaan gagal dan ganti ID sesi setelah berhasil.',
    prerequisite: 'Direktori akun dan penyedia identitas',
    pass: 'Bukti identitas yang valid menghasilkan satu sesi untuk akun yang benar.',
    fail: 'Bukti salah atau kedaluwarsa ditolak tanpa membuka sesi.',
    risk: 'Bukti identitas dapat dipakai ulang sehingga akun diakses pihak lain.',
    mitigation: 'Batasi masa aktif bukti dan uji pemakaian ulang setelah logout.',
    question: 'Bagaimana kebijakan percobaan ulang dan masa berlaku sesi?',
    effort: 10
  },
  {
    examples: 'pembayaran bayar membayar payment pay checkout transaksi dana transfer refund pengembalian uang top up saldo',
    action: 'Pemrosesan transaksi',
    contract: 'POST /transactions · referensi, nominal, metode, kunci idempotensi → 201 ID dan status, 409 konflik',
    db: 'Simpan referensi eksternal unik, nominal dalam unit terkecil, mata uang dan riwayat status transaksi.',
    design: 'Validasi nominal di server. Terapkan idempotensi dan rekonsiliasi status dengan penyedia transaksi.',
    prerequisite: 'Kontrak penyedia transaksi dan lingkungan uji',
    pass: 'Transaksi valid tercatat sekali dengan nominal dan referensi yang sesuai.',
    fail: 'Pengiriman ulang dengan referensi sama tidak mengubah saldo dua kali.',
    risk: 'Percobaan ulang bisa menggandakan transaksi dan mengubah saldo dua kali.',
    mitigation: 'Gunakan batas unik di database dan uji respons yang terlambat atau bernilai ganda.',
    question: 'Siapa yang menentukan status akhir ketika penyedia tidak merespons?',
    effort: 16
  },
  {
    examples: 'mengirim mengirimkan kirim notifikasi pemberitahuan email konfirmasi send notify notification sms pesan pengingat reminder push whatsapp',
    action: 'Pengiriman notifikasi',
    contract: 'Event notification.requested · penerima, jenis, ID kejadian → status pengiriman per penerima',
    db: 'Catat ID kejadian, kanal dan status kirim. Batasi retensi data penerima.',
    design: 'Terbitkan kejadian sesudah perubahan tersimpan, lalu kirim lewat antrean dengan percobaan ulang terbatas.',
    prerequisite: 'Pemicu kejadian dan akses kanal pengiriman',
    pass: 'Pemicu yang sesuai menghasilkan satu pemberitahuan kepada penerima yang tepat.',
    fail: 'Saat kanal gagal, pengiriman ulang tidak menduplikasi pesan yang sudah terkirim.',
    risk: 'Kejadian ganda dapat mengirim pesan berulang atau ke penerima yang salah.',
    mitigation: 'Cegah duplikasi per kejadian dan penerima serta pantau antrean gagal.',
    question: 'Kapan pemberitahuan dianggap gagal permanen dan siapa yang perlu diberi tahu?',
    effort: 8
  },
  {
    examples: 'menyetujui menerima menolak persetujuan approve reject approval verifikasi pengajuan status mengonfirmasi membatalkan membatalkan pesanan cancel',
    action: 'Transisi status',
    contract: 'PATCH /{resource}/{id}/status · status tujuan, versi, catatan → 200 status baru, 409 versi usang',
    db: 'Tambahkan histori transisi dengan pelaku, waktu, nilai sebelum dan sesudah, serta versi record.',
    design: 'Validasi transisi dan wewenang pelaku pada satu transaksi dengan kontrol konkurensi.',
    prerequisite: 'Daftar status, transisi dan matriks akses',
    pass: 'Perubahan yang diizinkan tersimpan dan histori memperlihatkan pelaku yang benar.',
    fail: 'Perubahan dari versi usang ditolak tanpa menimpa keputusan terakhir.',
    risk: 'Dua keputusan yang berdekatan bisa saling menimpa.',
    mitigation: 'Periksa versi saat menyimpan dan uji dua keputusan bersamaan.',
    question: 'Transisi apa yang dapat dibatalkan dan peran apa yang berwenang?',
    effort: 8
  },
  {
    examples: 'mengekspor ekspor unduh mengunduh export download cetak print xlsx csv laporan pdf',
    action: 'Ekspor data',
    contract: 'GET /exports · filter, format → 200 berkas, 403 akses ditolak',
    db: 'Gunakan proyeksi kolom yang diizinkan. Periksa indeks filter dan batas retensi hasil ekspor.',
    design: 'Terapkan filter dan cakupan akses yang sama seperti tampilan sumber. Alirkan hasil secara bertahap.',
    prerequisite: 'Definisi kolom, format dan sumber data',
    pass: 'Berkas bisa dibuka dan jumlah baris sesuai hasil filter yang diizinkan.',
    fail: 'Ekspor dengan filter di luar hak akses tidak membocorkan baris terlarang.',
    risk: 'Ekspor dapat menyertakan baris atau kolom di luar hak akses.',
    mitigation: 'Uji batas akses per kolom dan jumlah baris maksimum.',
    question: 'Berapa batas ukuran dan kolom apa saja yang boleh diekspor?',
    effort: 6
  },
  {
    examples: 'upload mengunggah unggah lampiran impor import file berkas dokumen attachment foto gambar',
    action: 'Penerimaan berkas',
    contract: 'POST /files · multipart berkas → 201 ID, 413 terlalu besar, 415 format tidak didukung',
    db: 'Simpan metadata, pemilik dan kunci objek privat. Pertimbangkan penghapusan objek yatim.',
    design: 'Cek tipe isi dan ukuran sebelum memproses. Pisahkan penyimpanan berkas dari metadata.',
    prerequisite: 'Penyimpanan objek dan kebijakan format',
    pass: 'Berkas valid dapat diambil kembali oleh pemilik sesuai format aslinya.',
    fail: 'Berkas rusak atau berukuran berlebih ditolak tanpa menyisakan objek parsial.',
    risk: 'Unggahan terputus dapat menyisakan data parsial dan menghabiskan penyimpanan.',
    mitigation: 'Batasi ukuran saat membaca dan jadwalkan pembersihan objek sementara.',
    question: 'Apa batas ukuran, format, dan masa simpan berkas?',
    effort: 8
  },
  {
    examples: 'menghitung hitung kalkulasi calculate total biaya ongkos diskon promo harga tarif estimasi kuota rumus',
    action: 'Perhitungan nilai',
    contract: 'POST /calculations · parameter dan konteks → 200 nilai dan rincian, 422 parameter tidak valid',
    db: 'Periksa sumber parameter dan versi rumus. Simpan rincian perhitungan jika diperlukan untuk audit.',
    design: 'Pisahkan rumus dari tampilan dan jalankan di server dengan aturan pembulatan konsisten.',
    prerequisite: 'Rumus, satuan dan contoh nilai pembanding',
    pass: 'Hasil dan rincian sesuai contoh hitung yang disepakati termasuk pada nilai batas.',
    fail: 'Parameter di luar rentang tidak menghasilkan nilai akhir yang menyesatkan.',
    risk: 'Perbedaan pembulatan dapat membuat nilai akhir tidak konsisten.',
    mitigation: 'Bandingkan dengan contoh independen pada batas atas, bawah dan pembulatan.',
    question: 'Aturan pembulatan dan prioritas rumus mana yang berlaku?',
    effort: 6
  },
  {
    examples: 'melihat lihat meninjau tampil menampilkan membaca daftar memfilter filter mencari search sort view display browse read list grafik dashboard detail pantau mengakses',
    action: 'Penyajian data',
    contract: 'GET /{resource} · filter dan cursor → 200 daftar dan cursor berikutnya, 400 filter invalid',
    db: 'Tinjau indeks pada kolom filter dan urutan. Tidak perlu tabel baru jika data tersedia.',
    design: 'Batasi hasil sesuai hak akses, terapkan paginasi stabil dan sediakan keadaan kosong serta gagal.',
    prerequisite: 'Sumber data dan definisi kolom yang boleh ditampilkan',
    pass: 'Data yang tampil sesuai cakupan akses dan kondisi filter, termasuk hasil kosong.',
    fail: 'Data milik pihak lain tetap tersembunyi saat parameter permintaan diubah.',
    risk: 'Filter yang tidak diterapkan di server dapat memperlihatkan data milik pihak lain.',
    mitigation: 'Filter akses sebelum paginasi dan uji hasil dengan dua akun berbeda.',
    question: 'Bagaimana urutan bawaan, batas hasil dan tampilan bila data kosong?',
    effort: 4
  },
  {
    examples: 'menghapus hapus delete remove menghilangkan menonaktifkan',
    action: 'Penghapusan data',
    contract: 'DELETE /{resource}/{id} · ID dan versi → 204 berhasil, 409 masih dirujuk',
    db: 'Inventarisasi relasi foreign key dan kebutuhan retensi sebelum memilih penghapusan permanen atau logis.',
    design: 'Periksa kepemilikan dan relasi aktif sebelum menghapus. Catat tindakan tanpa menyalin isi sensitif.',
    prerequisite: 'Aturan retensi dan relasi data',
    pass: 'Objek yang dihapus hilang dari tampilan aktif sesuai kebijakan retensi.',
    fail: 'Upaya menghapus objek tanpa izin tidak mengubah objek atau relasinya.',
    risk: 'Penghapusan objek induk dapat merusak relasi atau menghilangkan data yang masih dibutuhkan.',
    mitigation: 'Uji integritas relasi dan jalur pemulihan di lingkungan terpisah.',
    question: 'Kapan data boleh dihapus permanen dan apakah pemulihan diperlukan?',
    effort: 6
  },
  {
    examples: 'ubah mengubah mengedit edit memperbarui update mengganti memilih memilihkan memperbaharui atur mengatur pilih memilih select menyimpan perubahan',
    action: 'Pembaruan data',
    contract: 'PATCH /{resource}/{id} · perubahan dan versi → 200 data terbaru, 409 konflik',
    db: 'Tinjau kolom yang boleh diubah, versi, relasi dan waktu pembaruan.',
    design: 'Validasi kolom yang dapat diubah dan pertahankan nilai lain dalam satu operasi atomik.',
    prerequisite: 'Data awal dan aturan perubahan',
    pass: 'Setelah muat ulang, nilai terbaru terlihat dan kolom lain tetap sama.',
    fail: 'Perubahan tidak valid ditolak dan nilai sebelumnya tetap tersedia.',
    risk: 'Pembaruan bersamaan dapat menghilangkan perubahan yang sudah disimpan.',
    mitigation: 'Batasi kolom yang diterima dan uji dua pembaruan bersamaan.',
    question: 'Kolom mana yang boleh diubah dan kapan perubahan dikunci?',
    effort: 5
  },
  {
    examples: 'membuat buat menambahkan tambah memesan pesan create add register registrasi mendaftar daftar akun mengajukan ajukan submit mengisi menyimpan menyusun booking jadwal form',
    action: 'Pencatatan data',
    contract: 'POST /{resource} · data isian dan referensi → 201 ID baru, 422 isian tidak valid',
    db: 'Petakan isian wajib, pemilik, kunci unik, waktu pembuatan dan relasi ke data induk.',
    design: 'Validasi isian di server dan simpan secara atomik. Tampilkan konfirmasi berisi referensi hasil.',
    prerequisite: 'Skema isian, validasi dan data referensi',
    pass: 'Isian valid menghasilkan satu record baru yang dapat ditemukan kembali.',
    fail: 'Isian wajib yang kosong tidak menghasilkan record parsial.',
    risk: 'Formulir yang terkirim dua kali dapat menduplikasi data.',
    mitigation: 'Uji pengiriman formulir ganda dan validasi ulang di server.',
    question: 'Isian apa yang wajib dan bagaimana cara membedakan duplikat?',
    effort: 6
  }
]

export const fallback: Intent = {
  examples: '',
  action: 'Aturan bisnis',
  contract: 'Belum dapat ditentukan. Konfirmasi batas layanan dan contoh input serta output.',
  db: 'Belum ada perubahan skema yang bisa disimpulkan. Identifikasi data masukan, keluaran dan pemiliknya.',
  design: 'Pisahkan evaluasi syarat dari efek samping. Ukur hasil terhadap contoh yang disepakati pemilik proses.',
  prerequisite: 'Contoh kondisi valid dan tidak valid dari pemilik proses',
  pass: 'Hasil sesuai aturan pada contoh yang memenuhi semua prasyarat.',
  fail: 'Ketika prasyarat dilanggar, sistem menampilkan alasan dan tidak menghasilkan perubahan parsial.',
  risk: 'Aturan yang belum terukur bisa ditafsirkan berbeda oleh tim pengembang dan pengguna.',
    mitigation: 'Sepakati hasil yang terukur dan buat uji batas sebelum implementasi.',
  question: 'Siapa aktornya dan hasil terukur apa yang menandakan proses berhasil?',
  effort: 5
}

// Nearest-centroid classifier. Early terms matter more because the verb usually precedes its object.
const tokens = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
const vocabulary = intents.map(item => new Set(tokens(item.examples)))
const weights = new Map<string, number>()
for (const set of vocabulary) for (const word of set) {
  const frequency = vocabulary.filter(words => words.has(word)).length
  weights.set(word, Math.log(1 + intents.length / frequency))
}

export function classify(text: string): Intent {
  const terms = tokens(text).filter(word => weights.has(word))
  let best = fallback
  let score = 0
  vocabulary.forEach((words, i) => {
    const similarity = terms.reduce((sum, term, j) =>
      sum + (words.has(term) ? weights.get(term)! ** 2 / (j + 1) ** 2 : 0), 0) / Math.sqrt(words.size)
    if (similarity > score) {
      score = similarity
      best = intents[i]
    }
  })
  return best
}
