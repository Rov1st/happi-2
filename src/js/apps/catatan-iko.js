import { EVIDENCE_ENTRIES } from '../../data/evidence.js';
import { loadStory } from '../story.js';
import { playClick } from '../sound.js';

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function openCatatanIkoModal(container) {
  if (!container) return;
  const existing = container.querySelector('.catatan-modal');
  if (existing) {
    existing.remove();
    return;
  }

  const s = loadStory();
  const list = Array.isArray(s.flags?.evidence) ? s.flags.evidence : [];
  const itemsHtml = list.length
    ? list
        .map((id) => {
          const ev = EVIDENCE_ENTRIES[id];
          if (!ev) return '';
          return `<li class="catatan-item"><span class="catatan-ch">Bab ${ev.chapter}</span><span>${esc(ev.text)}</span></li>`;
        })
        .join('')
    : `<li class="catatan-empty">Belum ada catatan kejanggalan yang tersimpan.</li>`;

  const modal = document.createElement('div');
  modal.className = 'catatan-modal';
  modal.innerHTML = `
    <div class="catatan-card">
      <div class="catatan-head">
        <span>Catatan Iko (${list.length})</span>
        <button type="button" class="catatan-close" aria-label="Tutup">×</button>
      </div>
      <ul class="catatan-list">${itemsHtml}</ul>
    </div>`;

  const close = () => {
    playClick();
    modal.remove();
  };
  modal.querySelector('.catatan-close').onclick = close;
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
  container.appendChild(modal);
}
