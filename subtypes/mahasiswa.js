window.BUSINESS_SUBTYPES = window.BUSINESS_SUBTYPES || {};

window.BUSINESS_SUBTYPES.mahasiswa = [
  // Estimasi bersih 24/7: $0.018/jam (rel 1.000x)
  {
    id: "joki-tugas",
    name: "Joki Tugas Harian",
    icon: "📄",
    description: "Makalah, rangkuman materi, dan slide presentasi kuliah.",
    cost: 4,
    revenueMultiplier: 0.018265,
    speedMultiplier: 1,
  },
  // Estimasi bersih 24/7: $0.006/jam (rel 0.3125x)
  {
    id: "joki-uts",
    name: "Joki UTS",
    icon: "📝",
    description: "Kerjakan soal ujian tengah semester & kisi-kisi cepat.",
    cost: 25,
    revenueMultiplier: 0.005708,
    speedMultiplier: 1,
  },
  // Estimasi bersih 24/7: $0.014/jam (rel 0.750x)
  {
    id: "joki-uas",
    name: "Joki UAS & Proyek",
    icon: "📚",
    description: "Laporan praktikum, proyek akhir mata kuliah, dan ujian akhir.",
    cost: 120,
    revenueMultiplier: 0.013699,
    speedMultiplier: 1.1,
  },
  // Estimasi bersih 24/7: $0.057/jam (rel 3.125x)
  {
    id: "joki-skripsi",
    name: "Joki Skripsi & Olah Data",
    icon: "🎓",
    description: "Penyusunan BAB 1–5, olah data statistik, dan revisi dosen.",
    cost: 450,
    revenueMultiplier: 0.057078,
    speedMultiplier: 1.15,
  },
  // Estimasi bersih 24/7: $0.171/jam (rel 9.375x)
  {
    id: "freelance-pro",
    name: "Freelance Desain & Coding",
    icon: "🎨",
    description: "Proyek lepas klien luar kampus dengan bayaran premium.",
    cost: 1500,
    revenueMultiplier: 0.171233,
    speedMultiplier: 1.25,
  },
];
