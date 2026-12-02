# AGENTS.md — Panduan Pengembangan NetCrimp: Lab Teknisi Jaringan (v2.0)

Dokumen ini berisi konteks proyek, arsitektur teknis, aturan domain jaringan, serta spesifikasi sistem *Story Novel* bagi AI coding agent dalam membangun game edukasi simulasi pengkabelan UTP **NetCrimp**.

## 1. Ringkasan Proyek & Tujuan
* **Nama Proyek:** NetCrimp: Lab Teknisi Jaringan
* **Genre:** *2D Procedural Simulation + Visual Novel Narrative* berbasis Web.
* **Tujuan Pedagogis:** Melatih siswa menganalisis kebutuhan kabel jaringan dari studi kasus klien, memahami prosedur perakitan kabel UTP (*Straight-Through* & *Crossover*), serta menguasai urutan warna T568A dan T568B.

## 2. Rekomendasi Tech Stack
* **Frontend:** HTML5, CSS3 (Tailwind CSS atau CSS Grid/Flexbox), JavaScript (ES6+) / TypeScript, atau React.
* **Visual & Rendering:**
  * *Story Layer:* DOM/CSS Overlay dengan potret karakter SVG/PNG transparan dan kotak dialog *typewriter*.
  * *Workbench Layer:* SVG / HTML5 Canvas untuk simulasi kabel UTP, konektor RJ45, tang *crimping*, dan *LAN Tester*.
* **Audio:** Web Audio API (sintesis efek suara *typewriter blip*, *strip*, *crimp*, dan *LAN tester beep* tanpa file audio eksternal berat).
* **Penyimpanan Progres:** `localStorage` untuk menyimpan *chapter* yang terbuka, perolehan bintang, dan status baca dialog.

## 3. Struktur Data Story Novel & Chapter
Simpan skenario narasi dalam struktur data terpisah (misal `chaptersData.js`) agar mudah dikembangkan tanpa mengubah logika inti simulasi:

```javascript
const CHAPTER_SCHEMA = {
  id: 'chapter_1',
  title: 'Chapter 1: Kabel Admin TU',
  clientName: 'Bu Sari',
  clientRole: 'Staf Tata Usaha Sekolah',
  expectedCableType: 'STRAIGHT', // 'STRAIGHT' | 'CROSSOVER'
  showReferenceCard: true,
  clientMemo: 'Hubungkan PC baru di ruang TU ke Switch utama.',
  introDialogues: [
    { speaker: 'Bu Sari', emotion: 'worried', text: 'Permisi dek, komputer baru di ruang TU belum bisa konek ke jaringan...' },
    { speaker: 'Bu Sari', emotion: 'neutral', text: 'Bisa tolong buatkan kabel dari PC baru itu ke Switch utama?' }
  ],
  outroDialogues: [
    { speaker: 'Bu Sari', emotion: 'happy', text: 'Wah, internetnya langsung nyala! Terima kasih banyak ya!' }
  ],
  reflectionQuiz: {
    question: 'Mengapa koneksi antara PC dan Switch menggunakan kabel tipe Straight-Through?',
    options: [
      'Karena menghubungkan dua perangkat yang berbeda jenis',
      'Karena menghubungkan dua perangkat yang sama persis',
      'Karena jarak kabel lebih dari 100 meter'
    ],
    correctIndex: 0
  }
};
```

## 4. Aturan Domain & Logika Bisnis (CRITICAL)
Agent **wajib** mematuhi standar pengkabelan TIA/EIA-568 berikut secara akurat:

### 4.1 Konstanta Warna & Standar Pin
```javascript
const WIRE_COLORS = {
  WG: { id: 'WG', name: 'Putih-Hijau',  primary: '#FFFFFF', stripe: '#22C55E' },
  G:  { id: 'G',  name: 'Hijau',        primary: '#22C55E', stripe: null },
  WO: { id: 'WO', name: 'Putih-Oranye', primary: '#FFFFFF', stripe: '#F97316' },
  B:  { id: 'B',  name: 'Biru',         primary: '#2563EB', stripe: null },
  WB: { id: 'WB', name: 'Putih-Biru',   primary: '#FFFFFF', stripe: '#2563EB' },
  O:  { id: 'O',  name: 'Oranye',       primary: '#F97316', stripe: null },
  WC: { id: 'WC', name: 'Putih-Cokelat',primary: '#FFFFFF', stripe: '#78350F' },
  C:  { id: 'C',  name: 'Cokelat',      primary: '#78350F', stripe: null }
};

const STANDARDS = {
  T568A: ['WG', 'G', 'WO', 'B', 'WB', 'O', 'WC', 'C'],
  T568B: ['WO', 'O', 'WG', 'B', 'WB', 'G', 'WC', 'C']
};
```

### 4.2 Validasi Tipe & Susunan Kabel
* **Validasi Tipe Misi:** Sebelum merakit, pemain memilih `STRAIGHT` atau `CROSSOVER` berdasarkan dialog klien. Jika salah memilih tipe di awal, tampilkan petunjuk dari mentor (**Bang Raka**) agar pemain mengecek kembali catatan klien.
* **Validasi Susunan Pin:**
  * `STRAIGHT`: `(endA === T568B && endB === T568B)` ATAU `(endA === T568A && endB === T568A)`.
  * `CROSSOVER`: `(endA === T568A && endB === T568B)` ATAU `(endA === T568B && endB === T568A)`.
* **Simulasi LAN Tester:** Iterasi Pin 1–8 (`index 0..7`). Nyalakan LED *Master* ke-`i` dan LED *Remote* pada indeks posisi warna yang cocok di `endB`. Jika gagal, tampilkan pesan diagnostik spesifik pin yang tertukar.

## 5. State Machine Permainan
Setiap *chapter* harus mengalir melalui urutan state berikut:
1. `STORY_INTRO`: Menampilkan latar bengkel dan dialog pembuka klien (*Visual Novel*).
2. `CABLE_TYPE_SELECTION`: Pemain menentukan apakah kasus klien membutuhkan kabel *Straight* atau *Cross*.
3. `STRIPPING`: Mengupas kulit luar kabel UTP.
4. `SORTING_END_A` $\rightarrow$ `CRIMPING_END_A`: Mengurutkan warna dan *crimping* Ujung 1.
5. `SORTING_END_B` $\rightarrow$ `CRIMPING_END_B`: Mengurutkan warna dan *crimping* Ujung 2.
6. `TESTING`: Animasi pengecekan LED 1–8 pada *LAN Tester*.
7. `STORY_OUTRO`: Dialog penutup klien (ekspresi senang setelah berhasil).
8. `QUIZ_AND_RESULT`: 1 soal refleksi konsep dan layar perolehan bintang (1–3).

## 6. Pedoman UI/UX & Kualitas Kode
1. **Aksesibilitas:** Kabel warna campuran wajib menampilkan garis strip yang jelas serta label singkatan/nama warna saat di-*hover* atau disentuh.
2. **Kontrol Ganda:** Mekanik pengurutan kabel wajib mendukung *tap-to-swap* (klik dua kabel untuk bertukar posisi) selain *drag-and-drop* demi kenyamanan pengguna perangkat layar sentuh.
3. **Client Memo Selalu Tersedia:** Selama berada di meja kerja (`STRIPPING` hingga `TESTING`), sediakan tombol ikon catatan kecil untuk melihat ulang ringkasan permintaan klien.
4. **Bahasa:** Seluruh antarmuka, dialog karakter, dan pesan umpan balik menggunakan **Bahasa Indonesia** yang natural dan edukatif.