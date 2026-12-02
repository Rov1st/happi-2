// ========================================
// CHATCAT — BAB 2: "Agak Aneh"
// ========================================
// Hari ulang tahun Iko ke-16.
// Gaya Ren: huruf kecil semua, kalem, jarang tanda baca, tanpa "wkwk" & tanpa "btw".
// Tawa Ren: "ahaahashaaash". Tanpa emoji keyboard di chat.

import {
  ren,
  slipMsg,
  addFlags,
  sticker,
  sys,
  setPhase,
  setTime,
  timeskip,
  deletedMsg,
  ikoPhoto,
  choice,
  when,
  wait,
  end,
} from '../../js/chatcat/script.js';

export const bab2 = {
  title: 'Bab 2: Agak Aneh',
  script: [
    // ==================== ADEGAN A: PAGI (06.12) ====================
    setPhase('PAGI_RUMAH'),
    setTime('06.12', 'morning'),
    sys('— Bab 2: Agak Aneh —'),
    ren('selamat ulang tahun'),
    ren('yang ke-16 ya'),
    ren('semoga makin rajin'),
    ren('ahaahashaaash bercanda'),
    choice([
      {
        label: 'makasih ren',
        effects: { affection: 1 },
        next: [ren('sama-sama'), ren('aku udah nungguin hari ini dari kemarin')],
      },
      {
        label: 'makasih, masih ngantuk bgt',
        effects: { affection: 1 },
        next: [ren('cuci muka dulu'), ren('jangan tidur lagi')],
      },
      {
        label: 'inget aja kamu',
        effects: { affection: 1 },
        next: [ren('ya inget lah'), ren('tanggal segini mana mungkin lupa')],
      },
    ]),
    ren('hari ini sekolah kan'),
    ren('jangan telat'),
    choice([
      { label: 'iya iya, bentar lagi bangun', next: [ren('dari tadi kamu bilang bentar lagi')] },
      { label: 'males bgt sekolah', next: [ren('sama sih'), ren('tapi dateng aja')] },
      { label: 'boleh bolos ga', next: [ren('ga boleh'), ren('nanti malem aku temenin chat')] },
    ]),
    ren('yaudah aku juga siap-siap'),
    ren('sampe nanti ya'),
    setPhase('PAGI_BERANGKAT'),
    sys('Ketuk pintu di Camera.exe untuk berangkat sekolah.'),
    wait('school_break'),

    // ==================== ADEGAN D: ISTIRAHAT SEKOLAH ====================
    setPhase('ISTIRAHAT_CHAT'),
    setTime('10.15', 'morning'),
    sys('— Jam Istirahat —'),
    ren('lagi istirahat?'),
    ren('udah makan?'),
    choice([
      {
        label: 'udah, mbg barusan',
        effects: { affection: 1 },
        next: [ren('enak?'), ren('aku mah belum makan')],
      },
      {
        label: 'udah, nasi doang sih',
        next: [ren('ya tetep makan')],
      },
    ]),
    ren('pap dong'),
    choice([
      {
        label: 'nih',
        effects: { affection: 1 },
        next: [ikoPhoto('selfie'), ren('oke'), ren('udah cakep')],
      },
      {
        label: 'lagi jelek, nanti aja',
        next: [ren('yaudah'), ren('nanti ya')],
      },
      {
        label: '(kirim pap muka jelek)',
        effects: { affection: 1 },
        next: [ikoPhoto('selfie_silly'), ren('ahaahashaaash'), ren('kamu emang gitu')],
      },
    ]),
    setPhase('SEKOLAH_EKSPLORASI'),
    setTime('10.35', 'morning'),
    timeskip('10.35', 'Bel masuk berbunyi...', { theme: 'dawn', holdMs: 750 }),
    sys('Bel masuk berbunyi. Buka Camera.exe untuk kembali ke pelajaran kedua.'),
    wait('warung_chat'),

    // ==================== ADEGAN F: WARUNG (PULANG SEKOLAH) ====================
    setTime('15.40', 'afternoon'),
    sys('— Di Depan Warung —'),
    ren('kamu lewat warung yang biasa ya'),
    ren('tadi kayaknya aku liat'),
    ren('ahaahashaaash'),
    choice([
      {
        label: 'kok tau aku lewat warung?',
        effects: { suspicion: 1, slip: 1 },
        next: [
          slipMsg('kamu kan tiap hari lewat situ', 'warung / rute pulang'),
          ren('kayaknya pernah bilang'),
        ],
      },
      {
        label: 'iya, mau beli es',
        effects: { wantBuyIce: true },
        next: [ren('beliin satu buat aku'), ren('ahaahashaaash')],
      },
      {
        label: 'kamu di sini? mana?',
        effects: { suspicion: 1, contradiction: 1 },
        next: [
          ren('ngga lah'),
          slipMsg('aku di rumah', 'warung vs di rumah', [
            'Ren (di warung): "tadi kayaknya aku liat"',
            'Ren (sekarang): "ngga lah, aku di rumah"',
          ]),
          ren('serius amat'),
        ],
      },
    ]),
    setPhase('PULANG_LANJUT'),
    sys('Lanjutkan perjalanan pulang di Camera.exe.'),
    wait('reach_home'),

    // ==================== ADEGAN G: SORE DI KAMAR ====================
    setPhase('SORE_CHAT'),
    setTime('16.25', 'afternoon'),
    sys('— Sore Hari —'),
    ren('udah sampe?'),
    choice([
      {
        label: 'udah, capek bgt',
        effects: { affection: 1 },
        next: [ren('istirahat dulu'), ren('nanti malem ngobrol ya')],
      },
      {
        label: 'udah, mau rebahan dulu',
        next: [ren('iya'), ren('nanti malem aja')],
      },
    ]),

    // ==================== ADEGAN H: MALAM ====================
    setPhase('MALAM_CHAT'),
    setTime('20.15', 'night'),
    timeskip('20.15', 'Malam harinya...', { theme: 'dark', holdMs: 950 }),
    sys('— Malam Hari —'),
    ren('udah makan malem?'),
    choice([
      { label: 'udah dong', effects: { affection: 1 }, next: [ren('bagus')] },
      { label: 'udah, sambil scroll tiktok', next: [ren('makan jangan sambil hp')] },
    ]),

    // H.1 Kado, Alibi Kado (Q1), & Slip bangku dekat jendela
    ren('kadonya udah dibuka?'),
    when(
      (s) => s.flags.openedGift,
      [ren('suka ga gantungannya')],
      [
        when(
          (s) => s.flags.giftFound,
          [ren('belum dibuka ya'), ren('yaudah buka nanti')],
          [ren('yang di laci'), ren('yang di bangku kamu deket jendela'), ren('belum ketemu?')],
        ),
      ],
    ),
    when(
      (s) => !!s.flags.giftFound,
      [
        choice([
          {
            label: 'udah, makasih',
            effects: { affection: 1 },
            next: [ren('sama-sama')],
          },
          {
            label: 'kok bisa ada di laci kelasku?',
            effects: { suspicion: 1 },
            next: [
              when(
                (s) => !!s.flags.askedGiftAtSchool,
                [
                  addFlags({ contradiction: 1 }),
                  slipMsg('aku titip ke temen sekolahmu', 'alibi kado di laci', [
                    'Dita & Raka: "ga ada yang titip ke aku."',
                    'Ren: "aku titip ke temen sekolahmu"',
                  ]),
                ],
                [ren('aku titip ke temen sekolahmu')],
              ),
              ren('lupa namanya ahaahashaaash'),
            ],
          },
          {
            label: 'belum dibuka',
            effects: {},
            next: [ren('yaudah, nanti aja')],
          },
        ]),
      ],
      [],
    ),
    ren('bangku kamu yang deket jendela itu kan paling enak buat ngelamun'),
    choice([
      {
        label: 'kok kamu tau aku duduk deket jendela?',
        effects: { suspicion: 1, slip: 1 },
        next: [
          slipMsg('kamu pernah bilang', 'bangku dekat jendela'),
          ren('kayaknya'),
          ren('aku salah inget ya'),
        ],
      },
      {
        label: 'iya, enak banget buat ngelamun',
        effects: { affection: 1 },
        next: [ren('nah kan')],
      },
      {
        label: 'kamu liat dari mana?',
        effects: { suspicion: 1, slip: 1 },
        next: [
          slipMsg('kamu pernah bilang', 'bangku dekat jendela'),
          ren('kayaknya'),
          ren('aku salah inget ya'),
        ],
      },
    ]),

    // H.2 Ren minta lihat gantungan kunci (jika kado dibuka)
    when(
      (s) => s.flags.openedGift,
      [
        ren('gantungannya fotoin dong'),
        ren('aku pengen liat kamu pasang'),
        sys('Ren meminta melihat gantungan kuncimu. Buka Camera.exe dan klik tas sekolah.'),
        wait('keychain_photo'),
        when(
          (s) => s.flags.showedKeychain,
          [ren('cocok')],
          [ren('yaudah nanti aja')],
        ),
      ],
      [],
    ),

    // H.3 Ren Berperan Sebagai Pelindung (tanpa pengakuan!)
    ren('hari ini aman di sekolah?'),
    (() => {
      const protectBlock = [
        ren('serius?'),
        ren('jaketnya hitam doang?'),
        when(
          (s) => !s.flags.heardCap,
          [
            addFlags({ slip: 1 }),
            slipMsg('topinya juga hitam kan', 'topi hitam'),
          ],
          [ren('kamu liat orangnya langsung?')],
        ),
        ren('bukan aku loh ya'),
        ren('ahaahashaaash bercanda'),
        ren('tapi serius, aku khawatir'),
        ren('mulai besok kabarin aku kalo mau berangkat sama pulang'),
        choice([
          {
            label: 'tolong jagain aku ya',
            effects: { affection: 2, askedHelp: 1, agreedCheckIn: true },
            next: [ren('pasti'), ren('aku ga bakal biarin ada yang nyakitin kamu')],
          },
          {
            label: 'iya deh, aku kabarin',
            effects: { affection: 1, agreedCheckIn: true },
            next: [ren('bagus'), ren('jangan lupa ya')],
          },
          {
            label: 'gausah, paling salah orang',
            effects: {},
            next: [ren('jangan disepelein'), ren('aku tetep khawatir')],
          },
          {
            label: 'jangan-jangan itu kamu sendiri',
            effects: { suspicion: 2, confrontCount: 1 },
            next: [
              ren('ahaahashaaash'),
              ren('lucu juga'),
              ren('kalo aku mau ketemu kamu, aku bilang'),
              ren('bukan sembunyi di gerbang'),
              ren('bercanda kan?'),
            ],
          },
        ]),
      ];

      return choice([
        {
          label: 'aman, biasa aja',
          effects: { hidFromRen: true },
          next: [ren('bagus'), ren('kalo ada apa-apa bilang ya')],
        },
        {
          label: 'ada cowok jaket hitam nanyain aku di gerbang',
          showIf: (s) => (s.flags.askedNpcCount || 0) >= 1,
          effects: { suspicion: 1, toldRenAboutGuy: true },
          next: protectBlock,
        },
        {
          label: 'katanya ada orang ngeliatin kelasku dari seberang',
          showIf: (s) => !!(s.flags.overheardWindow || s.flags.askedSatpam),
          effects: { suspicion: 1, toldRenAboutGuy: true },
          next: protectBlock,
        },
        {
          label: 'kenapa nanya gitu?',
          effects: { suspicion: 1 },
          next: [ren('feeling aja'), ren('aku suka kepikiran kamu')],
        },
      ]);
    })(),

    // H.3.5 Jembatan ke Bab 3
    when(
      (s) => !s.flags.agreedCheckIn,
      [ren('besok kabarin aku ya pas berangkat')],
      [],
    ),

    // H.4 Pamit tidur
    sticker('cat_sleepy'),
    ren('aku tidur dulu ya'),
    ren('jangan begadang'),
    ren('selamat ulang tahun lagi'),

    // H.5 Chat malam janggal (02.47)
    setTime('02.47', 'night'),
    timeskip('02.47', 'Iko masih online.', { theme: 'dark', glitch: true, holdMs: 900 }),
    sys('Iko masih online.'),
    deletedMsg(8000, '02.47'),
    choice([
      {
        label: 'kok belum tidur?',
        effects: { suspicion: 1 },
        next: [ren('kebangun'), ren('tidur lagi sana')],
      },
      {
        label: 'kamu ngetik apa tadi?',
        effects: { suspicion: 1 },
        next: [ren('ga ngetik apa-apa'), ren('kepencet')],
      },
      {
        label: '(diam, tutup chat)',
        next: [],
      },
    ]),

    setPhase('CAMERA_REKAMAN'),
    sys('Ada rekaman baru. Buka Camera.exe — cek sekitar kamar atau klik kasur untuk mengakhiri Bab 2.'),
    end(),
  ],
};
