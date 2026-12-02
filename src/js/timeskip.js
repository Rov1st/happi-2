import * as THREE from 'three';
import { playStatic } from './sound.js';
import { loadStory, saveStory } from './story.js';
import { createHumanoid, setHumanoidPose } from './apps/humanoid.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Fullscreen OS-wide timeskip transition (covers desktop, taskbar, and all windows)
export async function runOsTimeskip({
  time = '',
  text = '',
  theme = 'dark', // 'dark' | 'dawn' | 'dusk' | 'white'
  glitch = false,
  onMidpoint = null,
  holdMs = 1050,
} = {}) {
  const desk = document.getElementById('screen-desktop');
  if (glitch && desk) {
    desk.classList.add('cam-exit-glitch');
    playStatic(0.14, 0.05);
    setTimeout(() => desk.classList.remove('cam-exit-glitch'), 280);
  }

  const el = document.createElement('div');
  el.className = `os-timeskip theme-${theme}${glitch ? ' ts-glitch' : ''}`;
  el.innerHTML = `
    <div class="os-ts-inner">
      ${time ? `<div class="os-ts-time">${time}</div>` : ''}
      ${text ? `<div class="os-ts-text">${text}</div>` : ''}
    </div>`;
  document.body.appendChild(el);

  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  el.classList.add('show');
  await wait(480);

  try {
    if (onMidpoint) await onMidpoint(el);
  } catch (err) {
    console.error('Timeskip midpoint error:', err);
  }

  await wait(holdMs);
  el.classList.remove('show');
  await wait(480);
  el.remove();
}

// Fullscreen OS-wide Glitch Transition when leaving for school:
// White fade across entire OS -> brief FULLSCREEN view of the BACK of Iko's house (matching walk-home house + neighborhood)
// with a black-jacket & cap figure peeking into Iko's back bedroom window! -> School Gate (SEKOLAH_TIBA)
export function runOsGlitchSchoolTransition(onComplete) {
  const overlay = document.createElement('div');
  overlay.className = 'os-glitch-trans';
  overlay.innerHTML = `
    <canvas class="os-gt-canvas"></canvas>
    <div class="os-gt-scan"></div>
    <div class="os-gt-white"></div>`;
  document.body.appendChild(overlay);

  const canvas = overlay.querySelector('.os-gt-canvas');
  const scan = overlay.querySelector('.os-gt-scan');
  const white = overlay.querySelector('.os-gt-white');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const W = window.innerWidth || 1280;
  const H = window.innerHeight || 720;
  renderer.setSize(W, H, false);

  const mat = (color, opts = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.84, metalness: 0.05, ...opts });

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x95b8d9);
  scene.fog = new THREE.Fog(0xb5cde3, 18, 48);

  const cam = new THREE.PerspectiveCamera(52, W / H, 0.1, 60);
  // Positioned in the back alley/yard looking toward the BACK of Iko's house + neighbors!
  cam.position.set(2.8, 1.95, 7.2);
  cam.lookAt(-0.15, 1.65, 0.2);

  scene.add(new THREE.AmbientLight(0xdce6f5, 1.15));
  const sun = new THREE.DirectionalLight(0xfff1dc, 1.35);
  sun.position.set(10, 14, 12);
  scene.add(sun);

  // Ground + back yard + narrow back alley
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), mat(0x7c9c6b));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const alley = new THREE.Mesh(new THREE.PlaneGeometry(40, 3.2), mat(0x636873));
  alley.rotation.x = -Math.PI / 2;
  alley.position.set(0, 0.02, 4.9);
  scene.add(alley);

  // Helper matching walk-home neighborhood houses (backside view)
  const makeBackHouse = (x, stories, wallTint, roofCol, brickCol) => {
    const g = new THREE.Group();
    const h = stories === 2 ? 5.1 : 3.2;
    const w = 5.05;
    const d = 4.8;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(wallTint));
    body.position.set(0, h / 2, -2.4);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 1.35, 4), mat(roofCol));
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, h + 0.65, -2.4);
    // Low back perimeter wall
    const wall = new THREE.Mesh(new THREE.BoxGeometry(5.35, 1.15, 0.18), mat(brickCol));
    wall.position.set(0, 0.58, 3.15);
    g.add(body, roof, wall);
    g.position.x = x;
    scene.add(g);
  };

  // Iko's House (EXACT same palette as walk-home: 2-story, 0xfaf5f8 wall, 0x6e5b8c roof, 0xe2dce8 wall!)
  makeBackHouse(0, 2, 0xfaf5f8, 0x6e5b8c, 0xe2dce8);
  // Adjacent tight neighborhood houses (matching walk-home neighbors!)
  makeBackHouse(-5.45, 2, 0xf5f3ee, 0x506078, 0xd5d0c8);
  makeBackHouse(5.45, 1, 0xf4eee6, 0xb05a46, 0xc99c7c);
  makeBackHouse(-10.9, 2, 0xf2ede4, 0xa85844, 0xc49a7c);
  makeBackHouse(10.9, 2, 0xf6f3ee, 0x4b586e, 0xd5d0c8);

  // Back houses behind camera / far side so neighborhood feels full
  [-8, 0, 8].forEach((bx, bi) => {
    const bh = new THREE.Mesh(new THREE.BoxGeometry(5.8, 4.6, 4.5), mat(bi % 2 === 0 ? 0xf2ece2 : 0xe9eef2));
    bh.position.set(bx, 2.3, 10.5);
    scene.add(bh);
  });

  // Iko's BACK Bedroom Window (1st floor back wall at Z = 0.02, with warm room interior + pink curtains!)
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.45, 0.14), mat(0xf5f5f5));
  winFrame.position.set(-0.2, 1.62, 0.02);
  const winInterior = new THREE.Mesh(
    new THREE.PlaneGeometry(1.48, 1.24),
    new THREE.MeshBasicMaterial({ color: 0x6d588f }),
  );
  winInterior.position.set(-0.2, 1.62, 0.095);
  const curtL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.24, 0.04), mat(0xf3c6e4));
  curtL.position.set(-0.74, 1.62, 0.11);
  const curtR = curtL.clone();
  curtR.position.x = 0.34;
  const winGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.26),
    new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.22 }),
  );
  winGlass.position.set(-0.2, 1.62, 0.13);
  // Upper floor back window
  const upFrame = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.05, 0.14), mat(0xf5f5f5));
  upFrame.position.set(0.95, 3.65, 0.02);
  const upGlass = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.88, 0.16), mat(0x8ab4cf));
  upGlass.position.copy(upFrame.position);
  scene.add(winFrame, winInterior, curtL, curtR, winGlass, upFrame, upGlass);

  // THE PEEKING FIGURE (Proportional humanoid Ren in black jacket + black cap outside Iko's back bedroom window!)
  const peeker = createHumanoid({
    shirtCol: 0x1a1c24, pantsCol: 0x1b1e26, skinCol: 0x262129, hairCol: 0x111217,
    jacketCol: 0x14151a, capCol: 0x0f1014, longSleeves: true, scale: 1.0,
  });
  peeker.position.set(-0.22, 0.02, 0.92);
  peeker.rotation.y = Math.PI; // menghadap langsung ke jendela kamar Iko (-Z)
  setHumanoidPose(peeker, 'peek');
  scene.add(peeker);

  renderer.render(scene, cam);

  let inGlitch = false;
  overlay.addEventListener('pointerdown', () => {
    if (!inGlitch) return;
    const s = loadStory();
    s.flags.sawGlitchFrame = true;
    saveStory(s, { silent: true });
  });

  // 1. Whole OS fades to white (~0.62s)
  requestAnimationFrame(() => white.classList.add('show'));

  // 2. Snappy B&W + quake + glitch flash (~125ms) showing the back of Iko's house & figure peeking in!
  setTimeout(() => {
    inGlitch = true;
    canvas.classList.add('visible');
    scan.classList.add('visible');
    white.style.transition = 'none';
    white.classList.remove('show');
    playStatic(0.14, 0.2);
    renderer.render(scene, cam);
  }, 620);

  // 3. Snap back to white & switch underlying OS/Camera scene to School Gate
  setTimeout(() => {
    inGlitch = false;
    white.style.transition = 'opacity .2s ease';
    white.classList.add('show');
  }, 745);

  setTimeout(() => {
    const s = loadStory();
    s.phase = 'SEKOLAH_TIBA';
    s.timeLabel = '06.45';
    saveStory(s);
    onComplete?.();
    white.style.transition = 'opacity .36s ease';
    white.classList.remove('show');
    canvas.classList.remove('visible');
    scan.classList.remove('visible');
  }, 980);

  setTimeout(() => {
    renderer.dispose();
    overlay.remove();
  }, 1380);
}
