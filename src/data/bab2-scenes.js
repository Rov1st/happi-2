// ========================================
// BAB 2: "Agak Aneh" — Data Adegan Gerbang, Lorong, Kelas, Istirahat 2, Beres-beres, & Jalan Pulang
// ========================================

export const bab2Gate = {
  startText: 'Gerbang sekolah. Ulang tahun pun tetap harus sekolah.',
  hotspots: {
    gerbang: 'Pintu gerbang. Tinggal masuk.',
    tiang: 'Tiang listrik di seberang jalan. Biasa aja.',
    murid: 'Semua kelihatan ngantuk. Sama kayak aku.',
    pintuLorong: 'Masuk ke lorong menuju kelas.',
  },
  pakAnto: {
    name: 'Pak Anto',
    lines: [
      'pagi, ko.',
      'tadi ada yang duduk lama di seberang. katanya nungguin temen.',
    ],
    choices: [
      {
        label: 'siapa pak?',
        effects: { suspicion: 1, askedSatpam: true, askedNpcCount: 1 },
        reply: 'ga tau, pake jaket item. udah pergi pas bapak nengok.',
      },
      {
        label: 'paling ojol',
        effects: {},
        reply: 'mungkin. tapi dia ga bawa motor.',
      },
      {
        label: 'oh iya pak',
        effects: {},
        reply: 'hati-hati aja.',
      },
    ],
    afterText: 'Pak Anto lagi merapikan buku tamu di pos satpam.',
  },
};

export const bab2Hallway = {
  hotspots: {
    mading: 'Jadwal piket. Namaku hari Kamis. Males.',
    jamDinding: '06.52. Dua puluh menit lagi bel.',
    rakSepatu: 'Sepatu rapi semua. Punyaku paling kusut.',
    pintuKelas: 'Pintu kelas. Masuk dulu deh.',
  },
  dita: {
    name: 'Dita',
    greeting: 'HBD, ko! sweet sixteen nih.',
    choices: [
      { label: 'makasih dit', effects: { affection: 1 }, reply: 'sama-sama. awas ya, ntar ditraktir.' },
      { label: 'jangan keras-keras, malu', effects: {}, reply: 'ya ampun, biasa aja.' },
      { label: 'sweet sixteen apaan, sama aja', effects: {}, reply: 'dasar. tetep ucapin ya.' },
    ],
    afterIko: 'Baru jam segini udah capek.',
    afterText: 'Dita udah duluan jalan ke arah kelas.',
  },
};

export const bab2Classroom = {
  kelasMasuk: {
    enterText: 'Kok pada ngumpul di jendela?',
    kerumunan: [
      { speaker: 'Murid A', text: 'itu orang masih di situ ga sih?' },
      { speaker: 'Murid B', text: 'udah ga ada, barusan jalan.' },
      { speaker: 'Murid C', text: 'dari tadi ngeliatin gedung kita terus.' },
    ],
    bangkuIko: 'Bangkuku. Deket jendela. Enak buat ngelamun.',
    jendelaDefault: 'Halaman sampai gerbang. Tiang di seberang.',
    jendelaOverheard: 'Tiang itu lagi. Kosong sekarang.',
    papanTulis: 'Masih bersih. Belum ada pelajaran.',
  },

  raka: {
    name: 'Raka',
    intro: [
      'ko, sini deh.',
      'tadi pagi ada cowok di gerbang. jaket hitam.',
      'dia nanyain nama lengkap kamu.',
      'terus nanya kamu duduk di mana.',
    ],
    choices: [
      {
        label: 'kamu jawab apa?',
        effects: { suspicion: 1, askedNpcCount: 1 },
        reply: 'aku bilang ga tau. aneh aja, abis itu dia langsung pergi.',
      },
      {
        label: 'namanya siapa?',
        effects: { suspicion: 1, askedNpcCount: 1, heardCap: true },
        reply: 'ga sempet nanya. mukanya ketutup topi.',
      },
      {
        label: 'paling salah orang',
        effects: {},
        reply: 'bisa jadi. tapi dia nyebut nama kamu bener.',
      },
    ],
    outro: [
      'pokoknya aku ga kasih tau apa-apa.',
      'hati-hati aja ya.',
    ],
    afterText: 'Raka lagi nyatet di bukunya.',
  },

  absen: {
    teacher: 'Bu Ratna',
    intro: 'Selamat pagi. Hari ini ada yang ulang tahun ya? Iko.\n(Satu kelas menyanyi singkat, ramai.)',
    choices: [
      { label: 'makasih bu', effects: { affection: 1 }, reply: 'Sama-sama. Tetap rajin ya.' },
      { label: 'bu, jangan diumumin dong', effects: {}, reply: 'Sudah terlambat. Ayo duduk.' },
    ],
    ikoShy: 'Malu. Pengen ngilang.',
    hpRule: 'HP masuk tas semua. Ketahuan dibuka, Ibu kumpulkan.',
    ikoHp: 'HP masuk tas. Biar aman.',
  },

  quiz: {
    teacher: 'Bu Ratna',
    intro: 'Anak-anak, kerjakan lima soal pemanasan pagi ini dulu sebelum istirahat ya.',
    questions: [
      { q: 'Soal 1/5: 12 × 3 = ?', options: ['36', '32', '38'], answer: '36' },
      { q: 'Soal 2/5: Ibu kota Jawa Barat?', options: ['Bandung', 'Bogor', 'Cirebon'], answer: 'Bandung' },
      { q: 'Soal 3/5: Antonim "rajin" adalah ...', options: ['malas', 'giat', 'tekun'], answer: 'malas' },
      { q: 'Soal 4/5: Indonesia merdeka tahun?', options: ['1945', '1955', '1935'], answer: '1945' },
      { q: 'Soal 5/5: √81 = ?', options: ['9', '8', '7'], answer: '9' },
    ],
    vibrateNote: 'HP-ku getar. Pasti Ren. Tapi ga boleh dibuka.',
    outro: 'Antonim rajin... ya aku. Aduh.\nTugas begini aja males banget.',
  },

  mbg: {
    menu: 'Menu MBG hari ini: nasi putih, ayam suwir, tahu, sayur bening, dan jeruk.',
    ikoLine: 'Makan dulu. Ini satu-satunya hal yang pasti kuingat.',
  },

  lesson2: {
    teacher: 'Bu Ratna',
    question: 'Coba Iko, sebelum istirahat kedua: tanggal 17 Agustus diperingati sebagai hari apa?',
    options: ['Hari Kemerdekaan RI', 'Hari Pendidikan', 'Hari Sumpah Pemuda'],
    reply: 'Bagus, masih fokus ternyata. Silakan lanjut catat rangkuman di papan tulis.',
  },

  break2: {
    prompt: 'Jam 12.15 — Bel istirahat kedua berbunyi. Bu Ratna keluar kelas. Mau ngapain dulu?',
    hangout: {
      speaker: 'Raka & Dita',
      text: 'Dita: "HBD ya Ko! Sweet 16 nih, makan-makan dong!"\nRaka: "Iya nih, traktir es teh kantin kek. Eh tapi beneran deh, cowok jaket hitam tadi pagi itu lumayan lama berdiri deket tiang seberang gerbang."',
      choices: [
        { label: 'WKWKWK nanti ya traktirannya, makasih kalian', reply: 'Dita: "Siap ditagih ya!"' },
        { label: 'serius lama berdiri di situ?', effects: { suspicion: 1, askedNpcCount: 1 }, reply: 'Raka: "Iya, pas aku masuk gerbang dia masih ngeliatin ke arah gedung kita."' },
      ],
    },
    canteen: {
      speaker: 'Kantin Sekolah',
      text: 'Kantin rame banget jam 12 gini. Ibu kantin: "Mau jajan apa neng?"',
      items: [
        { label: 'Es Teh Manis (Rp 3.000)', reply: 'Seger banget es teh kantin. Sambil duduk sebentar bareng Dita sebelum bel masuk.' },
        { label: 'Cilok Bumbu Kacang (Rp 5.000)', reply: 'Cilok panas-panas emang ga pernah salah. Lumayan ganjel perut sampai pulang.' },
        { label: 'Mie Ayam Bakso (Rp 12.000)', reply: 'Kenyang banget habis makan mie ayam. Udah hampir jam 1, balik ke kelas yuk.' },
      ],
    },
  },

  exploration: {
    minHotspotsForBreak2: 3,
    bukuSoal: [
      'Buku soal. Halaman terakhir bekas tugas tadi.',
      'Di pinggir halaman ada tulisan tangan kecil: "fokus dong. jangan liatin jendela terus." — Ini bukan tulisanku. Mirip tulisan Ren? Kapan dia nulis ini, kan beda sekolah...',
      'Tintanya baru.',
    ],
    gift: {
      card: 'selamat ulang tahun, iko.\naku tau kamu males buka ini. buka aja ya.\n- r',
      ikoLine: 'Ren naruh ini di laci mejaku? Ren kan ga sekolah di sini. Siapa yang masukin?',
      choices: [
        {
          label: 'buka sekarang',
          open: true,
          effects: { affection: 1 },
          reply: 'Isinya gantungan kunci kucing kecil dan kertas: "biar kamu inget aku pas di sekolah." — Lucu sih... tapi tetap aneh.',
        },
        {
          label: 'nanti aja di rumah',
          open: false,
          effects: {},
          reply: 'Kumasukin ke dalam tas dulu deh.',
        },
      ],
      afterOpen: 'Kotak kadonya udah kosong. Gantungan kucingnya udah kupasang di tas.',
      afterClosed: 'Kado dari laci tadi udah kumasukin ke tas.',
    },
    buRatna: {
      name: 'Bu Ratna',
      lines: [
        'Iko, tadi ada yang titip salam di depan pagar.',
        'Katanya selamat ulang tahun.',
        'Orangnya ga mau masuk, nunggu di luar.',
      ],
      choices: [
        {
          label: 'siapa bu?',
          effects: { suspicion: 1, askedNpcCount: 1 },
          reply: 'Ibu ga sempat tanya namanya. Sudah pergi.',
        },
        {
          label: 'oh iya, makasih bu',
          effects: {},
          reply: 'Ya sudah, lanjut belajar.',
        },
      ],
      afterText: 'Bu Ratna sedang menulis materi di papan tulis.',
    },
    dita: 'ko, itu tiang yang tadi dibilang Raka kan?',
    giftAsk: {
      ditaPrompt: 'Tanya soal kado di laci',
      ditaReply: 'kado? ga ada yang titip ke aku.',
      rakaPrompt: 'Tanya soal kado di laci',
      rakaReply: 'ga ada juga. emang kenapa?',
    },
    papanTulis: 'Papan tulis penuh rangkuman materi siang ini. Udah kucatat sebagian.',
    jendelaDefault: 'Lapangan upacara, gedung seberang, sampai gerbang sekolah kelihatan jelas dari sini.',
    jendelaEerie: 'Gerbang sekolah dan tiang di seberang jalan... Ada yang pernah berdiri di situ?',
  },

  packUp: {
    hintBooks: 'Bel pulang berbunyi • Klik Buku Soal di meja untuk dibereskan ke tas',
    booksDone: 'Buku dan alat tulis udah kumasukin semua.',
    hintBag: 'Sekarang klik Tas Sekolah di samping mejamu untuk diambil',
    bagDone: 'Tas udah kugendong. Tinggal buka pintu kelas buat pulang.',
    hintDoor: 'Klik Pintu Kelas di depanmu untuk keluar dan pulang sekolah',
    doorOpen: 'Pintu kelas kubuka. Akhirnya pulang juga.',
  },
};

export const bab2WalkHome = {
  checkpoints: [
    { at: 0.0, label: 'Gerbang Sekolah & Jalan Raya' },
    { at: 0.24, label: 'Kompleks Perumahan' },
    { at: 0.48, label: 'Gang Perumahan' },
    { at: 0.73, label: 'Warung Bu Sari' },
    { at: 0.86, label: 'Halaman Depan Rumah' },
  ],
  lookBackLines: [
    'Kosong.',
    'Perasaanku aja.',
    'Kok aku ngerasa diikutin?',
  ],
  warungPrompt: 'Ada pesan baru dari Ren di Chatcat.exe.',
  warungBuy: {
    speaker: 'Bu Sari (Warung)',
    greeting: 'Eh Iko, baru pulang sekolah? Mau beli es apa neng?',
    options: [
      { label: 'Es Teh Manis (Rp 3.000)', reply: 'Makasih Bu Sari! Seger banget siang-siang minum es teh. Ren tadi minta dibeliin tapi orangnya aja ga di sini.' },
      { label: 'Es Jeruk Peras (Rp 4.000)', reply: 'Makasih Bu Sari! Asem seger banget. Lumayan nemenin jalan sampai rumah.' },
      { label: 'Es Coklat Dingin (Rp 5.000)', reply: 'Makasih Bu Sari! Manis dingin, pas banget buat ulang tahun.' },
    ],
  },
  homeText: 'Sampai di rumah. Pintunya langsung kututup dan kukunci.',
};
