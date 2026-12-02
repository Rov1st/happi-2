// Pixel-art cat stickers + selfie ("pap") & laptop ("foto") previews for Chatcat
const O = '#4a3235';

function cat(extra = '', eyes = 'open') {
  let eyeRects = '';
  if (eyes === 'open') {
    eyeRects = `<rect x="5" y="7" width="1" height="2" fill="${O}"/><rect x="10" y="7" width="1" height="2" fill="${O}"/>`;
  } else if (eyes === 'closed') {
    eyeRects = `<rect x="4" y="8" width="2" height="1" fill="${O}"/><rect x="10" y="8" width="2" height="1" fill="${O}"/>`;
  } else if (eyes === 'happy') {
    eyeRects = `<rect x="4" y="7" width="2" height="1" fill="${O}"/><rect x="10" y="7" width="2" height="1" fill="${O}"/>`;
  } else if (eyes === 'stare') {
    eyeRects = `<rect x="4" y="7" width="2" height="2" fill="${O}"/><rect x="10" y="7" width="2" height="2" fill="${O}"/>`;
  }
  return `
<svg viewBox="0 0 20 18" shape-rendering="crispEdges" aria-hidden="true">
  <rect x="3" y="2" width="2" height="1" fill="${O}"/><rect x="11" y="2" width="2" height="1" fill="${O}"/>
  <rect x="2" y="3" width="1" height="3" fill="${O}"/><rect x="5" y="3" width="1" height="1" fill="${O}"/>
  <rect x="10" y="3" width="1" height="1" fill="${O}"/><rect x="13" y="3" width="1" height="3" fill="${O}"/>
  <rect x="3" y="3" width="2" height="2" fill="#f7b2cc"/><rect x="11" y="3" width="2" height="2" fill="#f7b2cc"/>
  <rect x="6" y="4" width="4" height="1" fill="${O}"/>
  <rect x="1" y="6" width="1" height="8" fill="${O}"/><rect x="14" y="6" width="1" height="8" fill="${O}"/>
  <rect x="2" y="14" width="12" height="1" fill="${O}"/>
  <rect x="2" y="5" width="12" height="9" fill="#fff0f6"/>
  <rect x="2" y="12" width="12" height="2" fill="#f8d2e2"/>
  ${eyeRects}
  <rect x="3" y="10" width="2" height="1" fill="#f49db8"/><rect x="11" y="10" width="2" height="1" fill="#f49db8"/>
  <rect x="7" y="9" width="2" height="1" fill="#e588a8"/>
  ${extra}
</svg>`;
}

const STICKERS = {
  cat_wave: () =>
    cat(`
  <rect x="15" y="4" width="2" height="1" fill="${O}"/><rect x="17" y="5" width="1" height="3" fill="${O}"/>
  <rect x="15" y="8" width="2" height="1" fill="${O}"/><rect x="15" y="5" width="2" height="3" fill="#fff0f6"/>
  <rect x="16" y="1" width="1" height="2" fill="#c9a0dc"/><rect x="18" y="2" width="1" height="2" fill="#c9a0dc"/>`),
  cat_sleepy: () =>
    cat(
      `
  <rect x="15" y="1" width="3" height="1" fill="#9b88d6"/><rect x="16" y="2" width="1" height="1" fill="#9b88d6"/>
  <rect x="15" y="3" width="3" height="1" fill="#9b88d6"/>
  <rect x="17" y="5" width="2" height="1" fill="#b9a6e8"/><rect x="17" y="6" width="1" height="1" fill="#b9a6e8"/>
  <rect x="17" y="7" width="2" height="1" fill="#b9a6e8"/>`,
      'closed',
    ),
  cat_cry: () =>
    cat(`
  <rect x="5" y="9" width="1" height="4" fill="#7ec8ff"/><rect x="10" y="9" width="1" height="4" fill="#7ec8ff"/>
  <rect x="4" y="12" width="2" height="1" fill="#a8dcff"/><rect x="10" y="12" width="2" height="1" fill="#a8dcff"/>`),
  cat_love: () =>
    cat(
      `
  <rect x="16" y="2" width="1" height="5" fill="#f095b7"/><rect x="14" y="4" width="5" height="1" fill="#f095b7"/>
  <rect x="15" y="3" width="3" height="3" fill="#ffd9ea"/>`,
      'happy',
    ),
  cat_laugh: () =>
    cat(
      `
  <rect x="7" y="10" width="2" height="2" fill="#f095b7"/>
  <rect x="16" y="2" width="2" height="1" fill="#ffd966"/><rect x="16" y="5" width="2" height="1" fill="#ffd966"/>`,
      'happy',
    ),
  cat_stare: () =>
    cat(`<rect x="7" y="11" width="2" height="1" fill="${O}"/>`, 'stare'),
};

export function stickerSvg(id) {
  return (STICKERS[id] || STICKERS.cat_wave)();
}

export function selfiePhotoHtml(silly = false) {
  return `
    <div class="cc-selfie-shot ${silly ? 'silly' : ''}">
      <img src="./assets/icons/avatar-8bit.png" alt="Pap Iko" />
    </div>
    <small class="cc-shot-name">${silly ? 'PAP_DERP.jpg' : 'PAP_0415.jpg'}</small>`;
}

export function keychainPhotoHtml() {
  return `
    <div class="cc-shot cc-keychain-shot">
      <div class="cc-kc-icon">${STICKERS.cat_love()}</div>
      <div class="cc-shot-doc">
        <b>Gantungan Kucing</b>
        <span>Terpasang di tas sekolah</span>
      </div>
    </div>
    <small class="cc-shot-name">FOTO_GANTUNGAN.jpg</small>`;
}

export function taskPhotoHtml() {
  const tabs = Array.from({ length: 17 }, (_, i) => `<i class="t${i % 3}"></i>`).join('');
  return `
    <div class="cc-shot">
      <div class="cc-shot-tabs">${tabs}</div>
      <div class="cc-shot-doc">
        <b>Tugas_Final_Fix_Banget.docx</b>
        <span>Judul: Tugas Akhir</span>
      </div>
    </div>
    <small class="cc-shot-name">FOTO_0416.jpg</small>`;
}

export function notePhotoHtml() {
  return `
    <div class="cc-shot cc-note-shot">
      <div class="cc-shot-doc">
        <b>Kertas Terlipat (Laci Kelas)</b>
        <span>"kamu lucu kalau lagi ngantuk di jam pelajaran kedua."</span>
      </div>
    </div>
    <small class="cc-shot-name">FOTO_SURAT.jpg</small>`;
}
