import { albumConfig } from '../../data/album-game.js';

const KEY = 'happios-album-state';

export function loadAlbumState() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && Array.isArray(raw.collected)) {
      return { collected: raw.collected, wrongCount: Number(raw.wrongCount) || 0 };
    }
  } catch {}
  return { collected: [], wrongCount: 0 };
}

export function saveAlbumState(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  window.dispatchEvent(new CustomEvent('happios:album-updated'));
}

export function resetAlbumState() {
  saveAlbumState({ collected: [], wrongCount: 0 });
}

export function getPhotoSrc(photo) {
  return photo.file ? `./assets/photos/${photo.file}` : '';
}

export function getRemainingPhotos(collected) {
  const set = new Set(collected);
  return albumConfig.photos.filter((p) => !set.has(p.id));
}

// Determines whether a collected photo belongs in My Album (explicit saveToAlbum overrides answer)
export function isRealMemory(photo) {
  if (typeof photo.saveToAlbum === 'boolean') return photo.saveToAlbum;
  return String(photo.answer).toLowerCase() !== 'no';
}

export function getAlbumPhotos() {
  return albumConfig.photos.filter(isRealMemory);
}
