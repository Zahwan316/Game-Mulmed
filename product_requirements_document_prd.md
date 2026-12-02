# Product Requirements Document (PRD)
**Nama Produk:** NetCrimp: Lab Teknisi Jaringan  
**Versi Dokumen:** 2.0 (Integrasi Story Novel / Narrative Simulation)  
**Target Platform:** Web (HTML5 / Desktop & Mobile Browser)  
**Model Pengembangan Instruksional:** Lee & Owens (2004)  
**Mata Pelajaran / Materi:** Informatika — Jaringan Komputer (Pengkabelan UTP Straight-Through & Crossover)

---

## 1. Latar Belakang & Tujuan Produk
### 1.1 Masalah Pembelajaran
1. Siswa kesulitan menghafal dan membedakan urutan warna kabel standar **T568A** dan **T568B** (*Straight-Through* vs *Crossover*).
2. Siswa sering bingung menentukan jenis kabel yang tepat saat dihadapkan pada studi kasus perangkat jaringan nyata.
3. Keterbatasan perangkat praktik fisik (tang *crimping*, konektor RJ45, kabel UTP, *LAN Tester*) dan waktu pembelajaran di kelas membatasi kesempatan praktik mandiri.

### 1.2 Tujuan Produk
Menyediakan **Multimedia Pembelajaran Interaktif Berbasis Game Edukasi Simulasi 2D dengan Elemen Story Novel**. Pemain berperan sebagai teknisi magang yang berinteraksi dengan mentor dan klien melalui narasi visual novel singkat, menganalisis masalah jaringan mereka, lalu merakit dan menguji kabel UTP secara virtual dengan umpan balik langsung (*immediate feedback*).

---

## 2. Target Pengguna
* **Pengguna Utama (Siswa):** Pelajar tingkat SMA/SMK pada mata pelajaran Informatika atau Teknik Komputer dan Jaringan (TKJ).
* **Pengguna Sekunder (Guru):** Pengajar yang membutuhkan media simulasi praktikum berbasis studi kasus sebelum siswa menggunakan alat fisik.

---

## 3. Ruang Lingkup & Fitur Utama (Functional Requirements)

### 3.1 Sistem Story Novel & Narasi Klien
* **FR-01 Adegan Dialog (*Visual Novel Scene*):** Setiap *chapter* dibuka dengan percakapan interaktif antara pemain, mentor (**Bang Raka**), dan klien yang membawa permasalahan jaringan nyata.
* **FR-02 Ekspresi & Potret Karakter:** Menampilkan potret karakter 2D dengan minimal 2 ekspresi dasar (*Bingung/Panik* saat melapor masalah, dan *Senang/Puas* saat masalah teratasi).
* **FR-03 Kontrol Narasi & Catatan Misi:** Dilengkapi efek teks mengetik (*typewriter*), tombol *Lanjut/Skip*, serta fitur **Catatan Klien (*Client Memo*)** yang dapat dibuka kapan saja di meja kerja agar pemain tidak lupa detail perangkat yang harus dihubungkan.
* **FR-04 Analisis Mandiri dari Cerita:** Klien tidak langsung menyebutkan nama jenis kabel (*Straight*/*Cross*), melainkan menyebutkan perangkatnya (misal: *"PC ke Switch"* atau *"Laptop ke PC"*). Pemain wajib menyimpulkan sendiri jenis kabel yang dibutuhkan.

### 3.2 Modul Tutorial (Prolog — Mode Akademi)
* **FR-05 Bimbingan Mentor:** Dipandu oleh karakter **Bang Raka** untuk mengenal komponen (UTP, RJ45, *stripper*, tang *crimping*, *LAN Tester*) serta standar warna T568A dan T568B.
* **FR-06 Kontrol Pemutaran:** Pengguna dapat mengulang penjelasan atau langkah tutorial kapan saja (*self-paced*).

### 3.3 Gameplay Simulasi Pengkabelan (Core Mechanics)
* **FR-07 Tahap 1 — Pengupasan (*Stripping*):** Interaksi klik-dan-geser alat pengupas pada ujung kabel UTP untuk memunculkan 8 helai inti kabel.
* **FR-08 Tahap 2 — Pengurutan Warna (*Sorting*):** Mekanik *drag-and-drop* dan *tap-to-swap* pada 8 slot pin (Pin 1–8) untuk Ujung A dan Ujung B.
* **FR-09 Tahap 3 — Pemasangan RJ45 & Crimping:** Memasukkan kabel yang sudah urut ke konektor RJ45 transparan, dilanjutkan aksi menekan tang *crimping*.
* **FR-10 Tahap 4 — Pengujian (*LAN Tester Virtual*):**
  * Simulasi lampu indikator LED Pin 1–8 pada unit *Master* dan *Remote*.
  * Jika benar: Lampu menyala sesuai pola standar (*Straight* atau *Cross*), memicu dialog penutup klien yang senang.
  * Jika salah: Lampu pada pin yang tertukar/putus menampilkan pola acak disertai pesan diagnosis otomatis.

### 3.4 Struktur Chapter & Progresi Cerita
* **FR-11 Prolog (Hari Pertama Magang — Bang Raka):** Tutorial dasar merakit 1x kabel *Straight-Through* (T568B) dengan panduan visual penuh.
* **FR-12 Chapter 1 (Kabel Admin TU — Bu Sari):** Kasus menghubungkan **PC baru ke Switch utama** (*Straight-Through*). Kartu referensi T568B tersedia di meja kerja.
* **FR-13 Chapter 2 (Transfer File Cepat — Kevin):** Kasus menghubungkan **Laptop langsung ke PC tanpa router** (*Crossover*). Kartu referensi disembunyikan di balik tombol *Hint*.
* **FR-14 Chapter 3 (Darurat Lab Komputer — Pak Hendra):** Kasus **Switch ke Switch** yang terputus akibat salah pemasangan kabel oleh teknisi sebelumnya (*Troubleshooting* & perakitan ulang *Crossover*).

### 3.5 Sistem Evaluasi & Bantuan
* **FR-15 Buku Saku Digital (*Pocket Guide*):** Diagram standar warna T568A/T568B dan aturan koneksi perangkat yang dapat diakses selama bermain.
* **FR-16 Evaluasi & Kuis Refleksi:** Setelah kabel berhasil diuji dan klien puas, muncul 1 pertanyaan konseptual singkat terkait kasus tersebut sebelum menampilkan skor akhir (1–3 Bintang).

---

## 4. Kebutuhan Non-Fungsional (Non-Functional Requirements)
* **NFR-01 Performa & Kompatibilitas:** Berjalan lancar pada browser modern (Chrome, Edge, Firefox, Safari) di desktop (1280x720+) maupun layar sentuh tablet/ponsel.
* **NFR-02 Kejelasan Visual & Aksesibilitas:** Garis strip putih pada kabel warna campuran harus kontras, dilengkapi label nama warna saat di-*hover*/diklik.
* **NFR-03 Umpan Balik Audio:** Efek suara (*SFX*) klik dialog, mengupas kabel, *crimping*, dan bunyi *beep* *LAN Tester*, dilengkapi tombol *Mute/Unmute*.

---

## 5. Spesifikasi Logika Warna Kabel (Referensi Teknis)
| Pin | Standar T568A | Standar T568B |
| :--- | :--- | :--- |
| **1** | Putih - Hijau | Putih - Oranye |
| **2** | Hijau | Oranye |
| **3** | Putih - Oranye | Putih - Hijau |
| **4** | Biru | Biru |
| **5** | Putih - Biru | Putih - Biru |
| **6** | Oranye | Hijau |
| **7** | Putih - Cokelat | Putih - Cokelat |
| **8** | Cokelat | Cokelat |

* **Straight-Through (Perangkat Berbeda, misal PC $\leftrightarrow$ Switch):** Ujung 1 = `T568B`, Ujung 2 = `T568B` (atau keduanya `T568A`).
* **Crossover (Perangkat Sejenis, misal PC $\leftrightarrow$ PC, Switch $\leftrightarrow$ Switch):** Ujung 1 = `T568A`, Ujung 2 = `T568B` (atau sebaliknya).