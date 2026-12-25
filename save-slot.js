(function () {
  const SAVE_SLOTS_KEY = "capitalist_empire_save_slots_v1";
  const TOTAL_SLOTS = 3;

  function readSlots() {
    const empty = { "1": null, "2": null, "3": null };
    try {
      const raw = localStorage.getItem(SAVE_SLOTS_KEY);
      if (!raw) return empty;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return empty;
      return {
        "1": parsed["1"] || null,
        "2": parsed["2"] || null,
        "3": parsed["3"] || null,
      };
    } catch (e) {
      console.warn("Gagal membaca save slots:", e);
      return empty;
    }
  }

  function writeSlots(slots) {
    localStorage.setItem(SAVE_SLOTS_KEY, JSON.stringify(slots));
  }

  function hasAnySlot() {
    const slots = readSlots();
    for (let i = 1; i <= TOTAL_SLOTS; i++) {
      if (slots[String(i)]) return true;
    }
    return false;
  }

  function buildSnapshot(gameState) {
    return {
      money: Number(gameState.money) || 0,
      buyMode: gameState.buyMode || "1",
      totalHours: Number(gameState.totalHours) || 0,
      businesses: JSON.parse(JSON.stringify(gameState.businesses || [])),
      savedAt: Date.now(),
    };
  }

  function formatSavedAt(ts) {
    if (!ts) return "-";
    try {
      return new Date(ts).toLocaleString("id-ID", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch (e) {
      return new Date(ts).toISOString();
    }
  }

  function saveToSlot(slotId, gameState) {
    const key = String(slotId);
    const slots = readSlots();
    slots[key] = buildSnapshot(gameState);
    writeSlots(slots);
    if (window.GameAPI && typeof window.GameAPI.refreshMenuButtons === "function") {
      window.GameAPI.refreshMenuButtons();
    }
    return slots[key];
  }

  function deleteSlot(slotId) {
    const key = String(slotId);
    const slots = readSlots();
    slots[key] = null;
    writeSlots(slots);
    if (window.GameAPI && typeof window.GameAPI.refreshMenuButtons === "function") {
      window.GameAPI.refreshMenuButtons();
    }
  }

  function getTargetStateForSave() {
    if (!window.GameAPI) return null;
    return window.GameAPI.getSavableState();
  }

  function openSaveSlotModal() {
    const targetState = getTargetStateForSave();
    if (!targetState) {
      if (window.GameAPI && typeof window.GameAPI.setMenuStatus === "function") {
        window.GameAPI.setMenuStatus("Mulai New Game atau Continue dulu sebelum menyimpan ke slot.");
      } else {
        alert("Mulai New Game atau Continue dulu sebelum menyimpan ke slot.");
      }
      return;
    }
    renderSaveSlotModal("");
    const modalEl = document.getElementById("save-slot-modal");
    if (modalEl) modalEl.classList.remove("hidden");
  }

  function closeSaveSlotModal() {
    const modalEl = document.getElementById("save-slot-modal");
    if (modalEl) modalEl.classList.add("hidden");
  }

  function renderSaveSlotModal(noticeMsg) {
    const listEl = document.getElementById("save-slot-list");
    const noticeEl = document.getElementById("save-slot-notice");
    if (!listEl) return;

    if (noticeEl) {
      noticeEl.textContent = noticeMsg || "";
    }

    const slots = readSlots();
    const api = window.GameAPI;
    listEl.innerHTML = "";

    for (let i = 1; i <= TOTAL_SLOTS; i++) {
      const slotKey = String(i);
      const data = slots[slotKey];
      const item = document.createElement("div");
      item.className = `slot-item${data ? " filled" : ""}`;

      if (data) {
        const cashText = api ? api.formatMoney(data.money || 0) : `$${Number(data.money || 0).toFixed(2)}`;
        const timeText = api ? api.formatGameTime(data.totalHours || 0).main : `Total ${Math.floor((data.totalHours || 0) / 24)} Hari`;
        item.innerHTML = `
          <div class="slot-info">
            <div class="slot-title">Slot ${i}</div>
            <div class="slot-meta">💰 ${cashText} • 🕒 ${timeText}</div>
            <div class="slot-date">Disimpan: ${formatSavedAt(data.savedAt)}</div>
          </div>
          <div class="slot-actions">
            <button class="slot-btn save" type="button" data-save-slot="${slotKey}">Timpa Slot</button>
            <button class="slot-btn delete" type="button" data-delete-slot="${slotKey}">Hapus</button>
          </div>
        `;
      } else {
        item.innerHTML = `
          <div class="slot-info">
            <div class="slot-title">Slot ${i}</div>
            <div class="slot-meta empty">Slot Kosong — Belum ada data tersimpan</div>
          </div>
          <div class="slot-actions">
            <button class="slot-btn save" type="button" data-save-slot="${slotKey}">Simpan di Slot ${i}</button>
          </div>
        `;
      }

      listEl.appendChild(item);
    }
  }

  function bindEvents() {
    const backdropEl = document.getElementById("save-slot-backdrop");
    const closeEl = document.getElementById("save-slot-close");
    const listEl = document.getElementById("save-slot-list");

    if (backdropEl) backdropEl.addEventListener("click", closeSaveSlotModal);
    if (closeEl) closeEl.addEventListener("click", closeSaveSlotModal);

    if (listEl) {
      listEl.addEventListener("click", (e) => {
        const saveBtn = e.target.closest("button[data-save-slot]");
        if (saveBtn) {
          const slotId = saveBtn.dataset.saveSlot;
          const slots = readSlots();
          if (slots[slotId] && !confirm(`Timpa data yang tersimpan di Slot ${slotId}?`)) {
            return;
          }
          const targetState = getTargetStateForSave();
          if (!targetState) return;
          saveToSlot(slotId, targetState);
          renderSaveSlotModal(`Progres berhasil disimpan ke Slot ${slotId}!`);
          if (window.GameAPI && typeof window.GameAPI.setMenuStatus === "function") {
            window.GameAPI.setMenuStatus(`Game disimpan ke Slot ${slotId}!`);
          }
          return;
        }

        const delBtn = e.target.closest("button[data-delete-slot]");
        if (delBtn) {
          const slotId = delBtn.dataset.deleteSlot;
          if (!confirm(`Hapus data save di Slot ${slotId}?`)) return;
          deleteSlot(slotId);
          renderSaveSlotModal(`Slot ${slotId} berhasil dihapus.`);
        }
      });
    }

    document.addEventListener("keydown", (e) => {
      const modalEl = document.getElementById("save-slot-modal");
      if (e.key === "Escape" && modalEl && !modalEl.classList.contains("hidden")) {
        closeSaveSlotModal();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindEvents);
  } else {
    bindEvents();
  }

  window.SaveSlotManager = {
    SAVE_SLOTS_KEY,
    TOTAL_SLOTS,
    readSlots,
    writeSlots,
    hasAnySlot,
    buildSnapshot,
    formatSavedAt,
    saveToSlot,
    deleteSlot,
    openSaveSlotModal,
    closeSaveSlotModal,
  };
})();
