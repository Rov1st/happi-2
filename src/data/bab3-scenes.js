// ========================================
// BAB 3: "Mulai Ketahuan" — Data Adegan Gerbang, Lorong, Kelas, Bandingkan Tulisan, Jalan Pulang, & Nudge
// ========================================

export const bab3Gate = {
  startText: 'Hari Rabu. Gerbang sekolah kelihatan lebih sepi dari biasanya.',
  hotspots: {
    gerbang: 'Tinggal masuk.',
    tiang: 'Kosong hari ini.',
    murid: 'Beberapa murid jalan masuk. Suasananya normal banget.',
    pintuLorong: 'Masuk ke lorong menuju kelas.',
  },
  pakAnto: {
    name: 'Pak Anto',
    lines: [
      'pagi, ko.',
      'aman, ga ada yang duduk di seberang hari ini.',
    ],
    afterText: 'Pak Anto lagi duduk santai di pos satpam.',
  },
};

export const bab3Hallway = {
  hotspots: {
    mading: 'Ada jadwal piket baru. Namaku masih di hari Kamis.',
    jamDinding: '07.32. Bentar lagi bel.',
    rakSepatu: 'Sepatu rapi semua.',
    pintuKelas: 'Masuk ke kelas.',
  },
  dita: {
    name: 'Dita',
    greeting: 'ko, mukamu kusut banget.',
    choices: [
      { label: 'ga tidur nyenyak', effects: {}, reply: 'main hp mulu sih. tidur sana.' },
      { label: 'capek aja', effects: {}, reply: 'semangat. masih hari rabu.' },
    ],
    afterText: 'Dita sudah masuk ke kelas duluan.',
  },
};

export const bab3Classroom = {
  minHotspotsForLeave: 3,
  laci: {
    intro: 'Kertas apa ini?',
    letterBody: 'kamu lucu kalau lagi ngantuk di jam pelajaran kedua.',
    afterIntro: 'Siapa yang nulis ini?\nTulisannya rapi banget.',
    sameAsBook: 'Tulisannya... sama kayak yang di buku soal waktu itu.',
    choices: [
      { label: 'foto dulu, nanti kirim ke Ren', effects: { affection: 1, photoNote: true }, reply: 'Biar Ren yang lihat.' },
      { label: 'buang aja, males mikir', effects: { discardedNote: true }, reply: 'Pura-pura ga lihat aja.' },
      { label: 'simpan di tas', effects: { keptNote: true }, reply: 'Simpan dulu. Siapa tau penting.' },
    ],
    afterDone: 'Laci mejaku sudah kosong sekarang.',
  },
  hotspots: {
    bukuSoalWithNote: 'Tulisan kecil itu masih ada.',
    bukuSoalDefault: 'Buku soal yang biasa. Masih banyak yang kosong.',
    kartuKado: 'Kartu dari Ren. Tulisannya rapi.',
    jendela: 'Tiang itu lagi. Kosong.',
    papanTulis: 'Rumus. Males.',
    raka: 'Raka: "Eh Ko, tumben diem aja hari ini. Udah sarapan belum?"',
    tasNeedMore: 'Cek sekitar kelas dulu (minimal 3 objek) dan selesaikan chat istirahat sebelum pulang.',
    tasReady: 'Bel pulang sudah berbunyi. Waktunya pulang.',
  },
  handwritingCompare: {
    title: 'Bandingkan Tulisan Tangan',
    samples: [
      {
        id: 'surat',
        label: 'Surat di Laci (Bab 3)',
        quote: '"kamu lucu kalau lagi ngantuk di jam pelajaran kedua."',
        note: 'Tanpa nama • Huruf kecil rapi',
      },
      {
        id: 'bukuSoal',
        label: 'Catatan Buku Soal (Bab 2)',
        quote: '"fokus dong. jangan liatin jendela terus."',
        note: 'Tinta baru • Huruf kecil rapi',
      },
      {
        id: 'kartuKado',
        label: 'Kartu Kado "- r" (Bab 2)',
        quote: '"selamat ulang tahun, iko. aku tau kamu males buka ini. buka aja ya. - r"',
        note: 'Dari Ren • Huruf kecil rapi',
      },
    ],
    result3: 'Sama. Semuanya sama. Padahal kartu ini dari Ren, dan dua lainnya dari orang asing.',
    result2: 'Dua-duanya sama. Aneh.',
  },
};

export const bab3WalkHome = {
  quietLine: 'Hari ini sepi. Terlalu sepi.',
  warungClosed: 'Warung Bu Sari tutup lebih awal. Ga biasanya.',
  homeText: 'Sampai di rumah. Pintunya langsung kukunci.',
  hudLocationLabel: 'Lokasi dibagikan ke Ren',
};

export const bab3RenLihat = {
  timeoutSec: 25,
  window: {
    hint: 'Ren meminta mengecek jendela • Buka Tirai lalu klik Jendela',
    clickedText: 'Gerendelnya longgar.\nAku yakin tadi sudah kukunci.',
  },
  drawer: {
    hint: 'Ren meminta mengecek laci • Klik Laci di meja',
    clickedText: 'Lacinya sedikit terbuka.\nIsinya masih ada. Tapi urutannya beda.',
  },
};

export const bab3NudgeConfig = {
  activeIn: ['ISTIRAHAT_CHAT', 'SORE_CHAT', 'MALAM_CHAT'],
  maxPerPhase: 1,
  steps: [
    { afterSec: 20, text: 'kamu lagi sibuk ya?' },
    { afterSec: 45, text: 'ko' },
    { afterSec: 70, text: 'aku liat kamu online' },
    { afterSec: 100, text: 'yaudah', effects: { lateReply: 1 } },
  ],
  onReplyAfterNudge: ['akhirnya', 'kirain kenapa-kenapa'],
};

export const bab3NightWindowEvent = {
  curtainOpened: 'Tirai kubuka. Coba lihat ke luar jendela sebentar...',
  curtainClosedHint: 'Tirainya masih tertutup. Klik Tirai dulu kalau mau lihat keluar, atau langsung klik Kasur untuk tidur.',
  spotRunner: 'Tunggu—ada orang lari di halaman belakang!!',
  panicClose: 'Tirai langsung kututup rapat... Tanganku gemeter.',
  choicePrompt: 'Jantungku masih deg-degan. Mau telepon Ren dulu atau langsung tidur?',
  callBtn: 'Telepon Ren dulu',
  sleepBtn: 'Langsung tidur aja',
  callTitle: 'Panggilan Suara • Ren (Tersambung)',
  callIko: 'Ren temenin! tadi ada yang lari di halaman rumah aku',
  callRen: 'Ehhh hati-hati loh bahaya aku temenin ya telpon sampai pagi, takutnya nanti itu orang ngelakuin sesuatu jadi aku bisa dateng cepet ke rumah kamu',
  callDoneBtn: 'Tutup & Tidur',
  afterCallText: 'Telepon Ren masih tersambung di sebelah bantal. Sekarang klik Kasur untuk tidur.',
};
