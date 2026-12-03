import { bab5MontageRakaData } from '../../data/bab5-scenes.js';
import { playClick, playMessage, playVibrate, playStatic } from '../sound.js';
import { showRenOsTwistAndCard } from './bab5-renos-twist.js';
import { openEndingGallery } from './ending-gallery.js';

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/**
 * Bagian 8 — Montage Raka (H+1 .. H+7) yang dipakai oleh Ending 1 ("Dijaga") dan Ending 2 ("Tamu di Sofa").
 * Menampilkan rangkaian chat Ren yang mengorek info + teror catatan/pesan anonim ke Raka (PG, tanpa kekerasan)
 * + reaksi polos Iko, lalu menyimpan endingUnlocked dan menampilkan kartu penutup.
 */
export function renderBab5MontageRaka(body, { endingId = 1, onDone }) {
  const beats = bab5MontageRakaData.beats;
  let idx = 0;

  body.innerHTML = `
    <div class="b5-montage">
      <div class="b5-m-top">
        <span class="b5-m-rec"><i class="cam-dot"></i> REC • ${esc(bab5MontageRakaData.header)}</span>
        <span class="b5-m-day" data-m-day>H+1</span>
      </div>
      <div class="b5-m-stage" data-m-stage></div>
      <div class="b5-m-iko" data-m-iko hidden></div>
      <div class="b5-m-foot">
        <div class="b5-m-bar"><div class="b5-m-fill" data-m-fill></div></div>
        <button type="button" class="b5-m-btn" data-m-next>${esc(bab5MontageRakaData.nextBtn)}</button>
      </div>
    </div>`;

  const dayEl = body.querySelector('[data-m-day]');
  const stageEl = body.querySelector('[data-m-stage]');
  const ikoEl = body.querySelector('[data-m-iko]');
  const fillEl = body.querySelector('[data-m-fill]');
  const nextBtn = body.querySelector('[data-m-next]');

  const showEndingCard = () => {
    const wrap = body.querySelector('.b5-montage') || body;
    showRenOsTwistAndCard(wrap, {
      endingId,
      onBackToMenu: () => onDone?.(),
      onOpenGallery: () => openEndingGallery(),
    });
  };

  const renderBeat = (i) => {
    const b = beats[i];
    if (!b) {
      showEndingCard();
      return;
    }
    dayEl.textContent = b.day;
    fillEl.style.width = `${Math.round(((i + 1) / beats.length) * 100)}%`;

    if (b.kind === 'chat') {
      playMessage();
      stageEl.innerHTML = `
        <div class="b5-m-card b5-m-chat">
          <div class="b5-m-card-head">${esc(b.title)}</div>
          <div class="b5-m-bubbles">
            ${b.messages
              .map(
                (m) =>
                  `<div class="b5-m-bub ${m.from === 'iko' ? 'iko' : 'ren'}"><span>${esc(m.text)}</span></div>`,
              )
              .join('')}
          </div>
        </div>`;
    } else if (b.kind === 'class_note') {
      playStatic(0.12, 0.035);
      stageEl.innerHTML = `
        <div class="b5-m-card b5-m-scene">
          <div class="b5-m-card-head">${esc(b.title)}</div>
          <div class="b5-m-sticky">${esc(b.noteText)}</div>
          <p class="b5-m-desc">${esc(b.desc)}</p>
        </div>`;
    } else if (b.kind === 'raka_phone') {
      playVibrate();
      stageEl.innerHTML = `
        <div class="b5-m-card b5-m-scene">
          <div class="b5-m-card-head">${esc(b.title)}</div>
          <div class="b5-m-phone-notif">
            <div class="b5-m-pn-sender">${esc(b.sender)}</div>
            <div class="b5-m-pn-msg">"${esc(b.notifText)}"</div>
          </div>
          <p class="b5-m-desc">${esc(b.desc)}</p>
        </div>`;
    } else if (b.kind === 'class_raka') {
      playClick();
      stageEl.innerHTML = `
        <div class="b5-m-card b5-m-scene">
          <div class="b5-m-card-head">${esc(b.title)}</div>
          <div class="b5-m-dialog">
            <div class="b5-m-spk">${esc(b.speaker)}</div>
            ${b.lines.map((l) => `<div class="b5-m-line">${esc(l)}</div>`).join('')}
          </div>
          <p class="b5-m-desc">${esc(b.desc)}</p>
        </div>`;
    }

    if (b.ikoCaption) {
      ikoEl.textContent = `Iko: "${b.ikoCaption}"`;
      ikoEl.hidden = false;
    } else {
      ikoEl.hidden = true;
    }

    nextBtn.textContent =
      i >= beats.length - 1 ? bab5MontageRakaData.skipBtn : bab5MontageRakaData.nextBtn;
  };

  nextBtn.onclick = () => {
    playClick();
    idx += 1;
    renderBeat(idx);
  };

  renderBeat(0);
}
