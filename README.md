# Spektra AI

Dari requirement dan desain Figma ke rencana kerja yang bisa ditinjau oleh analis, desainer, developer, dan QA. Satu aplikasi TypeScript menggunakan React, Express, dan penyimpanan IndexedDB di browser.

## Mulai

Gunakan Node.js 22.16+ dan npm. Di direktori proyek, jalankan perintah berikut.

```sh
npm ci
npm run dev
```

Buka [localhost port 5173](http://localhost:5173). Untuk menjalankan hasil build gunakan `npm run build` lalu `npm start`. Keduanya menggunakan port yang sama secara default. Server hanya menerima koneksi loopback. Ubah `PORT` di `.env` jika diperlukan.

### Coba satu alur lengkap

1. Pilih **Memori proyek**. Klik nama proyek untuk membuat proyek lain. Isi konteks teknis, konvensi, integrasi dan batasan. Simpan.
2. Buka **Analisis baru**. Pilih template **Pengajuan Cuti** atau unggah [leave.md](examples/leave.md).
3. Buka **Figma → Unggah JSON Figma** dan pilih [figma.json](examples/figma.json). Dua frame ditambahkan pada konteks dokumen. Tinjau teks sebelum melanjutkan.
4. Pilih output lalu **Mulai analisis**. Kutipan dan nomor REQ menghubungkan spesifikasi fungsional, spesifikasi teknis, user flow, kebutuhan API, dampak database, task breakdown, skenario QA dan risiko.
5. Di **Task Breakdown**, pilih peran untuk melihat beban kerja. Buka **Tetapkan PIC · Edit estimasi**, isi nama dan jam, klik **Terapkan**, lalu tandai pekerjaan selesai setelah diverifikasi. Estimasi total adalah jam orang, tanpa memperhitungkan jadwal paralel.
6. Hasil otomatis masuk ke **Riwayat analisis**. Klik **Simpan** untuk menandai hasil. **Analisis ulang** membuat draf baru dengan memori proyek terkini. Laporan lama tetap ada.
7. **Ekspor** menyediakan Markdown untuk bagian terpilih, CSV seluruh tugas untuk spreadsheet, serta JSON lengkap berisi teks sumber, snapshot memori proyek, analisis, PIC, dan progres. Pemilihan output mengatur tampilan dan Markdown. Mesin tetap membuat semua bagian agar tautan antarbagian konsisten.

Untuk draf lokal dari terminal, jalankan perintah berikut. CLI menerima TXT, Markdown, dan respons JSON Figma. Gunakan antarmuka browser untuk PDF atau DOCX.

```sh
npm run --silent analyze -- examples/leave.md examples/figma.json > laporan.md
```

## Sumber dan privasi

- Browser mengekstrak teks dari TXT/MD UTF-8, PDF berbasis teks hingga 200 halaman, dan isi utama DOCX. Batas setiap file 10 MB dan total masukan 45.000 karakter. PDF pindai memerlukan OCR terpisah. Tinjau hasil ekstraksi untuk tabel dan tata letak multikolom.
- Impor Figma menerima tautan file atau frame dan JSON dari [Figma Files atau Nodes](https://developers.figma.com/docs/rest-api/file-endpoints/). Tautan memerlukan [personal access token](https://developers.figma.com/docs/rest-api/personal-access-tokens/) dengan cakupan `file_content:read`. Masukkan di formulir atau atur `FIGMA_TOKEN` di server. Token tidak dimasukkan ke riwayat. Saat mengimpor tautan, server menghubungi API Figma. Gunakan tautan frame untuk desain besar.
- Impor menghimpun nama frame, label teks, nama komponen, dan tujuan interaksi yang terlihat. Ini tidak mencakup pembacaan piksel, komentar, maupun interpretasi seluruh relasi visual. Periksa ulang otorisasi, aturan bisnis, dan status gagal bersama pemilik proses.
- Riwayat tersimpan lokal per browser dan origin. Data tidak disinkronkan antaranggota tim. Gunakan ekspor untuk membagikan pekerjaan dan periksa informasi sensitif sebelum berbagi. Hapus laporan melalui Riwayat. Membersihkan data situs menghapus seluruh workspace lokal.
- Jangan mengekspos server ke internet. Ini alat lokal tanpa autentikasi multiuser. Hindari membuka beberapa tab untuk mengedit workspace yang sama secara bersamaan.

## Dua mesin analisis

**Mode lokal** aktif secara baku. Pencocokan kata berbobot TF-IDF, posisi kata, dan templat aturan menghasilkan draf di browser. Mode ini bekerja tanpa kunci atau unduhan model. Tulis satu kebutuhan per baris, gunakan judul Markdown dan batasi hingga 60 pernyataan. Usulan endpoint, nama entitas, dependensi dan estimasi menggunakan heuristik. Memori lokal disertakan sebagai acuan pemeriksaan. Cek semua hasil sebelum implementasi.

**Mode AI generatif** menggunakan empat panggilan ke satu model. Business Analyst menyusun fitur, aktor bisnis, alur dan kriteria. Arsitek menambahkan kontrak dan data. Tech Lead dan QA menerima hasil kedua tahap tersebut untuk menyusun tugas dan tinjauan risiko secara paralel. Server memeriksa skema, kutipan, urutan nomor, peran peninjau dan dependensi sebelum menyimpan hasil. Satu kegagalan membatalkan pembuatan laporan. Permintaan model yang sudah dikirim dapat tetap menimbulkan biaya.

Untuk mengaktifkan integrasi, salin [.env.example](.env.example) sebagai `.env` jika belum ada. Konfigurasikan server lalu mulai ulang dan pilih mesin melalui **Pengaturan**.

| Variabel | Fungsi |
| --- | --- |
| `OPENAI_API_KEY` | Kunci API server untuk model eksternal. |
| `OPENAI_MODEL` | Nama model yang mendukung [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=chat). Nilai awal `gpt-4.1-mini`. |
| `OPENAI_BASE_URL` | URL dasar yang menyediakan `/chat/completions` dan JSON Schema ketat. Default `https://api.openai.com/v1`. Untuk penyedia di loopback tentukan URL lokal dan model terpasang. Kunci opsional di loopback. |
| `FIGMA_TOKEN` | Opsional untuk mengimpor tautan tanpa mengetik token di formulir. |

Mode AI mengirim teks dan konteks proyek ke server serta penyedia yang dipilih. File asli tidak dikirim. Jangan menaruh kredensial di memori proyek, kode frontend, atau berkas contoh.

## Skill, hooks, dan memori

- Aturan bersama ada di [AGENTS.md](AGENTS.md), dirujuk oleh [CLAUDE.md](CLAUDE.md), [GEMINI.md](GEMINI.md) dan [CODEX.md](CODEX.md).
- Skill [requirement-analyst](.agents/skills/requirement-analyst/SKILL.md) tersedia dalam repo. Contoh permintaan untuk Codex adalah `Gunakan $requirement-analyst untuk memeriksa examples/leave.md dan examples/figma.json. Tunjukkan kebutuhan yang belum didukung desain.`
- Hook awal sesi di [.codex/hooks.json](.codex/hooks.json), [.claude/settings.json](.claude/settings.json), dan [.gemini/settings.json](.gemini/settings.json) menjalankan [session-start.mjs](hooks/session-start.mjs). Gunakan root repo dan tinjau konfigurasi kepercayaan hook di klien yang dipakai. Referensi [Codex](https://developers.openai.com/codex/hooks), [Claude Code](https://code.claude.com/docs/en/hooks) dan [Gemini CLI](https://geminicli.com/docs/hooks/reference/).
- `npm run memory` menampilkan konteks di [memories](memories). Memori Markdown mengatur pengembangan repo. Data proyek dari browser tetap di IndexedDB dan tidak masuk ke konteks agen secara otomatis.
- Di klon baru, periksa pengaturan hook Git yang sudah ada sebelum menjalankan `npm run hooks:install`. Perintah ini mengatur `core.hooksPath` repo ke `hooks`. [pre-commit](hooks/pre-commit) memeriksa file environment di staging, keterbacaan memori, TypeScript dan tes logika.

## Verifikasi

```sh
npm run check
npm run build
npm run test:e2e
```

Playwright menggunakan Chrome lokal di macOS jika tersedia. Bila belum ada browser uji, jalankan `npx playwright install chromium`. Pengujian menggunakan contoh sintetis dan respons simulasi untuk Figma REST serta model AI, tanpa token atau panggilan berbayar.

# dev-orchestrator
