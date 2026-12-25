window.BUSINESS_SUBTYPES = window.BUSINESS_SUBTYPES || {};

window.BUSINESS_SUBTYPES.bank = [
  // Estimasi bersih 24/7: $0.274/jam (rel 15.0x)
  {
    id: "reksa-dana",
    name: "Reksa Dana Pasar Uang",
    icon: "💵",
    description: "Instrumen investasi likuid dan stabil untuk investor pemula.",
    cost: 1500,
    revenueMultiplier: 0.273973,
    speedMultiplier: 1,
  },
  // Estimasi bersih 24/7: $1.370/jam (rel 75.0x)
  {
    id: "saham-bluechip",
    name: "Portofolio Saham Bluechip",
    icon: "📈",
    description: "Pendapatan dividen dan capital gain dari emiten papan atas.",
    cost: 5000000,
    revenueMultiplier: 1.369863,
    speedMultiplier: 1.05,
  },
  // Estimasi bersih 24/7: $4.795/jam (rel 262.5x)
  {
    id: "properti-komersial",
    name: "Investasi Properti & Gedung",
    icon: "🏢",
    description: "Akuisisi gedung perkantoran, apartemen, dan pusat niaga.",
    cost: 18000000,
    revenueMultiplier: 4.794521,
    speedMultiplier: 1.15,
  },
  // Estimasi bersih 24/7: $20.548/jam (rel 1125.0x)
  {
    id: "modal-ventura",
    name: "Venture Capital",
    icon: "🚀",
    description: "Pendanaan awal startup unicorn dengan imbal hasil tinggi.",
    cost: 60000000,
    revenueMultiplier: 20.547945,
    speedMultiplier: 1.25,
  },
  // Estimasi bersih 24/7: $136.986/jam (rel 7500.0x)
  {
    id: "konglomerasi-global",
    name: "Konglomerasi & Bank Global",
    icon: "🏦",
    description: "Pengelolaan aset lintas negara berstatus miliarder dunia.",
    cost: 200000000,
    revenueMultiplier: 136.986301,
    speedMultiplier: 1.35,
  },
];
