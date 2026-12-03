// ========================================
// CHATCAT — BAB 5: "Pilihan"
// ========================================
// Jam 22.15, langsung melanjutkan setelah Bab 4.
// Inti percabangan & adegan utama Bab 5 berjalan di Camera.exe (menu pilihan Band A/B/C).

import { sys, setPhase, setTime, wait } from '../../js/chatcat/script.js';

export const bab5 = {
  title: 'Bab 5: Pilihan',
  script: [
    setPhase('REN_DI_AMBANG_PINTU'),
    setTime('22.15', 'night'),
    sys('— Bab 5: Pilihan • 22.15 —'),
    sys('Ren ada di ambang pintu. Buka Camera.exe.'),
    wait('bab5_main'),
  ],
};
