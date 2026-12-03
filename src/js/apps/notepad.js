import { openWindow } from '../window-manager.js';
import { playClick } from '../sound.js';

const LETTERS = {
  en: [
    'Hi Iko,',
    'I made this just for you.\nThere are a few things you can open and play around with inside, including the mini-game. Hope it keeps you company while waiting for the real gift to arrive.',
    'Happy 16th birthday.\nI hope this year treats you even better than the last, and that you keep growing into the best version of yourself.',
    "I know I can get clingy out of nowhere and annoy you sometimes.\nStill, I really like you — every side of you.\nYou've made me happy, made me embarrass myself, hurt me at times, and made me feel so many other things. All of it still means a lot to me.",
    'Thank you for staying in my life up to now.',
    'Happy birthday, Iko.',
    '— Ren',
  ],
  id: [
    'Hai Iko,',
    'Aku bikin ini khusus buat kamu.\nAda beberapa hal yang bisa kamu buka dan mainin di dalamnya, termasuk mini gamenya. Semoga bisa nemenin kamu sambil nunggu hadiah aslinya nyampe.',
    'Selamat ulang tahun yang ke-16.\nSemoga tahun ini lebih baik dari sebelumnya, dan semoga kamu terus jadi versi terbaik dari diri kamu sendiri.',
    'Aku sadar kadang aku tiba-tiba clingy dan bikin kamu sebel.\nTapi aku memang suka sama kamu, dengan semua sisi kamu.\nKamu pernah bikin aku bahagia, bikin aku malu sendiri, kadang bikin aku sakit hati, dan banyak perasaan lain. Semuanya tetap berarti buat aku.',
    'Makasih udah mau ada di hidup aku sampai sekarang.',
    'Happy birthday, Iko.',
    '— Ren',
  ],
};

// Crisp 8-bit pastel SVG decorations (ribbon bow, flowers, sparkles, birthday cake)
const SVG_BOW = `
<svg class="hi-bow" viewBox="0 0 28 12" shape-rendering="crispEdges" aria-hidden="true">
  <rect x="4" y="1" width="6" height="1" fill="#8b5a74"/><rect x="18" y="1" width="6" height="1" fill="#8b5a74"/>
  <rect x="2" y="2" width="2" height="1" fill="#8b5a74"/><rect x="10" y="2" width="2" height="1" fill="#8b5a74"/>
  <rect x="16" y="2" width="2" height="1" fill="#8b5a74"/><rect x="24" y="2" width="2" height="1" fill="#8b5a74"/>
  <rect x="1" y="3" width="1" height="3" fill="#8b5a74"/><rect x="26" y="3" width="1" height="3" fill="#8b5a74"/>
  <rect x="12" y="3" width="4" height="1" fill="#8b5a74"/><rect x="12" y="6" width="4" height="1" fill="#8b5a74"/>
  <rect x="2" y="6" width="8" height="1" fill="#8b5a74"/><rect x="18" y="6" width="8" height="1" fill="#8b5a74"/>
  <rect x="4" y="2" width="6" height="4" fill="#f7b2cc"/><rect x="2" y="3" width="2" height="3" fill="#f7b2cc"/>
  <rect x="10" y="3" width="2" height="3" fill="#f095b7"/>
  <rect x="18" y="2" width="6" height="4" fill="#f7b2cc"/><rect x="24" y="3" width="2" height="3" fill="#f7b2cc"/>
  <rect x="16" y="3" width="2" height="3" fill="#f095b7"/>
  <rect x="12" y="4" width="4" height="2" fill="#f095b7"/>
  <rect x="5" y="3" width="3" height="1" fill="#ffe1ed"/><rect x="20" y="3" width="3" height="1" fill="#ffe1ed"/>
  <!-- ribbon tails -->
  <rect x="10" y="7" width="2" height="2" fill="#f095b7"/><rect x="8" y="9" width="2" height="2" fill="#f7b2cc"/>
  <rect x="16" y="7" width="2" height="2" fill="#f095b7"/><rect x="18" y="9" width="2" height="2" fill="#f7b2cc"/>
  <rect x="9" y="7" width="1" height="2" fill="#8b5a74"/><rect x="7" y="9" width="1" height="2" fill="#8b5a74"/>
  <rect x="18" y="7" width="1" height="2" fill="#8b5a74"/><rect x="20" y="9" width="1" height="2" fill="#8b5a74"/>
</svg>`;

const SVG_FLOWER = `
<svg class="hi-flower" viewBox="0 0 14 20" shape-rendering="crispEdges" aria-hidden="true">
  <rect x="5" y="1" width="4" height="1" fill="#8b5a74"/>
  <rect x="3" y="2" width="2" height="1" fill="#8b5a74"/><rect x="9" y="2" width="2" height="1" fill="#8b5a74"/>
  <rect x="2" y="3" width="1" height="4" fill="#8b5a74"/><rect x="11" y="3" width="1" height="4" fill="#8b5a74"/>
  <rect x="3" y="7" width="2" height="1" fill="#8b5a74"/><rect x="9" y="7" width="2" height="1" fill="#8b5a74"/>
  <rect x="5" y="8" width="4" height="1" fill="#8b5a74"/>
  <rect x="5" y="2" width="4" height="6" fill="#ffc4da"/><rect x="3" y="3" width="8" height="4" fill="#ffc4da"/>
  <rect x="6" y="4" width="2" height="2" fill="#ffe38c"/>
  <rect x="6" y="9" width="2" height="9" fill="#8ab88a"/>
  <rect x="3" y="12" width="3" height="2" fill="#a2cc9e"/><rect x="8" y="14" width="3" height="2" fill="#a2cc9e"/>
</svg>`;

const SVG_SPARKLE = `
<svg class="hi-sparkle" viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true">
  <rect x="4" y="0" width="1" height="9" fill="#d9a7e8"/>
  <rect x="0" y="4" width="9" height="1" fill="#d9a7e8"/>
  <rect x="3" y="3" width="3" height="3" fill="#fff0a6"/>
</svg>`;

const SVG_CAKE = `
<svg class="hi-cake" viewBox="0 0 26 24" shape-rendering="crispEdges" aria-hidden="true">
  <!-- flames -->
  <rect class="hi-flame" x="7" y="1" width="2" height="3" fill="#ffd966"/>
  <rect class="hi-flame" x="12" y="0" width="2" height="3" fill="#ffd966"/>
  <rect class="hi-flame" x="17" y="1" width="2" height="3" fill="#ffd966"/>
  <!-- candles -->
  <rect x="7" y="4" width="2" height="5" fill="#f7a8c4"/><rect x="7" y="5" width="2" height="1" fill="#fff"/>
  <rect x="12" y="3" width="2" height="6" fill="#cbb2f0"/><rect x="12" y="5" width="2" height="1" fill="#fff"/>
  <rect x="17" y="4" width="2" height="5" fill="#f7a8c4"/><rect x="17" y="5" width="2" height="1" fill="#fff"/>
  <!-- cake top outline & frosting -->
  <rect x="4" y="9" width="18" height="1" fill="#8b5a74"/>
  <rect x="3" y="10" width="1" height="10" fill="#8b5a74"/><rect x="22" y="10" width="1" height="10" fill="#8b5a74"/>
  <rect x="4" y="10" width="18" height="3" fill="#ffb8d1"/>
  <rect x="5" y="13" width="2" height="1" fill="#ffb8d1"/><rect x="10" y="13" width="2" height="1" fill="#ffb8d1"/>
  <rect x="15" y="13" width="2" height="1" fill="#ffb8d1"/><rect x="19" y="13" width="2" height="1" fill="#ffb8d1"/>
  <!-- sponge body -->
  <rect x="4" y="13" width="18" height="7" fill="#fff6eb"/>
  <rect x="5" y="13" width="2" height="1" fill="#ffb8d1"/><rect x="10" y="13" width="2" height="1" fill="#ffb8d1"/>
  <rect x="15" y="13" width="2" height="1" fill="#ffb8d1"/><rect x="19" y="13" width="2" height="1" fill="#ffb8d1"/>
  <!-- tiny pastel sprinkles/flowers on cake -->
  <rect x="7" y="16" width="2" height="2" fill="#f7a8c4"/>
  <rect x="12" y="15" width="2" height="2" fill="#cbb2f0"/>
  <rect x="17" y="16" width="2" height="2" fill="#f7a8c4"/>
  <!-- pink bottom trim & plate -->
  <rect x="4" y="19" width="18" height="1" fill="#f7a8c4"/>
  <rect x="1" y="20" width="24" height="2" fill="#f2b8dc"/>
  <rect x="2" y="22" width="22" height="1" fill="#8b5a74"/>
</svg>`;

const GIFT_DATA = {
  badge: '★ HADIAH ★',
  topText: 'Hadiah yang aku kasih baru bisa ini doang, game website sama art yang aku bikin buat ulang tahun kamu.',
  image: './assets/photos/hi-birthday-art.jpg',
  bottomText: 'Sisa hadiah nya menyusul yah. Harusnya tanggal 15 udah bisa dikirim',
};

export const hiGiftApp = {
  id: 'hi-gift',
  icon: '🎁',
  title: 'Hadiah.txt',
  width: 500,
  height: 580,
  render(body) {
    body.classList.add('hi-body');
    body.innerHTML = `
      <div class="hi-gingham">
        <div class="hi-card hi-gift-card">
          ${SVG_BOW}
          <div class="hi-deco hi-deco-tl">${SVG_FLOWER}</div>
          <div class="hi-deco hi-deco-tr">${SVG_SPARKLE}</div>
          <div class="hi-deco hi-deco-ml">${SVG_SPARKLE}</div>
          <div class="hi-deco hi-deco-mr">${SVG_FLOWER}</div>
          <div class="hi-top-row">
            <div class="hi-badge">${GIFT_DATA.badge}</div>
          </div>
          <p class="hi-text hi-gift-text">${GIFT_DATA.topText}</p>
          <div class="hi-gift-art-wrap">
            <img class="hi-gift-art" src="${GIFT_DATA.image}" alt="Birthday art" />
          </div>
          <p class="hi-text hi-gift-text hi-gift-bottom">${GIFT_DATA.bottomText}</p>
          <div class="hi-cake-wrap">${SVG_CAKE}</div>
        </div>
      </div>`;
  },
};

export const notepadApp = {
  id: 'hi',
  icon: '📄',
  title: 'Hi.txt',
  width: 500,
  height: 520,
  render(body) {
    body.classList.add('hi-body');
    body.innerHTML = `
      <div class="hi-gingham">
        <div class="hi-card">
          ${SVG_BOW}
          <div class="hi-deco hi-deco-tl">${SVG_FLOWER}</div>
          <div class="hi-deco hi-deco-tr">${SVG_SPARKLE}</div>
          <div class="hi-deco hi-deco-ml">${SVG_SPARKLE}</div>
          <div class="hi-deco hi-deco-mr">${SVG_FLOWER}</div>
          <div class="hi-top-row">
            <div class="hi-badge">★ SWEET 16 ★</div>
            <div class="hi-controls">
              <div class="hi-sizes" role="group" aria-label="Text size">
                <button class="hi-size-btn" type="button" data-size="sm" title="Small">S</button>
                <button class="hi-size-btn active" type="button" data-size="md" title="Medium">M</button>
                <button class="hi-size-btn" type="button" data-size="lg" title="Big">L</button>
              </div>
              <button class="hi-lang-btn" type="button">Translate (ID)</button>
            </div>
          </div>
          <div class="hi-text size-md"></div>
          <div class="hi-next-wrap">
            <button class="hi-next-btn" type="button" aria-label="Next" title="Next">→</button>
          </div>
          <div class="hi-cake-wrap">${SVG_CAKE}</div>
        </div>
      </div>`;

    const textEl = body.querySelector('.hi-text');
    const langBtn = body.querySelector('.hi-lang-btn');
    let lang = 'en';
    let fullText = LETTERS[lang].join('\n\n');
    let i = 0;
    let skipped = false;
    let timer;

    const finish = () => {
      skipped = true;
      clearTimeout(timer);
      textEl.textContent = fullText;
    };

    langBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      lang = lang === 'en' ? 'id' : 'en';
      fullText = LETTERS[lang].join('\n\n');
      langBtn.textContent = lang === 'en' ? 'Translate (ID)' : 'English (EN)';
      finish();
    });

    body.querySelectorAll('.hi-size-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const sz = btn.dataset.size;
        textEl.classList.remove('size-sm', 'size-md', 'size-lg');
        textEl.classList.add(`size-${sz}`);
        body.querySelectorAll('.hi-size-btn').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    body.querySelector('.hi-next-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      playClick();
      openWindow(hiGiftApp);
    });

    // Click anywhere on the card to reveal all text instantly if still typing
    body.querySelector('.hi-card').addEventListener('click', () => {
      if (!skipped && i < fullText.length) finish();
    });

    const step = () => {
      if (skipped || !body.isConnected) return;
      if (i >= fullText.length) return;
      i += 2;
      textEl.textContent = fullText.slice(0, i);
      timer = setTimeout(step, 18);
    };
    step();
  },
};
