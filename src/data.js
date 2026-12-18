// Semua konten game: ikan, toko, event cerita, pesan HP, dan ending.
// Setiap teks punya versi Indonesia dan Inggris (field "en"/"labelEn"/dst).

export { RANDOM_EVENTS } from './random-events.js';

export const FISH = [
  { name: 'Ikan Mujair', nameEn: 'Tilapia', base: 12000, weight: 34, difficulty: 0.15 },
  { name: 'Ikan Nila', nameEn: 'Nile Tilapia', base: 18000, weight: 26, difficulty: 0.3 },
  { name: 'Ikan Sepat', nameEn: 'Gourami', base: 9000, weight: 20, difficulty: 0.1 },
  { name: 'Ikan Lele', nameEn: 'Catfish', base: 22000, weight: 12, difficulty: 0.5 },
  { name: 'Ikan Mas', nameEn: 'Carp', base: 33000, weight: 6, difficulty: 0.65 },
  { name: 'Gurame Bapang', nameEn: 'Giant Gourami', base: 65000, weight: 2, difficulty: 0.9 },
];

export const SHOP = {
  pancingan: [
    { name: 'Pancing Bambu', nameEn: 'Bamboo Rod', price: 0, mult: 1, desc: 'Buat pemula. Ikan kecil pun jadi.', descEn: 'Beginner rod. Even small fish count.' },
    { name: 'Pancing Karbon', nameEn: 'Carbon Rod', price: 150000, mult: 1.8, desc: 'Ikan lebih gampang dan lebih mahal.', descEn: 'Easier catches, better prices.' },
    { name: 'Pancing Legendaris', nameEn: 'Legendary Rod', price: 600000, mult: 3, desc: 'Katanya pernah narik ikan sebesar motor.', descEn: 'They say it once pulled a fish the size of a motorbike.' },
  ],
  barang: [
    { id: 'motor', name: 'Motor Bebek', nameEn: 'Used Scooter', price: 300000, desc: 'Jalan kaki jadi 1,5x lebih cepat.', descEn: 'Move 1.5x faster.' },
    { id: 'mobil', name: 'Avanza Bekas', nameEn: 'Second-hand Minivan', price: 800000, desc: 'Gengsi naik, jalan 1,8x lebih cepat.', descEn: 'More status, move 1.8x faster.' },
    { id: 'renov', name: 'Renovasi Rumah', nameEn: 'House Renovation', price: 500000, desc: 'Genteng baru. Teteh pasti senang.', descEn: 'New roof. Teteh will love it.' },
    { id: 'kitab', name: 'Kitab Bekas', nameEn: 'Old Book', price: 30000, desc: 'Bacaan buat menenangkan hati.', descEn: 'Reading to calm the mind.' },
  ],
};

// Efek yang bisa dipakai pilihan event:
// { money, rel, energy, debt, flag, item, log }
export const EVENTS = [
  {
    id: 'e_tutorial',
    day: 1,
    lines: [
      {
        who: 'Bapak Ujang',
        text: 'Halo. Ini kampung saya: kolam di depan, warung kopi, pasar, pesantren tempat Dul mondok.',
        en: "Hello. This is my village: the pond up front, the coffee stall, the market, and the pesantren where Dul studies.",
      },
      {
        who: 'Bapak Ujang',
        text: 'Jalan pakai WASD/panah. Lihat sekeliling pakai mouse (klik layar dulu). E untuk interaksi, P buka HP.',
        en: 'Move with WASD/arrows. Look around with the mouse (click the screen first). E interacts, P opens your phone.',
      },
      {
        who: 'Bapak Ujang',
        text: 'Hotbar 1-4: HP, pancing, kopi, uang. Esc untuk jeda. Coba mancing dulu di kolam, euy!',
        en: 'Hotbar 1-4: phone, rod, coffee, money. Esc pauses. Try fishing at the pond first, euy!',
      },
      {
        who: 'Bapak Ujang',
        text: 'Meter di atas: ❤️ Teteh, 🎓 Dul, 🧠 kendali diri, 🎲 godaan judi. Jangan sampai ❤️ habis atau utang membengkak!',
        en: 'Top meters: ❤️ Teteh, 🎓 Dul, 🧠 self-control, 🎲 gambling urge. Do not let ❤️ run out or debt explode!',
      },
    ],
  },
  {
    id: 'e_istri_call',
    day: 2,
    lines: [
      {
        who: 'Teteh Rina (video call)',
        text: 'Aa... gaji Teteh baru masuk lho. Teteh kirim 200rb, buat jajan Dul di pesantren.',
        en: "Aa... my pay just came in. I'm sending 200k for Dul's pocket money at the pesantren.",
      },
      {
        who: 'Teteh Rina',
        text: 'Jangan dipakai judi atuh Aa. Teteh cape kerja di Taiwan.',
        en: "Please don't gamble it away, Aa. I'm exhausted working in Taiwan.",
      },
    ],
    choices: [
      {
        label: 'Aman, Teteh. Aa simpan buat Dul.',
        labelEn: "It's safe, Teteh. I'll save it for Dul.",
        effect: { trust: 8, hope: 6, log: 'Bapak Ujang menyimpan kiriman untuk Dul.' },
        after: [
          {
            who: 'Teteh Rina',
            text: 'Alhamdulillah... Aa mah paling bisa diandalkan.',
            en: 'Alhamdulillah... you are the most reliable, Aa.',
          },
        ],
      },
      {
        label: 'Iya iya... (besoknya uang dibawa ke warung)',
        labelEn: 'Yeah yeah... (next day the money goes to the warung)',
        effect: { money: 200000, trust: -15, self: -8, temptation: 12, gamble: true, log: 'Bapak Ujang membawa kiriman Teteh ke warung judi.' },
        after: [
          {
            who: 'Mang Ocit',
            text: 'Sok atuh Aa, keberuntungan mah datang ka urang nu wani!',
            en: 'Come on in, Aa. Luck favors the brave!',
          },
        ],
      },
    ],
  },
  {
    id: 'e_dul_kitab',
    day: 3,
    lines: [
      {
        who: 'Dul (WA)',
        text: 'Bapak... kitab fiqih Dul sobek, kudu beli baru. 50rb. Boleh minta?',
        en: 'Bapak... my fiqh book is torn, I need a new one. 50k. May I ask for it?',
      },
    ],
    choices: [
      {
        label: 'Kirim Rp 50.000 buat Dul.',
        labelEn: 'Send Rp 50,000 to Dul.',
        cond: (s) => s.money >= 50000,
        effect: { money: -50000, hope: 10, trust: -2, log: 'Bapak mengirim uang kitab untuk Dul.' },
        after: [
          {
            who: 'Dul (WA)',
            text: 'Hatur nuhun Bapak! Doakan Dul hafal cepat.',
            en: 'Thank you, Bapak! Pray I memorize quickly.',
          },
        ],
      },
      {
        label: 'Bilang belum ada uang.',
        labelEn: "Say there's no money yet.",
        effect: { hope: -8, log: 'Dul minta uang kitab, tapi ditolak.' },
        after: [{ who: 'Dul (WA)', text: 'Oh... iya Bapak.', en: 'Oh... okay, Bapak.' }],
      },
    ],
  },
  {
    id: 'e_ocit_ajak',
    day: 4,
    lines: [
      {
        who: 'Mang Ocit',
        text: 'Aa Ujang! Ada bandar dari kota, modal gede. Ikut? Sekali main mah bisa ganti nasib.',
        en: 'Aa Ujang! A big-city bookie is here with serious cash. Joining? One round could change your fate.',
      },
    ],
    choices: [
      {
        label: 'Ikut, sekali ini aja. (Rp 50.000)',
        labelEn: 'Join, just this once. (Rp 50,000)',
        cond: (s) => s.money >= 50000,
        effect: { money: -50000, self: -6, temptation: 10, gamble: true, log: 'Bapak ikut judi bandar kota dan kalah.' },
        after: [
          {
            who: 'Mang Ocit',
            text: 'Astagfirullah... yeuh, tagihan mah tetep jalan euy.',
            en: 'Astagfirullah... well, the bills keep coming anyway.',
          },
        ],
      },
      {
        label: 'Tidak, ah. Lagi kapok.',
        labelEn: "No. I've had enough.",
        effect: { self: 5, temptation: -5, log: 'Bapak menolak ajakan judi.' },
        after: [
          {
            who: 'Mang Ocit',
            text: 'Heh? Biasa aja atuh kalau kapok mah.',
            en: "Huh? Everyone says that when they're broke.",
          },
        ],
      },
    ],
  },
  {
    id: 'e_penagih',
    day: 5,
    cond: (s) => s.debt > 0,
    lines: [
      {
        who: 'Kang Asep (penagih)',
        text: (s) => `Aa Ujang. Pinjaman Rp ${fmt(s.debt)} udah jatuh tempo. Bayar sekarang, atau saya bawa motornya.`,
        en: (s) => `Aa Ujang. Your Rp ${fmt(s.debt)} loan is due. Pay now, or I take the motorbike.`,
      },
    ],
    choices: [
      {
        label: 'Bayar utangnya.',
        labelEn: 'Pay the debt.',
        effect: { payDebt: true, trust: 3, bonds: 'asep', log: 'Bapak membayar utang pinjol.' },
        after: [
          {
            who: 'Kang Asep',
            text: 'Hatur nuhun Aa. Lain kali mah jangan pinjam lagi.',
            en: "Thank you, Aa. Don't borrow again next time.",
          },
        ],
      },
      {
        label: 'Kabur lewat belakang rumah.',
        labelEn: 'Run out the back door.',
        effect: { trust: -10, debt: 50000, self: -4, log: 'Bapak kabur dari penagih, utang bertambah.' },
        after: [
          {
            who: 'Kang Asep',
            text: 'KABUUUR?! Nambahin bunganya jadi Rp 50rb, awas ya!',
            en: 'RUNNING?! That adds Rp 50k in interest, watch out!',
          },
        ],
      },
    ],
  },
  {
    id: 'e_dul_sakit',
    day: 6,
    lines: [
      {
        who: 'Ustadz (telepon)',
        text: 'Bapak Ujang, Dul demam tinggi. Kudu dibawa ke klinik, perkiraan 100rb.',
        en: "Bapak Ujang, Dul has a high fever. He needs a clinic visit, about 100k.",
      },
    ],
    choices: [
      {
        label: 'Bayar klinik Rp 100.000.',
        labelEn: 'Pay the clinic, Rp 100,000.',
        cond: (s) => s.money >= 100000,
        effect: { money: -100000, hope: 12, trust: 4, log: 'Bapak membayar klinik Dul.' },
        after: [
          {
            who: 'Ustadz',
            text: 'Alhamdulillah, Dul sudah dirawat. Hatur nuhun Bapak.',
            en: 'Alhamdulillah, Dul is treated. Thank you, Bapak.',
          },
        ],
      },
      {
        label: 'Minta ustadz yang talangi dulu.',
        labelEn: 'Ask the ustadz to cover it first.',
        effect: { hope: -12, trust: -4, log: 'Bapak tidak sanggup bayar klinik Dul.' },
        after: [
          {
            who: 'Ustadz',
            text: '...Baik, saya talangi dulu. Tapi ini bukan yang pertama, Pak.',
            en: "...Fine, I'll cover it. But this is not the first time, Pak.",
          },
        ],
      },
    ],
  },
  {
    id: 'e_kiriman',
    day: 7,
    effect: { money: 250000, log: 'Kiriman Teteh Rina masuk Rp 250.000.' },
    lines: [
      {
        who: 'Teteh Rina (WA)',
        text: 'Aa, kiriman bulan ini 250rb. Teteh tahun ini kudu lembur, jadi jarang bisa video call.',
        en: "Aa, this month's transfer is 250k. I have to work overtime this year, so fewer video calls.",
      },
      { who: 'Teteh Rina', text: 'Titip salam buat Dul. Jaga diri euy.', en: 'Say hi to Dul. Take care, euy.' },
    ],
  },
  {
    id: 'e_penagih2',
    day: 10,
    cond: (s) => s.debt > 0,
    lines: [
      {
        who: 'Kang Asep (penagih)',
        text: (s) => `Aa, utang Rp ${fmt(s.debt)} masih jalan. Kali ini saya bawa teman.`,
        en: (s) => `Aa, the Rp ${fmt(s.debt)} debt is still running. This time I brought friends.`,
      },
    ],
    choices: [
      {
        label: 'Bayar sebagian Rp 100.000.',
        labelEn: 'Pay part, Rp 100,000.',
        cond: (s) => s.money >= 100000,
        effect: { payPartial: 100000, log: 'Bapak mencicil utang pinjol.' },
        after: [
          {
            who: 'Kang Asep',
            text: 'Nah kitu. Sisa utangnya jangan lupa ya.',
            en: "That's it. Don't forget the rest.",
          },
        ],
      },
      {
        label: 'Bilang belum ada uang.',
        labelEn: "Say there's no money.",
        effect: { rel: -8, log: 'Penagih kedua kali datang.' },
        after: [{ who: 'Kang Asep', text: 'Hmm. Bunga tetap jalan, Aa.', en: 'Hmm. Interest keeps running, Aa.' }],
      },
    ],
  },
  {
    id: 'e_tetangga',
    day: 8,
    lines: [
      {
        who: 'Kang Iwan (tetangga)',
        text: 'Ehem... Aa Ujang, kerja apa sekarang? Kok tiap sore ada di warung?',
        en: 'Ehem... Aa Ujang, what do you do now? Why are you at the warung every afternoon?',
      },
    ],
    choices: [
      {
        label: 'Jujur: lagi mancing, lagi nyari jalan.',
        labelEn: 'Be honest: fishing and looking for a way.',
        effect: { trust: 5, self: 2, log: 'Bapak jujur ke tetangga.' },
        after: [
          {
            who: 'Kang Iwan',
            text: 'Nyah... mancing mah jalan hidup, gampang. Tapi inget Dul euy.',
            en: "Well... fishing is a living, sure. But remember Dul, euy.",
          },
        ],
      },
      {
        label: 'Bohong: "Lagi proyek gede dari kota."',
        labelEn: 'Lie: "I have a big project from the city."',
        effect: { trust: -3, self: -2, log: 'Bapak membual ke tetangga.' },
        after: [{ who: 'Kang Iwan', text: 'Oh... proyek. Iya iya. Hmm.', en: 'Oh... a project. Sure sure. Hmm.' }],
      },
    ],
  },
  {
    id: 'e_boss',
    day: 9,
    lines: [
      {
        who: 'Boss Judi Online',
        text: 'Bang Ujang. Saya dengar Anda jago mancing... dan sering kalah judi. Saya kasih modal Rp 500rb, tapi sertifikat rumah jadi jaminan.',
        en: "Bang Ujang. I hear you're good at fishing... and bad at gambling. I'll front you Rp 500k, but your house certificate is the collateral.",
      },
    ],
    choices: [
      {
        label: 'Terima modal Rp 500.000. (rumah jadi jaminan)',
        labelEn: 'Take the Rp 500,000. (house as collateral)',
        effect: { money: 500000, trust: -10, temptation: 20, flag: 'rumahJaminan', bonds: 'boss', gamble: true, log: 'Bapak menerima modal judi dengan jaminan rumah.' },
        after: [
          {
            who: 'Boss Judi Online',
            text: 'Hati-hati Bang. Rumah Anda sekarang milik saya... kalau kalah.',
            en: 'Careful, Bang. Your house is mine now... if you lose.',
          },
        ],
      },
      {
        label: 'Tolak. Rumah buat Teteh dan Dul.',
        labelEn: 'Refuse. The house is for Teteh and Dul.',
        effect: { self: 6, temptation: -6, log: 'Bapak menolak modal judi.' },
        after: [
          {
            who: 'Boss Judi Online',
            text: 'Sayang sekali. Tapi pintu saya selalu terbuka.',
            en: 'A pity. But my door is always open.',
          },
        ],
      },
    ],
  },
  {
    id: 'e_istri_curiga',
    day: 10,
    lines: [
      {
        who: 'Teteh Rina (video call)',
        text: 'Aa. Teteh denger dari Dul, Bapak sering di warung. Ada apa? Teteh kudu jujur sama Aa: masih main judi?',
        en: 'Aa. Dul told me you are always at the warung. What is going on? Be honest with me: are you still gambling?',
      },
    ],
    choices: [
      {
        label: 'Jujur dan berhenti judi.',
        labelEn: 'Tell the truth and stop gambling.',
        // kalau godaan sudah tinggi, kejujuran ini terkunci
        cond: (s) => s.temptation < 70,
        effect: { flag: 'sadar', trust: 15, self: 10, temptation: -15, log: 'Bapak berjanji berhenti judi.' },
        after: [
          {
            who: 'Teteh Rina',
            text: '...Hatur nuhun Aa sudah jujur. Teteh di sini juga berat. Ayo sama-sama.',
            en: '...Thank you for being honest. It is hard here too. Let us do this together.',
          },
        ],
      },
      {
        label: 'Ngeles: cuma ngobrol sama Mang Ocit.',
        labelEn: 'Dodge: just chatting with Mang Ocit.',
        effect: { trust: -12, log: 'Bapak berbohong soal judi.' },
        after: [
          {
            who: 'Teteh Rina',
            text: 'Ya sudah. Teteh percaya... walaupun susah.',
            en: 'Fine. I believe you... even if it is hard.',
          },
        ],
      },
    ],
  },
  {
    id: 'e_teteh_video',
    day: 11,
    cond: (s) => s.trust >= 65,
    effect: { trust: 5, log: 'Video call Teteh hangat.' },
    lines: [
      {
        who: 'Teteh Rina (video call)',
        text: 'Aa! Teteh barusan video call sama Dul. Katanya Bapak sekarang sering ke pesantren? Teteh senang...',
        en: 'Aa! I just video-called Dul. He says you visit the pesantren often now? I am happy...',
      },
      {
        who: 'Teteh Rina',
        text: 'Pelan-pelan ya Aa. Teteh sama Dul cuma butuh Bapak sehat dan jujur.',
        en: 'Slowly, Aa. Dul and I just need you healthy and honest.',
      },
    ],
  },
  {
    id: 'e_teteh_diam',
    day: 11,
    cond: (s) => s.trust < 40,
    effect: { trust: -3, log: 'Teteh tidak membalas pesan.' },
    lines: [
      {
        who: '',
        text: 'Chat Bapak ke Teteh hanya dibaca. Tidak dibalas.',
        en: "Bapak's messages to Teteh are only read. No reply.",
      },
    ],
  },
  {
    id: 'e_rw',
    day: 11,
    lines: [
      {
        who: 'Pak RW',
        text: 'Ujang. Saya butuh orang angkat barang di pasar, Rp 150rb seminggu. Serabutan tapi halal. Mau?',
        en: 'Ujang. I need someone to carry goods at the market, Rp 150k a week. Odd jobs, but honest. Want it?',
      },
    ],
    choices: [
      {
        label: 'Mau, Pak RW.',
        labelEn: 'Yes, Pak RW.',
        effect: { money: 150000, energy: -10, trust: 5, self: 4, log: 'Bapak mulai kerja serabutan di pasar.' },
        after: [
          {
            who: 'Pak RW',
            text: 'Nah kitu! Keringat mah lebih wangi daripada dadu.',
            en: 'That is it! Sweat smells better than dice.',
          },
        ],
      },
      {
        label: 'Ah, berat. Nanti dulu.',
        labelEn: 'Ah, too heavy. Maybe later.',
        effect: { trust: -3, log: 'Bapak menolak kerja dari Pak RW.' },
        after: [
          {
            who: 'Pak RW',
            text: 'Sok atuh. Tapi pintu warung mah teu kungsi nutup euy.',
            en: 'Suit yourself. But the warung door never closes, euy.',
          },
        ],
      },
    ],
  },
  {
    id: 'e_bebas_utang',
    day: 12,
    cond: (s) => s.debt === 0,
    effect: { trust: 5, log: 'Hari tanpa penagih. Rumah terasa lebih lega.' },
    lines: [
      {
        who: '',
        text: 'Tidak ada pesan penagih hari ini. Bapak duduk di teras, dan untuk pertama kalinya rumah terasa lega.',
        en: 'No collector messages today. Bapak sits on the porch, and for the first time the house feels light.',
      },
    ],
  },
  {
    id: 'e_dul_pulang',
    day: 12,
    lines: [
      {
        who: 'Dul',
        text: 'Bapak! Dul pulang libur. Eh... kenapa warung mah ramai terus Bapak di sana?',
        en: 'Bapak! I am home for the break. Wait... why are you always at the warung?',
      },
      {
        who: 'Dul',
        text: 'Bapak... Dul di pesantren diajar: rerzeki mah moal tumpang tindih. Tabah, tapi ikhtiar.',
        en: 'Bapak... at the pesantren they teach: sustenance never overlaps. Be patient, but make an effort.',
      },
    ],
    choices: [
      {
        label: 'Minta maaf ke Dul.',
        labelEn: 'Apologize to Dul.',
        effect: { hope: 10, trust: 4, log: 'Bapak minta maaf ke Dul.' },
        after: [
          {
            who: 'Dul',
            text: 'Dul bukan minta Bapak sempurna. Dul minta Bapak ada.',
            en: 'I do not need you to be perfect. I need you to be there.',
          },
        ],
      },
      {
        label: 'Aih, masih kecil juga nasihatin Bapak.',
        labelEn: 'A kid lecturing his father.',
        effect: { hope: -10, trust: -4, log: 'Bapak membentak Dul.' },
        after: [{ who: 'Dul', text: '...Iya, Bapak.', en: '...Okay, Bapak.' }],
      },
    ],
  },
  {
    id: 'e_final',
    day: 13,
    effect: { trust: -5, log: 'Tekanan penagih membuat rumah tegang.' },
    lines: [
      {
        who: 'Kang Asep (penagih)',
        text: 'Aa. Duit dapur, uang sekolah Dul, tagihan listrik. Rincian hari ini. Bayar, atau lembar ini saya buka di depan umum.',
        en: 'Aa. Kitchen money, school money for Dul, the electricity bill. Today\'s breakdown. Pay, or I read this aloud in public.',
      },
      {
        who: 'Teteh Rina (WA)',
        text: 'Aa... Teteh dengar-dengar ada penagih ke rumah. Ada apa sebenarnya?',
        en: 'Aa... I heard there was a collector at the house. What is really going on?',
      },
    ],
  },
  {
    id: 'e_kiriman2',
    day: 14,
    effect: { money: 250000, log: 'Kiriman Teteh Rina masuk Rp 250.000.' },
    lines: [
      {
        who: 'Teteh Rina (WA)',
        text: 'Aa, kiriman terakhir bulan ini 250rb. Teteh pulang tahun depan, doakan ya.',
        en: 'Aa, the last transfer this month is 250k. I will be home next year, pray for me.',
      },
    ],
  },
  {
    id: 'e_boss_jaminan',
    day: 13,
    cond: (s) => !!s.flags.rumahJaminan,
    lines: [
      {
        who: 'Boss Judi Online',
        text: 'Bang Ujang. Modal Rp 500rb kemarin, sekarang rumahnya jadi milik saya. Kecuali Anda bisa bayar Rp 500.000 hari ini.',
        en: 'Bang Ujang. That Rp 500k loan? The house is mine now. Unless you can pay Rp 500,000 today.',
      },
    ],
    choices: [
      {
        label: 'Bayar Rp 500.000.',
        labelEn: 'Pay Rp 500,000.',
        cond: (s) => s.money >= 500000,
        effect: { money: -500000, flag: 'rumahJaminanLunas', log: 'Bapak melunasi jaminan rumah.' },
        after: [
          {
            who: 'Boss Judi Online',
            text: 'Wah, ada duitnya. Baiklah, rumah tetap punya Anda. Tapi pintu saya tetap terbuka.',
            en: 'Well, you have the money. Fine, the house is yours. But my door stays open.',
          },
        ],
      },
      {
        label: 'Serahkan saja kuncinya.',
        labelEn: 'Just hand over the keys.',
        effect: { trust: -25, hope: -10, flag: 'rumahDiambil', log: 'Rumah diambil boss judi.' },
        after: [
          {
            who: 'Boss Judi Online',
            text: 'Terima kasih, Bang. Sekarang rumah ini punya saya.',
            en: 'Thank you, Bang. The house is mine now.',
          },
          {
            who: '',
            text: 'Bapak pulang ke rumah yang pintunya bukan lagi miliknya sendiri.',
            en: 'Bapak returns to a house whose door is no longer his.',
          },
        ],
      },
    ],
  },
  {
    id: 'e_malam_terakhir',
    day: 14,
    lines: [
      {
        who: 'Mang Ocit',
        text: 'Aa Ujang. Besok mah hari terakhir bulan ieu. Sok dipikir: naon nu kapendak, naon nu ilang?',
        en: 'Aa Ujang. Tomorrow is the last day of the month. Think it over: what did you gain, what did you lose?',
      },
      {
        who: '',
        text: 'Bapak berdiri di halaman. Lampu pesantren nyala jauh di sana.',
        en: 'Bapak stands in the yard. The pesantren lights shine far away.',
      },
    ],
  },
];

export const ENDINGS = [
  {
    id: 'hancur',
    emoji: '💔',
    title: 'Keluarga Hancur',
    titleEn: 'Family Falls Apart',
    cond: (s) => s.trust <= 0 || s.debt - s.money >= 500000,
    text: () => 'Teteh Rina berhenti kirim uang. Kang Asep membawa motornya. Dul hanya menatap Bapak lewat pintu yang tertutup... Tapi rumah masih ada. Bisa dimulai lagi, asal mau.',
    textEn: () => 'Teteh Rina stops sending money. Kang Asep takes the motorbike. Dul only looks at Bapak through a closed door... But the house is still there. It can start again, if he wants.',
  },
  {
    id: 'sadar',
    emoji: '🕊️',
    title: 'Sadar & Harmonis',
    titleEn: 'Awake & Whole',
    cond: (s) => s.flags.sadar && s.trust >= 60 && s.self >= 50 && s.temptation <= 35 && s.daysSinceGamble >= 2,
    text: () => 'Bapak berhenti judi. Teteh pulang kampung tahun depan. Dul hafal 30 juz sedikit demi sedikit. Uangnya memang pas-pasan, tapi meja makan selalu penuh.',
    textEn: () => 'Bapak stops gambling. Teteh comes home next year. Dul slowly memorizes the Quran. Money is tight, but the dinner table is always full.',
  },
  {
    id: 'bandar',
    emoji: '🎰',
    title: 'Bandar Baru',
    titleEn: 'The New Bookie',
    hidden: true,
    cond: (s) => s.money - s.debt >= 1200000 && s.temptation >= 55,
    text: () => 'Uangnya banyak, tapi sumbernya busuk. Bapak sekarang punya warung sendiri... yang dipakai orang lain untuk judi. Dul berhenti membalas chat.',
    textEn: () => 'The money is big, but its source is rotten. Bapak now owns a warung... where others gamble. Dul stops replying to messages.',
  },
  {
    id: 'sultan',
    emoji: '👑',
    title: 'Sultan Kampung',
    titleEn: 'Village Sultan',
    cond: (s) => s.money - s.debt >= 1000000 && (s.items.renov || s.items.mobil),
    text: () => 'Rumah sudah dipugar, warung Mang Ocit akhirnya kalah ramai sama halaman rumah Bapak. Orang kampung manggil "Aa Sultan", padahal aslinya cuma rajin mancing dan sempat beruntung.',
    textEn: () => 'The house is renovated, and Mang Ocit\'s warung is finally quieter than Bapak\'s yard. The village calls him "Aa Sultan", though he is really just a lucky fisherman.',
  },
  {
    id: 'penebus',
    emoji: '🏠',
    title: 'Penebus Rumah',
    titleEn: 'Redeemer of the House',
    cond: (s) => s.flags.rumahJaminanLunas && s.trust >= 50,
    text: () => 'Bapak pernah mempertaruhkan rumah, lalu menebusnya kembali. Teteh tidak tahu seluruhnya, tapi malam itu ia bilang: "Aa geus dewasa." Dul hanya tersenyum dari pesantren lewat video call.',
    textEn: () => 'Bapak once gambled the house, then bought it back. Teteh does not know everything, but that night she said: "Aa has grown up." Dul just smiled from the pesantren over video call.',
  },
  {
    id: 'hafiz',
    emoji: '📖',
    title: 'Bintang Pesantren',
    titleEn: 'Star of the Pesantren',
    cond: (s) => s.hope >= 85,
    text: () => 'Dul lulus dengan predikat hafiz. Orang-orang datang ke rumah bukan untuk main dadu, tapi untuk minta doa. Bapak berdiri di belakang, menyeka mata dengan punggung tangan.',
    textEn: () => 'Dul graduates as a hafiz. People come to the house not for dice, but for prayers. Bapak stands in the back, wiping his eyes with the back of his hand.',
  },
  {
    id: 'utuh',
    emoji: '🏡',
    title: 'Keluarga Utuh',
    titleEn: 'Family Whole',
    cond: (s) => s.trust >= 90 && s.hope >= 75 && s.self >= 65,
    text: () => 'Tidak ada rumah baru, tidak ada mobil. Yang ada: Teteh percaya penuh, Dul bangga, dan Bapak belajar berhenti. Kadang itu sudah lebih dari cukup.',
    textEn: () => 'No new house, no car. What there is: Teteh fully trusts him, Dul is proud, and Bapak learned to stop. Sometimes that is more than enough.',
  },
  {
    id: 'biasa',
    emoji: '🐟',
    title: 'Hidup Terus Berjalan',
    titleEn: 'Life Goes On',
    cond: () => true,
    text: () => 'Tidak kaya, tidak hancur. Bapak tetap mancing, Teteh tetap kerja, Dul tetap mondok. Kadang di kolam Bapak ngeliat wajah sendiri, dan bertanya: ini mau sampai kapan?',
    textEn: () => 'Not rich, not broken. Bapak keeps fishing, Teteh keeps working, Dul keeps studying. Sometimes at the pond Bapak sees his own face and asks: how long will this go on?',
  },
];

export function chatMessages(s) {
  const msgs = [];
  msgs.push({
    from: 'Teteh Rina',
    text: 'Aa, udah makan? Jangan lupa solat euy. Di Taiwan mah dingin.',
    textEn: 'Aa, have you eaten? Do not forget your prayers. It is cold in Taiwan.',
    day: 1,
  });
  if (s.day >= 3) msgs.push({ from: 'Dul', text: 'Bapak, hafalan Dul udah 3 juz. Doakan ya.', textEn: 'Bapak, I have memorized 3 juz. Pray for me.', day: 2 });
  if (s.day >= 5)
    msgs.push({
      from: 'Mang Ocit',
      text: 'Aa, warung buka sampai tengah malam. Dadu baru dari kota!',
      textEn: 'Aa, the warung is open until midnight. New dice from the city!',
      day: 4,
    });
  if (s.debt > 0)
    msgs.push({
      from: 'Pinjol 💸',
      text: `Pinjaman Rp ${fmt(s.debt)} jatuh tempo hari ${s.debtDueDay}. Bunga 20% di muka + 10% per malam.`,
      textEn: `Loan of Rp ${fmt(s.debt)} is due on day ${s.debtDueDay}. 20% upfront + 10% per night interest.`,
      day: s.day,
    });
  if (s.day >= 7)
    msgs.push({
      from: 'Teteh Rina',
      text: 'Kiriman 250rb udah Teteh transfer. Maaf bulan ini cuma segitu.',
      textEn: 'I sent the 250k. Sorry it is only that much this month.',
      day: 6,
    });
  if (s.flags.sadar)
    msgs.push({
      from: 'Teteh Rina',
      text: 'Teteh bangga Aa mau jujur. Pelan-pelan ya.',
      textEn: 'I am proud you were honest. Take it slowly.',
      day: s.day,
    });
  if (s.trust <= 30)
    msgs.push({
      from: 'Teteh Rina',
      text: 'Aa... Teteh capek. Kita ngobrol nanti ya.',
      textEn: 'Aa... I am tired. Let us talk later.',
      day: s.day,
    });
  if (s.temptation >= 70)
    msgs.push({
      from: 'Hoki Terus 🎰',
      text: 'PROMO! Deposit 50rb bonus 50rb! Jangan sampai kehabisan!',
      textEn: 'PROMO! Deposit 50k get 50k bonus! Do not miss out!',
      day: s.day,
    });
  return msgs;
}

export const SLOT_SYMBOLS = ['🐟', '🦐', '🐚', '💰', '🥒', '🎰'];

export function fmt(n) {
  const neg = n < 0;
  const s = Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (neg ? '-' : '') + s;
}
