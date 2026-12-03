// ========================================
// CHATCAT — BAB 4: "Retak"
// ========================================
// Hari Jumat (1 hari setelah Rabu Bab 3), orang tua Iko dinas sampai Minggu.
// Gaya Ren: huruf kecil semua, kalem, datar, tawa "ahaahashaaash", tanpa emoji, tanpa "btw".

import {
  ren,
  slipMsg,
  addFlags,
  crack,
  typingDelay,
  delay,
  sysFlash,
  sys,
  setPhase,
  setTime,
  timeskip,
  choice,
  when,
  wait,
  end,
} from '../../js/chatcat/script.js';

export const bab4 = {
  title: 'Bab 4: Retak',
  script: [
    // ==================== 7.1 PAGI (Hari Jumat, 06.40) ====================
    setPhase('PAGI_CHAT'),
    setTime('06.40', 'morning'),
    sys('— Bab 4: Retak • Hari Jumat —'),

    when(
      (s) => !!(s.flags.calledRen && s.flags.nightWatch),
      [
        ren('pagi'),
        ren('semalem aku ga bisa tidur'),
        ren('kepikiran kamu terus'),
      ],
      [
        ren('pagi'),
        ren('tidurmu nyenyak?'),
        ren('semalem aku kepikiran'),
      ],
    ),

    // Slip jadwal orang tua (Iko tidak pernah cerita jadwal dinas orang tua)
    addFlags({ slip: 1, evidence: 'ev_slip_ortu' }),
    slipMsg('ayah ibumu masih dinas ya sampe minggu', 'jadwal dinas orang tua', null, 'ev_slip_ortu'),

    // Pilihan 1
    choice([
      {
        label: 'iya, kok kamu tau?',
        effects: { suspicion: 1, slip: 1 },
        next: [
          ren('kamu pernah bilang'),
          ren('kayaknya'),
          ren('makanya aku khawatir'),
          ren('hari ini aku temenin lewat telpon pas berangkat ya'),
        ],
      },
      {
        label: 'iya, sendirian di rumah',
        effects: { affection: 1 },
        next: [
          ren('makanya aku khawatir'),
          ren('hari ini aku temenin lewat telpon pas berangkat ya'),
        ],
      },
      {
        label: 'iya, males bgt sendirian',
        effects: { affection: 1 },
        next: [
          ren('makanya aku khawatir'),
          ren('hari ini aku temenin lewat telpon pas berangkat ya'),
        ],
      },
    ]),

    // Pilihan 1b
    choice([
      {
        label: 'iya, makasih',
        effects: { affection: 1, callWalk: true },
        next: [
          ren('oke'),
          ren('aku telpon sekarang'),
        ],
      },
      {
        label: 'ga usah, aku bisa sendiri',
        effects: { suspicion: 1 },
        next: [
          ren('oh'),
          ren('oke'),
          ren('...yaudah'),
          ren('hati-hati'),
        ],
      },
      {
        label: 'kamu istirahat aja dulu, kayaknya capek',
        effects: { affection: 1 },
        next: [
          ren('iya'),
          ren('kamu perhatian'),
          ren('makasih'),
        ],
      },
    ]),

    setPhase('PAGI_BERANGKAT'),
    setTime('07.05', 'morning'),
    sys('Ketuk pintu di Camera.exe untuk berangkat sekolah.'),
    wait('bab4_school_montage'),

    // ==================== 7.2 ISTIRAHAT (10.15) ====================
    setPhase('ISTIRAHAT_CHAT'),
    setTime('10.15', 'morning'),
    sys('— Jam Istirahat —'),
    ren('ko'),
    ren('aku mikir sesuatu'),
    ren('kalau suatu hari kamu hilang'),
    ren('aku ga tau harus ngapain'),

    // Pilihan 2
    choice([
      {
        label: 'aku ga bakal ilang, ren',
        effects: { affection: 2 },
        next: [
          ren('janji ya'),
          ren('aku pegang'),
        ],
      },
      {
        label: 'jangan ngomong gitu ah',
        effects: {},
        next: [
          ren('iya iya'),
          ren('bercanda'),
          ren('ahaahashaaash'),
        ],
      },
      {
        label: 'ren, kamu ngomongnya bikin serem',
        effects: { suspicion: 2, confrontCount: 1, cracked: 1 },
        next: [
          typingDelay(10000, 900),
          ren('maaf ya kalau kata-kataku membuatmu tidak nyaman'),
          ren('aku akan lebih berhati-hati'),
          delay(4000),
          ren('ahaahashaaash'),
          ren('aku lebay ya'),
        ],
      },
    ]),

    ren('kabarin pas pulang'),

    // ==================== 7.3 SORE (16.20) ====================
    setPhase('SORE_CHAT'),
    setTime('16.20', 'afternoon'),
    timeskip('16.20', 'Sore hari, sepulang sekolah...', { theme: 'dawn', holdMs: 850 }),
    sys('— Sore Hari —'),
    ren('udah sampe rumah?'),
    ren('kunci pintu'),
    ren('kunci jendela juga'),

    // Pilihan 3
    choice([
      {
        label: 'iya, udah semua',
        effects: { affection: 1 },
        next: [ren('bagus')],
      },
      {
        label: 'iya iya, bawel',
        effects: {},
        next: [
          ren('bukan bawel'),
          ren('aku cuma ga mau kamu kenapa-kenapa'),
        ],
      },
      {
        label: '(tidak membalas)',
        effects: { lateReply: 1 },
        next: [],
      },
    ]),

    // ==================== 7.4 MALAM, SLIP MATI LAMPU (20.30) ====================
    setPhase('MALAM_CHAT'),
    setTime('20.30', 'night'),
    timeskip('20.30', 'Malam harinya...', { theme: 'dark', holdMs: 900 }),
    sys('— Malam Hari —'),
    ren('udah makan malem?'),

    // Pilihan 4
    choice([
      {
        label: 'udah dong',
        effects: { affection: 1 },
        next: [ren('bagus')],
      },
      {
        label: 'udah, nasi telor doang',
        effects: {},
        next: [ren('bagus')],
      },
    ]),

    // Slip mati lampu
    ren('oh iya'),
    addFlags({ slip: 1, evidence: 'ev_slip_matilampu' }),
    slipMsg('malem ini katanya mati lampu satu RT', 'jadwal mati lampu satu RT', null, 'ev_slip_matilampu'),
    ren('ada perbaikan jaringan'),

    // Pilihan 5
    choice([
      {
        label: 'kok kamu tau?',
        effects: { suspicion: 1, slip: 1 },
        next: [
          ren('ada di grup warga'),
          ren('kamu ga masuk grup ya'),
        ],
      },
      {
        label: 'oh, siapin senter ya',
        effects: {},
        next: [
          ren('iya'),
          ren('siapin senter sama charger'),
          ren('jangan buka jendela'),
        ],
      },
      {
        label: 'males banget',
        effects: {},
        next: [
          ren('yaudah tidur aja'),
          ren('tapi kunci jendela dulu'),
        ],
      },
    ]),

    // ==================== 7.5 REKAMAN SEBELUM GELAP (21.25) ====================
    setPhase('REKAMAN_SEBELUM_GELAP'),
    setTime('21.25', 'night'),
    sys('Ada rekaman baru. Buka Camera.exe.'),
    wait('bab4_blackout_run'),

    // ==================== 7.10 REN DI DEPAN (21.55) ====================
    setPhase('REN_DI_DEPAN'),
    setTime('21.55', 'night'),
    sys('— HP Bergetar —'),
    ren('ko'),
    ren('aku di depan rumahmu'),
    ren('aku lari ke sini'),
    ren('buka pintunya'),

    // Pilihan 8
    choice([
      {
        label: 'iya, bentar',
        effects: { affection: 2, openedDoorForRen: true },
        next: [
          ren('makasih'),
          ren('aku di sini'),
        ],
      },
      {
        label: 'jangan masuk dulu, tunggu di luar',
        effects: { suspicion: 1, keptRenOutside: true, cracked: 1 },
        next: [
          ren('oke'),
          ren('aku tunggu'),
          crack('medium', 'ga apa-apa'),
          ren('kepencet'),
        ],
      },
      {
        label: 'kamu dari mana tadi? kok napasmu berat?',
        effects: { suspicion: 2, confrontCount: 1, askedRenWhere: true, cracked: 1 },
        next: [
          ren('dari rumah'),
          ren('aku lari ke sini'),
          ren('makanya napasku berat'),
          ren('ko'),
          ren('kamu curiga sama aku?'),
          crack('strong'),
          ren('maaf'),
          ren('aku kebawa'),
          ren('aku cuma takut kamu kenapa-kenapa'),
        ],
      },
    ]),

    // ==================== TEMUI REN DI LUAR RUMAH -> AKHIR BAB 4 ====================
    setPhase('TEMUI_REN'),
    sys('Ren sedang menunggu di luar rumah. Buka Camera.exe, buka pintu depan, lalu temui Ren.'),
    wait('bab4_meet_ren'),

    setPhase('AKHIR_BAB'),
    sys('Bab 4 selesai.'),
    when(
      (s) => !!s.flags.nightWatch,
      [sysFlash('Ren ikut menonton.', 1100)],
      [],
    ),
    end(),
  ],
};
