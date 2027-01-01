# Spektra AI · dev-orchestrator

Spektra mengubah dokumen requirement dan desain Figma menjadi spesifikasi, skenario uji, dan daftar tugas. Setiap tugas terhubung ke kutipan sumber agar tim bisa memeriksa alasan di balik usulan teknis dan estimasi.

[Instalasi](#instalasi) · [Cara menggunakan](#cara-menggunakan) · [Mode AI](#dua-mesin-analisis) · [Terminal](#analisis-dari-terminal) · [Skill dan hooks](#skill-hooks-dan-memori)

![Halaman Analisis baru dengan tab dokumen, teks, dan Figma serta delapan pilihan output](docs/screenshots/analisis-baru.png)

## Instalasi

Siapkan Git, Node.js 22.16 atau lebih baru, dan npm. Jalankan perintah berikut di terminal.

```sh
git clone https://github.com/budisusanto911/dev-orchestrator.git
cd dev-orchestrator
npm ci
npm run dev
```

Buka [http://localhost:5173](http://localhost:5173) dan biarkan terminal tetap berjalan. Jika repo sudah ada di komputer Anda, mulai dari `npm ci` di folder proyek.

Untuk mencoba **tanpa kunci API**, pilih **Coba contoh → Pengajuan Cuti → Mulai analisis**. Buka **Task Breakdown** untuk melihat tugas per peran. Untuk mencoba desain Figma bersama dokumen, ikuti panduan berikut.

## Cara menggunakan

Contoh ini memakai dua file di folder [examples](examples). Semua langkah dan tangkapan layar menggunakan **Mode lokal**.

### 1. Masukkan requirement

1. Buka **Analisis baru → Unggah dokumen → pilih file**. Pilih [examples/leave.md](examples/leave.md).
2. Klik **Tinjau teks**. Pastikan empat kebutuhan terbaca, mulai dari melihat kuota cuti hingga menerima notifikasi.

Untuk mencoba data sendiri, unggah satu PDF, DOCX, TXT, atau MD. Anda juga bisa memilih **Tulis teks** dan menempelkan satu kebutuhan per baris.

Jika tim punya aturan teknis, buka **Memori proyek**, pilih atau buat proyek, lalu isi arsitektur, konvensi, integrasi, dan batasan. Klik **Simpan memori**. Saat kembali ke **Analisis baru**, periksa nama proyek di sebelah kiri tombol **Mulai analisis**.

### 2. Lampirkan desain Figma jika tersedia

Buka **Figma → Unggah JSON Figma** dan pilih [examples/figma.json](examples/figma.json). Pastikan baris **Sumber analisis** menampilkan **Figma Portal Cuti + leave.md**. Pratinjau menunjukkan bahwa tombol **Ajukan cuti** di frame `12:34` mengarah ke formulir `12:35`.

![Tab Figma setelah dua frame Portal Cuti digabungkan dengan dokumen leave.md](docs/screenshots/impor-figma.png)

Untuk desain sendiri, tempel tautan file atau frame di tab **Figma**, masukkan token dengan izin `file_content:read` bila diminta, lalu klik **Impor Figma**. Lihat [sumber dan privasi](#sumber-dan-privasi) untuk batas impor dan cara memperoleh token.

### 3. Jalankan analisis dan periksa hasilnya

Biarkan delapan pilihan **Output analisis** tercentang dan klik **Mulai analisis**. Dalam contoh ini, empat pernyataan dan dua frame menghasilkan enam entri. Setiap entri memiliki ID yang sama di semua bagian laporan.

![Spesifikasi fungsional REQ-01 yang menunjukkan aktor, kebutuhan, kriteria penerimaan, dan pertanyaan terbuka](docs/screenshots/spesifikasi.png)

- Di **Spesifikasi Fungsional**, cari `REQ-01`. Klik **Sumber** untuk mencocokkan kutipan dengan dokumen. Buka **Perlu dikonfirmasi** untuk melihat pertanyaan yang perlu dijawab tim.
- Ikuti ID yang sama di **User Flow**, **Spesifikasi Teknis**, **Kebutuhan API**, dan **Dampak Database** untuk meninjau rancangan.
- Bandingkan **Skenario QA** dan **Potensi Risiko** dengan kriteria penerimaan. Periksa apakah alur gagal dan batas akses sudah tercakup.

Di contoh ini, dokumen menyebut **alasan cuti** sebagai salah satu isian. Teks frame `12:35` hanya menunjukkan tanggal mulai, tanggal selesai, dan tombol kirim. Konfirmasikan dengan desainer di mana karyawan mengisi alasan cuti.

### 4. Bagi tugas dan sesuaikan estimasi

1. Buka **Task Breakdown**. Pilih peran seperti **Backend** atau **QA** untuk memeriksa beban kerjanya.
2. Klik **Tetapkan PIC · Edit estimasi** pada tugas. Isi nama penanggung jawab dan perkiraan jam, lalu klik **Terapkan**.
3. Periksa peninjau dan urutan kerja. Pada contoh ini, tugas backend `T1.2` dapat dimulai setelah analis menyelesaikan `T1.1`. Centang tugas yang sudah diverifikasi.

![Rina telah menyelesaikan T1.1 dan Bima sedang ditetapkan sebagai PIC tugas backend T1.2 dengan estimasi empat jam](docs/screenshots/pembagian-tugas.png)

Contoh ini menghasilkan **23 tugas** dengan estimasi awal **77 jam orang**. Angka tersebut menjumlahkan upaya semua peran. Durasi kalender bergantung pada kapasitas tim dan tugas yang bisa berjalan paralel.

### 5. Simpan dan bagikan hasil

Laporan otomatis masuk ke **Riwayat analisis** di browser ini. Klik **Simpan** agar laporan juga muncul di **Tersimpan**. Untuk merevisi masukan, klik **Analisis ulang**, edit teks, lalu jalankan lagi. Laporan sebelumnya tetap tersedia.

Klik **Ekspor** dan pilih format sesuai kebutuhan penerima.

| Format | Kapan digunakan | Isi |
| --- | --- | --- |
| Markdown (`.md`) | Meninjau spesifikasi bersama tim | Bagian yang dipilih sebelum analisis |
| Daftar tugas (`.csv`) | Membagi pekerjaan di spreadsheet | Seluruh tugas, PIC, peninjau, dependensi, jam, status, dan kriteria penerimaan |
| Data lengkap (`.json`) | Mengarsipkan satu analisis | Teks asli, memori proyek saat analisis, semua bagian laporan, PIC, dan progres |

![Dialog Ekspor analisis dengan pilihan Markdown, daftar tugas CSV, dan data lengkap JSON](docs/screenshots/ekspor.png)

Pilihan output mengatur tampilan dan ekspor Markdown. Mesin tetap menghasilkan semua bagian agar tautan antarbagian konsisten. Periksa isi file sebelum membagikannya, terutama teks asli dan konteks proyek dalam JSON.

## Analisis dari terminal

Setelah `npm ci`, jalankan perintah ini dari folder proyek untuk membuat `laporan.md` tanpa membuka browser atau menjalankan server.

```sh
npm run --silent analyze -- examples/leave.md examples/figma.json > laporan.md
```

CLI memakai mode lokal dan menerima TXT, Markdown, serta JSON Figma. Hapus argumen `examples/figma.json` jika hanya ingin menganalisis dokumen. Gunakan browser untuk PDF dan DOCX.

## Sumber dan privasi

- Browser mengekstrak teks dari TXT/MD UTF-8, PDF berbasis teks hingga 200 halaman, dan isi utama DOCX. Batas setiap file 10 MB dan total masukan 45.000 karakter. PDF pindai memerlukan OCR terpisah. Tinjau hasil ekstraksi untuk tabel dan tata letak multikolom.
- Impor Figma menerima tautan file atau frame dan JSON dari [Figma Files atau Nodes](https://developers.figma.com/docs/rest-api/file-endpoints/). Tautan memerlukan [personal access token](https://developers.figma.com/docs/rest-api/personal-access-tokens/) dengan cakupan `file_content:read`. Masukkan di formulir atau atur `FIGMA_TOKEN` di server. Token tidak dimasukkan ke riwayat. Saat mengimpor tautan, server menghubungi API Figma. Gunakan tautan frame untuk desain besar.
- Impor menghimpun nama frame, label teks, nama komponen, dan tujuan interaksi yang terlihat. Ini tidak mencakup pembacaan piksel, komentar, maupun interpretasi seluruh relasi visual. Periksa ulang otorisasi, aturan bisnis, dan status gagal bersama pemilik proses.
- Riwayat tersimpan lokal per browser dan origin. Data tidak disinkronkan antaranggota tim. Gunakan ekspor untuk membagikan pekerjaan dan periksa informasi sensitif sebelum berbagi. Hapus laporan melalui Riwayat. Membersihkan data situs menghapus seluruh workspace lokal.
- Jangan mengekspos server ke internet. Ini alat lokal tanpa autentikasi multiuser. Hindari membuka beberapa tab untuk mengedit workspace yang sama secara bersamaan.

## Dua mesin analisis

**Mode lokal** aktif secara baku. Pencocokan kata berbobot TF-IDF, posisi kata, dan templat aturan menghasilkan draf di browser. Mode ini bekerja tanpa kunci atau unduhan model. Tulis satu kebutuhan per baris, gunakan judul Markdown dan batasi hingga 60 pernyataan. Usulan endpoint, nama entitas, dependensi dan estimasi menggunakan heuristik. Memori lokal disertakan sebagai acuan pemeriksaan. Cek semua hasil sebelum implementasi.

**Mode AI generatif** menggunakan empat panggilan ke satu model. Business Analyst menyusun fitur, aktor bisnis, alur dan kriteria. Arsitek menambahkan kontrak dan data. Tech Lead dan QA menerima hasil kedua tahap tersebut untuk menyusun tugas dan tinjauan risiko secara paralel. Server memeriksa skema, kutipan, urutan nomor, peran peninjau dan dependensi sebelum menyimpan hasil. Satu kegagalan membatalkan pembuatan laporan. Permintaan model yang sudah dikirim dapat tetap menimbulkan biaya.

### Mengaktifkan model AI

1. Jika belum ada file `.env`, buat salinan [.env.example](.env.example) bernama `.env` di folder utama repo.
2. Isi `OPENAI_API_KEY` dan `OPENAI_MODEL` untuk layanan eksternal, atau isi `OPENAI_BASE_URL` dan `OPENAI_MODEL` untuk model lokal yang kompatibel.
3. Hentikan server dengan **Ctrl+C** lalu jalankan kembali `npm run dev`.
4. Buka **Pengaturan → Model AI → Simpan pengaturan**. Pastikan indikator di pojok kanan atas berubah menjadi **Mode AI** sebelum menjalankan analisis.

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

Aplikasi memakai TypeScript, React, Express, dan IndexedDB. Untuk menjalankan hasil build di komputer sendiri, hentikan server pengembangan, jalankan `npm run build`, lalu `npm start`. Kedua server memakai port 5173 secara bawaan. Jika port sudah terpakai, ubah `PORT` di `.env` dan buka alamat yang tercetak di terminal.

Untuk memeriksa tipe, menjalankan tes logika, dan menguji alur di browser, gunakan perintah berikut.

```sh
npm run check
npm run build
npm run test:e2e
```

Playwright menggunakan Chrome lokal di macOS jika tersedia. Bila belum ada browser uji, jalankan `npx playwright install chromium`. Pengujian menggunakan contoh sintetis dan respons simulasi untuk Figma REST serta model AI, tanpa token atau panggilan berbayar.
