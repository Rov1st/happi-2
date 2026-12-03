// Bab 4: "Retak" — Data konfigurasi, teks interaksi rumah, dan petunjuk
// Semua teks disimpan di sini (tidak di-hardcode di kode 3D / UI).

export const BAB4_WALK_PHASES = new Set([
  'BLACKOUT_AWAL',
  'BUKA_PINTU',
  'LORONG_EKSPLOR',
  'PENYUSUP_MASUK',
  'SEMBUNYI',
  'PATROLI_STEALTH',
  'TELEPON_BERDERING',
  'MCB_DIBALIK',
  'PENYUSUP_MENYERAH',
  'PASCA_GELAP',
  'REN_DI_DEPAN',
  'TEMUI_REN',
  'AKHIR_BAB',
]);

// Konfigurasi mekanik Bab 4 (Bagian 10)
export const blackoutConfig = {
  ambient: 0,
  fogColor: 0x000000,
  fogDensity: 0.14,
  flashlight: {
    angle: 0.42,
    penumbra: 0.65,
    distance: 11,
    decay: 2,
    intensity: 16,
    key: 'F',
  },
  screenMask: { radiusRatio: 0.37, feather: 0.1 },
  battery: { start: 62, drainPerSec: 0.05, flickerBelow: 10, deadAt: 0 },
  accessibilityMode: { ambient: 0.02, radiusRatio: 0.46 },
};

export const intruderConfig = {
  speed: { patrol: 0.68, hunt: 1.78 },
  vision: { coneDeg: 38, dark: 1.35, withFlashlight: 4.2 },
  catchDistance: 0.78,
  giveUpAfterSec: 150,
  maxPatrolLoops: 3,
  waypoints: ['kamar', 'lorong', 'ruangKeluarga', 'dapur', 'wc', 'halaman'],
  hideCheckDelaySec: 2.6,
  noise: { walk: 3.0, slow: 0, door: 6.5, drawer: 4.0, mcb: 10, bump: 5.5, windowVault: 9.5, phone: 12 },
};

export const hideConfig = {
  spots: ['H1', 'H2', 'H3', 'H4', 'H5', 'H6'],
  breathMeterSec: 9,
  recoverSec: 2,
  gaspNoiseRadius: 3,
  autoFlashlightOff: true,
  firstEncounterGuaranteedSafe: true,
};

export const phoneRingEvent = {
  triggerAfterHidingSec: 6,
  ringTimeoutSec: 6.5,
  actions: {
    silence: { key: 'R', effects: { silencedPhone: true }, followUp: ['angkat dong', 'aku khawatir'] },
    answer: { effects: { answeredCallHiding: true }, intruderState: 'INVESTIGATE' },
    ignore: { intruderState: 'INVESTIGATE' },
  },
};

export const bab4WalkUi = {
  speaker: 'Iko',
  camLabel: 'CAM_01',
  camLabelGlitch: 'HP_IKO',
  clickToLock: 'Klik layar untuk jalan (WASD + Mouse) • F: senter • Shift: pelan • E: interaksi • Esc: jeda',
  pausedTitle: 'Dijeda',
  pausedHint: 'Klik layar untuk melanjutkan eksplorasi rumah.',
  controlsHint: 'WASD: Jalan • F: Senter • Shift: Pelan • E: Interaksi • Esc: Jeda',
  initialObjective: 'Listrik padam. Tekan F untuk menyalakan senter.',
  exploreObjective: 'Periksa keadaan rumah.',
  blackoutSystemMsg: 'Listrik padam. Tekan F untuk menyalakan senter.',
  firstFlashlightLines: ['Mati lampu beneran.', 'Ren bener.'],
  batteryLowHint: 'Baterai HP hampir habis. Senter mulai berkedip...',
  batteryDeadLine: 'Baterai HP habis. Senternya ga bisa nyala lagi.',
  assistLabelOff: 'Mode Bantuan: OFF',
  assistLabelOn: 'Mode Bantuan: ON',
  // Tahap 3: Stealth, Penyusup, Tertangkap & Checkpoint (Bagian 6.4, 6.8)
  phaseObjectives: {
    BUKA_PINTU: 'Coba keluar kamar dan cek keadaan lorong.',
    LORONG_EKSPLOR: 'Periksa lorong dan arah dapur pelan-pelan.',
    PENYUSUP_MASUK: 'Seseorang memaksa masuk lewat jendela kamar! Cepat bersembunyi!',
    PATROLI_STEALTH: 'Jangan bersuara. Matikan senter (F) bila sosok mendekat.',
    PASCA_GELAP: 'Suasana sudah sunyi. Periksa kamar atau kotak MCB di dapur.',
  },
  questObjectives: {
    NEED_HIDE: 'Cepat bersembunyi! (E di lemari, kasur, sofa, meja, atau bathtub)',
    CHECK_WINDOW: 'Cek jendela luar—listrik rumah sebelah nyala atau mati?',
    CHECK_MCB_TIED: 'Rumah sebelah masih nyala! Cek kotak MCB di dapur.',
    GET_SCISSORS: 'Tutup MCB ditali! Ambil gunting di meja kamar Iko.',
    CUT_AND_FLIP_MCB: 'Kembali ke dapur: tahan E (2d) untuk potong tali & buka MCB.',
  },
  intruderLines: {
    forcingWindow: 'Suara apa itu...? Ada yang maksa buka jendela kamarku...',
    enteredRoom: 'Langkah kaki... ada orang masuk ke dalam kamar.',
    spotted: 'Dia liat aku—!',
    gaveUp: ['Ga ada suara lagi.', 'Pelan-pelan.'],
    fled: ['Pergi.', 'Dia pergi.'],
    bumpFurniture: 'Aduh— kepentok! Pelan-pelan...',
  },
  caughtOverlay: {
    title: 'Rekaman terputus.',
    sub: 'Mencoba menyambung kembali...',
    aidHint: 'Petunjuk: sorotan samar menandai tempat sembunyi terdekat.',
  },
  // Tahap 4: Bersembunyi, Meter Napas, HP Berdering & MCB (Bagian 6.5, 6.6, 6.7, 7.8)
  hideUi: {
    controlsHint: '[Tahan Spasi] Tahan napas • [E] Keluar sembunyi',
    breathLabel: 'Napas',
    holdingLabel: 'Menahan napas...',
    gaspingLabel: 'Terengah-engah!',
    checkingWarn: 'Langkahnya berhenti tepat di dekat sini... Tahan napas (Spasi)!',
    survivedLine: 'Dia pergi... aku selamat.',
    gaspLine: 'Hah... napasku habis!',
    enterLines: {
      H1: 'Aku merayap masuk ke kolong kasur...',
      H2: 'Aku masuk ke dalam lemari. Pintunya agak berderit.',
      H3: 'Aku merunduk di belakang sofa.',
      H4: 'Aku sembunyi di kolong meja makan.',
      H5: 'Aku masuk ke balik tirai mandi.',
      H6: 'Sempit banget di bawah wastafel... susah bernapas.',
    },
  },
  phoneRingUi: {
    caller: 'Ren memanggil...',
    previewMsgs: ['ko', 'angkat'],
    btnSilence: '[R] Senyapkan',
    btnAnswer: '[T / Klik] Terima',
    silencedLine: 'Panggilan disenyapkan.',
    answeredSpeaker: 'Ren (speaker HP)',
    answeredLine: '"ko? kamu di mana?"',
    ignoredLine: 'HP terus berdering... Dia dengar!',
  },
  mcbUi: {
    promptLockedBeforeIntruder: 'E: periksa kotak MCB',
    beforeIntruderLine: 'Tutup kotaknya agak macet... Tunggu—suara apa itu dari arah kamar?',
    needHideFirstLine: 'Jangan ke dapur dulu—ada yang masuk! Aku harus sembunyi dulu!',
    needCheckWindowLine: 'Cek jendela luar dulu, listrik tetangga ikut mati atau cuma rumahku?',
    windowConfirmedLine: 'Lampu rumah sebelah masih nyala! Berarti cuma rumahku yang mati... Cek MCB di dapur.',
    promptCheckTied: 'E: periksa kotak MCB',
    tiedLine: 'Tutup MCB-nya ditali kenceng banget! Harus dipotong—ada gunting di meja kamarku.',
    needScissorsLine: 'Masih terikat kuat. Aku butuh gunting dari meja belajar di kamar.',
    promptOpenHold: 'Tahan E (2d): potong tali & buka MCB',
    promptFlip: 'E: balik tuas MCB ke ON',
    promptDone: 'MCB sudah menyala',
    openingProgress: 'Memotong tali & membuka MCB...',
    clueLine: 'Tali terpotong... Tuasnya turun! Ini bukan mati lampu. Ada yang menurunkannya.',
    restoredLine: 'Lampunya nyala!',
  },
  scissorsUi: {
    promptIdle: 'E: periksa gunting',
    idleLine: 'Gunting punyaku tergeletak di atas meja belajar.',
    promptTake: 'E: ambil gunting',
    takenLine: 'Dapet guntingnya! Sekarang balik ke dapur buat potong tali MCB.',
  },
  noiseBarLabel: 'SUARA',
  windowVaultUi: {
    promptOut: 'E: lompat keluar lewat jendela (berisik)',
    promptIn: 'E: lompat masuk ke kamar lewat jendela (berisik)',
    vaultOutLine: 'Aku lompat keluar lewat jendela—suaranya keras banget!',
    vaultInLine: 'Aku manjat masuk balik ke kamar lewat jendela!',
  },
  gateAlarmUi: {
    promptOpen: 'E: buka gerbang depan (kabur ke jalan)',
    promptClose: 'E: tutup gerbang depan',
    alarmLine: 'ALARM GERBANGNYA BUNYI?! Sial—aku ga bisa lari lebih cepat dari dia!',
    postCalmLine: 'Sudah sunyi. Mending tetap di dalam dulu daripada bikin ribut lagi.',
  },
  interactDistance: 2.0,
  speedNormal: 1.65,
  speedSlow: 1.05,
  rooms: {
    kamar: 'Kamar Iko',
    lorong: 'Lorong',
    dapur: 'Dapur',
    wc: 'WC',
    ruangKeluarga: 'Ruang Keluarga',
    halaman: 'Halaman Rumah',
  },
};

// Objek per ruangan (Bagian 5.4) & titik sembunyi (Bagian 5.3)
export const bab4HouseObjects = {
  // --- KAMAR IKO ---
  kamar_meja: {
    label: 'Meja belajar',
    prompt: 'E: periksa meja',
    text: 'Tadi aku taruh HP di sini.',
  },
  kamar_laci: {
    label: 'Laci meja',
    prompt: 'E: periksa laci',
    text: 'Kosong. Cuma kertas lama.',
  },
  kamar_foto: {
    label: 'Foto dinding',
    prompt: 'E: lihat foto',
    text: 'Foto aku dan Ren.',
  },
  kamar_gunting: {
    label: 'Gunting',
    prompt: 'E: periksa gunting',
    text: 'Gunting punyaku tergeletak di atas meja belajar.',
  },
  kamar_tas: {
    label: 'Tas sekolah',
    prompt: 'E: periksa tas',
    text: (flags) =>
      flags?.openedGift
        ? 'Gantungan kucingnya ikut bergoyang.'
        : 'Tas sekolahku tergeletak di dekat meja.',
  },
  kamar_pintu: {
    label: 'Pintu kamar',
    promptOpen: 'E: buka pintu',
    promptClose: 'E: tutup pintu',
    openText: 'Pintu kamar kubuka pelan.',
    closeText: 'Pintu kamar kututup lagi.',
  },
  kamar_jendela: {
    label: 'Jendela kamar',
    prompt: 'E: periksa jendela',
    text: 'Tirainya terbuka sedikit. Kaca sisi luar berembun.',
  },

  // --- LORONG ---
  lorong_saklar: {
    label: 'Saklar dinding',
    prompt: 'E: tekan saklar',
    text: 'Ga nyala. Pasti mati lampu sekampung.',
  },
  lorong_foto_keluarga: {
    label: 'Foto keluarga',
    prompt: 'E: lihat foto keluarga',
    text: 'Aku kecil. Ayah dan ibu.',
  },
  lorong_cermin: {
    label: 'Cermin kecil',
    prompt: 'E: lihat cermin',
    text: 'Aku liat pantulanku sendiri. Jantungku langsung loncat.',
  },
  lorong_rak_sepatu: {
    label: 'Rak sepatu',
    prompt: 'E: periksa rak sepatu',
    text: 'Sepatu rapi. Rapi banget.',
  },

  // --- DAPUR ---
  dapur_kulkas: {
    label: 'Kulkas',
    prompt: 'E: periksa kulkas',
    text: 'Berdengung pelan. Eh, ga ada dengungnya. Listrik padam.',
  },
  dapur_meja_makan: {
    label: 'Meja makan',
    prompt: 'E: periksa meja makan',
    text: 'Piring belum dicuci.',
  },
  dapur_mcb: {
    label: 'Kotak MCB',
    prompt: 'E: buka tutup MCB',
    text: 'Kotak MCB di dinding dekat kulkas. Tuasnya masih tertutup.',
  },
  dapur_lemari_kecil: {
    label: 'Lemari kecil',
    prompt: 'E: periksa lemari kecil',
    text: 'Isinya piring dan panci.',
  },

  // --- WC ---
  wc_pintu: {
    label: 'Pintu WC',
    promptOpen: 'E: buka pintu WC',
    promptClose: 'E: tutup pintu WC',
    openText: 'Pintu WC berderit pelan saat dibuka.',
    closeText: 'Pintu WC kututup.',
  },
  wc_cermin: {
    label: 'Cermin WC',
    prompt: 'E: lihat cermin',
    text: 'Gelap. Cuma bayangan.',
  },
  wc_tirai: {
    label: 'Tirai mandi',
    prompt: 'E: periksa tirai mandi',
    text: 'Basah.',
  },

  // --- RUANG KELUARGA ---
  rg_sofa: {
    label: 'Sofa',
    prompt: 'E: periksa sofa',
    text: 'Dingin.',
  },
  rg_tv: {
    label: 'TV',
    prompt: 'E: periksa TV',
    text: 'Mati.',
  },
  rg_pintu_depan: {
    label: 'Pintu depan',
    promptOpen: 'E: buka pintu depan (ke halaman)',
    promptClose: 'E: tutup pintu depan',
    openText: 'Pintu depan kubuka. Udara hujan langsung terasa.',
    closeText: 'Pintu depan kututup lagi.',
  },
  rg_jendela_depan: {
    label: 'Jendela depan',
    prompt: 'E: lihat jendela depan',
    text: 'Gelap. Lampu rumah sebelah masih nyala.',
    evidence: 'ev_listrik_sengaja',
  },
  yard_gerbang: {
    label: 'Gerbang depan',
    promptOpen: 'E: buka gerbang depan (kabur ke jalan)',
    promptClose: 'E: tutup gerbang depan',
    openText: 'ALARM GERBANGNYA BUNYI?! Sial—aku ga bisa lari lebih cepat dari dia!',
    closeText: 'Gerbang depan kututup lagi.',
  },

  // --- 6 TITIK SEMBUNYI (H1 - H6, Bagian 5.3) ---
  H1: {
    label: 'Kolong kasur',
    prompt: 'E: sembunyi di kolong kasur',
    text: 'Kolong kasur cukup muat kalau harus ngumpet... tapi dekat banget sama jendela.',
  },
  H2: {
    label: 'Lemari pakaian',
    prompt: 'E: sembunyi di dalam lemari',
    text: 'Lemari bajuku. Engselnya agak berderit kalau dibuka.',
  },
  H3: {
    label: 'Belakang sofa',
    prompt: 'E: sembunyi di belakang sofa',
    text: 'Di balik sofa cukup gelap dan sempit untuk bersembunyi.',
  },
  H4: {
    label: 'Kolong meja makan',
    prompt: 'E: sembunyi di kolong meja makan',
    text: 'Kolong meja makan di dapur. Dekat sama kotak MCB.',
  },
  H5: {
    label: 'Balik tirai mandi',
    prompt: 'E: sembunyi di balik tirai mandi',
    text: 'Di balik tirai mandi WC. Sempit, tapi tertutup.',
  },
  H6: {
    label: 'Lemari bawah wastafel',
    prompt: 'E: sembunyi di lemari wastafel',
    text: 'Lemari kecil di bawah wastafel. Sempit banget, bikin sesak.',
  },
};

// Bagian 7.1 — Perjalanan & sekolah 3D ringkas hari Jumat (Gerbang -> Lorong -> Kelas) + opsional panggilan berangkat (1bA)
export const bab4SchoolScenes = {
  departTimeskipWalk: 'Berangkat ke sekolah...',
  departTimeskipCall: 'Berangkat sekolah sambil teleponan sama Ren...',
  gate: {
    barText: 'Jumat pagi di Gerbang (07.15) • Klik Pintu Masuk Lorong untuk masuk ke sekolah',
    startText: 'Jumat pagi. Gerbang sekolah ramai seperti biasa, tapi kepalaku terasa agak berat.',
    callWalkSpeaker: 'Ren (Telepon)',
    callWalkLines: ['"belok kiri"', '"hati-hati"', '"udah sampe?"'],
    callWalkNextBtn: 'Lanjut',
    callWalkDoneBtn: 'Tutup telepon & masuk sekolah',
    pakAnto: {
      name: 'Pak Anto',
      lines: ['Pagi, Iko. Agak mendung ya hari Jumat ini. Langsung masuk kelas ya.'],
      afterText: 'Pak Anto kembali menyapa murid lain yang baru tiba.',
    },
    hotspots: {
      gerbang: 'Gerbang SMA Negeri 1. Rasanya hari ini bakal terasa panjang.',
      tiang: 'Kosong. Cuma tiang listrik di seberang jalan.',
      murid: 'Murid-murid berjalan masuk ke gedung sekolah.',
    },
  },
  hallway: {
    barText: 'Lorong Sekolah (07.25) • Klik Pintu Kelas untuk masuk ke ruang kelas',
    startText: 'Lorong pagi ini agak sepi. Sebentar lagi bel masuk.',
    dita: {
      name: 'Dita',
      greeting: 'Pagi, Ko! Yuk cepet masuk kelas, bentar lagi bel.',
      afterText: 'Dita sudah duluan jalan ke arah kelas.',
    },
    hotspots: {
      mading: 'Mading sekolah. Ada jadwal kegiatan hari Jumat.',
      jamDinding: 'Jam 07.25. Sebentar lagi bel masuk.',
      rakSepatu: 'Sepatu-sepatu sudah berjejer rapi di depan kelas.',
    },
  },
  classroom: {
    barText: 'Ruang Kelas (08.20) • Lihat sekitar atau klik Papan Tulis untuk lanjut ke jam istirahat',
    startText: 'Pelajaran hari Jumat terasa jalan pelan banget.',
    finishBtn: 'Bel Istirahat (10.15)',
    closingLine: 'Hari ini kerasa panjang.',
    papanChoiceLabel: 'Tunggu bel istirahat (10.15)',
    hotspots: {
      papanTulis: 'Kapur terus bergerak di papan tulis, tapi pikiranku malah melayang ke rumah.',
      jendelaKelas: 'Halaman sekolah dari lantai dua. Langit Jumat pagi agak mendung.',
      buRatna: 'Bu Ratna sedang menjelaskan materi di depan papan tulis.',
      raka: 'Raka ikut mencatat pelan di sebelahku.',
      bukuSoal: 'Buku soalku terbuka, tapi belum banyak yang kutulis.',
      laci: 'Laciku kosong hari ini.',
      tas: 'Tas sekolahku tergeletak di samping meja.',
    },
  },
};

// Bagian 7.6 & 7.7 — Notifikasi samar + Pilihan 6 + Telepon Mati Lampu (Pilihan 7)
export const bab4BlackoutChatAndCall = {
  faintHeader: 'Chatcat • Ren',
  faintMsgs: ['ko', 'lampu kamu mati ya', 'tenang'],
  phoneHint: 'Tekan H untuk cek HP (Ren mengirim pesan)',
  choice6Title: 'HP Iko • Pesan Masuk',
  choice6Desc: 'Layar HP menyala redup. Pesan Ren masih terbuka di bagian atas.',
  choice6Options: [
    { id: '6A', label: 'Telepon Ren', effects: { affection: 1, calledRenBlackout: true } },
    { id: '6B', label: '"aku cek sendiri" (lanjut tanpa telepon)', effects: {} },
  ],
  callConnecting: 'Menyambungkan ke Ren... (<1 detik)',
  callConnectedTitle: 'Telepon • Ren (tersambung)',
  callIntroLines: [
    'ko?',
    'kamu ga kenapa-kenapa?',
    'nyalain senter di hp dulu',
    'jangan keluar kamar dulu',
    'tunggu listrik nyala aja',
  ],
  choice7Options: [
    { id: '7A', label: '"aku mau cari saklarnya"', effects: {} },
    { id: '7B', label: '"oke, aku tunggu di sini"', effects: { affection: 1, waitedInRoom: true } },
    {
      id: '7C',
      label: '"ren, kamu di mana sekarang?"',
      effects: { suspicion: 1, confrontCount: 1, askedRenWhere: true, cracked: 1, evidence: 'ev_napas_lampu' },
    },
  ],
  reply7A: {
    linesBeforeSlip: ['MCB-nya di deket dapur', 'di atas lemari kecil'],
    slipBtnLabel: 'Pernah cerita?',
    slipQuery: 'Kata kunci: "letak MCB dapur"',
    slipResult: 'Tidak ditemukan percakapan tentang ini.',
    lineAfter: 'pelan-pelan ya',
    effects: { slip: 1, evidence: 'ev_slip_mcb' },
  },
  reply7B: {
    lines: ['bagus', 'aku di sini'],
    waitTriggerSec: 25,
    waitTimeoutLine: 'Tunggu... ada suara keras dari jendela kamar!',
  },
  reply7C: {
    lines: [
      'di rumah',
      'kenapa?',
      'ko, kamu kenapa',
      '(napas berat)',
      'aku abis lari tadi',
      'ahaahashaaash',
      'dari kamar mandi',
    ],
  },
  callCloseBtn: 'Tutup layar HP & lanjut jalan',
  disconnectLines: ['"ko—"', '"ada suara apa"'],
  disconnectSys: '(telepon terputus)',
};

// Bagian 7.9 — Objek petunjuk baru di kamar pada fase PASCA_GELAP
export const bab4PascaClues = {
  pasca_gerendel: {
    label: 'Gerendel jendela rusak',
    prompt: 'E: periksa gerendel jendela',
    text: 'Rusak. Gerendelnya dicongkel dari luar.',
    evidence: 'ev_gerendel_rusak',
  },
  pasca_kain: {
    label: 'Sobekan kain hitam',
    prompt: 'E: periksa sobekan kain di kusen',
    text: 'Ada sobekan kain hitam nyangkut di sini.',
    evidence: 'ev_kain_hitam',
  },
  pasca_gantungan: {
    label: 'Gantungan kucing di lantai',
    prompt: 'E: ambil gantungan kucing di lantai',
    text: 'Gantungan kucing kecil. Sama persis kayak punyaku.',
    evidence: 'ev_gantungan_kembar',
  },
  pasca_catatan: {
    label: 'Catatan di sela jendela',
    prompt: 'E: baca kertas di sela jendela',
    text: 'Aku harus lebih normal. Jangan sampai ketahuan.',
    evidence: 'ev_catatan_normal',
  },
  pascaObjective: 'Periksa jendela & lantai kamar untuk mencari petunjuk.',
  pascaWayAMcbHint: 'Listrik masih padam, tapi rumah sudah sunyi. Kamu bisa membalik tuas MCB di dapur kapan saja (tidak ada penyusup lagi).',
  renIncomingLine: 'HP-ku bergetar... ada pesan baru dari Ren di Chatcat.exe.',
  renIncomingObjective: 'HP bergetar! Buka Chatcat.exe (atau klik notifikasi Ren di kanan atas).',
  renIncomingHeader: 'Chatcat • Ren (Baru)',
  renIncomingPreview: 'aku di depan rumahmu',
  renIncomingHint: 'Klik atau tekan H untuk buka Chatcat.exe',
};

// Bagian 7.10 — Interaksi 3D langsung dengan Ren di luar rumah -> Bab 4 selesai!
export const bab4RenOutside = {
  label: 'Ren',
  prompt: 'E: bicara dengan Ren',
  objective8A: 'Ren menunggu di depan pintu. Buka pintu depan dan temui Ren.',
  objective8B: 'Ren menunggu di halaman depan. Buka pintu depan untuk menemuinya.',
  objective8C: 'Ren masih menunggu di luar rumah. Buka pintu depan untuk menemuinya.',
  speaker: 'Ren',
  lines: {
    '8A': ['"ko. kamu aman."', '"syukurlah... aku boleh masuk sebentar?"'],
    '8B': ['"aku tunggu di luar kok, ko."', '"yang penting kamu aman... aku boleh masuk sebentar?"'],
    '8C': ['"ko... aku beneran cuma khawatir sama kamu."', '"...aku boleh masuk sebentar?"'],
  },
  autoTransitionMsg: 'Bab 4 selesai • Melanjutkan ke Bab 5...',
  endingTitle: 'Bab 4 selesai.',
  endingSub: 'Progress Bab 4 tersimpan di menu Chapter.',
  nightWatchFlash: 'Ren ikut menonton.',
  closeBtn: 'Buka Chatcat',
};

// Bagian 8.2 — Arsip Rekaman di toolbar Camera.exe (foreshadowing Twist Tunneling)
export const bab4ArchiveData = {
  title: 'Arsip Rekaman • Camera.exe',
  buttonLabel: 'Arsip',
  ikoQuote: '"Kenapa banyak banget? Aku baru pakai Camera.exe sebulan."',
  evidenceId: 'ev_arsip',
  entries: [
    { name: 'REC_001', date: 'Agustus (sebelum game dimulai)', duration: '03:12', highlight: true },
    { name: 'REC_014', date: 'September', duration: '05:40' },
    { name: 'REC_062', date: 'Oktober', duration: '08:15' },
    { name: 'REC_129', date: 'November', duration: '11:04' },
    { name: 'REC_186', date: 'Rabu, 22:58', duration: '14:22' },
    { name: 'REC_187', date: 'Hari ini', duration: 'berjalan', live: true },
  ],
};

// Bagian 3.1 & 10 — Easter Egg Laptop di PASCA_GELAP (hanya aktif setelah listrik menyala / mcbRestored = true)
export const bab4LaptopEasterEgg = {
  label: 'Laptop Iko',
  promptDark: 'E: periksa laptop',
  promptLit: 'E: buka laptop (listrik menyala)',
  darkLine: 'Layar laptopku mati. Listrik masih padam.',
  preOpenLine: 'Laptopku. Mumpung listrik udah nyala.',
  windowTitle: 'Folder: C:\\Users\\Iko\\Pictures\\ren',
  folderMeta: '1.482 item • Foto tersimpan otomatis & candid jarak jauh',
  evidenceId: 'ev_obsesi_iko',
  ikoLines: [
    'Ini... aku yang nyimpan?',
    'Banyak banget.',
    'Kapan aku nyimpan sebanyak ini?',
  ],
  closeBtn: 'Tutup Laptop',
  photos: [
    { file: 'ren_gerbang_0912.jpg', tag: 'Gerbang sekolah • zoom 4x', scene: 'gate' },
    { file: 'ren_lorong_0918.jpg', tag: 'Lorong lantai 1 • dari belakang', scene: 'hall' },
    { file: 'ren_jalan_pulang_0924.jpg', tag: 'Jalan pulang • seberang warung', scene: 'street' },
    { file: 'ren_siluet_1003.jpg', tag: 'Siluet sore • di bawah tiang', scene: 'silhouette' },
    { file: 'ren_story_crop_1011.jpg', tag: 'Crop dari story teman sekelas', scene: 'crop' },
    { file: 'ren_kantin_1019.jpg', tag: 'Pojok kantin • diambil diam-diam', scene: 'canteen' },
    { file: 'ren_hujan_1028.jpg', tag: 'Tunggu hujan reda • luar pagar', scene: 'rain' },
    { file: 'ren_depan_pagar_1102.jpg', tag: 'Tampak belakang • malam hari', scene: 'night' },
  ],
};
