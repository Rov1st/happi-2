// ========================================
// MAKE YOUR ALBUM - DATA CONFIG
// ========================================
// Nanti tinggal ganti maxWrong & isi array photos sesuai fotomu.
// Taruh file foto di: public/assets/photos/
// Kalau `file` dikosongkan (''), akan tampil placeholder dummy untuk testing.

export const albumConfig = {
  maxWrong: 5,
  darkLines: [
    'Are you being serious?',
    'Why are you doing this?',
    'You said you remember everything...',
    "Fine. I'll remember it for you.",
  ],
  // Taruh gambar serem/glitch untuk Dark Sequence di: public/assets/dark/
  // Contoh: ['scary1.jpg', 'scary2.jpg']
  darkImages: [],
  photos: [
    {
      id: 'A-1',
      file: '',
      answer: 'yes',
      question: 'Do you remember this?',
      caption: '[Placeholder A-1] Caption kenangan pertama nanti di sini.',
      wrongText: 'Seriously...?',
    },
    {
      id: 'A-2',
      file: '',
      answer: 'yes',
      question: 'Do you remember this moment?',
      caption: '[Placeholder A-2] Caption kenangan kedua nanti di sini.',
      wrongText: 'You forgot this one?',
    },
    {
      id: 'A-3',
      file: '',
      answer: 'no',
      question: 'Was this real?',
      caption: '[Placeholder A-3] Contoh foto yang jawaban benarnya "no".',
      wrongText: 'Are you sure...?',
    },
    {
      id: 'A-4',
      file: '',
      answer: 'yes',
      question: 'Do you still keep this memory?',
      caption: '[Placeholder A-4] Caption kenangan keempat nanti di sini.',
      wrongText: 'I kept it for you...',
    },
    {
      id: 'A-5',
      file: '',
      answer: 'yes',
      question: 'Do you remember this?',
      caption: '[Placeholder A-5] Caption kenangan kelima nanti di sini.',
      wrongText: "Don't say you forgot...",
    },
  ],
};
