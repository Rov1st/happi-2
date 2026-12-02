import { playBootTick } from './sound.js';

const LINES = [
  'Booting happiOS...',
  'Loading memories...',
  'Checking heart connection...',
  'Almost there...',
];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function runBoot() {
  const log = document.getElementById('boot-log');
  const bar = document.getElementById('boot-bar');
  log.textContent = '';
  bar.style.width = '0%';
  for (let i = 0; i < LINES.length; i++) {
    log.textContent += LINES[i] + '\n';
    bar.style.width = `${((i + 1) / LINES.length) * 100}%`;
    playBootTick(i);
    await wait(900);
  }
  await wait(350);
}
