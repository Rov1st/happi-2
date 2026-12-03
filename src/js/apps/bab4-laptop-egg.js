import { bab4LaptopEasterEgg } from '../../data/bab4-scenes.js';
import { loadStory, saveStory, addEvidence } from '../story.js';
import { playClick, playStatic } from '../sound.js';

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Low-poly distant candid thumbnail SVG of Ren (short black hair, black glasses, charcoal blazer + black turtleneck)
function renderLowPolyRenThumb(sceneKey) {
  const palettes = {
    gate:       { bg: '#6e8db5', floor: '#4f5568', prop: '#d6d2c8', renX: 78, renS: 0.78, back: false },
    hall:       { bg: '#5a5568', floor: '#7a7267', prop: '#c5b89e', renX: 66, renS: 0.85, back: true },
    street:     { bg: '#4e5d7a', floor: '#3e4250', prop: '#6f8764', renX: 92, renS: 0.72, back: true },
    silhouette: { bg: '#26293d', floor: '#1b1d2b', prop: '#ffe199', renX: 74, renS: 0.82, back: false },
    crop:       { bg: '#736580', floor: '#51475c', prop: '#e0d6ec', renX: 74, renS: 1.05, back: false },
    canteen:    { bg: '#695c54', floor: '#4d4642', prop: '#b59a7a', renX: 54, renS: 0.76, back: false },
    rain:       { bg: '#2f3d52', floor: '#242c3b', prop: '#84a2c4', renX: 84, renS: 0.8,  back: true },
    night:      { bg: '#151828', floor: '#10121f', prop: '#3c4359', renX: 74, renS: 0.88, back: true },
  };
  const p = palettes[sceneKey] || palettes.gate;
  const rx = p.renX;
  const sc = p.renS;

  const extra =
    sceneKey === 'gate'
      ? `<rect x="18" y="20" width="10" height="58" fill="${p.prop}"/><rect x="122" y="20" width="10" height="58" fill="${p.prop}"/><rect x="14" y="14" width="122" height="9" fill="#b4bac8"/>`
      : sceneKey === 'silhouette'
        ? `<rect x="44" y="8" width="4" height="72" fill="#464b5c"/><circle cx="46" cy="14" r="14" fill="${p.prop}" opacity="0.24"/><circle cx="46" cy="14" r="4" fill="${p.prop}"/>`
        : sceneKey === 'rain'
          ? `<g stroke="${p.prop}" stroke-width="1" opacity="0.45"><line x1="20" y1="8" x2="14" y2="30"/><line x1="56" y1="12" x2="50" y2="36"/><line x1="110" y1="6" x2="104" y2="28"/><line x1="132" y1="22" x2="126" y2="48"/></g>`
          : sceneKey === 'crop'
            ? `<rect x="10" y="8" width="130" height="78" fill="none" stroke="#ff9bc2" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.65"/>`
            : `<rect x="12" y="24" width="28" height="50" fill="${p.prop}" opacity="0.32"/><rect x="108" y="18" width="32" height="56" fill="${p.prop}" opacity="0.28"/>`;

  const faceSvg = p.back
    ? ''
    : `<rect x="-7" y="-26" width="14" height="14" fill="#f2d8ca"/>
       <rect x="-7" y="-27" width="14" height="5" fill="#1b1826"/>
       <rect x="-6" y="-21" width="5" height="3.2" fill="none" stroke="#16171d" stroke-width="1.2"/>
       <rect x="1" y="-21" width="5" height="3.2" fill="none" stroke="#16171d" stroke-width="1.2"/>
       <line x1="-1" y1="-19.5" x2="1" y2="-19.5" stroke="#16171d" stroke-width="1"/>`;

  return `
    <svg viewBox="0 0 150 94" aria-hidden="true">
      <rect width="150" height="94" fill="${p.bg}"/>
      <rect y="64" width="150" height="30" fill="${p.floor}"/>
      ${extra}
      <g transform="translate(${rx}, 74) scale(${sc})">
        <rect x="-8" y="-28" width="16" height="16" fill="#1b1826"/>
        ${faceSvg}
        <rect x="-4" y="-13" width="8" height="4" fill="#222229"/>
        <rect x="-12" y="-10" width="24" height="24" fill="#363842"/>
        <rect x="-4" y="-10" width="8" height="24" fill="#222229"/>
        <rect x="-10" y="14" width="8" height="18" fill="#18191e"/>
        <rect x="2" y="14" width="8" height="18" fill="#18191e"/>
        <rect x="-10" y="31" width="8" height="3.5" fill="#f0f1f5"/>
        <rect x="2" y="31" width="8" height="3.5" fill="#f0f1f5"/>
      </g>
      <rect width="150" height="94" fill="rgba(10,8,18,0.14)"/>
    </svg>`;
}

export function openBab4LaptopEasterEggModal(container, onClose) {
  if (!container) return;
  const existing = container.querySelector('.b4-egg-modal');
  if (existing) {
    existing.remove();
    onClose?.();
    return;
  }

  // Set foundLaptopEasterEgg = true & add ev_obsesi_iko to Catatan Iko (Bagian 3.1 & 10)
  const s = loadStory();
  s.flags.foundLaptopEasterEgg = true;
  addEvidence(s.flags, bab4LaptopEasterEgg.evidenceId);
  saveStory(s);
  playStatic(0.18, 0.045);

  const photosHtml = bab4LaptopEasterEgg.photos
    .map(
      (ph) => `
      <div class="b4-egg-item">
        <div class="b4-egg-thumb">${renderLowPolyRenThumb(ph.scene)}</div>
        <div class="b4-egg-file">${esc(ph.file)}</div>
        <div class="b4-egg-tag">${esc(ph.tag)}</div>
      </div>`,
    )
    .join('');

  const modal = document.createElement('div');
  modal.className = 'b4-egg-modal';
  modal.innerHTML = `
    <div class="b4-egg-card">
      <div class="b4-egg-head">
        <span>📁 ${esc(bab4LaptopEasterEgg.windowTitle)}</span>
        <button type="button" class="b4-egg-x" aria-label="Tutup">×</button>
      </div>
      <div class="b4-egg-meta">${esc(bab4LaptopEasterEgg.folderMeta)}</div>
      <div class="b4-egg-grid">${photosHtml}</div>
      <div class="b4-egg-lines" data-egg-lines></div>
      <div class="b4-egg-foot">
        <button type="button" class="b4-call-btn primary" data-egg-close>${esc(bab4LaptopEasterEgg.closeBtn)}</button>
      </div>
    </div>`;

  const linesEl = modal.querySelector('[data-egg-lines]');
  const timers = [];
  bab4LaptopEasterEgg.ikoLines.forEach((line, idx) => {
    timers.push(
      setTimeout(() => {
        if (!modal.isConnected) return;
        const p = document.createElement('div');
        p.className = 'b4-egg-quote';
        p.textContent = `"${line}"`;
        linesEl.appendChild(p);
      }, 350 + idx * 1450),
    );
  });

  const close = () => {
    timers.forEach((t) => clearTimeout(t));
    playClick();
    modal.remove();
    onClose?.();
  };
  modal.querySelector('.b4-egg-x').onclick = close;
  modal.querySelector('[data-egg-close]').onclick = close;
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });

  container.appendChild(modal);
}
