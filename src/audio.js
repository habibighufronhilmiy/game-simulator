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

// petikan seperti kecapi (Karplus-Strong)
function pluck(freq, dur = 1.4, gain = 0.04) {
  if (muted) return;
  try {
    const c = ac();
    const sr = c.sampleRate;
    const len = Math.floor(sr * dur);
    const buf = c.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    const period = Math.max(2, Math.floor(sr / freq));
    for (let i = 0; i < period; i++) data[i] = Math.random() * 2 - 1;
    for (let i = period; i < len; i++) {
      const a = data[i - period];
      const b = i - period - 1 >= 0 ? data[i - period - 1] : 0;
      data[i] = 0.996 * 0.5 * (a + b);
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    g.gain.value = gain;
    src.connect(g).connect(bus(c, 'music'));
    src.start();
  } catch {
    /* audio opsional */
  }
}

// nada tiup lembut seperti suling
function flute(freq, dur = 1.6, gain = 0.018) {
  if (muted) return;
  try {
    const c = ac();
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.value = freq;
    const lfo = c.createOscillator();
    lfo.frequency.value = 5;
    const lfoGain = c.createGain();
    lfoGain.gain.value = 4;
    lfo.connect(lfoGain).connect(o.frequency);
    const g = c.createGain();
    g.gain.setValueAtTime(0, c.currentTime);
    g.gain.linearRampToValueAtTime(gain, c.currentTime + 0.09);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g).connect(bus(c, 'music'));
    o.start();
    lfo.start();
    o.stop(c.currentTime + dur);
    lfo.stop(c.currentTime + dur);
  } catch {
    /* audio opsional */
  }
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
    const n1 = PENTA[Math.floor(Math.random() * PENTA.length)] / (night ? 4 : 2);
    const n2 = PENTA[Math.floor(Math.random() * PENTA.length)];
    pluck(n1, 1.8, night ? 0.03 : 0.045);
    setTimeout(() => flute(n1 * 1.5, 1.8, night ? 0.012 : 0.018), 500);
    setTimeout(() => pluck(n2 / 2, 1.4, 0.03), 1500);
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
