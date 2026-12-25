(function () {
  function getAutoSaveData() {
    if (!window.GameAPI || typeof window.GameAPI.readAutoSave !== "function") return null;
    return window.GameAPI.readAutoSave();
  }

  function hasAnyLoadableSave() {
    if (getAutoSaveData()) return true;
    if (window.SaveSlotManager && window.SaveSlotManager.hasAnySlot()) return true;
    return false;
  }

  function openLoadGameModal() {
    renderLoadGameModal("");
    const modalEl = document.getElementById("load-game-modal");
    if (modalEl) modalEl.classList.remove("hidden");
  }

  function closeLoadGameModal() {
    const modalEl = document.getElementById("load-game-modal");
    if (modalEl) modalEl.classList.add("hidden");
  }

  function renderLoadGameModal(noticeMsg) {
    const listEl = document.getElementById("load-game-list");
    const noticeEl = document.getElementById("load-game-notice");
    if (!listEl) return;

    if (noticeEl) {
      noticeEl.textContent = noticeMsg || "";
    }

    const api = window.GameAPI;
    const slotMgr = window.SaveSlotManager;
    const autoSave = getAutoSaveData();
    const slots = slotMgr ? slotMgr.readSlots() : {};
    const totalSlots = slotMgr ? slotMgr.TOTAL_SLOTS : 3;

    listEl.innerHTML = "";

    // Kartu Auto-Save (Continue)
    const autoItem = document.createElement("div");
    autoItem.className = `slot-item${autoSave ? " filled autosave" : ""}`;
    if (autoSave) {
      const cashText = api ? api.formatMoney(autoSave.money || 0) : `$${Number(autoSave.money || 0).toFixed(2)}`;
      const timeText = api ? api.formatGameTime(autoSave.totalHours || 0).main : `Total ${Math.floor((autoSave.totalHours || 0) / 24)} Hari`;
      const dateText = slotMgr ? slotMgr.formatSavedAt(autoSave.lastSaved || autoSave.savedAt) : "-";
      autoItem.innerHTML = `
        <div class="slot-info">
          <div class="slot-title">Auto-Save (Sesi Terakhir)</div>
          <div class="slot-meta">💰 ${cashText} • 🕒 ${timeText}</div>
          <div class="slot-date">Terakhir aktif: ${dateText}</div>
        </div>
        <div class="slot-actions">
          <button class="slot-btn load" type="button" data-load-autosave="1">Muat</button>
        </div>
      `;
    } else {
      autoItem.innerHTML = `
        <div class="slot-info">
          <div class="slot-title">Auto-Save (Sesi Terakhir)</div>
          <div class="slot-meta empty">Belum ada sesi berjalan</div>
        </div>
        <div class="slot-actions">
          <button class="slot-btn load" type="button" disabled>Kosong</button>
        </div>
      `;
    }
    listEl.appendChild(autoItem);

    // Kartu Slot 1..3
    for (let i = 1; i <= totalSlots; i++) {
      const slotKey = String(i);
      const data = slots[slotKey];
      const item = document.createElement("div");
      item.className = `slot-item${data ? " filled" : ""}`;

      if (data) {
        const cashText = api ? api.formatMoney(data.money || 0) : `$${Number(data.money || 0).toFixed(2)}`;
        const timeText = api ? api.formatGameTime(data.totalHours || 0).main : `Total ${Math.floor((data.totalHours || 0) / 24)} Hari`;
        const dateText = slotMgr ? slotMgr.formatSavedAt(data.savedAt) : "-";
        item.innerHTML = `
          <div class="slot-info">
            <div class="slot-title">Slot ${i}</div>
            <div class="slot-meta">💰 ${cashText} • 🕒 ${timeText}</div>
            <div class="slot-date">Disimpan: ${dateText}</div>
          </div>
          <div class="slot-actions">
            <button class="slot-btn load" type="button" data-load-slot="${slotKey}">Muat</button>
            <button class="slot-btn delete" type="button" data-delete-load-slot="${slotKey}">Hapus</button>
          </div>
        `;
      } else {
        item.innerHTML = `
          <div class="slot-info">
            <div class="slot-title">Slot ${i}</div>
            <div class="slot-meta empty">Slot Kosong</div>
          </div>
          <div class="slot-actions">
            <button class="slot-btn load" type="button" disabled>Kosong</button>
          </div>
        `;
      }

      listEl.appendChild(item);
    }
  }

  function loadFromSlot(slotId) {
    if (!window.SaveSlotManager || !window.GameAPI) return false;
    const slots = window.SaveSlotManager.readSlots();
    const snapshot = slots[String(slotId)];
    if (!snapshot) return false;

    const ok = window.GameAPI.applySnapshot(snapshot, { applyOffline: false });
    if (ok) {
      closeLoadGameModal();
      window.GameAPI.enterGameScreen();
    }
    return ok;
  }

  function bindEvents() {
    const backdropEl = document.getElementById("load-game-backdrop");
    const closeEl = document.getElementById("load-game-close");
    const listEl = document.getElementById("load-game-list");

    if (backdropEl) backdropEl.addEventListener("click", closeLoadGameModal);
    if (closeEl) closeEl.addEventListener("click", closeLoadGameModal);

    if (listEl) {
      listEl.addEventListener("click", (e) => {
        const autoBtn = e.target.closest("button[data-load-autosave]");
        if (autoBtn && window.GameAPI) {
          if (window.GameAPI.loadAutoSave()) {
            closeLoadGameModal();
            window.GameAPI.enterGameScreen();
          }
          return;
        }

        const loadBtn = e.target.closest("button[data-load-slot]");
        if (loadBtn) {
          loadFromSlot(loadBtn.dataset.loadSlot);
          return;
        }

        const delBtn = e.target.closest("button[data-delete-load-slot]");
        if (delBtn && window.SaveSlotManager) {
          const slotId = delBtn.dataset.deleteLoadSlot;
          if (!confirm(`Hapus data save di Slot ${slotId}?`)) return;
          window.SaveSlotManager.deleteSlot(slotId);
          renderLoadGameModal(`Slot ${slotId} berhasil dihapus.`);
        }
      });
    }

    document.addEventListener("keydown", (e) => {
      const modalEl = document.getElementById("load-game-modal");
      if (e.key === "Escape" && modalEl && !modalEl.classList.contains("hidden")) {
        closeLoadGameModal();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindEvents);
  } else {
    bindEvents();
  }

  window.LoadGameManager = {
    hasAnyLoadableSave,
    openLoadGameModal,
    closeLoadGameModal,
    renderLoadGameModal,
    loadFromSlot,
  };
})();
