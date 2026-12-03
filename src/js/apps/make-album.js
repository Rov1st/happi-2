import { albumConfig } from '../../data/album-game.js';
import { playCorrect, playWrong, playStatic, playDarkFlash, startAlbumTenseSound } from '../sound.js';
import { pauseMusic } from './music.js';
import { triggerAutoSave } from '../save-system.js';
import { openWindow } from '../window-manager.js';
import { albumApp } from './album.js';
import { loadAlbumState, saveAlbumState, resetAlbumState, getPhotoSrc, getRemainingPhotos, isRealMemory, getAlbumPhotos } from './album-store.js';

const CORRECT_NOTES = ['Memory saved.', 'I knew you still remember.', 'Good.', 'This one is safe now.'];
const CORRECT_UNSAVED_NOTES = ['I knew you still remember.', 'Good.', 'Haha, you still remember.'];
const TRAP_NOTES = ['Good catch. Discarded.', "Right, that wasn't ours.", 'Deleted from album.'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function buildShuffledOrder(photos) {
  const list = [...photos];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  if (list.length > 1 && list[0].sound === 'tense') {
    const nonTenseIndices = [];
    for (let i = 1; i < list.length; i++) {
      if (list[i].sound !== 'tense') nonTenseIndices.push(i);
    }
    if (nonTenseIndices.length > 0) {
      const pick = nonTenseIndices[Math.floor(Math.random() * nonTenseIndices.length)];
      [list[0], list[pick]] = [list[pick], list[0]];
    }
  }
  return list.map((p) => p.id);
}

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

  // Preload dark jumpscare images while darkLines are typing so the flash is instant
  (albumConfig.darkImages || []).forEach((file) => {
    const pre = new Image();
    pre.src = `./assets/dark/${file}`;
  });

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
        flashEl.innerHTML = `<img class="dark-flash-img" src="./assets/dark/${file}" alt="" />`;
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
    let sessionOrder = null; // null until player answers shuffle prompt
    let tenseCtrl = null;
    let tensePhotoId = null;
    let tenseWatchId = null;

    const getOrderedRemaining = () => {
      const rem = getRemainingPhotos(state.collected);
      if (!sessionOrder) return rem;
      const byId = new Map(rem.map((p) => [p.id, p]));
      const ordered = sessionOrder.map((id) => byId.get(id)).filter(Boolean);
      for (const p of rem) {
        if (!sessionOrder.includes(p.id)) ordered.push(p);
      }
      return ordered;
    };

    const stopTenseSound = () => {
      if (tenseWatchId) {
        clearInterval(tenseWatchId);
        tenseWatchId = null;
      }
      if (tenseCtrl) {
        tenseCtrl.stop();
        tenseCtrl = null;
      }
      tensePhotoId = null;
    };

    const syncPhotoSound = (photo) => {
      if (!photo || photo.sound !== 'tense') {
        stopTenseSound();
        return;
      }
      if (tensePhotoId === photo.id && tenseCtrl) return;
      stopTenseSound();
      pauseMusic();
      tensePhotoId = photo.id;
      tenseCtrl = startAlbumTenseSound();
      tenseWatchId = setInterval(() => {
        if (!body.isConnected) stopTenseSound();
      }, 300);
    };

    applyGlitch(state.wrongCount);

    const draw = () => {
      const remaining = getOrderedRemaining();
      const total = albumConfig.photos.length;
      const done = state.collected.length;

      if (!feedback && remaining.length === 0) {
        stopTenseSound();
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
          sessionOrder = null;
          draw();
        };
        return;
      }

      if (!sessionOrder && !feedback) {
        stopTenseSound();
        body.innerHTML = `
          <div class="mya-complete">
            <h2>${albumConfig.shufflePrompt || 'Do you want to shuffle image?'}</h2>
            <p class="muted">${remaining.length} / ${total} photos remaining</p>
            <div class="mya-actions">
              <button class="btn-pink" data-shuffle="yes">Yes</button>
              <button class="mya-btn-sec" data-shuffle="no">No</button>
            </div>
          </div>`;
        body.querySelector('[data-shuffle="yes"]').onclick = () => {
          sessionOrder = buildShuffledOrder(remaining);
          idx = 0;
          draw();
        };
        body.querySelector('[data-shuffle="no"]').onclick = () => {
          sessionOrder = remaining.map((p) => p.id);
          idx = 0;
          draw();
        };
        return;
      }

      if (idx >= remaining.length) idx = 0;
      const photo = feedback?.photo || remaining[idx];
      const displayNum = feedback?.ok ? done : Math.min(total, done + 1);
      syncPhotoSound(photo);
      const src = getPhotoSrc(photo);
      const maxW = albumConfig.maxWrong;
      const pct = Math.min(100, (state.wrongCount / maxW) * 100);

      body.innerHTML = `
        <div class="mya">
          <div class="mya-top">
            <span class="mya-count">Memory ${displayNum} / ${total} • <b>${photo.id}</b></span>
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
                   ${feedback.caption
                     ? (feedback.captionEffect === 'glitch-shake'
                       ? `<p class="mya-caption"><span class="glitch-word glitch-shake" data-text="${feedback.caption.replace(/"/g, '&quot;')}">${feedback.caption}</span></p>`
                       : `<p class="mya-caption">${feedback.caption}</p>`)
                     : ''}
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
            idx = (idx + 1) % Math.max(1, getOrderedRemaining().length);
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
              const isYes = String(photo.answer).toLowerCase() !== 'no';
              const isSaved = isRealMemory(photo);
              const pool = !isYes ? TRAP_NOTES : (isSaved ? CORRECT_NOTES : CORRECT_UNSAVED_NOTES);
              const note = pool[state.collected.length % pool.length];
              feedback = {
                ok: true,
                text: note,
                caption: photo.caption || '',
                captionEffect: photo.captionEffect || (photo.sound === 'tense' ? 'glitch-shake' : ''),
                photo,
              };
              busy = false;
              draw();
            } else {
              state.wrongCount += 1;
              pauseMusic();
              playWrong(state.wrongCount);
              applyGlitch(state.wrongCount);
              saveAlbumState(state);

              if (state.wrongCount >= albumConfig.maxWrong) {
                stopTenseSound();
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
                feedback = { ok: false, text: photo.wrongText || 'Are you sure?', caption: '', photo };
                busy = false;
                draw();
              }
            }
          };
        });
      }
    };

    const onLoad = () => {
      if (!body.isConnected) {
        stopTenseSound();
        return window.removeEventListener('happios:state-loaded', onLoad);
      }
      state = loadAlbumState();
      idx = 0;
      feedback = null;
      sessionOrder = null;
      applyGlitch(state.wrongCount);
      draw();
    };
    window.addEventListener('happios:state-loaded', onLoad);
    draw();
  },
};
