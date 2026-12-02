import { showMenu } from './context-menu.js';

let z = 10;
const open = new Map();

export function openWindow(app) {
  if (open.has(app.id)) return focus(open.get(app.id));

  const win = document.createElement('div');
  win.className = 'window app-window';
  win.style.left = `${120 + open.size * 30}px`;
  win.style.top = `${60 + open.size * 30}px`;
  win.innerHTML = `
    <div class="titlebar">
      <span>${app.icon} ${app.title}</span>
      <div class="controls">
        <button data-act="min">_</button>
        <button data-act="max">□</button>
        <button data-act="close">x</button>
      </div>
    </div>
    <div class="window-body"></div>
    ${["n","s","e","w","ne","nw","se","sw"].map((d) => `<div class="resize-handle ${d}" data-dir="${d}"></div>`).join("")}`;
  win.style.width = `${app.width ?? 480}px`;
  win.style.height = `${app.height ?? 340}px`;

  document.getElementById('window-layer').appendChild(win);
  open.set(app.id, win);
  addTaskbarItem(app, win);
  focus(win);

  app.render(win.querySelector('.window-body'));

  win.querySelector('[data-act=close]').onclick = () => close(app.id);
  win.querySelector('[data-act=max]').onclick = () => toggleMax(win);
  win.querySelector('.titlebar').addEventListener('dblclick', (e) => {
    if (e.target.tagName !== 'BUTTON') toggleMax(win);
  });
  win.querySelectorAll('.resize-handle').forEach((h) => makeResizable(win, h));
  win.querySelector('[data-act=min]').onclick = () => (win.style.display = 'none');
  const minimize = () => (win.style.display = 'none');
  const windowMenu = (e) => showMenu(e, [
    { label: 'Minimize', action: minimize },
    { label: win.classList.contains('maximized') ? 'Restore' : 'Maximize', action: () => toggleMax(win) },
    'sep',
    { label: 'Close', action: () => close(app.id) },
  ]);
  win.querySelector('.titlebar').addEventListener('contextmenu', windowMenu);
  win._menu = windowMenu;
  win.addEventListener('mousedown', () => focus(win));
  makeDraggable(win, win.querySelector('.titlebar'));
}

export function minimizeAll() {
  open.forEach((w) => (w.style.display = 'none'));
}

export function closeAll() {
  [...open.keys()].forEach(close);
}

export function closeWindow(id) {
  close(id);
}

function focus(win) {
  win.style.display = '';
  win.style.zIndex = ++z;
}

function close(id) {
  const wasCam = id === 'secret' && open.get(id)?.querySelector('.cam-wrap');
  open.get(id)?.remove();
  open.delete(id);
  document.querySelector(`[data-task="${id}"]`)?.remove();
  if (wasCam) {
    const desk = document.getElementById('screen-desktop');
    desk?.classList.add('cam-exit-glitch');
    setTimeout(() => desk?.classList.remove('cam-exit-glitch'), 320);
  }
}

function addTaskbarItem(app, win) {
  const btn = document.createElement('button');
  btn.className = 'task-item';
  btn.dataset.task = app.id;
  btn.textContent = `${app.icon} ${app.title}`;
  btn.onclick = () => focus(win);
  btn.addEventListener('contextmenu', (e) => win._menu(e));
  document.getElementById('taskbar-apps').appendChild(btn);
}

function makeDraggable(win, handle) {
  handle.addEventListener('pointerdown', (e) => {
    if (e.target.tagName === 'BUTTON') return;
    const ox = e.clientX - win.offsetLeft;
    const oy = e.clientY - win.offsetTop;
    const move = (ev) => {
      win.style.left = `${ev.clientX - ox}px`;
      win.style.top = `${Math.max(0, ev.clientY - oy)}px`;
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  });
}

function toggleMax(win) {
  if (win.classList.toggle('maximized')) {
    win._prev = { l: win.style.left, t: win.style.top, w: win.style.width, h: win.style.height };
  } else if (win._prev) {
    Object.assign(win.style, { left: win._prev.l, top: win._prev.t, width: win._prev.w, height: win._prev.h });
  }
}

const MIN_W = 260, MIN_H = 160;

function makeResizable(win, handle) {
  handle.addEventListener('pointerdown', (e) => {
    if (win.classList.contains('maximized')) return;
    e.preventDefault();
    e.stopPropagation();
    const dir = handle.dataset.dir;
    const s = { x: e.clientX, y: e.clientY, l: win.offsetLeft, t: win.offsetTop, w: win.offsetWidth, h: win.offsetHeight };
    const maxH = window.innerHeight - 40; // above taskbar
    const move = (ev) => {
      const dx = ev.clientX - s.x, dy = ev.clientY - s.y;
      let { l, t, w, h } = s;
      if (dir.includes('e')) w = Math.max(MIN_W, s.w + dx);
      if (dir.includes('s')) h = Math.min(Math.max(MIN_H, s.h + dy), maxH - t);
      if (dir.includes('w')) { w = Math.max(MIN_W, s.w - dx); l = s.l + s.w - w; }
      if (dir.includes('n')) { h = Math.max(MIN_H, s.h - dy); t = Math.max(0, s.t + s.h - h); h = s.t + s.h - t; }
      Object.assign(win.style, { left: `${l}px`, top: `${t}px`, width: `${w}px`, height: `${h}px` });
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  });
}