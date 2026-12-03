import { bab4ArchiveData } from '../../data/bab4-scenes.js';
import { loadStory, saveStory, addEvidence } from '../story.js';
import { playClick } from '../sound.js';

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function openArsipRekamanModal(container) {
  if (!container) return;
  const existing = container.querySelector('.arsip-modal');
  if (existing) {
    existing.remove();
    return;
  }

  // Record ev_arsip into Catatan Iko when Iko inspects the recordings archive
  const s = loadStory();
  if (addEvidence(s.flags, bab4ArchiveData.evidenceId)) {
    saveStory(s, { silent: true });
  }

  const rowsHtml = bab4ArchiveData.entries
    .map(
      (r) => `
      <tr class="${r.highlight ? 'arsip-row-hi' : ''}${r.live ? ' arsip-row-live' : ''}">
        <td><code>${esc(r.name)}</code></td>
        <td>${esc(r.date)}</td>
        <td class="arsip-dur">${esc(r.duration)}</td>
      </tr>`,
    )
    .join('');

  const modal = document.createElement('div');
  modal.className = 'arsip-modal';
  modal.innerHTML = `
    <div class="arsip-card">
      <div class="arsip-head">
        <span>${esc(bab4ArchiveData.title)}</span>
        <button type="button" class="arsip-close" aria-label="Tutup">×</button>
      </div>
      <div class="arsip-table-wrap">
        <table class="arsip-table">
          <thead>
            <tr><th>Nama</th><th>Tanggal</th><th>Durasi</th></tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
      <p class="arsip-quote">${esc(bab4ArchiveData.ikoQuote)}</p>
    </div>`;

  const close = () => {
    playClick();
    modal.remove();
  };
  modal.querySelector('.arsip-close').onclick = close;
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
  container.appendChild(modal);
}
