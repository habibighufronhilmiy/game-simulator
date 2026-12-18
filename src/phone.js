import { chatMessages, SHOP, SLOT_SYMBOLS, fmt, FISH } from './data.js';
import { S, buyItem, buyPancingan, borrow, payDebt, fmtClock, LOAN_CAP, addTemptation, addTrust, advanceTime } from './state.js';
import { updateHUD, toast, floatText } from './hud.js';
import { sfx } from './audio.js';
import { tr } from './i18n.js';

// HP dalam game: Chat, Toko, Judi Online, Bank, Jurnal.

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let layer;
let body;
let head;

export function initPhone(app) {
  layer = document.createElement('div');
  layer.id = 'phone-layer';
  layer.innerHTML = `
    <div id="phone">
      <div id="phone-head"></div>
      <div id="phone-body"></div>
    </div>`;
  app.appendChild(layer);
  body = layer.querySelector('#phone-body');
  head = layer.querySelector('#phone-head');
  layer.addEventListener('click', (e) => {
    if (e.target === layer) closePhone();
  });
  head.addEventListener('click', (e) => {
    if (e.target.closest('#phone-close')) closePhone();
  });
  // focus trap sederhana supaya Tab tidak keluar dari HP
  layer.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const focusables = [...layer.querySelectorAll('button, [href], input, select, [tabindex]:not([tabindex="-1"])')];
    if (!focusables.length) return;
    const first = focusables[0];
    const lastEl = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      lastEl.focus();
    } else if (!e.shiftKey && document.activeElement === lastEl) {
      e.preventDefault();
      first.focus();
    }
  });
  layer.querySelector('#phone').setAttribute('tabindex', '-1');
}

export function isPhoneOpen() {
  return layer.classList.contains('open');
}

export function openPhone(tab = 'home') {
  layer.classList.add('open');
  S.today.phone = true;
  sfx.open();
  render(tab);
  layer.querySelector('#phone').focus();
}

export function closePhone() {
  layer.classList.remove('open');
}

const APPS = () => [
  ['chat', '💬', tr('Chat', 'Chat')],
  ['tugas', '✅', tr('Tugas', 'Tasks')],
  ['toko', '🛒', tr('Toko', 'Shop')],
  ['judi', '🎰', tr('Judi', 'Casino')],
  ['bank', '🏦', tr('Bank', 'Bank')],
  ['jurnal', '📔', tr('Jurnal', 'Journal')],
  ['bantuan', '❓', tr('Bantuan', 'Help')],
];

function render(tab = 'home') {
  head.innerHTML = `
    <span>${tab === 'home' ? 'SundaPhone' : (APPS().find((a) => a[0] === tab)?.[2] ?? 'SundaPhone')}</span>
    <span>${tr('Hari', 'Day')} ${S.day} · ${fmtClock()} · 🔋</span>
    <button id="phone-close" aria-label="${tr('Tutup', 'Close')}">✕</button>`;
  if (tab === 'home') {
    const dot = (id) =>
      (id === 'chat' && !S.today.phone) || (id === 'judi' && S.temptation >= 60) ? '<i class="app-dot"></i>' : '';
    body.innerHTML = `<div class="phone-home">${APPS()
      .map(([id, ico, name]) => `<button class="phone-app" data-app="${id}"><span>${ico}${dot(id)}</span><small>${name}</small></button>`)
      .join('')}</div>`;
    body.querySelectorAll('[data-app]').forEach((b) => b.addEventListener('click', () => render(b.dataset.app)));
    return;
  }
  const back = `<button id="phone-back">← ${tr('Beranda', 'Home')}</button>`;
  if (tab === 'chat') {
    body.innerHTML = back + renderChat();
    bindCall();
  } else if (tab === 'tugas') {
    body.innerHTML = back + renderTasks();
  } else if (tab === 'toko') {
    body.innerHTML = back + renderShop();
    bindShop();
  } else if (tab === 'judi') {
    body.innerHTML = back + renderSlot();
    bindSlot();
  } else if (tab === 'bank') {
    body.innerHTML = back + renderBank();
    bindBank();
  } else if (tab === 'jurnal') {
    body.innerHTML = back + renderJournal();
  } else if (tab === 'bantuan') {
    body.innerHTML = back + renderHelp();
  }
  body.querySelector('#phone-back')?.addEventListener('click', () => render('home'));
  body.scrollTop = 0;
}

function renderTasks() {
  return `
    <div class="app-title">✅ ${tr('Tugas Hari Ini', "Today's Tasks")}</div>
    ${
      S.goals
        .map(
          (g) => `
      <div class="shop-row">
        <div><b>${g.done ? '✓' : '○'} ${tr(g.text, g.textEn)}</b>
        <small>${tr('hadiah', 'reward')} Rp ${fmt(g.reward ?? 10000)}</small></div>
        <span>${g.done ? '🎉' : '🎯'}</span>
      </div>`
        )
        .join('') || `<p class="legal-note">${tr('Tidak ada tugas.', 'No tasks.')}</p>`
    }
    <p class="legal-note">${tr('Tujuan baru muncul tiap hari setelah tidur.', 'New tasks appear each day after sleeping.')}</p>`;
}

function renderJournal() {
  const col = Object.entries(S.collection || {});
  return `
    <div class="app-title">📔 ${tr('Jurnal Bapak', "Bapak's Journal")}</div>
    <div class="journal">${[...S.log]
      .reverse()
      .map((l) => `<p>${l}</p>`)
      .join('')}</div>
    <div class="shop-section">🐟 ${tr('Koleksi Ikan', 'Fish Collection')}</div>
    ${
      col.length
        ? col
            .map(([name, n]) => {
              const f = FISH.find((x) => x.name === name);
              return `<div class="shop-row"><div><b>${tr(name, f?.nameEn)}</b></div><span>×${n}</span></div>`;
            })
            .join('')
        : `<p class="legal-note">${tr('Belum ada ikan yang tercatat.', 'No fish recorded yet.')}</p>`
    }
    <div class="shop-section">🎣 ${tr('Skill Mancing', 'Fishing Skill')}</div>
    <div class="shop-row">
      <div><b>${tr('Level', 'Level')} ${1 + Math.floor((S.skill?.fishing ?? 0) / 5)}</b>
      <small>${S.skill?.fishing ?? 0} ${tr('tangkapan', 'catches')}</small></div>
    </div>
    <div class="shop-section">🤝 ${tr('Ikatan', 'Bonds')}</div>
    ${Object.entries(S.bonds ?? {})
      .map(([k, v]) => {
        const names = { ocit: 'Mang Ocit', iwan: 'Kang Iwan', asep: 'Kang Asep', ustadz: 'Ustadz', boss: tr('Boss Judi', 'Gambling Boss') };
        return `<div class="shop-row"><div><b>${names[k] ?? k}</b></div><span>${v > 0 ? '❤️'.repeat(Math.min(v, 5)) : '·'}</span></div>`;
      })
      .join('')}`;
}

function renderChat() {
  const msgs = chatMessages(S);
  return `
    <div class="app-title">💬 Chat</div>
    <div class="chat-list">
      ${msgs
        .map(
          (m) => `
        <div class="bubble">
          <b>${m.from}</b>
          <span>${tr(m.text, m.textEn)}</span>
        </div>`
        )
        .join('')}
    </div>
    <button id="call-teteh" class="call-btn" ${S.callToday ? 'disabled' : ''}>
      📞 ${S.callToday ? tr('Sudah menelepon hari ini', 'Already called today') : tr('Telepon Teteh', 'Call Teteh')}
    </button>`;
}

function bindCall() {
  const btn = body.querySelector('#call-teteh');
  if (!btn) return;
  btn.addEventListener('click', () => {
    if (S.callToday) return;
    S.callToday = true;
    addTrust(5);
    advanceTime(30);
    sfx.click();
    toast(tr('Kalian menelepon 10 menit. Teteh ketawa.', 'You talked for 10 minutes. Teteh laughed.'));
    render('chat');
  });
}

function renderHelp() {
  return `
    <div class="app-title">❓ ${tr('Bantuan', 'Help')}</div>
    <div class="shop-section">${tr('Meter', 'Meters')}</div>
    <div class="help-item"><b>❤️ ${tr('Kepercayaan Teteh', 'Teteh trust')}</b><span>${tr('Turun kalau bohong atau berjudi, naik kalau jujur dan peduli.', 'Falls when you lie or gamble, rises when you are honest and caring.')}</span></div>
    <div class="help-item"><b>🎓 ${tr('Harapan Dul', 'Dul hope')}</b><span>${tr('Naik kalau Bapak memperhatikan pesantren dan keluarga.', 'Rises when Bapak cares for the pesantren and the family.')}</span></div>
    <div class="help-item"><b>🧠 ${tr('Kendali diri', 'Self-control')}</b><span>${tr('Naik dari ibadah, kerja, dan menolak judi.', 'Rises from prayer, work, and refusing to gamble.')}</span></div>
    <div class="help-item"><b>🎲 ${tr('Godaan judi', 'Gambling urge')}</b><span>${tr('Naik saat berjudi (menang lebih banyak), turun saat mancing, kerja, atau ngobrol.', 'Rises when gambling (more on wins), falls when fishing, working, or chatting.')}</span></div>
    <div class="help-item"><b>⚡ ${tr('Energi', 'Energy')}</b><span>${tr('Untuk mancing dan kerja. Tidur mengisi, kopi menambah.', 'For fishing and work. Sleep refills, coffee adds.')}</span></div>
    <div class="shop-section">${tr('Kontrol', 'Controls')}</div>
    <p class="legal-note">WASD / panah: ${tr('jalan', 'move')} · mouse: ${tr('lihat', 'look')} · E: ${tr('interaksi', 'interact')} · P: HP · 1-4: hotbar · Esc: ${tr('jeda', 'pause')}</p>
    <div class="shop-section">${tr('Objek di dunia', 'World objects')}</div>
    <p class="legal-note">${tr(
      'Dekati lalu tekan E: kolam, warung, rumah, pasar, pesantren, sawah, ayam, pohon kelapa, bangku. Slot HP (1) bisa dipakai lewat E kalau tidak ada objek.',
      'Get close and press E: pond, warung, house, market, pesantren, rice field, chickens, coconut tree, bench. The phone slot (1) works with E when nothing is nearby.'
    )}</p>
    <div class="shop-section">${tr('Tips', 'Tips')}</div>
    <p class="legal-note">${tr(
      'Kerja pasar sekali sehari. Jual ikan di pasar (harga naik-turun). Kopi Rp 10.000 menambah energi. Tidur sebelum jam 22:00 menghindari penalti energi.',
      'Work at the market once a day. Sell fish at the market (prices fluctuate). Coffee costs Rp 10,000 for energy. Sleeping before 22:00 avoids the energy penalty.'
    )}</p>`;
}

function renderShop() {
  const p = SHOP.pancingan;
  return `
    <div class="app-title">🛒 ${tr('Toko Asep Pancing', 'Asep Fishing Shop')}</div>
    <div class="shop-section">${tr('Pancingan', 'Fishing rods')}
      ${p
        .map((it, i) => {
          const owned = i === S.pancingan;
          const locked = i < S.pancingan;
          return `<div class="shop-row">
            <div><b>${tr(it.name, it.nameEn)}</b><small>${tr(it.desc, it.descEn)}</small></div>
            <button data-buy-pancing="${i}" ${owned || locked ? 'disabled' : ''}>
              ${owned ? tr('Dipakai', 'In use') : locked ? tr('Lama', 'Old') : `Rp ${fmt(it.price)}`}
            </button>
          </div>`;
        })
        .join('')}
    </div>
    <div class="shop-section">${tr('Barang & Kendaraan', 'Goods & Vehicles')}
      ${SHOP.barang
        .map(
          (it) => `<div class="shop-row">
            <div><b>${tr(it.name, it.nameEn)}</b><small>${tr(it.desc, it.descEn)}</small></div>
            <button data-buy-item="${it.id}" ${S.items[it.id] ? 'disabled' : ''}>
              ${S.items[it.id] ? tr('Sudah punya', 'Owned') : `Rp ${fmt(it.price)}`}
            </button>
          </div>`
        )
        .join('')}
    </div>`;
}

function bindShop() {
  body.querySelectorAll('[data-buy-pancing]').forEach((b) =>
    b.addEventListener('click', () => {
      const res = buyPancingan(Number(b.dataset.buyPancing));
      if (res === 'ok') sfx.coin();
      toast(
        res === 'ok'
          ? tr('Pancingan baru dibeli!', 'New rod bought!')
          : res === 'miskin'
            ? tr('Uang tidak cukup.', 'Not enough money.')
            : tr('Sudah punya.', 'Already owned.')
      );
      updateHUD();
      render('toko');
    })
  );
  body.querySelectorAll('[data-buy-item]').forEach((b) =>
    b.addEventListener('click', () => {
      const res = buyItem(b.dataset.buyItem);
      if (res === 'ok') sfx.coin();
      toast(
        res === 'ok'
          ? tr('Barang dibeli!', 'Item bought!')
          : res === 'miskin'
            ? tr('Uang tidak cukup.', 'Not enough money.')
            : tr('Sudah punya.', 'Already owned.')
      );
      updateHUD();
      render('toko');
    })
  );
}

function renderSlot() {
  return `
    <div class="app-title">🎰 ${tr('Judi Online "Hoki Terus"', 'Online Casino "Lucky Streak"')}</div>
    <div class="slot">
      <div class="reels">
        <div class="reel" id="reel0">🐟</div>
        <div class="reel" id="reel1">🐟</div>
        <div class="reel" id="reel2">🐟</div>
      </div>
      <p class="slot-note">${tr('3 sama = 5x · 2 sama = 1,5x', '3 matching = 5x · 2 matching = 1.5x')}</p>
      <div class="slot-bets">
        <button data-slot-bet="10000">Rp 10.000</button>
        <button data-slot-bet="50000">Rp 50.000</button>
        <button data-slot-bet="100000">Rp 100.000</button>
      </div>
    </div>
    <p class="legal-note">${tr(
      '"Hoki terus" hanyalah hiburan. Kalau menang, itu keberuntungan. Kalau kalah, itu matematika.',
      '"Lucky Streak" is just entertainment. Winning is luck. Losing is math.'
    )}</p>`;
}

function bindSlot() {
  body.querySelectorAll('[data-slot-bet]').forEach((b) =>
    b.addEventListener('click', () => spinSlot(Number(b.dataset.slotBet)))
  );
}

let slotBusy = false;
async function spinSlot(bet) {
  if (slotBusy) return;
  if (S.clock >= 23 * 60 + 59) {
    toast(tr('Bapak ngantuk... tidur dulu di rumah.', 'Bapak is sleepy... go home and sleep.'));
    return;
  }
  if (S.money < bet) {
    toast(tr('Duitna teu aya euy...', 'No money, euy...'));
    return;
  }
  slotBusy = true;
  S.money -= bet;
  const reels = [0, 1, 2].map((i) => document.getElementById(`reel${i}`));
  for (let t = 0; t < 8; t++) {
    reels.forEach((r) => (r.textContent = SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)]));
    await wait(60 + t * 15);
    if (!document.body.contains(reels[0])) {
      // HP ditutup di tengah putaran: kembalikan taruhan
      S.money += bet;
      updateHUD();
      slotBusy = false;
      return;
    }
  }
  const result = [0, 0, 0].map(() => SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)]);
  reels.forEach((r, i) => (r.textContent = result[i]));
  let payout = 0;
  if (result[0] === result[1] && result[1] === result[2]) payout = bet * 5;
  else if (result[0] === result[1] || result[1] === result[2] || result[0] === result[2]) payout = Math.round(bet * 1.5);
  S.money += payout;
  addTemptation(payout ? 12 : 6);
  S.daysSinceGamble = 0;
  if (payout) sfx.coin();
  else sfx.lose();
  if (payout) floatText(`+Rp ${fmt(payout)}`);
  else floatText(`-Rp ${fmt(bet)}`, '#e05b4a');
  toast(
    payout
      ? tr(`Menang Rp ${fmt(payout)}!`, `Won Rp ${fmt(payout)}!`)
      : tr('Kalah... namanya juga judi.', 'Lost... that is gambling.')
  );
  updateHUD();
  slotBusy = false;
}

function renderBank() {
  return `
    <div class="app-title">🏦 ${tr('Bank Kampung', 'Village Bank')}</div>
    <div class="bank-card">
      <div>${tr('Saldo', 'Balance')}</div>
      <h2>Rp ${fmt(S.money)}</h2>
      <div>${tr('Utang pinjol', 'Loan debt')}: <b class="${S.debt ? 'danger' : ''}">Rp ${fmt(S.debt)}</b></div>
      <small>${tr(`Plafon pinjaman Rp ${fmt(LOAN_CAP)}`, `Loan cap Rp ${fmt(LOAN_CAP)}`)}</small>
    </div>
    <div class="bank-actions">
      <button data-bank="pinjam">${tr('Pinjam Rp 100.000', 'Borrow Rp 100,000')}<small>${tr('bunga: utang jadi Rp 120.000', 'interest: debt becomes Rp 120,000')}</small></button>
      <button data-bank="bayar">${tr('Bayar Utang Rp 100.000', 'Pay Debt Rp 100,000')}</button>
    </div>`;
}

function bindBank() {
  body.querySelectorAll('[data-bank]').forEach((b) =>
    b.addEventListener('click', () => {
      if (b.dataset.bank === 'pinjam') {
        const res = borrow(100000);
        if (res === 'cap') toast(tr('Plafon pinjaman sudah penuh.', 'Loan limit reached.'));
        else if (!S.flags.tip_pinjol) {
          S.flags.tip_pinjol = true;
          toast(tr('Bunga 20% di muka + 10% per malam. Bayar sebelum jatuh tempo!', 'Interest is 20% upfront + 10% per night. Pay before it is due!'));
        }
      } else {
        payDebt(100000);
      }
      sfx.click();
      updateHUD();
      render('bank');
    })
  );
}
