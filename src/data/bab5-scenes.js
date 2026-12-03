// ========================================
// BAB 5: "Pilihan" — Data, Perhitungan Band, & Konfigurasi 6 Ending
// ========================================
// Semua teks disimpan di file data ini (tidak di-hardcode di kode UI/3D).

export const BAB5_PHASES = new Set([
  'REN_DI_AMBANG_PINTU',
  'PILIHAN_UTAMA',
  'ENDING_1_NGOBROL',
  'ENDING_1_TUGAS',
  'ENDING_2_SOFA',
  'ENDING_3_4_RUMAH_REN',
  'ENDING_3_KUNCI',
  'ENDING_4_MAAF',
  'ENDING_5_6_PERGI',
  'CHASE_RUMAH',
  'CHASE_LUAR',
  'ENDING_5_BAKSO',
  'ENDING_6_TAWANAN',
  'ENDING_DONE',
]);

// Bagian 14.3 — Konfigurasi 6 Ending
export const endings = {
  1: { name: 'Dijaga',           band: 'A', tone: 'good' },
  2: { name: 'Tamu di Sofa',     band: 'A', tone: 'good' },
  3: { name: 'Kunci',            band: 'B', tone: 'bad_dark', warn: true },
  4: { name: 'Maaf',             band: 'B', tone: 'true' },
  5: { name: 'Gerobak Bakso',    band: 'C', tone: 'chase' },
  6: { name: 'Tawanan Sukarela', band: 'C', tone: 'secret_dark', warn: true, requires: { foundLaptopEasterEgg: true } },
};

// Bagian 14.4 — Konfigurasi Chase (kecepatan Ren sama persis dengan player: 2.0 m/s di dalam rumah, 4.80 m/s di luar pagar!)
export const chaseConfig = {
  playerSpeed: 2.0,
  renSpeed: 2.0,
  outsideRenSpeed: 4.8,
  startGap: 3.0,
  catchDistance: 1.0,
  assistAfterCaught: 99,
  assistRenSpeedMultiplier: 1.0,
  obstacleSlowSec: 1.0,
  doorOpenSec: 1.2,
  checkpoints: ['pintuKamar', 'pintuDepan', 'pagar', 'zebra'],
  secretChoiceAt: 'pagar',
};

// Bagian 14.2 — Perhitungan Band penentu (dihitung ulang tepat sebelum menu di 5.1)
export function computeEndingBand(flags = {}) {
  if (flags.forcedBand === 'A' || flags.forcedBand === 'B' || flags.forcedBand === 'C') {
    return flags.forcedBand;
  }
  const suspicion = Number(flags.suspicion) || 0;
  const confrontCount = Number(flags.confrontCount) || 0;
  const evidenceCount = Number(flags.evidenceCount) || 0;
  const cracked = Number(flags.cracked) || 0;
  if (suspicion <= 3 && confrontCount === 0 && evidenceCount <= 3) return 'A';
  if (suspicion >= 12 || (confrontCount >= 3 && cracked >= 3)) return 'C';
  return 'B';
}

// Bagian 4 & 5 — Pembuka Bab 5 (`REN_DI_AMBANG_PINTU`) + Menu Pilihan Camera.exe
export const bab5IntroData = {
  title: 'Bab 5: Pilihan',
  timeLabel: '22.15',
  camTag: 'CAM_01',
  speakerRen: 'Ren',
  speakerIko: 'Iko',
  continueFromBab4Btn: 'Lanjut ke Bab 5: Pilihan',
  mcbAutoSlipLine: 'udah. aku nyalain.',
  mcbAutoIkoNote: 'Lampu rumah mendadak menyala sebelum aku sempat ke dapur.',
  poseNotes: {
    '8A': 'Ren sudah berdiri di dalam ruang tengah.',
    '8B': 'Ren berdiri di depan pintu, menunggu.',
    '8C': 'Ren berdiri di ambang pintu. Udara terasa tegang.',
  },
  openingLines: ['ko', 'kamu gapapa?', 'aku di sini'],
  askEnterLines: ['"aku masuk ya, ko."', '"kita ngobrol di dalem aja."'],
  skipHint: 'Tekan E / klik untuk langsung lanjut',
  nextBtn: 'Lanjut',
  menuSystemMsg: 'Pilih tindakan.',
  menuSubtitleByBand: {
    A: 'Kamu merasa lega Ren datang secepat ini.',
    B: 'Ada terlalu banyak kejanggalan, tapi kamu butuh jawaban.',
    C: 'Semua petunjuk mengarah ke satu orang. Kamu tidak bisa pura-pura lagi.',
  },
  bandChoices: {
    A: [
      {
        id: 'e1',
        label: '"Ren, temenin aku ngobrol bentar."',
        targetPhase: 'ENDING_1_NGOBROL',
        endingPreview: 1,
      },
      {
        id: 'e2',
        label: '"Ren, aku boleh nginep di rumahmu?"',
        targetPhase: 'ENDING_2_SOFA',
        endingPreview: 2,
      },
    ],
    B: [
      {
        id: 'e34',
        label: '"Ren, aku boleh nginep di rumahmu?"',
        targetPhase: 'ENDING_3_4_RUMAH_REN',
        endingPreview: 3,
      },
    ],
    C: [
      {
        id: 'e56',
        label: '"Ren, pergi."',
        targetPhase: 'ENDING_5_6_PERGI',
        endingPreview: 5,
      },
    ],
  },
  routeReadyTexts: {
    ENDING_1_NGOBROL: {
      title: 'Jalur Terpilih: Ending 1 — "Dijaga"',
      desc: 'Kamu memilih ditemani Ren mengobrol dan mengamankan rumah. Adegan lengkap Ending 1 akan aktif di Tahap 3.',
    },
    ENDING_2_SOFA: {
      title: 'Jalur Terpilih: Ending 2 — "Tamu di Sofa"',
      desc: 'Kamu meminta menginap di rumah Ren (Band A). Ren akan menolak dan menawarkan tidur di sofa. Adegan lengkap Ending 2 akan aktif di Tahap 3.',
    },
    ENDING_3_4_RUMAH_REN: {
      title: 'Jalur Terpilih: Ending 3 / 4 — Menginap di Rumah Ren',
      desc: 'Ren menyetujui terlalu cepat dan mengajakmu ke rumahnya (Band B). Rumah Ren, kamar Ren, dan pengakuan akan aktif di Tahap 4.',
    },
    ENDING_5_6_PERGI: {
      title: 'Jalur Terpilih: Ending 5 / 6 — "Ren, pergi."',
      desc: 'Kamu menyuruh Ren pergi (Band C). Adegan chase dan cabang secret akan aktif di Tahap 5.',
      secretReadyNote: 'Syarat Secret (Easter Egg Laptop) terpenuhi — opsi "Peluk Ren" akan muncul di pagar pada Tahap 5.',
      secretMissingNote: 'Easter Egg Laptop belum ditemukan — jalur mengarah ke Ending 5 ("Gerobak Bakso").',
    },
  },
  backToMenuBtn: 'Kembali ke Menu Pilihan',
};

// ========================================
// BAGIAN 6 — ENDING 1: "Dijaga" (Good)
// ========================================
export const bab5Ending1Data = {
  endingId: 1,
  title: 'Ending 1: Dijaga',
  speakerRen: 'Ren',
  speakerIko: 'Iko',
  chatIntro: [
    { speaker: 'Ren', text: '"kamu aman sekarang"' },
    { speaker: 'Ren', text: '"dia udah pergi"' },
  ],
  choiceE1_1: [
    {
      id: 'A',
      label: '"makasih ya ren, kamu selalu ada"',
      effects: { affection: 2 },
      replies: ['"kan aku bilang aku jagain kamu"'],
    },
    {
      id: 'B',
      label: '"tadi kamu kok bisa cepet banget dateng?"',
      effects: {},
      replies: ['"aku lari"', '"ahaahashaaash capek"'],
    },
    {
      id: 'C',
      label: '"aku takut banget tadi"',
      effects: { affection: 1 },
      replies: ['"udah ga apa-apa"', '"aku di sini"'],
    },
  ],
  afterChoiceLines: [
    '"jendela kamu udah rusak"',
    '"kita tutup aja pake papan"',
    '"biar dia ga bisa masuk lagi"',
    '"pintu depan juga dikunci semua"',
  ],
  taskSystemMsg: 'Ambil palu di dapur, ambil papan di belakang kulkas, lalu pasang di jendela kamar.',
  renIdleLines: ['"aku di sini"', '"ga usah buru-buru"', '"pelan-pelan aja"'],
  objectives: {
    GET_TOOLS: 'Ambil palu (laci dapur) dan papan kayu (rak di belakang kulkas).',
    GET_HAMMER: 'Ambil palu di laci lemari dapur.',
    GET_BOARDS: 'Ambil papan kayu di rak belakang kulkas.',
    BOARD_WINDOW: 'Kembali ke kamar Iko dan pasang papan menyilang di jendela (E).',
    REN_GOODBYE: 'Temui Ren di dekat pintu depan (E).',
    LOCK_DOOR: 'Kunci pintu depan dengan tiga kunci: kunci, gerendel, dan rantai (E).',
  },
  prompts: {
    hammer: 'E: ambil palu di laci dapur',
    boards: 'E: ambil papan kayu di belakang kulkas',
    windowReady: 'E: pasang papan & paku jendela kamar',
    windowNeedTools: 'E: jendela rusak (butuh palu & papan dari dapur)',
    doorEarly: 'E: pintu depan (pasang papan jendela dulu sebelum Ren pulang)',
    doorLock: 'E: kunci pintu depan (3 kunci)',
    renTalk: 'E: bicara dengan Ren',
  },
  pickupLines: {
    hammer: 'Dapet palunya. Lumayan berat.',
    boards: 'Dua papan kayu dari belakang kulkas. Cukup buat nutup jendela kamar.',
    needTools: 'Aku butuh palu sama papan kayu dari dapur dulu.',
  },
  nailMinigame: {
    title: 'Memaku Papan Jendela',
    hint: 'Tekan SPASI atau klik tombol "Pukul Paku" saat penanda masuk zona terang (3 paku).',
    hitBtn: 'Pukul Paku (Spasi)',
    nailProgress: (done, total) => `Paku terpasang: ${done} / ${total}`,
    missLine: 'Meleset sedikit! Coba pukul pas di tengah.',
    hitLines: ['Paku pertama masuk.', 'Paku kedua kencang.', 'Paku ketiga beres! Papannya terpasang rapat.'],
  },
  afterBoardLines: [
    { speaker: 'Ren', text: '(jeda) "bagus"' },
    { speaker: 'Ren', text: '"sekarang cuma ada satu pintu"' },
  ],
  goodbyeLines: [
    { speaker: 'Ren', text: '"aku pulang dulu"' },
    { speaker: 'Ren', text: '"kabarin aku terus ya"' },
    { speaker: 'Ren', text: '"jangan lupa kunci"' },
  ],
  doorLockModal: {
    title: 'Kunci Pintu Depan (3 Kunci)',
    subtitle: 'Pastikan ketiga pengaman terpasang rapat.',
    locks: [
      { id: 'key', label: '1. Putar Kunci Utama', doneLabel: 'Kunci Utama Terkunci' },
      { id: 'bolt', label: '2. Geser Gerendel Pintu', doneLabel: 'Gerendel Terpasang' },
      { id: 'chain', label: '3. Kaitkan Rantai Pengaman', doneLabel: 'Rantai Terkait Rapat' },
    ],
    allLockedLine: 'Semua kunci sudah terpasang. Rasanya jauh lebih aman sekarang.',
  },
};

// ========================================
// BAGIAN 7 — ENDING 2: "Tamu di Sofa" (Good)
// ========================================
export const bab5Ending2Data = {
  endingId: 2,
  title: 'Ending 2: Tamu di Sofa',
  speakerRen: 'Ren',
  speakerIko: 'Iko',
  introDialog: [
    { speaker: 'Iko', text: '"Ren, aku boleh nginep di rumahmu?"' },
    { speaker: 'Ren', text: '"ga bisa"' },
    { speaker: 'Ren', text: '"rumahku berantakan"' },
    { speaker: 'Ren', text: '"mending aku yang nginep di rumah kamu"' },
    { speaker: 'Ren', text: '"aku tidur di sofa"' },
  ],
  choiceE2_1: [
    {
      id: 'A',
      label: '"oke, makasih ya"',
      effects: { affection: 2 },
      replies: ['"udah, istirahat"'],
    },
    {
      id: 'B',
      label: '"beneran gapapa?"',
      effects: { affection: 1 },
      replies: ['"gapapa"', '"aku emang pengen jagain kamu"'],
    },
  ],
  objectives: {
    GET_BLANKET: 'Ambil bantal dan selimut di lemari kamar Iko (E).',
    PLACE_SOFA: 'Taruh bantal dan selimut di sofa ruang tengah untuk Ren (E).',
    GO_SLEEP: 'Kembali ke kamar Iko dan istirahat di kasur (E).',
  },
  prompts: {
    closet: 'E: ambil bantal & selimut dari lemari',
    sofaReady: 'E: siapkan bantal & selimut di sofa',
    sofaNeed: 'E: sofa ruang tengah (ambil bantal & selimut di lemari kamar dulu)',
    bedReady: 'E: tidur & istirahat malam ini',
    bedNeed: 'E: kasur (siapkan sofa untuk Ren dulu)',
  },
  pickupBlanketLine: 'Bantal tambahan dan selimut bersih dari lemari. Bawa ke sofa ruang tengah.',
  placedSofaLines: [
    { speaker: 'Iko', text: '"Ini bantal sama selimutnya, Ren. Maaf ya sofanya agak sempit."' },
    { speaker: 'Ren', text: '"gapapa. udah, kamu tidur duluan aja."' },
  ],
  nightBedroomLines: [
    { speaker: 'Ren', text: '"selamat tidur, ko"' },
    { speaker: 'Ren', text: '"aku di ruang tengah"' },
  ],
  sofaReveal: {
    camLabel: 'REN_OS • LAPTOP VIEW',
    statusTag: 'CAM_01 • KAMAR IKO (TIDUR)',
    whisper: '"tidur nyenyak ya, ko"',
    caption: 'Di ruang tengah yang gelap, layar laptop di pangkuan Ren menyala redup menampilkan kamar Iko. Suara ketikan pelan terdengar: tik... tik...',
    continueBtn: 'Lanjut',
  },
};

// ========================================
// BAGIAN 8 — MONTAGE RAKA (Ending 1 & Ending 2)
// ========================================
export const bab5MontageRakaData = {
  header: 'Hari-Hari Setelahnya...',
  nextBtn: 'Lanjut',
  skipBtn: 'Lanjut ke Penutup',
  beats: [
    {
      day: 'H+1',
      kind: 'chat',
      title: 'Chatcat • Ren',
      messages: [
        { from: 'ren', text: 'pin hp kamu apa? buat jaga-jaga' },
        { from: 'iko', text: '140509 ren, tapi jangan diutak-atik ya haha' },
        { from: 'ren', text: 'iya, cuma buat jaga-jaga' },
      ],
      ikoCaption: 'Ren selalu tahu apa yang kubutuhkan.',
    },
    {
      day: 'H+2',
      kind: 'chat',
      title: 'Chatcat • Ren',
      messages: [
        { from: 'ren', text: 'ayah ibumu pulang kapan?' },
        { from: 'ren', text: 'jadwal les kamu hari apa aja?' },
        { from: 'iko', text: 'minggu malem pulang. lesnya selasa sama kamis sore' },
        { from: 'ren', text: 'oke. aku catet biar ga lupa' },
      ],
      ikoCaption: '',
    },
    {
      day: 'H+3',
      kind: 'chat',
      title: 'Chatcat • Ren',
      messages: [
        { from: 'ren', text: 'siapa aja yang sering chat kamu?' },
        { from: 'iko', text: 'paling dita, raka, sama grup kelas doang kok' },
        { from: 'ren', text: 'oh' },
      ],
      ikoCaption: '',
    },
    {
      day: 'H+4',
      kind: 'chat',
      title: 'Chatcat • Ren',
      messages: [
        { from: 'ren', text: 'raka itu deket banget ya sama kamu' },
        { from: 'ren', text: 'jangan terlalu deket dulu' },
        { from: 'iko', text: 'lho kenapa? dia kan temen sebangku' },
        { from: 'ren', text: 'perasaanku kurang enak aja. percaya aku ya' },
      ],
      ikoCaption: '',
    },
    {
      day: 'H+5',
      kind: 'class_note',
      title: 'Kelas • Bangku Raka',
      noteText: 'jauhi Iko',
      desc: 'Raka membuka laci mejanya dan menemukan selembar sticky note kecil. Ia terdiam lama sambil menatap kertas itu.',
      ikoCaption: '',
    },
    {
      day: 'H+5',
      kind: 'raka_phone',
      title: 'HP Raka • Nomor Tidak Dikenal',
      sender: 'Nomor Tidak Dikenal',
      notifText: 'kamu masih deket sama dia?',
      desc: 'Layar HP Raka menyala di atas meja. Tangannya berhenti bergerak di atas tombol kunci.',
      ikoCaption: '',
    },
    {
      day: 'H+6',
      kind: 'class_raka',
      title: 'Kelas • Pagi Hari',
      speaker: 'Raka',
      lines: ['"ko, maaf ya."', '"aku ga bisa duduk sebangku lagi."', '"pokoknya maaf."'],
      desc: 'Raka merapikan tasnya dengan cepat lalu pindah ke bangku pojok belakang tanpa menoleh lagi.',
      ikoCaption: 'Raka kenapa ya?',
    },
    {
      day: 'H+6',
      kind: 'chat',
      title: 'Chatcat • Ren',
      messages: [
        { from: 'iko', text: 'ren, raka tiba-tiba pindah bangku... padahal ga ada apa-apa' },
        { from: 'ren', text: 'kenapa?' },
        { from: 'ren', text: 'mungkin dia ada masalah' },
        { from: 'ren', text: 'kamu ada aku' },
      ],
      ikoCaption: 'Raka kenapa ya?',
    },
    {
      day: 'H+7',
      kind: 'chat',
      title: 'Chatcat • Ren',
      messages: [
        { from: 'ren', text: 'yang penting kamu aman' },
      ],
      ikoCaption: 'Ren selalu tahu apa yang kubutuhkan.',
    },
  ],
  endingCard: {
    1: {
      badge: 'ENDING 1 • GOOD',
      name: 'DIJAGA',
      tagline: 'Dia tidak pernah tahu.',
      sub: 'Ending 1 tersimpan. Lapisan penuh desktop REN_OS & Galeri Ending akan hadir di Tahap 6.',
    },
    2: {
      badge: 'ENDING 2 • GOOD',
      name: 'TAMU DI SOFA',
      tagline: 'Ren tidak pernah berkata apa pun soal kamera.',
      sub: 'Ending 2 tersimpan. Lapisan penuh desktop REN_OS & Galeri Ending akan hadir di Tahap 6.',
    },
    backBtn: 'Kembali ke Menu Pilihan Bab 5',
  },
};

// ========================================
// BAGIAN 9.1–9.4 — RUMAH REN, KAMAR REN & PENGAKUAN (Band B)
// ========================================
export const bab5RenHouseData = {
  title: 'Bab 5: Rumah Ren',
  timeLabel: '22.25',
  camTag: 'CAM_01 • RUMAH REN',
  speakerRen: 'Ren',
  speakerIko: 'Iko',
  introDialog: [
    { speaker: 'Iko', text: '"Ren, aku boleh nginep di rumahmu?"', ms: 2100 },
    { speaker: 'Ren', text: '"boleh"', pauseBeforeMs: 1000, ms: 1600 },
    { speaker: 'Ren', text: '"ayo"', ms: 1600 },
  ],
  walkOverlay: {
    title: 'Menuju Rumah Ren',
    timeLabel: '22.30',
    camTag: 'CAM_01 • JALAN KE RUMAH REN',
    // Obrolan santai saat jalan kaki keluar neighborhood -> belok kiri pinggir jalan sekolah menuju rumah Ren
    casualChats: [
      [
        { speaker: 'Iko', text: '"Rumahmu sebelah mana sih, Ren?"' },
        { speaker: 'Ren', text: '"keluar perumahan sini, langsung belok kiri di pinggir jalan lurus sekolah."' },
        { speaker: 'Ren', text: '"rumahku deket kok."' },
        { speaker: 'Iko', text: '"Udara malem ini dingin banget ya habis hujan tadi."' },
        { speaker: 'Ren', text: '"iya. jalan pelan aja, lampunya masih nyala semua kok."' },
        { speaker: 'Iko', text: '"Eh, orang tuamu ga marah aku mendadak nginep?"' },
        { speaker: 'Ren', text: '"aku ngekos sendirian kok. tempatnya sepi, aman."' },
        { speaker: 'Iko', text: '(Ternyata rumah Ren sedekat ini dari perumahanku...)' },
        { speaker: 'Ren', text: '"nah, itu rumahku di depan. ayo masuk."' },
      ],
      [
        { speaker: 'Ren', text: '"tadi kamu sempet makan malem belum, ko?"' },
        { speaker: 'Iko', text: '"Udah tadi sore, tapi habis kejadian tadi rasanya lemes banget."' },
        { speaker: 'Ren', text: '"nanti di rumahku aku bikinin teh anget."' },
        { speaker: 'Iko', text: '"Rumahmu beneran di luar perumahan ini?"' },
        { speaker: 'Ren', text: '"iya, persis di sebelah kiri jalan masuk perumahan, pinggir jalan lurus ke sekolah."' },
        { speaker: 'Ren', text: '"rumahku deket kok, makanya tadi aku cepet nyampe."' },
        { speaker: 'Iko', text: '"Sepi banget ya jalanan jam segini."' },
        { speaker: 'Ren', text: '"udah mau sampai kok. itu gerbang rumahku, ayo masuk."' },
      ],
    ],
    lines: [
      { speaker: 'Iko', text: 'Kami berjalan kaki keluar perumahan menuju pinggir jalan lurus sekolah.' },
      { speaker: 'Ren', text: '"rumahku deket kok."' },
      { speaker: 'Iko', text: '(Rumah Ren sedekat ini dari rumahku...)' },
    ],
  },
  arrivalTransition: {
    timeTag: '22:35 • RUMAH REN',
    title: 'Memasuki Rumah Ren',
    text: 'Ren membuka pintu depan rumahnya dan menyalakan lampu ruang tamu.',
  },
  arrivalLines: [
    { speaker: 'Ren', text: '"masuk aja, ko."' },
    { speaker: 'Ren', text: '"aku ngekos sendirian di sini, jadi cuma ada kita."' },
    { speaker: 'Ren', text: '"kamu lihat-lihat dulu aja. bentar lagi masuk kamarku ya, ada yang mau aku omongin."' },
  ],
  callToRoomLines: [
    { speaker: 'Ren', text: '"ko, sini masuk kamarku bentar."' },
  ],
  kamarRenEnterLines: [
    { speaker: 'Ren', text: '"ko"' },
    { speaker: 'Ren', text: '"ada yang mau aku omongin"' },
    { speaker: 'Ren', text: '"tapi kamu duduk dulu"' },
  ],
  doorLockedSubtleNote: 'Klik halus. Pintu kamar Ren baru saja terkunci dari dalam.',
  objectives: {
    EXPLORE_LIVING: 'Jelajahi ruang tamu rumah Ren (WASD + E), lalu masuk ke kamar Ren.',
    ENTER_REN_ROOM: 'Ren memanggilmu ke kamarnya. Masuk melalui pintu kamar Ren (E).',
    INSPECT_REN_ROOM: 'Lihat seisi kamar Ren (E pada objek, minimal 3 objek atau tunggu Ren bicara).',
    CONFRONT_OR_CHOOSE: 'Tanyakan bukti di Catatan Iko (opsional) atau tentukan sikapmu.',
  },
  livingObjects: {
    ren_sofa: {
      prompt: 'E: lihat sofa ruang tamu Ren',
      line: 'Ruang tamunya kecil dan rapi sekali. Jauh dari kata berantakan.',
    },
    ren_dapur: {
      prompt: 'E: lihat meja dapur Ren',
      line: 'Dua cangkir sudah disiapkan di atas meja. Seperti sudah tahu aku akan datang malam ini.',
    },
    ren_kamar_tamu: {
      prompt: 'E: lihat kamar tamu',
      line: 'Kamar tamu kecil. Seprai dan bantalnya sudah terpasang rapi.',
    },
    ren_pintu_tamu_open: 'E: buka pintu kamar tamu',
    ren_pintu_tamu_close: 'E: tutup pintu kamar tamu',
    ren_pintu_kamar: {
      prompt: 'E: masuk ke kamar Ren',
    },
  },
  roomObjects: {
    ren_dinding_foto: {
      prompt: 'E: lihat dinding foto di kamar Ren',
      ikoLine: 'Dinding penuh fotoku... candid di gerbang, di jalan pulang, sebagian hasil crop dari story orang lain.',
      renLine: '"aku nyimpen semuanya biar nggak lupa."',
    },
    ren_buku_catatan: {
      prompt: 'E: baca buku catatan di meja',
      ikoLine: 'Jadwal rutinku tertulis rapi: jam online, jam balas chat, rute pulang, sampai jadwal dinas orang tuaku.',
      renLine: '"aku cuma pengen tahu kamu lagi di mana tiap jam."',
    },
    ren_monitor: {
      prompt: 'E: lihat monitor PC Ren',
      ikoLine: 'Camera.exe dan Chatcat.exe terbuka di layar... judul sistemnya tertulis jelas: REN_OS.',
      renLine: '"itu semua... nyambung ke HP kamu dari awal."',
    },
    ren_laci: {
      prompt: 'E: buka laci meja Ren',
      ikoLine: 'Print-out chat lama kita bertumpuk... di atasnya ada catatan: "Jangan sampai dia tahu."',
      renLine: '"aku takut banget kalau kamu menjauh."',
    },
    ren_hp: {
      prompt: 'E: lihat HP Ren di atas kasur',
      ikoLine: 'Galeri terbuka pada folder bernama "Iko" — isinya ribuan foto.',
      renLine: '"tiap kamu lewat, aku selalu foto diam-diam."',
    },
    ren_pintu_terkunci: {
      prompt: 'E: cek pintu kamar Ren',
      ikoLine: 'Gagangnya terkunci dari dalam sejak Ren masuk tadi.',
      renLine: '"jangan buru-buru keluar dulu, ko. dengerin aku dulu."',
    },
  },
  confessionLines: [
    { speaker: 'Ren', text: '"aku udah lama ngeliatin kamu"' },
    { speaker: 'Ren', text: '"bukan cuma lewat chat"' },
    { speaker: 'Ren', text: '"waktu itu aku bilang aku pasang kamera di kamar kamu"' },
    { speaker: 'Ren', text: '"itu bukan bercanda"' },
    { speaker: 'Ren', text: '"aku sering ngeliat dari luar jendela"' },
    { speaker: 'Ren', text: '"yang jaket hitam di gerbang itu aku"' },
    { speaker: 'Ren', text: '"kado, tulisan, surat itu aku"' },
    { speaker: 'Ren', text: '"aku bohong banyak"' },
    { speaker: 'Ren', text: '"tapi yang masuk lewat jendela tadi bukan aku"' },
    { speaker: 'Ren', text: '"aku liat orang itu dari hari rabu"' },
    { speaker: 'Ren', text: '"dia yang matiin listrik kamu dari belakang rumah"' },
    { speaker: 'Ren', text: '"aku lari ke sana, aku usir dia"' },
    { speaker: 'Ren', text: '"gantungan itu jatuh pas aku manjat jendela"' },
    { speaker: 'Ren', text: '"aku bohong soal mati lampu satu RT"' },
    { speaker: 'Ren', text: '"dia mau ngerampok kamu"' },
    { speaker: 'Ren', text: '"rumah kamu kosong"' },
    { speaker: 'Ren', text: '"aku takut kamu kenapa-kenapa"' },
    { speaker: 'Ren', text: '"maaf"' },
  ],
  confrontationUi: {
    title: 'Konfrontasi Catatan Iko (Opsional)',
    subtitle: 'Pilih bukti yang kamu kumpulkan untuk menanyakan langsung ke Ren, atau langsung tentukan sikapmu.',
    answeredBadge: 'Terjawab',
    emptyNote: 'Tidak ada catatan bukti tambahan. Kamu bisa langsung menentukan sikap.',
    proceedChoiceBtn: 'Tentukan Sikapku',
    defaultAnswer: [
      '"iya... itu semua ulahku. aku ngawasin kamu dari dekat."',
    ],
    answersByEvidence: {
      ev_note_bukusoal: ['"aku masuk kelas pas istirahat dan nulis di buku soalmu."', '"aku cuma pengen kamu sadar ada yang merhatiin kamu."'],
      ev_kado_alibi: ['"aku ga pernah nitip ke siapa-siapa. aku taruh sendiri kadonya di depan rumahmu."'],
      ev_slip_warung: ['"aku tahu kamu selalu lewat Warung Bu Sari jam segitu. aku sering nunggu di seberang."'],
      ev_slip_bangku: ['"aku lihat dari koridor luar. bangkumu paling gampang kelihatan dari jendela."'],
      ev_slip_topi: ['"aku beneran lihat kamu pakai topi hitam waktu itu. aku keceplosan."'],
      ev_contra_rumah: ['"aku bohong soal di rumah. aku lagi di jalan yang sama sama kamu."'],
      ev_surat: ['"surat di laci itu aku yang selipin sebelum bel masuk."', '"kamu beneran sering ketiduran di jam kedua."'],
      ev_tulisan_sama: ['"iya, tulisan di buku soal, kartu kado, dan surat itu semuanya tulisanku."'],
      ev_slip_tiktok: ['"aku bisa lihat layar dan aktivitas HP kamu dari REN_OS di mejaku ini."'],
      ev_slip_buku: ['"aku keceplosan karena aku sendiri yang nulis di buku soalmu."'],
      ev_slip_raka: ['"aku merhatiin siapa aja yang duduk di sebelahmu. Raka terlalu sering bikin kamu ketawa."'],
      ev_gerendel: ['"waktu itu aku sempat cek jendela kamarmu dari luar biar tahu bisa dibuka apa nggak."'],
      ev_laci: ['"aku... pernah masuk sebentar waktu rumahmu kosong. maaf."'],
      ev_slip_matilampu: ['"aku lihat pencuri itu mondar-mandir di belakang rumahmu sebelum listrik mati."'],
      ev_slip_mcb: ['"aku udah hafal denah rumahmu dari kamera dan dari luar jendela."'],
      ev_slip_ortu: ['"aku catat jadwal dinas ayah ibumu di buku catatanku ini."'],
      ev_napas_lampu: ['"napasku berat karena aku habis lari dari rumahku buat ngejar pencuri itu."'],
      ev_mcb_turun: ['"pencuri itu yang nurunin MCB dari belakang rumah biar kamarmu gelap."'],
      ev_listrik_sengaja: ['"memang bukan mati lampu satu RT. aku bohong supaya kamu nggak panik duluan."'],
      ev_gerendel_rusak: ['"pencuri itu yang congkel jendelamu. aku telat beberapa menit."'],
      ev_kain_hitam: ['"jaketnya tersangkut pas aku tarik dia keluar dari jendela... atau mungkin jaketku sendiri."'],
      ev_gantungan_kembar: ['"gantungan kucing itu pasangan punyamu. jatuh dari tasku pas aku manjat jendela."'],
      ev_catatan_normal: ['"itu catatanku sendiri yang terjatuh. aku memang lagi belajar supaya ga kelihatan aneh di depanmu."'],
      ev_arsip: ['"arsip di Camera.exe itu rekaman otomatis dari REN_OS sejak jauh sebelum ulang tahunmu."'],
      ev_obsesi_iko: ['"tunggu... kamu juga nyimpen foto-fotoku sebanyak itu di laptopmu?"', '"...jadi bukan cuma aku ya, ko."'],
    },
  },
  choice9: {
    prompt: 'Ren terdiam menunggumu menjawab.',
    btnAngry: 'Marah — "Kamu stalker, Ren!"',
    btnForgive: 'Memaafkan Ren',
  },
};

// ========================================
// BAGIAN 9.5 — ENDING 3: "Kunci" (Bad Dark — Tersirat, Tanpa Kekerasan Visual)
// ========================================
export const bab5Ending3Data = {
  endingId: 3,
  title: 'Ending 3: Kunci',
  afterAngryLines: [
    { speaker: 'Iko', text: '"Kamu stalker, Ren!"' },
    { speaker: 'Ren', text: '"iya"' },
    { speaker: 'Ren', text: '"aku ngerti kamu marah"' },
    { speaker: 'Ren', text: '"tapi udah malem"' },
    { speaker: 'Ren', text: '"kamu nginep dulu aja malem ini"' },
    { speaker: 'Iko', text: '(Orang tuaku masih dinas. Rumahku baru dimasuki pencuri. Malam ini aku terpaksa tidur di kamar tamu dengan canggung.)' },
  ],
  saturdayMorning: {
    timeTag: 'SABTU • 09.15',
    lines: [
      { speaker: 'Iko', text: 'Aku terbangun di kamar tamu rumah Ren. Pagi terasa anehnya tenang.' },
      { speaker: 'Ren', text: '"kamu laper ga? kita beli bakso."' },
    ],
  },
  warungBakso: {
    camTag: 'SABTU • 11.40 • WARUNG BAKSO DEKAT SEKOLAH',
    lines: [
      { speaker: 'Iko', text: 'Kami berjalan kaki ke warung bakso dekat sekolah.' },
      { speaker: 'Mang Bakso', text: '"Siang, dek! Bakso dua mangkok ya? Sebentar, kuahnya masih panas ngebul."' },
      { speaker: 'Ren', text: '"makasih, Mang. ko, kamu masih suka tambah sambal sedikit kan?"' },
      { speaker: 'Iko', text: '"...Iya."' },
      { speaker: 'Mang Bakso', text: '"Ini baksonya, silakan dinikmati. Akur banget kalian berdua."' },
      { speaker: 'Iko', text: '(Obrolannya terasa normal, nyaris hangat... seolah semalam tidak pernah terjadi.)' },
    ],
  },
  saturdayEvening: {
    timeTag: 'SABTU • 18.20 • RUMAH REN',
    introLines: [
      { speaker: 'Iko', text: 'Kami pulang ke rumah Ren. Sore ini Ren menyiapkan makan malam di dapur.' },
      { speaker: 'Iko', text: '(Sebelum malam makin larut, aku mau cek HP-ku dan pintu depan dulu.)' },
    ],
    objective: 'Jelajahi rumah Ren (cek HP, pintu depan, atau jendela), lalu istirahat di kamar tamu (E).',
    clues: {
      e3_hp: {
        prompt: 'E: cek meja tempat HP-ku tadi',
        line: '"HP-ku mana? Tadi di sini."',
      },
      e3_pintu: {
        prompt: 'E: coba buka pintu depan rumah Ren',
        line: '"Terkunci. Kuncinya ga ada."',
      },
      e3_jendela: {
        prompt: 'E: periksa gerendel jendela',
        line: '"Gerendelnya diganti. Baru."',
      },
      e3_tidur: {
        prompt: 'E: istirahat di kamar tamu',
      },
    },
  },
  midnight: {
    timeTag: '00.42',
    stepNote: 'Suara pintu kamar tamu terbuka pelan. Langkah kaki mendekat dalam gelap.',
    lines: [
      { speaker: 'Ren (berbisik)', text: '"maaf ya, ko"' },
      { speaker: 'Ren (berbisik)', text: '"aku ga bisa biarin kamu pergi"' },
    ],
  },
  lockedFinal: {
    timeTag: 'KEESOKAN HARINYA • KAMAR REN',
    wakeLines: [
      { speaker: 'Iko', text: '(Kepalaku pusing... ini bukan kamar tamu.)' },
      { speaker: 'Iko', text: '(Aku ada di kamar Ren. Jendelanya sudah dipaku papan kayu...)' },
    ],
    objective: 'Coba buka pintu kamar Ren (E).',
    prompts: {
      door: 'E: coba buka pintu kamar Ren',
      window: 'E: periksa jendela yang dipaku papan',
      phone: 'E: lihat HP di lantai',
    },
    windowLine: 'Papan kayunya dipaku rapat dari dalam. Tidak bisa digeser sama sekali.',
    phoneLines: [
      { speaker: 'Iko', text: '(HP-ku tergeletak di lantai... ada pesan Chatcat masuk dari Ren:)' },
      { speaker: 'Ren (Chatcat)', text: '"jangan takut" / "aku di sini" / "kamu aman sekarang"' },
    ],
    doorLockedDialogue: [
      { speaker: 'Iko', text: '(Pintu terkunci rapat dari luar... gagangnya tidak bergerak sama sekali!)' },
      { speaker: 'Iko', text: '"Ren?! Ren, buka pintunya!!"' },
      { speaker: 'Ren (di balik pintu)', text: '"ko? udah bangun ya?"' },
      { speaker: 'Ren (di balik pintu)', text: '"maaf ya, aku kunci dulu pintunya."' },
      { speaker: 'Ren (di balik pintu)', text: '"kamu istirahat aja dulu. sebentar lagi aku bawain sarapan."' },
      { speaker: 'Ren (di balik pintu)', text: '"jangan takut... kamu aman sekarang di sini."' },
    ],
    caption: 'Aku terbangun di kamar Ren. Pintu terkunci rapat dari luar. Jendela sudah ditutup papan kayu.',
    phoneLabel: 'Chatcat • Ren (di luar jangkauan)',
    chatMsgs: [
      'jangan takut',
      'aku di sini',
      'kamu aman sekarang',
    ],
    continueBtn: 'Lanjut ke Kartu Ending',
  },
  endingCard: {
    badge: 'ENDING 3 • BAD DARK',
    name: 'KUNCI',
    tagline: 'Kamu aman sekarang.',
    sub: 'Ending 3 tersimpan. Lapisan penuh desktop REN_OS & Galeri Ending akan hadir di Tahap 6.',
    backBtn: 'Kembali ke Menu Pilihan Bab 5',
  },
};

// ========================================
// BAGIAN 9.6 — ENDING 4: "Maaf" (True Ending)
// ========================================
export const bab5Ending4Data = {
  endingId: 4,
  title: 'Ending 4: Maaf',
  choiceE4_1: [
    {
      id: 'A',
      label: '"aku maafin kamu. tapi berhenti."',
      effects: { affection: 2, setBoundary: true },
      replies: ['"iya"', '"aku janji"', '"aku hapus semuanya"'],
    },
    {
      id: 'B',
      label: '"aku maafin kamu, ren."',
      effects: { affection: 1 },
      replies: ['"makasih"', '"aku janji ga bakal ngulang"'],
    },
  ],
  sleepFirstLines: [
    { speaker: 'Ren', text: '"udah malem banget, ko."' },
    { speaker: 'Ren', text: '"kamu tidur dulu aja di kamar tamu ya. pintunya bisa kamu kunci kalau mau."' },
    { speaker: 'Ren', text: '"besok pagi aku hapus semuanya di depan kamu, terus aku anter pulang."' },
  ],
  sleepObjective: 'Keluar ke kamar tamu dan tidur di kasur untuk istirahat malam ini (E).',
  sleepPrompt: 'E: tidur di kasur kamar tamu',
  saturdayMorning: {
    timeTag: 'SABTU • 08.10 • RUMAH REN',
    lines: [
      { speaker: 'Iko', text: 'Malam itu aku tidur di kamar tamu dengan aman. Paginya Ren sudah menyiapkan sarapan.' },
      { speaker: 'Ren', text: '"ko, sini ke kamarku sebentar."' },
      { speaker: 'Ren', text: '"aku mau hapus semuanya di depan kamu."' },
    ],
  },
  renOsUninstall: {
    osTitle: 'REN_OS v2.4 • Desktop',
    dialogTitle: 'Konfirmasi Sistem',
    dialogPrompt: 'Hapus Camera.exe dan Chatcat.exe?',
    deleteBtn: 'Hapus',
    progressSteps: [
      'Memutus tunneling ke perangkat target...',
      'Menghapus Camera.exe...',
      'Menghapus Chatcat.exe...',
      'Ren melepas foto-foto di dinding dan menghapus folder "Iko" di HP-nya...',
      'Penghapusan selesai.',
    ],
  },
  walkHomeGate: {
    timeTag: 'SABTU • 09.15 • PERUMAHAN IKO',
    walkLines: [
      { speaker: 'Iko', text: 'Pagi harinya, Ren benar-benar mengantarku pulang melewati jalan masuk perumahan.' },
      { speaker: 'Ren', text: '"pagi ini cerah banget ya, beda sama semalem."' },
      { speaker: 'Iko', text: '"Iya. Rasanya lega banget semuanya udah jelas."' },
      { speaker: 'Ren', text: '"kalau nanti di sekolah kamu masih butuh jarak, bilang aja ya ko."' },
      { speaker: 'Iko', text: '"Makasih udah jujur, Ren. Jangan diulang lagi ya."' },
      { speaker: 'Ren', text: '"iya, aku janji."' },
    ],
    gateLines: [
      { speaker: 'Ren', text: '"udah sampai depan pagar rumahmu."' },
      { speaker: 'Ren', text: '"aku ga bakal ngintip lagi"' },
      { speaker: 'Ren', text: '"maaf ya, ko"' },
      { speaker: 'Iko', text: 'Aku membuka pagar dan melangkah masuk ke rumah.' },
    ],
    lines: [
      { speaker: 'Iko', text: 'Ren mengantarku pulang sampai ke depan pagar rumah.' },
      { speaker: 'Ren', text: '"aku ga bakal ngintip lagi"' },
      { speaker: 'Ren', text: '"maaf ya, ko"' },
      { speaker: 'Iko', text: 'Aku membuka pagar dan melangkah masuk ke rumah.' },
    ],
  },
  finalBlackLines: [
    'Camera.exe telah dihapus.',
    'Chatcat.exe telah dihapus.',
  ],
  endingCard: {
    badge: 'ENDING 4 • TRUE',
    name: 'MAAF',
    tagline: 'Camera.exe telah dihapus. Chatcat.exe telah dihapus.',
    sub: 'Ending 4 tersimpan. Lapisan penuh desktop REN_OS & Galeri Ending akan hadir di Tahap 6.',
    backBtn: 'Kembali ke Menu Pilihan Bab 5',
  },
};

// ========================================
// BAGIAN 11 — BAND C: "Ren, pergi.", CHASE, ENDING 5 & ENDING 6 SECRET
// ========================================
export const bab5BandCData = {
  title: 'Bab 5: Ren, Pergi.',
  camTag: 'CAM_01 • RUMAH IKO',
  speakerRen: 'Ren',
  speakerIko: 'Iko',
  speakerMang: 'Mang Bakso',
  sendAwayDialog: [
    { speaker: 'Iko', text: '"Ren, pergi."' },
    { speaker: 'Ren', text: '"ko"' },
    { speaker: 'Ren', text: '"kamu curiga sama aku?"' },
    { speaker: 'Ren', text: '(jeda) "oke"', pauseBeforeMs: 900 },
    { speaker: 'Ren', text: '"aku pergi"' },
    { speaker: 'Ren', text: '"maaf"' },
  ],
  afterLeaveNote: 'Ren berbalik dan keluar dari rumah. Lampu teras masih menyala di luar.',
  bedObjective: 'Kembali ke kamar Iko dan berbaring di kasur (E).',
  bedPrompt: 'E: berbaring di kasur',
  windowAppearLines: [
    { speaker: 'Iko', text: '(Suara kaca jendela digeser pelan... tirai bergerak.)' },
    { speaker: 'Ren', text: '"ko"' },
    { speaker: 'Ren', text: '"jangan lari"' },
    { speaker: 'Ren', text: '"aku cuma mau ngejagain kamu"' },
  ],
  chaseUi: {
    camTagHouse: 'CAM_01 • LARI!',
    camTagOutside: 'HP_IKO • LARI KE RUKO BAKSO!',
    objectives: {
      HOUSE: 'LARI! Keluar kamar, lewati lorong & ruang tengah menuju pintu depan (tahan E 1.2 detik)!',
      YARD: 'LARI ke pagar depan rumah! (E pada barang untuk menjatuhkannya dan memperlambat Ren)',
      STREET: 'LARI keluar perumahan menuju Ruko Bakso yang buka di seberang sekolah!',
    },
    prompts: {
      frontDoorHold: 'Tahan E: buka kunci pintu depan (1.2 dtk)',
      gateOpen: 'E: buka pagar & lari keluar',
      obstacleKnock: 'E: jatuhkan tong sampah (perlambat Ren 1 dtk)',
    },
    flashOnLine: 'Senter menyala (F) — hati-hati baterai & perhatian Ren.',
    obstacleSlowToast: 'Tong sampah jatuh! Ren melambat 1 detik!',
    checkpointToast: {
      pintuKamar: 'Checkpoint: Pintu Kamar',
      pintuDepan: 'Checkpoint: Pintu Depan',
      pagar: 'Checkpoint: Pagar Rumah',
      zebra: 'Checkpoint: Zebra Cross Sekolah',
    },
    caughtOverlay: {
      title: 'Rekaman terputus.',
      sub: 'Mencoba menyambung kembali...',
      assistNote: 'Bantuan aktif: kecepatan Ren berkurang 5%.',
    },
  },
  // Ending 5: Ruko Bakso dekat sekolah (di seberang)
  ending5: {
    endingId: 5,
    title: 'Ending 5: Gerobak Bakso',
    camTag: 'CAM_01 • RUKO BAKSO DEKAT SEKOLAH',
    shelterLines: [
      { speaker: 'Mang Bakso', text: '"Aduh, kenapa lari-lari begini?"' },
      { speaker: 'Mang Bakso', text: '"Sini, masuk ke dalam ruko. Duduk dulu."' },
    ],
    streetlampLines: [
      { speaker: 'Iko', text: '(Di kejauhan di bawah tiang lampu jalan, Ren berhenti menatap ke arah ruko...)' },
      { speaker: 'Mang Bakso', text: '"Mas, ada perlu apa?"' },
      { speaker: 'Iko', text: '(Ren tidak menjawab. Ia berbalik perlahan dan pergi menghilang di gelap jalan.)' },
    ],
    teaLines: [
      { speaker: 'Iko', text: '"Makasih, Mang."' },
      { speaker: 'Mang Bakso', text: '"Tenang dulu, nak. Minum teh hangatnya. Di sini aman."' },
    ],
    phoneOverlay: {
      header: 'Chatcat • Ren',
      msg: 'kamu aman kan?',
      turnOffBtn: 'Matikan HP',
    },
    renOsReveal: {
      osTitle: 'REN_OS v2.4 • Camera.exe',
      statusLine: 'Perangkat target offline.',
      continueBtn: 'Lanjut ke Kartu Ending',
    },
    endingCard: {
      badge: 'ENDING 5 • CHASE',
      name: 'GEROBAK BAKSO',
      tagline: 'Perangkat target offline.',
      sub: 'Ending 5 tersimpan. Lapisan penuh desktop REN_OS & Galeri Ending akan hadir di Tahap 6.',
      backBtn: 'Kembali ke Menu Pilihan Bab 5',
    },
  },
  // Ending 6: Tawanan Sukarela (Secret Dark — HANYA muncul jika foundLaptopEasterEgg === true!)
  ending6: {
    endingId: 6,
    title: 'Ending 6: Tawanan Sukarela (Secret)',
    freezeTitle: 'Waktu seolah berhenti di depan pagar.',
    freezeSub: 'Ren membeku beberapa langkah di belakangmu.',
    btnHug: 'Peluk Ren',
    btnKeepRunning: 'Lanjut lari',
    confessionLines: [
      { speaker: 'Iko', text: 'Cukup, Ren.' },
      { speaker: 'Iko', text: 'Aku udah tau kok kamu kayak gini.' },
      { speaker: 'Iko', text: 'Dan sebenernya, kalau boleh jujur, aku suka kalau kamu kayak gini.' },
      {
        speaker: 'Iko',
        text: 'RASANYA SEPERTI DILINDUNGI TERUS MENERUS DAN AKU SUKA ITU.',
        glitch: true,
        ms: 3600,
      },
      { speaker: 'Iko', text: 'Jadi bawa aku jadi tawananmu aja, Ren, biar kamu gausah jagain aku dari jauh terus.' },
      { speaker: 'Iko', text: 'Mulai sekarang kamu bisa jagain aku dari deket.' },
    ],
    renReactionLines: [
      { speaker: 'Ren', text: '(jeda panjang) "...ko?"', pauseBeforeMs: 1100 },
      { speaker: 'Ren', text: '"kamu serius?"' },
      { speaker: 'Iko', text: '"Iya."' },
      { speaker: 'Ren', text: '"oke"' },
      { speaker: 'Ren', text: '"ayo"' },
    ],
    walkToRenNote: 'Iko berjalan bersama Ren menyusuri jalan sepi menuju tempat kosnya. Pintu tertutup rapat. Bunyi klik kunci.',
    epilogueVignettes: [
      {
        tag: 'HARI-HARI BERIKUTNYA • MAKAN BAKSO BERDUA',
        title: 'Makan Bakso Berdua',
        sceneNote: 'Dua mangkok bakso mengepul di meja tempat kos Ren.',
        lines: [
          { speaker: 'Ren', text: '"makan pelan-pelan aja, ko. baksonya masih panas."' },
          { speaker: 'Iko', text: '(Aneh... makan bakso berdua di sini terasa biasa banget. Aku bahkan tidak kepikiran pulang.)' },
        ],
      },
      {
        tag: 'PAGI HARI • BERANGKAT SEKOLAH',
        title: 'Sekolah Seperti Biasanya',
        sceneNote: 'Iko berjalan kaki dari tempat kos Ren menyeberang ke gerbang SMA NEGERI 1 di antara murid-murid lain.',
        lines: [
          { speaker: 'Iko', text: '(Pagi ini aku berangkat sekolah seperti biasa... berjalan di antara murid-murid lain.)' },
          { speaker: 'Iko', text: '(Semua orang mengira aku baru berangkat dari rumahku sendiri.)' },
          { speaker: 'Ren (Chatcat)', text: '"nanti pulang langsung jalan balik ke kos ya, ko. aku udah nunggu."' },
        ],
      },
      {
        tag: 'MALAM HARI • KAMAR TAMU',
        title: 'Selamat Tidur',
        sceneNote: 'Iko berbaring di kamar tamu. Ren berdiri di ambang pintu kamar tamu sebelum menutupnya.',
        lines: [
          { speaker: 'Ren', text: '"selamat tidur, ko."' },
          { speaker: 'Ren', text: '"sekarang aku ga perlu lagi jagain kamu dari jauh."' },
          { speaker: 'Iko', text: '"Selamat tidur, Ren."' },
        ],
      },
    ],
    renOsReveal: {
      osTitle: 'REN_OS v2.4 • Desktop',
      lines: [
        'Camera.exe dihentikan.',
        'Sambungan ditutup. Dia sudah di sini.',
      ],
      continueBtn: 'Lanjut ke Kartu Ending',
    },
    endingCard: {
      badge: 'ENDING 6 • SECRET DARK',
      name: 'TAWANAN SUKARELA',
      tagline: 'Sambungan ditutup. Dia sudah di sini.',
      sub: 'Ending 6 (Secret) tersimpan di Galeri Ending.',
      backBtn: 'Kembali ke Menu Pilihan Bab 5',
    },
  },
};

// ========================================
// BAGIAN 12 & 15 — PERINGATAN KONTEN, LAYER TWIST REN_OS, & GALERI ENDING (TAHAP 6)
// ========================================
export const contentWarningData = {
  badge: 'PERINGATAN KONTEN • PG',
  title: 'Sebelum Memulai',
  body: 'Game ini berisi tema obsesi, penguntitan, dan adegan menegangkan. Beberapa ending gelap.',
  note: 'Tidak ada adegan kekerasan grafis. Ending gelap dapat dilewati lewat ringkasan aman di Galeri Ending.',
  acceptBtn: 'Saya Mengerti — Lanjutkan',
};

export const renOsTwistData = {
  osName: 'REN_OS v2.4',
  targetTag: 'TARGET: HP_IKO',
  pullbackHint: 'Camera.exe dan Chatcat.exe adalah tunneling dari PC Ren ke HP Iko.',
  continueToCardBtn: 'Lanjut ke Kartu Ending',
  openGalleryBtn: 'Buka Galeri Ending',
  backToMenuBtn: 'Kembali ke Menu Pilihan Bab 5',
  byEnding: {
    1: {
      mode: 'pullback',
      windowTitle: 'Camera.exe — CAM_01 (LIVE)',
      wallpaperCaption: 'wallpaper: iko_candid_0412.jpg',
      statusLines: ['TUNNELING AKTIF • HP_IKO', 'Jendela dipaku • Pintu terkunci'],
      tagline: 'Dia tidak pernah tahu.',
      icons: ['📹 Camera.exe', '💬 Chatcat.exe', '📁 Folder: Iko'],
    },
    2: {
      mode: 'pullback',
      windowTitle: 'Camera.exe — CAM_01 (TIDUR)',
      wallpaperCaption: 'wallpaper: iko_kamar_0114.jpg',
      statusLines: ['LAPTOP REN • RUANG TENGAH', 'LIVE STREAM AKTIF'],
      tagline: 'Ren tidak pernah berkata apa pun soal kamera.',
      icons: ['📹 Camera.exe', '💬 Chatcat.exe', '📁 Folder: Iko'],
    },
    3: {
      mode: 'monitor',
      windowTitle: 'Camera.exe — KAMAR REN (TERKUNCI)',
      wallpaperCaption: 'wallpaper: iko_gerbang_0912.jpg',
      statusLines: ['MONITOR REN_OS • TERHUBUNG', 'STATUS: TERKUNCI DARI LUAR'],
      tagline: 'Kamu aman sekarang.',
      icons: ['📹 Camera.exe', '💬 Chatcat.exe', '📁 Folder: Iko'],
    },
    4: {
      mode: 'deleted',
      windowTitle: 'REN_OS — Sistem Bersih',
      wallpaperCaption: 'wallpaper: kosong',
      statusLines: ['Camera.exe telah dihapus.', 'Chatcat.exe telah dihapus.'],
      tagline: 'Tidak ada lagi yang mengawasi.',
      icons: [],
    },
    5: {
      mode: 'offline',
      windowTitle: 'Camera.exe — KONEKSI TERPUTUS',
      wallpaperCaption: 'wallpaper: iko_candid_0412.jpg',
      statusLines: ['Perangkat target offline.'],
      tagline: 'HP Iko dimatikan di Ruko Bakso.',
      icons: ['📹 Camera.exe', '💬 Chatcat.exe'],
    },
    6: {
      mode: 'closed',
      windowTitle: 'REN_OS — Tunneling Dihentikan',
      wallpaperCaption: 'wallpaper: iko_di_kos_ren.jpg',
      statusLines: ['Camera.exe dihentikan.', 'Sambungan ditutup. Dia sudah di sini.'],
      tagline: 'Tidak perlu kamera lagi.',
      icons: ['📁 Folder: Iko'],
    },
  },
};

export const endingGalleryData = {
  appTitle: 'Galeri Ending',
  header: 'Galeri Ending — Bab 5: Pilihan',
  subtitle: 'Kumpulkan keenam akhir cerita. Ending gelap dapat dibuka ringkasan amannya tanpa memainkan adegan gelap.',
  progressText: (unlocked, total) => `Terbuka: ${unlocked} / ${total} Ending`,
  lockedLabel: 'Terkunci',
  unlockedLabel: 'Terbuka',
  safeSkippedLabel: 'Ringkasan Aman',
  darkBadge: 'Ending Gelap',
  secretBadge: 'Secret',
  hintPrefix: 'Petunjuk: ',
  renOsPrefix: 'Twist REN_OS: ',
  skipDarkBtn: 'Lewati Adegan Gelap (Buka Ringkasan Aman)',
  replayBtn: 'Mainkan Jalur Ini',
  items: [
    {
      id: 1,
      name: 'Dijaga',
      badge: 'ENDING 1 • GOOD',
      tone: 'good',
      warn: false,
      tagline: 'Dia tidak pernah tahu.',
      hint: 'Jaga kecurigaan tetap sangat rendah (Band A), lalu minta Ren menemani ngobrol.',
      summary: 'Iko memaku jendela kamar dan mengunci pintu depan sesuai saran Ren. Hari-hari berikutnya, Ren diam-diam mengorek informasi pribadi dan menjauhkan Raka lewat catatan anonim sementara Iko tidak pernah curiga.',
      renOsNote: 'Kamera mundur dari Camera.exe menampakkan desktop REN_OS dengan wallpaper foto Iko.',
      replayPhase: 'ENDING_1_NGOBROL',
      replayBand: 'A',
    },
    {
      id: 2,
      name: 'Tamu di Sofa',
      badge: 'ENDING 2 • GOOD',
      tone: 'good',
      warn: false,
      tagline: 'Ren tidak pernah berkata apa pun soal kamera.',
      hint: 'Tetap percaya pada Ren (Band A), lalu minta menginap di tempat Ren.',
      summary: 'Ren menolak dan justru menginap di sofa rumah Iko. Tengah malam, laptop di pangkuan Ren menampilkan layar Camera.exe kamar Iko yang tertidur, diikuti hari-hari di mana Raka perlahan menjauh.',
      renOsNote: 'Sudut pandang mundur memperlihatkan jendela Camera.exe di laptop REN_OS di ruang tengah.',
      replayPhase: 'ENDING_2_SOFA',
      replayBand: 'A',
    },
    {
      id: 3,
      name: 'Kunci',
      badge: 'ENDING 3 • BAD DARK',
      tone: 'bad_dark',
      warn: true,
      tagline: 'Kamu aman sekarang.',
      hint: 'Simpan cukup kecurigaan (Band B), ikut menginap ke tempat kos Ren, lalu pilih Marah setelah pengakuannya.',
      summary: 'Setelah makan bakso hari Sabtu yang terasa normal, Iko menyadari HP-nya hilang serta pintu dan jendela terkunci. Keesokan harinya Iko terbangun terkunci di kamar Ren dengan jendela berpapan.',
      safeSummary: '[Ringkasan Aman] Di jalur ini, setelah Iko marah atas pengakuan Ren, situasi memburuk pada malam Sabtu hingga Iko dikurung di kamar Ren dan hanya bisa melihat pesan Chatcat Ren dari balik pintu terkunci.',
      renOsNote: 'Monitor di kamar Ren menampilkan REN_OS dengan Camera.exe dan Chatcat.exe aktif.',
      replayPhase: 'ENDING_3_KUNCI',
      replayBand: 'B',
    },
    {
      id: 4,
      name: 'Maaf',
      badge: 'ENDING 4 • TRUE',
      tone: 'true',
      warn: false,
      tagline: 'Camera.exe telah dihapus. Chatcat.exe telah dihapus.',
      hint: 'Masuk ke tempat kos Ren (Band B), dengarkan seluruh pengakuannya, lalu pilih Memaafkan.',
      summary: 'Setelah tidur semalam dengan aman di kamar tamu, Ren menghapus Camera.exe dan Chatcat.exe di desktop REN_OS di depan Iko, lalu mengantar Iko pulang ke depan pagar rumahnya.',
      renOsNote: 'Desktop REN_OS tampil penuh saat Ren menghapus Camera.exe dan Chatcat.exe di depan Iko.',
      replayPhase: 'ENDING_4_MAAF',
      replayBand: 'B',
    },
    {
      id: 5,
      name: 'Gerobak Bakso',
      badge: 'ENDING 5 • CHASE',
      tone: 'chase',
      warn: false,
      tagline: 'Perangkat target offline.',
      hint: 'Kumpulkan kecurigaan & konfrontasi tinggi (Band C), suruh Ren pergi, lalu kabur hingga Ruko Bakso di seberang sekolah.',
      summary: 'Ren masuk lewat jendela kamar saat Iko istirahat. Iko berlari keluar rumah dan berhasil berlindung di Ruko Bakso Mie bersama Mang Bakso, lalu mematikan HP sehingga sambungan Ren terputus.',
      renOsNote: 'Layar berganti ke desktop REN_OS menampilkan pesan: "Perangkat target offline."',
      replayPhase: 'CHASE_RUMAH',
      replayBand: 'C',
    },
    {
      id: 6,
      name: 'Tawanan Sukarela',
      badge: 'ENDING 6 • SECRET DARK',
      tone: 'secret_dark',
      warn: true,
      secret: true,
      tagline: 'Sambungan ditutup. Dia sudah di sini.',
      hint: 'Temukan rahasia tersembunyi di laptop kamar Iko saat listrik menyala di Bab 4, lalu masuk ke jalur pelarian Band C hingga pagar rumah.',
      summary: 'Di depan pagar waktu seolah membeku. Iko memilih memeluk Ren dan mengakui obsesi timbal baliknya, lalu tinggal bersama Ren sambil tetap berangkat sekolah seperti biasa.',
      safeSummary: '[Ringkasan Aman] Di ending rahasia ini, terungkap bahwa Iko diam-diam juga terobsesi pada Ren (lewat galeri laptop Bab 4). Alih-alih kabur, Iko memilih tinggal bersama Ren dan menutup sambungan Camera.exe.',
      renOsNote: 'Desktop REN_OS menampilkan: "Camera.exe dihentikan. Sambungan ditutup. Dia sudah di sini."',
      replayPhase: 'ENDING_6_TAWANAN',
      replayBand: 'C',
    },
  ],
};
