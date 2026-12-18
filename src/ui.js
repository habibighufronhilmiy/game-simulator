import { S, hasSave, MAX_DAY, metaEndings } from './state.js';
import { fmt, ENDINGS } from './data.js';
import { tr, getLang, setLang } from './i18n.js';
import { initHUD, updateHUD, setPrompt, toast } from './hud.js';
import { initPhone, openPhone, closePhone, isPhoneOpen } from './phone.js';
import { sfx } from './audio.js';

// UI utama: dialog cerita, mini-game mancing, layar awal/ending, menu jeda.
// HUD & HP dipisah ke hud.js dan phone.js.

export { moveInput, getSelected, selectSlot, getHotbar, syncHotbar, floatText, setHint, updateCompass } from './hud.js';
export { updateHUD, setPrompt, toast } from './hud.js';
export { openPhone, closePhone, isPhoneOpen } from './phone.js';

let handlers = {};
let dlg = null;

let dialogLayer;
let dialogBox;
let mgLayer;
let startLayer;
let endingLayer;
let pauseLayer;

export function isBusy() {
  return (
    !!dlg ||
    isPhoneOpen() ||
    mgLayer.classList.contains('open') ||
    startLayer.classList.contains('open') ||
    endingLayer.classList.contains('open') ||
    pauseLayer.classList.contains('open')
  );
}

export function initUI(h) {
  handlers = h;
  const app = document.getElementById('app');

  initHUD(app, h);
  initPhone(app);

  dialogLayer = document.createElement('div');
  dialogLayer.id = 'dialog-layer';
  dialogBox = document.createElement('div');
  dialogBox.id = 'dialog-box';
  dialogBox.setAttribute('aria-live', 'polite');
  dialogLayer.appendChild(dialogBox);
  app.appendChild(dialogLayer);

  mgLayer = document.createElement('div');
  mgLayer.id = 'mg-layer';
  app.appendChild(mgLayer);

  startLayer = document.createElement('div');
  startLayer.id = 'start-layer';
  app.appendChild(startLayer);

  endingLayer = document.createElement('div');
  endingLayer.id = 'ending-layer';
  app.appendChild(endingLayer);

  pauseLayer = document.createElement('div');
  pauseLayer.id = 'pause-layer';
  app.appendChild(pauseLayer);

  // klik dialog untuk lanjut
  dialogLayer.addEventListener('click', (e) => {
    const choice = e.target.closest('[data-choice]');
    if (choice) finishDialog(Number(choice.dataset.choice));
    else advanceDialog();
  });
  window.addEventListener('keydown', (e) => {
    if (!dlg) return;
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      advanceDialog();
    }
  });
}

// ---------- dialog ----------

function portraitFor(who) {
  if (!who) return '';
  if (who.includes('Teteh')) return '👩';
  if (who.includes('Dul')) return '👦';
  if (who.includes('Ustadz')) return '📖';
  if (who.includes('Mang Ocit')) return '🧑‍🌾';
  if (who.includes('Boss')) return '🕴️';
  if (who.includes('Kang Asep')) return '🧔';
  if (who.includes('Pak RW')) return '👴';
  if (who.includes('Kang Iwan')) return '👨';
  if (who.includes('Pinjol')) return '💸';
  return '💬';
}

function renderDialog() {
  const line = dlg.lines[dlg.i];
  const isLast = dlg.i === dlg.lines.length - 1;
  const rawText = typeof line.text === 'function' ? line.text(S) : line.text;
  const enText = typeof line.en === 'function' ? line.en(S) : line.en;
  const text = tr(rawText, enText);
  const avatar = portraitFor(line.who);
  dialogBox.innerHTML = `
    ${line.who ? `<div class="who">${avatar ? `<span class="avatar">${avatar}</span>` : ''}${line.who}</div>` : ''}
    <div class="text">${text}</div>
    ${
      dlg.options && isLast
        ? `<div class="choices">${dlg.options
            .map(
              (o, i) =>
                `<button data-choice="${i}">${tr(o.label, o.en)}${o.sub ? `<small>${o.sub}</small>` : ''}</button>`
            )
            .join('')}</div>`
        : `<div class="hint">${tr('klik / spasi untuk lanjut ▶', 'click / space to continue ▶')}</div>`
    }
  `;
}

function advanceDialog() {
  if (!dlg) return;
  sfx.blip();
  if (dlg.i < dlg.lines.length - 1) {
    dlg.i++;
    renderDialog();
  } else if (!dlg.options) {
    finishDialog(null);
  }
}

function finishDialog(choice) {
  const d = dlg;
  dlg = null;
  dialogLayer.classList.remove('open');
  d.resolve(choice);
}

export function playDialog(lines) {
  return new Promise((resolve) => {
    dlg = { lines, i: 0, options: null, resolve };
    dialogLayer.classList.add('open');
    renderDialog();
  });
}

export function playChoice(lines, options) {
  return new Promise((resolve) => {
    dlg = { lines, i: 0, options, resolve };
    dialogLayer.classList.add('open');
    renderDialog();
  });
}

// ---------- mini-game mancing ----------

export function fishingGame(difficulty = 0.3) {
  return new Promise((resolve) => {
    const finish = (success) => {
      mgLayer.classList.remove('open');
      mgLayer.innerHTML = '';
      resolve(success);
    };

    // fase 1: waktu tarik yang tepat
    const timingPhase = () => {
      mgLayer.innerHTML = `
        <div class="mg-card">
          <h3>${tr('🎣 Ada ikan!', '🎣 A fish!')}</h3>
          <p>${tr('Tarik saat penanda ada di zona hijau.', 'Press when the marker is in the green zone.')}</p>
          <div class="fish-track">
            <div class="fish-zone"></div>
            <div class="fish-marker"></div>
          </div>
          <button id="fish-btn">${tr('TARIK!', 'HOOK!')}</button>
        </div>`;
      mgLayer.classList.add('open');
      sfx.splash();
      const zone = mgLayer.querySelector('.fish-zone');
      const marker = mgLayer.querySelector('.fish-marker');
      // pancingan lebih bagus = zona lebih lebar; ikan langka = zona lebih sempit; skill menambah sedikit
      const skillBonus = Math.min(6, (S.skill?.fishing ?? 0) * 0.4);
      const tiredPenalty = S.energy < 40 ? 6 : 0;
      const zw = Math.max(10, 16 + S.pancingan * 7 + Math.random() * 10 - difficulty * 7 + skillBonus - tiredPenalty);
      const zx = Math.random() * (100 - zw);
      zone.style.left = `${zx}%`;
      zone.style.width = `${zw}%`;

      let pos = 0;
      let dir = 1;
      let raf;
      let last = performance.now();
      const step = (now) => {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        pos += dir * 95 * dt;
        if (pos >= 100) {
          pos = 100;
          dir = -1;
        }
        if (pos <= 0) {
          pos = 0;
          dir = 1;
        }
        marker.style.left = `${pos}%`;
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);

      mgLayer.querySelector('#fish-btn').addEventListener('click', () => {
        cancelAnimationFrame(raf);
        if (pos >= zx && pos <= zx + zw) {
          sfx.click();
          reelPhase();
        } else {
          mgLayer.querySelector('#fish-btn').disabled = true;
          mgLayer.querySelector('#fish-btn').textContent = tr('KABUR... 💨', 'GOT AWAY... 💨');
          sfx.lose();
          setTimeout(() => finish(false), 900);
        }
      });
    };

    // fase 2: tarik ikan, jaga ikan tetap di area hijau
    const reelPhase = () => {
      mgLayer.innerHTML = `
        <div class="mg-card">
          <h3>${tr('🎣 Kena! Sekarang gulung...', '🎣 Hooked! Now reel in...')}</h3>
          <p>${tr('Tahan tombol/spasi. Jaga ikan tetap di area hijau sampai meter penuh.', 'Hold the button/space. Keep the fish in the green zone until the meter fills.')}</p>
          <div class="reel-wrap">
            <div class="reel-bar">
              <div class="reel-fish">🐟</div>
              <div class="reel-player"></div>
            </div>
            <div class="catch-meter"><i></i></div>
          </div>
          <button id="reel-btn">${tr('TAHAN', 'HOLD')}</button>
        </div>`;
      const fishEl = mgLayer.querySelector('.reel-fish');
      const playerEl = mgLayer.querySelector('.reel-player');
      const meterEl = mgLayer.querySelector('.catch-meter i');
      const btn = mgLayer.querySelector('#reel-btn');

      let by = 50;
      let fy = 50;
      let target = 60;
      let meter = 55;
      let hold = false;
      let done = false;
      let last = performance.now();
      let retarget = 0;
      const fishSpeed = 30 - S.pancingan * 6 + difficulty * 20; // ikan langka lebih lincah

      const setHold = (v) => {
        hold = v;
        btn.textContent = v ? tr('LEPAS', 'RELEASE') : tr('TAHAN', 'HOLD');
      };
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        setHold(true);
      });
      btn.addEventListener('pointerup', () => setHold(false));
      btn.addEventListener('pointerleave', () => setHold(false));
      const keyDown = (e) => {
        if (e.code === 'Space') {
          e.preventDefault();
          setHold(true);
        }
      };
      const keyUp = (e) => {
        if (e.code === 'Space') setHold(false);
      };
      window.addEventListener('keydown', keyDown);
      window.addEventListener('keyup', keyUp);

      const endReel = (success) => {
        if (done) return;
        done = true;
        window.removeEventListener('keydown', keyDown);
        window.removeEventListener('keyup', keyUp);
        btn.disabled = true;
        btn.textContent = success ? tr('DAPAT! 🐟', 'CAUGHT! 🐟') : tr('LEPAS... 💨', 'ESCAPED... 💨');
        if (success) sfx.catch();
        else sfx.lose();
        setTimeout(() => finish(success), 900);
      };

      const step = (now) => {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        if (done) return;
        by = Math.max(0, Math.min(100, by + (hold ? -62 : 38) * dt));
        retarget -= dt;
        if (retarget <= 0) {
          retarget = 0.8 + Math.random() * 1.4;
          target = 8 + Math.random() * 84;
        }
        const diff = target - fy;
        fy += Math.sign(diff) * Math.min(Math.abs(diff), fishSpeed * dt);
        meter = Math.max(0, Math.min(100, meter + (Math.abs(by - fy) < 15 ? 22 : -11 - difficulty * 6) * dt));
        fishEl.style.top = `${fy}%`;
        playerEl.style.top = `${by}%`;
        meterEl.style.height = `${meter}%`;
        meterEl.style.background = meter > 60 ? '#7bb356' : meter > 30 ? '#f2a93b' : '#e05b4a';
        if (meter >= 100) return endReel(true);
        if (meter <= 0) return endReel(false);
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    timingPhase();
  });
}

// ---------- layar awal & ending ----------

let lastOnStart = null;
let startDifficulty = 'normal';

export function showStart(onStart) {
  lastOnStart = onStart;
  const foundEndings = metaEndings();
  const collected = foundEndings.length;
  startLayer.classList.add('open');
  startLayer.innerHTML = `
    <div class="start-card">
      <h1>SUNDA<br>SIMULATOR</h1>
      <p class="tagline">${tr(
        'Hidup Bapak Ujang: mancing, judi, dan keluarga.<br>14 hari. Pilih sendiri nasibnya.',
        "Bapak Ujang's life: fishing, gambling, and family.<br>14 days. Choose your own fate."
      )}</p>
      <div class="difficulty" id="start-diff">
        <button data-diff="santai" class="${startDifficulty === 'santai' ? 'active' : ''}">😌 ${tr('Santai', 'Relaxed')}</button>
        <button data-diff="normal" class="${startDifficulty === 'normal' ? 'active' : ''}">🙂 ${tr('Normal', 'Normal')}</button>
        <button data-diff="ganas" class="${startDifficulty === 'ganas' ? 'active' : ''}">😈 ${tr('Pinjol Ganas', 'Loan Shark')}</button>
      </div>
      <div class="start-buttons">
        <button id="start-new" class="primary">${tr('Mulai Baru', 'New Game')}</button>
        ${hasSave() ? `<button id="start-continue">${tr('Lanjutkan', 'Continue')}</button>` : ''}
      </div>
      <p class="controls-hint">${tr(
        'WASD / panah jalan · mouse lihat sekeliling · E interaksi · P HP · Esc jeda',
        'WASD / arrows move · mouse to look · E interact · P phone · Esc pause'
      )}</p>
      <p class="controls-hint">🏆 ${tr('Ending terkumpul', 'Endings found')}: ${collected}/${ENDINGS.length}</p>
      <div class="ending-gallery">
        ${ENDINGS.map((e) => {
          const found = foundEndings.includes(e.id);
          return `<span class="ending-badge ${found ? 'found' : ''}" title="${found ? tr(e.title, e.titleEn) : '???'}">${found ? e.emoji : '❔'}</span>`;
        }).join('')}
      </div>
      <button id="start-lang" class="lang-btn">🌐 ${getLang() === 'en' ? 'English' : 'Bahasa Indonesia'}</button>
    </div>`;
  startLayer.querySelector('#start-lang').addEventListener('click', () => {
    setLang(getLang() === 'en' ? 'id' : 'en');
    showStart(lastOnStart);
  });
  startLayer.querySelectorAll('#start-diff button').forEach((b) =>
    b.addEventListener('click', () => {
      startDifficulty = b.dataset.diff;
      startLayer.querySelectorAll('#start-diff button').forEach((x) => x.classList.toggle('active', x === b));
    })
  );
  startLayer.querySelector('#start-new').addEventListener('click', () => {
    sfx.click();
    startLayer.classList.remove('open');
    onStart(false, startDifficulty);
  });
  const cont = startLayer.querySelector('#start-continue');
  if (cont)
    cont.addEventListener('click', () => {
      sfx.click();
      startLayer.classList.remove('open');
      onStart(true);
    });
}

export function showEnding(ending, onRestart) {
  endingLayer.classList.add('open');
  endingLayer.innerHTML = `
    <div class="ending-card">
      <div class="ending-emoji">${ending.emoji}</div>
      <h1>${tr(ending.title, ending.titleEn)}</h1>
      <p>${tr(ending.text(S), ending.textEn?.(S))}</p>
      <div class="ending-stats">
        <span>💰 Rp ${fmt(S.money)}</span>
        <span>❤️ ${Math.round(S.trust)}</span>
        <span>🎓 ${Math.round(S.hope)}</span>
        <span>🧠 ${Math.round(S.self)}</span>
        <span>📅 ${Math.min(S.day, MAX_DAY)} ${tr('hari', 'days')}</span>
        <span>💸 ${tr('Utang', 'Debt')} Rp ${fmt(S.debt)}</span>
      </div>
      <div class="epilogue">
        <p>👩 ${tr(
          S.trust >= 70 ? 'Teteh tetap percaya sama Aa.' : S.trust >= 40 ? 'Teteh masih bertahan, walau capek.' : 'Teteh mulai menjauh.',
          S.trust >= 70 ? 'Teteh still believes in Aa.' : S.trust >= 40 ? 'Teteh is holding on, tired but there.' : 'Teteh is drifting away.'
        )}</p>
        <p>👦 ${tr(
          S.hope >= 70 ? 'Dul bangga sama Bapak.' : S.hope >= 40 ? 'Dul masih berharap Bapak berubah.' : 'Dul diam saja.',
          S.hope >= 70 ? 'Dul is proud of Bapak.' : S.hope >= 40 ? 'Dul still hopes Bapak changes.' : 'Dul stays quiet.'
        )}</p>
        <p>🧔 ${tr(
          S.self >= 70 ? 'Bapak akhirnya bisa mengendalikan diri.' : S.self >= 40 ? 'Bapak setengah jalan.' : 'Bapak tahu dia harus berubah, tapi berat.',
          S.self >= 70 ? 'Bapak can finally control himself.' : S.self >= 40 ? 'Bapak is halfway there.' : 'Bapak knows he must change, but it is heavy.'
        )}</p>
      </div>
      <button id="ending-restart" class="primary">${tr('Main Lagi', 'Play Again')}</button>
    </div>`;
  endingLayer.querySelector('#ending-restart').addEventListener('click', () => {
    sfx.click();
    endingLayer.classList.remove('open');
    onRestart();
  });
}

export function showImpact(parts) {
  if (!parts.length) return;
  toast(parts.join(' · '));
}

export function showRecap(r) {
  return new Promise((resolve) => {
    const costLabel = (id) =>
      id === 'makan' ? tr('Makan', 'Food') : id === 'listrik' ? tr('Listrik', 'Electricity') : tr('Kitab Dul', "Dul's books");
    const delta = (n) => (n === 0 ? '±0' : `${n > 0 ? '+' : '−'}${Math.abs(Math.round(n))}`);
    const note =
      S.trust >= 70
        ? tr('Teteh: "Aa, semoga cukup ya. Jaga Dul."', 'Teteh: "Aa, I hope it is enough. Take care of Dul."')
        : S.trust >= 40
          ? tr('Teteh: "Aa... ada apa-apa di sana?"', 'Teteh: "Aa... is something wrong there?"')
          : tr('Teteh: "..."', 'Teteh: "..."');
    mgLayer.innerHTML = `
      <div class="mg-card recap-card">
        <h3>🌙 ${tr('Rekap Hari', 'Day Recap')} ${r.day}</h3>
        <div class="recap-rows">
          <div class="recap-row"><span>${tr('Perubahan uang', 'Money change')}</span><b class="${r.dMoney >= 0 ? 'good' : 'bad'}">${r.dMoney >= 0 ? '+' : '−'}Rp ${fmt(Math.abs(r.dMoney))}</b></div>
          ${r.costs
            .map(
              (c) =>
                `<div class="recap-row sub"><span>${costLabel(c.id)}</span><span>−Rp ${fmt(c.paid)}${c.paid < c.amount ? ' ⚠️' : ''}</span></div>`
            )
            .join('')}
          <div class="recap-row"><span>❤️ ${tr('Kepercayaan Teteh', 'Teteh trust')}</span><b>${delta(r.dTrust)}</b></div>
          <div class="recap-row"><span>🎓 ${tr('Harapan Dul', 'Dul hope')}</span><b>${delta(r.dHope)}</b></div>
          <div class="recap-row"><span>🧠 ${tr('Kendali diri', 'Self-control')}</span><b>${delta(r.dSelf)}</b></div>
          <div class="recap-row"><span>🎲 ${tr('Godaan judi', 'Gambling urge')}</span><b>${delta(r.dTemptation)}</b></div>
          ${r.latePenalty ? `<div class="recap-row"><span>😴 ${tr('Begadang', 'Stayed up late')}</span><b class="bad">−${r.latePenalty} ${tr('energi', 'energy')}</b></div>` : ''}
          <div class="recap-row"><span>🎯 ${tr('Tujuan selesai', 'Goals done')}</span><b>${r.goalsDone}</b></div>
        </div>
        <p class="recap-note">${note}</p>
        <button id="recap-next" class="primary">${tr('Lanjut', 'Continue')}</button>
      </div>`;
    mgLayer.classList.add('open');
    mgLayer.querySelector('#recap-next').addEventListener('click', () => {
      mgLayer.classList.remove('open');
      mgLayer.innerHTML = '';
      resolve();
    });
  });
}

// ---------- menu jeda ----------

export function isPauseOpen() {
  return pauseLayer.classList.contains('open');
}

export function isFishingOpen() {
  return mgLayer.classList.contains('open');
}

export function openPause({
  sens,
  muted,
  quality,
  musicVol,
  sfxVol,
  bigText,
  reduceMotion,
  colorblind,
  keys,
  lang,
  deadzone,
  onSens,
  onMute,
  onQuality,
  onMusic,
  onSfx,
  onBigText,
  onReduceMotion,
  onColorblind,
  onRemap,
  onLang,
  onDeadzone,
  onExport,
  onImport,
  onMenu,
}) {
  if (isPauseOpen()) return;
  pauseLayer.classList.add('open');
  pauseLayer.innerHTML = `
    <div class="pause-card">
      <h2>⏸ ${tr('Jeda', 'Paused')}</h2>
      <button id="pause-resume" class="primary">${tr('Lanjut', 'Resume')}</button>

      <div class="pause-section">${tr('Tampilan', 'Display')}</div>
      <label class="pause-row">${tr('Kualitas grafis', 'Graphics quality')}
        <select id="pause-quality">
          <option value="high">${tr('Tinggi', 'High')}</option>
          <option value="low">${tr('Rendah (HP lama)', 'Low (older phones)')}</option>
        </select>
      </label>
      <label class="pause-row">${tr('Bahasa', 'Language')}
        <select id="pause-lang">
          <option value="id">Bahasa Indonesia</option>
          <option value="en">English</option>
        </select>
      </label>
      <label class="pause-row">${tr('Ukuran teks', 'Text size')}
        <select id="pause-bigtext">
          <option value="normal">${tr('Normal', 'Normal')}</option>
          <option value="big">${tr('Besar', 'Large')}</option>
          <option value="xl">${tr('Sangat besar', 'Extra large')}</option>
        </select>
      </label>
      <label class="pause-row check">
        <input type="checkbox" id="pause-cb" ${colorblind ? 'checked' : ''}> ${tr('Mode buta warna', 'Colorblind mode')}
      </label>

      <div class="pause-section">${tr('Suara', 'Audio')}</div>
      <label class="pause-row">${tr('Volume musik', 'Music volume')}
        <input type="range" id="pause-music" min="0" max="1" step="0.05" value="${musicVol}">
      </label>
      <label class="pause-row">${tr('Volume efek suara', 'SFX volume')}
        <input type="range" id="pause-sfx" min="0" max="1" step="0.05" value="${sfxVol}">
      </label>
      <label class="pause-row check">
        <input type="checkbox" id="pause-sound" ${muted ? '' : 'checked'}> ${tr('Suara', 'Sound')}
      </label>

      <div class="pause-section">${tr('Aksesibilitas', 'Accessibility')}</div>
      <label class="pause-row">${tr('Sensitivitas lihat', 'Look sensitivity')}
        <input type="range" id="pause-sens" min="0.4" max="2" step="0.1" value="${sens}">
      </label>
      <label class="pause-row check">
        <input type="checkbox" id="pause-motion" ${reduceMotion ? 'checked' : ''}> ${tr('Kurangi gerakan', 'Reduce motion')}
      </label>
      <div class="pause-row">${tr('Tombol', 'Keys')}
        <div class="key-row">
          <button id="remap-interact">${tr('Interaksi', 'Interact')}: ${keys.interact}</button>
          <button id="remap-phone">${tr('HP', 'Phone')}: ${keys.phone}</button>
        </div>
      </div>
      <label class="pause-row">${tr('Deadzone gamepad', 'Gamepad deadzone')}
        <input type="range" id="pause-deadzone" min="0" max="0.4" step="0.05" value="${deadzone}">
      </label>

      <div class="pause-section">${tr('Data', 'Data')}</div>
      <div class="pause-actions">
        <button id="pause-menu">${tr('Simpan & Menu', 'Save & Menu')}</button>
        <button id="pause-export">${tr('Ekspor Save', 'Export Save')}</button>
        <button id="pause-import">${tr('Impor Save', 'Import Save')}</button>
        <button id="pause-fullscreen">${tr('Layar penuh', 'Fullscreen')}</button>
        <input type="file" id="pause-import-file" accept="application/json,.json" hidden>
      </div>
      <a class="pause-donate" href="https://saweria.co/" target="_blank" rel="noopener">☕ ${tr('Traktir Developer Kopi', 'Buy the dev a coffee')}</a>
      <a class="pause-donate" href="https://github.com/habibighufronhilmiy/game-simulator/issues" target="_blank" rel="noopener">🐞 ${tr('Lapor bug / saran', 'Report a bug / feedback')}</a>
      <p class="controls-hint">${tr('Game tersimpan otomatis tiap 10 detik.', 'The game autosaves every 10 seconds.')}</p>
    </div>`;
  pauseLayer.querySelector('#pause-quality').value = quality;
  pauseLayer.querySelector('#pause-lang').value = lang;
  pauseLayer.querySelector('#pause-bigtext').value = bigText;
  pauseLayer.querySelector('#pause-deadzone').value = deadzone;
  pauseLayer.querySelector('#pause-sens').addEventListener('input', (e) => onSens(Number(e.target.value)));
  pauseLayer.querySelector('#pause-quality').addEventListener('change', (e) => onQuality(e.target.value));
  pauseLayer.querySelector('#pause-lang').addEventListener('change', (e) => onLang(e.target.value));
  pauseLayer.querySelector('#pause-music').addEventListener('input', (e) => onMusic(Number(e.target.value)));
  pauseLayer.querySelector('#pause-sfx').addEventListener('input', (e) => onSfx(Number(e.target.value)));
  pauseLayer.querySelector('#pause-sound').addEventListener('change', (e) => onMute(!e.target.checked));
  pauseLayer.querySelector('#pause-bigtext').addEventListener('change', (e) => onBigText(e.target.value));
  pauseLayer.querySelector('#pause-motion').addEventListener('change', (e) => onReduceMotion(e.target.checked));
  pauseLayer.querySelector('#pause-cb').addEventListener('change', (e) => onColorblind(e.target.checked));
  pauseLayer.querySelector('#pause-deadzone').addEventListener('input', (e) => onDeadzone(Number(e.target.value)));
  pauseLayer.querySelector('#remap-interact').addEventListener('click', () => onRemap('interact'));
  pauseLayer.querySelector('#remap-phone').addEventListener('click', () => onRemap('phone'));
  pauseLayer.querySelector('#pause-resume').addEventListener('click', closePause);
  pauseLayer.querySelector('#pause-menu').addEventListener('click', onMenu);
  pauseLayer.querySelector('#pause-export').addEventListener('click', onExport);
  pauseLayer.querySelector('#pause-fullscreen').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.();
  });
  const file = pauseLayer.querySelector('#pause-import-file');
  pauseLayer.querySelector('#pause-import').addEventListener('click', () => file.click());
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    if (!f) return;
    onImport(await f.text());
  });
}

export function closePause() {
  pauseLayer.classList.remove('open');
  pauseLayer.innerHTML = '';
}
