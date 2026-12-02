import { isCameraUnlocked, unlockCamera, loadStory } from '../story.js';
import { openWindow, closeWindow } from '../window-manager.js';
import { renderCamera } from './camera.js';
import { playCorrect, playWrong } from '../sound.js';
import { triggerAutoSave } from '../save-system.js';

const PASSWORD = 'camera';

function renderLock(body) {
  body.classList.add('lock-body');
  body.closest('.app-window')?.classList.add('win-glitch');
  body.innerHTML = `
    <div class="lock">
      <div class="lock-title glitch-word" data-text="ACCESS RESTRICTED">ACCESS RESTRICTED</div>
      <p class="lock-sub">enter password_</p>
      <form class="lock-form" autocomplete="off">
        <input class="lock-input" type="password" maxlength="24" spellcheck="false" />
        <button class="lock-btn" type="submit">ENTER</button>
      </form>
      <div class="lock-msg"></div>
    </div>`;

  const input = body.querySelector('.lock-input');
  const msg = body.querySelector('.lock-msg');
  let busy = false;
  setTimeout(() => input.focus(), 50);

  body.querySelector('.lock-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (busy) return;
    const val = input.value.trim().toLowerCase();
    if (!val) return;

    if (val === PASSWORD) {
      const s = loadStory();
      if (s.waiting !== 'selfie' && !isCameraUnlocked()) {
        msg.className = 'lock-msg';
        void msg.offsetWidth;
        msg.className = 'lock-msg err';
        msg.textContent = 'LOCKED — READ CHATCAT.EXE';
        input.value = '';
        playWrong(1);
        return;
      }
      busy = true;
      msg.className = 'lock-msg ok';
      msg.textContent = 'ACCESS GRANTED';
      playCorrect();
      setTimeout(() => {
        unlockCamera();
        triggerAutoSave('???.exe • Camera unlocked');
        closeWindow('secret');
        openWindow(secretApp);
      }, 1000);
    } else {
      msg.className = 'lock-msg';
      void msg.offsetWidth; // restart shake animation
      msg.className = 'lock-msg err';
      msg.textContent = 'ACCESS DENIED';
      input.value = '';
      playWrong(1);
    }
  });
}

export const secretApp = {
  id: 'secret',
  get icon() { return isCameraUnlocked() ? '📷' : '❓'; },
  get title() { return isCameraUnlocked() ? 'Camera.exe' : '???.exe'; },
  get width() { return isCameraUnlocked() ? 720 : 400; },
  get height() { return isCameraUnlocked() ? 470 : 300; },
  render(body) {
    if (isCameraUnlocked()) renderCamera(body);
    else renderLock(body);
  },
};
