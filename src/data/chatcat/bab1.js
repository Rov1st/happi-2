// ========================================
// CHATCAT — PROLOG (Pap Diri) + BAB 1: "Biasa Aja"
// ========================================
// Tanpa emoji keyboard di chat — pakai sticker pixel kucing.
// "pap" khusus foto diri sendiri; selain itu disebut "foto".
// Gaya Ren: huruf kecil, bubble pendek, ketawa pakai "ahahahhashaha" / "ahashsahha".
// Iko kadang pakai "WKWKWK".

import { ren, sticker, sys, choice, when, wait, end } from '../../js/chatcat/script.js';

export const bab1 = {
  title: 'Bab 1: Biasa Aja',
  script: [
    // ---------- PROLOG: Buka ???.exe -> Pap Diri -> Kirim ke Chatcat ----------
    ren('eh pap dong'),
    sys('Untuk membuka fitur kamera, buka aplikasi ???.exe di desktop lalu masukkan kata kunci: camera — ambil pap diri sendiri dan kirim ke chat.'),
    wait('selfie'),
    ren('ahahahhashaha'),
    ren('muka mager bgt di kasur'),
    ren('tapi lucu sih'),
    sticker('cat_laugh'),

    // ---------- Masuk BAB 1: "Biasa Aja" ----------
    sys('— Bab 1: Biasa Aja —'),

    // ---------- Bagian 1: Pembuka & makan ----------
    ren('woy'),
    sticker('cat_wave'),
    ren('aku baru inget belum makan dari pagi ahahahhashaha'),
    choice([
      {
        label: 'ya makan dulu sana, gimana sih',
        effects: { affection: 1 },
        next: [ren('iya iya bawel'), ren('tapi makasih ya udah ngingetin'), ren('kamu tuh kalo soal makan paling ga pernah lupa')],
      },
      {
        label: 'hah serius? dari pagi? jam segini?',
        effects: { affection: 1 },
        next: [ren('sumpah lupa bgt'), ren('tadi mau makan tapi keburu ngapain gitu'), ren('apa ya, pokoknya lupa')],
      },
      {
        label: 'tuh kan, kalo ga aku ingetin kamu lupa terus',
        effects: { affection: 1 },
        next: [ren('hehe makanya aku butuh kamu'), ren('kalo ga ada kamu aku kelaperan kali ya')],
      },
    ]),
    ren('yaudah abis ini aku makan'),
    ren('kamu pasti udah makan kan, kamu mah makan ga pernah telat'),

    // ---------- Bagian 2: Lagi ngapain ----------
    ren('btw kamu lagi ngapain?'),
    choice([
      { label: 'rebahan di kasur, mager bgt', next: [ren('dih')] },
      {
        label: 'scroll tiktok dari tadi, ga kerasa udah sejam',
        next: [ren('sejam? bohong'), ren('pasti lebih'), ren('pasti sambil tiduran juga kan')],
      },
      { label: 'lagi mikirin tugas, tapi ga ngerjain', next: [ren('ya dikerjain lah'), ren('bukan dipikirin doang')] },
    ]),
    ren('kamu mah tiduran mulu'),
    choice([
      { label: 'ya emang, mager bgt', next: [ren('nah kan'), ren('ngaku juga')] },
      {
        label: 'kok tau aku lagi tiduran?',
        effects: { suspicion: 1, slip: 1 },
        next: [
          ren('tau lah'),
          ren('kan aku pasang kamera di kamar kamu'),
          sticker('cat_cry'),
          ren('bercanda anjir'),
          ren('ya orang kamu emang tiduran mulu'),
          choice([
            { label: 'WKWKWK gila kamu', next: [ren('hehe')] },
            {
              label: 'jangan bercanda gitu ah, serem',
              effects: { suspicion: 1 },
              next: [ren('yaelah santai'), ren('mana mungkin aku gitu'), ren('iya iya maaf, ga lagi')],
            },
          ]),
        ],
      },
      { label: 'bawel kamu', effects: { affection: 1 }, next: [ren('ahashsahha dih'), ren('bawel tapi sayang kan')] },
    ]),

    // ---------- Bagian 3: Tugas (Interaksi Camera.exe ambil foto laptop) ----------
    ren('eh btw'),
    ren('tugas kamu udah sampe mana?'),
    choice([
      { label: 'baru buka laptop doang' },
      { label: 'belum kesentuh sama sekali' },
      { label: 'banyak bgt tugasnya, males bgt' },
    ]),
    ren('nah kan'),
    ren('coba fotoin dong'),
    ren('aku mau cek tugas kamu'),
    choice([
      { label: 'oke bentar', effects: { affection: 1 }, next: [ren('nah gitu')] },
      {
        label: 'ogah, ntar kamu ngetawain',
        next: [ren('ngga janji sih'), sticker('cat_cry'), ren('tapi fotoin dong, siapa tau aku bisa bantu')],
      },
    ]),
    sys('Ren meminta melihat foto tugasmu. Buka Camera.exe dan klik laptop.'),
    wait('task_photo'),
    when(
      (s) => s.flags.showedTask,
      [
        ren('ahahahhashaha'),
        ren('INI TUGAS?'),
        ren('judul doang'),
        ren('17 tab pula'),
        ren('kamu tuh ngerjain tugas apa ngerjain algoritma tiktok'),
        choice([
          { label: 'ya gitu deh', next: [ren('ahashsahha jujur bgt')] },
          { label: 'jangan diliatin ih malu', effects: { affection: 1 }, next: [ren('ngga mau'), ren('lucu soalnya')] },
          {
            label: 'yaudah bantuin dong',
            effects: { affection: 1 },
            next: [ren('oke oke'), ren('kerjain dulu satu paragraf, nanti aku cek lagi')],
          },
        ]),
        ren('pokoknya jangan tiktok-an mulu'),
        ren('nanti aku liat lagi loh'),
      ],
      [ren('lama bgt'), ren('ketiduran ya?'), ren('yaudah deh, kapan-kapan aja')],
    ),

    // ---------- Bagian 4: Penutup ----------
    sticker('cat_sleepy'),
    ren('aku siap-siap dulu ya'),
    ren('besok aku chat lagi'),
    ren('oh iya'),
    ren('hari ini kamu belum bilang sayang loh'),
    choice([
      {
        label: 'sayang kamu',
        effects: { affection: 2 },
        next: [ren('aku juga sayang bgt sama kamu'), sticker('cat_love'), ren('mimpi indah ya, sampe besok')],
      },
      {
        label: 'iya iya sayang, puas?',
        effects: { affection: 1 },
        next: [ren('ahahahhashaha dipaksa ya'), ren('tapi aku tetep seneng'), ren('mimpi indah')],
      },
      {
        label: 'besok aja ya, udah ngantuk',
        effects: { affection: -1, suspicion: 1 },
        next: [ren('oh'), ren('oke'), ren('besok ya'), sticker('cat_stare'), ren('mimpi indah')],
      },
    ]),
    sys('Ren sudah offline. Buka Camera.exe — kamu bisa cek sekitar kamar atau klik kasur untuk tidur dan mengakhiri bab.'),
    end(),
  ],
};
