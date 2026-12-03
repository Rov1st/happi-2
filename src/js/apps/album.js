import { loadAlbumState, getPhotoSrc, getAlbumPhotos } from './album-store.js';

export const albumApp = {
  id: 'album',
  icon: '🖼️',
  title: 'Album',
  width: 540,
  height: 380,
  render(body) {
    body.classList.add('alb-body');
    let selectedId = null;

    const draw = () => {
      const { collected } = loadAlbumState();
      const set = new Set(collected);
      const albumPhotos = getAlbumPhotos();
      const unlockedCount = albumPhotos.filter((p) => set.has(p.id)).length;
      const total = albumPhotos.length;
      const selected = selectedId ? albumPhotos.find((p) => p.id === selectedId) : null;

      if (selected && set.has(selected.id)) {
        const src = getPhotoSrc(selected);
        body.innerHTML = `
          <div class="alb-view">
            <div class="alb-head">
              <button class="mya-btn-sec" data-back>← Back</button>
              <span class="muted">${selected.id}</span>
            </div>
            <div class="alb-preview">
              ${src
                ? `<img src="${src}" alt="${selected.id}" />`
                : `<div class="mya-photo-dummy"><span class="mya-dummy-code">${selected.id}</span><span class="muted">Foto belum diisi</span></div>`}
            </div>
            ${(selected.captionEffect === 'glitch-shake' || selected.sound === 'tense')
              ? `<p class="alb-caption"><span class="glitch-word glitch-shake" data-text="${selected.caption.replace(/"/g, '&quot;')}">${selected.caption}</span></p>`
              : `<p class="alb-caption">${selected.caption}</p>`}
          </div>`;
        body.querySelector('[data-back]').onclick = () => { selectedId = null; draw(); };
        return;
      }

      body.innerHTML = `
        <div class="alb">
          <div class="alb-head">
            <span>My Album</span>
            <span class="muted">${unlockedCount} / ${total} memories collected</span>
          </div>
          <div class="alb-grid">
            ${albumPhotos.map((p) => {
              const unlocked = set.has(p.id);
              const src = getPhotoSrc(p);
              if (!unlocked) {
                return `<div class="alb-card locked"><span>???</span><small>${p.id}</small></div>`;
              }
              return `
                <button class="alb-card unlocked" data-id="${p.id}">
                  ${src
                    ? `<img src="${src}" alt="${p.id}" />`
                    : `<div class="alb-thumb-dummy">${p.id}</div>`}
                  <small>${p.id}</small>
                </button>`;
            }).join('')}
          </div>
        </div>`;

      body.querySelectorAll('.alb-card.unlocked').forEach((card) => {
        card.onclick = () => { selectedId = card.dataset.id; draw(); };
      });
    };

    const onUpdate = () => {
      if (!body.isConnected) return window.removeEventListener('happios:album-updated', onUpdate);
      draw();
    };
    window.addEventListener('happios:album-updated', onUpdate);
    draw();
  },
};
