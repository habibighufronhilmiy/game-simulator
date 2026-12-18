// Event acak: dipilih bertimbang tiap hari, diberi tag sesuai tema.
// Tag yang dipakai: keluarga, judi, utang, desa, kejutan.

export const RANDOM_EVENTS = [
  {
    id: 'r_kondangan',
    tags: ['desa'],
    weight: 2,
    cond: (s) => s.bonds.iwan >= 1,
    lines: [
      {
        who: 'Kang Iwan',
        text: 'Aa, ada hajatan nikahan di kampung. Sumbangan 20rb cukup, dipanggil ke tenda.',
        en: "Aa, there's a wedding in the village. A 20k contribution is enough, you're invited to the tent.",
      },
    ],
    choices: [
      {
        label: 'Kasih Rp 20.000.',
        labelEn: 'Give Rp 20,000.',
        cond: (s) => s.money >= 20000,
        effect: { money: -20000, trust: 3, self: 1 },
        after: [{ who: 'Kang Iwan', text: 'Nuhun Aa! Sok masuk, nasi kebulianya enak.', en: 'Thanks Aa! Come in, the rice is good.' }],
      },
      {
        label: 'Lewat saja.',
        labelEn: 'Skip it.',
        effect: { trust: -2 },
        after: [{ who: 'Kang Iwan', text: 'Oh... atos teu kunanaon.', en: 'Oh... that is fine.' }],
      },
    ],
  },
  {
    id: 'r_dompet',
    tags: ['kejutan'],
    weight: 1,
    lines: [
      {
        who: '',
        text: 'Di pinggir jalan ada dompet tebal. Ada KTP dan uang Rp 20.000.',
        en: 'By the road there is a thick wallet. An ID card and Rp 20,000 inside.',
      },
    ],
    choices: [
      {
        label: 'Kembalikan ke pemiliknya.',
        labelEn: 'Return it to the owner.',
        effect: { trust: 4, self: 3 },
        after: [
          {
            who: 'Pemilik dompet',
            text: 'Hatur nuhun pisan, Bapak! Ieu mah rezeki urang duaan.',
            en: 'Thank you so much! This is a blessing for both of us.',
          },
        ],
      },
      {
        label: 'Ambil uangnya, dompetnya ditinggal.',
        labelEn: 'Take the money, leave the wallet.',
        effect: { money: 20000, self: -3, temptation: 4 },
      },
    ],
  },
  {
    id: 'r_ban_motor',
    tags: ['desa'],
    weight: 1,
    cond: (s) => s.items.motor,
    lines: [{ who: '', text: 'Ban motor bocor di tengah jalan.', en: 'The scooter has a flat tire.' }],
    choices: [
      {
        label: 'Tambal di bengkel Rp 15.000.',
        labelEn: 'Fix it at the shop for Rp 15,000.',
        cond: (s) => s.money >= 15000,
        effect: { money: -15000 },
      },
      { label: 'Dorong pulang.', labelEn: 'Push it home.', effect: { self: 2, energy: -10 } },
    ],
  },
  {
    id: 'r_warung_rame',
    tags: ['desa'],
    weight: 2,
    lines: [
      {
        who: 'Mang Ocit',
        text: 'Aa Ujang! Warung rame, bantuan sakedap? Ada upahna.',
        en: 'Aa Ujang! The warung is busy, lend a hand? There is pay.',
      },
    ],
    choices: [
      {
        label: 'Bantu warung.',
        labelEn: 'Help at the warung.',
        effect: { money: 30000, energy: -10, bonds: 'ocit' },
        after: [{ who: 'Mang Ocit', text: 'Nuhun! Ieu upahna, jajan heula.', en: 'Thanks! Here is your pay, treat yourself.' }],
      },
      { label: 'Lagi buru-buru.', labelEn: 'In a hurry.', effect: {} },
    ],
  },
  {
    id: 'r_teteh_kangen',
    tags: ['keluarga'],
    weight: 2,
    lines: [
      {
        who: 'Teteh Rina (WA)',
        text: 'Aa, kangen... Di dieu sore terus jeung hujan. Dul kumaha?',
        en: 'Aa, I miss you... It is always evening here, and raining. How is Dul?',
      },
    ],
    choices: [
      {
        label: 'Balas: semua baik, Teteh jaga diri.',
        labelEn: 'Reply: all is fine, take care.',
        effect: { trust: 5 },
      },
      { label: 'Dibaca saja, males ngetik.', labelEn: 'Read it, too lazy to reply.', effect: { trust: -3 } },
    ],
  },
  {
    id: 'r_dul_voice',
    tags: ['keluarga'],
    weight: 2,
    lines: [
      {
        who: 'Dul (voice note)',
        text: 'Bapak! Dengerin ya... surah Al-Mulk hafal! Doakan Dul.',
        en: 'Bapak! Listen... I memorized Surah Al-Mulk! Pray for me.',
      },
    ],
    choices: [
      { label: 'Balas: bangga sama Dul.', labelEn: 'Reply: proud of you, Dul.', effect: { hope: 6 } },
      { label: 'Diam saja.', labelEn: 'Stay quiet.', effect: { hope: -4 } },
    ],
  },
  {
    id: 'r_taruhan_bola',
    tags: ['judi'],
    weight: 2,
    cond: (s) => s.bonds.iwan >= 1,
    lines: [
      {
        who: 'Kang Iwan',
        text: 'Aa, malam ini ada bola! Taruhan 30rb, menang dua kali. Ikut?',
        en: 'Aa, there is a football match tonight! A 30k bet wins double. In?',
      },
    ],
    choices: [
      {
        label: 'Ikut taruhan Rp 30.000.',
        labelEn: 'Bet Rp 30,000.',
        cond: (s) => s.money >= 30000,
        effect: { money: -30000, temptation: 10, self: -3 },
        after: [{ who: 'Kang Iwan', text: 'Tim Aa kalah... daftar timna teh, hehe.', en: 'Your team lost... that is football, hehe.' }],
      },
      { label: 'Nonton saja, tanpa taruhan.', labelEn: 'Just watch, no bet.', effect: { self: 3, temptation: -3 } },
    ],
  },
  {
    id: 'r_tawaran_bandar',
    tags: ['judi'],
    weight: 1,
    lines: [
      {
        who: 'Bandar Kecil',
        text: 'Bang, jadi bandar kecil? Modal 100rb, untung terus.',
        en: 'Bang, want to be a small bookie? 100k capital, steady profit.',
      },
    ],
    choices: [
      {
        label: 'Terima modal Rp 100.000.',
        labelEn: 'Take the Rp 100,000.',
        effect: { money: 100000, temptation: 15, self: -5, trust: -3 },
        after: [{ who: 'Bandar Kecil', text: 'Sekarang orang-orang hutang ka Bang Ujang...', en: 'Now people owe you, Bang Ujang...' }],
      },
      { label: 'Tolak.', labelEn: 'Refuse.', effect: { self: 4, temptation: -4 } },
    ],
  },
  {
    id: 'r_pinjol_telepon',
    tags: ['utang'],
    weight: 2,
    lines: [
      {
        who: 'Pinjol 💸',
        text: 'Halo Bapak Ujang! Limit pinjaman naik jadi Rp 100.000. Tinggal pencet, langsung cair!',
        en: 'Hello Bapak Ujang! Your loan limit is now Rp 100,000. One click and it is yours!',
      },
    ],
    choices: [
      {
        label: 'Ambil pinjaman.',
        labelEn: 'Take the loan.',
        effect: { money: 100000, debt: 150000, temptation: 8 },
        after: [{ who: 'Pinjol 💸', text: 'Terima kasih! Bunga 10% per malam ya, Kak.', en: 'Thank you! 10% interest per night, Kak.' }],
      },
      { label: 'Tutup telepon.', labelEn: 'Hang up.', effect: { self: 3 } },
    ],
  },
  {
    id: 'r_atap_bocor',
    tags: ['desa'],
    weight: 1,
    lines: [{ who: '', text: 'Atap rumah bocor kena hujan. Kasur basah.', en: 'The roof leaks in the rain. The mattress is wet.' }],
    choices: [
      {
        label: 'Perbaiki Rp 25.000.',
        labelEn: 'Fix it for Rp 25,000.',
        cond: (s) => s.money >= 25000,
        effect: { money: -25000, trust: 2 },
      },
      { label: 'Pakai ember dulu.', labelEn: 'Use a bucket for now.', effect: { trust: -2 } },
    ],
  },
  {
    id: 'r_pengajian',
    tags: ['desa'],
    weight: 1,
    cond: (s) => s.bonds.ustadz >= 1,
    lines: [
      {
        who: 'Ustadz',
        text: 'Bapak Ujang, habis maghrib ada pengajian di pesantren. Sok mampir.',
        en: 'Bapak Ujang, there is a study circle after maghrib at the pesantren. Do come.',
      },
    ],
    choices: [
      {
        label: 'Datang ke pengajian.',
        labelEn: 'Go to the study circle.',
        effect: { self: 5, hope: 3, temptation: -8, energy: -5 },
        after: [
          {
            who: 'Ustadz',
            text: 'Alhamdulillah. Hati mah kudu diisi, bukan hanya lambung.',
            en: 'Alhamdulillah. The heart needs filling too, not just the stomach.',
          },
        ],
      },
      { label: 'Nanti dulu.', labelEn: 'Maybe later.', effect: {} },
    ],
  },
  {
    id: 'r_kucing',
    tags: ['kejutan'],
    weight: 1,
    lines: [{ who: '', text: 'Kucing warung mengeong-ngeong kelaparan.', en: 'The warung cat meows hungrily.' }],
    choices: [
      {
        label: 'Kasih makan Rp 3.000.',
        labelEn: 'Feed it for Rp 3,000.',
        cond: (s) => s.money >= 3000,
        effect: { money: -3000, self: 1 },
        after: [{ who: '', text: 'Kucingnya makan lahap lalu menempel di kaki Bapak.', en: 'It eats happily and rubs against your leg.' }],
      },
      { label: 'Abaikan.', labelEn: 'Ignore it.', effect: {} },
    ],
  },
  {
    id: 'r_begal_ayam',
    tags: ['kejutan'],
    weight: 1,
    lines: [{ who: '', text: 'Ada suara ribut: musang nyamber ayam tetangga!', en: "A commotion: a civet is snatching a neighbor's chicken!" }],
    choices: [
      {
        label: 'Kejar musangnya.',
        labelEn: 'Chase the civet.',
        effect: { self: 2, energy: -5 },
        after: [
          {
            who: 'Kang Iwan',
            text: 'Hatur nuhun Aa! Ayam mah eweh, keberanian mah langka.',
            en: 'Thanks Aa! Chickens are common, courage is rare.',
          },
        ],
      },
      { label: 'Lihat dari jendela.', labelEn: 'Watch from the window.', effect: {} },
    ],
  },
  {
    id: 'r_teman_sukses',
    tags: ['desa'],
    weight: 1,
    lines: [
      {
        who: 'Jajang (teman SMP)',
        text: 'Ujang! Lama teu panggih. Kuring ayeuna usaha di Bandung... eh, tapi judi mah teu bageur, Ujang.',
        en: 'Ujang! Long time no see. I run a business in Bandung now... but gambling is no good, Ujang.',
      },
    ],
    choices: [
      { label: 'Ngobrol cerita lama.', labelEn: 'Reminisce.', effect: { self: 2, hope: 1 } },
      {
        label: 'Pinjam duit ka Jajang.',
        labelEn: 'Borrow money from Jajang.',
        effect: { money: 50000, trust: -2, self: -2 },
        after: [{ who: 'Jajang', text: 'Yeuh... tapi pamali pinjam-pinjaman mah.', en: 'Here... but lending money is bad luck.' }],
      },
    ],
  },
  {
    id: 'r_slot_notif',
    tags: ['judi'],
    weight: 3,
    cond: (s) => s.temptation >= 30,
    lines: [
      {
        who: 'Hoki Terus 🎰',
        text: 'Selamat! Anda mendapat SPIN GRATIS! Buruan sebelum hangus!',
        en: 'Congrats! You won a FREE SPIN! Hurry before it expires!',
      },
    ],
    choices: [
      {
        label: 'Pakai spin gratis.',
        labelEn: 'Use the free spin.',
        effect: { temptation: 10, money: 5000 },
        after: [
          {
            who: 'Hoki Terus 🎰',
            text: 'Menang Rp 5.000! Deposit lagi untuk menang lebih besar!',
            en: 'You won Rp 5,000! Deposit more for bigger wins!',
          },
        ],
      },
      { label: 'Hapus aplikasinya (sementara).', labelEn: 'Delete the app (for now).', effect: { self: 4, temptation: -10 } },
    ],
  },
  {
    id: 'r_gotong_royong',
    tags: ['desa'],
    weight: 2,
    lines: [
      {
        who: 'Pak RW',
        text: 'Ujang, kerja bakti bersih-bersih kali di kampung. Bawa cangkul!',
        en: 'Ujang, village cleanup by the river today. Bring a hoe!',
      },
    ],
    choices: [
      {
        label: 'Ikut kerja bakti.',
        labelEn: 'Join the cleanup.',
        effect: { self: 3, trust: 2, energy: -10 },
        after: [{ who: 'Pak RW', text: 'Nah, ini baru warga! Nuhun Ujang.', en: 'Now that is a citizen! Thanks, Ujang.' }],
      },
      { label: 'Bilang sakit perut.', labelEn: 'Say your stomach hurts.', effect: { trust: -2 } },
    ],
  },
  {
    id: 'r_ocit_bond',
    tags: ['desa'],
    weight: 2,
    cond: (s) => s.bonds.ocit >= 2,
    lines: [
      {
        who: 'Mang Ocit',
        text: 'Aa, kuring mah geus kolot. Mun maneh hayang, warung ieu bisa diurus babarengan.',
        en: 'Aa, I am getting old. If you want, we could run this warung together.',
      },
    ],
    choices: [
      {
        label: 'Bantos jaga warung.',
        labelEn: 'Help run the warung.',
        effect: { money: 40000, trust: 2, self: 2 },
        after: [{ who: 'Mang Ocit', text: 'Nah! Warung mah hirup mun aya nu ngarawat.', en: 'There! A warung lives when someone cares for it.' }],
      },
      { label: 'Hatur nuhun, tapi henteu acan.', labelEn: 'Thanks, but not yet.', effect: {} },
    ],
  },
  {
    id: 'r_asep_bond',
    tags: ['utang'],
    weight: 2,
    cond: (s) => s.bonds.asep >= 2,
    lines: [
      {
        who: 'Kang Asep (penagih)',
        text: 'Aa, lain urusan hutang ayeuna. Ini lembur kuring kaleuleuwihi; dagang kopi di warung Aa?',
        en: 'Aa, this is not about the debt. I am overworked; can I get coffee at your warung?',
      },
    ],
    choices: [
      {
        label: 'Traktir kopi.',
        labelEn: 'Treat him to coffee.',
        effect: { trust: 4, bonds: 'asep' },
        after: [{ who: 'Kang Asep', text: 'Ieu mah langka. Hatur nuhun, Aa.', en: 'This is rare. Thank you, Aa.' }],
      },
      { label: 'Anteurkeun bae.', labelEn: 'Just wave him off.', effect: {} },
    ],
  },
  {
    id: 'r_boss_bond',
    tags: ['judi'],
    weight: 1,
    cond: (s) => s.bonds.boss >= 1,
    lines: [
      {
        who: 'Boss Judi Online',
        text: 'Bang Ujang, calon bandar! Kecil tapi potensial. Mau naik kelas?',
        en: 'Bang Ujang, a budding bookie! Small but promising. Want a promotion?',
      },
    ],
    choices: [
      {
        label: 'Ikut naik kelas.',
        labelEn: 'Take the promotion.',
        effect: { money: 300000, temptation: 20, self: -8, trust: -8 },
        after: [{ who: 'Boss Judi Online', text: 'Selamat, Bang. Warung Anda sekarang resmi jadi agen.', en: 'Congrats, Bang. Your warung is now an official agent.' }],
      },
      { label: 'Tolak mentah-mentah.', labelEn: 'Refuse flat.', effect: { self: 6, temptation: -8 } },
    ],
  },
  {
    id: 'r_ikan_langka',
    tags: ['kejutan'],
    weight: 1,
    cond: (s) => s.pancingan >= 1,
    lines: [{ who: '', text: 'Di kolam ada bayangan besar... ikan emas langka berkilau!', en: 'A huge shadow in the pond... a rare golden fish, glinting!' }],
    choices: [
      {
        label: 'Kejar ikannya.',
        labelEn: 'Chase the fish.',
        effect: { energy: -10, hope: 2 },
        after: [{ who: '', text: 'Ikan itu kabur dengan sombongnya. Tapi ceritanya bisa dijual... eh, itu cuma khayalan.', en: 'It escapes smugly. But the story sells... eh, that is just imagination.' }],
      },
      { label: 'Cukup dinikmati dari tepi.', labelEn: 'Just enjoy it from the bank.', effect: { self: 2 } },
    ],
  },
];
