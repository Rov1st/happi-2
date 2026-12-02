// ========================================
// CHATCAT — BAB 3: "Mulai Ketahuan"
// ========================================
// Hari Rabu, tiga hari setelah ulang tahun Iko.
// Gaya Ren: huruf kecil semua, kalem, agak datar, tanpa "wkwk" & tanpa "btw", tawa "ahaahashaaash".

import {
  ren,
  iko,
  slipMsg,
  addFlags,
  crack,
  locationCard,
  sysFlash,
  sys,
  setPhase,
  setTime,
  timeskip,
  ikoPhoto,
  choice,
  when,
  wait,
  end,
} from '../../js/chatcat/script.js';

export const bab3 = {
  title: 'Bab 3: Mulai Ketahuan',
  script: [
    // ==================== 1. PAGI (06.30) ====================
    setPhase('PAGI_CHAT'),
    setTime('06.30', 'morning'),
    sys('— Bab 3: Mulai Ketahuan —'),
    ren('pagi'),
    ren('udah bangun?'),
    when(
      (s) => !!s.flags.agreedCheckIn,
      [ren('inget ya, kabarin aku pas berangkat')],
      [ren('kemarin aku bilang kabarin aku pas berangkat'), ren('inget ya')],
    ),
    // Pilihan 1
    choice([
      {
        label: 'iya iya, bawel',
        effects: { affection: 1 },
        next: [ren('bukan bawel'), ren('ahaahashaaash'), ren('aku cuma ga mau kamu kenapa-kenapa')],
      },
      {
        label: 'masih ngantuk, bentar',
        effects: {},
        next: [ren('yaudah'), ren('tapi jangan lupa')],
      },
      {
        label: 'emang perlu banget?',
        effects: { suspicion: 1 },
        next: [ren('perlu'), ren('kita ga tau orang itu masih ada atau engga'), ren('tolong ya')],
      },
    ]),
    setPhase('PAGI_BERANGKAT'),
    setTime('07.05', 'morning'),
    sys('Ketuk pintu di Camera.exe untuk berangkat sekolah.'),
    wait('bab3_leave_door'),

    // Notifikasi setelah ketuk pintu berangkat (Pilihan 2)
    ren('udah berangkat?'),
    choice([
      {
        label: 'berangkat ya',
        effects: { affection: 1, checkInCount: 1 },
        next: [ren('oke'), ren('hati-hati'), ren('kabarin lagi pas nyampe sekolah')],
      },
      {
        label: '(tidak membalas, hp dimasukkan ke tas)',
        effects: { lateReply: 1 },
        next: [],
      },
      {
        label: 'ga usah di-update tiap saat deh',
        effects: { suspicion: 1 },
        next: [ren('oh'), ren('oke'), ren('tapi pas pulang jangan lupa')],
      },
    ]),
    setPhase('SEKOLAH_GERBANG'),
    setTime('07.20', 'morning'),
    timeskip('07.20', 'Menuju gerbang sekolah...', { theme: 'dawn', holdMs: 750 }),
    sys('Buka Camera.exe untuk masuk gerbang sekolah.'),
    wait('bab3_school_break'),

    // ==================== 3. ISTIRAHAT (10.15) ====================
    setPhase('ISTIRAHAT_CHAT'),
    setTime('10.15', 'morning'),
    sys('— Jam Istirahat —'),

    // 3.1 Pembuka (bercabang berdasarkan lateReply dari Pilihan 2B)
    when(
      (s) => (s.flags.lateReply || 0) >= 1 && (s.flags.checkInCount || 0) === 0,
      [
        ren('kamu lagi sibuk ya?'),
        ren('ko'),
        ren('aku nungguin kabar kamu dari tadi'),
        ren('kamu sampe sekolah kan'),
        ren('bales dong'),
        choice([
          {
            label: 'maaf, hp-ku di tas',
            effects: { affection: 1 },
            next: [ren('iya iya'), ren('aku cuma khawatir')],
          },
          {
            label: 'ya ampun, baru juga jam segini',
            effects: { suspicion: 1 },
            next: [ren('oh'), ren('oke'), ren('maaf'), ren('aku kebawa')],
          },
          {
            label: 'lagi males bales',
            effects: { suspicion: 1, lateReply: 1, slip: 1, evidence: 'ev_slip_tiktok' },
            next: [
              ren('tapi kamu online'),
              slipMsg('tiktok-an ya', 'aktivitas tiktok', null, 'ev_slip_tiktok'),
            ],
          },
        ]),
      ],
      [
        ren('udah istirahat?'),
        ren('udah makan?'),
        choice([
          {
            label: 'udah, nasi doang sih',
            effects: { affection: 1 },
            next: [ren('bagus')],
          },
          {
            label: 'belum, males ke kantin',
            effects: {},
            next: [ren('ya makan'), ren('jangan sampe sakit')],
          },
        ]),
      ],
    ),

    // 3.2 Surat di laci
    ren('tadi pagi aman di sekolah?'),
    (() => {
      const afterLetterCommon = [
        ren('dia ngeliatin kamu di kelas'),
        ren('ini bukan tulisan kamu kan'),
        // Slip #2: hanya jika noticedNote = true
        when(
          (s) => !!s.flags.noticedNote,
          [
            addFlags({ slip: 1, evidence: 'ev_slip_buku' }),
            slipMsg('yang di buku soal kemarin masih ada tulisannya?', 'tulisan di buku soal', null, 'ev_slip_buku'),
            choice([
              {
                label: 'kok kamu tau ada tulisan di buku soal?',
                effects: { suspicion: 1, confrontCount: 1 },
                next: [ren('kamu pernah bilang'), ren('kayaknya'), ren('aku salah inget ya')],
              },
              { label: 'masih', effects: {}, next: [ren('oke')] },
              { label: 'udah kuhapus', effects: {}, next: [ren('oke')] },
            ]),
          ],
          [],
        ),
      ];

      return choice([
        {
          label: 'ada surat di laciku',
          showIf: (s) => !!(s.flags.keptNote || s.flags.photoNote),
          effects: { suspicion: 1, toldRenNote: true },
          next: [
            ren('serius?'),
            ren('isinya apa'),
            iko('kamu lucu kalau lagi ngantuk di jam pelajaran kedua'),
            ...afterLetterCommon,
          ],
        },
        {
          label: '(kirim foto suratnya)',
          showIf: (s) => !!s.flags.photoNote,
          effects: { affection: 1, toldRenNote: true, photoNoteSent: true },
          next: [
            ikoPhoto('note'),
            ren('serius?'),
            ren('kamu lucu kalau lagi ngantuk'),
            ...afterLetterCommon,
          ],
        },
        {
          label: 'aman',
          effects: { hidFromRen: true },
          next: [ren('bagus'), ren('kalo ada apa-apa bilang ya')],
        },
      ]);
    })(),

    // 3.3 Tulisan mirip Ren (konfrontasi dini — hanya jika noticedHandwriting & toldRenNote)
    when(
      (s) => !!s.flags.noticedHandwriting && !!s.flags.toldRenNote,
      [
        choice([
          {
            label: 'tulisannya mirip tulisanmu, ren',
            effects: { suspicion: 2, confrontCount: 1 },
            next: [
              ren('ahaahashaaash'),
              ren('mirip?'),
              ren('ya mungkin dia niru'),
              ren('biar kamu curiga sama aku'),
              ren('pinter juga ya dia'),
              ren('kamu percaya aku kan?'),
              choice([
                {
                  label: 'percaya',
                  effects: { affection: 1, askedHelp: 1 },
                  next: [ren('makasih'), ren('aku janji ga bakal ada yang nyakitin kamu')],
                },
                {
                  label: '...aku bingung',
                  effects: { suspicion: 1 },
                  next: [ren('iya'), ren('wajar'), ren('pelan-pelan aja')],
                },
                {
                  label: 'jujur aja ren',
                  effects: { suspicion: 2, confrontCount: 1, cracked: 1 },
                  next: [
                    ren('jujur apa'),
                    ren('aku ga ngerti'),
                    ren('ko'),
                    ren('aku di rumah dari tadi'),
                    ren('ko'),
                    crack('strong'),
                    ren('maaf'),
                    ren('aku kebawa'),
                    ren('lupain ya'),
                    ren('ahaahashaaash'),
                  ],
                },
              ]),
            ],
          },
          {
            label: 'tulisannya rapi banget ya',
            effects: {},
            next: [ren('iya'), ren('makanya aku khawatir')],
          },
          {
            label: '(tidak membahas tulisan)',
            effects: {},
            next: [],
          },
        ]),
      ],
      [],
    ),

    // Penutup istirahat -> Bel pulang (beres buku, ambil tas, keluar pintu, jalan ke gerbang)
    ren('bel ya'),
    ren('pulang nanti kabarin'),
    setPhase('PULANG_PACK'),
    setTime('15.10', 'afternoon'),
    timeskip('15.10', 'Pelajaran selesai • Bel pulang berbunyi...', { theme: 'dawn', holdMs: 800 }),
    sys('Bel pulang berbunyi. Buka Camera.exe untuk bereskan buku, ambil tas, lalu keluar kelas.'),
    wait('bab3_leave_school'),

    // ==================== 4. PULANG — SHARE LOKASI (15.40) ====================
    setTime('15.40', 'afternoon'),
    sys('— Di Depan Gerbang Sekolah —'),
    ren('udah keluar gerbang?'),
    ren('share lokasi dong'),
    ren('biar aku tau kamu aman'),
    locationCard([
      {
        label: 'oke',
        cardLabel: 'Bagikan Lokasi',
        effects: { affection: 2, sharedLocation: true },
        next: [ren('makasih'), ren('aku jagain')],
      },
      {
        label: 'nanti aja',
        cardLabel: 'Nanti',
        effects: {},
        next: [ren('yaudah'), ren('tapi kabarin kalo udah deket rumah')],
      },
      {
        label: 'ga mau',
        cardLabel: 'Tidak',
        effects: { suspicion: 1 },
        next: [
          ren('oh'),
          ren('oke'),
          ren('kamu ga percaya aku ya'),
          choice([
            {
              label: 'bukan gitu',
              effects: { affection: 1 },
              next: [ren('yaudah'), ren('maaf'), ren('aku cuma takut')],
            },
            {
              label: 'iya, ga enak aja',
              effects: { suspicion: 1, confrontCount: 1, cracked: 1 },
              next: [
                ren('oh'),
                ren('oke'),
                crack('medium', 'ga apa-apa'),
                ren('kepencet'),
              ],
            },
          ]),
        ],
      },
    ]),
    setPhase('PULANG_LANJUT'),
    sys('Lanjutkan perjalanan pulang di Camera.exe.'),
    wait('bab3_reach_home'),

    // ==================== 5. SORE (16.25) ====================
    setPhase('SORE_CHAT'),
    setTime('16.25', 'afternoon'),
    sys('— Sore Hari —'),
    ren('udah sampe rumah?'),
    ren('kunci pintu'),
    ren('kunci jendela juga'),
    // Slip #3: nama Raka
    addFlags({ slip: 1, evidence: 'ev_slip_raka' }),
    slipMsg('tadi pulang bareng raka sampe gerbang ya', 'nama Raka', null, 'ev_slip_raka'),
    choice([
      {
        label: 'iya, dia sebangku sama aku',
        effects: {},
        next: [ren('oh'), ren('oke')],
      },
      {
        label: 'kok kamu tau namanya Raka?',
        effects: { suspicion: 1, confrontCount: 1 },
        next: [ren('kamu pernah nyebut'), ren('atau aku salah denger ya')],
      },
      {
        label: 'ga bareng, dia ke arah lain',
        effects: {},
        next: [ren('oh gitu'), ren('salah liat berarti')],
      },
    ]),

    // ==================== 6. MALAM (20.15) ====================
    setPhase('MALAM_CHAT'),
    setTime('20.15', 'night'),
    timeskip('20.15', 'Malam harinya...', { theme: 'dark', holdMs: 900 }),
    sys('— Malam Hari —'),
    ren('udah makan malem?'),
    choice([
      { label: 'udah dong', effects: { affection: 1 }, next: [ren('bagus')] },
      { label: 'udah, sambil scroll tiktok', effects: {}, next: [ren('makan jangan sambil hp')] },
    ]),

    ren('jendelanya udah dikunci?'),
    choice([
      { label: 'udah', effects: {}, next: [ren('coba liat dong'), ren('aku mau pastiin')] },
      { label: 'belum, lupa', effects: {}, next: [ren('yaudah cek sekarang')] },
      { label: 'males ngecek', effects: {}, next: [ren('jangan males'), ren('ini penting')] },
    ]),

    // Ren Lihat 1: Jendela
    setPhase('REN_LIHAT_JENDELA'),
    setTime('20.40', 'night'),
    sys('Ren meminta mengecek jendelamu. Buka Camera.exe, buka tirainya, lalu klik jendela.'),
    wait('bab3_ren_lihat_window'),
    when(
      (s) => !!s.flags.checkedWindow,
      [
        iko('eh beneran longgar gerendelnya, padahal perasaan tadi udah kukunci'),
        ren('tuh kan'),
        ren('longgar'),
        ren('kok bisa ya'),
        ren('ganjel pake penggaris dulu'),
        ren('besok aku cariin cara benerinnya'),
      ],
      [
        ren('kok lama'),
        ren('yaudah, aku percaya kamu udah kunci'),
      ],
    ),

    // Ren Lihat 2: Laci
    ren('laci kamu juga dong'),
    ren('kalo dia masuk, laci yang kena'),
    setPhase('REN_LIHAT_LACI'),
    setTime('20.45', 'night'),
    sys('Ren meminta mengecek lacimu. Buka Camera.exe dan klik laci.'),
    wait('bab3_ren_lihat_drawer'),
    when(
      (s) => !!s.flags.checkedDrawer,
      [
        iko('lacinya agak kebuka sedikit, isinya masih ada tapi urutannya beda'),
        ren('ada yang hilang?'),
        ren('yang mana yang berubah'),
        choice([
          {
            label: 'ga ada yang hilang, cuma urutannya beda',
            effects: {},
            next: [ren('berarti dia cuma ngecek'), ren('bahaya')],
          },
          {
            label: 'isinya cuma kertas lama',
            effects: {},
            next: [ren('kertas lama apa')],
          },
          {
            label: 'kenapa kamu nanya detail banget?',
            effects: { suspicion: 1 },
            next: [ren('biar aku bisa bantu')],
          },
        ]),
      ],
      [
        ren('yaudah kalo males ngecek'),
        ren('yang penting hati-hati'),
      ],
    ),

    // 6.1 Ren menawarkan menemani
    setPhase('MALAM_PENUTUP'),
    setTime('21.10', 'night'),
    ren('kamu ga aman sendirian'),
    ren('mulai malem ini aku temenin chat sampe kamu tidur'),
    choice([
      {
        label: 'iya, makasih',
        effects: { affection: 2, askedHelp: 1, nightWatch: true },
        next: [ren('pasti'), ren('aku di sini')],
      },
      {
        label: 'ga usah, aku bisa sendiri',
        effects: { suspicion: 1 },
        next: [ren('oke'), ren('aku tetep online kok')],
      },
      {
        label: 'ren, kamu kok sampe segininya?',
        effects: { suspicion: 1, confrontCount: 1 },
        next: [ren('karna aku peduli'), ren('emang salah?'), ren('aku cuma ga mau kamu kenapa-kenapa')],
      },
    ]),

    // 6.2 Penutup
    ren('jangan lupa kunci jendela'),
    ren('tidur ya'),
    ren('aku di sini'),
    setPhase('CAMERA_REKAMAN'),
    setTime('22.58', 'night'),
    sys('Ada rekaman baru. Buka Camera.exe.'),
    when(
      (s) => !!s.flags.nightWatch,
      [sysFlash('Ren ikut menonton.', 1100)],
      [],
    ),
    end(),
  ],
};
