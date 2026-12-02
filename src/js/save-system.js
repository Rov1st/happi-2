import { loadAlbumState, getAlbumPhotos } from './apps/album-store.js';

const SLOTS_KEY = 'happios-save-slots';
const AUTO_KEY = 'happios-autosave-slots';
const CHAPTERS_KEY = 'happios-chapter-saves';
const MAX_AUTO = 6;

export const CHAPTER_LIST = [
  { key: 'prolog', num: 0, title: 'Prolog: Pap Pertama' },
  { key: 'bab1', num: 1, title: 'Bab 1: Biasa Aja' },
  { key: 'bab2', num: 2, title: 'Bab 2: Agak Aneh' },
  { key: 'bab3', num: 3, title: 'Bab 3: Mulai Ketahuan' },
  { key: 'bab4', num: 4, title: 'Bab 4: Retak' },
  { key: 'bab5', num: 5, title: 'Bab 5: Pilihan' },
];

function readJson(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

function writeJson(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

export function captureSnapshot(label = 'Desktop') {
  const album = loadAlbumState();
  const realPhotos = getAlbumPhotos();
  const realSet = new Set(album.collected);
  const collectedReal = realPhotos.filter((p) => realSet.has(p.id));
  const lastPhoto = collectedReal[collectedReal.length - 1] || null;

  return {
    time: Date.now(),
    label,
    meta: {
      albumCount: collectedReal.length,
      albumTotal: realPhotos.length,
      wrongCount: album.wrongCount,
      lastPhotoId: lastPhoto?.id || '',
      lastPhotoFile: lastPhoto?.file || '',
    },
    data: {
      album,
      iconGrid: readJson('happios-icon-grid', null),
      chatcat: readJson('happios-chatcat-state', null),
      secret: readJson('happios-secret-state', null),
    },
  };
}

export function restoreSnapshot(snap) {
  if (!snap?.data) return false;
  const { album, iconGrid, chatcat, secret } = snap.data;
  if (album) writeJson('happios-album-state', album);
  if (iconGrid) writeJson('happios-icon-grid', iconGrid);
  if (chatcat !== null && chatcat !== undefined) writeJson('happios-chatcat-state', chatcat);
  else localStorage.removeItem('happios-chatcat-state');
  if (secret !== null && secret !== undefined) writeJson('happios-secret-state', secret);
  else localStorage.removeItem('happios-secret-state');

  window.dispatchEvent(new CustomEvent('happios:album-updated'));
  window.dispatchEvent(new CustomEvent('happios:state-loaded', { detail: snap }));
  return true;
}

export function getManualSlots() {
  return readJson(SLOTS_KEY, {});
}

export function saveManualSlot(slotId, label = 'Manual Save') {
  const slots = getManualSlots();
  slots[slotId] = captureSnapshot(label);
  writeJson(SLOTS_KEY, slots);
  return slots[slotId];
}

export function deleteManualSlot(slotId) {
  const slots = getManualSlots();
  delete slots[slotId];
  writeJson(SLOTS_KEY, slots);
}

export function getAutoSlots() {
  return readJson(AUTO_KEY, []);
}

export function triggerAutoSave(label = 'Auto Save') {
  const list = getAutoSlots();
  list.unshift(captureSnapshot(label));
  if (list.length > MAX_AUTO) list.length = MAX_AUTO;
  writeJson(AUTO_KEY, list);
  window.dispatchEvent(new CustomEvent('happios:autosaved', { detail: label }));
}

export function getChapterSaves() {
  return readJson(CHAPTERS_KEY, { unlocked: ['prolog'], completed: [], snapshots: {} });
}

export function saveChapterCheckpoint(key, label, customSnap = null) {
  const ch = getChapterSaves();
  if (!ch.unlocked.includes(key)) ch.unlocked.push(key);
  ch.snapshots[key] = customSnap || captureSnapshot(label);
  writeJson(CHAPTERS_KEY, ch);
}

export function markChapterCompleted(chNum, nextSnap = null) {
  const ch = getChapterSaves();
  if (!ch.completed.includes(chNum)) ch.completed.push(chNum);
  const curKey = `bab${chNum}`;
  if (!ch.unlocked.includes(curKey)) ch.unlocked.push(curKey);
  const nextKey = `bab${chNum + 1}`;
  if (chNum < 5 && !ch.unlocked.includes(nextKey)) ch.unlocked.push(nextKey);
  if (nextSnap && chNum < 5) ch.snapshots[nextKey] = nextSnap;
  writeJson(CHAPTERS_KEY, ch);
}

export function resetAllProgress() {
  localStorage.removeItem('happios-album-state');
  localStorage.removeItem('happios-chatcat-state');
  localStorage.removeItem('happios-secret-state');
  localStorage.removeItem(AUTO_KEY);
  localStorage.removeItem(CHAPTERS_KEY);
  window.dispatchEvent(new CustomEvent('happios:album-updated'));
  window.dispatchEvent(new CustomEvent('happios:apps-changed'));
  window.dispatchEvent(new CustomEvent('happios:state-loaded', { detail: null }));
}
