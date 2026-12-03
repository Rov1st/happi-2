import * as THREE from 'three';
import { cameraChapters } from '../../data/camera-chapters.js';
import { bab3RenLihat, bab3NightWindowEvent } from '../../data/bab3-scenes.js';
import { loadStory, saveStory, completeChapterBySleeping, toggleMorningCurtains, resumeChatWait, addEvidence } from '../story.js';
import { openWindow } from '../window-manager.js';
import { chatcatApp } from './chatcat.js';
import { openCatatanIkoModal } from './catatan-iko.js';
import { openArsipRekamanModal } from './arsip-rekaman.js';
import { playClick, playShutter, playStatic, playCorrect, playFootstep, startTenseAmbience, playJumpscareStinger } from '../sound.js';
import { runOsTimeskip, runOsGlitchSchoolTransition } from '../timeskip.js';
import {
  renderClassroomScene,
  renderCanteenScene,
  renderWalkHomeScene,
} from './camera-scenes.js';
import {
  renderSchoolGateScene,
  renderSchoolHallwayScene,
} from './camera-school-morning.js';
import { renderBab4HouseScene } from './camera-bab4-house.js';
import { renderBab5Scene } from './camera-bab5.js';
import { BAB4_WALK_PHASES, bab4SchoolScenes, bab4ArchiveData } from '../../data/bab4-scenes.js';
import { createHumanoid, animateHumanoidRun } from './humanoid.js';

const LABELS = {
  window: 'Jendela',
  curtain: 'Tirai',
  laptop: 'Laptop',
  phone: 'Handphone',
  desk: 'Meja Belajar',
  bed: 'Kasur',
  drawer: 'Laci',
  door: 'Pintu Kamar',
  photo: 'Foto Dinding',
  bag: 'Tas Sekolah',
  stickyNote: 'Sticky Note',
};

const NON_BEDROOM_PHASES = new Set([
  'TRANSISI_GLITCH',
  'SEKOLAH_TIBA',
  'SEKOLAH_GERBANG',
  'SEKOLAH_LORONG',
  'KELAS_MASUK',
  'KELAS_LACI',
  'KELAS_BAB4',
  'RAKA_CERITA',
  'SEKOLAH_PAGI',
  'ISTIRAHAT_MBG',
  'ISTIRAHAT_CHAT',
  'SEKOLAH_EKSPLORASI',
  'ISTIRAHAT_2',
  'KANTIN',
  'PULANG_PACK',
  'PULANG_JALAN',
  'PULANG_LANJUT',
]);

function makeLaptopTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#241b35';
  g.fillRect(0, 0, 256, 160);
  for (let i = 0; i < 17; i++) {
    g.fillStyle = i % 2 === 0 ? '#ff6b9d' : '#7df9ff';
    g.fillRect(4 + i * 14.6, 5, 12, 8);
  }
  g.fillStyle = '#fff8fc';
  g.fillRect(14, 20, 228, 126);
  g.fillStyle = '#5a4f8a';
  g.font = 'bold 12px monospace';
  g.fillText('Tugas_Final_Fix_Banget.docx', 22, 42);
  g.fillStyle = '#9b88d6';
  g.fillRect(22, 50, 190, 2);
  g.fillStyle = '#4a3f4a';
  g.font = '11px monospace';
  g.fillText('Judul: Tugas Akhir...', 22, 72);
  g.fillStyle = '#c9b8f0';
  g.fillText('|', 158, 72);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePhotoTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#f8e4f4';
  g.fillRect(0, 0, 128, 96);
  g.fillStyle = '#e6dcfb';
  g.fillRect(8, 8, 112, 80);
  g.fillStyle = '#7a68c9';
  g.fillRect(36, 30, 20, 20);
  g.fillRect(32, 52, 28, 28);
  g.fillStyle = '#e07aa8';
  g.fillRect(72, 26, 20, 20);
  g.fillRect(68, 48, 28, 32);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFogPatchTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 6, 64, 64, 58);
  grad.addColorStop(0, 'rgba(225, 240, 255, 0.55)');
  grad.addColorStop(0.55, 'rgba(210, 230, 255, 0.25)');
  grad.addColorStop(1, 'rgba(210, 230, 255, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function renderCamera(body) {
  body.classList.add('cam-body');
  body.closest('.app-window')?.classList.remove('win-glitch');

  const cur = loadStory();
  if (cur.chapter === 5) {
    const rerender = () => {
      if (body.isConnected) renderCamera(body);
    };
    renderBab5Scene(body, rerender);
    return;
  }
  if (cur.chapter === 4 && BAB4_WALK_PHASES.has(cur.phase)) {
    const rerender = () => {
      if (body.isConnected) renderCamera(body);
    };
    renderBab4HouseScene(body, rerender);
    return;
  }
  if ((cur.chapter === 2 || cur.chapter === 3 || cur.chapter === 4) && NON_BEDROOM_PHASES.has(cur.phase)) {
    const rerender = () => {
      if (body.isConnected) renderCamera(body);
    };
    if (cur.phase === 'TRANSISI_GLITCH') {
      runOsGlitchSchoolTransition(rerender);
      return;
    }
    if (cur.phase === 'SEKOLAH_TIBA' || cur.phase === 'SEKOLAH_GERBANG') {
      renderSchoolGateScene(body, rerender);
      return;
    }
    if (cur.phase === 'SEKOLAH_LORONG') {
      renderSchoolHallwayScene(body, rerender);
      return;
    }
    if (cur.phase === 'KANTIN') {
      renderCanteenScene(body, rerender);
      return;
    }
    if (cur.phase === 'PULANG_JALAN' || cur.phase === 'PULANG_LANJUT') {
      renderWalkHomeScene(body, rerender);
      return;
    }
    renderClassroomScene(body, rerender);
    return;
  }

  renderBedroomScene(body);
}

function renderBedroomScene(body) {
  let destroyed = false;

  body.innerHTML = `
    <div class="cam-wrap cam-enter-glitch">
      <canvas class="cam-canvas"></canvas>
      <div class="cam-vignette"></div>
      <div class="cam-flash" hidden></div>
      <div class="cam-sleep-fade" hidden></div>

      <div class="cam-hud-top">
        <span class="cam-rec"><i class="cam-dot"></i> REC • 00:00</span>
        <span class="cam-hint-drag">360° • Geser untuk menoleh</span>
        <button class="cam-arsip-btn" type="button" data-cam-arsip title="${bab4ArchiveData.title}" hidden>📼 ${bab4ArchiveData.buttonLabel}</button>
        <button class="cam-catatan-btn" type="button" title="Catatan Iko">📓</button>
      </div>
      <div class="cam-id-tag">CAM_01</div>

      <div class="cam-pap-bar" hidden>
        <span class="cam-pap-text"></span>
        <button class="cam-skip-pap" type="button">Ga jadi foto</button>
      </div>

      <button class="cam-selfie-btn" type="button" hidden>Ambil Pap Diri</button>

      <div class="cam-hover-tag" hidden></div>

      <div class="cam-vn" hidden>
        <div class="cam-vn-name">Iko</div>
        <div class="cam-vn-text"></div>
        <div class="cam-vn-choices"></div>
      </div>

      <div class="cam-selfie-modal" hidden>
        <div class="cam-pap-card">
          <div class="cam-selfie-frame">
            <span class="cam-selfie-tag">FRONT_CAM • PAP</span>
            <img src="./assets/icons/avatar-8bit.png" alt="Pap Diri" />
          </div>
          <p class="cam-pap-quote">"Muka bantal banget... yaudahlah kirim aja."</p>
          <div class="cam-pap-btns">
            <button class="btn-pink" data-send-selfie type="button">Kirim Pap ke Chat</button>
          </div>
        </div>
      </div>

      <div class="cam-pap-modal" hidden>
        <div class="cam-pap-card">
          <div class="cam-pap-tabs">${Array.from({ length: 17 }, (_, i) => `<span class="pt${i % 3}"></span>`).join('')}</div>
          <div class="cam-pap-doc">
            <b>Tugas_Final_Fix_Banget.docx</b>
            <p>Judul: Tugas Akhir Semester</p>
            <small class="muted">1 kalimat • 17 tab terbuka (TikTok, YouTube, TikTok...)</small>
          </div>
          <p class="cam-pap-quote"></p>
          <div class="cam-pap-btns">
            <button class="btn-pink" data-send-photo type="button">Kirim Foto ke Ren</button>
          </div>
        </div>
      </div>

      <div class="cam-kc-modal" hidden>
        <div class="cam-pap-card">
          <div class="cam-pap-doc">
            <b>Gantungan Kucing dari Ren</b>
            <p>Tergantung rapi di resleting tas sekolah.</p>
          </div>
          <p class="cam-kc-quote"></p>
          <div class="cam-pap-btns">
            <button class="btn-pink" data-send-kc type="button">Kirim Foto ke Ren</button>
          </div>
        </div>
      </div>

      <div class="cam-sleep-modal" hidden>
        <div class="cam-pap-card">
          <b class="cam-sleep-title">Tidur Sekarang?</b>
          <p class="cam-sleep-desc">Ren sudah offline. Tidur akan mengakhiri bab ini dan menyimpan progres chapter.</p>
          <div class="cam-pap-btns">
            <button class="btn-pink" data-confirm-sleep type="button">Tidur & Simpan Bab</button>
            <button class="mya-btn-sec" data-cancel-sleep type="button">Belum</button>
          </div>
        </div>
      </div>

      <div class="cam-call-modal" hidden>
        <div class="cam-pap-card cam-call-card">
          <b class="cam-call-title"></b>
          <div class="cam-call-body"></div>
          <div class="cam-pap-btns cam-call-btns"></div>
        </div>
      </div>
    </div>`;

  const wrap = body.querySelector('.cam-wrap');
  const canvas = body.querySelector('.cam-canvas');
  const camIdTag = body.querySelector('.cam-id-tag');
  const vigEl = body.querySelector('.cam-vignette');
  const arsipBtn = body.querySelector('[data-cam-arsip]');
  if (arsipBtn) arsipBtn.onclick = () => openArsipRekamanModal(wrap);
  body.querySelector('.cam-catatan-btn').onclick = () => openCatatanIkoModal(wrap);
  const hoverTag = body.querySelector('.cam-hover-tag');
  const vnBox = body.querySelector('.cam-vn');
  const vnName = body.querySelector('.cam-vn-name');
  const vnText = body.querySelector('.cam-vn-text');
  const vnChoices = body.querySelector('.cam-vn-choices');
  const papBar = body.querySelector('.cam-pap-bar');
  const papBarText = body.querySelector('.cam-pap-text');
  const skipPhotoBtn = body.querySelector('.cam-skip-pap');
  const selfieBtn = body.querySelector('.cam-selfie-btn');
  const selfieModal = body.querySelector('.cam-selfie-modal');
  const photoModal = body.querySelector('.cam-pap-modal');
  const kcModal = body.querySelector('.cam-kc-modal');
  const sleepModal = body.querySelector('.cam-sleep-modal');
  const callModal = body.querySelector('.cam-call-modal');
  const callTitle = body.querySelector('.cam-call-title');
  const callBody = body.querySelector('.cam-call-body');
  const callBtns = body.querySelector('.cam-call-btns');
  const sleepFade = body.querySelector('.cam-sleep-fade');
  const papQuote = body.querySelector('.cam-pap-quote');
  const kcQuote = body.querySelector('.cam-kc-quote');
  const flashEl = body.querySelector('.cam-flash');

  setTimeout(() => wrap.classList.remove('cam-enter-glitch'), 380);

  // ---------- Three.js 3D Room Setup ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  // Foreshadowing twist tunneling: resolusi sedikit lebih lembut dibanding desktop OS
  renderer.setPixelRatio(0.78);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x161b33);
  scene.fog = new THREE.Fog(0x161b33, 5.5, 20.0);

  const camera = new THREE.PerspectiveCamera(62, 16 / 10, 0.1, 36);
  camera.position.set(-1.15, 1.32, 0.85);
  camera.rotation.order = 'YXZ';
  let yaw = -0.62;
  let pitch = -0.06;

  const W = 5.2, H = 3.0, D = 4.8;
  const mat = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, ...opts });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), mat(0x4b3b57));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.8), mat(0xd8b4e2));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0.35, 0.01, 0.1);
  scene.add(rug);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(W, D), mat(0x33294a));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  scene.add(ceiling);

  const wallMat = mat(0x6e5b8c);
  const wallAccentMat = mat(0x635082);
  const mkWall = (w, h, x, y, z, ry, m = wallMat) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    mesh.position.set(x, y, z);
    mesh.rotation.y = ry;
    scene.add(mesh);
  };
  mkWall(W, H, 0, H / 2, -D / 2, 0, wallMat);
  mkWall(W, H, 0, H / 2, D / 2, Math.PI, wallAccentMat);
  mkWall(D, H, -W / 2, H / 2, 0, Math.PI / 2, wallAccentMat);
  // East wall split into 4 segments around the real see-through window opening (y: 1.00..2.24, z: -0.86..+0.56)
  mkWall(D, 1.0, W / 2, 0.5, 0, -Math.PI / 2, wallMat);
  mkWall(D, 0.76, W / 2, 2.62, 0, -Math.PI / 2, wallMat);
  mkWall(1.54, 1.24, W / 2, 1.62, -1.63, -Math.PI / 2, wallMat);
  mkWall(1.84, 1.24, W / 2, 1.62, 1.48, -Math.PI / 2, wallMat);

  const trimMat = mat(0x3f3159);
  const trimN = new THREE.Mesh(new THREE.BoxGeometry(W, 0.1, 0.05), trimMat);
  trimN.position.set(0, 0.05, -D / 2 + 0.025);
  scene.add(trimN);

  const ambient = new THREE.AmbientLight(0xbba8e8, 0.72);
  scene.add(ambient);

  const ceilingLight = new THREE.PointLight(0xffd6ec, 0.85, 9);
  ceilingLight.position.set(0, 2.75, 0);
  scene.add(ceilingLight);

  const deskLampLight = new THREE.PointLight(0xffdfb8, 1.15, 5.5);
  deskLampLight.position.set(1.05, 1.38, -1.85);
  scene.add(deskLampLight);

  const moonLight = new THREE.PointLight(0x8fb8ff, 0.5, 4.5);
  moonLight.position.set(2.35, 1.65, -0.15);
  scene.add(moonLight);

  const sunLight = new THREE.DirectionalLight(0xfff1dc, 0);
  sunLight.position.set(4.5, 3.2, -0.3);
  scene.add(sunLight);

  const windowBounceLight = new THREE.PointLight(0xffe6f2, 0, 9);
  windowBounceLight.position.set(2.1, 1.7, -0.15);
  scene.add(windowBounceLight);

  const sunPatchMat = new THREE.MeshBasicMaterial({ color: 0xfff3d6, transparent: true, opacity: 0 });
  const sunPatch = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.45), sunPatchMat);
  sunPatch.rotation.x = -Math.PI / 2;
  sunPatch.position.set(1.15, 0.015, -0.15);
  scene.add(sunPatch);

  const interactables = [];
  const hotspotGroups = new Map();

  function addHotspot(id, obj) {
    hotspotGroups.set(id, obj);
    obj.traverse((child) => {
      if (child.isMesh) {
        child.userData.hotspot = id;
        child.userData.baseEmissive = child.material.emissive ? child.material.emissive.getHex() : 0x000000;
        interactables.push(child);
      }
    });
    scene.add(obj);
    return obj;
  }

  // 1. BED
  const bedGroup = new THREE.Group();
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 2.25), mat(0x5c4368));
  bedFrame.position.set(-1.55, 0.21, 1.05);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.22, 2.15), mat(0xfff0f6));
  mattress.position.set(-1.55, 0.52, 1.05);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.67, 0.24, 1.45), mat(0xe5b8dc));
  blanket.position.set(-1.55, 0.53, 0.72);
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.95, 0.12), mat(0x4d3659));
  headboard.position.set(-1.55, 0.68, 2.14);
  const pillow1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.38), mat(0xf8e4f4));
  pillow1.position.set(-1.9, 0.69, 1.82);
  const pillow2 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.38), mat(0xe6dcfb));
  pillow2.position.set(-1.2, 0.69, 1.82);
  bedGroup.add(bedFrame, mattress, blanket, headboard, pillow1, pillow2);
  addHotspot('bed', bedGroup);

  // 2. PHONE
  const phoneGroup = new THREE.Group();
  const phoneBody = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.3), mat(0x2d233d));
  const phoneScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.13, 0.25),
    new THREE.MeshBasicMaterial({ color: 0xf7c6e8 }),
  );
  phoneScreen.rotation.x = -Math.PI / 2;
  phoneScreen.position.y = 0.012;
  phoneGroup.add(phoneBody, phoneScreen);
  phoneGroup.position.set(-0.92, 0.66, 0.55);
  phoneGroup.rotation.y = 0.32;
  addHotspot('phone', phoneGroup);

  // 3. STUDY DESK + MUG
  const deskGroup = new THREE.Group();
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 0.82), mat(0x7c5d7e));
  deskTop.position.set(0.55, 0.82, -1.92);
  const legGeo = new THREE.BoxGeometry(0.08, 0.8, 0.08);
  [[-0.3, -2.25], [1.4, -2.25], [-0.3, -1.58], [1.4, -1.58]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, mat(0x533c59));
    leg.position.set(lx, 0.4, lz);
    deskGroup.add(leg);
  });
  const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.07, 0.52), mat(0xb9a6e8));
  chairSeat.position.set(0.35, 0.5, -1.28);
  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.07), mat(0xb9a6e8));
  chairBack.position.set(0.35, 0.78, -1.04);
  const book1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.22), mat(0xf2b8dc));
  book1.position.set(-0.08, 0.885, -1.85);
  book1.rotation.y = 0.22;
  const book2 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.2), mat(0xc9b8f0));
  book2.position.set(-0.06, 0.93, -1.84);
  book2.rotation.y = -0.15;
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.12, 12), mat(0xffe1ed));
  mug.position.set(0.88, 0.92, -1.78);
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.04, 12), mat(0x4d3659));
  lampBase.position.set(1.18, 0.88, -2.05);
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.38, 8), mat(0x4d3659));
  lampStem.position.set(1.18, 1.08, -2.05);
  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.2, 12, 1, true),
    mat(0xffd9ec, { side: THREE.DoubleSide, emissive: 0x552840 }),
  );
  lampShade.position.set(1.12, 1.28, -1.98);
  lampShade.rotation.z = 0.28;
  deskGroup.add(deskTop, chairSeat, chairBack, book1, book2, mug, lampBase, lampStem, lampShade);
  addHotspot('desk', deskGroup);

  // 4. DRAWER
  const drawerGroup = new THREE.Group();
  const drawerBox = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.74), mat(0x644969));
  drawerBox.position.set(1.16, 0.42, -1.92);
  const drawerFace1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.03), mat(0x88698f));
  drawerFace1.position.set(1.16, 0.58, -1.54);
  const drawerFace2 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.03), mat(0x88698f));
  drawerFace2.position.set(1.16, 0.28, -1.54);
  const knob1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.04), mat(0xf8e4f4));
  knob1.position.set(1.16, 0.58, -1.51);
  const knob2 = knob1.clone();
  knob2.position.set(1.16, 0.28, -1.51);
  drawerGroup.add(drawerBox, drawerFace1, drawerFace2, knob1, knob2);
  addHotspot('drawer', drawerGroup);

  // 5. LAPTOP
  const laptopGroup = new THREE.Group();
  const lapBase = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.025, 0.34), mat(0xd8cef0));
  lapBase.position.set(0.38, 0.875, -1.86);
  const lapHinge = new THREE.Group();
  lapHinge.position.set(0.38, 0.888, -2.02);
  lapHinge.rotation.x = 0.24;
  const lapLid = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.32, 0.02), mat(0xc6b6e8));
  lapLid.position.set(0, 0.16, 0);
  const lapTex = makeLaptopTexture();
  const lapScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.43, 0.27), new THREE.MeshBasicMaterial({ map: lapTex }));
  lapScreen.position.set(0, 0.16, 0.012);
  lapHinge.add(lapLid, lapScreen);
  const photoRing = new THREE.Mesh(
    new THREE.RingGeometry(0.07, 0.1, 20),
    new THREE.MeshBasicMaterial({ color: 0xff6b9d, side: THREE.DoubleSide }),
  );
  photoRing.position.set(0.38, 1.38, -1.92);
  laptopGroup.add(lapBase, lapHinge, photoRing);
  addHotspot('laptop', laptopGroup);

  // 6. FRAMED PHOTO
  const photoGroup = new THREE.Group();
  const frameBorder = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.04), mat(0xf2b8dc));
  const photoTex = makePhotoTexture();
  const photoPic = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.34), new THREE.MeshBasicMaterial({ map: photoTex }));
  photoPic.position.z = 0.022;
  photoGroup.add(frameBorder, photoPic);
  photoGroup.position.set(0.38, 1.72, -2.37);
  addHotspot('photo', photoGroup);

  // 7. SEE-THROUGH WINDOW + OUTER BREATH FOG PATCH (Bab 2)
  const winGroup = new THREE.Group();
  const frameMat = mat(0x4a3963);
  const winTop = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 1.58), frameMat);
  winTop.position.set(0.02, 0.66, 0);
  const winBottom = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 1.64), frameMat);
  winBottom.position.set(0.0, -0.66, 0);
  const winLeft = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.24, 0.08), frameMat);
  winLeft.position.set(0.02, 0, -0.75);
  const winRight = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.24, 0.08), frameMat);
  winRight.position.set(0.02, 0, 0.75);
  const nightPane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.42, 1.24),
    new THREE.MeshStandardMaterial({
      color: 0x7fa6d4,
      emissive: 0x162447,
      roughness: 0.14,
      metalness: 0.25,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    }),
  );
  nightPane.rotation.y = -Math.PI / 2;
  nightPane.position.x = 0.01;
  const fogTex = makeFogPatchTexture();
  const fogPatch = new THREE.Mesh(
    new THREE.PlaneGeometry(0.48, 0.42),
    new THREE.MeshBasicMaterial({ map: fogTex, transparent: true, opacity: 0.85, depthWrite: false }),
  );
  fogPatch.rotation.y = -Math.PI / 2;
  fogPatch.position.set(-0.01, -0.18, -0.12);
  const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.24, 0.05), frameMat);
  mullionV.position.x = 0.01;
  const mullionH = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 1.44), frameMat);
  mullionH.position.x = 0.01;
  const latch = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.12), mat(0xd8cef0));
  latch.position.set(-0.04, 0.02, 0);
  // Subtle fingerprint smudges on outer glass edge (Bab 3 rekaman)
  const fpGroup = new THREE.Group();
  [[-0.01, 0.14, 0.56], [-0.01, 0.06, 0.54], [-0.01, -0.02, 0.57]].forEach(([fx, fy, fz]) => {
    const dot = new THREE.Mesh(
      new THREE.CircleGeometry(0.024, 8),
      new THREE.MeshBasicMaterial({ color: 0xcfd8e8, transparent: true, opacity: 0.42 }),
    );
    dot.rotation.y = -Math.PI / 2;
    dot.position.set(fx, fy, fz);
    fpGroup.add(dot);
  });
  winGroup.add(winTop, winBottom, winLeft, winRight, nightPane, fogPatch, mullionV, mullionH, latch, fpGroup);
  winGroup.position.set(2.58, 1.62, -0.15);
  addHotspot('window', winGroup);

  // Real Backyard visible through East window (day & night!) + Bab 3 night runner!
  const backyardGroup = new THREE.Group();
  const byGrassMat = mat(0x283a2e, { roughness: 0.95 });
  const byGround = new THREE.Mesh(new THREE.PlaneGeometry(14, 18), byGrassMat);
  byGround.rotation.x = -Math.PI / 2;
  byGround.position.set(9.2, -0.02, -0.15);

  const byPatioMat = mat(0x4b4e5a, { roughness: 0.9 });
  const byPatio = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 7.6), byPatioMat);
  byPatio.position.set(3.18, 0.02, -0.15);
  // Stepping stones across the lawn
  for (let i = 0; i < 4; i++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.04, 0.44), byPatioMat);
    st.position.set(4.15 + i * 0.88, 0.01, -0.15 + (i % 2 === 0 ? -0.18 : 0.16));
    backyardGroup.add(st);
  }

  // Plastered backyard perimeter wall + top trim + side walls (zero void!)
  const byFenceMat = mat(0x4c5366, { roughness: 0.88 });
  const byFenceCapMat = mat(0x363b4a);
  const byFence = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.85, 11.4), byFenceMat);
  byFence.position.set(7.9, 0.92, -0.15);
  const byFenceCap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 11.5), byFenceCapMat);
  byFenceCap.position.set(7.9, 1.88, -0.15);
  const bySideL = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.85, 0.22), byFenceMat);
  bySideL.position.set(5.2, 0.92, -5.6);
  const bySideR = bySideL.clone();
  bySideR.position.z = 5.3;
  backyardGroup.add(byGround, byPatio, byFence, byFenceCap, bySideL, bySideR);

  // Clothesline (jemuran) on the south-side yard
  const poleMat = mat(0x63697a);
  const clPole1 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.7, 8), poleMat);
  clPole1.position.set(6.2, 0.85, 1.45);
  const clPole2 = clPole1.clone();
  clPole2.position.set(6.2, 0.85, 3.45);
  const clWire = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 2.0, 6), poleMat);
  clWire.rotation.x = Math.PI / 2;
  clWire.position.set(6.2, 1.62, 2.45);
  backyardGroup.add(clPole1, clPole2, clWire);

  // Bushes & backyard trees near the fence (framing the yard!)
  const byFoliageMat = mat(0x233829, { roughness: 0.9 });
  const byTrunkMat = mat(0x46362c);
  [
    [7.1, 0.42, -2.6, 0.65],
    [7.2, 0.36, -1.75, 0.5],
    [7.15, 0.42, 2.55, 0.68],
    [6.85, 0.32, 3.35, 0.48],
  ].forEach(([bx, by, bz, br]) => {
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 1), byFoliageMat);
    bush.position.set(bx, by, bz);
    bush.scale.set(1.0, 0.78, 1.15);
    backyardGroup.add(bush);
  });
  // Two taller garden trees rising behind the fence
  [
    [8.8, -2.9, 1.25],
    [9.1, 2.7, 1.15],
  ].forEach(([tx, tz, ts]) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 2.6, 8), byTrunkMat);
    trunk.position.set(tx, 1.3, tz);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15 * ts, 1), byFoliageMat);
    crown.position.set(tx, 3.05, tz);
    backyardGroup.add(trunk, crown);
  });

  // Neighboring houses behind the backyard fence (matches neighborhood palette!)
  const byNeighborMat = mat(0x3a4052, { roughness: 0.9 });
  const byRoofMat = mat(0x2c3242);
  [
    [12.2, -3.4, 5.2, 4.4],
    [12.5, 2.1, 5.6, 4.8],
  ].forEach(([nx, nz, nw, nh]) => {
    const nb = new THREE.Mesh(new THREE.BoxGeometry(3.8, nh, nw), byNeighborMat);
    nb.position.set(nx, nh / 2, nz);
    const nr = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.5, 4), byRoofMat);
    nr.rotation.y = Math.PI / 4;
    nr.position.set(nx, nh + 0.75, nz);
    backyardGroup.add(nb, nr);
  });

  // Soft outdoor garden/moon spill light so the backyard & sprinting figure are clearly visible!
  const backyardLight = new THREE.PointLight(0xaec6f0, 1.35, 16);
  backyardLight.position.set(5.4, 3.4, -0.15);
  backyardGroup.add(backyardLight);

  // Subtle night moon & stars high above the backyard fence (fade out in morning)
  const moonDiscMat = new THREE.MeshBasicMaterial({ color: 0xeaf2ff, transparent: true, opacity: 0.88, fog: false });
  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(0.45, 20), moonDiscMat);
  moonDisc.rotation.y = -Math.PI / 2;
  moonDisc.position.set(17.5, 5.6, -2.5);
  backyardGroup.add(moonDisc);

  const starMat = new THREE.MeshBasicMaterial({ color: 0xdce8ff, transparent: true, opacity: 0.72, fog: false });
  [
    [17.4, 6.2, 0.8], [17.4, 4.9, 2.4], [17.4, 6.7, -4.2],
    [17.4, 5.4, 4.1], [17.4, 6.9, -0.7], [17.4, 4.6, -4.6],
  ].forEach(([sx, sy, sz]) => {
    const st = new THREE.Mesh(new THREE.CircleGeometry(0.055, 6), starMat);
    st.rotation.y = -Math.PI / 2;
    st.position.set(sx, sy, sz);
    backyardGroup.add(st);
  });

  // Sprinting dark-jacketed figure for Bab 3 night window event!
  const bab3Runner = createHumanoid({
    shirtCol: 0x161a24, pantsCol: 0x131620, skinCol: 0xc9b4a8, hairCol: 0x0e1016,
    jacketCol: 0x141722, capCol: 0x0e1018, longSleeves: true, scale: 1.0,
  });
  bab3Runner.position.set(4.65, 0.0, -2.35);
  bab3Runner.rotation.y = 0; // faces +Z (sprinting left -> right across the window!)
  bab3Runner.visible = false;
  backyardGroup.add(bab3Runner);
  scene.add(backyardGroup);

  // Sticky Note on wall near window (Bab 3 rekaman)
  const stickyGroup = new THREE.Group();
  const stickyPaper = new THREE.Mesh(
    new THREE.BoxGeometry(0.015, 0.19, 0.19),
    mat(0xfff099, { roughness: 0.9 }),
  );
  stickyGroup.add(stickyPaper);
  stickyGroup.position.set(2.58, 1.48, -1.24);
  stickyGroup.rotation.x = 0.07;
  addHotspot('stickyNote', stickyGroup);

  // Ren Lihat target beacon rings (window & drawer)
  const rlWinRing = new THREE.Mesh(
    new THREE.RingGeometry(0.11, 0.16, 20),
    new THREE.MeshBasicMaterial({ color: 0xffd966, side: THREE.DoubleSide }),
  );
  rlWinRing.position.set(2.38, 1.62, -0.15);
  rlWinRing.visible = false;
  const rlDrawerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.09, 0.13, 20),
    new THREE.MeshBasicMaterial({ color: 0xffd966, side: THREE.DoubleSide }),
  );
  rlDrawerRing.position.set(1.05, 0.58, -1.45);
  rlDrawerRing.visible = false;
  scene.add(rlWinRing, rlDrawerRing);

  // 8. CURTAINS
  const curtainGroup = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.85, 8), mat(0x4a3963));
  rod.rotation.x = Math.PI / 2;
  rod.position.set(2.46, 2.36, -0.15);
  const curtainMat = mat(0xf3c6e4, { side: THREE.DoubleSide });
  const curtainLeft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.52, 0.78), curtainMat);
  curtainLeft.position.set(2.45, 1.58, -0.56);
  const curtainRight = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.52, 0.78), curtainMat.clone());
  curtainRight.position.set(2.45, 1.58, 0.26);
  curtainGroup.add(rod, curtainLeft, curtainRight);
  addHotspot('curtain', curtainGroup);

  // 9. DOOR + beacon ring when ready to leave for school
  const doorGroup = new THREE.Group();
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.15, 0.98), mat(0x574169));
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.23, 1.08), mat(0x3f2e52));
  doorFrame.position.x = -0.01;
  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), mat(0xf8e4f4));
  doorKnob.position.set(0.06, -0.05, 0.34);
  doorGroup.add(doorFrame, doorPanel, doorKnob);
  doorGroup.position.set(-2.56, 1.08, -1.25);
  addHotspot('door', doorGroup);

  const doorRing = new THREE.Mesh(
    new THREE.RingGeometry(0.08, 0.12, 20),
    new THREE.MeshBasicMaterial({ color: 0xffd966, side: THREE.DoubleSide }),
  );
  doorRing.position.set(-2.42, 1.25, -1.25);
  scene.add(doorRing);

  // 10. SCHOOLBAG (`bag`) beside desk + pastel cat keychain!
  const bagGroup = new THREE.Group();
  const bagMain = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.24), mat(0x6c588c));
  bagMain.position.y = 0.22;
  const bagFront = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.06), mat(0x8b75ad));
  bagFront.position.set(0, 0.16, 0.14);
  // Cute pastel pink cat keychain hanging on front zipper!
  const kcGroup = new THREE.Group();
  const kcHead = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), mat(0xffbfd9));
  const kcEarL = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.045, 6), mat(0xffbfd9));
  kcEarL.position.set(-0.032, 0.05, 0);
  const kcEarR = kcEarL.clone();
  kcEarR.position.x = 0.032;
  const kcStrap = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.06, 6), mat(0xffe066));
  kcStrap.position.y = 0.06;
  kcGroup.add(kcHead, kcEarL, kcEarR, kcStrap);
  kcGroup.position.set(0.08, 0.26, 0.17);
  bagGroup.add(bagMain, bagFront, kcGroup);
  bagGroup.position.set(-0.66, 0.01, -1.86);
  bagGroup.rotation.y = 0.35;
  addHotspot('bag', bagGroup);

  const kcRing = new THREE.Mesh(
    new THREE.RingGeometry(0.07, 0.1, 20),
    new THREE.MeshBasicMaterial({ color: 0xff6b9d, side: THREE.DoubleSide }),
  );
  kcRing.position.set(-0.66, 0.66, -1.82);
  scene.add(kcRing);

  const acBox = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.24, 0.22), mat(0xe6dcfb));
  acBox.position.set(-1.35, 2.55, -2.28);
  scene.add(acBox);

  // 11. CLOSET / LEMARI PAKAIAN (objek dekoratif dulu, siap dipakai untuk mekanik ngumpet nanti!)
  // Posisi di dinding selatan-timur (Z = +2.03, menghadap utara -Z) supaya punya pandangan langsung ke pintu & jendela.
  const closetGroup = new THREE.Group();
  const closetWood = mat(0x5b446e);
  const closetTrim = mat(0x473359);
  const closetDoorMat = mat(0x6e5482);
  const closetSlatMat = mat(0x4c375e);
  const closetInsideMat = mat(0x231a30);
  const closetHandleMat = mat(0xf8e4f4, { roughness: 0.4, metalness: 0.2 });

  const cw = 1.36;
  const ch = 2.18;
  const cd = 0.66;

  // Rangka hollow lemari (belakang, samping kiri/kanan, alas, atap) + interior gelap
  const clBack = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, 0.05), closetInsideMat);
  clBack.position.set(0, ch / 2, cd / 2 - 0.025);
  const clSideL = new THREE.Mesh(new THREE.BoxGeometry(0.06, ch, cd), closetWood);
  clSideL.position.set(-cw / 2 + 0.03, ch / 2, 0);
  const clSideR = clSideL.clone();
  clSideR.position.x = cw / 2 - 0.03;
  const clBase = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.1, cd), closetTrim);
  clBase.position.set(0, 0.05, 0);
  const clTop = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.06, 0.08, cd + 0.05), closetTrim);
  clTop.position.set(0, ch + 0.02, -0.01);
  const clDivider = new THREE.Mesh(new THREE.BoxGeometry(0.03, ch - 0.14, 0.04), closetTrim);
  clDivider.position.set(0, ch / 2 + 0.02, -cd / 2 + 0.03);
  const clRail = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, cw - 0.14, 8), closetHandleMat);
  clRail.rotation.z = Math.PI / 2;
  clRail.position.set(0, 1.72, 0.02);
  closetGroup.add(clBack, clSideL, clSideR, clBase, clTop, clDivider, clRail);

  // Daun pintu kiri & kanan dengan kisi-kisi (louver) & engsel pivot siap dibuka nanti
  const makeClosetDoor = (isLeft) => {
    const pivot = new THREE.Group();
    const doorW = (cw - 0.14) / 2;
    const doorH = ch - 0.16;
    pivot.position.set(isLeft ? -cw / 2 + 0.06 : cw / 2 - 0.06, 0.1, -cd / 2 + 0.02);
    const offsetX = isLeft ? doorW / 2 : -doorW / 2;

    const panel = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.012, doorH, 0.035), closetDoorMat);
    panel.position.set(offsetX, doorH / 2, 0);
    pivot.add(panel);

    // Kisi-kisi atas (louver slats) untuk ventilasi & celah intip
    const louverFrame = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.12, 0.78, 0.042), closetTrim);
    louverFrame.position.set(offsetX, doorH * 0.68, -0.004);
    pivot.add(louverFrame);
    for (let i = 0; i < 8; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.16, 0.045, 0.05), closetSlatMat);
      slat.position.set(offsetX, doorH * 0.68 - 0.31 + i * 0.088, -0.009);
      slat.rotation.x = 0.25;
      pivot.add(slat);
    }

    // Panel dekoratif bawah
    const lowerInset = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.14, 0.66, 0.042), closetWood);
    lowerInset.position.set(offsetX, doorH * 0.24, -0.004);
    pivot.add(lowerInset);

    // Pegangan pintu (handle)
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.18, 0.04), closetHandleMat);
    handle.position.set(isLeft ? doorW - 0.065 : -doorW + 0.065, doorH * 0.48, -0.032);
    pivot.add(handle);

    return pivot;
  };
  const closetDoorLeft = makeClosetDoor(true);
  const closetDoorRight = makeClosetDoor(false);
  closetGroup.add(closetDoorLeft, closetDoorRight);

  // Kotak penyimpanan kecil di atas lemari biar terasa natural di kamar Iko
  const topBox1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.34), mat(0xd8b4e2));
  topBox1.position.set(-0.26, ch + 0.17, 0.04);
  topBox1.rotation.y = 0.12;
  const topBox2 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.28), mat(0xf2b8dc));
  topBox2.position.set(0.28, ch + 0.14, 0.06);
  topBox2.rotation.y = -0.18;
  closetGroup.add(topBox1, topBox2);

  closetGroup.position.set(1.35, 0, 2.03);
  scene.add(closetGroup);

  // ---------- Story & Mode Sync ----------
  let story = loadStory();
  const getCh = () => cameraChapters[story.chapter] || cameraChapters[1];
  let renLihatInterval = null;
  let renLihatLeft = 0;
  let renLihatZoomTarget = null;
  let renLihatActiveKind = null;
  let renLihatDoneKind = null;
  let renLihatCurtainOpen = false;

  // Night Bab 2 interactive window fog & curtain close state (declared before syncModeUI!)
  let walkingToWindow = false;
  let atWindowNight = false;
  let windowWalkCurve = null;
  let windowWalkProg = 0;
  let windowStepAccum = 0;
  let fogCleared = false;
  let fogOpacity = 0.85;
  let curtainsClosedNight = false;

  // Bab 3 optional night window runner + panic + call Ren state
  let bab3CurtainOpen = false;
  let bab3RunnerActive = false;
  let bab3RunnerProg = 0;
  let bab3RunnerStepAccum = 0;
  let bab3RunnerDone = false;
  let bab3PanicLocked = false;
  let bab3TenseAmb = null;

  const clearRenLihatTimer = () => {
    if (renLihatInterval) {
      clearInterval(renLihatInterval);
      renLihatInterval = null;
    }
    renLihatActiveKind = null;
  };

  const startRenLihatCountdown = (kind) => {
    clearRenLihatTimer();
    renLihatActiveKind = kind;
    renLihatLeft = bab3RenLihat.timeoutSec;
    const baseHint = kind === 'window' ? bab3RenLihat.window.hint : bab3RenLihat.drawer.hint;
    papBar.hidden = false;
    papBarText.textContent = `${baseHint} (${renLihatLeft}d)`;
    renLihatInterval = setInterval(() => {
      if (!body.isConnected || destroyed || renLihatDoneKind === kind) {
        clearRenLihatTimer();
        return;
      }
      renLihatLeft -= 1;
      if (renLihatLeft <= 0) {
        clearRenLihatTimer();
        renLihatDoneKind = kind;
        window.dispatchEvent(
          new CustomEvent(kind === 'window' ? 'happios:bab3-window' : 'happios:bab3-drawer', {
            detail: { checked: false },
          }),
        );
        openWindow(chatcatApp);
      } else {
        papBarText.textContent = `${baseHint} (${renLihatLeft}d)`;
      }
    }, 1000);
  };

  let bab4PreBlackoutTimer = null;
  let bab4PreBlackoutClicks = 0;
  let bab4PreBlackoutTriggered = false;
  const triggerBab4Blackout = () => {
    if (bab4PreBlackoutTriggered || destroyed || !body.isConnected) return;
    bab4PreBlackoutTriggered = true;
    clearTimeout(bab4PreBlackoutTimer);
    bab4PreBlackoutTimer = null;
    const sNext = loadStory();
    if (sNext.chapter !== 4 || sNext.phase !== 'REKAMAN_SEBELUM_GELAP') return;
    sNext.phase = 'BLACKOUT_AWAL';
    sNext.timeLabel = '21.30';
    sNext.timeOfDay = 'night';
    saveStory(sNext, { silent: true });
    destroyed = true;
    renderCamera(body);
  };

  const syncModeUI = () => {
    story = loadStory();
    // If phase transitioned to a non-bedroom Bab 2/3/4 scene or Bab 4 walk scene, switch scene!
    if (
      ((story.chapter === 2 || story.chapter === 3 || story.chapter === 4) && NON_BEDROOM_PHASES.has(story.phase)) ||
      (story.chapter === 4 && BAB4_WALK_PHASES.has(story.phase))
    ) {
      clearRenLihatTimer();
      clearTimeout(bab4PreBlackoutTimer);
      destroyed = true;
      renderCamera(body);
      return;
    }

    const ch = getCh();
    const waitingTask = story.waiting === 'task_photo';
    const waitingSelfie = story.waiting === 'selfie';
    const waitingKc = story.waiting === 'keychain_photo';
    const waitingRlWin = story.waiting === 'bab3_ren_lihat_window';
    const waitingRlDrawer = story.waiting === 'bab3_ren_lihat_drawer';
    const readyToLeaveSchool = (story.chapter === 2 || story.chapter === 3 || story.chapter === 4) && story.phase === 'PAGI_BERANGKAT';
    const isMorning = story.timeOfDay === 'morning';
    const canSleep = story.done && !story.slept && !isMorning;
    const promptCurtain = isMorning && !story.curtainsOpen && !waitingTask && !waitingSelfie && !readyToLeaveSchool;

    const isBab2NightRec = story.chapter === 2 && !isMorning;
    const isBab3NightRec = story.chapter === 3 && !isMorning;
    const isBab4PreBlackout = story.chapter === 4 && story.phase === 'REKAMAN_SEBELUM_GELAP' && !isMorning;
    fogPatch.visible = !!((isBab2NightRec || isBab4PreBlackout) && ch.fogOnGlass && !fogCleared);
    fpGroup.visible = !!(isBab3NightRec && ch.fingerprintsOnWindow);
    stickyGroup.visible = !!(
      (isBab3NightRec && ch.stickyNoteVisible && story.phase === 'CAMERA_REKAMAN') ||
      (isBab4PreBlackout && (story.flags.confrontCount || 0) >= 2)
    );
    // Slightly open drawer in Bab 3 night (Ren Lihat / Rekaman)
    drawerGroup.position.z = isBab3NightRec && (waitingRlDrawer || story.phase === 'CAMERA_REKAMAN') ? 0.14 : 0;
    // Loose latch angle in Bab 3 night
    latch.rotation.z = isBab3NightRec ? 0.55 : 0;
    // Shifted mug in Bab 2 night recording, back to original place in Bab 3/4!
    mug.position.set(isBab2NightRec && ch.movedMug ? -0.22 : 0.88, 0.92, isBab2NightRec && ch.movedMug ? -1.62 : -1.78);
    kcGroup.visible = !!story.flags.openedGift;
    bagGroup.visible = story.chapter >= 2;

    if (vigEl && typeof ch.vignetteStrength === 'function' && (isBab2NightRec || isBab3NightRec || isBab4PreBlackout)) {
      vigEl.style.opacity = String(ch.vignetteStrength(story.flags));
    } else if (vigEl) {
      vigEl.style.opacity = '';
    }

    wrap.classList.toggle('morning', isMorning && story.curtainsOpen);
    const tsBase = (story.timeLabel || (isMorning ? '06.12' : '02.47')).replace('.', ':');
    // Bab 3 & Bab 4 tunneling foreshadowing: timestamp drifts by +03s vs Chatcat clock
    const tsLabel = (story.chapter === 3 || story.chapter === 4) && !isMorning ? `${tsBase}:03` : tsBase;
    body.querySelector('.cam-rec').innerHTML = `<i class="cam-dot"></i> REC • ${tsLabel}`;
    if (arsipBtn) arsipBtn.hidden = story.chapter < 4;

    photoRing.visible = waitingTask;
    kcRing.visible = waitingKc;
    doorRing.visible = readyToLeaveSchool;
    rlWinRing.visible = waitingRlWin && renLihatDoneKind !== 'window';
    rlDrawerRing.visible = waitingRlDrawer && renLihatDoneKind !== 'drawer';
    selfieBtn.hidden = !waitingSelfie;
    skipPhotoBtn.hidden = !(waitingTask || waitingKc);
    papBar.hidden = !(waitingTask || waitingKc || waitingSelfie || waitingRlWin || waitingRlDrawer || canSleep || promptCurtain || readyToLeaveSchool || isBab4PreBlackout);

    if (isBab4PreBlackout && !bab4PreBlackoutTimer && !bab4PreBlackoutTriggered) {
      bab4PreBlackoutTimer = setTimeout(triggerBab4Blackout, 30000);
    } else if (!isBab4PreBlackout && bab4PreBlackoutTimer) {
      clearTimeout(bab4PreBlackoutTimer);
      bab4PreBlackoutTimer = null;
    }

    if (waitingRlWin && renLihatActiveKind !== 'window' && renLihatDoneKind !== 'window') {
      startRenLihatCountdown('window');
    } else if (waitingRlDrawer && renLihatActiveKind !== 'drawer' && renLihatDoneKind !== 'drawer') {
      startRenLihatCountdown('drawer');
    } else if (!waitingRlWin && !waitingRlDrawer) {
      clearRenLihatTimer();
    }

    if (waitingSelfie) papBarText.textContent = 'Ren minta pap! Klik tombol "Ambil Pap Diri" di bawah.';
    else if (waitingTask) papBarText.textContent = ch.photoHint;
    else if (waitingKc) papBarText.textContent = ch.keychainHint;
    else if (waitingRlWin || waitingRlDrawer) { /* managed by countdown */ }
    else if (readyToLeaveSchool) papBarText.textContent = ch.morningLeaveHint;
    else if (isBab4PreBlackout) papBarText.textContent = ch.preBlackoutHint;
    else if (canSleep) papBarText.textContent = ch.sleepHint;
    else if (promptCurtain) papBarText.textContent = ch.morningHint;
  };
  syncModeUI();
  if (destroyed) return;

  let flickerUntil = 0;
  if (getCh().lampFlicker?.(story.flags)) {
    flickerUntil = performance.now() + 950;
  }

  // Foreshadowing tunneling: satu kali kursor bergerak sendiri (~0.5 detik) saat membuka Camera.exe malam Bab 2 / Bab 3
  const ghostFlagKey = story.chapter === 3 ? 'sawGhostCursorB3' : 'sawGhostCursor';
  if ((story.chapter === 2 || story.chapter === 3) && story.phase === 'CAMERA_REKAMAN' && !story.flags[ghostFlagKey]) {
    const sMark = loadStory();
    sMark.flags[ghostFlagKey] = true;
    saveStory(sMark, { silent: true });
    setTimeout(() => {
      if (!body.isConnected || destroyed) return;
      const ghost = document.createElement('div');
      ghost.className = 'cam-ghost-cursor';
      ghost.innerHTML = `<svg width="16" height="20" viewBox="0 0 16 20"><path d="M1 1 L1 16 L5 12.5 L8 18.5 L10.5 17.3 L7.5 11.3 L13 11.3 Z" fill="#fff" stroke="#1e1830" stroke-width="1.3"/></svg>`;
      wrap.appendChild(ghost);
      setTimeout(() => ghost.remove(), 620);
    }, 650);
  }

  // Bab 3 tunneling foreshadowing: CAM_01 sesekali berkedip jadi HP_IKO selama 1 frame (~85ms)
  let camFlickerTimer = null;
  if (story.chapter === 3 && camIdTag) {
    camFlickerTimer = setInterval(() => {
      if (!body.isConnected || destroyed) {
        clearInterval(camFlickerTimer);
        return;
      }
      if (Math.random() < 0.35) {
        camIdTag.textContent = 'HP_IKO';
        setTimeout(() => {
          if (camIdTag) camIdTag.textContent = 'CAM_01';
        }, 85);
      }
    }, 3400);
  }

  // ---------- 360° Drag Controls + Raycasting ----------
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hoveredId = null;
  let dragging = false;
  let downPos = null;
  let vnTimer;
  let walkingToDoor = false;
  let atDoorBab3 = false;
  let doorWalkCurve = null;
  let doorWalkProg = 0;
  let doorStepAccum = 0;
  let lastFrameTs = performance.now();

  const isModalOpen = () => walkingToDoor || walkingToWindow || bab3PanicLocked || !photoModal.hidden || !selfieModal.hidden || !sleepModal.hidden || !kcModal.hidden || !callModal.hidden;

  const setHovered = (id) => {
    if (hoveredId === id) return;
    if (hoveredId && hotspotGroups.has(hoveredId)) {
      hotspotGroups.get(hoveredId).traverse((c) => {
        if (c.isMesh && c.material.emissive) c.material.emissive.setHex(c.userData.baseEmissive || 0);
      });
    }
    hoveredId = id;
    if (id && hotspotGroups.has(id)) {
      const waitingTask = story.waiting === 'task_photo';
      const waitingKc = story.waiting === 'keychain_photo';
      const isMorning = story.timeOfDay === 'morning';
      const canSleep = story.done && !story.slept && !isMorning;
      const readyLeave = (story.chapter === 2 || story.chapter === 3 || story.chapter === 4) && story.phase === 'PAGI_BERANGKAT';
      const dim = (waitingTask && id !== 'laptop') || (waitingKc && id !== 'bag');
      hotspotGroups.get(id).traverse((c) => {
        if (c.isMesh && c.material.emissive) {
          c.material.emissive.setHex(dim ? 0x1d162b : 0x4c3568);
        }
      });
      if (waitingTask && id === 'laptop') hoverTag.textContent = 'Ambil Foto Tugas';
      else if (waitingKc && id === 'bag') hoverTag.textContent = 'Foto Gantungan Kunci';
      else if (readyLeave && id === 'door') hoverTag.textContent = 'Pintu (Berangkat Sekolah)';
      else if (canSleep && id === 'bed') hoverTag.textContent = `Kasur (Tidur & Akhiri Bab ${story.chapter})`;
      else if (isMorning && id === 'curtain') hoverTag.textContent = story.curtainsOpen ? 'Tutup Tirai' : 'Buka Tirai';
      else hoverTag.textContent = LABELS[id] || id;
      hoverTag.hidden = false;
      canvas.style.cursor = 'pointer';
    } else {
      hoverTag.hidden = true;
      canvas.style.cursor = dragging ? 'grabbing' : 'grab';
    }
  };

  const showLine = (text, glitchy = false) => {
    clearTimeout(vnTimer);
    vnName.textContent = 'Iko';
    vnChoices.innerHTML = '';
    vnText.textContent = text;
    vnBox.classList.toggle('vn-glitch', glitchy);
    vnBox.hidden = false;
    if (glitchy) playStatic(0.16, 0.04);
    vnTimer = setTimeout(() => { vnBox.hidden = true; }, 4400);
  };

  const showVnDialog = (speaker, text, choices = null, glitchy = false) => {
    clearTimeout(vnTimer);
    vnName.textContent = speaker;
    vnText.textContent = text;
    vnChoices.innerHTML = '';
    vnBox.classList.toggle('vn-glitch', glitchy);
    vnBox.hidden = false;
    if (choices?.length) {
      choices.forEach((c) => {
        const b = document.createElement('button');
        b.className = 'cc-choice';
        b.textContent = c.label;
        b.onclick = (e) => {
          e.stopPropagation();
          c.onPick();
        };
        vnChoices.appendChild(b);
      });
    }
  };

  const pickHotspot = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster
      .intersectObjects(interactables, false)
      .filter((h) => h.object.visible && h.object.parent?.visible !== false);
    return hits[0]?.object?.userData?.hotspot || null;
  };

  const handleHotspotClick = (id) => {
    story = loadStory();
    const ch = getCh();

    // 1. Bab 2, Bab 3 & Bab 4 Morning: Click Door to leave for school -> walk to door first!
    if ((story.chapter === 2 || story.chapter === 3 || story.chapter === 4) && story.phase === 'PAGI_BERANGKAT' && id === 'door') {
      if (walkingToDoor) return;
      if (story.chapter === 3 && (atDoorBab3 || story.waiting !== 'bab3_leave_door')) {
        playClick();
        showLine('Balas chat Ren dulu di Chatcat.exe sebelum berangkat.');
        openWindow(chatcatApp);
        return;
      }
      playClick();
      walkingToDoor = true;
      setHovered(null);
      vnBox.hidden = true;
      doorWalkProg = 0;
      doorStepAccum = 0;
      lastFrameTs = performance.now();
      doorWalkCurve = new THREE.CatmullRomCurve3([
        camera.position.clone(),
        new THREE.Vector3(-0.95, 1.56, -0.65),
        new THREE.Vector3(-1.82, 1.56, -1.25),
      ]);
      return;
    }

    // 1b. Bab 3 Ren Lihat 1 (Window) & 2 (Drawer)
    if (story.chapter === 3 && story.waiting === 'bab3_ren_lihat_window') {
      if (id === 'curtain' && renLihatDoneKind !== 'window') {
        playClick();
        renLihatCurtainOpen = true;
        showLine('Tirai kubuka setengah. Sekarang klik Jendela buat cek gerendelnya.');
        return;
      }
      if (id === 'window' && renLihatDoneKind !== 'window') {
        if (!renLihatCurtainOpen) {
          playClick();
          showLine('Buka tirainya dulu sebelum mengecek jendela.');
          return;
        }
        playClick();
        renLihatDoneKind = 'window';
        clearRenLihatTimer();
        renLihatZoomTarget = { yaw: -Math.PI / 2, pitch: 0.02, fov: 44 };
        showLine(bab3RenLihat.window.clickedText, true);
        window.dispatchEvent(new CustomEvent('happios:bab3-window', { detail: { checked: true } }));
        setTimeout(() => {
          renLihatZoomTarget = null;
          if (body.isConnected && !destroyed) openWindow(chatcatApp);
        }, 1600);
      } else {
        playClick();
        showLine('Ren minta cek jendela dulu. Klik Tirai untuk membukanya setengah, lalu klik Jendela.');
      }
      return;
    }
    if (story.chapter === 3 && story.waiting === 'bab3_ren_lihat_drawer') {
      if (id === 'drawer' && renLihatDoneKind !== 'drawer') {
        playClick();
        renLihatDoneKind = 'drawer';
        clearRenLihatTimer();
        renLihatZoomTarget = { yaw: -0.65, pitch: -0.32, fov: 44 };
        showLine(bab3RenLihat.drawer.clickedText, true);
        window.dispatchEvent(new CustomEvent('happios:bab3-drawer', { detail: { checked: true } }));
        setTimeout(() => {
          renLihatZoomTarget = null;
          if (body.isConnected && !destroyed) openWindow(chatcatApp);
        }, 1600);
      } else {
        playClick();
        showLine('Ren minta cek laci dulu. Klik Laci di meja.');
      }
      return;
    }

    // 2. Laptop task photo mode (Bab 1)
    if (story.waiting === 'task_photo' && id === 'laptop') {
      playShutter();
      flashEl.hidden = false;
      setTimeout(() => { flashEl.hidden = true; }, 220);
      papQuote.textContent = `"${ch.photoText}"`;
      photoModal.hidden = false;
      return;
    }
    if (story.waiting === 'task_photo' && id !== 'laptop') {
      playClick();
      showLine('Ren lagi nungguin foto tugas di laptop. Klik laptop di meja belajar.');
      return;
    }

    // 3. Keychain photo mode on schoolbag (Bab 2 H.2)
    if (story.waiting === 'keychain_photo' && id === 'bag') {
      playShutter();
      flashEl.hidden = false;
      setTimeout(() => { flashEl.hidden = true; }, 220);
      kcQuote.textContent = `"${ch.keychainText}"`;
      kcModal.hidden = false;
      return;
    }
    if (story.waiting === 'keychain_photo' && id !== 'bag') {
      playClick();
      showLine('Ren pengen lihat gantungan kuncinya. Klik Tas Sekolah di dekat meja.');
      return;
    }

    // 4. End-of-chapter sleep on the bed! (Bab 3 optional window event can be skipped by sleeping directly!)
    if (story.done && !story.slept && story.timeOfDay !== 'morning' && id === 'bed') {
      playClick();
      sleepModal.querySelector('.cam-sleep-title').textContent = `Tidur & Akhiri Bab ${story.chapter}?`;
      sleepModal.hidden = false;
      return;
    }

    // 5. Morning interactive curtains
    if (story.timeOfDay === 'morning' && id === 'curtain') {
      playClick();
      const opened = toggleMorningCurtains();
      syncModeUI();
      showLine(opened ? ch.curtainOpenedText : ch.curtainClosedText);
      return;
    }

    // 5b. Bab 3 Optional Night Window Event (CAMERA_REKAMAN):
    // Curtain starts CLOSED. If player opens curtain & clicks window -> walks to window -> sees runner outside -> panics & slams curtain -> Call Ren or Sleep!
    const isBab3Rekaman = story.chapter === 3 && story.phase === 'CAMERA_REKAMAN' && story.timeOfDay !== 'morning';
    if (isBab3Rekaman && id === 'curtain') {
      playClick();
      if (bab3RunnerDone) {
        showLine('Gorden sudah kututup rapat. Jangan dibuka lagi.');
        return;
      }
      bab3CurtainOpen = !bab3CurtainOpen;
      showLine(bab3CurtainOpen ? bab3NightWindowEvent.curtainOpened : 'Tirai kututup lagi.');
      return;
    }
    if (isBab3Rekaman && id === 'window' && !bab3RunnerDone && !walkingToWindow) {
      playClick();
      if (!bab3CurtainOpen) {
        showLine(bab3NightWindowEvent.curtainClosedHint);
        return;
      }
      walkingToWindow = true;
      setHovered(null);
      vnBox.hidden = true;
      windowWalkProg = 0;
      windowStepAccum = 0;
      lastFrameTs = performance.now();
      windowWalkCurve = new THREE.CatmullRomCurve3([
        camera.position.clone(),
        new THREE.Vector3(0.35, 1.5, 0.3),
        new THREE.Vector3(1.38, 1.54, -0.14),
      ]);
      return;
    }

    // 6. Bab 2 Night Recording: Walk up to foggy window -> fog disappears -> close curtains!
    const isBab2NightFog = story.chapter === 2 && story.timeOfDay !== 'morning' && !!ch.fogOnGlass;
    if (isBab2NightFog && id === 'window' && !fogCleared && !walkingToWindow) {
      playClick();
      walkingToWindow = true;
      setHovered(null);
      vnBox.hidden = true;
      windowWalkProg = 0;
      windowStepAccum = 0;
      lastFrameTs = performance.now();
      windowWalkCurve = new THREE.CatmullRomCurve3([
        camera.position.clone(),
        new THREE.Vector3(0.35, 1.5, 0.3),
        new THREE.Vector3(1.38, 1.54, -0.14),
      ]);
      return;
    }

    if (isBab2NightFog && id === 'curtain') {
      playClick();
      if (!fogCleared) {
        showLine('Tirainya kebuka sedikit, dan ada embun di kaca... Coba hampiri jendelanya dulu.', true);
      } else if (!curtainsClosedNight) {
        curtainsClosedNight = true;
        atWindowNight = false;
        showLine('Gorden sudah kututup rapat. Mending balik ke kasur dan tidur aja.');
        papBarText.textContent = ch.sleepHint;
      } else {
        showLine('Gordennya sudah kututup rapat.');
      }
      return;
    }

    playClick();
    // Track explored objects in Bab 3 CAMERA_REKAMAN & Bab 4 REKAMAN_SEBELUM_GELAP
    if (story.chapter === 3 && story.phase === 'CAMERA_REKAMAN' && id !== 'bed') {
      const sExp = loadStory();
      if (!Array.isArray(sExp.school.rekamanExplored)) sExp.school.rekamanExplored = [];
      if (!sExp.school.rekamanExplored.includes(id)) {
        sExp.school.rekamanExplored.push(id);
        saveStory(sExp, { silent: true });
      }
    }
    if (story.chapter === 4 && story.phase === 'REKAMAN_SEBELUM_GELAP' && story.timeOfDay !== 'morning') {
      if (id === 'stickyNote') {
        const sEv = loadStory();
        if (addEvidence(sEv.flags, 'ev_catatan_normal')) saveStory(sEv, { silent: true });
      }
      bab4PreBlackoutClicks += 1;
      if (bab4PreBlackoutClicks >= 3 && !bab4PreBlackoutTriggered) {
        setTimeout(triggerBab4Blackout, 1850);
      }
    }
    const isMorning = story.timeOfDay === 'morning';
    const raw = (isMorning && ch.morningHotspots?.[id]) || ch.hotspots?.[id];
    const line = typeof raw === 'function' ? raw(story.flags, story.curtainsOpen) : raw;
    if (!line) return;
    const isCreepy =
      !isMorning &&
      ((id === 'window' && (story.flags.slip >= 1 || story.chapter >= 2)) ||
        (id === 'stickyNote' && story.chapter >= 3) ||
        (id === 'door' && story.flags.lookedBackCount >= 2));
    showLine(line, isCreepy);
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || isModalOpen()) return;
    downPos = { x: e.clientX, y: e.clientY, yaw, pitch };
    dragging = false;
    canvas.setPointerCapture?.(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (isModalOpen()) return;
    if (downPos) {
      const dx = e.clientX - downPos.x;
      const dy = e.clientY - downPos.y;
      if (!dragging && Math.hypot(dx, dy) > 5) {
        dragging = true;
        setHovered(null);
        canvas.style.cursor = 'grabbing';
      }
      if (dragging) {
        yaw = downPos.yaw + dx * 0.0055;
        pitch = Math.max(-1.22, Math.min(1.02, downPos.pitch + dy * 0.0045));
        return;
      }
    }
    const id = pickHotspot(e.clientX, e.clientY);
    setHovered(id);
    if (id) {
      const r = wrap.getBoundingClientRect();
      hoverTag.style.left = `${e.clientX - r.left}px`;
      hoverTag.style.top = `${Math.max(28, e.clientY - r.top - 26)}px`;
    }
  });

  const endPointer = (e) => {
    if (!downPos) return;
    const wasDragging = dragging;
    downPos = null;
    dragging = false;
    canvas.style.cursor = hoveredId ? 'pointer' : 'grab';
    if (!wasDragging) {
      const id = pickHotspot(e.clientX, e.clientY);
      if (id) handleHotspotClick(id);
      else vnBox.hidden = true;
    }
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', () => { downPos = null; dragging = false; });

  // Selfie ("pap") shutter & send
  selfieBtn.onclick = () => {
    playShutter();
    flashEl.hidden = false;
    setTimeout(() => { flashEl.hidden = true; }, 220);
    selfieModal.hidden = false;
  };

  body.querySelector('[data-send-selfie]').onclick = () => {
    selfieModal.hidden = true;
    window.dispatchEvent(new CustomEvent('happios:selfie'));
    syncModeUI();
    showLine('Pap diri terkirim ke Ren • Balik ke Chatcat');
    setTimeout(() => openWindow(chatcatApp), 650);
  };

  // Laptop task ("foto") send
  body.querySelector('[data-send-photo]').onclick = () => {
    photoModal.hidden = true;
    window.dispatchEvent(new CustomEvent('happios:task-photo', { detail: { taken: true } }));
    syncModeUI();
    showLine(getCh().photoSent);
    setTimeout(() => openWindow(chatcatApp), 650);
  };

  // Keychain ("foto") send
  body.querySelector('[data-send-kc]').onclick = () => {
    kcModal.hidden = true;
    window.dispatchEvent(new CustomEvent('happios:keychain-photo', { detail: { taken: true } }));
    syncModeUI();
    showLine(getCh().keychainSent);
    setTimeout(() => openWindow(chatcatApp), 650);
  };

  skipPhotoBtn.onclick = () => {
    if (story.waiting === 'keychain_photo') {
      window.dispatchEvent(new CustomEvent('happios:keychain-photo', { detail: { taken: false } }));
    } else {
      window.dispatchEvent(new CustomEvent('happios:task-photo', { detail: { taken: false } }));
    }
    syncModeUI();
    openWindow(chatcatApp);
  };

  // Sleep confirmation modal
  body.querySelector('[data-cancel-sleep]').onclick = () => {
    sleepModal.hidden = true;
  };

  body.querySelector('[data-confirm-sleep]').onclick = async () => {
    sleepModal.hidden = true;
    playCorrect();
    await runOsTimeskip({
      text: 'Selamat malam...',
      theme: 'dark',
      holdMs: 950,
      onMidpoint: async (el) => {
        completeChapterBySleeping();
        syncModeUI();
        await new Promise((r) => setTimeout(r, 650));
        const txt = el.querySelector('.os-ts-text');
        const sNow = loadStory();
        if (txt) {
          txt.textContent =
            sNow.chapter === 2
              ? '06.12 • Pagi harinya...'
              : sNow.chapter === 3
                ? '06.30 • Rabu pagi, tiga hari kemudian...'
                : sNow.chapter === 4
                  ? '06.40 • Jumat pagi...'
                  : 'Pagi harinya...';
        }
      },
    });
    if (destroyed || !body.isConnected) return;
    const sNow = loadStory();
    if (sNow.chapter === 2 && sNow.phase === 'PAGI_RUMAH') {
      showLine('Ulang tahunku yang ke-16. Ada pesan baru dari Ren di Chatcat.exe.');
    } else if (sNow.chapter === 3 && sNow.phase === 'PAGI_CHAT') {
      showLine('Hari Rabu, tiga hari setelah ulang tahun. Ada pesan baru dari Ren di Chatcat.exe.');
    } else if (sNow.chapter === 4 && sNow.phase === 'PAGI_CHAT') {
      showLine('Hari Jumat pagi. Ayah dan Ibu masih dinas sampai Minggu. Ada pesan baru dari Ren di Chatcat.exe.');
    } else {
      showLine('Sudah pagi. Klik tirai di jendela buat buka gorden.');
    }
  };

  const onStoryChange = () => {
    if (!wrap.isConnected || !body.isConnected || destroyed) {
      window.removeEventListener('happios:story-updated', onStoryChange);
      window.removeEventListener('happios:state-loaded', onStoryChange);
      return;
    }
    syncModeUI();
  };
  window.addEventListener('happios:story-updated', onStoryChange);
  window.addEventListener('happios:state-loaded', onStoryChange);

  const resize = () => {
    const w = wrap.clientWidth || 640;
    const h = wrap.clientHeight || 400;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(wrap);
  resize();

  const nightBg = new THREE.Color(0x161b33);
  const dawnBg = new THREE.Color(0x525782);
  const brightBg = new THREE.Color(0x9cd4ff);
  const nightWall = new THREE.Color(0x6e5b8c);
  const brightWall = new THREE.Color(0xefe4f7);
  const nightWallAcc = new THREE.Color(0x635082);
  const brightWallAcc = new THREE.Color(0xe3d4f0);
  const nightFloor = new THREE.Color(0x4b3b57);
  const brightFloor = new THREE.Color(0x9e7fa6);
  const nightCeil = new THREE.Color(0x33294a);
  const brightCeil = new THREE.Color(0xf6eefb);
  const nightPaneCol = new THREE.Color(0x7fa6d4);
  const morningPaneCol = new THREE.Color(0xd8f1ff);
  const nightPaneEm = new THREE.Color(0x162447);
  const morningPaneEm = new THREE.Color(0x88c8f5);
  const byGrassNight = new THREE.Color(0x283a2e);
  const byGrassDay = new THREE.Color(0x6ca35b);
  const byPatioNight = new THREE.Color(0x4b4e5a);
  const byPatioDay = new THREE.Color(0xcbc6bd);
  const byFenceNight = new THREE.Color(0x4c5366);
  const byFenceDay = new THREE.Color(0xe3ddd3);
  const byFoliageNight = new THREE.Color(0x233829);
  const byFoliageDay = new THREE.Color(0x4e8c4c);
  const byNeighborNight = new THREE.Color(0x3a4052);
  const byNeighborDay = new THREE.Color(0xe9e2d8);
  const byLightNight = new THREE.Color(0xaec6f0);
  const byLightDay = new THREE.Color(0xfff4dc);
  const bedCamPos = new THREE.Vector3(-1.15, 1.32, 0.85);
  const standCamPos = new THREE.Vector3(-0.18, 1.56, 0.22);

  let openBlend = story.timeOfDay === 'morning' && story.curtainsOpen ? 1 : 0;
  let morningBlend = story.timeOfDay === 'morning' ? 1 : 0;

  const animate = (now) => {
    if (!wrap.isConnected || !body.isConnected || destroyed) {
      clearRenLihatTimer();
      clearTimeout(bab4PreBlackoutTimer);
      bab3TenseAmb?.stop();
      bab3TenseAmb = null;
      if (camFlickerTimer) clearInterval(camFlickerTimer);
      ro.disconnect();
      window.removeEventListener('happios:story-updated', onStoryChange);
      window.removeEventListener('happios:state-loaded', onStoryChange);
      lapTex.dispose();
      photoTex.dispose();
      fogTex.dispose();
      renderer.dispose();
      return;
    }
    requestAnimationFrame(animate);

    // Smoothly stand up from bed in PAGI_BERANGKAT, walk to bedroom door, or walk to night window!
    const dt = Math.min(0.05, (now - lastFrameTs) / 1000);
    lastFrameTs = now;
    if (walkingToDoor && doorWalkCurve) {
      doorWalkProg = Math.min(1, doorWalkProg + dt * 0.68);
      doorStepAccum += dt;
      if (doorStepAccum >= 0.36 && doorWalkProg < 0.96) {
        doorStepAccum = 0;
        playFootstep(false);
      }
      const pt = doorWalkCurve.getPointAt(doorWalkProg);
      const bob = Math.sin(doorWalkProg * Math.PI * 5) * 0.032;
      camera.position.set(pt.x, pt.y + bob, pt.z);
      const dx = -2.56 - pt.x;
      const dz = -1.25 - pt.z;
      const targetYaw = Math.atan2(-dx, -dz);
      let diff = targetYaw - yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      yaw += diff * 0.12;
      pitch = THREE.MathUtils.lerp(pitch, -0.05, 0.12);
      if (doorWalkProg >= 1) {
        walkingToDoor = false;
        if (story.chapter === 3) {
          atDoorBab3 = true;
          doorRing.visible = false;
          papBarText.textContent = 'Ada pesan dari Ren di Chatcat.exe • Balas dulu sebelum berangkat';
          resumeChatWait('bab3_leave_door', 'Bab 3 • Berangkat Sekolah');
          openWindow(chatcatApp);
          return;
        }
        if (story.chapter === 4) {
          destroyed = true;
          const s4 = loadStory();
          const hasCallWalk = !!s4.flags?.callWalk;
          runOsTimeskip({
            time: '07.15',
            text: hasCallWalk ? bab4SchoolScenes.departTimeskipCall : bab4SchoolScenes.departTimeskipWalk,
            theme: 'dawn',
            holdMs: 850,
            onMidpoint: () => {
              const sNext = loadStory();
              sNext.phase = 'SEKOLAH_GERBANG';
              sNext.timeLabel = '07.15';
              saveStory(sNext, { silent: true });
              if (body.isConnected) renderCamera(body);
            },
          });
          return;
        }
        destroyed = true;
        runOsGlitchSchoolTransition(() => {
          if (body.isConnected) renderCamera(body);
        });
        return;
      }
    } else if (walkingToWindow && windowWalkCurve) {
      windowWalkProg = Math.min(1, windowWalkProg + dt * 0.62);
      windowStepAccum += dt;
      if (windowStepAccum >= 0.36 && windowWalkProg < 0.96) {
        windowStepAccum = 0;
        playFootstep(false);
      }
      const pt = windowWalkCurve.getPointAt(windowWalkProg);
      const bob = Math.sin(windowWalkProg * Math.PI * 5) * 0.03;
      camera.position.set(pt.x, pt.y + bob, pt.z);
      const targetYaw = -Math.PI / 2;
      let diff = targetYaw - yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      yaw += diff * 0.12;
      pitch = THREE.MathUtils.lerp(pitch, 0.02, 0.12);
      if (windowWalkProg >= 1) {
        walkingToWindow = false;
        atWindowNight = true;
        if (story.chapter === 3 && story.phase === 'CAMERA_REKAMAN' && !bab3RunnerDone) {
          // Trigger optional Bab 3 runner visibly sprinting fast across backyard + rapid footsteps + eerie ambience!
          bab3PanicLocked = true;
          bab3Runner.visible = true;
          bab3Runner.position.set(4.65, 0.0, -2.6);
          bab3Runner.rotation.y = 0;
          bab3RunnerProg = 0;
          bab3RunnerStepAccum = 0.08;
          bab3RunnerActive = true;
          bab3TenseAmb?.stop();
          bab3TenseAmb = startTenseAmbience();
          setTimeout(() => {
            if (body.isConnected && !destroyed) playJumpscareStinger();
          }, 90);
          showLine(bab3NightWindowEvent.spotRunner, true);
          setTimeout(() => {
            if (!body.isConnected || destroyed) return;
            wrap.classList.add('cam-panic');
            bab3CurtainOpen = false;
            atWindowNight = false;
            showLine(bab3NightWindowEvent.panicClose, true);
          }, 820);
          setTimeout(() => {
            if (!body.isConnected || destroyed) return;
            bab3RunnerActive = false;
            bab3Runner.visible = false;
            bab3RunnerDone = true;
            bab3PanicLocked = false;

            const ev = bab3NightWindowEvent;
            showVnDialog('Iko', ev.choicePrompt, [
              {
                label: ev.callBtn,
                onPick: () => {
                  playClick();
                  wrap.classList.remove('cam-panic');
                  bab3TenseAmb?.stop();
                  bab3TenseAmb = null;
                  const s3 = loadStory();
                  s3.flags.nightWatch = true;
                  s3.flags.calledRen = true;
                  s3.flags.sleptDirect = false;
                  saveStory(s3, { silent: true });
                  showVnDialog('Iko (Telepon • Ren)', `"${ev.callIko}"`, [
                    {
                      label: 'Lanjut',
                      onPick: () => {
                        playClick();
                        showVnDialog('Ren (Telepon)', `"${ev.callRen}"`, [
                          {
                            label: ev.callDoneBtn,
                            onPick: () => {
                              playClick();
                              vnBox.hidden = true;
                              vnChoices.innerHTML = '';
                              showLine(ev.afterCallText);
                              sleepModal.querySelector('.cam-sleep-title').textContent = `Tidur & Akhiri Bab ${story.chapter}?`;
                              sleepModal.hidden = false;
                            },
                          },
                        ]);
                      },
                    },
                  ]);
                },
              },
              {
                label: ev.sleepBtn,
                onPick: () => {
                  playClick();
                  wrap.classList.remove('cam-panic');
                  bab3TenseAmb?.stop();
                  bab3TenseAmb = null;
                  vnBox.hidden = true;
                  vnChoices.innerHTML = '';
                  sleepModal.querySelector('.cam-sleep-title').textContent = `Tidur & Akhiri Bab ${story.chapter}?`;
                  sleepModal.hidden = false;
                },
              },
            ], true);
          }, 1700);
          return;
        }
        const chNow = getCh();
        const rawW = chNow.hotspots?.window;
        const wLine = typeof rawW === 'function' ? rawW(story.flags) : rawW;
        if (wLine) showLine(wLine, true);
        setTimeout(() => {
          if (!body.isConnected || destroyed) return;
          fogCleared = true;
          showLine('Embunnya perlahan menghilang... Sekarang tirainya bisa ditutup.');
          papBar.hidden = false;
          papBarText.textContent = 'Embun di kaca hilang • Klik Tirai untuk menutup gorden';
        }, 900);
      }
    } else {
      const standing = (story.chapter === 2 || story.chapter === 3 || story.chapter === 4) && story.phase === 'PAGI_BERANGKAT';
      const targetPos = atDoorBab3 && standing
        ? new THREE.Vector3(-1.82, 1.56, -1.25)
        : atWindowNight
          ? new THREE.Vector3(1.38, 1.54, -0.14)
          : standing
            ? standCamPos
            : bedCamPos;
      camera.position.lerp(targetPos, 0.06);
    }
    const baseRoomFov =
      story.chapter === 4 && story.phase === 'REKAMAN_SEBELUM_GELAP' && story.timeOfDay !== 'morning'
        ? (getCh().roomFov || 55)
        : 62;
    if (renLihatZoomTarget) {
      let d = renLihatZoomTarget.yaw - yaw;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      yaw += d * 0.14;
      pitch = THREE.MathUtils.lerp(pitch, renLihatZoomTarget.pitch, 0.14);
      camera.fov = THREE.MathUtils.lerp(camera.fov, renLihatZoomTarget.fov, 0.14);
      camera.updateProjectionMatrix();
    } else if (Math.abs(camera.fov - baseRoomFov) > 0.2) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, baseRoomFov, 0.12);
      camera.updateProjectionMatrix();
    }
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;

    // Fade out night breath fog once Iko approaches the window
    if (fogPatch.visible) {
      const targetFogOp = fogCleared ? 0 : 0.85;
      fogOpacity = THREE.MathUtils.lerp(fogOpacity, targetFogOp, 0.05);
      fogPatch.material.opacity = fogOpacity;
      if (fogCleared && fogOpacity < 0.02) fogPatch.visible = false;
    }

    // Animate optional Bab 3 fast full-body sprint across backyard + rapid footsteps!
    if (bab3RunnerActive) {
      bab3RunnerProg = Math.min(1, bab3RunnerProg + dt * 1.85);
      bab3Runner.position.z = THREE.MathUtils.lerp(-2.6, 4.2, bab3RunnerProg);
      animateHumanoidRun(bab3Runner, bab3RunnerProg * Math.PI * 9.5);
      bab3RunnerStepAccum += dt;
      if (bab3RunnerStepAccum >= 0.115 && bab3RunnerProg < 0.94) {
        bab3RunnerStepAccum = 0;
        playFootstep(bab3RunnerProg > 0.62);
      }
    }

    const isMorning = story.timeOfDay === 'morning';
    const ch = getCh();
    const isRenLihatWin = story.chapter === 3 && (story.waiting === 'bab3_ren_lihat_window' || story.phase === 'REN_LIHAT_JENDELA');
    const isBab3RekCurtain = story.chapter === 3 && !isMorning && story.phase === 'CAMERA_REKAMAN';
    const slightlyOpenNight = !isMorning && !!ch.curtainSlightlyOpen && !curtainsClosedNight;
    const wideOpenNight = !isMorning && !!ch.curtainWideOpen && story.phase === 'CAMERA_REKAMAN';
    const targetMorning = isMorning ? 1 : 0;
    const targetOpen =
      isMorning && story.curtainsOpen
        ? 1
        : isRenLihatWin
          ? renLihatCurtainOpen
            ? 0.55
            : 0
          : isBab3RekCurtain
            ? bab3CurtainOpen
              ? 0.72
              : 0
            : wideOpenNight
              ? 0.48
              : slightlyOpenNight
                ? 0.24
                : 0;
    morningBlend = THREE.MathUtils.lerp(morningBlend, targetMorning, 0.08);
    openBlend = THREE.MathUtils.lerp(openBlend, targetOpen, 0.08);

    const t = now * 0.001;
    const swayAmp = (typeof ch.curtainSway === 'function' ? ch.curtainSway(story.flags) : 0.035) * (1 - openBlend * 0.55);

    curtainLeft.position.z = THREE.MathUtils.lerp(-0.56, -0.96, openBlend);
    curtainRight.position.z = THREE.MathUtils.lerp(0.26, 0.66, openBlend);
    const foldScaleZ = THREE.MathUtils.lerp(1.0, 0.34, openBlend);
    curtainLeft.scale.z = foldScaleZ;
    curtainRight.scale.z = foldScaleZ;

    curtainRight.rotation.z = Math.sin(t * 1.7) * swayAmp;
    curtainRight.position.x = 2.45 - Math.abs(Math.sin(t * 1.7)) * swayAmp * 0.6;
    curtainLeft.rotation.z = Math.sin(t * 1.4 + 0.8) * (swayAmp * 0.5);

    const morningOpen = isMorning ? openBlend : 0;
    const roomBright = morningBlend * 0.28 + morningOpen * 0.72;
    scene.background.copy(nightBg).lerp(dawnBg, morningBlend).lerp(brightBg, morningOpen);
    scene.fog.color.copy(scene.background);
    scene.fog.near = THREE.MathUtils.lerp(5.5, 9.5, morningOpen);
    scene.fog.far = THREE.MathUtils.lerp(20.0, 29.0, morningOpen);

    wallMat.color.copy(nightWall).lerp(brightWall, roomBright);
    wallAccentMat.color.copy(nightWallAcc).lerp(brightWallAcc, roomBright);
    floor.material.color.copy(nightFloor).lerp(brightFloor, roomBright);
    ceiling.material.color.copy(nightCeil).lerp(brightCeil, roomBright);

    nightPane.material.color.copy(nightPaneCol).lerp(morningPaneCol, morningBlend);
    nightPane.material.emissive.copy(nightPaneEm).lerp(morningPaneEm, morningBlend * (0.45 + 0.55 * morningOpen));
    nightPane.material.opacity = THREE.MathUtils.lerp(0.14, 0.2, morningBlend);

    // Sync outdoor backyard lighting, colors & night sky with day/night cycle
    byGrassMat.color.copy(byGrassNight).lerp(byGrassDay, morningBlend);
    byPatioMat.color.copy(byPatioNight).lerp(byPatioDay, morningBlend);
    byFenceMat.color.copy(byFenceNight).lerp(byFenceDay, morningBlend);
    byFoliageMat.color.copy(byFoliageNight).lerp(byFoliageDay, morningBlend);
    byNeighborMat.color.copy(byNeighborNight).lerp(byNeighborDay, morningBlend);
    backyardLight.color.copy(byLightNight).lerp(byLightDay, morningBlend);
    backyardLight.intensity = THREE.MathUtils.lerp(1.35, 3.1, morningBlend);
    moonDiscMat.opacity = Math.max(0, 0.88 * (1 - morningBlend * 1.35));
    starMat.opacity = Math.max(0, 0.72 * (1 - morningBlend * 1.45));

    ambient.intensity = THREE.MathUtils.lerp(0.72, 1.85, roomBright);
    ceilingLight.intensity = THREE.MathUtils.lerp(0.85, 0.4, morningOpen);
    moonLight.intensity = THREE.MathUtils.lerp(0.5, 0.15, morningBlend);
    sunLight.intensity = morningOpen * 2.1;
    windowBounceLight.intensity = morningBlend * 0.35 + morningOpen * 1.6;
    sunPatchMat.opacity = morningOpen * 0.38;

    const pulse = 1 + Math.sin(t * 4) * 0.16;
    if (photoRing.visible) {
      photoRing.lookAt(camera.position);
      photoRing.scale.set(pulse, pulse, 1);
    }
    if (kcRing.visible) {
      kcRing.lookAt(camera.position);
      kcRing.scale.set(pulse, pulse, 1);
    }
    if (rlWinRing.visible) {
      rlWinRing.lookAt(camera.position);
      rlWinRing.scale.set(pulse, pulse, 1);
    }
    if (rlDrawerRing.visible) {
      rlDrawerRing.lookAt(camera.position);
      rlDrawerRing.scale.set(pulse, pulse, 1);
    }
    if (doorRing.visible) {
      doorRing.lookAt(camera.position);
      doorRing.scale.set(pulse, pulse, 1);
    }

    if (!isMorning && now < flickerUntil) {
      deskLampLight.intensity = Math.random() > 0.45 ? 1.15 : 0.2;
    } else {
      deskLampLight.intensity = THREE.MathUtils.lerp(1.15, 0.15, roomBright);
    }

    renderer.render(scene, camera);
  };
  requestAnimationFrame(animate);
}
