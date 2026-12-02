import { playlist } from '../../data/playlist.js';

// Satu audio global supaya musik tetap jalan walau window ditutup/minimize
const audio = new Audio();
let index = 0;
let ui = null; // referensi elemen window yang sedang terbuka

const fmt = (s) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');

function load(i, autoplay = true) {
  if (!playlist.length) return;
  index = (i + playlist.length) % playlist.length;
  audio.src = playlist[index].src;
  if (autoplay) audio.play().catch(() => {});
  sync();
}

function toggle() {
  if (!playlist.length) return;
  if (!audio.src) return load(index);
  audio.paused ? audio.play().catch(() => {}) : audio.pause();
}

function sync() {
  if (!ui?.isConnected) return;
  const t = playlist[index];
  const $ = (s) => ui.querySelector(s);
  $('.mp-title').textContent = t?.title ?? 'No songs yet';
  $('.mp-artist').textContent = t?.artist ?? 'Add songs in src/data/playlist.js';
  const cover = $('.mp-cover');
  cover.style.backgroundImage = t?.cover ? `url("${t.cover}")` : '';
  cover.classList.toggle('empty', !t?.cover);
  $('.mp-play').textContent = audio.paused ? '▶' : '❚❚';
  ui.querySelectorAll('.mp-list li').forEach((li, i) => li.classList.toggle('active', i === index));
  syncTime();
}

function syncTime() {
  if (!ui?.isConnected) return;
  const d = audio.duration || 0;
  ui.querySelector('.mp-seek').value = d ? (audio.currentTime / d) * 1000 : 0;
  ui.querySelector('.mp-cur').textContent = fmt(audio.currentTime);
  ui.querySelector('.mp-dur').textContent = fmt(d);
}

audio.addEventListener('timeupdate', syncTime);
audio.addEventListener('loadedmetadata', syncTime);
audio.addEventListener('play', sync);
audio.addEventListener('pause', sync);
audio.addEventListener('ended', () => load(index + 1));

export function stopMusic() {
  audio.muted = false;
  audio.pause();
  audio.currentTime = 0;
}

// Pause music (won't resume until user presses Play again)
export function pauseMusic() {
  audio.pause();
}

// Mute/unmute music during horror or tense sequences (reusable by Chatcat, ???.exe, etc.)
export function setMusicMuted(muted) {
  audio.muted = !!muted;
}

export const musicApp = {
  id: 'music',
  icon: '🎵',
  title: 'Music.exe',
  width: 520,
  height: 360,
  render(body) {
    body.classList.add('mp-body');
    body.innerHTML = `
      <div class="mp">
        <div class="mp-now">
          <div class="mp-cover empty"></div>
          <div class="mp-info">
            <div class="mp-title"></div>
            <div class="mp-artist"></div>
            <div class="mp-time">
              <span class="mp-cur">0:00</span>
              <input class="mp-seek" type="range" min="0" max="1000" value="0" />
              <span class="mp-dur">0:00</span>
            </div>
            <div class="mp-controls">
              <button class="mp-prev" title="Previous">⏮</button>
              <button class="mp-play" title="Play/Pause">▶</button>
              <button class="mp-next" title="Next">⏭</button>
              <input class="mp-vol" type="range" min="0" max="1" step="0.01" title="Volume" />
            </div>
          </div>
        </div>
        <ol class="mp-list">
          ${playlist.length
            ? playlist.map((t, i) => `<li data-i="${i}"><span>${t.title}</span><span class="muted">${t.artist}</span></li>`).join('')
            : '<li class="muted">Playlist kosong</li>'}
        </ol>
      </div>`;
    ui = body;
    const $ = (s) => body.querySelector(s);
    $('.mp-play').onclick = toggle;
    $('.mp-prev').onclick = () => (audio.currentTime > 3 ? (audio.currentTime = 0) : load(index - 1));
    $('.mp-next').onclick = () => load(index + 1);
    $('.mp-seek').oninput = (e) => audio.duration && (audio.currentTime = (e.target.value / 1000) * audio.duration);
    $('.mp-vol').value = audio.volume;
    $('.mp-vol').oninput = (e) => (audio.volume = e.target.value);
    body.querySelectorAll('.mp-list li[data-i]').forEach((li) => (li.ondblclick = () => load(+li.dataset.i)));
    sync();
  },
};
