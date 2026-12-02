import { musicApp } from './music.js';
import { albumApp } from './album.js';
import { makeAlbumApp } from './make-album.js';
import { notepadApp } from './notepad.js';
import { chatcatApp } from './chatcat.js';
import { secretApp } from './secret.js';

const placeholder = (text) => (body) => {
  body.innerHTML = `<p class="placeholder">${text}<br/>(coming soon)</p>`;
};

export const apps = [
  chatcatApp,
  makeAlbumApp,
  albumApp,
  notepadApp,
  musicApp,
  secretApp,
  { id: 'bin', icon: '🗑️', title: 'Recycle Bin', render: placeholder('Recycle Bin kosong') },
];
