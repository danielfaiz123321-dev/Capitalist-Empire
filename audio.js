(function () {
  const AUDIO_PREFS_KEY = "capitalist_empire_audio_v1";

  const N = {
    D4: 293.66,
    Fs4: 369.99,
    A4: 440.0,
    D5: 587.33,
    Fs5: 739.99,
    A5: 880.0,
  };

  let prefs = loadPrefs();
  let ctx = null;
  let masterGain = null;
  let sfxBus = null;

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(AUDIO_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          enabled: parsed.enabled !== false,
          volume: typeof parsed.volume === "number" ? Math.min(1, Math.max(0, parsed.volume)) : 0.6,
        };
      }
    } catch (e) {
      // Abaikan storage error
    }
    return { enabled: true, volume: 0.6 };
  }

  function savePrefs() {
    try {
      localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(prefs));
    } catch (e) {
      // Abaikan storage error
    }
  }

  function ensureAudioGraph() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    ctx = new AudioCtx();

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.01;
    compressor.release.value = 0.25;

    const warmthFilter = ctx.createBiquadFilter();
    warmthFilter.type = "lowpass";
    warmthFilter.frequency.value = 7200;
    warmthFilter.Q.value = 0.7;

    masterGain = ctx.createGain();
    masterGain.gain.value = prefs.enabled ? prefs.volume : 0;

    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.85;

    sfxBus.connect(warmthFilter);
    warmthFilter.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    return ctx;
  }

  function setEnabled(enabled) {
    prefs.enabled = Boolean(enabled);
    savePrefs();
    if (ctx && masterGain) {
      const target = prefs.enabled ? prefs.volume : 0;
      masterGain.gain.cancelScheduledValues(ctx.currentTime);
      masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
      if (prefs.enabled && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
    }
    syncAudioControls();
  }

  function setVolume(vol) {
    const clamped = Math.min(1, Math.max(0, Number(vol) || 0));
    prefs.volume = clamped;
    if (clamped > 0 && !prefs.enabled) {
      prefs.enabled = true;
    }
    savePrefs();
    if (ctx && masterGain) {
      const target = prefs.enabled ? prefs.volume : 0;
      masterGain.gain.cancelScheduledValues(ctx.currentTime);
      masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.06);
    }
    syncAudioControls();
  }

  function toggleEnabled() {
    setEnabled(!prefs.enabled);
    if (prefs.enabled) {
      playSfx("click");
    }
  }

  function playSfx(type) {
    if (!prefs.enabled || prefs.volume <= 0) return;
    const audioCtx = ensureAudioGraph();
    if (!audioCtx || !sfxBus) return;
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }

    const now = audioCtx.currentTime;
    const playTone = (freq, start, dur, wave = "triangle", vol = 0.24) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(vol, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(sfxBus);
      osc.start(start);
      osc.stop(start + dur + 0.03);
    };

    if (type === "click") {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(820, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.06);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
      osc.connect(gain);
      gain.connect(sfxBus);
      osc.start(now);
      osc.stop(now + 0.085);
      playTone(N.A5, now + 0.01, 0.075, "sine", 0.14);
    } else if (type === "earn") {
      playTone(N.A4, now, 0.13, "triangle", 0.22);
      playTone(N.D5, now + 0.035, 0.18, "sine", 0.2);
    } else if (type === "buy") {
      playTone(N.D4, now, 0.14, "triangle", 0.24);
      playTone(N.Fs4, now + 0.045, 0.17, "triangle", 0.24);
      playTone(N.A4, now + 0.09, 0.24, "sine", 0.26);
    } else if (type === "hire") {
      playTone(N.D4, now, 0.22, "triangle", 0.25);
      playTone(N.Fs4, now + 0.065, 0.24, "triangle", 0.25);
      playTone(N.A4, now + 0.13, 0.28, "triangle", 0.27);
      playTone(N.D5, now + 0.2, 0.48, "sine", 0.3);
    } else if (type === "boost") {
      playTone(N.D4, now, 0.15, "sine", 0.24);
      playTone(N.A4, now + 0.055, 0.18, "sine", 0.26);
      playTone(N.D5, now + 0.11, 0.24, "triangle", 0.28);
      playTone(N.Fs5, now + 0.17, 0.45, "sine", 0.3);
    }
  }

  function syncAudioControls() {
    document.querySelectorAll("[data-audio-toggle]").forEach((btn) => {
      btn.textContent = prefs.enabled ? "🔊 Sound: ON" : "🔇 Sound: OFF";
      btn.classList.toggle("muted", !prefs.enabled);
      btn.setAttribute("aria-pressed", String(prefs.enabled));
    });
    document.querySelectorAll("[data-audio-volume]").forEach((slider) => {
      slider.value = String(Math.round(prefs.volume * 100));
    });
  }

  function bindAudioUI() {
    syncAudioControls();

    document.querySelectorAll("[data-audio-toggle]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleEnabled();
      });
    });

    document.querySelectorAll("[data-audio-volume]").forEach((slider) => {
      slider.addEventListener("input", (e) => {
        setVolume(Number(e.target.value) / 100);
      });
    });

    document.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn || btn.disabled) return;
      if (btn.hasAttribute("data-audio-toggle")) return;
      if (
        btn.classList.contains("biz-icon-btn") ||
        btn.classList.contains("buy-btn") ||
        btn.classList.contains("manager-btn") ||
        btn.id === "boost-btn" ||
        btn.dataset.subtypeAction === "unlock"
      ) {
        return;
      }
      playSfx("click");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindAudioUI);
  } else {
    bindAudioUI();
  }

  window.SoundEngine = {
    setEnabled,
    setVolume,
    toggleEnabled,
    playSfx,
    syncAudioControls,
  };
})();
