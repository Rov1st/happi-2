import { renOsTwistData, endingGalleryData } from '../../data/bab5-scenes.js';
import { loadStory, saveStory } from '../story.js';
import { captureSnapshot, markChapterCompleted, triggerAutoSave } from '../save-system.js';
import { playClick, playStatic, playDisconnectSfx } from '../sound.js';

const UNLOCKED_KEY = 'happios-endings-unlocked-v1';
const SAFE_SKIP_KEY = 'happios-endings-safeskip-v1';

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function readIdList(key) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(raw) ? raw.map(Number).filter((n) => n >= 1 && n <= 6) : [];
  } catch {
    return [];
  }
}

function writeIdList(key, ids) {
  try {
    const uniq = [...new Set(ids)].sort((a, b) => a - b);
    localStorage.setItem(key, JSON.stringify(uniq));
  } catch {
    // ignore storage quota errors
  }
}

export function getUnlockedEndings() {
  const globalIds = readIdList(UNLOCKED_KEY);
  const s = loadStory();
  const storyIds = Array.isArray(s.flags?.endingUnlocked) ? s.flags.endingUnlocked.map(Number) : [];
  return [...new Set([...globalIds, ...storyIds])].filter((n) => n >= 1 && n <= 6).sort((a, b) => a - b);
}

export function getSafeSkippedEndings() {
  return readIdList(SAFE_SKIP_KEY);
}

export function markSafeSkippedEnding(endingId) {
  const list = getSafeSkippedEndings();
  if (!list.includes(endingId)) {
    list.push(endingId);
    writeIdList(SAFE_SKIP_KEY, list);
  }
  window.dispatchEvent(new CustomEvent('happios:endings-updated'));
}

export function recordEndingUnlockedGlobal(endingId) {
  const globalIds = getUnlockedEndings();
  if (!globalIds.includes(endingId)) globalIds.push(endingId);
  writeIdList(UNLOCKED_KEY, globalIds);

  const s = loadStory();
  s.flags.endingUnlocked = globalIds;
  if (endingId === 1) s.flags.ending1 = true;
  if (endingId === 2) s.flags.ending2 = true;
  s.phase = 'ENDING_DONE';
  saveStory(s, { silent: true });
  markChapterCompleted(5, captureSnapshot(`Bab 5 • Ending ${endingId}`));
  triggerAutoSave(`Bab 5 • Ending ${endingId}`);
  window.dispatchEvent(new CustomEvent('happios:endings-updated'));
  return globalIds;
}

/**
 * Low-poly inline SVG wallpaper depicting Ren's candid distant photo of Iko (used inside REN_OS desktop reveal!).
 */
function makeRenOsWallpaperSvg(mode) {
  if (mode === 'deleted') {
    return `<div class="b5-twist-wp deleted"></div>`;
  }
  return `
    <div class="b5-twist-wp" aria-hidden="true">
      <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="wpSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#19162a"/>
            <stop offset="100%" stop-color="#312445"/>
          </linearGradient>
        </defs>
        <rect width="320" height="180" fill="url(#wpSky)"/>
        <rect x="0" y="122" width="320" height="58" fill="#1e1b29"/>
        <rect x="22" y="42" width="62" height="82" fill="#2a243d"/>
        <rect x="236" y="34" width="66" height="90" fill="#252038"/>
        <rect x="254" y="54" width="16" height="18" fill="#ffd98a" opacity="0.5"/>
        <!-- Candid distant low-poly silhouette of Iko -->
        <circle cx="160" cy="84" r="13" fill="#231c2e"/>
        <rect x="148" y="98" width="24" height="30" rx="3" fill="#e8ebf4" opacity="0.88"/>
        <rect x="150" y="126" width="20" height="22" fill="#5e6a85" opacity="0.88"/>
        <!-- Subtle focus reticle overlay -->
        <path d="M132 62 H144 M132 62 V74 M188 62 H176 M188 62 V74 M132 146 H144 M132 146 V134 M188 146 H176 M188 146 V134"
          stroke="#ff8cb8" stroke-width="1.5" fill="none" opacity="0.72"/>
      </svg>
    </div>`;
}

/**
 * Renders the unified Bagian 12 REN_OS Twist Layer (pull-back / monitor / deleted / offline / closed)
 * followed by the polished Ending Card with Galeri Ending button!
 */
export function showRenOsTwistAndCard(container, { endingId, onBackToMenu, onOpenGallery }) {
  const unlocked = recordEndingUnlockedGlobal(endingId);
  const twist = renOsTwistData.byEnding[endingId] || renOsTwistData.byEnding[1];
  const item = endingGalleryData.items.find((it) => it.id === endingId) || endingGalleryData.items[0];

  container.querySelector('.b5-twist-root')?.remove();
  const root = document.createElement('div');
  root.className = `b5-twist-root mode-${twist.mode}`;
  container.appendChild(root);

  const renderCard = () => {
    const count = getUnlockedEndings().length;
    root.innerHTML = `
      <div class="b5-endcard-box b5-twist-card-in">
        <div class="b5-endcard-badge tone-${esc(item.tone)}">${esc(item.badge)}</div>
        <div class="b5-endcard-name">${esc(item.name.toUpperCase())}</div>
        <div class="b5-endcard-tag">"${esc(item.tagline)}"</div>
        <div class="b5-endcard-renos">${esc(endingGalleryData.renOsPrefix)}${esc(item.renOsNote)}</div>
        <div class="b5-endcard-prog">${esc(endingGalleryData.progressText(count, endingGalleryData.items.length))}</div>
        <div class="b5-endcard-actions">
          <button type="button" class="b5-choice-btn primary" data-tw-gallery>🏆 ${esc(renOsTwistData.openGalleryBtn)}</button>
          <button type="button" class="b5-choice-btn" data-tw-back>${esc(renOsTwistData.backToMenuBtn)}</button>
        </div>
      </div>`;
    root.querySelector('[data-tw-gallery]').onclick = () => {
      playClick();
      onOpenGallery?.();
    };
    root.querySelector('[data-tw-back]').onclick = () => {
      playClick();
      onBackToMenu?.();
    };
  };

  if (twist.mode === 'offline') playDisconnectSfx();
  else playStatic(0.18, 0.045);

  const iconsHtml = twist.icons
    .map((ic) => `<div class="b5-tw-icon">${esc(ic)}</div>`)
    .join('');

  root.innerHTML = `
    <div class="b5-twist-desktop">
      ${makeRenOsWallpaperSvg(twist.mode)}
      <div class="b5-twist-topbar">
        <span class="b5-twist-osname">${esc(renOsTwistData.osName)}</span>
        <span class="b5-twist-target">${esc(renOsTwistData.targetTag)}</span>
      </div>
      <div class="b5-twist-stage">
        <div class="b5-twist-icons">${iconsHtml}</div>
        <div class="b5-twist-win ${twist.mode === 'pullback' ? 'pullback-anim' : ''}">
          <div class="b5-twist-winbar">
            <span>${esc(twist.windowTitle)}</span>
            <span>●</span>
          </div>
          <div class="b5-twist-winbody">
            ${twist.statusLines.map((l) => `<div class="b5-twist-status">${esc(l)}</div>`).join('')}
            <div class="b5-twist-tagline">"${esc(twist.tagline)}"</div>
          </div>
        </div>
      </div>
      <div class="b5-twist-taskbar">
        <span class="b5-twist-wpcap">${esc(twist.wallpaperCaption)}</span>
        <button type="button" class="b5-choice-btn" data-tw-next>${esc(renOsTwistData.continueToCardBtn)}</button>
      </div>
    </div>`;

  root.querySelector('[data-tw-next]').onclick = () => {
    playClick();
    renderCard();
  };

  return { unlocked };
}
