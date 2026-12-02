# Game Design Document (GDD)
**Judul Game:** NetCrimp: Lab Teknisi Jaringan  
**Genre:** 2D Procedural Simulation & Visual Novel  
**Target Audiens:** Siswa SMA/SMK (Informatika / TKJ)  
**Platform:** Web Browser (Desktop & Mobile)

---

## 1. Visi & Konsep Permainan
**NetCrimp** menggabungkan daya tarik naratif *Visual Novel* dengan ketelitian simulasi praktik teknik komputer. Pemain berperan sebagai siswa magang di sebuah bengkel layanan jaringan (*NetCrimp Workshop*). Setiap hari, berbagai klien datang membawa permasalahan koneksi jaringan mereka. Pemain harus mendengarkan cerita klien, menganalisis jenis kabel yang dibutuhkan, lalu merakit dan menguji kabel UTP di meja kerja teknisi.

---

## 2. Alur Pengalaman Pemain (*User Flow*)
```text
[Layar Judul] 
      │
      ▼
[Peta Chapter / Pilih Klien]
      │
      ▼
[Adegan Story Novel: Dialog Klien] ──► (Pemain membaca masalah topologi)
      │
      ▼
[Meja Kerja: Pilih Jenis Kabel] ─────► (Straight vs Crossover)
      │
      ▼
[Simulasi Perakitan 4 Langkah]
  1. Kupas Kabel (Stripping)
  2. Urutkan Warna Ujung 1 & 2 (Sorting)
  3. Pasang RJ45 & Tekan Tang (Crimping)
  4. Uji Koneksi (LAN Tester)
      │
      ├──► (Jika Gagal) ──► Diagnosis Pin Salah ──► Perbaiki Susunan
      │
      ▼ (Jika Berhasil)
[Adegan Story Novel: Klien Puas]
      │
      ▼
[Kuis Refleksi Singkat & Skor Bintang (1-3)]
```

---

## 3. Desain Karakter & Naskah Skenario (*Story Novel*)

### 3.1 Daftar Karakter
1. **Bang Raka (Senior Teknisi / Mentor):** Ramah, sabar, mengenakan rompi teknisi. Bertugas memberikan tutorial di Prolog dan memberi petunjuk jika pemain salah menganalisis kebutuhan kabel.
2. **Bu Sari (Admin Tata Usaha Sekolah):** Rapi, sedikit terburu-buru karena urusan administrasi sekolah.
3. **Kevin (Mahasiswa / Gamer):** Santai, ekspresif, suka bermain game LAN bersama temannya.
4. **Pak Hendra (Kepala Lab Komputer):** Tegas namun apresiatif, fokus pada kestabilan jaringan lab sekolah.

### 3.2 Detail Chapter & Naskah Ringkas

#### **Prolog: Hari Pertama Magang (Tutorial)**
* **Karakter:** Bang Raka
* **Alur Dialog:**
  * *Bang Raka (Senyum):* "Selamat datang di NetCrimp! Sebelum pegang orderan klien, kita tes dulu skill dasar kamu."
  * *Bang Raka (Menjelaskan):* "Di dunia jaringan, kabel UTP punya dua standar urutan warna: **T568A** dan **T568B**. Kalau kedua ujungnya sama, namanya kabel **Straight**."
  * *Bang Raka (Semangat):* "Coba rakit satu kabel Straight standar T568B di meja kerja. Tenang, panduannya sudah kakak tempel di meja!"
* **Tujuan Belajar:** Mengenal alat, prosedur 4 tahap pengkabelan, dan urutan T568B.

#### **Chapter 1: Koneksi Ruang Tata Usaha**
* **Klien:** Bu Sari
* **Dialog Pembuka:**
  * *Bu Sari (Bingung):* "Permisi dek, komputer baru di ruang TU belum bisa konek ke jaringan, padahal hari ini harus cetak nilai rapor."
  * *Bu Sari (Menjelaskan):* "Posisinya mau disambungkan dari **PC baru ke Switch utama** di sudut ruangan. Kabel bawaannya kependekan."
  * *Bang Raka (Bisik ke Pemain):* "Ingat kata kuncinya: **PC ke Switch**—dua perangkat yang berbeda jenis. Pilih tipe kabel yang tepat ya!"
* **Solusi Teknis:** Kabel **Straight-Through** (`T568B` – `T568B`). Kartu referensi T568B ditampilkan langsung.
* **Dialog Penutup:**
  * *Bu Sari (Senang):* "Alhamdulillah, komputernya langsung terhubung ke server! Terima kasih banyak dek, sangat membantu."

#### **Chapter 2: Mabar Tanpa Lag**
* **Klien:** Kevin
* **Dialog Pembuka:**
  * *Kevin (Panik):* "Bro, tolongin dong! Gue mau mindahin file project video dan game 50GB dari **laptop gue langsung ke PC temen gue**."
  * *Kevin (Menjelaskan):* "Di kosan lagi nggak ada router ataupun switch. Katanya bisa colok langsung antar komputer pakai kabel LAN ya?"
  * *Bang Raka (Bisik ke Pemain):* "Menghubungkan **Laptop ke PC** artinya dua perangkat sejenis. Jangan sampai tertukar ujung A dan ujung B-nya!"
* **Solusi Teknis:** Kabel **Crossover** (`T568A` – `T568B`). Kartu referensi disembunyikan dalam tombol *Hint*.
* **Dialog Penutup:**
  * *Kevin (Senang):* "Gokil, kecepatan transfernya ngebut banget! Makasih banyak bro!"

#### **Chapter 3: Darurat Lab Komputer**
* **Klien:** Pak Hendra
* **Dialog Pembuka:**
  * *Pak Hendra (Serius):* "Selamat siang. Koneksi antar **Switch lantai 1 dan Switch lantai 2** di lab komputer tiba-tiba mati total."
  * *Pak Hendra (Menjelaskan):* "Kemarin sempat ada yang mengganti kabel penghubungnya, tapi sepertinya salah standar urutan warna sehingga tidak terdeteksi."
* **Solusi Teknis:** Menganalisis koneksi **Switch ke Switch** (perangkat sejenis) $\rightarrow$ Merakit ulang kabel **Crossover** (`T568A` – `T568B`) tanpa bantuan kartu referensi otomatis.
* **Dialog Penutup:**
  * *Pak Hendra (Senang):* "Lampu indikator switch langsung hijau semua! Kerja yang sangat teliti, kamu sudah siap jadi teknisi andal."

---

## 4. Desain Antarmuka (UI/UX Layout)

### 4.1 Layar Story Novel (*Narrative Screen*)
* **Latar Belakang:** Ilustrasi 2D interior bengkel jaringan (*NetCrimp Workshop*) bernuansa hangat dan bersih.
* **Area Karakter (Tengah-Bawah):** Potret setengah badan karakter klien/mentor berukuran besar dengan transisi halus saat ekspresi berubah.
* **Kotak Dialog (Bawah, Lebar 90%):** Panel semi-transparan gelap dengan tag nama pembicara di sudut kiri atas, teks dialog kontras tinggi, dan tombol `[Lanjut ▸]` serta `[Lewati]`.

### 4.2 Layar Meja Kerja (*Workbench Screen*)
* **Header Bar (Atas):**
  * Nama Chapter & Tombol `[📋 Catatan Klien]` (membuka kembali ringkasan masalah klien).
  * Tombol `[📖 Buku Saku]` (membuka diagram T568A & T568B).
  * Tombol `[🔊 Audio]` & `[⟲ Ulangi Tahap]`.
* **Area Kerja Utama (Tengah):**
  * Visual kabel UTP berukuran besar dari sudut pandang atas (*top-down*).
  * 8 helai kabel berwarna cerah dengan tekstur strip putih yang tegas serta label kode (`PO`, `O`, `PH`, `B`, `PB`, `H`, `PC`, `C`) untuk memudahkan identifikasi.
  * Konektor RJ45 transparan di sisi kanan/atas yang memperlihatkan jalur tembaga Pin 1–8.
* **Panel Alat (Kanan/Bawah):**
  * Ikon alat interaktif yang menyala sesuai giliran tahap: *Cable Stripper* $\rightarrow$ *Slot Pengurut Warna* $\rightarrow$ *Tang Crimping* $\rightarrow$ *LAN Tester*.

---

## 5. Sistem Skor & Umpan Balik
* **Bintang 1:** Berhasil menyelesaikan perakitan kabel hingga lulus uji *LAN Tester*.
* **Bintang 2:** Berhasil menyelesaikan perakitan dengan maksimal 1 kali kesalahan pengujian *LAN Tester* dan menjawab benar kuis refleksi.
* **Bintang 3:** Berhasil memilih jenis kabel dengan tepat di percobaan pertama, lulus uji *LAN Tester* tanpa kesalahan susunan warna, tidak menggunakan *Hint* berlebihan, dan menjawab benar kuis refleksi.