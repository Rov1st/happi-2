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
    hud.innerHTML = `
      <div class="debug-head">
        <b>Debug • Bab ${s.chapter} (${s.phase})</b>
        <button type="button" data-close>×</button>
      </div>
      <div class="debug-flags">
        aff:${f.affection || 0} | sus:${f.suspicion || 0} | slip:${f.slip || 0} | crack:${f.cracked || 0}<br>
        confront:${f.confrontCount || 0} | help:${f.askedHelp || 0} | ev:${f.evidenceCount || 0}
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
      </div>`;
    hud.querySelector('[data-close]').onclick = () => hud.remove();
    hud.querySelectorAll('[data-b3]').forEach((b) => {
      b.onclick = () => jumpBab3Phase(b.dataset.b3);
    });
  };
  render();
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
