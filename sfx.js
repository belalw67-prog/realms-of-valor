/* Realms of Valor — Lightweight Procedural Web Audio Sound Effects (Zero External Files!) */
(function (root) {
  let ctx = null;
  let muted = localStorage.getItem('rov_sfx_muted') === '1';

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, endFreq, dur, type = 'triangle', vol = 0.14, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noiseBurst(dur = 0.08, vol = 0.09, filterFreq = 1200, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.2;
    const gain = c.createGain();
    const now = c.currentTime + delay;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(now);
  }

  const SFX = {
    isMuted: () => muted,
    toggleMute: () => {
      muted = !muted;
      localStorage.setItem('rov_sfx_muted', muted ? '1' : '0');
      if (!muted) SFX.click();
      return muted;
    },
    click: () => {
      tone(520, 380, 0.05, 'triangle', 0.07);
    },
    step: () => {
      noiseBurst(0.045, 0.06, 480);
      tone(150, 95, 0.055, 'sine', 0.08);
    },
    dice: () => {
      for (let i = 0; i < 4; i++) {
        noiseBurst(0.04, 0.08, 950 + i * 260, i * 0.048);
        tone(340 + Math.random() * 240, 190, 0.04, 'square', 0.03, i * 0.048);
      }
      tone(220, 320, 0.08, 'triangle', 0.06, 0.2);
    },
    hit: () => {
      noiseBurst(0.11, 0.14, 700);
      tone(210, 68, 0.16, 'sawtooth', 0.12);
    },
    spell: () => {
      tone(280, 860, 0.22, 'sine', 0.11);
      tone(420, 1180, 0.28, 'triangle', 0.07, 0.04);
      noiseBurst(0.24, 0.09, 1800, 0.02);
    },
    heal: () => {
      tone(523.25, 523.25, 0.22, 'sine', 0.1, 0);
      tone(659.25, 659.25, 0.24, 'sine', 0.1, 0.07);
      tone(783.99, 783.99, 0.34, 'triangle', 0.11, 0.14);
    },
    crit: () => {
      tone(523.25, 523.25, 0.18, 'triangle', 0.14, 0);
      tone(659.25, 659.25, 0.18, 'triangle', 0.14, 0.08);
      tone(783.99, 783.99, 0.22, 'triangle', 0.15, 0.16);
      tone(1046.5, 1046.5, 0.48, 'triangle', 0.17, 0.24);
      noiseBurst(0.18, 0.12, 2600, 0.22);
    },
    fumble: () => {
      tone(290, 210, 0.2, 'sawtooth', 0.09, 0);
      tone(205, 120, 0.35, 'sawtooth', 0.1, 0.14);
    },
    turn: () => {
      tone(660, 660, 0.22, 'sine', 0.08, 0);
      tone(880, 880, 0.3, 'triangle', 0.07, 0.09);
    },
    miss: () => {
      noiseBurst(0.09, 0.07, 1600);
      tone(320, 180, 0.12, 'sine', 0.05);
    }
  };

  root.RealmsSFX = SFX;
})(typeof self !== 'undefined' ? self : this);
