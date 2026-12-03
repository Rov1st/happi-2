import { triggerAutoSave, captureSnapshot, saveChapterCheckpoint, markChapterCompleted } from './save-system.js';
import { chatChapters } from '../data/chatcat/index.js';

// Shared story state for Chatcat.exe + ???.exe / Camera.exe
const KEY = 'happios-chatcat-state';
const SECRET_KEY = 'happios-secret-state';
const SCHEMA = 4;

export const DEFAULT_FLAGS = () => ({
  affection: 0,
  suspicion: 0,
  slip: 0,
  showedTask: false,
  noticedNote: false,
  giftFound: false,
  openedGift: false,
  showedKeychain: false,
  sawGlitchFrame: false,
  lookedBackCount: 0,
  askedNpcCount: 0,
  wantBuyIce: false,
  askedSatpam: false,
  overheardCount: 0,
  overheardWindow: false,
  hidFromRen: false,
  toldRenAboutGuy: false,
  heardCap: false,
  askedHelp: 0,
  agreedCheckIn: false,
  confrontCount: 0,
  askedGiftAtSchool: false,
  contradiction: 0,
  sawGhostCursor: false,
  // Bab 3 flags
  foundNote: false,
  checkInCount: 0,
  lateReply: 0,
  photoNote: false,
  keptNote: false,
  discardedNote: false,
  noticedHandwriting: false,
  toldRenNote: false,
  photoNoteSent: false,
  sharedLocation: false,
  checkedWindow: false,
  checkedDrawer: false,
  nightWatch: false,
  cracked: 0,
  evidence: [],
  evidenceCount: 0,
  sawGhostCursorB3: false,
  // Bab 4 flags (Bagian 9.1)
  calledRen: false,
  sleptDirect: false,
  callWalk: false,
  calledRenBlackout: false,
  waitedInRoom: false,
  askedRenWhere: false,
  blackoutStarted: false,
  hidSuccess: false,
  caughtCount: 0,
  mcbRestored: false,
  bab4McbStep: null,
  bab4HasScissors: false,
  intruderGaveUp: false,
  silencedPhone: false,
  answeredCallHiding: false,
  openedDoorForRen: false,
  keptRenOutside: false,
  flashBatteryLeft: 62,
  // Bab 5 & Secret Easter Egg flags (Bagian 3.1, 10, 14.1)
  foundLaptopEasterEgg: false,
  endingBand: '',
  forcedBand: '',
  windowBoarded: false,
  doorLocked: false,
  renStayedAtHome: false,
  setBoundary: false,
  endingUnlocked: [],
  caughtInChase: 0,
});

export const DEFAULT_STORY = () => ({
  schema: SCHEMA,
  chapter: 1,
  phase: 'KAMAR_BAB1',
  timeLabel: '',
  ptr: 0,
  flags: DEFAULT_FLAGS(),
  school: {
    talkedPakAnto: false,
    talkedDitaLorong: false,
    talkedRaka: false,
    didAbsen: false,
    quizStep: 0, // 0..4 = 5 questions, 5 = done
    ateMBG: false,
    noteClicks: 0,
    giftHandled: false,
    talkedBuRatna: false,
    didLesson2: false,
    didBreak2: false,
    packedBooks: false,
    tookBag: false,
    boughtIce: false,
    exploredSet: [],
    walkProgress: 0,
    warungChatDone: false,
    // Bab 3 school/room tracking
    noteChoiceDone: false,
    bab3GateChatDone: false,
    nudgeUsedPhases: [],
    rekamanExplored: [],
  },
  log: [],
  waiting: null,
  unread: true,
  done: false,
  slept: false,
  timeOfDay: 'night',
  curtainsOpen: false,
});

export function loadStory() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.schema === SCHEMA && typeof s.ptr === 'number') {
      const d = DEFAULT_STORY();
      return {
        ...d,
        ...s,
        flags: { ...d.flags, ...s.flags },
        school: { ...d.school, ...(s.school || {}) },
        log: Array.isArray(s.log) ? s.log : [],
      };
    }
  } catch {}
  return DEFAULT_STORY();
}

export function saveStory(s, { silent = false } = {}) {
  const prev = loadStory();
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  if (prev.unread !== s.unread) window.dispatchEvent(new CustomEvent('happios:apps-changed'));
  if (!silent) window.dispatchEvent(new CustomEvent('happios:story-updated'));
}

export function addEvidence(flags, evId) {
  if (!evId) return false;
  if (!Array.isArray(flags.evidence)) flags.evidence = [];
  if (flags.evidence.includes(evId)) return false;
  flags.evidence.push(evId);
  flags.evidenceCount = Math.min(30, flags.evidence.length);
  return true;
}

export function applyFlagEffects(flags, effects = {}, chapter = 1) {
  for (const [k, v] of Object.entries(effects)) {
    if (k === 'evidence' && typeof v === 'string') {
      addEvidence(flags, v);
      continue;
    }
    if (typeof v === 'boolean' || typeof v === 'string') {
      flags[k] = v;
    } else if (typeof v === 'number') {
      let next = (Number(flags[k]) || 0) + v;
      if (k === 'lookedBackCount' || k === 'overheardCount' || k === 'askedHelp' || k === 'checkInCount' || k === 'lateReply') {
        next = Math.max(0, Math.min(3, next));
      } else if (k === 'confrontCount' || k === 'contradiction' || k === 'cracked' || k === 'caughtCount' || k === 'caughtInChase') {
        next = Math.max(0, Math.min(5, next));
      } else if (k === 'flashBatteryLeft') {
        next = Math.max(0, Math.min(62, v));
      } else if (k === 'suspicion' || k === 'affection') {
        next = Math.max(0, Math.min(20, next));
      } else if (k === 'evidenceCount') {
        next = Math.max(0, Math.min(30, next));
      } else if (k === 'slip') {
        next = Math.max(0, Math.min(chapter === 2 ? 3 : 10, next));
      } else {
        next = Math.max(0, Math.min(20, next));
      }
      flags[k] = next;
    }
  }
}

export function isCameraUnlocked() {
  try { return !!JSON.parse(localStorage.getItem(SECRET_KEY))?.unlocked; }
  catch { return false; }
}

export function unlockCamera() {
  try { localStorage.setItem(SECRET_KEY, JSON.stringify({ unlocked: true })); } catch {}
  window.dispatchEvent(new CustomEvent('happios:apps-changed'));
  window.dispatchEvent(new CustomEvent('happios:story-updated'));
}

export function resetStory() {
  localStorage.removeItem(KEY);
  localStorage.removeItem(SECRET_KEY);
}

// Advance a waiting Chatcat state (e.g., 'school_break', 'warung_chat', 'reach_home')
export function resumeChatWait(waitKey, autoSaveLabel = '') {
  const s = loadStory();
  if (s.waiting !== waitKey) return false;
  s.waiting = null;
  s.ptr += 1;
  s.unread = true;
  saveStory(s);
  if (autoSaveLabel) triggerAutoSave(autoSaveLabel);
  return true;
}

// Called when player clicks Kasur and confirms sleeping at the end of a chapter
export function completeChapterBySleeping() {
  const s = loadStory();
  if (!s.done || s.slept) return false;
  const finishedChapter = s.chapter;
  const nextChapter = finishedChapter + 1;
  const hasNext = !!chatChapters[nextChapter];

  const nextPhase =
    hasNext && nextChapter === 2
      ? 'PAGI_RUMAH'
      : hasNext && (nextChapter === 3 || nextChapter === 4)
        ? 'PAGI_CHAT'
        : 'MORNING_FREE';
  const nextTime =
    hasNext && nextChapter === 2
      ? '06.12'
      : hasNext && nextChapter === 3
        ? '06.30'
        : hasNext && nextChapter === 4
          ? '06.40'
          : '';

  const carriedFlags = { ...DEFAULT_FLAGS(), ...s.flags };
  if (finishedChapter === 3 && !carriedFlags.calledRen) {
    carriedFlags.sleptDirect = true;
  }

  const nextStoryState = {
    ...DEFAULT_STORY(),
    chapter: hasNext ? nextChapter : finishedChapter,
    phase: nextPhase,
    timeLabel: nextTime,
    ptr: hasNext ? 0 : s.ptr,
    flags: carriedFlags,
    log: hasNext ? [] : s.log,
    waiting: null,
    unread: hasNext,
    done: !hasNext,
    slept: !hasNext,
    timeOfDay: 'morning',
    curtainsOpen: false,
  };

  saveStory(nextStoryState);
  const snap = captureSnapshot(`Bab ${nextChapter} Start`);
  if (hasNext) saveChapterCheckpoint(`bab${nextChapter}`, `Bab ${nextChapter}`);
  markChapterCompleted(finishedChapter, snap);
  triggerAutoSave(`Bab ${finishedChapter} Tamat • Pagi`);
  return true;
}

export function toggleMorningCurtains() {
  const s = loadStory();
  if (s.timeOfDay !== 'morning') return false;
  s.curtainsOpen = !s.curtainsOpen;
  saveStory(s);
  return s.curtainsOpen;
}

// Prologue selfie pap
window.addEventListener('happios:selfie', () => {
  const s = loadStory();
  if (s.waiting !== 'selfie') return;
  s.log.push({ from: 'iko', photo: 'selfie' });
  s.waiting = null;
  s.ptr += 1;
  s.unread = true;
  saveStory(s);
  saveChapterCheckpoint('bab1', 'Bab 1: Biasa Aja');
  triggerAutoSave('Prolog • Kirim pap');
});

// Bab 1 laptop task photo
window.addEventListener('happios:task-photo', (e) => {
  const s = loadStory();
  if (s.waiting !== 'task_photo') return;
  const taken = !!e.detail?.taken;
  s.flags.showedTask = taken;
  if (taken) s.log.push({ from: 'iko', photo: 'task' });
  s.waiting = null;
  s.ptr += 1;
  s.unread = true;
  saveStory(s);
  triggerAutoSave(taken ? 'Chatcat • Foto tugas' : 'Chatcat • Ga jadi foto');
});

// Bab 2 keychain photo on schoolbag
window.addEventListener('happios:keychain-photo', (e) => {
  const s = loadStory();
  if (s.waiting !== 'keychain_photo') return;
  const taken = !!e.detail?.taken;
  s.flags.showedKeychain = taken;
  if (taken) s.log.push({ from: 'iko', photo: 'keychain' });
  s.waiting = null;
  s.ptr += 1;
  s.unread = true;
  saveStory(s);
  triggerAutoSave(taken ? 'Chatcat • Foto gantungan' : 'Chatcat • Skip gantungan');
});

// Bab 3 Ren Lihat 1 (Window) & 2 (Drawer)
window.addEventListener('happios:bab3-window', (e) => {
  const s = loadStory();
  if (s.waiting !== 'bab3_ren_lihat_window') return;
  const checked = !!e.detail?.checked;
  s.flags.checkedWindow = checked;
  if (checked) addEvidence(s.flags, 'ev_gerendel');
  s.waiting = null;
  s.ptr += 1;
  s.unread = true;
  saveStory(s);
  triggerAutoSave(checked ? 'Bab 3 • Cek Jendela' : 'Bab 3 • Timeout Jendela');
});

window.addEventListener('happios:bab3-drawer', (e) => {
  const s = loadStory();
  if (s.waiting !== 'bab3_ren_lihat_drawer') return;
  const checked = !!e.detail?.checked;
  s.flags.checkedDrawer = checked;
  if (checked) addEvidence(s.flags, 'ev_laci');
  s.waiting = null;
  s.ptr += 1;
  s.unread = true;
  saveStory(s);
  triggerAutoSave(checked ? 'Bab 3 • Cek Laci' : 'Bab 3 • Timeout Laci');
});

window.addEventListener('happios:state-loaded', () => {
  window.dispatchEvent(new CustomEvent('happios:apps-changed'));
});
