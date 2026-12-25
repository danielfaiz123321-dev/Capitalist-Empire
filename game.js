const SAVE_KEY = "capitalist_empire_save_v2";
const HOURS_PER_DAY = 24;
const DAYS_PER_MONTH = 30;
const MONTHS_PER_YEAR = 12;
const MANAGER_CONTRACT_HOURS = 8760;

const DEFAULT_BUSINESSES = [
  {
    id: "mahasiswa",
    name: "Mahasiswa (Freelance & Joki)",
    icon: "🎓",
    baseCost: 4,
    costGrowth: 1.07,
    baseRevenue: 1,
    baseDuration: 1.2,
    managerCost: 1200,
    managerName: "Asisten Tugas",
    count: 1,
    progress: 0,
    running: false,
    hasManager: false,
    contractExpiresAt: null,
    contractExpired: false,
  },
  {
    id: "foodtruck",
    name: "Warkop / Jajanan Kampus",
    icon: "🍜",
    baseCost: 150,
    costGrowth: 1.15,
    baseRevenue: 20,
    baseDuration: 3,
    managerCost: 4800,
    managerName: "Penjaga Warung",
    count: 0,
    progress: 0,
    running: false,
    hasManager: false,
    contractExpiresAt: null,
    contractExpired: false,
  },
  {
    id: "carwash",
    name: "Usaha Laundry & Cuci Motor",
    icon: "🧺",
    baseCost: 720,
    costGrowth: 1.14,
    baseRevenue: 180,
    baseDuration: 6,
    managerCost: 12000,
    managerName: "Kepala Outlet",
    count: 0,
    progress: 0,
    running: false,
    hasManager: false,
    contractExpiresAt: null,
    contractExpired: false,
  },
  {
    id: "gym",
    name: "Usaha Gym",
    icon: "💪",
    baseCost: 1500,
    costGrowth: 1.13,
    baseRevenue: 1900,
    baseDuration: 12,
    managerCost: 48000,
    managerName: "Head Coach",
    count: 0,
    progress: 0,
    running: false,
    hasManager: false,
    contractExpiresAt: null,
    contractExpired: false,
  },
  {
    id: "tech",
    name: "App Studio / Startup",
    icon: "💻",
    baseCost: 2500,
    costGrowth: 1.12,
    baseRevenue: 21000,
    baseDuration: 24,
    managerCost: 220000,
    managerName: "Tech Lead",
    count: 0,
    progress: 0,
    running: false,
    hasManager: false,
    contractExpiresAt: null,
    contractExpired: false,
  },
  {
    id: "bank",
    name: "Perusahaan Investasi",
    icon: "🏦",
    baseCost: 1500,
    costGrowth: 1.11,
    baseRevenue: 280000,
    baseDuration: 45,
    managerCost: 1000000,
    managerName: "VP Finance",
    count: 0,
    progress: 0,
    running: false,
    hasManager: false,
    contractExpiresAt: null,
    contractExpired: false,
  },
];

let isPlaying = false;
let hasActiveSession = false;
let state = createFreshState();

function getBusinessSubtypes(bizId) {
  if (typeof window !== "undefined" && window.BUSINESS_SUBTYPES && Array.isArray(window.BUSINESS_SUBTYPES[bizId])) {
    return window.BUSINESS_SUBTYPES[bizId];
  }
  return [];
}

function ensureBusinessSubtypeState(biz) {
  const subtypes = getBusinessSubtypes(biz.id);
  if (subtypes.length === 0) {
    biz.unlockedSubtypes = Array.isArray(biz.unlockedSubtypes) ? biz.unlockedSubtypes : [];
    biz.activeSubtypeId = biz.activeSubtypeId || null;
    return biz;
  }

  const validIds = new Set(subtypes.map((s) => s.id));
  const freeStarter = subtypes.find((s) => s.cost === 0) || subtypes[0];
  const unlocked = Array.isArray(biz.unlockedSubtypes)
    ? biz.unlockedSubtypes.filter((id) => validIds.has(id))
    : [];

  if (!unlocked.includes(freeStarter.id)) {
    unlocked.unshift(freeStarter.id);
  }
  biz.unlockedSubtypes = unlocked;
  biz.activeSubtypeId = unlocked.includes(biz.activeSubtypeId) ? biz.activeSubtypeId : freeStarter.id;
  return biz;
}

function getActiveSubtype(biz) {
  const subtypes = getBusinessSubtypes(biz.id);
  if (subtypes.length === 0) {
    return { id: null, name: "", icon: biz.icon, revenueMultiplier: 1, speedMultiplier: 1 };
  }
  return subtypes.find((s) => s.id === biz.activeSubtypeId) || subtypes[0];
}

function ensureBusinessContractState(biz, totalHours = 0) {
  const safeHours = typeof totalHours === "number" && Number.isFinite(totalHours) ? Math.max(0, totalHours) : 0;
  biz.hasManager = Boolean(biz.hasManager);

  if (biz.hasManager) {
    if (typeof biz.contractExpiresAt !== "number" || !Number.isFinite(biz.contractExpiresAt)) {
      // Fallback aman untuk save lama yang belum memiliki batas waktu kontrak
      biz.contractExpiresAt = safeHours + MANAGER_CONTRACT_HOURS;
    }
    if (safeHours >= biz.contractExpiresAt) {
      biz.hasManager = false;
      biz.contractExpiresAt = null;
      biz.contractExpired = true;
      biz.running = false;
      biz.progress = 0;
    } else {
      biz.contractExpired = false;
    }
  } else {
    biz.contractExpiresAt = null;
    biz.contractExpired = Boolean(biz.contractExpired);
  }
  return biz;
}

function hydrateBusinessState(def, savedBiz, totalHours) {
  const merged = {
    ...def,
    ...(savedBiz || {}),
    managerCost: def.managerCost,
    baseCost: def.baseCost,
    baseRevenue: def.baseRevenue,
    baseDuration: def.baseDuration,
    costGrowth: def.costGrowth,
    managerName: def.managerName,
  };
  return ensureBusinessContractState(ensureBusinessSubtypeState(merged), totalHours);
}

function expireManagerContracts() {
  let expiredAny = false;
  state.businesses.forEach((biz) => {
    if (
      biz.hasManager &&
      typeof biz.contractExpiresAt === "number" &&
      Number.isFinite(biz.contractExpiresAt) &&
      state.totalHours >= biz.contractExpiresAt
    ) {
      biz.hasManager = false;
      biz.contractExpiresAt = null;
      biz.contractExpired = true;
      biz.running = false;
      biz.progress = 0;
      expiredAny = true;
    }
  });
  return expiredAny;
}

function createFreshState() {
  return {
    money: 0,
    buyMode: "1",
    boostTimeLeft: 0,
    totalHours: 0,
    businesses: structuredClone(DEFAULT_BUSINESSES).map((biz) =>
      ensureBusinessContractState(ensureBusinessSubtypeState(biz), 0)
    ),
  };
}

// --- SISTEM PINDAH LAYAR ---
const screens = {
  title: document.getElementById("title-screen"),
  menu: document.getElementById("main-menu"),
  credits: document.getElementById("credits-screen"),
  game: document.getElementById("game-screen"),
};

const menuStatusEl = document.getElementById("menu-status");
const btnContinue = document.getElementById("btn-continue");
const btnLoadGame = document.getElementById("btn-load-game");

function showScreen(name) {
  Object.values(screens).forEach((el) => el.classList.remove("active"));
  screens[name].classList.add("active");
  isPlaying = name === "game";
  if (name === "menu") {
    refreshMenuButtons();
  }
}

function hasAutoSave() {
  return Boolean(localStorage.getItem(SAVE_KEY));
}

function readAutoSave() {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function refreshMenuButtons() {
  const hasAuto = hasAutoSave();
  const hasAnyLoad = window.LoadGameManager ? window.LoadGameManager.hasAnyLoadableSave() : hasAuto;
  btnContinue.disabled = !hasAuto;
  btnLoadGame.disabled = !hasAnyLoad;
}

function setMenuStatus(msg) {
  menuStatusEl.textContent = msg;
  if (msg) {
    setTimeout(() => {
      if (menuStatusEl.textContent === msg) menuStatusEl.textContent = "";
    }, 3000);
  }
}

// --- SAVE & LOAD ---
function saveGame(showMessage = false) {
  localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, lastSaved: Date.now() }));
  refreshMenuButtons();
  if (showMessage) {
    setMenuStatus("Auto-save berhasil disimpan!");
  }
}

function applySnapshot(saved, { applyOffline = false } = {}) {
  if (!saved || typeof saved !== "object") return false;
  state.money = saved.money || 0;
  state.buyMode = saved.buyMode || "1";
  state.boostTimeLeft = 0;
  state.totalHours = typeof saved.totalHours === "number" && saved.totalHours >= 0 ? saved.totalHours : 0;
  if (Array.isArray(saved.businesses)) {
    state.businesses = DEFAULT_BUSINESSES.map((def, i) =>
      hydrateBusinessState(def, saved.businesses[i], state.totalHours)
    );
  } else {
    state.businesses = structuredClone(DEFAULT_BUSINESSES).map((biz) =>
      ensureBusinessContractState(ensureBusinessSubtypeState(biz), state.totalHours)
    );
  }

  if (applyOffline) {
    const elapsedSec = Math.min(3600 * 4, Math.max(0, (Date.now() - (saved.lastSaved || Date.now())) / 1000));
    if (elapsedSec > 5) {
      let offlineEarned = 0;
      state.businesses.forEach((b) => {
        if (b.hasManager && b.count > 0) {
          offlineEarned += (getBizPayout(b) / getBizDuration(b)) * elapsedSec;
        }
      });
      if (offlineEarned > 0) {
        state.money += offlineEarned;
        alert(`Welcome back! Manajer kamu menghasilkan ${formatMoney(offlineEarned)} saat kamu offline.`);
      }
    }
  }

  hasActiveSession = true;
  saveGame(false);
  return true;
}

function loadGame() {
  const saved = readAutoSave();
  if (!saved) return false;
  try {
    return applySnapshot(saved, { applyOffline: true });
  } catch (e) {
    console.warn("Gagal memuat save:", e);
    return false;
  }
}

function getSavableState() {
  if (hasActiveSession) return state;
  const autoSaved = readAutoSave();
  if (autoSaved) {
    const safeHours = typeof autoSaved.totalHours === "number" ? autoSaved.totalHours : 0;
    return {
      money: autoSaved.money || 0,
      buyMode: autoSaved.buyMode || "1",
      totalHours: safeHours,
      businesses: Array.isArray(autoSaved.businesses)
        ? DEFAULT_BUSINESSES.map((def, i) =>
            hydrateBusinessState(def, autoSaved.businesses[i], safeHours)
          )
        : structuredClone(DEFAULT_BUSINESSES).map((biz) =>
            ensureBusinessContractState(ensureBusinessSubtypeState(biz), safeHours)
          ),
    };
  }
  return null;
}

function enterGameScreen() {
  renderBusinesses();
  showScreen("game");
}

// --- EVENT TOMBOL MENU ---
document.getElementById("btn-start").addEventListener("click", () => {
  showScreen("menu");
});

document.getElementById("btn-new-game").addEventListener("click", () => {
  if (hasAutoSave() && !confirm("Mulai New Game? Sesi aktif saat ini akan dimulai ulang (Save Slot tetap aman).")) {
    return;
  }
  state = createFreshState();
  hasActiveSession = true;
  saveGame(false);
  enterGameScreen();
});

btnContinue.addEventListener("click", () => {
  if (loadGame()) {
    enterGameScreen();
  }
});

btnLoadGame.addEventListener("click", () => {
  if (window.LoadGameManager) {
    window.LoadGameManager.openLoadGameModal();
  } else if (loadGame()) {
    enterGameScreen();
  } else {
    setMenuStatus("Belum ada save game yang ditemukan.");
  }
});

document.getElementById("btn-save-game").addEventListener("click", () => {
  if (window.SaveSlotManager) {
    window.SaveSlotManager.openSaveSlotModal();
  } else {
    saveGame(true);
  }
});

document.getElementById("btn-credits").addEventListener("click", () => {
  showScreen("credits");
});

document.getElementById("btn-back-menu").addEventListener("click", () => {
  showScreen("menu");
});

document.getElementById("btn-open-menu").addEventListener("click", () => {
  showScreen("menu");
});

document.getElementById("btn-quick-save").addEventListener("click", () => {
  if (window.SaveSlotManager) {
    window.SaveSlotManager.openSaveSlotModal();
  } else {
    saveGame(false);
    alert("Game berhasil disimpan!");
  }
});

const btnQuickLoad = document.getElementById("btn-quick-load");
if (btnQuickLoad) {
  btnQuickLoad.addEventListener("click", () => {
    if (window.LoadGameManager) {
      window.LoadGameManager.openLoadGameModal();
    }
  });
}

// --- LOGIKA GAME ---
function formatMoney(n) {
  if (n >= 1e12) return "$" + (n / 1e12).toFixed(2) + "T";
  if (n >= 1e9) return "$" + (n / 1e9).toFixed(2) + "B";
  if (n >= 1e6) return "$" + (n / 1e6).toFixed(2) + "M";
  if (n >= 1e3) return "$" + (n / 1e3).toFixed(2) + "K";
  return "$" + n.toFixed(2);
}

function getSpeedMultiplier(count) {
  if (count >= 100) return 4;
  if (count >= 50) return 2;
  if (count >= 25) return 1.5;
  return 1;
}

function getBizDuration(biz) {
  const subtype = getActiveSubtype(biz);
  const subtypeSpeed = subtype.speedMultiplier || 1;
  return Math.max(0.15, biz.baseDuration / (getSpeedMultiplier(biz.count) * subtypeSpeed));
}

function getBizBasePayout(biz) {
  const subtype = getActiveSubtype(biz);
  const subtypeRev = subtype.revenueMultiplier || 1;
  return biz.baseRevenue * biz.count * subtypeRev;
}

function getBizPayout(biz) {
  const boost = state.boostTimeLeft > 0 ? 2 : 1;
  return getBizBasePayout(biz) * boost;
}

function getCostForQty(biz, qty) {
  const r = biz.costGrowth;
  const first = biz.baseCost * Math.pow(r, biz.count);
  return first * ((Math.pow(r, qty) - 1) / (r - 1));
}

function getBuyPlan(biz) {
  if (state.buyMode === "1") return { qty: 1, cost: getCostForQty(biz, 1) };
  if (state.buyMode === "10") return { qty: 10, cost: getCostForQty(biz, 10) };

  let qty = 0;
  let total = 0;
  while (qty < 500) {
    const nextCost = biz.baseCost * Math.pow(biz.costGrowth, biz.count + qty);
    if (total + nextCost > state.money) break;
    total += nextCost;
    qty++;
  }
  if (qty === 0) return { qty: 1, cost: getCostForQty(biz, 1) };
  return { qty, cost: total };
}

const listEl = document.getElementById("business-list");
const moneyEl = document.getElementById("money-display");
const boostBtn = document.getElementById("boost-btn");
const timeDisplayEl = document.getElementById("time-display");
const timeSubDisplayEl = document.getElementById("time-subdisplay");
const subtypeModalEl = document.getElementById("subtype-modal");
const subtypeModalBackdropEl = document.getElementById("subtype-modal-backdrop");
const subtypeModalCloseEl = document.getElementById("subtype-modal-close");
const subtypeModalIconEl = document.getElementById("subtype-modal-icon");
const subtypeModalTitleEl = document.getElementById("subtype-modal-title");
const subtypeModalNoticeEl = document.getElementById("subtype-modal-notice");
const subtypeModalListEl = document.getElementById("subtype-modal-list");

let activeModalBizId = null;

function formatGameTime(totalHours) {
  const safeHours = Math.max(0, Math.floor(totalHours));
  const hourOfDay = safeHours % HOURS_PER_DAY;
  const totalDays = Math.floor(safeHours / HOURS_PER_DAY);
  const totalMonths = Math.floor(totalDays / DAYS_PER_MONTH);
  const totalYears = Math.floor(totalMonths / MONTHS_PER_YEAR);
  const year = totalYears + 1;
  const monthOfYear = (totalMonths % MONTHS_PER_YEAR) + 1;
  const dayOfMonth = (totalDays % DAYS_PER_MONTH) + 1;
  const remMonths = totalMonths % MONTHS_PER_YEAR;
  const remDays = totalDays % DAYS_PER_MONTH;
  return {
    main: `Tahun ${year} • Bulan ${monthOfYear} • Hari ${dayOfMonth} • Jam ${hourOfDay}`,
    sub: `Total: ${totalYears} Tahun ${remMonths} Bulan ${remDays} Hari ${hourOfDay} Jam`,
  };
}

function formatContractRemaining(hours) {
  const safeHours = Math.max(0, Math.ceil(hours));
  const remDays = Math.floor(safeHours / HOURS_PER_DAY);
  const remMonths = Math.floor(remDays / DAYS_PER_MONTH);
  const remYears = Math.floor(remMonths / MONTHS_PER_YEAR);
  if (remYears > 0) {
    const extraMonths = remMonths % MONTHS_PER_YEAR;
    return extraMonths > 0 ? `${remYears} thn ${extraMonths} bln` : `${remYears} thn`;
  }
  if (remMonths > 0) {
    const extraDays = remDays % DAYS_PER_MONTH;
    return extraDays > 0 ? `${remMonths} bln ${extraDays} hr` : `${remMonths} bln`;
  }
  if (remDays > 0) {
    const extraHours = safeHours % HOURS_PER_DAY;
    return extraHours > 0 ? `${remDays} hr ${extraHours} jam` : `${remDays} hr`;
  }
  return `${safeHours} jam`;
}

function syncControlButtons() {
  document.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === state.buyMode);
  });
}

function advanceTime(hours) {
  const validHours = Math.max(1, Math.round(hours));
  const prevHours = state.totalHours;

  state.totalHours += validHours;
  const simSeconds = validHours * 3600;
  const boostedSec = Math.min(simSeconds, state.boostTimeLeft);
  const normalSec = simSeconds - boostedSec;
  state.boostTimeLeft = Math.max(0, state.boostTimeLeft - simSeconds);

  let totalEarned = 0;
  state.businesses.forEach((biz) => {
    if (biz.count <= 0) return;
    const dur = getBizDuration(biz);
    const basePayout = getBizBasePayout(biz);

    if (biz.hasManager) {
      const expiresAt =
        typeof biz.contractExpiresAt === "number" && Number.isFinite(biz.contractExpiresAt)
          ? biz.contractExpiresAt
          : state.totalHours;
      const activeHours = Math.max(0, Math.min(state.totalHours, expiresAt) - prevHours);
      const activeRatio = validHours > 0 ? activeHours / validHours : 0;
      const earned = (basePayout / dur) * (boostedSec * 2 + normalSec) * activeRatio;
      totalEarned += earned;
      biz.progress = (biz.progress + simSeconds * activeRatio) % dur;
      biz.running = true;
    }
  });

  expireManagerContracts();
  state.money += totalEarned;
  return { hours: validHours, earned: totalEarned };
}

function openSubtypeModal(bizId) {
  activeModalBizId = bizId;
  renderSubtypeModal();
  if (subtypeModalEl) subtypeModalEl.classList.remove("hidden");
}

function closeSubtypeModal() {
  activeModalBizId = null;
  if (subtypeModalEl) subtypeModalEl.classList.add("hidden");
}

function renderSubtypeModal() {
  if (!activeModalBizId || !subtypeModalListEl) return;
  const biz = state.businesses.find((b) => b.id === activeModalBizId);
  if (!biz) return;

  ensureBusinessSubtypeState(biz);
  const subtypes = getBusinessSubtypes(biz.id);
  const unlockedSet = new Set(biz.unlockedSubtypes || []);

  if (subtypeModalIconEl) subtypeModalIconEl.textContent = biz.icon;
  if (subtypeModalTitleEl) subtypeModalTitleEl.textContent = `Subtipe: ${biz.name}`;
  if (subtypeModalNoticeEl) {
    subtypeModalNoticeEl.textContent =
      biz.count === 0
        ? "Beli minimal 1 unit usaha ini terlebih dahulu untuk membuka atau mengganti subtipe."
        : "";
  }

  subtypeModalListEl.innerHTML = "";
  subtypes.forEach((sub) => {
    const isUnlocked = unlockedSet.has(sub.id);
    const isActive = biz.activeSubtypeId === sub.id;

    const item = document.createElement("div");
    item.className = `subtype-item${isActive ? " active" : ""}`;

    const speedBonusPct = Math.round(((sub.speedMultiplier || 1) - 1) * 100);
    const speedTagHtml =
      speedBonusPct > 0 ? `<span class="subtype-tag speed">⚡ +${speedBonusPct}% Speed</span>` : "";

    let btnClass = "unlock";
    let btnAction = "unlock";
    let btnText = `Buka (${formatMoney(sub.cost)})`;
    let btnDisabled = biz.count <= 0 || state.money < sub.cost;

    if (isActive) {
      btnClass = "active";
      btnAction = "active";
      btnText = "✅ Aktif";
      btnDisabled = true;
    } else if (isUnlocked) {
      btnClass = "select";
      btnAction = "select";
      btnText = "Pilih";
      btnDisabled = biz.count <= 0;
    }

    item.innerHTML = `
      <div class="subtype-item-left">
        <span class="subtype-item-icon">${sub.icon}</span>
        <div>
          <div class="subtype-item-name">${sub.name}</div>
          <div class="subtype-item-desc">${sub.description}</div>
          <div class="subtype-tags">
            <span class="subtype-tag">💰 ${sub.revenueMultiplier}x Cash</span>
            ${speedTagHtml}
          </div>
        </div>
      </div>
      <button
        class="subtype-btn ${btnClass}"
        id="subtype-btn-${sub.id}"
        data-subtype-action="${btnAction}"
        data-subtype-id="${sub.id}"
        ${btnDisabled ? "disabled" : ""}
      >${btnText}</button>
    `;
    subtypeModalListEl.appendChild(item);
  });
}

function syncSubtypeModalButtons() {
  if (!activeModalBizId || !subtypeModalEl || subtypeModalEl.classList.contains("hidden")) return;
  const biz = state.businesses.find((b) => b.id === activeModalBizId);
  if (!biz) return;

  const subtypes = getBusinessSubtypes(biz.id);
  const unlockedSet = new Set(biz.unlockedSubtypes || []);
  subtypes.forEach((sub) => {
    const btn = document.getElementById(`subtype-btn-${sub.id}`);
    if (!btn) return;
    if (biz.activeSubtypeId === sub.id) {
      btn.disabled = true;
    } else if (unlockedSet.has(sub.id)) {
      btn.disabled = biz.count <= 0;
    } else {
      btn.disabled = biz.count <= 0 || state.money < sub.cost;
    }
  });
}

function renderBusinesses() {
  listEl.innerHTML = "";
  state.businesses.forEach((biz) => {
    ensureBusinessSubtypeState(biz);
    const activeSub = getActiveSubtype(biz);
    const totalSubtypes = getBusinessSubtypes(biz.id).length;
    const unlockedCount = (biz.unlockedSubtypes || []).length;

    const card = document.createElement("div");
    card.className = "biz-card";
    card.innerHTML = `
      <div class="biz-top">
        <button class="biz-icon-btn" data-action="run" data-id="${biz.id}">
          <span>${biz.icon}</span>
          <span class="biz-count" id="count-${biz.id}">${biz.count}</span>
        </button>
        <div class="biz-info">
          <div class="biz-header clickable" data-action="subtypes" data-id="${biz.id}" title="Klik untuk lihat subtipe">
            <span class="biz-name-text">${biz.name}</span>
            <span id="payout-${biz.id}">${formatMoney(getBizPayout(biz))}</span>
          </div>
          <div class="progress-wrap">
            <div class="progress-fill" id="bar-${biz.id}"></div>
            <div class="progress-text" id="time-${biz.id}">Ready</div>
          </div>
        </div>
      </div>
      <button class="subtype-trigger-btn" type="button" data-action="subtypes" data-id="${biz.id}" id="subtype-${biz.id}">
        <span id="subtype-label-${biz.id}">${activeSub.icon} ${activeSub.name || "Subtipe"}</span>
        <span class="subtype-trigger-meta" id="subtype-meta-${biz.id}">${unlockedCount}/${totalSubtypes} Subtipe ▾</span>
      </button>
      <div class="biz-actions">
        <button class="buy-btn" data-action="buy" data-id="${biz.id}" id="buy-${biz.id}">Buy</button>
        <button class="manager-btn" data-action="manager" data-id="${biz.id}" id="mgr-${biz.id}">Hire</button>
      </div>
      <div class="manager-status" id="mgr-status-${biz.id}"></div>
    `;
    listEl.appendChild(card);
  });
  syncControlButtons();
  updateUI();
}

function updateUI() {
  moneyEl.textContent = formatMoney(state.money);

  state.businesses.forEach((biz) => {
    const dur = getBizDuration(biz);
    const payout = getBizPayout(biz);

    const countEl = document.getElementById(`count-${biz.id}`);
    const payoutEl = document.getElementById(`payout-${biz.id}`);
    const barEl = document.getElementById(`bar-${biz.id}`);
    const timeEl = document.getElementById(`time-${biz.id}`);
    const buyEl = document.getElementById(`buy-${biz.id}`);
    const mgrEl = document.getElementById(`mgr-${biz.id}`);
    const mgrStatusEl = document.getElementById(`mgr-status-${biz.id}`);
    const subtypeLabelEl = document.getElementById(`subtype-label-${biz.id}`);
    const subtypeMetaEl = document.getElementById(`subtype-meta-${biz.id}`);

    if (!countEl) return;
    countEl.textContent = biz.count;
    payoutEl.textContent = formatMoney(payout);

    if (subtypeLabelEl && subtypeMetaEl) {
      const activeSub = getActiveSubtype(biz);
      const totalSubtypes = getBusinessSubtypes(biz.id).length;
      const unlockedCount = (biz.unlockedSubtypes || []).length;
      subtypeLabelEl.textContent = `${activeSub.icon} ${activeSub.name || "Subtipe"}`;
      subtypeMetaEl.textContent = `${unlockedCount}/${totalSubtypes} Subtipe ▾`;
    }

    const pct = biz.count > 0 ? Math.min(100, (biz.progress / dur) * 100) : 0;
    barEl.style.width = `${pct}%`;

    if (biz.count === 0) {
      timeEl.textContent = "Buy to unlock";
    } else if (biz.running) {
      timeEl.textContent = `${Math.max(0, dur - biz.progress).toFixed(1)}s`;
    } else {
      timeEl.textContent = "Click icon to earn";
    }

    const plan = getBuyPlan(biz);
    buyEl.textContent = `Buy x${plan.qty} (${formatMoney(plan.cost)})`;
    buyEl.disabled = state.money < plan.cost;

    if (biz.hasManager) {
      const remainingHours = Math.max(0, (biz.contractExpiresAt || 0) - state.totalHours);
      mgrEl.textContent = `✅ ${biz.managerName}`;
      mgrEl.classList.add("hired");
      mgrEl.classList.remove("expired");
      mgrEl.disabled = true;
      if (mgrStatusEl) {
        mgrStatusEl.textContent = `Kontrak aktif • Sisa ${formatContractRemaining(remainingHours)}`;
        mgrStatusEl.className = "manager-status active";
      }
    } else {
      mgrEl.textContent = `Hire ${biz.managerName} (${formatMoney(biz.managerCost)})`;
      mgrEl.classList.remove("hired");
      mgrEl.classList.toggle("expired", Boolean(biz.contractExpired));
      mgrEl.disabled = state.money < biz.managerCost;
      if (mgrStatusEl) {
        if (biz.contractExpired) {
          mgrStatusEl.textContent = `⚠️ Kontrak habis — Perpanjang (${formatMoney(biz.managerCost)}/thn)`;
          mgrStatusEl.className = "manager-status expired";
        } else {
          mgrStatusEl.textContent = `Kontrak tahunan: 1 thn (${formatMoney(biz.managerCost)}/thn)`;
          mgrStatusEl.className = "manager-status";
        }
      }
    }
  });

  if (state.boostTimeLeft > 0) {
    boostBtn.textContent = `⚡ 2x Active (${Math.ceil(state.boostTimeLeft)}s)`;
    boostBtn.disabled = true;
  } else {
    boostBtn.textContent = "⚡ 2x Cash (30s)";
    boostBtn.disabled = false;
  }

  const formattedTime = formatGameTime(state.totalHours);
  if (timeDisplayEl) timeDisplayEl.textContent = formattedTime.main;
  if (timeSubDisplayEl) timeSubDisplayEl.textContent = formattedTime.sub;

  syncSubtypeModalButtons();
}

listEl.addEventListener("click", (e) => {
  const targetEl = e.target.closest("[data-action]");
  if (!targetEl) return;
  const biz = state.businesses.find((b) => b.id === targetEl.dataset.id);
  if (!biz) return;

  if (targetEl.dataset.action === "subtypes") {
    openSubtypeModal(biz.id);
    return;
  }

  if (targetEl.dataset.action === "run") {
    if (biz.count > 0) {
      if (!biz.running) {
        biz.running = true;
      }
      advanceTime(1);
      if (window.SoundEngine) window.SoundEngine.playSfx("earn");
      saveGame(false);
    }
  } else if (targetEl.dataset.action === "buy") {
    const plan = getBuyPlan(biz);
    if (state.money >= plan.cost) {
      state.money -= plan.cost;
      biz.count += plan.qty;
      if (biz.hasManager) biz.running = true;
      if (window.SoundEngine) window.SoundEngine.playSfx("buy");
      saveGame(false);
    }
  } else if (targetEl.dataset.action === "manager") {
    if (!biz.hasManager && state.money >= biz.managerCost) {
      state.money -= biz.managerCost;
      biz.hasManager = true;
      biz.contractExpiresAt = state.totalHours + MANAGER_CONTRACT_HOURS;
      biz.contractExpired = false;
      if (biz.count > 0) biz.running = true;
      if (window.SoundEngine) window.SoundEngine.playSfx("hire");
      saveGame(false);
    }
  }
  updateUI();
});

if (subtypeModalBackdropEl) {
  subtypeModalBackdropEl.addEventListener("click", closeSubtypeModal);
}
if (subtypeModalCloseEl) {
  subtypeModalCloseEl.addEventListener("click", closeSubtypeModal);
}
if (subtypeModalListEl) {
  subtypeModalListEl.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-subtype-action]");
    if (!btn || !activeModalBizId) return;
    const biz = state.businesses.find((b) => b.id === activeModalBizId);
    if (!biz || biz.count <= 0) return;

    const action = btn.dataset.subtypeAction;
    const subId = btn.dataset.subtypeId;
    const sub = getBusinessSubtypes(biz.id).find((s) => s.id === subId);
    if (!sub) return;

    ensureBusinessSubtypeState(biz);
    if (action === "select") {
      if (biz.unlockedSubtypes.includes(sub.id)) {
        biz.activeSubtypeId = sub.id;
        saveGame(false);
        renderSubtypeModal();
        updateUI();
      }
    } else if (action === "unlock") {
      if (!biz.unlockedSubtypes.includes(sub.id) && state.money >= sub.cost) {
        state.money -= sub.cost;
        biz.unlockedSubtypes.push(sub.id);
        biz.activeSubtypeId = sub.id;
        if (window.SoundEngine) window.SoundEngine.playSfx("buy");
        saveGame(false);
        renderSubtypeModal();
        updateUI();
      }
    }
  });
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && activeModalBizId) {
    closeSubtypeModal();
  }
});

document.querySelectorAll(".mode-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.buyMode = btn.dataset.mode;
    syncControlButtons();
    updateUI();
  });
});

boostBtn.addEventListener("click", () => {
  if (state.boostTimeLeft <= 0) {
    state.boostTimeLeft = 30;
    if (window.SoundEngine) window.SoundEngine.playSfx("boost");
    updateUI();
  }
});

document.getElementById("reset-btn").addEventListener("click", () => {
  if (confirm("Reset progres sesi saat ini? Data di Save Slot tetap aman.")) {
    localStorage.removeItem(SAVE_KEY);
    state = createFreshState();
    hasActiveSession = true;
    renderBusinesses();
    refreshMenuButtons();
  }
});

let lastTime = performance.now();
let saveTimer = 0;

function loop(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  if (isPlaying) {
    if (state.boostTimeLeft > 0) {
      state.boostTimeLeft = Math.max(0, state.boostTimeLeft - dt);
    }

    state.businesses.forEach((biz) => {
      if (biz.count <= 0) return;
      if (biz.hasManager) biz.running = true;
      if (!biz.running) return;

      const dur = getBizDuration(biz);
      biz.progress += dt;
      if (biz.progress >= dur) {
        const cycles = Math.floor(biz.progress / dur);
        state.money += getBizPayout(biz) * cycles;
        if (biz.hasManager) {
          biz.progress = biz.progress % dur;
          state.totalHours += cycles;
        } else {
          biz.progress = 0;
          biz.running = false;
        }
      }
    });

    if (expireManagerContracts()) {
      saveGame(false);
    }

    saveTimer += dt;
    if (saveTimer >= 5) {
      saveGame(false);
      saveTimer = 0;
    }

    updateUI();
  }

  requestAnimationFrame(loop);
}

if (typeof window !== "undefined") {
  window.GameAPI = {
    formatMoney,
    formatGameTime,
    readAutoSave,
    loadAutoSave: loadGame,
    applySnapshot,
    enterGameScreen,
    getSavableState,
    refreshMenuButtons,
    setMenuStatus,
  };
}

renderBusinesses();
refreshMenuButtons();
requestAnimationFrame(loop);