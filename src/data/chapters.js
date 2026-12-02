export const CHARACTERS = {
  raka: { id: "raka", name: "Bang Raka", role: "Senior teknisi dan mentor" },
  sari: { id: "sari", name: "Bu Sari", role: "Staf Tata Usaha Sekolah" },
  kevin: { id: "kevin", name: "Kevin", role: "Mahasiswa dan gamer" },
  hendra: { id: "hendra", name: "Pak Hendra", role: "Kepala Lab Komputer" },
  char1: { id: "abil", name: "Mas Abil", role: "Sesepuh teknisi dan mentor"},
};

export const CHAPTERS = [
  {
    id: "prolog",
    order: 0,
    code: "PROLOG",
    title: "Hari Pertama Magang",
    clientId: CHARACTERS.char1.id,
    expectedCableType: "STRAIGHT",
    showReferenceCard: true,
    tutorial: true,
    relation: "Ujung A ke Ujung B",
    clientMemo:
      "Latihan dasar dari Bang " + CHARACTERS.char1.name + ". Rakit satu kabel Straight-through standar T568B. Panduan urutan warna sudah tersedia di meja kerja.",
    introDialogues: [
      {
        speakerId: CHARACTERS.char1.id,
        emotion: "smile",
        text: "Selamat datang di NetCrimp. Sebelum pegang orderan klien, kita tes dulu skill dasar kamu.",
      },
      {
        speakerId: CHARACTERS.char1.id,
        emotion: "neutral",
        text: "Kabel UTP punya dua standar urutan warna, yaitu T568A dan T568B. Kalau kedua ujungnya memakai standar yang sama, kabel itu disebut Straight-through.",
      },
      {
        speakerId: CHARACTERS.char1.id,
        emotion: "smile",
        text: "Coba rakit satu kabel Straight standar T568B di meja kerja. Panduannya sudah kakak tempel di meja.",
      },
      {
        speakerId: CHARACTERS.char1.id,
        emotion: "neutral",
        text: "Alurnya sederhana: kupas jaket kabel, urutkan delapan kabel, pasang RJ45, lalu crimp kedua ujung. Setelah itu uji dengan LAN tester.",
      },
    ],
    outroDialogues: [
      {
        speakerId: CHARACTERS.char1.id,
        emotion: "happy",
        text: "Nah, begitu caranya. Lampu tester menyala urut dari pin 1 sampai 8. Kamu siap menerima klien pertama.",
      },
    ],
    hint: "Untuk latihan ini, pilih Straight-through. Kedua ujung memakai urutan T568B yang sama.",
    reflectionQuiz: {
      question: "Pada kabel Straight-through, bagaimana susunan kedua ujungnya?",
      options: [
        "Kedua ujung memakai standar urutan warna yang sama",
        "Kedua ujung selalu memakai standar yang berbeda",
        "Hanya ujung A yang perlu diurutkan",
      ],
      correctIndex: 0,
      explanation:
        "Kabel Straight-through memakai standar yang sama di kedua ujung, misalnya T568B ke T568B.",
    },
  },
  {
    id: "chapter-1",
    order: 1,
    code: "KASUS 01",
    title: "Koneksi Ruang Tata Usaha",
    clientId: "sari",
    expectedCableType: "STRAIGHT",
    showReferenceCard: true,
    tutorial: false,
    relation: "PC baru ke switch utama",
    clientMemo:
      "Hubungkan PC baru di ruang Tata Usaha ke switch utama di sudut ruangan. Kabel bawaan terlalu pendek, jadi perlu kabel baru.",
    introDialogues: [
      {
        speakerId: "sari",
        emotion: "worried",
        text: "Permisi dek, komputer baru di ruang TU belum bisa konek ke jaringan. Padahal hari ini harus cetak nilai rapor.",
      },
      {
        speakerId: "sari",
        emotion: "neutral",
        text: "Posisinya mau disambungkan dari PC baru ke switch utama di sudut ruangan. Kabel bawaannya kependekan.",
      },
      {
        speakerId: CHARACTERS.char1.id,
        emotion: "smile",
        text: "Ingat kata kuncinya: PC ke switch berarti dua perangkat yang berbeda jenis. Pilih tipe kabel yang tepat ya.",
      },
    ],
    outroDialogues: [
      {
        speakerId: "sari",
        emotion: "happy",
        text: "Alhamdulillah, komputernya langsung terhubung ke server. Terima kasih banyak dek, sangat membantu.",
      },
      {
        speakerId: CHARACTERS.char1.id,
        emotion: "smile",
        text: "Kerja bagus. Perangkat berbeda jenis memang memakai kabel Straight-through.",
      },
    ],
    hint: "PC dan switch adalah perangkat berbeda jenis, jadi pakai Straight-through. Susunan T568B di kedua ujung.",
    reflectionQuiz: {
      question: "Mengapa koneksi antara PC dan switch menggunakan kabel Straight-through?",
      options: [
        "Karena menghubungkan dua perangkat yang berbeda jenis",
        "Karena menghubungkan dua perangkat yang sama persis",
        "Karena jarak kabel lebih dari 100 meter",
      ],
      correctIndex: 0,
      explanation:
        "PC dan switch adalah perangkat berbeda jenis. Kabel Straight-through meneruskan pin yang sama di kedua ujung.",
    },
  },
  {
    id: "chapter-2",
    order: 2,
    code: "KASUS 02",
    title: "Mabar Tanpa Lag",
    clientId: "kevin",
    expectedCableType: "CROSSOVER",
    showReferenceCard: false,
    tutorial: false,
    relation: "Laptop langsung ke PC",
    clientMemo:
      "Pindahkan file project video dan game berukuran besar dari laptop Kevin ke PC temannya. Tidak ada router atau switch di lokasi.",
    introDialogues: [
      {
        speakerId: "kevin",
        emotion: "worried",
        text: "Bro, tolongin dong. Gue mau mindahin file project video dan game dari laptop gue langsung ke PC temen gue.",
      },
      {
        speakerId: "kevin",
        emotion: "neutral",
        text: "Di kosan lagi nggak ada router atau switch. Katanya bisa colok langsung antar komputer pakai kabel LAN ya?",
      },
      {
        speakerId: CHARACTERS.char1.id,
        emotion: "neutral",
        text: "Menghubungkan laptop ke PC artinya dua perangkat sejenis. Jangan sampai tertukar ujung A dan ujung B-nya.",
      },
    ],
    outroDialogues: [
      {
        speakerId: "kevin",
        emotion: "happy",
        text: "Gokil, kecepatan transfernya ngebut banget. Makasih banyak bro.",
      },
      {
        speakerId: CHARACTERS.char1.id,
        emotion: "smile",
        text: "Crossover bekerja karena pasangan pin kirim dan terima disilang. Simpan catatan itu, nanti sering dipakai.",
      },
    ],
    hint: "Laptop dan PC sama-sama perangkat sejenis. Pakai Crossover: ujung A T568A dan ujung B T568B.",
    reflectionQuiz: {
      question: "Mengapa laptop ke PC memerlukan kabel Crossover?",
      options: [
        "Karena pasangan pin kirim dan terima pada perangkat sejenis harus disilang",
        "Karena laptop tidak memiliki port jaringan",
        "Karena kabel Crossover selalu lebih cepat",
      ],
      correctIndex: 0,
      explanation:
        "Pada perangkat sejenis, pin transmisi di satu sisi harus bertemu pin penerima di sisi lain. Karena itu pasangan pin disilang.",
    },
  },
  {
    id: "chapter-3",
    order: 3,
    code: "KASUS 03",
    title: "Darurat Lab Komputer",
    clientId: "hendra",
    expectedCableType: "CROSSOVER",
    showReferenceCard: false,
    tutorial: false,
    relation: "Switch lantai 1 ke switch lantai 2",
    clientMemo:
      "Koneksi antar switch di lab komputer terputus. Kabel penghubung pernah diganti, tetapi urutan warnanya diduga salah.",
    introDialogues: [
      {
        speakerId: "hendra",
        emotion: "serious",
        text: "Selamat siang. Koneksi antar switch lantai 1 dan switch lantai 2 di lab komputer tiba-tiba mati total.",
      },
      {
        speakerId: "hendra",
        emotion: "neutral",
        text: "Kemarin sempat ada yang mengganti kabel penghubungnya, tapi sepertinya salah standar urutan warna sehingga tidak terdeteksi.",
      },
      {
        speakerId: CHARACTERS.char1.id,
        emotion: "neutral",
        text: "Switch ke switch termasuk perangkat sejenis. Periksa buku saku, lalu rakit ulang kabel yang tepat tanpa kartu referensi otomatis.",
      },
    ],
    outroDialogues: [
      {
        speakerId: "hendra",
        emotion: "happy",
        text: "Lampu indikator switch langsung hijau semua. Kerja yang sangat teliti, kamu sudah siap jadi teknisi andal.",
      },
      {
        speakerId: CHARACTERS.char1.id,
        emotion: "smile",
        text: "Kasus darurat selesai. Ingat, ketelitian urutan pin lebih penting daripada cepat-cepat menekan tang crimping.",
      },
    ],
    hint: "Perangkat sejenis membutuhkan Crossover. Gunakan buku saku untuk mencocokkan T568A di ujung A dan T568B di ujung B.",
    reflectionQuiz: {
      question: "Mengapa sambungan switch ke switch memakai kabel Crossover?",
      options: [
        "Karena kedua perangkat sejenis dan pasangan pin kirim dan terima perlu disilang",
        "Karena switch hanya bisa memakai kabel berwarna oranye",
        "Karena semua kabel Straight otomatis rusak",
      ],
      correctIndex: 0,
      explanation:
        "Switch ke switch menghubungkan perangkat sejenis. Kabel Crossover menyilangkan pasangan pin kirim dan terima agar komunikasi berjalan.",
    },
  },
];

export const CHAPTER_MAP = Object.fromEntries(CHAPTERS.map((chapter) => [chapter.id, chapter]));

export function getChapter(id) {
  return CHAPTER_MAP[id] ?? null;
}

export function getNextChapter(id) {
  const index = CHAPTERS.findIndex((chapter) => chapter.id === id);
  return index >= 0 ? CHAPTERS[index + 1] ?? null : null;
}
