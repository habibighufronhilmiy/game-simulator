import * as THREE from 'three';
import './style.css';
import { buildWorld, updateWorld, setDulVisit, setWeather } from './world.js';
import { Player } from './player.js';
import {
  S,
  MAX_DAY,
  newGame,
  load,
  save,
  sleep,
  advanceTime,
  pickFish,
  speedMult,
  checkEnding,
  applyEffect,
  storageError,
  recordEnding,
  normalizeSave,
  SAVE_KEY,
  clearSave,
  addTemptation,
  addHope,
  addSelf,
  addBond,
  sellFish,
  fishStockValue,
  fishStockCount,
  completeGoal,
  goalDone,
  rollGoals,
  pastRandomSeen,
  rememberRandomSeen,
} from './state.js';
import { EVENTS, RANDOM_EVENTS, fmt } from './data.js';
import * as ui from './ui.js';
import { isMuted, setMuted, sfx, startAmbience, stopAmbience, getVolumes, setVolume, setMood } from './audio.js';
import { ViewModel } from './viewmodel.js';
import { tr, getLang, setLang } from './i18n.js';

// ---------- setup 3D ----------

const app = document.getElementById('app');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true });
} catch {
  document.getElementById('boot')?.remove();
  const el = document.createElement('div');
  el.id = 'webgl-fallback';
  el.innerHTML = '😢 Browser ini tidak mendukung WebGL.<br>Coba Chrome/Firefox terbaru atau aktifkan akselerasi grafis.';
  document.body.appendChild(el);
  throw new Error('WebGL tidak tersedia');
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.domElement.style.touchAction = 'none';
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 300);
camera.rotation.order = 'YXZ';
const { interactables, colliders } = buildWorld(scene);
const player = new Player(scene);
player.group.visible = false; // kamera orang pertama
scene.add(camera);
const viewmodel = new ViewModel(camera);

// kualitas grafis (bisa diubah di menu jeda)
let quality = 'high';
try {
  quality = localStorage.getItem('ss-quality') || (matchMedia('(pointer: coarse)').matches ? 'low' : 'high');
} catch {
  /* storage diblokir */
}

function applyQuality(q) {
  quality = q;
  try {
    localStorage.setItem('ss-quality', q);
  } catch {
    /* storage diblokir */
  }
  renderer.shadowMap.enabled = q === 'high';
  renderer.setPixelRatio(q === 'high' ? Math.min(window.devicePixelRatio, 2) : 1);
  renderer.setSize(window.innerWidth, window.innerHeight);
  scene.traverse((o) => {
    if (!o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach((m) => (m.needsUpdate = true));
  });
}
applyQuality(quality);

// ukuran teks (aksesibilitas): normal / besar / sangat besar
let textSize = 'normal';
try {
  textSize = localStorage.getItem('ss-textsize') || (localStorage.getItem('ss-bigtext') === '1' ? 'big' : 'normal');
} catch {
  /* storage diblokir */
}
function applyTextSize(v) {
  textSize = ['normal', 'big', 'xl'].includes(v) ? v : 'normal';
  document.body.classList.toggle('big-text', textSize !== 'normal');
  document.body.classList.toggle('xl-text', textSize === 'xl');
  try {
    localStorage.setItem('ss-textsize', textSize);
  } catch {
    /* storage diblokir */
  }
}
applyTextSize(textSize);

// deadzone gamepad
let padDeadzone = 0.15;
try {
  padDeadzone = Number(localStorage.getItem('ss-deadzone') ?? 0.15);
} catch {
  /* storage diblokir */
}
function applyDeadzone(v) {
  padDeadzone = v;
  try {
    localStorage.setItem('ss-deadzone', String(v));
  } catch {
    /* storage diblokir */
  }
}

// mode foto: sembunyikan HUD & tangan
let photoMode = false;
function togglePhoto() {
  photoMode = !photoMode;
  document.body.classList.toggle('photo', photoMode);
  viewmodel.group.visible = !photoMode;
}

// kurangi gerakan (head-bob & getar kamera)
let reduceMotion = false;
try {
  reduceMotion = localStorage.getItem('ss-reduce-motion') === '1';
} catch {
  /* storage diblokir */
}
function applyReduceMotion(v) {
  reduceMotion = v;
  try {
    localStorage.setItem('ss-reduce-motion', v ? '1' : '0');
  } catch {
    /* storage diblokir */
  }
}

addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- state runtime ----------

let started = false;
let ended = false;
let flowBusy = false;
let eventBusy = false;
let near = null;
let warnedStorage = false;
let stepT = 0;
let padInteract = false;
let padPause = false;
let perfFrames = 0;
let perfTime = 0;
let autoLowered = false;
const keys = {};

// kamera FPP
let yaw = 0;
let pitch = -0.05;
let sens = 1;
// tombol bisa diubah pemain
const keysCfg = { interact: 'KeyE', phone: 'KeyP' };
try {
  Object.assign(keysCfg, JSON.parse(localStorage.getItem('ss-keys') || '{}'));
} catch {
  /* storage diblokir */
}
let remapTarget = null;
const keyLabel = (code) => String(code).replace(/^Key/, '').replace(/^Digit/, '').replace('Space', 'Spasi');

// warna ramah buta warna
let colorblind = false;
try {
  colorblind = localStorage.getItem('ss-cb') === '1';
} catch {
  /* storage diblokir */
}
function applyColorblind(v) {
  colorblind = v;
  document.body.classList.toggle('cb', v);
  try {
    localStorage.setItem('ss-cb', v ? '1' : '0');
  } catch {
    /* storage diblokir */
  }
}
applyColorblind(colorblind);

try {
  sens = Number(localStorage.getItem('ss-sens')) || 1;
} catch {
  /* storage diblokir */
}
const PITCH_MIN = -1.15;
const PITCH_MAX = 0.75;

// getar kamera saat kejadian besar
let shakeT = 0;
let shakeMag = 1;
function shake(mag = 1) {
  if (reduceMotion) return;
  shakeT = 0.35;
  shakeMag = mag;
}

function clampPitch() {
  pitch = Math.max(PITCH_MIN, Math.min(PITCH_MAX, pitch));
}

addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.repeat) return;
  if (remapTarget) {
    e.preventDefault();
    const reserved = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Space', 'Escape', 'KeyH'];
    const usedByOther = Object.entries(keysCfg).some(([k, v]) => k !== remapTarget && v === e.code);
    if (e.code === 'Escape') {
      /* batal */
    } else if (reserved.includes(e.code) || usedByOther) {
      ui.toast(tr('Tombol itu sudah dipakai. Coba tombol lain.', 'That key is already used. Try another.'));
    } else {
      keysCfg[remapTarget] = e.code;
      try {
        localStorage.setItem('ss-keys', JSON.stringify(keysCfg));
      } catch {
        /* storage diblokir */
      }
      ui.toast(tr('Tombol diganti.', 'Key changed.'));
    }
    remapTarget = null;
    return;
  }
  if (e.code === keysCfg.interact) tryInteract();
  if (e.code === keysCfg.phone) togglePhone();
  if (e.code === 'KeyH') togglePhoto();
  const slotIdx = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8'].indexOf(e.code);
  if (slotIdx >= 0) {
    const slot = ui.getHotbar()[slotIdx];
    if (slot) ui.selectSlot(slot);
  }
  if (e.code === 'Escape') {
    const phone = document.getElementById('phone-layer');
    if (phone.classList.contains('open')) {
      ui.closePhone();
      return;
    }
    if (ui.isPauseOpen()) {
      ui.closePause();
      return;
    }
    if (document.getElementById('dialog-layer').classList.contains('open')) return;
    if (document.getElementById('mg-layer').classList.contains('open')) return;
    openPause();
  }
});
addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

// lihat sekeliling: pointer lock di desktop, drag di canvas, geser di HP
const canvas = renderer.domElement;
canvas.addEventListener('click', () => {
  if (!started || ended || ui.isBusy()) return;
  if (document.pointerLockElement !== canvas) {
    try {
      canvas.requestPointerLock?.();
    } catch {
      /* browser bisa menolak; drag tetap jalan */
    }
  }
});

let dragging = false;
let dragX = 0;
let dragY = 0;
canvas.addEventListener('mousedown', (e) => {
  dragging = true;
  dragX = e.clientX;
  dragY = e.clientY;
});
addEventListener('mouseup', () => (dragging = false));

let lookId = null;
let lookX = 0;
let lookY = 0;
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch') return;
  lookId = e.pointerId;
  lookX = e.clientX;
  lookY = e.clientY;
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== lookId) return;
  yaw -= (e.clientX - lookX) * 0.006 * sens;
  pitch -= (e.clientY - lookY) * 0.006 * sens;
  clampPitch();
  lookX = e.clientX;
  lookY = e.clientY;
});
canvas.addEventListener('pointerup', (e) => {
  if (e.pointerId === lookId) lookId = null;
});
canvas.addEventListener('pointercancel', () => (lookId = null));

addEventListener('mousemove', (e) => {
  if (document.pointerLockElement === canvas) {
    yaw -= e.movementX * 0.0022 * sens;
    pitch -= e.movementY * 0.0022 * sens;
    clampPitch();
  } else if (dragging) {
    yaw -= (e.clientX - dragX) * 0.005 * sens;
    pitch -= (e.clientY - dragY) * 0.005 * sens;
    clampPitch();
    dragX = e.clientX;
    dragY = e.clientY;
  }
});

function beginRemap(target) {
  remapTarget = target;
  ui.toast(tr('Tekan tombol baru...', 'Press the new key...'));
}

function openPause() {
  if (!started || ended) return;
  const vols = getVolumes();
  ui.openPause({
    sens,
    muted: isMuted(),
    quality,
    musicVol: vols.music,
    sfxVol: vols.sfx,
    bigText: textSize,
    reduceMotion,
    colorblind,
    keys: { interact: keyLabel(keysCfg.interact), phone: keyLabel(keysCfg.phone) },
    lang: getLang(),
    deadzone: padDeadzone,
    onSens: (v) => {
      sens = v;
      try {
        localStorage.setItem('ss-sens', String(v));
      } catch {
        /* storage diblokir */
      }
    },
    onMute: (m) => setMuted(m),
    onQuality: (q) => applyQuality(q),
    onMusic: (v) => setVolume('music', v),
    onSfx: (v) => setVolume('sfx', v),
    onBigText: (v) => applyTextSize(v),
    onDeadzone: (v) => applyDeadzone(v),
    onReduceMotion: (v) => applyReduceMotion(v),
    onColorblind: (v) => applyColorblind(v),
    onRemap: (target) => {
      ui.closePause();
      beginRemap(target);
    },
    onLang: (l) => {
      setLang(l);
      ui.closePause();
      openPause();
    },
    onExport: exportSave,
    onImport: importSave,
    onMenu: returnToMenu,
  });
}

function exportSave() {
  save();
  const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sunda-simulator-hari-${S.day}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function importSave(text) {
  let data = null;
  try {
    data = normalizeSave(JSON.parse(text));
  } catch {
    data = null;
  }
  if (!data) {
    ui.toast(tr('File save tidak valid.', 'Invalid save file.'));
    return;
  }
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    ui.toast(tr('Gagal menyimpan save.', 'Failed to store save.'));
    return;
  }
  ui.closePause();
  started = false;
  startGame(true);
  ui.toast(tr('Save berhasil diimpor.', 'Save imported.'));
}

function returnToMenu() {
  save();
  ui.closePause();
  ui.closePhone();
  started = false;
  ended = false;
  stopAmbience();
  ui.showStart(startGame);
}

function togglePhone() {
  const phone = document.getElementById('phone-layer');
  if (phone.classList.contains('open')) {
    ui.closePhone();
    return;
  }
  if (!started || ended) return;
  if (document.getElementById('dialog-layer').classList.contains('open')) return;
  if (document.getElementById('mg-layer').classList.contains('open')) return;
  ui.openPhone('home');
}

function tryInteract() {
  if (!started || ended || flowBusy || ui.isBusy()) return;
  if (near) {
    interact(near.id);
    return;
  }
  useSelected();
}

// Memakai item hotbar saat tidak ada objek di dekat.
function useSelected() {
  const item = ui.getSelected();
  if (item === 'phone') {
    togglePhone();
  } else if (item === 'rod') {
    ui.toast(tr('Dekati kolam untuk memancing.', 'Get close to the pond to fish.'));
  } else if (item === 'cup') {
    if (S.bag.coffee > 0) {
      S.bag.coffee -= 1;
      S.energy = Math.min(100, S.energy + 20);
      sfx.click();
      ui.toast(tr('Kopi diminum. +20 energi.', 'Coffee drunk. +20 energy.'));
    } else {
      ui.toast(tr('Belum punya kopi. Beli di warung.', 'No coffee yet. Buy it at the warung.'));
    }
  } else if (item === 'money') {
    ui.openPhone('bank');
  } else if (item === 'kitab') {
    if (S.today.read) {
      ui.toast(tr('Sudah baca hari ini.', 'Already read today.'));
      return;
    }
    S.today.read = true;
    addSelf(2);
    ui.toast(tr('Baca kitab sebentar. +2 kendali diri.', 'Read for a bit. +2 self-control.'));
  } else if (item === 'coconut') {
    if (S.bag.coconut > 0) {
      S.bag.coconut -= 1;
      S.energy = Math.min(100, S.energy + 10);
      sfx.click();
      ui.toast(tr('Kelapa muda diminum. +10 energi.', 'Fresh coconut drunk. +10 energy.'));
    } else {
      ui.toast(tr('Belum ada kelapa. Panjat pohon kelapa.', 'No coconuts yet. Climb the coconut tree.'));
    }
  } else if (item === 'fish') {
    ui.toast(
      tr(
        `${fishStockCount()} ekor di keranjang, nilai Rp ${fmt(fishStockValue())}`,
        `${fishStockCount()} fish in the basket, worth Rp ${fmt(fishStockValue())}`
      )
    );
  } else if (item === 'bag') {
    ui.openPhone('jurnal');
  }
}

// ---------- alur interaksi ----------

async function interact(id) {
  flowBusy = true;
  try {
    if (id !== 'rumah' && S.clock >= 23 * 60 + 59) {
      await ui.playDialog([
        {
          who: '',
          text: tr(
            'Hari sudah malam, Bapak ngantuk berat. Tidur dulu di rumah, besok lanjut.',
            'It is late and Bapak is very sleepy. Sleep at home first, continue tomorrow.'
          ),
        },
      ]);
      return;
    }
    if (id === 'mancing') await mancingFlow();
    else if (id === 'warung') await warungFlow();
    else if (id === 'rumah') await rumahFlow();
    else if (id === 'pasar') await pasarFlow();
    else if (id === 'warga') await wargaFlow();
    else if (id === 'sawah') await sawahFlow();
    else if (id === 'ayam') await ayamFlow();
    else if (id === 'kelapa') await kelapaFlow();
    else if (id === 'bangku') await bangkuFlow();
    else if (id === 'pesantren') await pesantrenFlow();
  } finally {
    flowBusy = false;
    if (!ended) save();
  }
}

function tip(flag, msg) {
  if (S.flags[flag]) return;
  S.flags[flag] = true;
  ui.toast(msg);
}

async function pasarFlow() {
  tip('tip_pasar', tr('Jual ikan di sini; harga berubah tiap hari.', 'Sell fish here; prices change daily.'));
  for (;;) {
    const stock = Object.values(S.fishStock).reduce((a, b) => a + b, 0);
    const i = await ui.playChoice(
      [{ who: 'Penjual pasar', text: 'Pasar ramai euy. Mau apa?', en: 'The market is busy. What will it be?' }],
      [
        { label: tr('Belanja (buka toko)', 'Shop (open store)') },
        {
          label: tr('Bantu angkut barang', 'Help carry goods'),
          sub: S.jobToday ? tr('sudah kerja hari ini', 'already worked today') : tr('+Rp 40.000, -15 energi', '+Rp 40,000, -15 energy'),
        },
        {
          label: tr('Ngojek', 'Ride-hailing'),
          sub: !S.items.motor
            ? tr('butuh motor', 'needs a scooter')
            : S.ojekToday
              ? tr('sudah hari ini', 'already today')
              : tr('+Rp 25.000', '+Rp 25,000'),
        },
        {
          label: tr(`Jual ikan (${stock} ekor)`, `Sell fish (${stock})`),
          sub: stock ? `Rp ${fmt(fishStockValue())}` : tr('keranjang kosong', 'basket empty'),
        },
        { label: tr('Balik', 'Leave') },
      ]
    );
    if (i === 4) return;
    if (i === 0) {
      ui.openPhone('toko');
      return;
    }
    if (i === 1) {
      if (S.jobToday) {
        await ui.playDialog([{ who: 'Penjual pasar', text: 'Hari ini sudah kerja. Besok lagi atuh.', en: 'You already worked today. Tomorrow, then.' }]);
        continue;
      }
      if (S.energy < 15) {
        await ui.playDialog([{ who: 'Penjual pasar', text: 'Badan capek? Tidur heula atuh.', en: 'Tired? Go sleep first.' }]);
        continue;
      }
      S.jobToday = true;
      S.energy -= 15;
      S.money += 40000;
      addTemptation(-8);
      advanceTime(120);
      sfx.coin();
      ui.floatText('+Rp 40.000');
      await ui.playDialog([
        { who: 'Penjual pasar', text: 'Hatur nuhun! Ini upahnya. Keringat mah berkah.', en: 'Thank you! Here is your pay. Sweat is a blessing.' },
      ]);
      continue;
    }
    if (i === 2) {
      if (!S.items.motor) {
        await ui.playDialog([{ who: 'Penjual pasar', text: 'Ngojek mah kudu boga motor heula, Aa.', en: 'You need a scooter for ride-hailing, Aa.' }]);
        continue;
      }
      if (S.ojekToday) {
        await ui.playDialog([{ who: 'Penjual pasar', text: 'Hari ini sudah narik. Istirahat atuh.', en: 'You already drove today. Rest.' }]);
        continue;
      }
      S.ojekToday = true;
      S.energy -= 10;
      S.money += 25000;
      advanceTime(60);
      sfx.coin();
      ui.floatText('+Rp 25.000');
      await ui.playDialog([{ who: 'Penumpang', text: 'Nuhun, Bang! Jalan sekali deui ka pasar.', en: 'Thanks, Bang! One more trip to the market.' }]);
      continue;
    }
    if (i === 3) {
      if (!stock) {
        await ui.playDialog([{ who: 'Penjual ikan', text: 'Keranjangna kosong, Aa. Mancing heula di kolam.', en: 'Your basket is empty, Aa. Go fish first.' }]);
        continue;
      }
      const total = sellFish();
      sfx.coin();
      ui.floatText(`+Rp ${fmt(total)}`);
      await ui.playDialog([
        {
          who: 'Penjual ikan',
          text: tr(`Ikan na dijual Rp ${fmt(total)}. Harga poé ieu alus!`, `Sold for Rp ${fmt(total)}. Good price today!`),
        },
      ]);
    }
  }
}

async function wargaFlow() {  const lines = [
    {
      who: 'Kang Iwan',
      text: 'Aa Ujang! Kumaha? Hirup mah sakali, komo lamun meunang dadu mah... tapi inget, dadu mah sok wani-wani.',
      en: 'Aa Ujang! How goes it? You only live once, especially when the dice are hot... but remember, dice are fickle.',
    },
    {
      who: 'Kang Iwan',
      text: 'Teteh masih di Taiwan? Hatur nuhun atuh, awewe mah kuat kudu dihargaan.',
      en: 'Teteh is still in Taiwan? Be grateful — women are strong and deserve respect.',
    },
    {
      who: 'Kang Iwan',
      text: 'Dul ayeuna geus hafal sabaraha juz? Budak mah mun dipikanyaah, bageur.',
      en: 'How many juz has Dul memorized now? A child who is loved grows up good.',
    },
  ];
  S.today.talk = true;
  addTemptation(-1);
  addBond('iwan', 2);
  await ui.playDialog([lines[Math.floor(Math.random() * lines.length)]]);
}

async function sawahFlow() {
  if (S.today.harvest) {
    await ui.playDialog([{ who: 'Petani', text: 'Hari ini sudah panen. Besok lagi atuh.', en: 'Already harvested today. Tomorrow, then.' }]);
    return;
  }
  const i = await ui.playChoice(
    [{ who: 'Petani', text: 'Sawah ieu keur panen. Bantos sakedap?', en: 'The rice field is being harvested. Lend a hand?' }],
    [
      { label: tr('Bantu panen (+Rp 25.000)', 'Help harvest (+Rp 25,000)'), sub: tr('-10 energi, +2 jam', '-10 energy, +2 hours') },
      { label: tr('Lihat-lihat saja', 'Just look around') },
      { label: tr('Balik', 'Leave') },
    ]
  );
  if (i === 2) return;
  if (i === 1) {
    addSelf(1);
    await ui.playDialog([
      { who: '', text: 'Angin sepoi-sepoi. Padi menguning. Hati tenang sakedap.', en: 'A soft breeze. Golden rice. A calm moment.' },
    ]);
    return;
  }
  if (S.energy < 10) {
    await ui.playDialog([{ who: 'Petani', text: 'Badan capek? Tidur heula.', en: 'Tired? Sleep first.' }]);
    return;
  }
  S.today.harvest = true;
  S.energy -= 10;
  S.money += 25000;
  advanceTime(120);
  sfx.coin();
  ui.floatText('+Rp 25.000');
  await ui.playDialog([{ who: 'Petani', text: 'Hatur nuhun! Ieu bagian Aa.', en: 'Thank you! Here is your share.' }]);
}

async function ayamFlow() {
  if (S.today.feed) {
    await ui.playDialog([{ who: '', text: 'Ayam-ayam sudah kenyang.', en: 'The chickens are full already.' }]);
    return;
  }
  const i = await ui.playChoice(
    [{ who: '', text: 'Ayam-ayam berkumpul, seperti menunggu sesuatu.', en: 'The chickens gather, as if waiting for something.' }],
    [
      { label: tr('Kasih makan (Rp 2.000)', 'Feed them (Rp 2,000)'), sub: tr('+harapan, +kendali', '+hope, +self') },
      { label: tr('Kejar-kejar ayam', 'Chase the chickens') },
      { label: tr('Balik', 'Leave') },
    ]
  );
  if (i === 2) return;
  if (i === 1) {
    addSelf(1);
    advanceTime(10);
    await ui.playDialog([{ who: '', text: 'Ayam berlarian. Bapak ketawa sendiri.', en: 'The chickens scatter. Bapak laughs alone.' }]);
    return;
  }
  if (S.money < 2000) {
    await ui.playDialog([{ who: '', text: 'Tidak punya uang untuk makan ayam.', en: 'No money to feed the chickens.' }]);
    return;
  }
  S.money -= 2000;
  S.today.feed = true;
  addHope(1);
  addSelf(1);
  advanceTime(15);
  await ui.playDialog([
    { who: '', text: 'Ayam makan lahap. Telur besok pasti banyak.', en: 'The chickens eat eagerly. Eggs tomorrow, surely.' },
  ]);
}

async function kelapaFlow() {
  if (S.today.coconut) {
    await ui.playDialog([{ who: '', text: 'Kelapa hari ini sudah cukup.', en: 'Enough coconuts for today.' }]);
    return;
  }
  const i = await ui.playChoice(
    [{ who: '', text: 'Pohon kelapa tinggi menjulang.', en: 'The coconut palm towers above.' }],
    [
      { label: tr('Panjat & jual kelapa (Rp 10.000)', 'Climb & sell coconuts (Rp 10,000)'), sub: tr('-8 energi', '-8 energy') },
      { label: tr('Bawa pulang 2 kelapa', 'Take home 2 coconuts'), sub: tr('minum nanti dari hotbar', 'drink later from hotbar') },
      { label: tr('Minum kelapa muda (+15 energi)', 'Drink fresh coconut (+15 energy)') },
      { label: tr('Balik', 'Leave') },
    ]
  );
  if (i === 3) return;
  if (i === 0) {
    if (S.energy < 8) {
      await ui.playDialog([{ who: '', text: 'Tidak kuat memanjat hari ini.', en: 'Not strong enough to climb today.' }]);
      return;
    }
    S.energy -= 8;
    S.money += 10000;
    advanceTime(45);
    sfx.coin();
    ui.floatText('+Rp 10.000');
    await ui.playDialog([{ who: '', text: 'Turun membawa kelapa. Laku Rp 10.000.', en: 'Down with coconuts. Sold for Rp 10,000.' }]);
  } else if (i === 1) {
    S.bag.coconut += 2;
    await ui.playDialog([{ who: '', text: 'Dua kelapa dibawa pulang. Minum dari hotbar nomor 6.', en: 'Two coconuts brought home. Drink them from hotbar slot 6.' }]);
  } else {
    S.energy = Math.min(100, S.energy + 15);
    advanceTime(15);
    await ui.playDialog([{ who: '', text: 'Kelapa muda seger. Badan merasa lebih baik.', en: 'Fresh coconut. Feeling better.' }]);
  }
  S.today.coconut = true;
}

async function bangkuFlow() {
  if (S.today.rest >= 2) {
    await ui.playDialog([{ who: '', text: 'Sudah cukup istirahat. Ayo bergerak.', en: 'Enough rest. Time to move.' }]);
    return;
  }
  S.today.rest += 1;
  S.energy = Math.min(100, S.energy + 8);
  advanceTime(30);
  await ui.playDialog([{ who: '', text: 'Duduk di bangku, melihat kolam. Tenang.', en: 'Sitting on the bench, watching the pond. Calm.' }]);
}

async function mancingFlow() {
  if (S.energy < 10) {
    await ui.playDialog([
      {
        who: '',
        text: tr('Badan pegel euy. Tidur dulu di rumah, atau nyetel kopi di warung.', 'I am sore. Sleep at home, or get coffee at the stall.'),
      },
    ]);
    return;
  }
  advanceTime(30);
  S.energy -= 10;
  const fish = pickFish();
  const success = await ui.fishingGame(fish.difficulty ?? 0.3);
  if (success) {
    S.fishStock[fish.name] = (S.fishStock[fish.name] || 0) + 1;
    S.collection[fish.name] = (S.collection[fish.name] || 0) + 1;
    S.skill.fishing = (S.skill.fishing || 0) + 1;
    S.today.casts += 1;
    addTemptation(-4);
    sfx.catch();
    shake(0.4);
    ui.toast(tr(`${fish.name} masuk keranjang!`, `${fish.nameEn} added to your basket!`));
    await ui.playDialog([
      {
        who: '',
        text: tr(
          `Hoki! ${fish.name} segede lengan. Bawa ke pasar buat dijual.`,
          `Lucky! A ${fish.nameEn} the size of your arm. Take it to the market to sell.`
        ),
      },
    ]);
  } else {
    addTemptation(1);
    await ui.playDialog([
      {
        who: '',
        text: tr('Ikan kabur. Sabar, di kolam mah semua orang pernah zonk.', 'The fish got away. Patience — everyone blanks at the pond.'),
      },
    ]);
  }
}

async function warungFlow() {
  for (;;) {
    const i = await ui.playChoice(
      [{ who: 'Mang Ocit', text: 'Eh Aa Ujang! Nyetel kopi heula, atawa dadu?', en: 'Eh Aa Ujang! Coffee first, or dice?' }],
      [
        { label: 'Nyetel kopi (Rp 10.000)', en: 'Order coffee (Rp 10,000)', sub: tr('+20 energi', '+20 energy') },
        { label: 'Kopi bungkus (Rp 8.000)', en: 'Coffee to go (Rp 8,000)', sub: tr('simpan di tas', 'keep it for later') },
        { label: 'Main dadu', en: 'Play dice', sub: tr('menang dibayar 1,8x', 'wins pay 1.8x') },
        { label: 'Ngobrol', en: 'Chat' },
        {
          label: tr('Jaga warung', 'Tend the warung'),
          sub: S.warungToday ? tr('sudah hari ini', 'already today') : tr('+Rp 30.000, -15 energi', '+Rp 30,000, -15 energy'),
        },
        { label: 'Balik', en: 'Leave' },
      ]
    );
    if (i === 5) return;
    if (i === 0) {
      if (S.money < 10000) {
        await ui.playDialog([{ who: 'Mang Ocit', text: 'Duitna teu aya euy. Mancing heula atuh!', en: 'No money, euy. Go fishing first!' }]);
        continue;
      }
      S.money -= 10000;
      S.energy = Math.min(100, S.energy + 20);
      S.today.coffee = true;
      addTemptation(-2);
      await ui.playDialog([
        {
          who: 'Mang Ocit',
          text: 'Kopi panas! Tambah semangat, kurang rezeki mah urusan belakang.',
          en: 'Hot coffee! More spirit; less fortune is a later problem.',
        },
      ]);
    } else if (i === 1) {
      if (S.money < 8000) {
        await ui.playDialog([{ who: 'Mang Ocit', text: 'Duitna kurang, Aa.', en: 'Not enough money, Aa.' }]);
        continue;
      }
      S.money -= 8000;
      S.bag.coffee += 1;
      sfx.click();
      await ui.playDialog([
        {
          who: 'Mang Ocit',
          text: 'Kopi bungkus! Minum na mun capek, tina hotbar nomor 3.',
          en: 'Coffee to go! Drink it when tired, from hotbar slot 3.',
        },
      ]);
    } else if (i === 2) {
      await daduFlow();
    } else if (i === 3) {
      S.today.talk = true;
      addTemptation(-2);
      addBond('ocit', 1);
      const lines = [
        {
          who: 'Mang Ocit',
          text: 'Ceunah Teteh di Taiwan, Aa? Sing kuat atuh. Warung mah sok rame mun manehna balik.',
          en: 'Teteh is in Taiwan, Aa? Stay strong. This warung gets busy when she comes home.',
        },
        {
          who: 'Mang Ocit',
          text: 'Judi mah sanajan meunang, kalahna tetep nuturkeun. Tapi teu kunanaon, kopi heula.',
          en: 'Even when gambling wins, losing follows. But never mind, coffee first.',
        },
      ];
      await ui.playDialog([lines[Math.floor(Math.random() * lines.length)]]);
    } else if (i === 4) {
      if (S.warungToday) {
        await ui.playDialog([{ who: 'Mang Ocit', text: 'Hari ini sudah bantu. Istirahat atuh.', en: 'You already helped today. Rest.' }]);
        continue;
      }
      if (S.energy < 15) {
        await ui.playDialog([{ who: 'Mang Ocit', text: 'Badan capek? Kopi heula atuh.', en: 'Tired? Coffee first.' }]);
        continue;
      }
      S.warungToday = true;
      S.energy -= 15;
      S.money += 30000;
      addTemptation(-3);
      addBond('ocit', 2);
      advanceTime(120);
      sfx.coin();
      ui.floatText('+Rp 30.000');
      await ui.playDialog([{ who: 'Mang Ocit', text: 'Warung rame! Ieu upahna. Nuhun, Aa.', en: 'Busy warung! Here is your pay. Thanks, Aa.' }]);
      continue;
    }
  }
}

async function daduFlow() {
  const bets = [10000, 50000, 100000];
  const bi = await ui.playChoice(
    [
      {
        who: 'Mang Ocit',
        text: 'Pasang berapa? Dadu hiji, gede (4-6) atau kecil (1-3). Menang dibayar 1,8x!',
        en: 'How much? One die, big (4-6) or small (1-3). Wins pay 1.8x!',
      },
    ],
    [...bets.map((b) => ({ label: `Rp ${fmt(b)}` })), { label: tr('Batal', 'Cancel') }]
  );
  if (bi === 3) return;
  const bet = bets[bi];
  if (S.money < bet) {
    await ui.playDialog([
      {
        who: 'Mang Ocit',
        text: 'Uangnya kurang Aa. Hayang maen, tapi teu boga duit!',
        en: 'Not enough money, Aa. Want to play, but broke!',
      },
    ]);
    return;
  }
  const pick = await ui.playChoice(
    [{ who: 'Mang Ocit', text: 'Pilih: gede, kecil, atawa tebak angka?', en: 'Pick: big, small, or guess the exact number?' }],
    [
      { label: tr('Gede (4-6)', 'Big (4-6)') },
      { label: tr('Kecil (1-3)', 'Small (1-3)') },
      { label: tr('Tebak angka (5x)', 'Exact number (5x)') },
      { label: tr('Batal', 'Cancel') },
    ]
  );
  if (pick === 3) return;
  let exact = null;
  if (pick === 2) {
    const n = await ui.playChoice(
      [{ who: 'Mang Ocit', text: 'Angka sabaraha?', en: 'Which number?' }],
      [1, 2, 3, 4, 5, 6].map((n) => ({ label: String(n) }))
    );
    exact = n + 1;
  }
  const roll = 1 + Math.floor(Math.random() * 6);
  const faces = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  const win = exact !== null ? roll === exact : pick === 0 ? roll >= 4 : roll <= 3;
  const payout = exact !== null ? bet * 5 : Math.round(bet * 1.8);
  S.money -= bet;
  if (win) S.money += payout;
  addTemptation(win ? 12 : 6);
  S.daysSinceGamble = 0;
  advanceTime(20);
  if (win) {
    sfx.coin();
    ui.floatText(`+Rp ${fmt(payout)}`);
    shake(1.2);
  } else {
    sfx.lose();
    ui.floatText(`-Rp ${fmt(bet)}`, '#e05b4a');
    shake(0.8);
  }
  await ui.playDialog([
    { who: 'Mang Ocit', text: `Dadu: ${faces[roll - 1]} (${roll})`, en: `Die: ${faces[roll - 1]} (${roll})` },
    {
      who: 'Mang Ocit',
      text: win ? `Hoki euy! Menang Rp ${fmt(payout)}.` : `Kalah Rp ${fmt(bet)}. Hmm... sayang atuh.`,
      en: win ? `Lucky! You won Rp ${fmt(payout)}.` : `You lost Rp ${fmt(bet)}. Hmm... too bad.`,
    },
  ]);
}

async function rumahFlow() {
  const i = await ui.playChoice(
    [{ who: '', text: 'Rumah Bapak. Kasur tipis, TV lama, foto Teteh di dinding.', en: "Bapak's house. A thin mattress, an old TV, Teteh's photo on the wall." }],
    [
      { label: tr('Tidur', 'Sleep'), sub: tr('ganti hari, energi penuh', 'next day, full energy') },
      { label: tr('Buka HP', 'Open phone') },
      { label: tr('Keluar', 'Leave') },
    ]
  );
  if (i === 0) {
    const report = sleep();
    await ui.showRecap(report);
    ui.toast(tr(`Hari ${S.day} dimulai.`, `Day ${S.day} begins.`));
    if (S.day > MAX_DAY) return;
    await ui.playDialog([
      {
        who: '',
        text: tr(`Hari ${S.day}. Matahari naik, kolam menunggu, utang juga.`, `Day ${S.day}. The sun rises, the pond waits, and so do the debts.`),
      },
    ]);
  } else if (i === 1) {
    ui.openPhone('home');
  }
}

async function pesantrenFlow() {
  for (;;) {
    const i = await ui.playChoice(
      [{ who: 'Ustadz', text: 'Assalamualaikum, Bapak Ujang. Aya kersa naon?', en: 'Peace be upon you, Bapak Ujang. What brings you here?' }],
      [
        { label: tr('Kirim uang kitab (Rp 50.000)', 'Send book money (Rp 50,000)'), sub: tr('+harapan Dul', '+Dul hope') },
        { label: tr('Kunjungi Dul', 'Visit Dul') },
        { label: tr('Balik', 'Leave') },
      ]
    );
    if (i === 2) return;
    if (i === 0) {
      if (S.money < 50000) {
        await ui.playDialog([{ who: 'Ustadz', text: 'Teu kunanaon, Bapak. Mun aya rezeki, kirimkeun deui.', en: 'That is fine, Bapak. When you have money, send it again.' }]);
        continue;
      }
      S.money -= 50000;
      addHope(8);
      addBond('ustadz', 2);
      advanceTime(30);
      sfx.coin();
      await ui.playDialog([
        { who: 'Ustadz', text: 'Alhamdulillah. Kitabna geura-giru meuli. Dul pasti bungah.', en: 'Alhamdulillah. The book will be bought soon. Dul will be happy.' },
      ]);
      continue;
    }
    addHope(5);
    addBond('ustadz', 1);
    addTemptation(-3);
    advanceTime(60);
    await ui.playDialog([
      { who: 'Dul', text: 'Bapak! Dul geus hafal surah anyar. Bapak ngadamelkeun?', en: 'Bapak! I memorized a new surah. Will you listen?' },
      { who: 'Dul', text: '...Alhamdulillah. Dul bagja Bapak datang.', en: '...Alhamdulillah. I am happy you came.' },
    ]);
  }
}

// ---------- event cerita ----------

async function playEvent(ev) {
  const lines = ev.lines ?? [];
  if (!ev.choices) {
    await ui.playDialog(lines);
    if (ev.effect) applyEffect(ev.effect);
    return;
  }
  const available = ev.choices.filter((c) => !c.cond || c.cond(S));
  const idx = await ui.playChoice(
    lines,
    available.map((c) => ({ label: c.label, en: c.labelEn }))
  );
  const choice = available[idx];
  if (!choice) return;
  const before = { money: S.money, trust: S.trust, hope: S.hope, self: S.self, temptation: S.temptation, debt: S.debt };
  applyEffect(choice.effect);
  // ikon dampak pilihan supaya sebab-akibat terbaca
  const d = (now, was) => Math.round(now - was);
  const signed = (n) => (n > 0 ? `+${n}` : `${n}`);
  const parts = [];
  if (d(S.money, before.money)) {
    const v = d(S.money, before.money);
    parts.push(`💰 ${v > 0 ? '+' : '−'}Rp ${fmt(Math.abs(v))}`);
  }
  if (d(S.trust, before.trust)) parts.push(`❤️ ${signed(d(S.trust, before.trust))}`);
  if (d(S.hope, before.hope)) parts.push(`🎓 ${signed(d(S.hope, before.hope))}`);
  if (d(S.self, before.self)) parts.push(`🧠 ${signed(d(S.self, before.self))}`);
  if (d(S.temptation, before.temptation)) parts.push(`🎲 ${signed(d(S.temptation, before.temptation))}`);
  if (d(S.debt, before.debt)) parts.push(`💸 ${signed(d(S.debt, before.debt))}`);
  ui.showImpact(parts);
  // ditandai setelah efek: kalau tab ditutup saat dialog susulan, efek tidak bisa dobel
  if (!S.seenEvents.includes(ev.id)) S.seenEvents.push(ev.id);
  save();
  if (choice.after) await ui.playDialog(choice.after);
}

async function maybeEvent() {
  if (!started || ended || eventBusy || ui.isBusy() || S.day > MAX_DAY) return;
  const ev = EVENTS.find((e) => S.day >= e.day && !S.seenEvents.includes(e.id) && (!e.cond || e.cond(S)));
  if (ev) {
    eventBusy = true;
    try {
      await playEvent(ev);
      if (!S.seenEvents.includes(ev.id)) S.seenEvents.push(ev.id);
    } finally {
      eventBusy = false;
      save();
    }
    return;
  }
  // satu event acak per hari (hari 1 khusus tutorial), dipilih bertimbang sesuai tag & kondisi
  if (S.randomDay === S.day || S.day < 2) return;
  const pool = RANDOM_EVENTS.filter((e) => !S.randomSeen.includes(e.id) && (!e.cond || e.cond(S)));
  if (!pool.length) return;
  const past = pastRandomSeen();
  const weight = (e) => {
    let w = e.weight ?? 1;
    if (past.includes(e.id)) w *= 0.35; // NG+: utamakan event yang belum pernah dilihat
    if (e.tags?.includes('judi')) w *= 1 + S.temptation / 40;
    if (e.tags?.includes('keluarga')) w *= 1 + (100 - S.trust) / 70;
    if (e.tags?.includes('utang')) w *= S.debt > 0 ? 2.5 : 0.5;
    return w;
  };
  const total = pool.reduce((a, e) => a + weight(e), 0);
  let roll = Math.random() * total;
  let chosen = pool[0];
  for (const e of pool) {
    roll -= weight(e);
    if (roll <= 0) {
      chosen = e;
      break;
    }
  }
  eventBusy = true;
  try {
    await playEvent(chosen);
    S.randomDay = S.day;
    S.randomSeen.push(chosen.id);
    rememberRandomSeen(chosen.id);
  } finally {
    eventBusy = false;
    save();
  }
}

// ---------- ending ----------

function finish(ending) {
  ended = true;
  recordEnding(ending.id);
  ui.setPrompt(null);
  // save utama DAN cadangan dihapus: game tamat tidak boleh dilanjutkan lagi
  clearSave();
  ui.showEnding(ending, () => startGame(false, S.difficulty, true));
}

// ---------- mulai ----------

function startGame(continueSave, difficulty = 'normal', keepMeta = false) {
  // NG+: bawa skill & koleksi dari run sebelumnya
  const meta = keepMeta ? { skill: { ...S.skill }, collection: { ...S.collection } } : null;
  if (continueSave) {
    if (!load()) newGame(difficulty);
  } else {
    newGame(difficulty);
  }
  if (meta) {
    S.skill = meta.skill;
    S.collection = meta.collection;
  }
  if (!S.goals.length) rollGoals();
  started = true;
  ended = false;
  yaw = S.player.yaw;
  pitch = -0.05;
  player.group.position.set(S.player.x, 0, S.player.z);
  ui.syncHotbar();
  ui.selectSlot(S.hotbar || 'rod');
  ui.updateHUD();
  startAmbience();
  if (!continueSave) ui.toast(tr('Klik layar untuk melihat sekeliling (mouse / geser di HP).', 'Click the screen to look around (mouse / drag on phone).'));
}

ui.initUI({ onInteract: tryInteract, onPhone: togglePhone, onPause: openPause });
ui.showStart(startGame);

// autosave berkala + saat tab ditinggal
setInterval(() => {
  if (started && !ended) save();
}, 10000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && started && !ended) save();
});

// ---------- loop ----------

const clock = new THREE.Clock();
let boot = document.getElementById('boot');

function updateNear() {
  if (!started || ended || ui.isBusy()) {
    near = null;
    ui.setPrompt(null);
    return;
  }
  near = null;
  let best = Infinity;
  for (const it of interactables) {
    const d = Math.hypot(player.position.x - it.x, player.position.z - it.z);
    if (d < it.r && d < best) {
      best = d;
      near = it;
    }
  }
  ui.setPrompt(near ? `${keyLabel(keysCfg.interact)} · ${tr(near.label, near.labelEn)}` : null);
}

function updateHint() {  let hint = '';
  if (started && !ended) {
    if (S.temptation >= 70) hint = tr('Godaan judi tinggi! Mancing atau kerja dulu', 'Gambling urge is high! Fish or work first');
    else if (S.trust <= 20) hint = tr('Teteh hampir menyerah — perbaiki hubungan', 'Teteh is almost giving up — mend the relationship');
    else if (S.debt - S.money >= 400000) hint = tr('Utang hampir menghancurkan keluarga!', 'Debt is about to destroy the family!');
    else if (S.energy < 20) hint = tr('Bapak lelah: tidur di rumah atau nyetel kopi di warung', 'Bapak is tired: sleep at home or get coffee at the stall');
    else if (S.clock >= 22 * 60) hint = tr('Hari hampir malam — tidur di rumah', 'It is getting late — sleep at home');
    else if (S.debt > 0) hint = tr(`Utang pinjol Rp ${fmt(S.debt)} — bayar sebelum jatuh tempo`, `Loan debt Rp ${fmt(S.debt)} — pay before it is due`);
    else if (S.day === 1) hint = tr('Coba mancing di kolam 🎣', 'Try fishing at the pond 🎣');
  }
  ui.setHint(hint);
}

function updateCompassHUD() {
  if (!started || ended || ui.isBusy()) {
    ui.updateCompass(0, null);
    return;
  }
  const g = S.goals.find((g) => !g.done && g.x !== undefined);
  if (!g) {
    ui.updateCompass(0, null);
    return;
  }
  const dx = g.x - player.position.x;
  const dz = g.z - player.position.z;
  const fwdX = -Math.sin(yaw);
  const fwdZ = -Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);
  const angle = Math.atan2(dx * rightX + dz * rightZ, dx * fwdX + dz * fwdZ);
  ui.updateCompass(angle, `🎯 ${tr(g.text, g.textEn)}`);
}

function updateGoals() {
  if (!started || ended || ui.isBusy()) return;
  for (const g of S.goals) {
    if (g.done || g.id === 'sleep22') continue;
    if (goalDone(g.id)) {
      const done = completeGoal(g.id);
      if (done) {
        ui.toast(`🎯 ${tr(done.text, done.textEn)} +Rp 10.000`);
        sfx.coin();
      }
    }
  }
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  const canMove = started && !ended && !ui.isBusy();
  // jam dunia berjalan sendiri (3 menit game per detik nyata)
  if (canMove) advanceTime(dt * 3);
  let fwd = 0;
  let strafe = 0;
  if (canMove) {
    if (keys['KeyW'] || keys['ArrowUp']) fwd += 1;
    if (keys['KeyS'] || keys['ArrowDown']) fwd -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) strafe += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) strafe -= 1;
    fwd += -ui.moveInput.y;
    strafe += ui.moveInput.x;
    // gamepad (stik kiri jalan, stik kanan lihat, A interaksi, Start jeda)
    const gp = navigator.getGamepads?.()[0];
    if (gp) {
      const ax = gp.axes[0] || 0;
      const ay = gp.axes[1] || 0;
      if (Math.abs(ax) > padDeadzone) strafe += ax;
      if (Math.abs(ay) > padDeadzone) fwd += -ay;
      const rx = gp.axes[2] || 0;
      const ry = gp.axes[3] || 0;
      if (Math.abs(rx) > padDeadzone) yaw -= rx * dt * 2.4 * sens;
      if (Math.abs(ry) > padDeadzone) {
        pitch -= ry * dt * 1.8 * sens;
        clampPitch();
      }
      if (gp.buttons[0]?.pressed && !padInteract) {
        padInteract = true;
        tryInteract();
      }
      if (!gp.buttons[0]?.pressed) padInteract = false;
      if (gp.buttons[9]?.pressed && !padPause) {
        padPause = true;
        openPause();
      }
      if (!gp.buttons[9]?.pressed) padPause = false;
    }
  }
  const len = Math.hypot(fwd, strafe);
  if (len > 1) {
    fwd /= len;
    strafe /= len;
  }
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  const mx = -sinY * fwd + cosY * strafe;
  const mz = -cosY * fwd - sinY * strafe;
  if (started && !ended) player.update(dt, { x: mx, z: mz }, colliders, speedMult());

  // kamera orang pertama
  const p = player.position;
  S.player.x = p.x;
  S.player.z = p.z;
  S.player.yaw = yaw;
  const moving = len > 0.1;
  const bob = moving && !reduceMotion ? Math.sin(performance.now() * 0.012) * 0.035 : 0;
  camera.position.set(p.x, 1.58 + bob, p.z);
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;
  camera.rotation.z = 0;
  if (shakeT > 0) {
    shakeT -= dt;
    const k = Math.max(shakeT, 0) / 0.35;
    camera.position.x += (Math.random() - 0.5) * 0.16 * k * shakeMag;
    camera.position.y += (Math.random() - 0.5) * 0.12 * k * shakeMag;
  }
  if (moving && canMove) {
    stepT -= dt;
    if (stepT <= 0) {
      stepT = 0.38;
      sfx.step();
    }
  }

  // lepas pointer lock saat ada UI
  if (document.pointerLockElement && ui.isBusy()) document.exitPointerLock?.();

  updateNear();
  updateHint();
  updateGoals();
  updateCompassHUD();
  if (S.temptation >= 60 && !S.flags.tip_godaan) {
    S.flags.tip_godaan = true;
    ui.toast(tr('Godaan judi tinggi: mancing atau kerja untuk menurunkannya.', 'Gambling urge is high: fish or work to bring it down.'));
  }

  // barang yang dipegang di tangan orang pertama
  const held = ui.isFishingOpen() ? 'rod' : ui.getSelected();
  viewmodel.setHeld(held);
  viewmodel.update(dt, moving);

  maybeEvent();

  if (started && !ended && !ui.isBusy()) {
    const end = checkEnding();
    if (end) finish(end);
  }

  if (started && !ended) {
    perfFrames++;
    perfTime += dt;
    if (perfTime >= 4) {
      const fps = perfFrames / perfTime;
      if (fps < 38 && quality === 'high' && !autoLowered) {
        autoLowered = true;
        applyQuality('low');
        ui.toast(tr('Grafis diturunkan otomatis supaya lancar.', 'Graphics lowered automatically for smoother play.'));
      }
      perfFrames = 0;
      perfTime = 0;
    }
  }

  updateWorld(dt, S.clock);
  setDulVisit(S.day >= 12);
  setWeather(S.weather);
  setMood(S.clock >= 18 * 60 || S.clock < 6 * 60 ? 'night' : 'day');
  if (storageError && !warnedStorage) {
    warnedStorage = true;
    ui.toast(tr('Penyimpanan browser diblokir: progres tidak tersimpan.', 'Browser storage is blocked: progress will not be saved.'));
  }
  ui.updateHUD();
  renderer.render(scene, camera);
  if (boot) {
    boot.remove();
    boot = null;
  }
}

animate();
