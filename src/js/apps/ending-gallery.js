import { endingGalleryData, computeEndingBand } from '../../data/bab5-scenes.js';
import { DEFAULT_STORY, loadStory, saveStory, unlockCamera } from '../story.js';
import { openWindow, closeWindow } from '../window-manager.js';
import { secretApp } from './secret.js';
import {
  getUnlockedEndings,
  getSafeSkippedEndings,
  markSafeSkippedEnding,
} from './bab5-renos-twist.js';
import { playClick } from '../sound.js';

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function launchEndingReplay(item) {
  unlockCamera();
  const prev = loadStory();
  const nextFlags = {
    ...DEFAULT_STORY().flags,
    ...prev.flags,
    mcbRestored: true,
    forcedBand: item.replayBand,
    ...(item.id === 6 ? { foundLaptopEasterEgg: true } : {}),
  };
  nextFlags.endingBand = computeEndingBand(nextFlags);
  const s = {
    ...DEFAULT_STORY(),
    chapter: 5,
    phase: item.replayPhase,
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
  closeWindow('ending-gallery');
  closeWindow('secret');
  saveStory(s);
  openWindow(secretApp);
}

/**
 * Bagian 15.6 — Galeri Ending (6 Ending, status terbuka/terkunci, petunjuk samar,
 * dan opsi melompati ending gelap ke ringkasan aman!).
 */
export const endingGalleryApp = {
  id: 'ending-gallery',
  icon: '🏆',
  title: endingGalleryData.appTitle,
  width: 580,
  height: 490,
  render(body) {
    const draw = () => {
      const unlocked = new Set(getUnlockedEndings());
      const safeSkipped = new Set(getSafeSkippedEndings());
      const total = endingGalleryData.items.length;

      body.innerHTML = `
        <div class="eg-wrap">
          <div class="eg-head">
            <div>
              <h3 class="eg-title">${esc(endingGalleryData.header)}</h3>
              <p class="eg-sub">${esc(endingGalleryData.subtitle)}</p>
            </div>
            <div class="eg-prog">${esc(endingGalleryData.progressText(unlocked.size, total))}</div>
          </div>
          <div class="eg-grid">
            ${endingGalleryData.items
              .map((it) => {
                const isUnlocked = unlocked.has(it.id);
                const isSafe = safeSkipped.has(it.id);
                const showName = isUnlocked || isSafe || !it.secret;
                const statusLabel = isUnlocked
                  ? `✓ ${endingGalleryData.unlockedLabel}`
                  : isSafe
                    ? `🛡️ ${endingGalleryData.safeSkippedLabel}`
                    : `🔒 ${endingGalleryData.lockedLabel}`;
                return `
                  <div class="eg-card ${isUnlocked ? 'unlocked' : isSafe ? 'safe' : 'locked'} tone-${esc(it.tone)}">
                    <div class="eg-card-top">
                      <span class="eg-badge">${esc(it.badge)}</span>
                      <span class="eg-status">${esc(statusLabel)}</span>
                    </div>
                    <div class="eg-name">${esc(showName ? it.name : '??? (Secret)')}</div>
                    ${
                      isUnlocked
                        ? `<div class="eg-tag">"${esc(it.tagline)}"</div>
                           <p class="eg-desc">${esc(it.summary)}</p>
                           <p class="eg-renos"><strong>${esc(endingGalleryData.renOsPrefix)}</strong>${esc(it.renOsNote)}</p>`
                        : isSafe
                          ? `<p class="eg-desc eg-safe-txt">${esc(it.safeSummary || it.summary)}</p>
                             <p class="eg-renos"><strong>${esc(endingGalleryData.renOsPrefix)}</strong>${esc(it.renOsNote)}</p>`
                          : `<p class="eg-hint"><strong>${esc(endingGalleryData.hintPrefix)}</strong>${esc(it.hint)}</p>`
                    }
                    <div class="eg-actions">
                      ${
                        !isUnlocked && !isSafe && it.warn
                          ? `<button type="button" class="eg-btn safe-btn" data-eg-safe="${it.id}">${esc(endingGalleryData.skipDarkBtn)}</button>`
                          : ''
                      }
                      ${
                        isUnlocked
                          ? `<button type="button" class="eg-btn replay-btn" data-eg-replay="${it.id}">${esc(endingGalleryData.replayBtn)}</button>`
                          : ''
                      }
                    </div>
                  </div>`;
              })
              .join('')}
          </div>
        </div>`;

      body.querySelectorAll('[data-eg-safe]').forEach((btn) => {
        btn.onclick = () => {
          playClick();
          markSafeSkippedEnding(Number(btn.dataset.egSafe));
          draw();
        };
      });
      body.querySelectorAll('[data-eg-replay]').forEach((btn) => {
        btn.onclick = () => {
          playClick();
          const it = endingGalleryData.items.find((x) => x.id === Number(btn.dataset.egReplay));
          if (it) launchEndingReplay(it);
        };
      });
    };

    const onSync = () => {
      if (!body.isConnected) {
        window.removeEventListener('happios:endings-updated', onSync);
        return;
      }
      draw();
    };
    window.addEventListener('happios:endings-updated', onSync);
    draw();
  },
};

export function openEndingGallery() {
  openWindow(endingGalleryApp);
}
