window.BUSINESS_SUBTYPES = window.BUSINESS_SUBTYPES || {};

window.BUSINESS_SUBTYPES.carwash = [
  // Estimasi bersih 24/7: $0.274/jam (rel 15.0x)
  {
    id: "laundry-kiloan",
    name: "Laundry Kiloan Reguler",
    icon: "🧺",
    description: "Cuci kering lipat wangi untuk pakaian harian mahasiswa.",
    cost: 720,
    revenueMultiplier: 0.273973,
    speedMultiplier: 1,
  },
  // Estimasi bersih 24/7: $0.548/jam (rel 30.0x)
  {
    id: "cuci-motor",
    name: "Cuci Motor Steam",
    icon: "🛵",
    description: "Cuci salju bersih kilat untuk motor matic dan motor sport.",
    cost: 3500,
    revenueMultiplier: 0.547945,
    speedMultiplier: 1.05,
  },
  // Estimasi bersih 24/7: $0.822/jam (rel 45.0x)
  {
    id: "cuci-sepatu",
    name: "Cuci Sepatu & Tas",
    icon: "👟",
    description: "Deep clean sneakers, tas kuliah, dan perawatan bahan khusus.",
    cost: 12000,
    revenueMultiplier: 0.821918,
    speedMultiplier: 1.1,
  },
  // Estimasi bersih 24/7: $1.507/jam (rel 82.5x)
  {
    id: "laundry-express",
    name: "Laundry Express 3 Jam",
    icon: "⚡",
    description: "Layanan cuci-setrika kilat siap pakai dalam hitungan jam.",
    cost: 45000,
    revenueMultiplier: 1.506849,
    speedMultiplier: 1.25,
  },
  // Estimasi bersih 24/7: $3.014/jam (rel 165.0x)
  {
    id: "car-detailing",
    name: "Auto Detailing & Salon Mobil",
    icon: "🚗",
    description: "Cuci premium, poles bodi, dan nano-coating kendaraan.",
    cost: 150000,
    revenueMultiplier: 3.013699,
    speedMultiplier: 1.3,
  },
];
