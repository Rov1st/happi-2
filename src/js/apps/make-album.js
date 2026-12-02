import { albumConfig } from '../../data/album-game.js';
import { playCorrect, playWrong, playStatic, playDarkFlash } from '../sound.js';
import { pauseMusic } from './music.js';
import { triggerAutoSave } from '../save-system.js';
import { openWindow } from '../window-manager.js';
import { albumApp } from './album.js';
import { loadAlbumState, saveAlbumState, resetAlbumState, getPhotoSrc, getRemainingPhotos, isRealMemory, getAlbumPhotos } from './album-store.js';

const CORRECT_NOTES = ['Memory saved.', 'I knew you still remember.', 'Good.', 'This one is safe now.'];
const TRAP_NOTES = ['Good catch. Discarded.', "Right, that wasn't ours.", 'Deleted from album.'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let darkAbort = false;
let darkActive = false;

function applyGlitch(level) {
  const desktop = document.getElementById('screen-desktop');
  if (!desktop) return;
  desktop.classList.remove('glitch-1', 'glitch-2', 'glitch-3', 'glitch-4');
  const clamped = Math.min(4, Math.max(0, level));
  if (clamped > 0) desktop.classList.add(`glitch-${clamped}`);
}

export function clearGlitch() {
  applyGlitch(0);
}

// Secret safety hatch: press Esc 5 times quickly to clear glitch / skip Dark Sequence
let escCount = 0;
let escTimer;
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  escCount++;
  clearTimeout(escTimer);
  escTimer = setTimeout(() => { escCount = 0; }, 1600);
  if (escCount >= 5) {
    escCount = 0;
    darkAbort = true;
    clearGlitch();
    const state = loadAlbumState();
    state.wrongCount = 0;
    saveAlbumState(state);
    document.querySelector('.dark-seq')?.remove();
    darkActive = false;
  }
});

async function runDarkSequence() {
  if (darkActive) return;
  darkActive = true;
  darkAbort = false;
  pauseMusic();

  const overlay = document.createElement('div');
  overlay.className = 'dark-seq';
  overlay.innerHTML = `
    <div class="dark-seq-noise"></div>
    <div class="dark-seq-flash" hidden></div>
    <div class="dark-seq-text"></div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('show'));

  const textEl = overlay.querySelector('.dark-seq-text');
  const flashEl = overlay.querySelector('.dark-seq-flash');
  const GLITCH_CHARS = '!@#$%^&*?_~';

  const setGlitchText = (str) => {
    textEl.textContent = str;
    textEl.dataset.text = str;
  };

  await wait(700);

  for (const line of albumConfig.darkLines) {
    if (darkAbort) break;
    setGlitchText('');
    playStatic(0.18, 0.04);
    let typed = '';
    for (let i = 0; i < line.length; i++) {
      if (darkAbort) break;
      if (line[i] !== ' ' && Math.random() < 0.12) {
        const noiseChar = GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)];
        setGlitchText(typed + noiseChar);
        await wait(24);
      }
      typed += line[i];
      setGlitchText(typed);
      await wait(40);
    }
    await wait(950);
  }

  if (!darkAbort) {
    setGlitchText('');
    flashEl.hidden = false;
    const imgs = albumConfig.darkImages || [];
    const totalMs = Math.max(2200, imgs.length * 900);
    playDarkFlash(totalMs / 1000);

    if (imgs.length > 0) {
      const perImg = totalMs / imgs.length;
      for (const file of imgs) {
        if (darkAbort) break;
        flashEl.innerHTML = `<img class="dark-flash-img" src="/assets/dark/${file}" alt="" />`;
        await wait(perImg);
      }
    } else {
      flashEl.innerHTML = `<div class="dark-silhouette"><span>[ MEMORY_CORRUPTED ]</span></div>`;
      await wait(2200);
    }
    flashEl.hidden = true;
  }

  overlay.classList.remove('show');
  await wait(500);
  overlay.remove();
  darkActive = false;
}

export const makeAlbumApp = {
  id: 'make-album',
  icon: '🎞️',
  title: 'make_your_album.exe',
  width: 500,
  height: 440,
  render(body) {
    body.classList.add('mya-body');
    let state = loadAlbumState();
    let idx = 0;
    let feedback = null; // { ok, text, caption }
    let busy = false;

    applyGlitch(state.wrongCount);

    const draw = () => {
      const remaining = getRemainingPhotos(state.collected);
      const total = albumConfig.photos.length;
      const done = state.collected.length;

      if (remaining.length === 0) {
        clearGlitch();
        const realCount = getAlbumPhotos().length;
        body.innerHTML = `
          <div class="mya-complete">
            <h2>Your album is complete.</h2>
            <p class="muted">${realCount} / ${realCount} memories collected</p>
            <p class="mya-sub">Thank you for remembering.</p>
            <div class="mya-actions">
              <button class="btn-pink" data-open-album>Open Album</button>
              <button class="mya-btn-sec" data-reset>Replay</button>
            </div>
          </div>`;
        body.querySelector('[data-open-album]').onclick = () => openWindow(albumApp);
        body.querySelector('[data-reset]').onclick = () => {
          resetAlbumState();
          state = loadAlbumState();
          idx = 0;
          feedback = null;
          draw();
        };
        return;
      }

      if (idx >= remaining.length) idx = 0;
      const photo = remaining[idx];
      const src = getPhotoSrc(photo);
      const maxW = albumConfig.maxWrong;
      const pct = Math.min(100, (state.wrongCount / maxW) * 100);

      body.innerHTML = `
        <div class="mya">
          <div class="mya-top">
            <span class="mya-count">Memory ${done + 1} / ${total} • <b>${photo.id}</b></span>
            <div class="mya-glitch-meter" title="Error level">
              <span>ERR ${state.wrongCount}/${maxW}</span>
              <div class="mya-bar"><div class="mya-bar-fill" style="width:${pct}%"></div></div>
            </div>
          </div>

          <div class="mya-stage">
            ${src
              ? `<img class="mya-photo" src="${src}" alt="${photo.id}" />`
              : `<div class="mya-photo-dummy">
                   <span class="mya-dummy-code">${photo.id}</span>
                   <span class="muted">Foto belum diisi</span>
                 </div>`}
          </div>

          <div class="mya-prompt">
            ${feedback
              ? `<div class="mya-feedback ${feedback.ok ? 'ok' : 'err'}">
                   <div class="mya-fb-title ${feedback.ok ? '' : 'glitch-word'}" ${feedback.ok ? '' : `data-text="${feedback.text.replace(/"/g, '&quot;')}"`}>${feedback.text}</div>
                   ${feedback.caption ? `<p class="mya-caption">${feedback.caption}</p>` : ''}
                 </div>
                 <div class="mya-actions">
                   <button class="btn-pink" data-next>Next →</button>
                 </div>`
              : `<p class="mya-q">${photo.question || 'Do you remember this?'}</p>
                 <div class="mya-actions">
                   <button class="mya-ans" data-ans="yes">Yes</button>
                   <button class="mya-ans" data-ans="no">No</button>
                 </div>`}
          </div>
        </div>`;

      if (feedback) {
        body.querySelector('[data-next]').onclick = () => {
          if (feedback.ok) {
            // photo removed from remaining, keep same idx
          } else {
            idx = (idx + 1) % Math.max(1, getRemainingPhotos(state.collected).length);
          }
          feedback = null;
          draw();
        };
      } else {
        body.querySelectorAll('[data-ans]').forEach((btn) => {
          btn.onclick = async () => {
            if (busy) return;
            busy = true;
            const picked = btn.dataset.ans;
            const correct = picked === String(photo.answer).toLowerCase();

            if (correct) {
              playCorrect();
              if (!state.collected.includes(photo.id)) state.collected.push(photo.id);
              saveAlbumState(state);
              triggerAutoSave(`Album • ${photo.id}`);
              const isReal = isRealMemory(photo);
              const pool = isReal ? CORRECT_NOTES : TRAP_NOTES;
              const note = pool[state.collected.length % pool.length];
              feedback = { ok: true, text: note, caption: isReal ? photo.caption : (photo.caption || '') };
              busy = false;
              draw();
            } else {
              state.wrongCount += 1;
              pauseMusic();
              playWrong(state.wrongCount);
              applyGlitch(state.wrongCount);
              saveAlbumState(state);

              if (state.wrongCount >= albumConfig.maxWrong) {
                await runDarkSequence();
                state.wrongCount = 0;
                clearGlitch();
                saveAlbumState(state);
                triggerAutoSave('Album • Reset');
                idx = (idx + 1) % Math.max(1, remaining.length);
                feedback = null;
                busy = false;
                draw();
              } else {
                triggerAutoSave(`Album • ERR ${state.wrongCount}`);
                feedback = { ok: false, text: photo.wrongText || 'Are you sure?', caption: '' };
                busy = false;
                draw();
              }
            }
          };
        });
      }
    };

    const onLoad = () => {
      if (!body.isConnected) return window.removeEventListener('happios:state-loaded', onLoad);
      state = loadAlbumState();
      idx = 0;
      feedback = null;
      applyGlitch(state.wrongCount);
      draw();
    };
    window.addEventListener('happios:state-loaded', onLoad);
    draw();
  },
};
