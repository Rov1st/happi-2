import { openWindow, closeWindow } from '../window-manager.js';
import { playCorrect, playWrong } from '../sound.js';
import { chatChapters } from '../../data/chatcat/index.js';
import { DEFAULT_STORY, DEFAULT_FLAGS, resetStory, saveStory, unlockCamera } from '../story.js';
import { chatcatApp } from './chatcat.js';
import {
  CHAPTER_LIST,
  getChapterSaves,
  getManualSlots,
  saveManualSlot,
  deleteManualSlot,
  getAutoSlots,
  restoreSnapshot,
  resetAllProgress,
} from '../save-system.js';

const PAGES = 3; // 3 manual pages x 6 slots = 18 manual slots (+ Chapter page -1, Auto page 0)
const PER_PAGE = 6;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function fmtDate(ts) {
  const d = new Date(ts);
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${MONTHS[d.getMonth()]} ${dd}, ${hh}:${mm}`;
}

let currentMode = 'load'; // 'save' | 'load'
let currentPage = -1; // -1 = Chapter, 0 = Auto, 1..PAGES = manual
let activeDraw = null;

export const saveLoadApp = {
  id: 'save-load',
  icon: '💾',
  title: 'Save / Load',
  width: 620,
  height: 440,
  render(body) {
    body.classList.add('sl-body');
    let toast = '';
    let toastTimer;
    let confirmReset = false;
    let resetTimer;

    const showToast = (msg) => {
      toast = msg;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { toast = ''; if (body.isConnected) draw(); }, 1800);
      draw();
    };

    const draw = () => {
      const isChapter = currentPage === -1;
      const isAuto = currentPage === 0;
      const manual = getManualSlots();
      const autos = getAutoSlots();
      const chSaves = getChapterSaves();

      let cards = '';
      if (isChapter) {
        cards = CHAPTER_LIST.map((c) => {
          const unlocked = chSaves.unlocked.includes(c.key);
          const completed = c.num > 0 && chSaves.completed.includes(c.num);
          const snap = chSaves.snapshots[c.key];
          const prevLabel = c.num <= 1 ? 'Prolog' : `Bab ${c.num - 1}`;
          return `
            <div class="sl-card ${unlocked ? 'filled' : 'locked'}" data-ch="${c.key}" data-num="${c.num}">
              <div class="sl-thumb">
                ${unlocked
                  ? `<div class="sl-snap-preview">
                       <div class="sl-snap-label">${c.title}</div>
                       <div class="sl-snap-stats">${completed ? '✓ Tamat' : c.num === 0 ? 'Mulai dari awal' : ' Terbuka'}</div>
                     </div>`
                  : `<div class="sl-empty">Terkunci<br/><small>Selesaikan ${prevLabel}</small></div>`}
              </div>
              <div class="sl-tag">
                <span>${unlocked ? (snap ? fmtDate(snap.time) : 'Ready') : 'Locked'}</span>
                ${completed ? `<span class="sl-ch-done">✓</span>` : ''}
              </div>
            </div>`;
        }).join('');
      } else {
        cards = Array.from({ length: PER_PAGE }, (_, i) => {
          const slotNum = isAuto ? `A${i + 1}` : (currentPage - 1) * PER_PAGE + i + 1;
          const snap = isAuto ? autos[i] : manual[slotNum];
          const empty = !snap;
          const thumb = snap?.meta?.lastPhotoFile
            ? `<img src="./assets/photos/${snap.meta.lastPhotoFile}" alt="" />`
            : snap
              ? `<div class="sl-snap-preview">
                   <div class="sl-snap-label">${snap.label}</div>
                   <div class="sl-snap-stats">Album ${snap.meta.albumCount}/${snap.meta.albumTotal} • ERR ${snap.meta.wrongCount}</div>
                 </div>`
              : `<div class="sl-empty">Empty Slot</div>`;

          return `
            <div class="sl-card ${empty ? 'empty' : 'filled'}" data-slot="${slotNum}" data-auto="${isAuto ? 1 : 0}">
              <div class="sl-thumb">${thumb}</div>
              <div class="sl-tag">
                <span>${slotNum}. ${snap ? fmtDate(snap.time) : '---'}</span>
                ${!isAuto && snap ? `<button class="sl-del" data-del="${slotNum}" title="Delete">×</button>` : ''}
              </div>
            </div>`;
        }).join('');
      }

      const pageLabel = isChapter ? 'Chapter Checkpoints' : isAuto ? 'Auto-Save Slots' : `Page ${currentPage}`;

      body.innerHTML = `
        <div class="sl">
          <div class="sl-header">
            <div class="sl-tabs">
              <button class="sl-tab ${currentMode === 'save' ? 'active' : ''}" data-mode="save">Save Game</button>
              <button class="sl-tab ${currentMode === 'load' ? 'active' : ''}" data-mode="load">Load Game</button>
            </div>
            <span class="sl-toast">${toast || pageLabel}</span>
          </div>

          <div class="sl-grid">${cards}</div>

          <div class="sl-pager">
            <button class="sl-reset ${confirmReset ? 'confirm' : ''}" data-reset title="Reset current OS progress">${confirmReset ? 'Sure?' : 'Reset'}</button>
            <button class="sl-nav" data-step="-1" ${currentPage <= -1 ? 'disabled' : ''}>◀</button>
            <button class="sl-pg ${currentPage === -1 ? 'active' : ''}" data-page="-1">Chapter</button>
            <button class="sl-pg ${currentPage === 0 ? 'active' : ''}" data-page="0">Auto</button>
            ${Array.from({ length: PAGES }, (_, i) => i + 1)
              .map((p) => `<button class="sl-pg ${currentPage === p ? 'active' : ''}" data-page="${p}">${p}</button>`)
              .join('')}
            <button class="sl-nav" data-step="1" ${currentPage >= PAGES ? 'disabled' : ''}>▶</button>
          </div>
        </div>`;

      body.querySelector('[data-reset]').onclick = () => {
        if (!confirmReset) {
          confirmReset = true;
          clearTimeout(resetTimer);
          resetTimer = setTimeout(() => { confirmReset = false; if (body.isConnected) draw(); }, 3000);
          showToast('Click "Sure?" to reset progress.');
          return;
        }
        confirmReset = false;
        clearTimeout(resetTimer);
        closeWindow('secret');
        resetAllProgress();
        playCorrect();
        showToast('Progress reset!');
      };

      body.querySelectorAll('.sl-tab').forEach((b) => {
        b.onclick = () => {
          currentMode = b.dataset.mode;
          if (currentMode === 'save' && currentPage <= 0) currentPage = 1;
          draw();
        };
      });

      body.querySelectorAll('.sl-pg').forEach((b) => {
        b.onclick = () => { currentPage = Number(b.dataset.page); draw(); };
      });
      body.querySelectorAll('.sl-nav').forEach((b) => {
        b.onclick = () => {
          currentPage = Math.max(-1, Math.min(PAGES, currentPage + Number(b.dataset.step)));
          draw();
        };
      });

      body.querySelectorAll('.sl-del').forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          deleteManualSlot(b.dataset.del);
          showToast(`Slot ${b.dataset.del} deleted.`);
        };
      });

      // Chapter cards click handler
      body.querySelectorAll('.sl-card[data-ch]').forEach((card) => {
        card.onclick = () => {
          const chKey = card.dataset.ch;
          const chNum = Number(card.dataset.num);
          const chData = getChapterSaves();
          if (!chData.unlocked.includes(chKey)) {
            playWrong(1);
            return showToast('Terkunci — selesaikan bab sebelumnya dulu.');
          }
          if (currentMode === 'save') {
            return showToast('Chapter tersimpan otomatis saat tidur di kasur.');
          }
          if (chKey === 'prolog') {
            closeWindow('secret');
            resetStory();
            window.dispatchEvent(new CustomEvent('happios:apps-changed'));
            window.dispatchEvent(new CustomEvent('happios:state-loaded', { detail: null }));
            playCorrect();
            return showToast('Loaded Prolog!');
          }
          if (chNum > 1 && !chatChapters[chNum]) {
            playCorrect();
            return showToast(`Bab ${chNum} sudah terbuka! (Cerita Bab ${chNum} menyusul)`);
          }
          const snap = chData.snapshots[chKey];
          closeWindow('secret');
          closeWindow('chatcat');
          if (snap) {
            restoreSnapshot(snap);
          }
          // Pastikan Load Chapter selalu mulai dari AWAL bab yang dipilih (bukan dari tengah/akhir bab!)
          if (chNum >= 2) {
            unlockCamera();
            const carriedFlags = { ...DEFAULT_FLAGS(), ...(snap?.data?.chatcat?.flags || {}) };
            const startState = {
              ...DEFAULT_STORY(),
              chapter: chNum,
              phase: chNum === 2 ? 'PAGI_RUMAH' : 'PAGI_CHAT',
              timeLabel: chNum === 2 ? '06.12' : '06.30',
              ptr: 0,
              flags: carriedFlags,
              log: [],
              waiting: null,
              unread: true,
              done: false,
              slept: false,
              timeOfDay: 'morning',
              curtainsOpen: false,
            };
            saveStory(startState);
            window.dispatchEvent(new CustomEvent('happios:state-loaded', { detail: snap || null }));
            openWindow(chatcatApp);
          }
          playCorrect();
          showToast(`Loaded Awal Bab ${chNum}!`);
        };
      });

      // Auto & Manual cards click handler
      body.querySelectorAll('.sl-card[data-slot]').forEach((card) => {
        card.onclick = () => {
          const auto = card.dataset.auto === '1';
          const slot = card.dataset.slot;
          if (currentMode === 'save') {
            if (auto) return showToast('Auto slots save automatically.');
            saveManualSlot(slot, `Slot ${slot}`);
            playCorrect();
            showToast(`Saved to Slot ${slot}!`);
          } else {
            const snap = auto ? getAutoSlots()[Number(slot.slice(1)) - 1] : getManualSlots()[slot];
            if (!snap) return;
            restoreSnapshot(snap);
            playCorrect();
            showToast(`Loaded ${slot}!`);
          }
        };
      });
    };

    activeDraw = draw;
    const onSync = () => {
      if (!body.isConnected) return window.removeEventListener('happios:autosaved', onSync);
      if (currentPage <= 0) draw();
    };
    window.addEventListener('happios:autosaved', onSync);
    draw();
  },
};

export function openSaveLoad(mode = 'load') {
  currentMode = mode === 'save' ? 'save' : 'load';
  if (currentMode === 'save' && currentPage <= 0) currentPage = 1;
  openWindow(saveLoadApp);
  activeDraw?.();
}
