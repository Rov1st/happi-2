import { openWindow, closeAll, minimizeAll } from './window-manager.js';
import { apps } from './apps/index.js';
import { handleSearch } from './easter-egg.js';
import { showMenu } from './context-menu.js';
import { loadStory } from './story.js';
import { openEndingGallery } from './apps/ending-gallery.js';

let started = false;
const STORAGE_KEY = 'happios-icon-grid';
const PAD = 16;

const aboutApp = {
  id: 'about', icon: '🖥️', title: 'About happiOS', width: 320, height: 230,
  render(body) {
    body.innerHTML = `
      <div class="about">
        <h2>happiOS</h2>
        <p>Version 1.0.0</p>
        <p>Built for one user only.</p>
        <p class="muted">Uptime since sign in: <span class="uptime">0m</span></p>
      </div>`;
    const t0 = Date.now();
    const el = body.querySelector('.uptime');
    const id = setInterval(() => {
      if (!el.isConnected) return clearInterval(id);
      el.textContent = `${Math.floor((Date.now() - t0) / 60000)}m`;
    }, 5000);
  },
};

function propertiesApp(app) {
  return {
    id: `props-${app.id}`, icon: app.icon, title: `${app.title} — Properties`, width: 300, height: 230,
    render(body) {
      body.innerHTML = `
        <table class="props">
          <tr><td>Name</td><td>${app.title}</td></tr>
          <tr><td>Type</td><td>${app.title.endsWith('.exe') ? 'Application' : app.title.endsWith('.txt') ? 'Text Document' : 'Folder'}</td></tr>
          <tr><td>Location</td><td>C:\\Users\\you\\Desktop</td></tr>
          <tr><td>Created</td><td>${new Date().toLocaleDateString('id-ID')}</td></tr>
        </table>`;
    },
  };
}

function loadGrid() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
  catch { return {}; }
}

function saveGrid(grid) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(grid)); } catch {}
}

export function initDesktop() {
  if (started) return;
  started = true;

  const iconsEl = document.getElementById('desktop-icons');
  const grid = loadGrid();
  const iconEls = new Map();

  const cellSize = () => (iconsEl.classList.contains('large') ? { w: 112, h: 104 } : { w: 92, h: 88 });
  const bounds = () => {
    const { w, h } = cellSize();
    const cols = Math.max(1, Math.floor((iconsEl.clientWidth - PAD * 2) / w));
    const rows = Math.max(1, Math.floor((iconsEl.clientHeight - PAD * 2) / h));
    return { w, h, cols, rows };
  };

  const applyPos = (id) => {
    const el = iconEls.get(id);
    const pos = grid[id];
    if (!el || !pos) return;
    const { w, h } = cellSize();
    el.style.left = `${PAD + pos.col * w}px`;
    el.style.top = `${PAD + pos.row * h}px`;
  };

  const assignDefaultPositions = (list, force = false) => {
    const { rows } = bounds();
    const taken = new Set(force ? [] : Object.values(grid).map((p) => `${p.col},${p.row}`));
    let col = 0, row = 0;
    const nextFree = () => {
      while (taken.has(`${col},${row}`)) {
        if (++row >= rows) { row = 0; col++; }
      }
      taken.add(`${col},${row}`);
      return { col, row };
    };
    list.forEach((app) => {
      if (force || !grid[app.id]) grid[app.id] = nextFree();
      applyPos(app.id);
    });
    saveGrid(grid);
  };

  const makeIconDraggable = (el, app) => {
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const sx = e.clientX, sy = e.clientY;
      const ox = el.offsetLeft, oy = el.offsetTop;
      let dragging = false;

      const move = (ev) => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (!dragging && Math.hypot(dx, dy) < 5) return;
        if (!dragging) {
          dragging = true;
          el.classList.add('dragging');
        }
        const maxX = Math.max(0, iconsEl.clientWidth - el.offsetWidth);
        const maxY = Math.max(0, iconsEl.clientHeight - el.offsetHeight);
        el.style.left = `${Math.min(maxX, Math.max(0, ox + dx))}px`;
        el.style.top = `${Math.min(maxY, Math.max(0, oy + dy))}px`;
      };

      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        if (!dragging) return;
        el.classList.remove('dragging');
        const { w, h, cols, rows } = bounds();
        const col = Math.min(cols - 1, Math.max(0, Math.round((el.offsetLeft - PAD) / w)));
        const row = Math.min(rows - 1, Math.max(0, Math.round((el.offsetTop - PAD) / h)));
        const prev = grid[app.id];
        // If another icon occupies the target cell, swap them cleanly
        const otherId = Object.keys(grid).find((id) => id !== app.id && grid[id].col === col && grid[id].row === row);
        if (otherId) {
          grid[otherId] = { ...prev };
          applyPos(otherId);
        }
        grid[app.id] = { col, row };
        applyPos(app.id);
        saveGrid(grid);
      };

      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    });
  };

  const setIconContent = (el, app) => {
    const n = app.badge?.() || 0;
    el.innerHTML = `
      <span class="icon-wrap">
        <span class="icon">${app.icon}</span>
        ${n ? `<span class="icon-badge">${n}</span>` : ''}
      </span>
      <span class="label">${app.title}</span>`;
  };

  const renderIcons = (list) => {
    iconsEl.innerHTML = '';
    iconEls.clear();
    list.forEach((app) => {
      const el = document.createElement('button');
      el.className = 'desktop-icon';
      setIconContent(el, app);
      el.addEventListener('dblclick', () => openWindow(app));
      el.addEventListener('contextmenu', (e) => showMenu(e, [
        { label: 'Open', action: () => openWindow(app) },
        'sep',
        { label: 'Properties', action: () => openWindow(propertiesApp(app)) },
      ]));
      makeIconDraggable(el, app);
      iconsEl.appendChild(el);
      iconEls.set(app.id, el);
    });
    assignDefaultPositions(list);
  };
  renderIcons(apps);

  window.addEventListener('happios:apps-changed', () => {
    apps.forEach((app) => {
      const el = iconEls.get(app.id);
      if (el) setIconContent(el, app);
    });
  });

  const relayoutAll = () => apps.forEach((a) => applyPos(a.id));
  window.addEventListener('resize', relayoutAll);

  // Sync desktop icon positions & show subtle tray indicator on save/load
  window.addEventListener('happios:state-loaded', () => {
    const loaded = loadGrid();
    Object.keys(grid).forEach((k) => delete grid[k]);
    Object.assign(grid, loaded);
    assignDefaultPositions(apps);
  });

  const tray = document.querySelector('.tray');
  let saveBadgeTimer;
  window.addEventListener('happios:autosaved', () => {
    let badge = tray.querySelector('.autosave-badge');
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'autosave-badge';
      tray.prepend(badge);
    }
    badge.textContent = '💾 Saved';
    badge.classList.add('show');
    clearTimeout(saveBadgeTimer);
    saveBadgeTimer = setTimeout(() => badge.classList.remove('show'), 1400);
  });

  const refresh = () => {
    iconsEl.classList.add('refreshing');
    setTimeout(() => iconsEl.classList.remove('refreshing'), 250);
  };

  document.getElementById('screen-desktop').addEventListener('contextmenu', (e) => {
    if (e.target.closest('.window, .taskbar, .desktop-icon, .start-menu')) return;
    const large = iconsEl.classList.contains('large');
    showMenu(e, [
      { label: 'Refresh', action: refresh },
      { label: large ? 'Small icons' : 'Large icons', action: () => { iconsEl.classList.toggle('large'); relayoutAll(); } },
      { label: 'Sort by name', action: () => assignDefaultPositions([...apps].sort((a, b) => a.title.localeCompare(b.title)), true) },
      'sep',
      { label: 'Show desktop', action: minimizeAll },
      { label: 'Close all windows', action: closeAll },
      'sep',
      { label: '🏆 Galeri Ending', action: () => openEndingGallery() },
      { label: 'About happiOS', action: () => openWindow(aboutApp) },
    ]);
  });

  document.getElementById('btn-gallery')?.addEventListener('click', () => {
    openEndingGallery();
  });

  const desktopEl = document.getElementById('screen-desktop');
  const wpUrl = `${import.meta.env.BASE_URL || './'}assets/wallpapers/city.jpg`;
  desktopEl.style.backgroundImage = `url('${wpUrl}'), linear-gradient(180deg, var(--bg-top), var(--bg-bottom))`;
  const clock = document.getElementById('clock');
  const syncOsEnvironment = () => {
    const s = loadStory();
    const d = new Date();
    const timeStr = s.timeLabel
      ? s.timeLabel.replace('.', ':')
      : d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    clock.textContent = `${timeStr} • ${d.toLocaleDateString('id-ID')}`;

    desktopEl.classList.remove('os-morning', 'os-afternoon', 'os-night', 'os-late');
    if (s.timeLabel === '02.47') desktopEl.classList.add('os-late');
    else if (s.dayPeriod === 'afternoon') desktopEl.classList.add('os-afternoon');
    else if (s.timeOfDay === 'morning') desktopEl.classList.add('os-morning');
    else desktopEl.classList.add('os-night');
  };
  syncOsEnvironment();
  setInterval(syncOsEnvironment, 10_000);
  window.addEventListener('happios:story-updated', syncOsEnvironment);
  window.addEventListener('happios:state-loaded', syncOsEnvironment);

  document.getElementById('search').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleSearch(e.target);
  });
}
