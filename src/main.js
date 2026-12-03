import './css/main.css';
import './css/window.css';
import { runBoot } from './js/boot.js';
import { initDesktop } from './js/desktop.js';
import { closeAll } from './js/window-manager.js';
import { stopMusic } from './js/apps/music.js';
import { clearGlitch } from './js/apps/make-album.js';
import { playClick, playSignIn, playDesktopOpen } from './js/sound.js';

const $ = (id) => document.getElementById(id);
const startMenu = $('start-menu');

const show = (id) => {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  $(id).classList.add('active');
};

const exitFullscreen = () => {
  navigator.keyboard?.unlock?.();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
};

// Keep single-press Esc for in-game pause/pointer-lock; require holding Esc to exit fullscreen (Chromium Keyboard Lock API)
document.addEventListener('fullscreenchange', () => {
  if (document.fullscreenElement) {
    navigator.keyboard?.lock?.(['Escape']).catch(() => {});
  } else {
    navigator.keyboard?.unlock?.();
  }
});

function shutdown() {
  stopMusic();
  clearGlitch();
  exitFullscreen();
  $('screen-off').hidden = false;
  window.close(); // works only if the tab was opened by script; otherwise fallback below
  setTimeout(() => { location.href = 'about:blank'; }, 1200);
}

function logout() {
  stopMusic();
  clearGlitch();
  startMenu.hidden = true;
  closeAll();
  exitFullscreen();
  show('screen-login');
}

$('btn-signin').addEventListener('click', async () => {
  playSignIn();
  document.documentElement.requestFullscreen?.().catch(() => {});
  show('screen-boot');
  await runBoot();
  show('screen-desktop');
  playDesktopOpen();
  initDesktop();
});

$('btn-shutdown-login').addEventListener('click', shutdown);
$('btn-shutdown').addEventListener('click', shutdown);
$('btn-logout').addEventListener('click', logout);

document.querySelector('.start-btn').addEventListener('click', (e) => {
  e.stopPropagation();
  startMenu.hidden = !startMenu.hidden;
});
document.addEventListener('click', () => { startMenu.hidden = true; });
document.addEventListener('click', (e) => {
  const hit = e.target.closest('button, .mp-list li[data-i]');
  if (hit && hit.id !== 'btn-signin') playClick();
}, true);
