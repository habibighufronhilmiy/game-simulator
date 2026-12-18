// Efek suara prosedural lewat WebAudio. Tanpa file audio sama sekali.

let ctx = null;
let muted = false;
try {
  muted = localStorage.getItem('ss-muted') === '1';
} catch {
  /* storage diblokir */
}

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// bus volume terpisah untuk musik dan efek suara
let sfxBus = null;
let musicBus = null;
const vol = { sfx: 0.8, music: 0.5 };
try {
  vol.sfx = Number(localStorage.getItem('ss-sfx-vol') ?? 0.8);
  vol.music = Number(localStorage.getItem('ss-music-vol') ?? 0.5);
} catch {
  /* storage diblokir */
}

function bus(c, kind) {
  if (kind === 'music') {
    if (!musicBus) {
      musicBus = c.createGain();
      musicBus.gain.value = vol.music;
      musicBus.connect(c.destination);
    }
    return musicBus;
  }
  if (!sfxBus) {
    sfxBus = c.createGain();
    sfxBus.gain.value = vol.sfx;
    sfxBus.connect(c.destination);
  }
  return sfxBus;
}

export function getVolumes() {
  return { ...vol };
}

export function setVolume(kind, v) {
  const value = Math.max(0, Math.min(1, v));
  vol[kind] = value;
  try {
    localStorage.setItem(kind === 'music' ? 'ss-music-vol' : 'ss-sfx-vol', String(value));
  } catch {
    /* storage diblokir */
  }
  const node = kind === 'music' ? musicBus : sfxBus;
  if (node) node.gain.value = value;
}

function tone({ freq = 440, dur = 0.12, type = 'sine', gain = 0.12, slide = 0, bus: busKind = 'sfx' }) {
  if (muted) return;
  try {
    const c = ac();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), c.currentTime + dur);
    g.gain.setValueAtTime(gain, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g).connect(bus(c, busKind));
    o.start();
    o.stop(c.currentTime + dur);
  } catch {
    /* audio tidak penting untuk jalan; abaikan */
  }
}

export const sfx = {
  blip: () => tone({ freq: 720, dur: 0.03, type: 'square', gain: 0.02 }),
  click: () => tone({ freq: 520, dur: 0.05, type: 'square', gain: 0.04 }),
  open: () => tone({ freq: 360, dur: 0.08, type: 'triangle', gain: 0.06 }),
  step: () => tone({ freq: 110 + Math.random() * 40, dur: 0.05, type: 'triangle', gain: 0.015 }),
  coin: () => {
    tone({ freq: 880, dur: 0.08, type: 'triangle', gain: 0.08 });
    setTimeout(() => tone({ freq: 1320, dur: 0.12, type: 'triangle', gain: 0.08 }), 70);
  },
  lose: () => tone({ freq: 240, dur: 0.28, type: 'sawtooth', gain: 0.06, slide: -140 }),
  splash: () => tone({ freq: 320, dur: 0.18, type: 'sine', gain: 0.06, slide: -220 }),
  catch: () => {
    tone({ freq: 520, dur: 0.1, type: 'triangle', gain: 0.07 });
    setTimeout(() => tone({ freq: 780, dur: 0.12, type: 'triangle', gain: 0.07 }), 90);
  },
};

// ---------- musik latar & ambience (prosedural) ----------

const PENTA = [261.63, 293.66, 329.63, 392.0, 440.0];
let ambienceOn = false;
let ambTimer = null;
let mood = 'day';

export function setMood(m) {
  mood = m === 'night' ? 'night' : 'day';
}

function bird() {
  const f = 1800 + Math.random() * 900;
  tone({ freq: f, dur: 0.07, type: 'sine', gain: 0.02, slide: 300, bus: 'music' });
  setTimeout(() => tone({ freq: f + 250, dur: 0.09, type: 'sine', gain: 0.018, slide: -150, bus: 'music' }), 110);
}

function cricket() {
  for (let i = 0; i < 3; i++) {
    setTimeout(() => tone({ freq: 4200, dur: 0.025, type: 'sine', gain: 0.006, bus: 'music' }), i * 80);
  }
}

function scheduleAmbience() {
  if (!ambienceOn) return;
  if (!muted) {
    const night = mood === 'night';
    const base = PENTA[Math.floor(Math.random() * PENTA.length)] / (night ? 4 : 2);
    tone({ freq: base, dur: 3.2, type: 'sine', gain: night ? 0.015 : 0.02, bus: 'music' });
    setTimeout(() => tone({ freq: base * 1.5, dur: 2.4, type: 'sine', gain: 0.012, bus: 'music' }), 700);
    if (night) {
      if (Math.random() < 0.6) setTimeout(cricket, 1000 + Math.random() * 2000);
    } else if (Math.random() < 0.4) {
      setTimeout(bird, 1200 + Math.random() * 1500);
    }
  }
  ambTimer = setTimeout(scheduleAmbience, 4000 + Math.random() * 3500);
}

// dipanggil setelah gesture pertama (tombol Mulai)
export function startAmbience() {
  if (ambienceOn) return;
  ambienceOn = true;
  scheduleAmbience();
}

export function stopAmbience() {
  ambienceOn = false;
  clearTimeout(ambTimer);
}

export function isMuted() {
  return muted;
}

export function setMuted(m) {
  muted = m;
  try {
    localStorage.setItem('ss-muted', m ? '1' : '0');
  } catch {
    /* storage diblokir */
  }
}
