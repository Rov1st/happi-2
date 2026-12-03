// ========================================
// CAMERA.EXE — kondisi kamar & teks hotspot per bab
// ========================================

export const cameraChapters = {
  1: {
    title: 'Bab 1: Biasa Aja',
    curtainSway: (f) => (f.suspicion >= 2 ? 0.09 : 0.035),
    lampFlicker: (f) => f.suspicion >= 2,
    photoHint: 'Ren minta foto tugas • Cari laptop di meja belajar, lalu klik buat ambil foto',
    photoSent: 'Foto tugas terkirim ke Ren • Balik ke Chatcat',
    photoText: 'Judulnya doang yang jadi. Tab-nya 17.',
    sleepHint: 'Ren sudah offline • Klik Kasur kalau mau tidur & akhiri Bab 1',
    morningHint: 'Sudah pagi • Klik Tirai di jendela untuk membuka gorden',
    curtainOpenedText: 'Gorden kubuka. Cahaya pagi langsung masuk memenuhi kamar.',
    curtainClosedText: 'Gorden kututup lagi sedikit. Silau juga ternyata.',
    hotspots: {
      window: (f) =>
        f.slip >= 1 ? 'Kamera? Ren cuma bercanda... kan?' : 'Jendelanya tertutup. Tirainya bergoyang sedikit... padahal AC mati.',
      curtain: 'Tirainya rapi. Aku ga inget buka jendela hari ini.',
      laptop: (f) => (f.showedTask ? 'Ren udah lihat. Tab-nya masih 17.' : 'Laptopku. Chatcat masih kebuka.'),
      phone: 'Feed-nya ga ada habisnya. Cuma mau liat sebentar, tau-tau sejam.',
      desk: 'Berantakan lagi. Besok aja rapihinnya.',
      bed: 'Posisi paling nyaman sedunia.',
      drawer: 'Terkunci seperti biasa.',
      door: 'Terkunci dari dalam.',
      photo: (f) => (f.affection >= 5 ? 'Foto aku dan Ren. Dia suka sekali foto ini.' : 'Foto aku dan Ren.'),
    },
    morningHotspots: {
      window: (f, open) =>
        open
          ? f.slip >= 1
            ? 'Kalau terang gini kelihatan biasa aja dari luar... beneran cuma bercanda kan?'
            : 'Langit pagi cerah banget di luar. Udara kamar jadi terasa lebih lega.'
          : 'Cahaya pagi nembus tipis dari sela gorden.',
      laptop: (f) => (f.showedTask ? 'Masih kebuka dari semalam. Untung udah tidur duluan.' : 'Layar laptopku udah mode sleep.'),
      phone: 'Belum ada chat baru pagi ini.',
      desk: 'Kelihatan makin berantakan kalau kena sinar matahari.',
      bed: 'Baru bangun, tapi rasanya masih pengen rebahan lagi.',
      drawer: 'Masih terkunci rapi.',
      door: 'Pintu kamar masih terkunci dari semalam.',
      photo: 'Foto aku dan Ren kena sinar pagi.',
    },
  },

  2: {
    title: 'Bab 2: Agak Aneh',
    curtainSlightlyOpen: true,
    fogOnGlass: true,
    movedMug: true,
    curtainSway: (f) => (f.slip >= 2 ? 0.1 : 0.045),
    lampFlicker: (f) => f.slip >= 2 || f.confrontCount >= 1,
    vignetteStrength: (f) => (f.suspicion >= 4 ? 0.85 : 0.62),
    keychainHint: 'Ren minta lihat gantungan kunci • Klik Tas Sekolah di dekat meja belajar',
    keychainSent: 'Foto gantungan kunci terkirim ke Ren • Balik ke Chatcat',
    keychainText: 'Gantungan dari Ren. Lucu, sih.',
    morningLeaveHint: 'Ketuk Pintu Kamar untuk berangkat sekolah',
    sleepHint: 'Klik Kasur kalau mau mengakhiri Bab 2 & simpan progres',
    morningHint: 'Sudah pagi • Klik Tirai untuk membuka gorden atau cek Chatcat',
    curtainOpenedText: 'Gorden kubuka. Cahaya pagi ulang tahunku masuk ke kamar.',
    curtainClosedText: 'Gorden kurapatkan lagi.',
    // Teks hotspot pagi Bab 2 (saat baru bangun / mau berangkat)
    morningHotspots: {
      bed: 'Posisi paling nyaman sedunia. Ulang tahun juga tetap mager.',
      phone: 'Notif Ren paling atas. Feed lainnya belum kubuka.',
      desk: 'Berantakan. Nanti aja.',
      laptop: 'Tugas belum kesentuh. Besok aja.',
      window: (_f, open) => (open ? 'Langit pagi cerah di luar.' : 'Tertutup. Cahaya pagi dari sela tirai.'),
      curtain: 'Rapi. Aku ga ingat membukanya semalam.',
      drawer: 'Terkunci seperti biasa.',
      photo: 'Foto aku dan Ren.',
      bag: 'Tasku udah siap dibawa ke sekolah.',
      door: 'Waktunya ke sekolah. Sayangnya.',
    },
    // Teks hotspot rekaman malam Bab 2
    hotspots: {
      window: (f) => {
        if (f.sawGlitchFrame) return 'Ada kabut tipis di kaca luar... Aku pernah lihat kamar ini dari luar. Entah kapan.';
        if (f.suspicion >= 4) return 'Kabut napas itu... bukan dari dalam.';
        return 'Ada kabut tipis di kacanya. Di sisi luar.';
      },
      curtain: 'Terbuka sedikit. Tadi tertutup, kan?',
      desk: 'Mug-nya bergeser. Aku ga nyentuh.',
      laptop: 'Tab-nya masih banyak. Tugas belum kesentuh.',
      phone: (f) =>
        f.contradiction >= 2
          ? 'Chat Ren tadi... ada yang janggal. Dua ucapannya ga cocok.'
          : 'Chat Ren yang tadi malem masih kebuka.',
      bed: 'Posisi paling nyaman sedunia. Tapi malam ini ga bisa tidur.',
      drawer: 'Terkunci seperti biasa.',
      photo: (f) =>
        f.askedHelp >= 1
          ? 'Foto aku dan Ren. Sekarang rasanya dia benar-benar jagain aku.'
          : 'Foto aku dan Ren. Dia selalu tau aku taruh di sini.',
      bag: (f) =>
        f.openedGift
          ? 'Gantungan kucing dari Ren.'
          : f.giftFound
            ? 'Tasku. Kado itu masih di dalam.'
            : 'Tas sekolahku tergeletak di dekat meja.',
      door: (f) => (f.lookedBackCount >= 2 ? 'Aku yakin tadi ada yang ikut sampai depan.' : 'Terkunci dari dalam.'),
    },
  },

  3: {
    title: 'Bab 3: Mulai Ketahuan',
    curtainWideOpen: false,
    fingerprintsOnWindow: true,
    openDrawer: true,
    stickyNoteVisible: true,
    curtainSway: (f) => (f.cracked >= 1 ? 0.11 : 0.055),
    lampFlicker: (f) => f.cracked >= 1,
    vignetteStrength: () => 0.3,
    morningLeaveHint: 'Ketuk Pintu Kamar untuk berangkat sekolah',
    sleepHint: 'Klik Kasur untuk tidur & akhiri Bab 3 (atau cek Tirai/Jendela dulu jika penasaran)',
    morningHint: 'Hari Rabu pagi • Cek Chatcat.exe atau ketuk Tirai untuk membuka gorden',
    curtainOpenedText: 'Gorden kubuka. Pagi hari Rabu yang lumayan cerah.',
    curtainClosedText: 'Gorden kututup lagi.',
    morningHotspots: {
      bed: 'Masih hangat. Pengen balik tidur.',
      phone: 'Notif Ren paling atas.',
      desk: 'Masih berantakan. Tugasku belum disentuh.',
      laptop: 'Tab-nya masih banyak.',
      window: 'Tertutup. Gerendelnya terkunci.',
      curtain: 'Rapi.',
      drawer: 'Terkunci.',
      photo: 'Foto aku dan Ren.',
      bag: (f) => (f.openedGift ? 'Gantungan kucing dari Ren.' : 'Tasku.'),
      door: 'Waktunya sekolah.',
    },
    hotspots: {
      window: 'Gerendelnya longgar. Ada bekas jari di bingkai luar.',
      curtain: 'Tirainya tertutup rapat. Tapi rasanya ada sesuatu di luar.',
      drawer: 'Terbuka sedikit. Urutan isinya berubah.',
      stickyNote: (f) =>
        f.noticedHandwriting && (f.confrontCount || 0) >= 1
          ? 'Jangan lupa kunci jendela. Tulisan siapa ini? Aku tidak ingat menempelnya. Tulisannya sama dengan di buku soal dan di surat. Dan sama seperti tulisan Ren.'
          : 'Jangan lupa kunci jendela. Tulisan siapa ini? Aku tidak ingat menempelnya.',
      desk: 'Mug-nya kembali ke tempat semula. Tapi bukan aku yang memindahkan.',
      laptop: 'Tab-nya masih banyak. Tugas belum kesentuh.',
      phone: (f) =>
        f.nightWatch
          ? 'Ren bilang dia di sini. Aku jadi tenang, tapi juga ngerasa diawasi.'
          : 'Chat Ren masih terbuka. Dia masih online.',
      bed: 'Klik Kasur kalau sudah siap tidur dan mengakhiri Bab 3.',
      photo: (f) =>
        (f.slip || 0) >= 4
          ? 'Ren tahu terlalu banyak. Aku mulai hitung.'
          : 'Foto aku dan Ren. Rasanya bingkainya sedikit bergeser.',
      door: 'Terkunci dari dalam. Aku yakin.',
      bag: (f) => (f.keptNote ? 'Surat itu masih di dalam tas.' : 'Tas sekolahku di dekat meja.'),
    },
  },

  4: {
    title: 'Bab 4: Retak',
    curtainSlightlyOpen: true,
    fogOnGlass: true,
    curtainSway: () => 0.08,
    lampFlicker: () => true,
    vignetteStrength: () => 0.35,
    roomFov: 55, // Zoom ~1.1x agar kamar terasa lebih sempit (Bagian 7.5 & 8.1)
    morningLeaveHint: 'Ketuk Pintu Kamar untuk berangkat sekolah',
    morningHint: 'Hari Jumat pagi • Cek Chatcat.exe atau ketuk Tirai untuk membuka gorden',
    preBlackoutHint: 'Periksa sekeliling kamar sebelum tidur...',
    curtainOpenedText: 'Gorden kubuka. Cahaya pagi hari Jumat masuk ke kamar.',
    curtainClosedText: 'Gorden kututup lagi.',
    morningHotspots: {
      bed: 'Rumah sepi. Ayah dan Ibu masih dinas sampai Minggu.',
      phone: 'Notif Ren paling atas di layar HP.',
      desk: 'Masih berantakan seperti biasa.',
      laptop: 'Masih mode sleep di meja.',
      window: (_f, open) => (open ? 'Pagi hari Jumat yang agak mendung.' : 'Tertutup. Gerendelnya masih kukunci.'),
      curtain: 'Rapi.',
      drawer: 'Terkunci.',
      photo: 'Foto aku dan Ren.',
      bag: (f) => (f.openedGift ? 'Gantungan kucing dari Ren masih tergantung di tas.' : 'Tas sekolahku.'),
      door: 'Waktunya berangkat sekolah.',
    },
    hotspots: {
      window: 'Gerendelnya masih kukunci. Kacanya berembun lagi dari luar.',
      curtain: 'Terbuka sedikit. Aku ga ngebukanya.',
      desk: 'HP-ku tergeletak di sini.',
      laptop: 'Layarnya redup. Baterai tinggal 40%.',
      drawer: 'Terkunci.',
      photo: 'Foto aku dan Ren. Rasanya matanya mengikutiku.',
      door: 'Terkunci dari dalam.',
      phone: 'HP-ku tergeletak di meja. Baterai tinggal 62%.',
      bed: 'Rasanya susah tenang kalau sendirian di rumah malam ini.',
      bag: (f) => (f.openedGift ? 'Gantungan kucing dari Ren masih di tasku.' : 'Tasku tergeletak di dekat meja.'),
      stickyNote: "Ada kertas terselip di sela jendela: 'Aku harus lebih normal. Jangan sampai ketahuan.'",
    },
  },
};
