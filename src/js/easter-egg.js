import { openSaveLoad } from './apps/save-load.js';
import {
  DEFAULT_STORY,
  loadStory,
  saveStory,
  resetStory,
  unlockCamera,
} from './story.js';
import { openWindow, closeWindow } from './window-manager.js';
import { chatcatApp } from './apps/chatcat.js';
import { secretApp } from './apps/secret.js';
import { compile } from './chatcat/script.js';
import { chatChapters } from '../data/chatcat/index.js';
import { computeEndingBand } from '../data/bab5-scenes.js';
import { openEndingGallery } from './apps/ending-gallery.js';
import { saveChapterCheckpoint } from './save-system.js';

const EGGS = {};

let timer;

function flash(input, text, cls) {
  clearTimeout(timer);
  input.value = '';
  input.placeholder = text;
  input.classList.add(cls);
  input.blur();
  timer = setTimeout(() => {
    input.classList.remove(cls);
    input.placeholder = 'Search the OS...';
  }, 1600);
}

// Debug helper: jump straight to Bab 2 or a specific Bab 2 phase
function jumpBab2Phase(targetPhase) {
  unlockCamera();
  const script = compile(chatChapters[2].script);
  const prev = loadStory();
  const s = {
    ...DEFAULT_STORY(),
    chapter: 2,
    phase: targetPhase,
    flags: { ...DEFAULT_STORY().flags, ...prev.flags },
    log: [],
    unread: true,
    done: false,
    slept: false,
  };

  const findPhasePtr = (ph) => script.findIndex((n) => n.type === 'phase' && n.phase === ph);

  if (targetPhase === 'PAGI_RUMAH') {
    s.ptr = 0;
    s.timeLabel = '06.12';
    s.timeOfDay = 'morning';
  } else if (targetPhase === 'PAGI_BERANGKAT') {
    const idx = script.findIndex((n) => n.type === 'wait' && n.what === 'school_break');
    s.ptr = idx >= 0 ? idx : 0;
    s.waiting = 'school_break';
    s.unread = false;
    s.timeLabel = '06.18';
    s.timeOfDay = 'morning';
  } else if (targetPhase === 'SEKOLAH_TIBA') {
    const idx = script.findIndex((n) => n.type === 'wait' && n.what === 'school_break');
    s.ptr = idx >= 0 ? idx : 0;
    s.waiting = 'school_break';
    s.unread = false;
    s.timeLabel = '06.45';
    s.timeOfDay = 'morning';
  } else if (targetPhase === 'SEKOLAH_LORONG') {
    const idx = script.findIndex((n) => n.type === 'wait' && n.what === 'school_break');
    s.ptr = idx >= 0 ? idx : 0;
    s.waiting = 'school_break';
    s.unread = false;
    s.timeLabel = '06.52';
    s.timeOfDay = 'morning';
  } else if (targetPhase === 'KELAS_MASUK') {
    const idx = script.findIndex((n) => n.type === 'wait' && n.what === 'school_break');
    s.ptr = idx >= 0 ? idx : 0;
    s.waiting = 'school_break';
    s.unread = false;
    s.school.talkedDitaLorong = true;
    s.timeLabel = '07.00';
    s.timeOfDay = 'morning';
  } else if (targetPhase === 'RAKA_CERITA') {
    const idx = script.findIndex((n) => n.type === 'wait' && n.what === 'school_break');
    s.ptr = idx >= 0 ? idx : 0;
    s.waiting = 'school_break';
    s.unread = false;
    s.school.talkedDitaLorong = true;
    s.timeLabel = '07.05';
    s.timeOfDay = 'morning';
  } else if (targetPhase === 'SEKOLAH_PAGI') {
    const idx = script.findIndex((n) => n.type === 'wait' && n.what === 'school_break');
    s.ptr = idx >= 0 ? idx : 0;
    s.waiting = 'school_break';
    s.unread = false;
    s.school.talkedDitaLorong = true;
    s.school.talkedRaka = true;
    s.timeLabel = '07.15';
    s.timeOfDay = 'morning';
  } else if (targetPhase === 'ISTIRAHAT_MBG') {
    const idx = script.findIndex((n) => n.type === 'wait' && n.what === 'school_break');
    s.ptr = idx >= 0 ? idx : 0;
    s.waiting = 'school_break';
    s.unread = false;
    s.school.talkedRaka = true;
    s.school.quizStep = 3;
    s.timeLabel = '10.00';
    s.timeOfDay = 'morning';
  } else if (targetPhase === 'ISTIRAHAT_CHAT') {
    s.ptr = Math.max(0, findPhasePtr('ISTIRAHAT_CHAT'));
    s.school.talkedRaka = true;
    s.school.quizStep = 3;
    s.school.ateMBG = true;
    s.timeOfDay = 'morning';
  } else if (targetPhase === 'SEKOLAH_EKSPLORASI') {
    const idx = script.findIndex((n) => n.type === 'wait' && n.what === 'warung_chat');
    s.ptr = idx >= 0 ? idx : 0;
    s.waiting = 'warung_chat';
    s.unread = false;
    s.school.talkedRaka = true;
    s.school.quizStep = 5;
    s.school.ateMBG = true;
    s.timeLabel = '10.35';
    s.timeOfDay = 'morning';
  } else if (targetPhase === 'ISTIRAHAT_2') {
    const idx = script.findIndex((n) => n.type === 'wait' && n.what === 'warung_chat');
    s.ptr = idx >= 0 ? idx : 0;
    s.waiting = 'warung_chat';
    s.unread = false;
    s.school.talkedRaka = true;
    s.school.quizStep = 5;
    s.school.ateMBG = true;
    s.school.exploredSet = ['bukuSoal', 'laci', 'buRatna'];
    s.timeLabel = '12.15';
    s.timeOfDay = 'morning';
  } else if (targetPhase === 'KANTIN') {
    const idx = script.findIndex((n) => n.type === 'wait' && n.what === 'warung_chat');
    s.ptr = idx >= 0 ? idx : 0;
    s.waiting = 'warung_chat';
    s.unread = false;
    s.school.talkedRaka = true;
    s.school.quizStep = 5;
    s.school.ateMBG = true;
    s.school.exploredSet = ['bukuSoal', 'laci', 'buRatna'];
    s.timeLabel = '12.20';
    s.timeOfDay = 'morning';
  } else if (targetPhase === 'PULANG_PACK') {
    const idx = script.findIndex((n) => n.type === 'wait' && n.what === 'warung_chat');
    s.ptr = idx >= 0 ? idx : 0;
    s.waiting = 'warung_chat';
    s.unread = false;
    s.school.talkedRaka = true;
    s.school.quizStep = 5;
    s.school.ateMBG = true;
    s.school.didBreak2 = true;
    s.school.exploredSet = ['bukuSoal', 'laci', 'buRatna'];
    s.timeLabel = '15.10';
    s.timeOfDay = 'morning';
  } else if (targetPhase === 'PULANG_JALAN') {
    const idx = script.findIndex((n) => n.type === 'wait' && n.what === 'warung_chat');
    s.ptr = idx >= 0 ? idx : 0;
    s.waiting = 'warung_chat';
    s.unread = false;
    s.timeOfDay = 'night';
  } else if (targetPhase === 'SORE_CHAT') {
    s.ptr = Math.max(0, findPhasePtr('SORE_CHAT'));
    s.timeOfDay = 'night';
  } else if (targetPhase === 'MALAM_CHAT') {
    s.ptr = Math.max(0, findPhasePtr('MALAM_CHAT'));
    s.timeOfDay = 'night';
  } else if (targetPhase === 'CAMERA_REKAMAN') {
    s.ptr = script.length;
    s.done = true;
    s.unread = false;
    s.timeLabel = '02.47';
    s.timeOfDay = 'night';
  }

  closeWindow('secret');
  closeWindow('chatcat');
  saveStory(s);
  if (targetPhase === 'PAGI_RUMAH') saveChapterCheckpoint('bab2', 'Bab 2: Agak Aneh');
  if (s.unread) openWindow(chatcatApp);
  else openWindow(secretApp);
}

// Debug helper: jump straight to Bab 3 or a specific Bab 3 phase
function jumpBab3Phase(targetPhase) {
  unlockCamera();
  const script = compile(chatChapters[3].script);
  const prev = loadStory();
  const s = {
    ...DEFAULT_STORY(),
    chapter: 3,
    phase: targetPhase,
    flags: { ...DEFAULT_STORY().flags, ...prev.flags, noticedNote: true, giftFound: true },
    log: [],
    unread: true,
    done: false,
    slept: false,
  };
  const findPhasePtr = (ph) => script.findIndex((n) => n.type === 'phase' && n.phase === ph);
  const findWaitPtr = (w) => script.findIndex((n) => n.type === 'wait' && n.what === w);

  if (targetPhase === 'PAGI_CHAT') {
    s.ptr = 0;
    s.timeLabel = '06.30';
    s.timeOfDay = 'morning';
  } else if (targetPhase === 'PAGI_BERANGKAT') {
    s.ptr = Math.max(0, findWaitPtr('bab3_leave_door'));
    s.waiting = 'bab3_leave_door';
    s.unread = false;
    s.timeLabel = '07.05';
    s.timeOfDay = 'morning';
  } else if (targetPhase === 'SEKOLAH_GERBANG' || targetPhase === 'SEKOLAH_LORONG' || targetPhase === 'KELAS_LACI') {
    s.ptr = Math.max(0, findWaitPtr('bab3_school_break'));
    s.waiting = 'bab3_school_break';
    s.unread = false;
    s.timeLabel = targetPhase === 'SEKOLAH_GERBANG' ? '07.20' : targetPhase === 'SEKOLAH_LORONG' ? '07.30' : '07.45';
    s.timeOfDay = 'morning';
  } else if (targetPhase === 'ISTIRAHAT_CHAT') {
    s.ptr = Math.max(0, findPhasePtr('ISTIRAHAT_CHAT'));
    s.school.noteChoiceDone = true;
    s.flags.foundNote = true;
    s.flags.keptNote = true;
    s.flags.noticedHandwriting = true;
    s.timeLabel = '10.15';
    s.timeOfDay = 'morning';
  } else if (targetPhase === 'PULANG_JALAN') {
    s.ptr = Math.max(0, findWaitPtr('bab3_reach_home'));
    s.waiting = 'bab3_reach_home';
    s.unread = false;
    s.flags.sharedLocation = true;
    s.timeLabel = '15.40';
    s.timeOfDay = 'morning';
  } else if (targetPhase === 'SORE_CHAT') {
    s.ptr = Math.max(0, findPhasePtr('SORE_CHAT'));
    s.timeLabel = '16.25';
    s.timeOfDay = 'night';
  } else if (targetPhase === 'MALAM_CHAT') {
    s.ptr = Math.max(0, findPhasePtr('MALAM_CHAT'));
    s.timeLabel = '20.15';
    s.timeOfDay = 'night';
  } else if (targetPhase === 'REN_LIHAT_JENDELA') {
    s.ptr = Math.max(0, findWaitPtr('bab3_ren_lihat_window'));
    s.waiting = 'bab3_ren_lihat_window';
    s.unread = false;
    s.timeLabel = '20.40';
    s.timeOfDay = 'night';
  } else if (targetPhase === 'REN_LIHAT_LACI') {
    s.ptr = Math.max(0, findWaitPtr('bab3_ren_lihat_drawer'));
    s.waiting = 'bab3_ren_lihat_drawer';
    s.unread = false;
    s.timeLabel = '20.45';
    s.timeOfDay = 'night';
  } else if (targetPhase === 'CAMERA_REKAMAN') {
    s.ptr = script.length;
    s.done = true;
    s.unread = false;
    s.timeLabel = '22.58';
    s.timeOfDay = 'night';
  }

  closeWindow('secret');
  closeWindow('chatcat');
  saveStory(s);
  if (targetPhase === 'PAGI_CHAT') saveChapterCheckpoint('bab3', 'Bab 3: Mulai Ketahuan');
  if (s.unread) openWindow(chatcatApp);
  else openWindow(secretApp);
}

// Debug helper: jump straight to any Bab 4 Chatcat, montage, pre-blackout, or walk/stealth phase (Bagian 12.1)
function jumpBab4Phase(targetPhase) {
  unlockCamera();
  const script = compile(chatChapters[4].script);
  const prev = loadStory();
  const findPhasePtr = (ph) => script.findIndex((n) => n.type === 'phase' && n.phase === ph);
  const findWaitPtr = (w) => script.findIndex((n) => n.type === 'wait' && n.what === w);

  const resetBlackoutRun =
    targetPhase !== 'PASCA_GELAP' &&
    targetPhase !== 'REN_DI_DEPAN' &&
    targetPhase !== 'TEMUI_REN';

  const s = {
    ...DEFAULT_STORY(),
    chapter: 4,
    phase: targetPhase,
    flags: {
      ...DEFAULT_STORY().flags,
      ...prev.flags,
      ...(resetBlackoutRun
        ? {
            blackoutStarted: false,
            mcbRestored: false,
            bab4McbStep: null,
            bab4HasScissors: false,
            intruderGaveUp: false,
            silencedPhone: false,
            answeredCallHiding: false,
            hidSuccess: false,
            flashBatteryLeft: 62,
          }
        : {}),
    },
    log: [],
    unread: false,
    done: false,
    slept: false,
  };

  if (targetPhase === 'PAGI_CHAT') {
    s.ptr = 0;
    s.unread = true;
    s.timeLabel = '06.40';
    s.timeOfDay = 'morning';
  } else if (targetPhase === 'PAGI_BERANGKAT') {
    s.ptr = Math.max(0, findWaitPtr('bab4_school_montage'));
    s.waiting = 'bab4_school_montage';
    s.timeLabel = '07.05';
    s.timeOfDay = 'morning';
  } else if (targetPhase === 'SEKOLAH_GERBANG' || targetPhase === 'SEKOLAH_LORONG' || targetPhase === 'KELAS_BAB4') {
    s.ptr = Math.max(0, findWaitPtr('bab4_school_montage'));
    s.waiting = 'bab4_school_montage';
    s.timeLabel = targetPhase === 'SEKOLAH_GERBANG' ? '07.15' : targetPhase === 'SEKOLAH_LORONG' ? '07.25' : '08.20';
    s.timeOfDay = 'morning';
  } else if (targetPhase === 'ISTIRAHAT_CHAT') {
    s.ptr = Math.max(0, findPhasePtr('ISTIRAHAT_CHAT'));
    s.unread = true;
    s.timeLabel = '10.15';
    s.timeOfDay = 'morning';
  } else if (targetPhase === 'SORE_CHAT') {
    s.ptr = Math.max(0, findPhasePtr('SORE_CHAT'));
    s.unread = true;
    s.timeLabel = '16.20';
    s.timeOfDay = 'night';
  } else if (targetPhase === 'MALAM_CHAT') {
    s.ptr = Math.max(0, findPhasePtr('MALAM_CHAT'));
    s.unread = true;
    s.timeLabel = '20.30';
    s.timeOfDay = 'night';
  } else if (targetPhase === 'REKAMAN_SEBELUM_GELAP') {
    s.ptr = Math.max(0, findWaitPtr('bab4_blackout_run'));
    s.waiting = 'bab4_blackout_run';
    s.timeLabel = '21.25';
    s.timeOfDay = 'night';
  } else if (targetPhase === 'REN_DI_DEPAN') {
    s.ptr = Math.max(0, findPhasePtr('REN_DI_DEPAN'));
    s.unread = true;
    s.flags.mcbRestored = true;
    s.timeLabel = '21.55';
    s.timeOfDay = 'night';
  } else if (targetPhase === 'TEMUI_REN') {
    s.ptr = Math.max(0, findWaitPtr('bab4_meet_ren'));
    s.waiting = 'bab4_meet_ren';
    s.unread = false;
    s.flags.mcbRestored = true;
    s.flags.openedDoorForRen = true;
    s.timeLabel = '21.56';
    s.timeOfDay = 'night';
  } else if (targetPhase === 'PASCA_GELAP_DARK') {
    s.phase = 'PASCA_GELAP';
    s.ptr = Math.max(0, findWaitPtr('bab4_blackout_run'));
    s.waiting = 'bab4_blackout_run';
    s.flags.mcbRestored = false;
    s.flags.intruderGaveUp = true;
    s.timeLabel = '21.50';
    s.timeOfDay = 'night';
  } else {
    s.ptr = Math.max(0, findWaitPtr('bab4_blackout_run'));
    s.waiting = 'bab4_blackout_run';
    if (targetPhase === 'PASCA_GELAP') s.flags.mcbRestored = true;
    s.timeLabel =
      targetPhase === 'PASCA_GELAP'
        ? '21.50'
        : targetPhase === 'TELEPON_BERDERING'
          ? '21.37'
          : targetPhase === 'PENYUSUP_MASUK'
            ? '21.33'
            : '21.30';
    s.timeOfDay = 'night';
  }

  closeWindow('secret');
  closeWindow('chatcat');
  saveStory(s);
  if (targetPhase === 'PAGI_CHAT') saveChapterCheckpoint('bab4', 'Bab 4: Retak');
  if (s.unread) openWindow(chatcatApp);
  else openWindow(secretApp);
}

// Debug helper: jump straight to Bab 5 intro, menu, or any Ending route + optional forced Band A/B/C & Secret Egg
function jumpBab5Phase(targetPhase, opts = {}) {
  unlockCamera();
  const prev = loadStory();
  const nextFlags = {
    ...DEFAULT_STORY().flags,
    ...prev.flags,
    mcbRestored: opts.mcbOff ? false : true,
    ...(opts.forcedBand !== undefined ? { forcedBand: opts.forcedBand } : {}),
    ...(opts.egg !== undefined ? { foundLaptopEasterEgg: !!opts.egg } : {}),
    ...(opts.branch8 === '8A'
      ? { openedDoorForRen: true, keptRenOutside: false, askedRenWhere: false }
      : opts.branch8 === '8B'
        ? { openedDoorForRen: false, keptRenOutside: true, askedRenWhere: false }
        : opts.branch8 === '8C'
          ? { openedDoorForRen: false, keptRenOutside: false, askedRenWhere: true }
          : {}),
  };
  nextFlags.endingBand = computeEndingBand(nextFlags);

  const s = {
    ...DEFAULT_STORY(),
    chapter: 5,
    phase: targetPhase,
    flags: nextFlags,
    log: [],
    ptr: 0,
    waiting: 'bab5_main',
    unread: false,
    done: false,
    slept: false,
    timeLabel: '22.15',
    timeOfDay: 'night',
  };

  closeWindow('secret');
  closeWindow('chatcat');
  saveStory(s);
  saveChapterCheckpoint('bab5', 'Bab 5: Pilihan');
  openWindow(secretApp);
}

function toggleDebugOverlay() {
  const existing = document.getElementById('happios-debug-hud');
  if (existing) {
    existing.remove();
    return;
  }
  const hud = document.createElement('div');
  hud.id = 'happios-debug-hud';
  hud.className = 'debug-hud';
  const render = () => {
    const s = loadStory();
    const f = s.flags || {};
    const b4 = window.__bab4Debug?.getState?.();
    const curBand = computeEndingBand(f);
    hud.innerHTML = `
      <div class="debug-head">
        <b>Debug • Bab ${s.chapter} (${s.phase})</b>
        <button type="button" data-close>×</button>
      </div>
      <div class="debug-flags">
        aff:${f.affection || 0} | sus:${f.suspicion || 0} | slip:${f.slip || 0} | crack:${f.cracked || 0}<br>
        confront:${f.confrontCount || 0} | help:${f.askedHelp || 0} | ev:${f.evidenceCount || 0} | egg:${f.foundLaptopEasterEgg ? 'ON' : 'OFF'} | Band:${curBand}${f.forcedBand ? '(F)' : ''}
        ${b4 ? `<br>B4: ${b4.room} (${b4.pos}) | bat:${b4.battery}% | F:${b4.flashOn ? 'ON' : 'OFF'}<br>AI:${b4.aiState} | d:${b4.aiDist}m | loop:${b4.aiLoops}/3 | caught:${b4.caughtCount}<br>hide:${b4.hiding} | mcb:${b4.mcb} | ghost:${b4.aiGhost ? 'ON' : 'OFF'}` : ''}
      </div>
      <div class="debug-btns">
        <button type="button" data-b3="PAGI_CHAT">B3 Pagi</button>
        <button type="button" data-b3="SEKOLAH_GERBANG">Gerbang</button>
        <button type="button" data-b3="KELAS_LACI">Laci</button>
        <button type="button" data-b3="ISTIRAHAT_CHAT">Istirahat</button>
        <button type="button" data-b3="PULANG_JALAN">Pulang</button>
        <button type="button" data-b3="MALAM_CHAT">Malam</button>
        <button type="button" data-b3="REN_LIHAT_JENDELA">Jendela</button>
        <button type="button" data-b3="CAMERA_REKAMAN">Rekaman</button>
      </div>
      <div class="debug-btns debug-btns-b4">
        <button type="button" data-b4="PAGI_CHAT">B4 Pagi</button>
        <button type="button" data-b4="SEKOLAH_GERBANG">B4 Sekolah</button>
        <button type="button" data-b4="ISTIRAHAT_CHAT">B4 Istirahat</button>
        <button type="button" data-b4="MALAM_CHAT">B4 Malam</button>
        <button type="button" data-b4="REKAMAN_SEBELUM_GELAP">B4 Pra-Gelap</button>
        <button type="button" data-b4="BLACKOUT_AWAL">B4 Walk</button>
        <button type="button" data-b4="PENYUSUP_MASUK">B4 Penyusup</button>
        <button type="button" data-b4="TELEPON_BERDERING">B4 Telpon</button>
        <button type="button" data-b4="PASCA_GELAP">B4 Pasca</button>
        <button type="button" data-b4="REN_DI_DEPAN">B4 Ren Depan</button>
        <button type="button" data-b4="TEMUI_REN">B4 Temui Ren</button>
        <button type="button" data-b4-light>Terang/Gelap</button>
        <button type="button" data-b4-assist>Bantuan</button>
        <button type="button" data-b4-ghost>Ghost AI</button>
        <button type="button" data-b4-noise>Noise 12m</button>
        <button type="button" data-b4-ring>Paksa Dering</button>
        <button type="button" data-b4-bat="8">Bat 8%</button>
        <button type="button" data-b4-bat="0">Bat 0%</button>
        <button type="button" data-b4-bat="62">Bat 62%</button>
      </div>
      <div class="debug-btns debug-btns-b5">
        <button type="button" data-b5="REN_DI_AMBANG_PINTU">B5 Intro</button>
        <button type="button" data-b5="PILIHAN_UTAMA">B5 Menu</button>
        <button type="button" data-b5="ENDING_3_4_RUMAH_REN">B5 Rumah Ren</button>
        <button type="button" data-b5="ENDING_5_6_PERGI">B5 Pergi</button>
        <button type="button" data-b5-band="A">Band A</button>
        <button type="button" data-b5-band="B">Band B</button>
        <button type="button" data-b5-band="C">Band C</button>
        <button type="button" data-b5-band="">Band Auto</button>
        <button type="button" data-b5-egg>Egg ${f.foundLaptopEasterEgg ? 'OFF' : 'ON'}</button>
        <button type="button" data-b5-end="1">E1</button>
        <button type="button" data-b5-end="2">E2</button>
        <button type="button" data-b5-end="3">E3</button>
        <button type="button" data-b5-end="4">E4</button>
        <button type="button" data-b5-end="5">E5</button>
        <button type="button" data-b5-end="6">E6</button>
        <button type="button" data-b5-gallery>🏆 Galeri</button>
      </div>`;
    hud.querySelector('[data-close]').onclick = () => hud.remove();
    hud.querySelectorAll('[data-b3]').forEach((b) => {
      b.onclick = () => jumpBab3Phase(b.dataset.b3);
    });
    hud.querySelectorAll('[data-b4]').forEach((b) => {
      b.onclick = () => jumpBab4Phase(b.dataset.b4);
    });
    const lightBtn = hud.querySelector('[data-b4-light]');
    if (lightBtn) {
      lightBtn.onclick = () => {
        window.__bab4Debug?.toggleLight?.();
        render();
      };
    }
    const assistBtnHud = hud.querySelector('[data-b4-assist]');
    if (assistBtnHud) {
      assistBtnHud.onclick = () => {
        window.__bab4Debug?.toggleAssist?.();
        render();
      };
    }
    const ghostBtn = hud.querySelector('[data-b4-ghost]');
    if (ghostBtn) {
      ghostBtn.onclick = () => {
        window.__bab4Debug?.toggleGhost?.();
        render();
      };
    }
    const noiseBtn = hud.querySelector('[data-b4-noise]');
    if (noiseBtn) {
      noiseBtn.onclick = () => {
        window.__bab4Debug?.pingNoise?.(12);
        render();
      };
    }
    const ringBtn = hud.querySelector('[data-b4-ring]');
    if (ringBtn) {
      ringBtn.onclick = () => {
        window.__bab4Debug?.forcePhoneRing?.();
        render();
      };
    }
    hud.querySelectorAll('[data-b4-bat]').forEach((b) => {
      b.onclick = () => {
        window.__bab4Debug?.setBattery?.(Number(b.dataset.b4Bat));
        render();
      };
    });
    hud.querySelectorAll('[data-b5]').forEach((b) => {
      b.onclick = () => jumpBab5Phase(b.dataset.b5);
    });
    hud.querySelectorAll('[data-b5-band]').forEach((b) => {
      b.onclick = () => {
        const sCur = loadStory();
        sCur.flags.forcedBand = b.dataset.b5Band || '';
        sCur.flags.endingBand = computeEndingBand(sCur.flags);
        saveStory(sCur);
        render();
      };
    });
    const eggBtn = hud.querySelector('[data-b5-egg]');
    if (eggBtn) {
      eggBtn.onclick = () => {
        const sCur = loadStory();
        sCur.flags.foundLaptopEasterEgg = !sCur.flags.foundLaptopEasterEgg;
        saveStory(sCur);
        render();
      };
    }
    hud.querySelectorAll('[data-b5-end]').forEach((b) => {
      b.onclick = () => {
        const n = Number(b.dataset.b5End);
        if (n === 1) jumpBab5Phase('ENDING_1_NGOBROL', { forcedBand: 'A' });
        else if (n === 2) jumpBab5Phase('ENDING_2_SOFA', { forcedBand: 'A' });
        else if (n === 3) jumpBab5Phase('ENDING_3_KUNCI', { forcedBand: 'B' });
        else if (n === 4) jumpBab5Phase('ENDING_4_MAAF', { forcedBand: 'B' });
        else if (n === 5) jumpBab5Phase('CHASE_RUMAH', { forcedBand: 'C', egg: false });
        else if (n === 6) jumpBab5Phase('ENDING_6_TAWANAN', { forcedBand: 'C', egg: true });
      };
    });
    hud.querySelector('[data-b5-gallery]')?.addEventListener('click', () => openEndingGallery());
  };
  render();
  const poll = setInterval(() => {
    if (!hud.isConnected) {
      clearInterval(poll);
      return;
    }
    if (window.__bab4Debug) render();
  }, 500);
  const onUpdate = () => {
    if (!hud.isConnected) {
      window.removeEventListener('happios:story-updated', onUpdate);
      return;
    }
    render();
  };
  window.addEventListener('happios:story-updated', onUpdate);
  document.body.appendChild(hud);
}

const BAB5_CMD_MAP = {
  'bab 5': () => jumpBab5Phase('REN_DI_AMBANG_PINTU'),
  'b5': () => jumpBab5Phase('REN_DI_AMBANG_PINTU'),
  'b5 menu': () => jumpBab5Phase('PILIHAN_UTAMA'),
  'b5 band a': () => jumpBab5Phase('PILIHAN_UTAMA', { forcedBand: 'A' }),
  'b5 band b': () => jumpBab5Phase('PILIHAN_UTAMA', { forcedBand: 'B' }),
  'b5 band c': () => jumpBab5Phase('PILIHAN_UTAMA', { forcedBand: 'C' }),
  'b5 e1': () => jumpBab5Phase('ENDING_1_NGOBROL', { forcedBand: 'A' }),
  'b5 e2': () => jumpBab5Phase('ENDING_2_SOFA', { forcedBand: 'A' }),
  'b5 rumah': () => jumpBab5Phase('ENDING_3_4_RUMAH_REN', { forcedBand: 'B' }),
  'b5 e3': () => jumpBab5Phase('ENDING_3_KUNCI', { forcedBand: 'B' }),
  'b5 e4': () => jumpBab5Phase('ENDING_4_MAAF', { forcedBand: 'B' }),
  'b5 pergi': () => jumpBab5Phase('ENDING_5_6_PERGI', { forcedBand: 'C' }),
  'b5 chase': () => jumpBab5Phase('CHASE_RUMAH', { forcedBand: 'C', egg: false }),
  'b5 e5': () => jumpBab5Phase('CHASE_RUMAH', { forcedBand: 'C', egg: false }),
  'b5 e6': () => jumpBab5Phase('ENDING_6_TAWANAN', { forcedBand: 'C', egg: true }),
  'galeri': () => openEndingGallery(),
  'ending': () => openEndingGallery(),
  'b5 galeri': () => openEndingGallery(),
};

const BAB4_PHASE_MAP = {
  'bab 4': 'PAGI_CHAT',
  'b4 pagi': 'PAGI_CHAT',
  'b4 berangkat': 'PAGI_BERANGKAT',
  'b4 sekolah': 'SEKOLAH_GERBANG',
  'b4 gerbang': 'SEKOLAH_GERBANG',
  'b4 lorong': 'SEKOLAH_LORONG',
  'b4 kelas': 'KELAS_BAB4',
  'b4 istirahat': 'ISTIRAHAT_CHAT',
  'b4 sore': 'SORE_CHAT',
  'b4 malam': 'MALAM_CHAT',
  'b4 sebelum gelap': 'REKAMAN_SEBELUM_GELAP',
  'b4 walk': 'BLACKOUT_AWAL',
  'b4 blackout': 'BLACKOUT_AWAL',
  'b4 penyusup': 'PENYUSUP_MASUK',
  'b4 telepon': 'TELEPON_BERDERING',
  'b4 pasca': 'PASCA_GELAP',
  'b4 pasca gelap': 'PASCA_GELAP_DARK',
  'b4 ren': 'REN_DI_DEPAN',
  'b4 temui': 'TEMUI_REN',
};

const BAB3_PHASE_MAP = {
  'bab 3': 'PAGI_CHAT',
  'b3 pagi': 'PAGI_CHAT',
  'b3 berangkat': 'PAGI_BERANGKAT',
  'b3 gerbang': 'SEKOLAH_GERBANG',
  'b3 lorong': 'SEKOLAH_LORONG',
  'b3 laci': 'KELAS_LACI',
  'b3 istirahat': 'ISTIRAHAT_CHAT',
  'b3 pulang': 'PULANG_JALAN',
  'b3 sore': 'SORE_CHAT',
  'b3 malam': 'MALAM_CHAT',
  'b3 jendela': 'REN_LIHAT_JENDELA',
  'b3 laci2': 'REN_LIHAT_LACI',
  'b3 rekaman': 'CAMERA_REKAMAN',
};

const PHASE_MAP = {
  'bab 2': 'PAGI_RUMAH',
  'phase pagi': 'PAGI_RUMAH',
  'phase berangkat': 'PAGI_BERANGKAT',
  'phase tiba': 'SEKOLAH_TIBA',
  'phase gerbang': 'SEKOLAH_TIBA',
  'phase lorong': 'SEKOLAH_LORONG',
  'phase masuk': 'KELAS_MASUK',
  'phase raka': 'RAKA_CERITA',
  'phase kelas': 'SEKOLAH_PAGI',
  'phase mbg': 'ISTIRAHAT_MBG',
  'phase istirahat': 'ISTIRAHAT_CHAT',
  'phase eksplor': 'SEKOLAH_EKSPLORASI',
  'phase istirahat2': 'ISTIRAHAT_2',
  'phase kantin': 'KANTIN',
  'phase beres': 'PULANG_PACK',
  'phase pulang': 'PULANG_JALAN',
  'phase sore': 'SORE_CHAT',
  'phase malam': 'MALAM_CHAT',
  'phase rekaman': 'CAMERA_REKAMAN',
};

export function handleSearch(input) {
  const q = input.value.trim().toLowerCase();
  if (!q) return;
  if (q === 'save' || q === 'load') {
    flash(input, q === 'save' ? 'Opening Save...' : 'Opening Load...', 'search-found');
    openSaveLoad(q);
    return;
  }
  if (q === 'reset chat') {
    closeWindow('chatcat');
    closeWindow('secret');
    resetStory();
    window.dispatchEvent(new CustomEvent('happios:apps-changed'));
    flash(input, 'Chatcat & ???.exe reset!', 'search-found');
    return;
  }
  if (q === 'debug' || q === 'debug flags') {
    toggleDebugOverlay();
    flash(input, 'Debug HUD toggled', 'search-found');
    return;
  }
  if (BAB5_CMD_MAP[q]) {
    BAB5_CMD_MAP[q]();
    flash(input, `Bab 5 -> ${q}`, 'search-found');
    return;
  }
  if (BAB4_PHASE_MAP[q]) {
    const ph = BAB4_PHASE_MAP[q];
    jumpBab4Phase(ph);
    flash(input, `Bab 4 -> ${ph}`, 'search-found');
    return;
  }
  if (BAB3_PHASE_MAP[q]) {
    const ph = BAB3_PHASE_MAP[q];
    jumpBab3Phase(ph);
    flash(input, `Bab 3 -> ${ph}`, 'search-found');
    return;
  }
  if (PHASE_MAP[q]) {
    const ph = PHASE_MAP[q];
    jumpBab2Phase(ph);
    flash(input, `Jump -> ${ph}`, 'search-found');
    return;
  }
  const hit = EGGS[q];
  if (hit) flash(input, hit, 'search-found');
  else flash(input, 'Not found', 'search-notfound');
}
