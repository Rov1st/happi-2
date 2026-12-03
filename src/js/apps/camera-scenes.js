import * as THREE from 'three';
import { bab2Classroom, bab2WalkHome } from '../../data/bab2-scenes.js';
import { bab3Classroom, bab3WalkHome } from '../../data/bab3-scenes.js';
import { bab4SchoolScenes } from '../../data/bab4-scenes.js';
import { loadStory, saveStory, applyFlagEffects, addEvidence, resumeChatWait } from '../story.js';
import { openWindow } from '../window-manager.js';
import { chatcatApp } from './chatcat.js';
import { openCatatanIkoModal } from './catatan-iko.js';
import { playClick, playCorrect, playWrong, playFootstep, playSchoolBell, playStatic, playVibrate } from '../sound.js';
import { triggerAutoSave } from '../save-system.js';
import { runOsTimeskip } from '../timeskip.js';
import { addClassroomCityBackdrop } from './city-backdrop.js';
import { buildUnifiedSchoolAndNeighborhood } from './school-world.js';
import { createHumanoid, setHumanoidPose, animateHumanoidWalk } from './humanoid.js';

const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.05, ...opts });

// ---------- Procedural Canvas Textures ----------
function makeWoodFloorTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#c89662';
  g.fillRect(0, 0, 256, 256);
  const planks = 8;
  const pw = 256 / planks;
  for (let i = 0; i < planks; i++) {
    g.fillStyle = i % 2 === 0 ? '#cc9b66' : '#bf8d59';
    g.fillRect(i * pw, 0, pw - 2, 256);
    g.fillStyle = '#9e6f40';
    g.fillRect((i + 1) * pw - 2, 0, 2, 256);
    const jointY = ((i * 73) % 200) + 28;
    g.fillRect(i * pw, jointY, pw, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeClockTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(64, 64, 58, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = '#6c5a49';
  g.stroke();
  g.fillStyle = '#333';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.fillRect(62 + Math.sin(a) * 46, 62 - Math.cos(a) * 46, 4, 4);
  }
  g.strokeStyle = '#222';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(64, 64);
  g.lineTo(44, 48);
  g.moveTo(64, 64);
  g.lineTo(64, 24);
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTileWallTexture(base = '#f2f0ec', line = '#d8d4cc') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = line;
  for (let y = 0; y < 128; y += 16) g.fillRect(0, y, 128, 1);
  for (let x = 0; x < 128; x += 32) g.fillRect(x, 0, 1, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWarungSignTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#1f6e58';
  g.fillRect(0, 0, 256, 64);
  g.strokeStyle = '#f5d76e';
  g.lineWidth = 4;
  g.strokeRect(4, 4, 248, 56);
  g.fillStyle = '#ffffff';
  g.font = 'bold 24px sans-serif';
  g.textAlign = 'center';
  g.fillText('WARUNG BU SARI', 128, 34);
  g.fillStyle = '#ffe58f';
  g.font = '13px sans-serif';
  g.fillText('Sembako • Es • Jajanan', 128, 52);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLowPolyNpc(shirtCol, skirtOrPantsCol = 0x707b8c, hairColor = 0x241f26, scale = 1.0) {
  const g = new THREE.Group();
  const legs = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.34, 6, 10), mat(skirtOrPantsCol));
  legs.position.y = 0.38;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.34, 6, 12), mat(shirtCol));
  torso.position.y = 0.78;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), mat(0xf6dccb));
  head.position.y = 1.18;
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.168, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    mat(hairColor),
  );
  hair.position.y = 1.2;
  g.add(legs, torso, head, hair);
  g.scale.setScalar(scale);
  return g;
}

function makeTree(scale = 1.0) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 1.6, 8), mat(0x6b4c35));
  trunk.position.y = 0.8;
  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), mat(0x4d9450));
  c1.position.set(0, 2.15, 0);
  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 1), mat(0x63ad63));
  c2.position.set(0.45, 2.45, 0.25);
  const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 1), mat(0x3f8042));
  c3.position.set(-0.4, 2.0, -0.25);
  g.add(trunk, c1, c2, c3);
  g.scale.setScalar(scale);
  return g;
}

function makeSchoolDeskAndChair({ withChair = true, bagSide = 0 } = {}) {
  const g = new THREE.Group();
  const woodMat = mat(0xd19a62, { roughness: 0.65 });
  const metalMat = mat(0x8a929a, { roughness: 0.45, metalness: 0.45 });
  const cubbyMat = mat(0x6e7680);

  const top = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.035, 0.52), woodMat);
  top.position.y = 0.74;
  const cubby = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.11, 0.44), cubbyMat);
  cubby.position.y = 0.665;
  g.add(top, cubby);

  const legGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.73, 8);
  [[-0.33, -0.21], [0.33, -0.21], [-0.33, 0.21], [0.33, 0.21]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, metalMat);
    leg.position.set(lx, 0.365, lz);
    g.add(leg);
  });

  if (withChair) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.03, 0.42), woodMat);
    seat.position.set(0, 0.44, 0.42);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 0.025), woodMat);
    back.position.set(0, 0.66, 0.62);
    const cLegGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.44, 8);
    [[-0.19, 0.24], [0.19, 0.24], [-0.19, 0.59], [0.19, 0.59]].forEach(([cx, cz]) => {
      const cl = new THREE.Mesh(cLegGeo, metalMat);
      cl.position.set(cx, 0.22, cz);
      g.add(cl);
    });
    [-0.18, 0.18].forEach((bx) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.28, 8), metalMat);
      post.position.set(bx, 0.57, 0.61);
      g.add(post);
    });
    g.add(seat, back);
  }

  if (bagSide !== 0) {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.28), mat(bagSide > 0 ? 0x2d384c : 0x4b3f5c));
    bag.position.set(bagSide * 0.42, 0.5, 0);
    g.add(bag);
  }
  return g;
}

// Builds a full 2-story Indonesian SMA wing building (seen outside the classroom windows!)
function makeSchoolWing(len = 22) {
  const g = new THREE.Group();
  const wallM = mat(0xf4f0e6);
  const roofM = mat(0xc45e43);
  const winM = mat(0x6e9bc2, { roughness: 0.25, metalness: 0.2 });
  const railM = mat(0x9ea6b0);

  const body = new THREE.Mesh(new THREE.BoxGeometry(4.8, 6.8, len), wallM);
  body.position.y = 3.4;
  // Pitched long roof
  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.1, len + 0.8), roofM);
  roof.position.y = 7.35;
  // Second-floor corridor balcony slab + railing
  const balc = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, len), mat(0xd8d2c7));
  balc.position.set(3.0, 3.3, 0);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, len), railM);
  rail.position.set(3.65, 3.82, 0);
  g.add(body, roof, balc, rail);

  // Rows of classroom windows on 1st & 2nd floor facing the courtyard (+X)
  for (let z = -len / 2 + 2.2; z <= len / 2 - 2.2; z += 3.2) {
    [1.7, 5.0].forEach((wy) => {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.35, 2.0), winM);
      w.position.set(2.42, wy, z);
      g.add(w);
    });
  }
  return g;
}

// =========================================================
// 1. REALISTIC CLASSROOM + FULL SCHOOL CAMPUS VIEW + 2ND BREAK + PACK-UP TO DOOR
// =========================================================
export function renderClassroomScene(body, rerender) {
  body.innerHTML = `
    <div class="cam-wrap morning">
      <canvas class="cam-canvas"></canvas>
      <div class="cam-vignette"></div>

      <div class="cam-hud-top">
        <span class="cam-rec"><i class="cam-dot"></i> KELAS • BANGKU_IKO</span>
        <span class="cam-hint-drag">360° • Geser untuk menoleh</span>
        <button class="cam-catatan-btn" type="button" title="Catatan Iko">📓</button>
      </div>

      <div class="cam-pap-bar">
        <span class="cam-pap-text"></span>
        <button class="cam-skip-pap" data-compare-btn type="button" hidden>Bandingkan Tulisan</button>
        <button class="cam-skip-pap" data-break2-btn type="button" hidden>Istirahat ke-2 (12.15)</button>
      </div>

      <div class="cam-hover-tag" hidden></div>

      <div class="cam-vn" hidden>
        <div class="cam-vn-name">Iko</div>
        <div class="cam-vn-text"></div>
        <div class="cam-vn-choices"></div>
      </div>
    </div>`;

  const wrap = body.querySelector('.cam-wrap');
  const canvas = body.querySelector('.cam-canvas');
  const barText = body.querySelector('.cam-pap-text');
  const compareBtn = body.querySelector('[data-compare-btn]');
  const break2Btn = body.querySelector('[data-break2-btn]');
  body.querySelector('.cam-catatan-btn').onclick = () => openCatatanIkoModal(wrap);
  const hoverTag = body.querySelector('.cam-hover-tag');
  const vnBox = body.querySelector('.cam-vn');
  const vnName = body.querySelector('.cam-vn-name');
  const vnText = body.querySelector('.cam-vn-text');
  const vnChoices = body.querySelector('.cam-vn-choices');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9ed0ff);
  scene.fog = new THREE.Fog(0xd8ecff, 44, 138);

  const CW = 7.4, CH = 3.3, CD = 8.4;
  const camera = new THREE.PerspectiveCamera(60, 16 / 10, 0.1, 160);
  const seatPos = new THREE.Vector3(-2.35, 1.28, 2.32);
  const walkToDoorPts = [
    new THREE.Vector3(-2.35, 1.48, 2.32),
    new THREE.Vector3(-2.35, 1.5, 3.05),
    new THREE.Vector3(2.45, 1.5, 3.05),
    new THREE.Vector3(2.6, 1.5, 2.6),
  ];
  const walkToDoorCurve = new THREE.CatmullRomCurve3(walkToDoorPts, false, 'catmullrom', 0.12);
  let walkDoorProg = 0;
  let doorStepAccum = 0;
  let lastDoorTs = performance.now();
  camera.position.copy(seatPos);
  camera.rotation.order = 'YXZ';
  let yaw = -0.18;
  let pitch = -0.04;

  // Honey wood-plank floor + warm sunlight patches
  const floorTex = makeWoodFloorTexture();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(CW, CD), mat(0xffffff, { map: floorTex, roughness: 0.6 }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  for (let i = 0; i < 3; i++) {
    const sunBeam = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 1.65),
      new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.22 }),
    );
    sunBeam.rotation.x = -Math.PI / 2;
    sunBeam.position.set(-2.1, 0.01, -2.1 + i * 2.15);
    scene.add(sunBeam);
  }

  // Ceiling + fluorescent light tubes
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(CW, CD), mat(0xf2ede2));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = CH;
  scene.add(ceil);

  [[-1.6, -2.0], [1.6, -2.0], [-1.6, 0.5], [1.6, 0.5], [-1.6, 2.8], [1.6, 2.8]].forEach(([lx, lz]) => {
    const fixture = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.16), mat(0xe5e2dc));
    fixture.position.set(lx, CH - 0.18, lz);
    const tube = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.03, 0.1), new THREE.MeshBasicMaterial({ color: 0xfffdf5 }));
    tube.position.set(lx, CH - 0.21, lz);
    scene.add(fixture, tube);
  });

  // Cream plaster walls + lower wood wainscoting
  const plasterMat = mat(0xefe9de);
  const wainscotMat = mat(0xc7925b, { roughness: 0.7 });
  const mkSolidWall = (w, x, z, ry) => {
    const upper = new THREE.Mesh(new THREE.PlaneGeometry(w, CH - 0.88), plasterMat);
    upper.position.set(x, 0.88 + (CH - 0.88) / 2, z);
    upper.rotation.y = ry;
    const lower = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.88), wainscotMat);
    lower.position.set(x, 0.44, z);
    lower.rotation.y = ry;
    scene.add(upper, lower);
  };
  mkSolidWall(CW, 0, -CD / 2, 0);
  mkSolidWall(CW, 0, CD / 2, Math.PI);
  mkSolidWall(CD, CW / 2, 0, -Math.PI / 2);

  // Left Window Wall (X = -CW/2)
  const winLowerWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.92, CD), wainscotMat);
  winLowerWall.position.set(-CW / 2, 0.46, 0);
  const winTopBeam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, CD), plasterMat);
  winTopBeam.position.set(-CW / 2, CH - 0.24, 0);
  scene.add(winLowerWall, winTopBeam);

  const frameAlum = mat(0xb8bec7, { roughness: 0.4, metalness: 0.4 });
  [-4.1, -1.9, 0.3, 2.5, 4.1].forEach((pz, idx) => {
    const col = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1.95, idx === 0 || idx === 4 ? 0.3 : 0.12),
      idx === 0 || idx === 4 ? plasterMat : frameAlum,
    );
    col.position.set(-CW / 2, 1.88, pz);
    scene.add(col);
  });
  const hTransom = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, CD - 0.4), frameAlum);
  hTransom.position.set(-CW / 2, 2.28, 0);
  scene.add(hTransom);

  [-3.85, 0.22, 3.85].forEach((cz) => {
    const drape = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.85, 0.32), mat(0xf7eed7));
    drape.position.set(-CW / 2 + 0.08, 1.86, cz);
    scene.add(drape);
  });

  // ---------- FULL 3D SCHOOL CAMPUS OUTSIDE WINDOW (ZERO VOID!) ----------
  // Vast grass + horizon terrain at ground level (Y = -2.6, classroom is on 2nd floor!)
  const campusTerrain = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), mat(0x7fb06b));
  campusTerrain.rotation.x = -Math.PI / 2;
  campusTerrain.position.set(-45, -2.6, 0);
  scene.add(campusTerrain);

  // Paved School Courtyard / Lapangan Upacara
  const courtyard = new THREE.Mesh(new THREE.PlaneGeometry(18, 28), mat(0xc2beb6));
  courtyard.rotation.x = -Math.PI / 2;
  courtyard.position.set(-13.5, -2.56, 0);
  scene.add(courtyard);

  // Flagpole + Red & White Indonesian Flag in center of courtyard!
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 8.2, 8), mat(0xf2f2f2));
  flagPole.position.set(-13.5, 1.5, -0.5);
  const flagRed = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.55, 1.35), mat(0xd93838));
  flagRed.position.set(-13.5, 5.15, 0.2);
  const flagWhite = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.55, 1.35), mat(0xffffff));
  flagWhite.position.set(-13.5, 4.6, 0.2);
  scene.add(flagPole, flagRed, flagWhite);

  // Opposite 2-Story SMA Wing Building (West side of courtyard) + North Wing (forming full U-campus!)
  const westWing = makeSchoolWing(26);
  westWing.position.set(-25.5, -2.6, -2);
  scene.add(westWing);

  const northWing = makeSchoolWing(24);
  northWing.rotation.y = -Math.PI / 2;
  northWing.position.set(-14, -2.6, -16.5);
  scene.add(northWing);

  // South School Perimeter Wall + Monumental White SMA Gate + Street & Houses across the street!
  const perimL = new THREE.Mesh(new THREE.BoxGeometry(11, 2.2, 0.3), mat(0xeae6df));
  perimL.position.set(-22.5, -1.5, 13.8);
  const perimR = new THREE.Mesh(new THREE.BoxGeometry(8, 2.2, 0.3), mat(0xeae6df));
  perimR.position.set(-6.5, -1.5, 13.8);
  const gateArch = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.3, 1.0), mat(0xf7f5ef));
  gateArch.position.set(-13.5, 1.2, 13.8);
  const gateRoof = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.55, 1.3), mat(0xc45e43));
  gateRoof.position.set(-13.5, 2.05, 13.8);
  const gatePL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.6, 0.9), mat(0xf7f5ef));
  gatePL.position.set(-16.5, -0.8, 13.8);
  const gatePR = gatePL.clone();
  gatePR.position.x = -10.5;
  scene.add(perimL, perimR, gateArch, gateRoof, gatePL, gatePR);

  // Asphalt street outside the school gate + utility pole + distant houses so horizon is full!
  const outerRoad = new THREE.Mesh(new THREE.PlaneGeometry(90, 6.5), mat(0x565b66));
  outerRoad.rotation.x = -Math.PI / 2;
  outerRoad.position.set(-15, -2.54, 18.2);
  const streetPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6.5, 8), mat(0x7c7d82));
  streetPole.position.set(-12.2, 0.65, 21.8);
  scene.add(outerRoad, streetPole);

  // Horizon houses & lush schoolyard trees
  [[-26, 25], [-17, 25], [-8, 25], [-34, 10], [-34, -8]].forEach(([hx, hz], hi) => {
    const hb = new THREE.Mesh(new THREE.BoxGeometry(6.5, 5.2, 5.5), mat(hi % 2 === 0 ? 0xf2ece2 : 0xe9eef2));
    hb.position.set(hx, 0, hz);
    const hr = new THREE.Mesh(new THREE.ConeGeometry(5.2, 1.8, 4), mat(hi % 2 === 0 ? 0xc26247 : 0x526078));
    hr.rotation.y = Math.PI / 4;
    hr.position.set(hx, 3.5, hz);
    scene.add(hb, hr);
  });

  [[-7.8, -8.5, 1.5], [-7.6, 5.5, 1.6], [-19.5, 7.5, 1.5], [-19.8, -7.2, 1.45], [-9.2, 22.5, 1.4]].forEach(([tx, tz, ts]) => {
    const tr = makeTree(ts);
    tr.position.set(tx, -2.6, tz);
    scene.add(tr);
  });
  const disposeClassCity = addClassroomCityBackdrop(scene);

  // Warm natural classroom lighting
  scene.add(new THREE.AmbientLight(0xfff9f0, 1.6));
  const sunLight = new THREE.DirectionalLight(0xfff0cc, 1.85);
  sunLight.position.set(-10, 8, 1);
  scene.add(sunLight);

  const interactables = [];
  const hotspotGroups = new Map();
  const LABELS = {
    raka: 'Raka',
    dita: 'Dita',
    buRatna: 'Bu Ratna',
    kerumunan: 'Kerumunan di Jendela',
    papanTulis: 'Papan Tulis',
    bukuSoal: 'Buku Soal',
    laci: 'Laci Meja',
    jendelaKelas: 'Jendela Kelas (Halaman & Gerbang)',
    tas: 'Tas Sekolah',
    mbg: 'Nampan MBG',
    pintuKelas: 'Pintu Kelas',
  };

  function addHotspot(id, obj) {
    hotspotGroups.set(id, obj);
    obj.traverse((c) => {
      if (c.isMesh) {
        c.userData.hotspot = id;
        c.userData.baseEmissive = c.material.emissive ? c.material.emissive.getHex() : 0;
        interactables.push(c);
      }
    });
    scene.add(obj);
  }

  // Right Corridor Wall Doors (back door at Z = +2.6 is the interactive `pintuKelas`!)
  const frontDoor = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.05, 1.15), mat(0xd8c39e));
  frontDoor.position.set(CW / 2 - 0.03, 1.03, -2.6);
  scene.add(frontDoor);

  const backDoorGroup = new THREE.Group();
  const bdPanel = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.08, 1.18), mat(0xd8c39e));
  const bdWin1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.42), mat(0xcfe5f5));
  bdWin1.position.set(-0.01, 0.45, -0.22);
  const bdWin2 = bdWin1.clone();
  bdWin2.position.z = 0.22;
  const bdKnob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), mat(0x55585e));
  bdKnob.position.set(-0.07, -0.05, -0.42);
  backDoorGroup.add(bdPanel, bdWin1, bdWin2, bdKnob);
  backDoorGroup.position.set(CW / 2 - 0.03, 1.04, 2.6);
  addHotspot('pintuKelas', backDoorGroup);

  // Subtle beacon ring on classroom door when ready to exit!
  const exitDoorRing = new THREE.Mesh(
    new THREE.RingGeometry(0.08, 0.12, 20),
    new THREE.MeshBasicMaterial({ color: 0xffd966, side: THREE.DoubleSide }),
  );
  exitDoorRing.position.set(CW / 2 - 0.18, 1.28, 2.6);
  scene.add(exitDoorRing);

  // Left Window Hotspot
  const winHitGroup = new THREE.Group();
  const winPane = new THREE.Mesh(
    new THREE.PlaneGeometry(CD - 0.5, 1.85),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.05, side: THREE.DoubleSide }),
  );
  winPane.rotation.y = Math.PI / 2;
  winPane.position.set(-CW / 2 + 0.04, 1.86, 0);
  winHitGroup.add(winPane);
  addHotspot('jendelaKelas', winHitGroup);

  // Chalkboard + Clock + Bulletin Board + Bookshelf + Podium
  const boardGroup = new THREE.Group();
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(3.9, 1.32, 0.05), frameAlum);
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(3.78, 1.2), mat(0x355943, { roughness: 0.9 }));
  boardFace.position.z = 0.028;
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(3.94, 0.04, 0.12), frameAlum);
  ledge.position.set(0, -0.66, 0.05);
  const eraser = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.07), mat(0xd9823b));
  eraser.position.set(1.35, -0.62, 0.06);
  boardGroup.add(boardFrame, boardFace, ledge, eraser);
  boardGroup.position.set(-0.25, 1.72, -CD / 2 + 0.03);
  addHotspot('papanTulis', boardGroup);

  const clockTex = makeClockTexture();
  const clockMesh = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24), new THREE.MeshBasicMaterial({ map: clockTex }));
  clockMesh.position.set(-0.25, 2.68, -CD / 2 + 0.03);
  scene.add(clockMesh);

  const bBoard = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 0.04), mat(0x5c7a5e));
  bBoard.position.set(2.38, 1.72, -CD / 2 + 0.03);
  scene.add(bBoard);
  [[-0.22, 0.25], [0.22, 0.22], [-0.2, -0.22]].forEach(([nx, ny]) => {
    const note = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.34), mat(0xfaf8f2));
    note.position.set(2.38 + nx, 1.72 + ny, -CD / 2 + 0.055);
    scene.add(note);
  });

  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.95, 0.38), mat(0xb88450));
  shelf.position.set(2.95, 0.98, -3.92);
  scene.add(shelf);
  [0x4a90d9, 0xd96459, 0x5aa86b, 0xe6b84c, 0x8e6bbf].forEach((bc, bi) => {
    const bk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.3, 0.26), mat(bc));
    bk.position.set(2.62 + bi * 0.16, 1.35, -3.75);
    scene.add(bk);
  });

  const podium = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.96, 0.62), mat(0xc48e58));
  podium.position.set(-0.25, 0.48, -2.95);
  scene.add(podium);

  // 12 Realistic Student Desks
  const colsX = [-2.35, -0.82, 0.72, 2.25];
  const rowsZ = [-1.35, 0.25, 1.85];
  rowsZ.forEach((rz, rIdx) => {
    colsX.forEach((cx, cIdx) => {
      const isIko = rIdx === 2 && cIdx === 0;
      const d = makeSchoolDeskAndChair({
        withChair: !isIko,
        bagSide: !isIko && (rIdx + cIdx) % 3 === 0 ? 1 : 0,
      });
      d.position.set(cx, 0, rz);
      scene.add(d);
    });
  });

  // Iko's desk drawer (`laci`), workbook (`bukuSoal`), MBG tray (`mbg`), & bag (`tas`)
  const laciGroup = new THREE.Group();
  const laciHit = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.13, 0.46), mat(0x6e7680));
  laciHit.position.set(-2.35, 0.665, 1.85);
  const giftBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.18), mat(0xf4a6c8));
  giftBox.position.set(-2.35, 0.69, 1.94);
  laciGroup.add(laciHit, giftBox);
  addHotspot('laci', laciGroup);

  const bukuGroup = new THREE.Group();
  const buku = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.022, 0.22), mat(0xfaf8f5));
  const bukuSpine = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.025, 0.22), mat(0x4a7ab5));
  bukuSpine.position.x = -0.128;
  bukuGroup.add(buku, bukuSpine);
  bukuGroup.position.set(-2.42, 0.77, 1.83);
  bukuGroup.rotation.y = 0.07;
  addHotspot('bukuSoal', bukuGroup);

  const mbgGroup = new THREE.Group();
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.26), mat(0xcfd6de, { metalness: 0.5, roughness: 0.35 }));
  const rice = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat(0xffffff));
  rice.scale.y = 0.5;
  rice.position.set(-0.09, 0.028, 0.04);
  const chicken = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.026, 0.075), mat(0xe3ae68));
  chicken.position.set(0.04, 0.025, -0.05);
  const orange = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), mat(0xf28c28));
  orange.position.set(0.11, 0.038, 0.05);
  mbgGroup.add(tray, rice, chicken, orange);
  mbgGroup.position.set(-2.22, 0.775, 1.85);
  addHotspot('mbg', mbgGroup);

  const tasGroup = new THREE.Group();
  const bagBody = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.38, 0.3), mat(0x3a435e));
  const bagPocket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.23), mat(0x4f5b7d));
  bagPocket.position.x = 0.075;
  const kc = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), mat(0xffb8d9));
  kc.position.set(0.09, 0.08, 0.11);
  tasGroup.add(bagBody, bagPocket, kc);
  tasGroup.position.set(-1.92, 0.48, 1.85);
  addHotspot('tas', tasGroup);

  // NPCs (proportional low-poly humanoids with distinct clothes & accessories!)
  const rakaNpc = createHumanoid({
    shirtCol: 0xf5f7fa, pantsCol: 0x6f7c91, hairCol: 0x231f24, hairStyle: 'short',
    tieCol: 0x64728a, seated: true, scale: 0.96,
  });
  rakaNpc.position.set(-0.82, 0.02, 2.24);
  rakaNpc.rotation.y = Math.PI;
  addHotspot('raka', rakaNpc);

  const ditaNpc = createHumanoid({
    shirtCol: 0xf5f7fa, pantsCol: 0x6f7c91, hairCol: 0x3b242b, hairStyle: 'ponytail',
    skirt: true, tieCol: 0x64728a, seated: true, scale: 0.94,
  });
  ditaNpc.position.set(-2.35, 0.02, 0.64);
  ditaNpc.rotation.y = Math.PI;
  addHotspot('dita', ditaNpc);

  const buRatnaNpc = createHumanoid({
    shirtCol: 0x8c644b, pantsCol: 0x352f2c, hairCol: 0x241d1d, hairStyle: 'bun',
    skirt: true, longSleeves: true, glasses: true, scale: 1.0,
  });
  buRatnaNpc.position.set(-0.25, 0.02, -3.38);
  addHotspot('buRatna', buRatnaNpc);

  const peers = [
    { x: -0.82, z: -0.96, skirt: false, hair: 'short', hairCol: 0x221e24, glasses: true },
    { x: 0.72,  z: -0.96, skirt: true,  hair: 'bob',   hairCol: 0x362426, glasses: false },
    { x: 2.25,  z: 0.64,  skirt: false, hair: 'short', hairCol: 0x262126, glasses: false },
    { x: 0.72,  z: 2.24,  skirt: true,  hair: 'ponytail', hairCol: 0x2b2024, glasses: false },
  ].map((cfg) => {
    const p = createHumanoid({
      shirtCol: 0xf2f4f8, pantsCol: 0x6f7c91, hairCol: cfg.hairCol, hairStyle: cfg.hair,
      skirt: cfg.skirt, tieCol: 0x64728a, glasses: cfg.glasses, seated: true, scale: 0.94,
    });
    p.position.set(cfg.x, 0.02, cfg.z);
    p.rotation.y = Math.PI;
    scene.add(p);
    return p;
  });

  // Kerumunan 4 murid di dekat jendela — seragam SMA putih abu-abu persis sama dengan saat mereka duduk di bangku!
  const kerumunanGroup = new THREE.Group();
  const kerumunanMembers = [
    { hair: 'short',    hairCol: 0x221e24, skirt: false, glasses: true,  start: new THREE.Vector3(-3.12, 0.02, -0.65), seat: new THREE.Vector3(-0.82, 0.02, -0.96) },
    { hair: 'bob',      hairCol: 0x362426, skirt: true,  glasses: false, start: new THREE.Vector3(-3.18, 0.02, 0.02),  seat: new THREE.Vector3(0.72, 0.02, -0.96) },
    { hair: 'short',    hairCol: 0x262126, skirt: false, glasses: false, start: new THREE.Vector3(-3.12, 0.02, 0.68),  seat: new THREE.Vector3(2.25, 0.02, 0.64) },
    { hair: 'ponytail', hairCol: 0x3b242b, skirt: true,  glasses: false, start: new THREE.Vector3(-3.05, 0.02, 1.28),  seat: new THREE.Vector3(-2.35, 0.02, 0.64) },
  ].map((cfg) => {
    const m = createHumanoid({
      shirtCol: 0xf5f7fa, pantsCol: 0x6f7c91, hairCol: cfg.hairCol,
      hairStyle: cfg.hair, skirt: cfg.skirt, tieCol: 0x64728a, glasses: cfg.glasses, scale: 0.94,
    });
    m.position.copy(cfg.start);
    m.rotation.y = -Math.PI / 2; // menghadap jendela
    kerumunanGroup.add(m);
    return { mesh: m, start: cfg.start, seat: cfg.seat };
  });
  addHotspot('kerumunan', kerumunanGroup);
  let dispersingKerumunan = false;
  let disperseProg = 0;

  // ---------- Classroom State & Flows ----------
  let story = loadStory();
  let modalLocked = false;
  let break2PromptShown = false;
  let kelasMasukIntroShown = false;
  let rakaAutoPromptShown = false;
  let absenAutoPromptShown = false;
  let idleRakaTimer = null;

  const triggerVibrate = () => {
    playVibrate();
    wrap.classList.remove('cam-vibrate');
    void wrap.offsetWidth;
    wrap.classList.add('cam-vibrate');
    setTimeout(() => wrap.classList.remove('cam-vibrate'), 520);
  };

  const markExplored = (s, key) => {
    if (!s.school.exploredSet.includes(key)) s.school.exploredSet.push(key);
  };

  const showVn = (speaker, text, choices = null) => {
    vnName.textContent = speaker;
    vnText.textContent = text;
    vnChoices.innerHTML = '';
    vnBox.hidden = false;
    modalLocked = !!choices?.length;
    if (choices?.length) {
      choices.forEach((c) => {
        const b = document.createElement('button');
        b.className = 'cc-choice';
        b.textContent = c.label;
        b.onclick = (e) => {
          e.stopPropagation();
          modalLocked = false;
          c.onPick();
        };
        vnChoices.appendChild(b);
      });
    }
  };

  const openBreak2Menu = () => {
    const b2 = bab2Classroom.break2;
    const finishBreak2 = async () => {
      vnBox.hidden = true;
      playSchoolBell();
      await runOsTimeskip({
        time: '15.10',
        text: 'Pelajaran terakhir selesai • Bel pulang berbunyi...',
        theme: 'dawn',
        holdMs: 900,
        onMidpoint: () => {
          const s2 = loadStory();
          s2.school.didBreak2 = true;
          s2.phase = 'PULANG_PACK';
          s2.timeLabel = '15.10';
          saveStory(s2);
          syncClassUI();
        },
      });
    };

    showVn('Istirahat Kedua (12.15)', b2.prompt, [
      {
        label: 'Ngobrol bareng Raka & Dita di kelas',
        onPick: () => {
          playClick();
          showVn(
            b2.hangout.speaker,
            b2.hangout.text,
            b2.hangout.choices.map((ch) => ({
              label: ch.label,
              onPick: () => {
                const s2 = loadStory();
                if (ch.effects) applyFlagEffects(s2.flags, ch.effects, 2);
                saveStory(s2);
                showVn(b2.hangout.speaker, ch.reply, [{ label: 'Masuk jam pelajaran terakhir', onPick: finishBreak2 }]);
              },
            })),
          );
        },
      },
      {
        label: 'Ke kantin sekolah beli jajan',
        onPick: async () => {
          vnBox.hidden = true;
          playClick();
          await runOsTimeskip({
            time: '12.20',
            text: 'Menuju kantin sekolah...',
            theme: 'dawn',
            holdMs: 750,
            onMidpoint: () => {
              const s2 = loadStory();
              s2.phase = 'KANTIN';
              s2.timeLabel = '12.20';
              saveStory(s2);
              if (body.isConnected) rerender();
            },
          });
        },
      },
    ]);
  };

  const getBab3HandwritingSamples = (sNow) => {
    const f = sNow.flags || {};
    const out = [];
    if (f.foundNote && !f.discardedNote) out.push(bab3Classroom.handwritingCompare.samples[0]);
    if (f.noticedNote) out.push(bab3Classroom.handwritingCompare.samples[1]);
    if (f.giftFound) out.push(bab3Classroom.handwritingCompare.samples[2]);
    return out;
  };

  const openHandwritingCompare = () => {
    const sNow = loadStory();
    const samples = getBab3HandwritingSamples(sNow);
    if (samples.length < 2) return;
    playClick();
    sNow.flags.noticedHandwriting = true;
    addEvidence(sNow.flags, 'ev_tulisan_sama');
    saveStory(sNow);
    const resultText =
      samples.length >= 3
        ? bab3Classroom.handwritingCompare.result3
        : bab3Classroom.handwritingCompare.result2;

    wrap.querySelector('.hw-modal')?.remove();
    const modal = document.createElement('div');
    modal.className = 'hw-modal';
    modal.innerHTML = `
      <div class="hw-card">
        <div class="hw-head">${bab3Classroom.handwritingCompare.title}</div>
        <div class="hw-grid">
          ${samples
            .map(
              (sm) => `
            <div class="hw-sample">
              <div class="hw-sample-label">${sm.label}</div>
              <div class="hw-sample-quote">${sm.quote}</div>
              <div class="hw-sample-note">${sm.note}</div>
            </div>`,
            )
            .join('')}
        </div>
        <p class="hw-result">"${resultText}"</p>
        <button class="btn-pink hw-close" type="button">Tutup (Tersimpan di Catatan Iko)</button>
      </div>`;
    modal.querySelector('.hw-close').onclick = () => {
      playClick();
      modal.remove();
    };
    wrap.appendChild(modal);
  };
  compareBtn.onclick = openHandwritingCompare;

  let classDestroyed = false;
  let onSync = null;
  let bab4ClassIntroShown = false;
  const finishBab4Class = async () => {
    vnBox.hidden = true;
    showVn('Iko', bab4SchoolScenes.classroom.closingLine);
    setTimeout(async () => {
      if (classDestroyed || !wrap.isConnected || !body.isConnected) return;
      playSchoolBell();
      await runOsTimeskip({
        time: '10.15',
        text: 'Bel istirahat berbunyi...',
        theme: 'dawn',
        holdMs: 800,
        onMidpoint: () => {
          resumeChatWait('bab4_school_montage', 'Bab 4 • Istirahat');
          syncClassUI();
          openWindow(chatcatApp);
        },
      });
    }, 950);
  };

  const syncClassUI = () => {
    if (classDestroyed || !wrap.isConnected) return;
    story = loadStory();
    const sc = story.school;
    const isBab3 = story.chapter === 3;
    const isBab4 = story.chapter === 4;
    // In Bab 4, if Chatcat moved past school (SORE_CHAT / MALAM_CHAT / REKAMAN_SEBELUM_GELAP / BLACKOUT_AWAL), switch back to bedroom ONCE and detach!
    if (isBab4 && story.phase !== 'KELAS_BAB4' && story.phase !== 'ISTIRAHAT_CHAT') {
      classDestroyed = true;
      if (onSync) window.removeEventListener('happios:story-updated', onSync);
      if (body.isConnected) rerender();
      return;
    }
    const isPreBell = story.phase === 'KELAS_MASUK' || story.phase === 'RAKA_CERITA';
    const isBreak = story.phase === 'ISTIRAHAT_MBG' || story.phase === 'ISTIRAHAT_CHAT' || story.phase === 'ISTIRAHAT_2';
    const isPack = story.phase === 'PULANG_PACK';

    kc.visible = !!story.flags.openedGift;
    giftBox.visible = isBab4 ? false : isBab3 ? !sc.noteChoiceDone : !sc.giftHandled;
    mbgGroup.visible = !isBab3 && !isBab4 && story.phase === 'ISTIRAHAT_MBG' && !sc.ateMBG;
    bukuGroup.visible = !(isPack && sc.packedBooks);
    tasGroup.visible = !(isPack && sc.tookBag);
    exitDoorRing.visible = isPack && sc.tookBag;

    // Kerumunan ada saat KELAS_MASUK, atau sedang berjalan balik ke kursi masing-masing saat awal RAKA_CERITA
    kerumunanGroup.visible = !isBab3 && !isBab4 && (story.phase === 'KELAS_MASUK' || dispersingKerumunan);

    // No teacher before bell, during breaks, in Bab 3, OR after dismissal (PULANG_PACK)!
    const hideWhileDispersing = story.phase === 'KELAS_MASUK' || dispersingKerumunan;
    buRatnaNpc.visible = !isBab3 && !isPreBell && !isBreak && !isPack;
    ditaNpc.visible = !isBab3 && !isPack && !hideWhileDispersing;
    peers[0].visible = !isBreak && !isPack && !hideWhileDispersing;
    peers[1].visible = !isPack && !hideWhileDispersing;
    peers[2].visible = !isBreak && !isPack && !hideWhileDispersing;
    peers[3].visible = !isPack;

    const doneExp = sc.exploredSet.length;
    const reqExp = bab2Classroom.exploration.minHotspotsForBreak2;
    if (isBab4) {
      const inLesson = story.phase === 'KELAS_BAB4';
      break2Btn.textContent = bab4SchoolScenes.classroom.finishBtn;
      break2Btn.hidden = !inLesson;
      compareBtn.hidden = true;
      barText.textContent = inLesson
        ? bab4SchoolScenes.classroom.barText
        : 'Istirahat (10.15) • Buka Chatcat.exe ada pesan dari Ren';
      if (inLesson && !bab4ClassIntroShown) {
        bab4ClassIntroShown = true;
        setTimeout(() => {
          if (body.isConnected && loadStory().phase === 'KELAS_BAB4') {
            showVn('Iko', bab4SchoolScenes.classroom.startText);
          }
        }, 300);
      }
      return;
    }

    break2Btn.textContent = 'Istirahat ke-2 (12.15)';
    break2Btn.hidden = isBab3 || !(story.phase === 'SEKOLAH_EKSPLORASI' && doneExp >= reqExp);
    compareBtn.hidden = !(isBab3 && getBab3HandwritingSamples(story).length >= 2);

    if (isBab3) {
      if (story.phase === 'KELAS_LACI' && !sc.noteChoiceDone) {
        barText.textContent = 'Pagi di Kelas (07.45) • Klik Laci Meja untuk mengecek kertas di lacimu';
      } else if (story.phase === 'PULANG_PACK') {
        if (!sc.packedBooks) barText.textContent = bab2Classroom.packUp.hintBooks;
        else if (!sc.tookBag) barText.textContent = bab2Classroom.packUp.hintBag;
        else barText.textContent = bab2Classroom.packUp.hintDoor;
      } else {
        barText.textContent = 'Istirahat (10.15) • Buka Chatcat.exe ada pesan dari Ren';
      }
      return;
    }

    if (story.phase === 'KELAS_MASUK') {
      const ov = story.flags.overheardCount || 0;
      barText.textContent =
        ov === 0
          ? 'Sebelum Bel (07.00) • Klik Kerumunan di Jendela untuk menguping obrolan mereka'
          : `Sebelum Bel (${ov}/3) • Klik Kerumunan lagi atau tunggu Raka memanggil`;
      if (!kelasMasukIntroShown) {
        kelasMasukIntroShown = true;
        setTimeout(() => {
          if (body.isConnected && loadStory().phase === 'KELAS_MASUK') {
            showVn('Iko', bab2Classroom.kelasMasuk.enterText);
          }
        }, 280);
        // 10 detik idle di kelas -> Raka memanggil (RAKA_CERITA)
        clearTimeout(idleRakaTimer);
        idleRakaTimer = setTimeout(() => {
          if (body.isConnected && loadStory().phase === 'KELAS_MASUK') {
            enterRakaCerita();
          }
        }, 10000);
      }
    } else if (story.phase === 'RAKA_CERITA') {
      clearTimeout(idleRakaTimer);
      barText.textContent = 'Sebelum Bel • Raka memanggil di sebelah kananmu';
      if (!rakaAutoPromptShown) {
        rakaAutoPromptShown = true;
        setTimeout(() => {
          if (body.isConnected && loadStory().phase === 'RAKA_CERITA') openRakaCerita();
        }, 260);
      }
    } else if (story.phase === 'SEKOLAH_PAGI') {
      if (!sc.didAbsen) {
        barText.textContent = 'Pelajaran Pertama (07.15) • Bu Ratna memulai absen pagi';
        if (!absenAutoPromptShown) {
          absenAutoPromptShown = true;
          setTimeout(() => {
            if (body.isConnected && loadStory().phase === 'SEKOLAH_PAGI' && !loadStory().school.didAbsen) {
              startAbsenFlow();
            }
          }, 260);
        }
      } else {
        barText.textContent = `Pelajaran Pertama (${sc.quizStep}/5) • Klik Bu Ratna atau Buku Soal`;
      }
    } else if (story.phase === 'ISTIRAHAT_MBG') {
      barText.textContent = 'Istirahat 1 (10.00) • Klik Nampan MBG di mejamu untuk makan';
    } else if (story.phase === 'ISTIRAHAT_CHAT') {
      barText.textContent = 'Istirahat 1 (10.15) • Buka Chatcat.exe ada pesan dari Ren';
    } else if (story.phase === 'SEKOLAH_EKSPLORASI') {
      barText.textContent =
        doneExp >= reqExp
          ? 'Pelajaran Kedua selesai • Klik tombol "Istirahat ke-2 (12.15)" di kanan'
          : `Pelajaran Kedua (${doneExp}/${reqExp}) • Cek Buku Soal, Laci Meja, Bu Ratna, Papan Tulis, atau Jendela`;
    } else if (story.phase === 'ISTIRAHAT_2') {
      barText.textContent = 'Istirahat 2 (12.15) • Klik Raka/Dita atau pilih kegiatan istirahat';
      if (!break2PromptShown) {
        break2PromptShown = true;
        setTimeout(() => { if (body.isConnected) openBreak2Menu(); }, 250);
      }
    } else if (story.phase === 'PULANG_PACK') {
      if (!sc.packedBooks) barText.textContent = bab2Classroom.packUp.hintBooks;
      else if (!sc.tookBag) barText.textContent = bab2Classroom.packUp.hintBag;
      else barText.textContent = bab2Classroom.packUp.hintDoor;
    }
  };

  const enterRakaCerita = () => {
    clearTimeout(idleRakaTimer);
    const s2 = loadStory();
    if (s2.phase !== 'KELAS_MASUK') return;
    dispersingKerumunan = true;
    disperseProg = 0;
    s2.phase = 'RAKA_CERITA';
    saveStory(s2);
    syncClassUI();
  };

  const openRakaCerita = () => {
    const rk = bab2Classroom.raka;
    showVn(
      rk.name,
      rk.intro.join('\n'),
      rk.choices.map((ch) => ({
        label: ch.label,
        onPick: () => {
          playClick();
          const s2 = loadStory();
          s2.school.talkedRaka = true;
          applyFlagEffects(s2.flags, ch.effects, 2);
          saveStory(s2);
          triggerAutoSave('Bab 2 • Raka Bercerita');
          showVn(rk.name, `${ch.reply}\n\n${rk.outro.join('\n')}`, [
            {
              label: 'Bel masuk berbunyi',
              onPick: async () => {
                vnBox.hidden = true;
                playSchoolBell();
                await runOsTimeskip({
                  time: '07.15',
                  text: 'Bel masuk berbunyi • Bu Ratna masuk kelas...',
                  theme: 'dawn',
                  holdMs: 850,
                  onMidpoint: () => {
                    const s3 = loadStory();
                    s3.phase = 'SEKOLAH_PAGI';
                    s3.timeLabel = '07.15';
                    saveStory(s3);
                    absenAutoPromptShown = false;
                    syncClassUI();
                  },
                });
              },
            },
          ]);
        },
      })),
    );
  };

  const startAbsenFlow = () => {
    const ab = bab2Classroom.absen;
    showVn(
      ab.teacher,
      ab.intro,
      ab.choices.map((ch) => ({
        label: ch.label,
        onPick: () => {
          playClick();
          const s2 = loadStory();
          applyFlagEffects(s2.flags, ch.effects, 2);
          saveStory(s2);
          showVn(ab.teacher, `${ch.reply}\n\n(Iko: "${ab.ikoShy}")`, [
            {
              label: 'Duduk di bangku',
              onPick: () => {
                playClick();
                showVn(ab.teacher, `${ab.hpRule}\n\n(Iko: "${ab.ikoHp}")`, [
                  {
                    label: 'Simpan HP ke tas & mulai kuis',
                    onPick: () => {
                      playClick();
                      const s3 = loadStory();
                      s3.school.didAbsen = true;
                      saveStory(s3);
                      triggerAutoSave('Bab 2 • Absen & Aturan HP');
                      syncClassUI();
                      startQuizStep();
                    },
                  },
                ]);
              },
            },
          ]);
        },
      })),
    );
  };

  syncClassUI();

  break2Btn.onclick = async () => {
    const sCur = loadStory();
    if (sCur.chapter === 4 && sCur.phase === 'KELAS_BAB4') {
      finishBab4Class();
      return;
    }
    vnBox.hidden = true;
    playSchoolBell();
    await runOsTimeskip({
      time: '12.15',
      text: 'Bel istirahat kedua berbunyi...',
      theme: 'dawn',
      holdMs: 800,
      onMidpoint: () => {
        const s2 = loadStory();
        s2.phase = 'ISTIRAHAT_2';
        s2.timeLabel = '12.15';
        saveStory(s2);
        break2PromptShown = false;
        syncClassUI();
      },
    });
  };

  const startQuizStep = (feedbackText = '') => {
    const s = loadStory();
    const step = s.school.quizStep;
    const totalQ = bab2Classroom.quiz.questions.length;
    const qObj = bab2Classroom.quiz.questions[step];
    if (!qObj) return;

    // Bonus aturan HP: tas Iko bergetar dua kali selama kuis (saat soal 2 & soal 4)
    let vibPrefix = '';
    if ((step === 1 || step === 3) && !feedbackText.startsWith('Belum tepat')) {
      setTimeout(() => {
        if (body.isConnected) triggerVibrate();
      }, 380);
      vibPrefix = `[Bzzzt... Bzzzt... di dalam tas]\n(Iko: "${bab2Classroom.quiz.vibrateNote}")\n\n`;
    }
    const header = feedbackText
      ? `${feedbackText}\n\n${vibPrefix}`
      : step === 0
        ? `${bab2Classroom.quiz.intro}\n\n`
        : vibPrefix;

    showVn(
      bab2Classroom.quiz.teacher,
      `${header}${qObj.q}`,
      qObj.options.map((opt) => ({
        label: opt,
        onPick: () => {
          if (opt !== qObj.answer) {
            playWrong(1);
            startQuizStep(`Belum tepat ("${opt}"). Coba lagi ya!`);
            return;
          }
          playCorrect();
          const s2 = loadStory();
          s2.school.quizStep = step + 1;
          saveStory(s2);
          syncClassUI();
          if (s2.school.quizStep < totalQ) {
            startQuizStep(`Benar! Jawabannya ${qObj.answer}.`);
          } else {
            showVn('Iko', `Benar! Jawabannya ${qObj.answer}.\n\n${bab2Classroom.quiz.outro}`, [
              {
                label: 'Lanjut ke jam istirahat 1',
                onPick: async () => {
                  vnBox.hidden = true;
                  playSchoolBell();
                  await runOsTimeskip({
                    time: '10.00',
                    text: 'Bel istirahat • Pembagian MBG...',
                    theme: 'dawn',
                    holdMs: 850,
                    onMidpoint: () => {
                      const s3 = loadStory();
                      s3.phase = 'ISTIRAHAT_MBG';
                      s3.timeLabel = '10.00';
                      saveStory(s3);
                      syncClassUI();
                    },
                  });
                },
              },
            ]);
          }
        },
      })),
    );
  };

  const handleClick = (id) => {
    story = loadStory();
    const sc = story.school;

    // ---------- BAB 4 CLASSROOM (KELAS_BAB4 — singkat hari Jumat) ----------
    if (story.chapter === 4 && story.phase === 'KELAS_BAB4') {
      playClick();
      const b4c = bab4SchoolScenes.classroom;
      if (id === 'papanTulis') {
        showVn('Iko', b4c.hotspots.papanTulis, [
          {
            label: b4c.papanChoiceLabel,
            onPick: () => finishBab4Class(),
          },
        ]);
      } else if (b4c.hotspots[id]) {
        showVn('Iko', b4c.hotspots[id]);
      } else {
        showVn('Iko', b4c.startText);
      }
      return;
    }

    // ---------- BAB 3 CLASSROOM (KELAS_LACI & ISTIRAHAT_CHAT — PULANG_PACK falls through to shared pack-up!) ----------
    if (story.chapter === 3 && story.phase !== 'PULANG_PACK') {
      if (id === 'laci') {
        playClick();
        const s2 = loadStory();
        markExplored(s2, 'laci');
        if (!s2.school.noteChoiceDone) {
          s2.flags.foundNote = true;
          addEvidence(s2.flags, 'ev_surat');
          if (s2.flags.noticedNote) s2.flags.noticedHandwriting = true;
          saveStory(s2);
          syncClassUI();
          const lc = bab3Classroom.laci;
          const bodyText =
            `${lc.intro}\n\n[Surat tanpa nama]\n"${lc.letterBody}"\n\n${lc.afterIntro}` +
            (s2.flags.noticedNote ? `\n${lc.sameAsBook}` : '');
          showVn(
            'Iko',
            bodyText,
            lc.choices.map((ch) => ({
              label: ch.label,
              onPick: () => {
                playClick();
                const s3 = loadStory();
                s3.school.noteChoiceDone = true;
                applyFlagEffects(s3.flags, ch.effects, 3);
                saveStory(s3);
                syncClassUI();
                showVn('Iko', ch.reply, [
                  {
                    label: 'Lanjut ke jam istirahat (Chatcat)',
                    onPick: () => {
                      vnBox.hidden = true;
                      resumeChatWait('bab3_school_break', 'Bab 3 • Surat di Laci');
                      syncClassUI();
                      openWindow(chatcatApp);
                    },
                  },
                ]);
              },
            })),
          );
        } else {
          saveStory(s2);
          showVn('Iko', bab3Classroom.laci.afterDone);
        }
        return;
      }

      if (id === 'bukuSoal') {
        playClick();
        const s2 = loadStory();
        markExplored(s2, 'bukuSoal');
        saveStory(s2);
        syncClassUI();
        showVn('Iko', s2.flags.noticedNote ? bab3Classroom.hotspots.bukuSoalWithNote : bab3Classroom.hotspots.bukuSoalDefault);
        return;
      }

      if (id === 'jendelaKelas') {
        playClick();
        const s2 = loadStory();
        markExplored(s2, 'jendelaKelas');
        saveStory(s2);
        syncClassUI();
        showVn('Iko', bab3Classroom.hotspots.jendela);
        return;
      }

      if (id === 'papanTulis') {
        playClick();
        const s2 = loadStory();
        markExplored(s2, 'papanTulis');
        saveStory(s2);
        syncClassUI();
        showVn('Iko', bab3Classroom.hotspots.papanTulis);
        return;
      }

      if (id === 'raka') {
        playClick();
        const s2 = loadStory();
        markExplored(s2, 'raka');
        saveStory(s2);
        syncClassUI();
        showVn('Raka', bab3Classroom.hotspots.raka);
        return;
      }

      if (id === 'tas') {
        playClick();
        const s2 = loadStory();
        if (s2.waiting === 'bab3_leave_school') {
          showVn('Iko', bab3Classroom.hotspots.tasReady, [
            {
              label: 'Keluar gerbang (Buka Chatcat)',
              onPick: () => {
                vnBox.hidden = true;
                resumeChatWait('bab3_leave_school', 'Bab 3 • Keluar Gerbang');
                openWindow(chatcatApp);
              },
            },
          ]);
        } else if (s2.flags.giftFound || s2.flags.openedGift) {
          markExplored(s2, 'kartuKado');
          saveStory(s2);
          showVn('Iko', bab3Classroom.hotspots.kartuKado);
        } else {
          showVn('Iko', bab3Classroom.hotspots.tasNeedMore);
        }
        return;
      }

      playClick();
      if (story.waiting === 'bab3_school_break' && sc.noteChoiceDone) {
        openWindow(chatcatApp);
      } else {
        showVn('Iko', 'Cek laci meja atau sekitar kelas dulu.');
      }
      return;
    }

    if (story.phase === 'ISTIRAHAT_CHAT') {
      playClick();
      showVn('Iko', 'Ada pesan baru dari Ren di Chatcat.exe.');
      openWindow(chatcatApp);
      return;
    }

    if (story.phase === 'ISTIRAHAT_2') {
      playClick();
      openBreak2Menu();
      return;
    }

    // ---------- PHASE: PULANG_PACK (Beres buku -> Ambil tas -> Jalan ke Pintu -> Buka Pintu!) ----------
    if (story.phase === 'PULANG_PACK') {
      if (!sc.packedBooks) {
        if (id === 'bukuSoal') {
          playClick();
          const s2 = loadStory();
          s2.school.packedBooks = true;
          saveStory(s2);
          syncClassUI();
          showVn('Iko', bab2Classroom.packUp.booksDone);
        } else {
          playClick();
          showVn('Iko', 'Beresin buku soal di atas meja dulu sebelum pulang.');
        }
        return;
      }

      if (!sc.tookBag) {
        if (id === 'tas') {
          playCorrect();
          const s2 = loadStory();
          s2.school.tookBag = true;
          saveStory(s2);
          syncClassUI();
          // Smoothly rotate view toward the classroom door on the right wall!
          yaw = -Math.PI / 2;
          pitch = -0.03;
          showVn('Iko', bab2Classroom.packUp.bagDone);
        } else {
          playClick();
          showVn('Iko', 'Ambil tas sekolah di samping mejamu dulu.');
        }
        return;
      }

      if (id === 'pintuKelas') {
        playClick();
        showVn('Iko', bab2Classroom.packUp.doorOpen);
        setTimeout(async () => {
          if (!body.isConnected) return;
          await runOsTimeskip({
            time: '15.20',
            text: 'Pulang sekolah...',
            theme: 'dawn',
            holdMs: 850,
            onMidpoint: () => {
              const s2 = loadStory();
              s2.phase = 'PULANG_JALAN';
              s2.timeLabel = s2.chapter === 3 ? '15.30' : '15.20';
              s2.dayPeriod = 'afternoon';
              s2.school.walkProgress = 0;
              saveStory(s2);
              triggerAutoSave(`Bab ${s2.chapter} • Pulang Sekolah`);
              if (body.isConnected) rerender();
            },
          });
        }, 450);
        return;
      }

      playClick();
      showVn('Iko', 'Klik Pintu Kelas di depanmu untuk keluar.');
      return;
    }

    // ---------- PHASE: KELAS_MASUK (Kerumunan di Jendela) ----------
    if (story.phase === 'KELAS_MASUK') {
      const km = bab2Classroom.kelasMasuk;
      if (id === 'kerumunan') {
        playClick();
        const s2 = loadStory();
        const idx = Math.min(2, s2.flags.overheardCount || 0);
        const nextCount = Math.min(3, (s2.flags.overheardCount || 0) + 1);
        s2.flags.overheardCount = nextCount;
        if (nextCount >= 2) s2.flags.overheardWindow = true;
        saveStory(s2);
        syncClassUI();
        const line = km.kerumunan[idx];
        clearTimeout(idleRakaTimer);
        if (nextCount >= 3) {
          showVn(line.speaker, line.text, [
            { label: 'Kembali ke bangku (Raka memanggil)', onPick: enterRakaCerita },
          ]);
        } else {
          showVn(line.speaker, line.text, [
            { label: 'Dengarkan lagi', onPick: () => { vnBox.hidden = true; } },
            { label: 'Abaikan (Raka memanggil)', onPick: enterRakaCerita },
          ]);
          idleRakaTimer = setTimeout(() => {
            if (body.isConnected && loadStory().phase === 'KELAS_MASUK') enterRakaCerita();
          }, 8000);
        }
        return;
      }

      if (id === 'raka') {
        playClick();
        enterRakaCerita();
        return;
      }

      if (id === 'jendelaKelas') {
        playClick();
        showVn('Iko', story.flags.overheardWindow ? km.jendelaOverheard : km.jendelaDefault);
        return;
      }

      if (id === 'papanTulis') {
        playClick();
        showVn('Iko', km.papanTulis);
        return;
      }

      if (id === 'bukuSoal' || id === 'laci' || id === 'tas') {
        playClick();
        showVn('Iko', km.bangkuIko);
        return;
      }

      playClick();
      showVn('Iko', km.enterText);
      return;
    }

    // ---------- PHASE: RAKA_CERITA ----------
    if (story.phase === 'RAKA_CERITA') {
      playClick();
      openRakaCerita();
      return;
    }

    // ---------- PHASE: SEKOLAH_PAGI (Absen + Aturan HP + Kuis Pemanasan) ----------
    if (story.phase === 'SEKOLAH_PAGI') {
      if (!sc.didAbsen) {
        playClick();
        startAbsenFlow();
        return;
      }

      if (sc.quizStep < bab2Classroom.quiz.questions.length && (id === 'buRatna' || id === 'bukuSoal' || id === 'papanTulis')) {
        playClick();
        startQuizStep();
        return;
      }

      playClick();
      showVn('Iko', 'Kerjain soal dari Bu Ratna dulu. Klik Buku Soal atau Bu Ratna.');
      return;
    }

    // ---------- PHASE: ISTIRAHAT_MBG ----------
    if (story.phase === 'ISTIRAHAT_MBG') {
      if (id === 'mbg') {
        playCorrect();
        showVn('Iko', `${bab2Classroom.mbg.menu}\n"${bab2Classroom.mbg.ikoLine}"`, [
          {
            label: 'Selesai makan',
            onPick: async () => {
              vnBox.hidden = true;
              await runOsTimeskip({
                time: '10.15',
                text: 'Selesai makan MBG...',
                theme: 'dawn',
                holdMs: 650,
                onMidpoint: () => {
                  const s2 = loadStory();
                  s2.school.ateMBG = true;
                  s2.phase = 'ISTIRAHAT_CHAT';
                  s2.timeLabel = '10.15';
                  saveStory(s2, { silent: true });
                  resumeChatWait('school_break', 'Bab 2 • Selesai MBG');
                  syncClassUI();
                },
              });
              openWindow(chatcatApp);
            },
          },
        ]);
        return;
      }
      playClick();
      showVn('Iko', 'Mumpung istirahat dan Bu Ratna udah keluar, makan MBG di meja dulu.');
      return;
    }

    // ---------- PHASE: SEKOLAH_EKSPLORASI (Pelajaran Kedua) ----------
    const exp = bab2Classroom.exploration;

    if (id === 'bukuSoal') {
      playClick();
      const s2 = loadStory();
      const idx = Math.min(2, s2.school.noteClicks);
      s2.school.noteClicks += 1;
      if (idx === 1) {
        s2.flags.noticedNote = true;
        playStatic(0.14, 0.05);
      }
      markExplored(s2, 'bukuSoal');
      saveStory(s2);
      syncClassUI();
      showVn('Iko', exp.bukuSoal[idx]);
      return;
    }

    if (id === 'laci') {
      playClick();
      const s2 = loadStory();
      markExplored(s2, 'laci');
      if (!s2.school.giftHandled) {
        s2.flags.giftFound = true;
        saveStory(s2);
        syncClassUI();
        showVn(
          'Iko',
          `[Kartu di kado]\n"${exp.gift.card}"\n\n${exp.gift.ikoLine}`,
          exp.gift.choices.map((g) => ({
            label: g.label,
            onPick: () => {
              const s3 = loadStory();
              s3.school.giftHandled = true;
              if (g.open) s3.flags.openedGift = true;
              applyFlagEffects(s3.flags, g.effects, 2);
              saveStory(s3);
              triggerAutoSave('Bab 2 • Kado di laci');
              syncClassUI();
              showVn('Iko', g.reply);
            },
          })),
        );
      } else {
        saveStory(s2);
        syncClassUI();
        showVn('Iko', s2.flags.openedGift ? exp.gift.afterOpen : exp.gift.afterClosed);
      }
      return;
    }

    if (id === 'buRatna') {
      playClick();
      const s2 = loadStory();
      markExplored(s2, 'buRatna');
      if (!s2.school.talkedBuRatna) {
        saveStory(s2);
        syncClassUI();
        showVn(
          exp.buRatna.name,
          exp.buRatna.lines.join('\n'),
          exp.buRatna.choices.map((c) => ({
            label: c.label,
            onPick: () => {
              const s3 = loadStory();
              s3.school.talkedBuRatna = true;
              applyFlagEffects(s3.flags, c.effects, 2);
              saveStory(s3);
              triggerAutoSave('Bab 2 • Titipan salam');
              syncClassUI();
              showVn(exp.buRatna.name, c.reply);
            },
          })),
        );
      } else {
        saveStory(s2);
        syncClassUI();
        showVn('Iko', exp.buRatna.afterText);
      }
      return;
    }

    if (id === 'papanTulis') {
      playClick();
      const s2 = loadStory();
      markExplored(s2, 'papanTulis');
      if (!s2.school.didLesson2) {
        saveStory(s2);
        syncClassUI();
        showVn(
          bab2Classroom.lesson2.teacher,
          bab2Classroom.lesson2.question,
          bab2Classroom.lesson2.options.map((opt) => ({
            label: opt,
            onPick: () => {
              const s3 = loadStory();
              s3.school.didLesson2 = true;
              saveStory(s3);
              syncClassUI();
              showVn(bab2Classroom.lesson2.teacher, bab2Classroom.lesson2.reply);
            },
          })),
        );
      } else {
        saveStory(s2);
        syncClassUI();
        showVn('Iko', exp.papanTulis);
      }
      return;
    }

    if (id === 'jendelaKelas') {
      playClick();
      const s2 = loadStory();
      markExplored(s2, 'jendelaKelas');
      saveStory(s2);
      syncClassUI();
      const eerie = s2.flags.noticedNote && s2.flags.giftFound;
      if (eerie) playStatic(0.12, 0.04);
      showVn('Iko', eerie ? exp.jendelaEerie : exp.jendelaDefault);
      return;
    }

    if (id === 'dita') {
      playClick();
      const s2 = loadStory();
      markExplored(s2, 'dita');
      saveStory(s2);
      syncClassUI();
      if (s2.flags.giftFound) {
        showVn('Dita', exp.dita, [
          {
            label: exp.giftAsk.ditaPrompt,
            onPick: () => {
              playClick();
              const s3 = loadStory();
              if (!s3.flags.askedGiftAtSchool) {
                s3.flags.askedGiftAtSchool = true;
                applyFlagEffects(s3.flags, { suspicion: 1 }, 2);
                saveStory(s3);
              }
              showVn('Dita', exp.giftAsk.ditaReply);
            },
          },
        ]);
      } else {
        showVn('Dita', exp.dita);
      }
      return;
    }

    if (id === 'raka') {
      playClick();
      const s2 = loadStory();
      markExplored(s2, 'raka');
      saveStory(s2);
      syncClassUI();
      if (s2.flags.giftFound) {
        showVn('Iko', bab2Classroom.raka.afterText, [
          {
            label: exp.giftAsk.rakaPrompt,
            onPick: () => {
              playClick();
              const s3 = loadStory();
              if (!s3.flags.askedGiftAtSchool) {
                s3.flags.askedGiftAtSchool = true;
                applyFlagEffects(s3.flags, { suspicion: 1 }, 2);
                saveStory(s3);
              }
              showVn('Raka', exp.giftAsk.rakaReply);
            },
          },
        ]);
      } else {
        showVn('Iko', bab2Classroom.raka.afterText);
      }
      return;
    }

    if (id === 'tas' || id === 'pintuKelas') {
      playClick();
      showVn('Iko', 'Belum waktunya pulang. Masih pelajaran kedua.');
    }
  };

  // ---------- 360° Drag + Raycasting ----------
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hoveredId = null;
  let dragging = false;
  let downPos = null;

  const isObjVisible = (obj) => {
    let cur = obj;
    while (cur) {
      if (cur.visible === false) return false;
      cur = cur.parent;
    }
    return true;
  };

  const pickHotspot = (cx, cy) => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    pointer.x = ((cx - r.left) / r.width) * 2 - 1;
    pointer.y = -((cy - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(interactables, false).filter((h) => isObjVisible(h.object));
    return hits[0]?.object?.userData?.hotspot || null;
  };

  const setHovered = (id) => {
    if (hoveredId === id) return;
    if (hoveredId && hotspotGroups.has(hoveredId)) {
      hotspotGroups.get(hoveredId).traverse((c) => {
        if (c.isMesh && c.material.emissive) c.material.emissive.setHex(c.userData.baseEmissive || 0);
      });
    }
    hoveredId = id;
    if (id && hotspotGroups.has(id)) {
      hotspotGroups.get(id).traverse((c) => {
        if (c.isMesh && c.material.emissive) c.material.emissive.setHex(0x3a2e1f);
      });
      if (story.phase === 'PULANG_PACK' && id === 'bukuSoal') hoverTag.textContent = 'Bereskan Buku Soal';
      else if (story.phase === 'PULANG_PACK' && id === 'tas') hoverTag.textContent = 'Ambil Tas Sekolah';
      else if (story.phase === 'PULANG_PACK' && id === 'pintuKelas' && story.school.tookBag) hoverTag.textContent = 'Buka Pintu Kelas (Pulang)';
      else hoverTag.textContent = LABELS[id] || id;
      hoverTag.hidden = false;
      canvas.style.cursor = 'pointer';
    } else {
      hoverTag.hidden = true;
      canvas.style.cursor = dragging ? 'grabbing' : 'grab';
    }
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    downPos = { x: e.clientX, y: e.clientY, yaw, pitch };
    dragging = false;
    canvas.setPointerCapture?.(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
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
        pitch = Math.max(-1.1, Math.min(0.95, downPos.pitch + dy * 0.0045));
        return;
      }
    }
    if (modalLocked) return;
    const id = pickHotspot(e.clientX, e.clientY);
    setHovered(id);
    if (id) {
      const r = wrap.getBoundingClientRect();
      hoverTag.style.left = `${e.clientX - r.left}px`;
      hoverTag.style.top = `${Math.max(28, e.clientY - r.top - 26)}px`;
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    if (!downPos) return;
    const wasDrag = dragging;
    downPos = null;
    dragging = false;
    canvas.style.cursor = hoveredId ? 'pointer' : 'grab';
    if (!wasDrag && !modalLocked) {
      const id = pickHotspot(e.clientX, e.clientY);
      if (id) handleClick(id);
      else vnBox.hidden = true;
    }
  });

  onSync = () => {
    if (classDestroyed || !wrap.isConnected || !body.isConnected) {
      window.removeEventListener('happios:story-updated', onSync);
      return;
    }
    syncClassUI();
  };
  window.addEventListener('happios:story-updated', onSync);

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

  const animate = (now) => {
    if (classDestroyed || !wrap.isConnected || !body.isConnected) {
      clearTimeout(idleRakaTimer);
      ro.disconnect();
      window.removeEventListener('happios:story-updated', onSync);
      floorTex.dispose();
      clockTex.dispose();
      disposeClassCity();
      renderer.dispose();
      return;
    }
    requestAnimationFrame(animate);
    const t = now * 0.001;

    // Step-by-step realistic footstep walk along the back aisle to the classroom door!
    const dt = Math.min(0.05, (now - lastDoorTs) / 1000);
    lastDoorTs = now;
    if (dispersingKerumunan) {
      disperseProg = Math.min(1, disperseProg + dt * 0.72);
      kerumunanMembers.forEach(({ mesh, start, seat }, idx) => {
        const p = Math.min(1, Math.max(0, (disperseProg - idx * 0.06) / 0.82));
        mesh.position.lerpVectors(start, seat, p);
        if (p < 0.95) {
          animateHumanoidWalk(mesh, p * Math.PI * 8 + idx, 0.65);
          mesh.rotation.y = Math.atan2(seat.x - start.x, seat.z - start.z);
        } else {
          setHumanoidPose(mesh, 'sit');
          mesh.rotation.y = Math.PI;
        }
      });
      if (disperseProg >= 1) {
        dispersingKerumunan = false;
        syncClassUI();
      }
    }
    const walkingToDoor = story.phase === 'PULANG_PACK' && story.school.tookBag;
    if (walkingToDoor) {
      if (walkDoorProg < 1) {
        walkDoorProg = Math.min(1, walkDoorProg + dt * 0.28); // ~3.5s calm walk
        doorStepAccum += dt;
        if (doorStepAccum >= 0.48) {
          doorStepAccum = 0;
          playFootstep(false);
        }
        const p = walkToDoorCurve.getPointAt(walkDoorProg);
        const bob = Math.abs(Math.sin(walkDoorProg * Math.PI * 10)) * 0.042;
        camera.position.set(p.x, p.y + bob, p.z);
      } else {
        camera.position.lerp(walkToDoorPts[walkToDoorPts.length - 1], 0.15);
      }
    } else {
      walkDoorProg = 0;
      camera.position.lerp(seatPos, 0.12);
    }

    if (exitDoorRing.visible) {
      exitDoorRing.lookAt(camera.position);
      const s = 1 + Math.sin(t * 4) * 0.15;
      exitDoorRing.scale.set(s, s, 1);
    }

    buRatnaNpc.position.set(
      story.phase === 'SEKOLAH_EKSPLORASI' ? -1.58 : -0.25,
      0.02,
      story.phase === 'SEKOLAH_EKSPLORASI' ? 0.95 : -3.38,
    );

    // Smoothly turn classroom NPCs toward Iko's seat whenever talking to them (Raka, Dita, Bu Ratna)!
    const turnNpcTo = (npc, targetYaw) => {
      let diff = targetYaw - npc.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      npc.rotation.y += diff * 0.12;
    };
    const spk = !vnBox.hidden ? vnName.textContent : '';
    const rakaTalking =
      story.phase === 'RAKA_CERITA' ||
      story.phase === 'ISTIRAHAT_2' ||
      spk.includes('Raka');
    const ditaTalking =
      story.phase === 'ISTIRAHAT_2' ||
      spk.includes('Dita');
    const buRatnaTalking = spk.includes('Bu Ratna');

    const rakaTargetYaw = rakaTalking
      ? Math.atan2(seatPos.x - rakaNpc.position.x, seatPos.z - rakaNpc.position.z)
      : Math.PI + Math.sin(t * 0.9) * 0.06;
    const ditaTargetYaw = ditaTalking
      ? Math.atan2(seatPos.x - ditaNpc.position.x, seatPos.z - ditaNpc.position.z)
      : Math.PI;
    const buRatnaTargetYaw = buRatnaTalking
      ? Math.atan2(seatPos.x - buRatnaNpc.position.x, seatPos.z - buRatnaNpc.position.z)
      : 0;

    turnNpcTo(rakaNpc, rakaTargetYaw);
    turnNpcTo(ditaNpc, ditaTargetYaw);
    turnNpcTo(buRatnaNpc, buRatnaTargetYaw);

    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
    renderer.render(scene, camera);
  };
  requestAnimationFrame(animate);
}

// =========================================================
// 2. SEAMLESS NEIGHBORHOOD WALK-HOME SCENE + TIGHT HOUSES + REAL WARUNG ICE BUYING!
// =========================================================

function makeResidentialLot({
  lotW = 5.4,
  stories = 2,
  wallTex,
  wallTint = 0xf7f5f0,
  roofCol = 0x4b586e,
  brickCol = 0xc99c7c,
  openGate = false,
} = {}) {
  const g = new THREE.Group();
  const h = stories === 2 ? 5.1 : 3.2;
  const houseW = lotW - 0.35; // minimal gap between neighboring houses!
  const houseD = 4.8;

  const houseBody = new THREE.Mesh(
    new THREE.BoxGeometry(houseW, h, houseD),
    mat(wallTint, wallTex ? { map: wallTex } : {}),
  );
  houseBody.position.set(0, h / 2, -3.2);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(houseW, houseD) * 0.78, 1.35, 4), mat(roofCol));
  roof.rotation.y = Math.PI / 4;
  roof.position.set(0, h + 0.65, -3.2);

  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 0.9), mat(0xe8e4dc));
  porchRoof.position.set(-0.85, 2.35, -0.55);
  const frontDoor = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.05, 0.08), mat(0x5c3e2e));
  frontDoor.position.set(-0.85, 1.03, -0.82);
  const doorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.06), mat(0xd8d8d8));
  doorHandle.position.set(-0.56, 1.0, -0.76);

  const winMat = mat(0x8ab4cf, { roughness: 0.25, metalness: 0.25 });
  const frameMat = mat(0xf5f5f5);
  const win1Frame = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.12, 0.16), frameMat);
  win1Frame.position.set(0.95, 1.42, -0.8);
  const win1Glass = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.92, 0.18), winMat);
  win1Glass.position.copy(win1Frame.position);
  g.add(houseBody, roof, porchRoof, frontDoor, doorHandle, win1Frame, win1Glass);

  if (stories === 2) {
    [-0.85, 0.95].forEach((wx) => {
      const wF = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.98, 0.14), frameMat);
      wF.position.set(wx, 3.65, -0.8);
      const wG = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.8, 0.16), winMat);
      wG.position.copy(wF.position);
      g.add(wF, wG);
    });
  }

  const yard = new THREE.Mesh(new THREE.PlaneGeometry(lotW - 0.1, 2.2), mat(0x9ab88a));
  yard.rotation.x = -Math.PI / 2;
  yard.position.set(0, 0.015, 0.1);
  const walkway = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 2.15), mat(0xcfcac2));
  walkway.rotation.x = -Math.PI / 2;
  walkway.position.set(-0.85, 0.025, 0.12);
  g.add(yard, walkway);

  // Fence with real gate gap around X = -0.85 (X: -1.55..-0.15)
  const fenceZ = 1.15;
  const leftSpan = lotW / 2 - 1.55;
  if (leftSpan > 0.15) {
    const fLeft = new THREE.Mesh(new THREE.BoxGeometry(leftSpan, 1.25, 0.18), mat(brickCol));
    fLeft.position.set(-lotW / 2 + leftSpan / 2, 0.625, fenceZ);
    g.add(fLeft);
  }
  const rightSpan = lotW / 2 - 0.15;
  const fRight = new THREE.Mesh(new THREE.BoxGeometry(rightSpan, 1.25, 0.18), mat(brickCol));
  fRight.position.set(lotW / 2 - rightSpan / 2, 0.625, fenceZ);
  g.add(fRight);

  const pL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.42, 0.22), mat(0xeae6df));
  pL.position.set(-1.55, 0.71, fenceZ);
  const pR = pL.clone();
  pR.position.set(-0.15, 0.71, fenceZ);
  g.add(pL, pR);

  const ironGate = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.12, 0.05), mat(0x465266, { metalness: 0.4 }));
  if (openGate) {
    ironGate.rotation.y = -Math.PI * 0.45;
    ironGate.position.set(-1.46, 0.58, fenceZ - 0.55);
  } else {
    ironGate.position.set(-0.85, 0.58, fenceZ);
  }
  g.add(ironGate);

  const planter = new THREE.Mesh(new THREE.BoxGeometry(rightSpan - 0.3, 0.28, 0.34), mat(0x8f7e70));
  planter.position.set(lotW / 2 - rightSpan / 2, 0.14, fenceZ + 0.25);
  const hedge = new THREE.Mesh(new THREE.BoxGeometry(rightSpan - 0.45, 0.42, 0.26), mat(0x4c8c4a));
  hedge.position.set(lotW / 2 - rightSpan / 2, 0.45, fenceZ + 0.25);
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.15, 0.1), mat(0x22252a));
  post.position.set(0.1, 0.58, fenceZ + 0.22);
  const mbox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.18), mat(0x3a404a));
  mbox.position.set(0.1, 1.08, fenceZ + 0.24);
  g.add(planter, hedge, post, mbox);

  return g;
}

function makeWarungKelontong(signTex, closed = false) {
  const g = new THREE.Group();
  const slab = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 3.8), mat(0xb8b5ae));
  slab.position.set(0, 0.08, -0.2);
  const backW = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.7, 0.18), mat(0xe6efe6));
  backW.position.set(0, 1.45, -1.85);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.7, 2.5), mat(0xdde8dd));
  sideL.position.set(-2.01, 1.45, -0.7);
  const sideR = sideL.clone();
  sideR.position.x = 2.01;
  g.add(slab, backW, sideL, sideR);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.1, 4.1), mat(0x3b6e5c));
  roof.position.set(0, 2.78, -0.05);
  roof.rotation.x = 0.09;
  [-2.1, 2.1].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.65, 8), mat(0x594334));
    post.position.set(px, 1.35, 1.55);
    g.add(post);
  });
  g.add(roof);

  const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.72), new THREE.MeshBasicMaterial({ map: signTex }));
  signBoard.position.set(0, 2.48, 1.98);
  g.add(signBoard);

  if (closed) {
    // Bab 3: Warung tutup lebih awal — rolling door / papan penutup terpasang, tanpa penjual & barang dagangan!
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(3.96, 2.35, 0.12), mat(0x63786e, { roughness: 0.7, metalness: 0.25 }));
    shutter.position.set(0, 1.28, 0.72);
    const lockBar = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 0.16), mat(0x3c4743));
    lockBar.position.set(0, 0.42, 0.76);
    const emptyBench = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.36), mat(0x7c5335));
    emptyBench.position.set(-0.55, 0.46, 1.38);
    g.add(shutter, lockBar, emptyBench);
    return g;
  }

  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.82, 0.7), mat(0x9c6f49));
  counterBase.position.set(-0.55, 0.56, 0.35);
  const etalaseFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 0.72, 0.56),
    new THREE.MeshStandardMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.45, roughness: 0.15 }),
  );
  etalaseFrame.position.set(-0.55, 1.33, 0.35);
  g.add(counterBase, etalaseFrame);

  [0xe85d5d, 0xf2c94c, 0x56ccf2, 0x6fcf97, 0xbb6bd9].forEach((jc, ji) => {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.26, 10), mat(jc));
    jar.position.set(-1.42 + ji * 0.43, 1.14, 0.35);
    g.add(jar);
  });

  [0xe63946, 0xf4a261, 0x2a9d8f, 0xe9c46a, 0x457b9d, 0xd65db1].forEach((sc, si) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.85, 0.03), mat(sc));
    strip.position.set(-1.55 + si * 0.38, 1.95, 0.82);
    g.add(strip);
  });

  const fridge = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.85, 0.75), mat(0x2d7dd2));
  fridge.position.set(1.32, 1.08, 0.15);
  const fridgeDoor = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.55), mat(0xcfefff, { roughness: 0.2 }));
  fridgeDoor.position.set(1.32, 1.08, 0.53);
  g.add(fridge, fridgeDoor);

  [-1.78, -1.42].forEach((gx) => {
    const galon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.44, 10), mat(0x3a9ad9));
    galon.position.set(gx, 0.38, 1.15);
    g.add(galon);
  });
  const lpg = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), mat(0x6ab04c));
  lpg.position.set(1.68, 0.32, 1.12);
  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.36), mat(0x7c5335));
  benchTop.position.set(-0.55, 0.46, 1.38);
  const bLeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.32), mat(0x5e3e26));
  bLeg1.position.set(-1.4, 0.28, 1.38);
  const bLeg2 = bLeg1.clone();
  bLeg2.position.x = 0.3;

  // Bu Sari behind the warung counter!
  const buSari = createHumanoid({
    shirtCol: 0xc96b8c, pantsCol: 0x4b3b4e, hairCol: 0x241f24, hairStyle: 'bun',
    skirt: true, apronCol: 0xf4ece1, scale: 0.96,
  });
  buSari.position.set(-0.35, 0.16, -0.55);

  const bulb = new THREE.PointLight(0xffe4a8, 1.2, 8);
  bulb.position.set(0, 2.35, 0.5);
  g.add(lpg, benchTop, bLeg1, bLeg2, buSari, bulb);

  return g;
}

export function renderWalkHomeScene(body, rerender) {
  body.innerHTML = `
    <div class="cam-wrap morning">
      <canvas class="cam-canvas"></canvas>
      <div class="cam-vignette"></div>

      <div class="cam-hud-top">
        <span class="cam-rec"><i class="cam-dot"></i> JALAN_PULANG</span>
        <span class="cam-hint-drag">Auto-walk • Geser 360° untuk menoleh</span>
      </div>

      <div class="cam-pap-bar">
        <span class="cam-pap-text">Gerbang Sekolah</span>
        <span class="cam-loc-pill" data-loc-pill hidden><i class="cam-loc-dot"></i> Lokasi dibagikan ke Ren</span>
      </div>

      <div class="cam-vn" hidden>
        <div class="cam-vn-name">Iko</div>
        <div class="cam-vn-text"></div>
        <div class="cam-vn-choices"></div>
      </div>
    </div>`;

  const wrap = body.querySelector('.cam-wrap');
  const canvas = body.querySelector('.cam-canvas');
  const barText = body.querySelector('.cam-pap-text');
  const vnBox = body.querySelector('.cam-vn');
  const vnName = body.querySelector('.cam-vn-name');
  const vnText = body.querySelector('.cam-vn-text');
  const vnChoices = body.querySelector('.cam-vn-choices');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xb8dcf5);
  scene.fog = new THREE.Fog(0xd8eaf7, 50, 158);

  const camera = new THREE.PerspectiveCamera(62, 16 / 10, 0.1, 180);
  camera.rotation.order = 'YXZ';
  let userYaw = 0;
  let pitch = 0;

  scene.add(new THREE.AmbientLight(0xf7f9fc, 1.65));
  const sunLight = new THREE.DirectionalLight(0xfff6e5, 1.6);
  sunLight.position.set(22, 34, 16);
  scene.add(sunLight);

  // ---------- UNIFIED SMA NEGERI 1 CAMPUS + NEIGHBORHOOD + CITY SKYLINE ----------
  const world = buildUnifiedSchoolAndNeighborhood(scene, {
    closedWarung: loadStory().chapter === 3,
    showLobbyBeacon: false,
  });
  const { carGroup } = world;

  [[4.2, -5.8], [4.9, -6.0], [3.5, -6.1]].forEach(([sx, sz], idx) => {
    const st = createHumanoid({
      shirtCol: 0xf5f7fa, pantsCol: 0x6f7c91, hairCol: idx === 1 ? 0x3b242b : 0x241f26,
      hairStyle: idx === 1 ? 'ponytail' : 'short', skirt: idx === 1, tieCol: 0x64728a,
      bagCol: idx % 2 === 0 ? 0x364156 : 0x5c4b6e, scale: 0.94,
    });
    st.position.set(sx, 0.08, sz);
    st.rotation.y = idx * 1.5;
    scene.add(st);
  });

  // ---------- Clean Street-Aligned Waypoints (Gate @ Z = -50.95!) ----------
  const waypoints = [
    new THREE.Vector3(0, 0, 2.0),
    new THREE.Vector3(0, 0, -5.0),
    new THREE.Vector3(0, 0, -11.5),
    new THREE.Vector3(8.0, 0, -14.2),
    new THREE.Vector3(15.6, 0, -14.6),
    new THREE.Vector3(16.0, 0, -25.0),
    new THREE.Vector3(15.6, 0, -37.5),
    new THREE.Vector3(5.5, 0, -38.0),
    new THREE.Vector3(-4.5, 0, -38.0),
    new THREE.Vector3(-8.0, 0, -38.1),  // Right in front of Warung Bu Sari! (WARUNG_T)
    new THREE.Vector3(-8.0, 0, -45.5),
    new THREE.Vector3(-8.2, 0, -50.95), // Align directly with Iko's open gate!
    new THREE.Vector3(-11.7, 0, -50.95),// Walk cleanly through open gate up to front door!
  ];
  const walkCurve = new THREE.CatmullRomCurve3(waypoints, false, 'catmullrom', 0.16);

  // ---------- Walk Progression + Second Footsteps + Interactive Warung Ice Buying ----------
  const WARUNG_T = 0.77;
  const BAB3_GATE_T = 0.065; // Tepat di depan gerbang sekolah (aman di trotoar, tidak di tengah jalan raya!)
  let story = loadStory();
  const isBab3Walk = story.chapter === 3;
  const locPill = body.querySelector('[data-loc-pill]');
  if (locPill) locPill.hidden = !(isBab3Walk && story.flags.sharedLocation);
  let prog =
    story.phase === 'PULANG_LANJUT'
      ? isBab3Walk
        ? Math.max(BAB3_GATE_T + 0.005, story.school.walkProgress || 0)
        : WARUNG_T + 0.005
      : story.school.walkProgress || 0;
  let pausedForWarung = isBab3Walk
    ? story.phase === 'PULANG_JALAN' && prog >= BAB3_GATE_T && story.waiting === 'bab3_leave_school'
    : story.phase === 'PULANG_JALAN' && prog >= WARUNG_T && story.waiting === 'warung_chat';
  let buyingIce = false;
  let wasLookingBack = false;
  let stepAccum = 0;
  let echoTimer = null;
  let finished = false;
  let quietShownB3 = false;
  let warungClosedShownB3 = false;
  let vnTimer;

  const showLine = (txt) => {
    clearTimeout(vnTimer);
    vnName.textContent = 'Iko';
    vnText.textContent = txt;
    vnChoices.innerHTML = '';
    vnBox.hidden = false;
    vnTimer = setTimeout(() => { vnBox.hidden = true; }, 3200);
  };

  const openWarungBuyIce = () => {
    if (buyingIce) return;
    buyingIce = true;
    clearTimeout(vnTimer);
    const wb = bab2WalkHome.warungBuy;
    vnName.textContent = wb.speaker;
    vnText.textContent = wb.greeting;
    vnChoices.innerHTML = '';
    vnBox.hidden = false;
    wb.options.forEach((opt) => {
      const b = document.createElement('button');
      b.className = 'cc-choice';
      b.textContent = opt.label;
      b.onclick = (e) => {
        e.stopPropagation();
        playCorrect();
        const s2 = loadStory();
        s2.school.boughtIce = true;
        saveStory(s2, { silent: true });
        triggerAutoSave('Bab 2 • Beli Es di Warung');
        vnName.textContent = 'Iko';
        vnText.textContent = opt.reply;
        vnChoices.innerHTML = '';
        setTimeout(() => {
          vnBox.hidden = true;
          buyingIce = false;
          pausedForWarung = false;
        }, 2200);
      };
      vnChoices.appendChild(b);
    });
  };

  // If loaded directly into PULANG_LANJUT with wantBuyIce = true & not yet bought, trigger buying!
  if (story.phase === 'PULANG_LANJUT' && story.flags.wantBuyIce && !story.school.boughtIce) {
    pausedForWarung = true;
    setTimeout(() => { if (body.isConnected) openWarungBuyIce(); }, 300);
  }

  let downPos = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || buyingIce) return;
    downPos = { x: e.clientX, y: e.clientY, userYaw, pitch };
    canvas.style.cursor = 'grabbing';
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!downPos || buyingIce) return;
    userYaw = downPos.userYaw + (e.clientX - downPos.x) * 0.0055;
    pitch = Math.max(-0.9, Math.min(0.85, downPos.pitch + (e.clientY - downPos.y) * 0.0045));
  });
  canvas.addEventListener('pointerup', () => {
    downPos = null;
    canvas.style.cursor = 'grab';
  });

  const onStory = () => {
    story = loadStory();
    if (locPill) locPill.hidden = !(isBab3Walk && story.flags.sharedLocation);
    if (story.phase === 'PULANG_LANJUT') {
      if (!isBab3Walk && story.flags.wantBuyIce && !story.school.boughtIce) {
        pausedForWarung = true;
        openWarungBuyIce();
      } else {
        pausedForWarung = false;
      }
    }
  };
  window.addEventListener('happios:story-updated', onStory);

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

  let lastTs = performance.now();
  let smoothBaseYaw = null;

  const animate = (now) => {
    if (!body.isConnected) {
      ro.disconnect();
      clearTimeout(echoTimer);
      window.removeEventListener('happios:story-updated', onStory);
      world.dispose();
      renderer.dispose();
      return;
    }
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;

    carGroup.position.x = ((now * 0.0075) % 60) - 24;

    const lookingBack = Math.cos(userYaw) < -0.55;
    const inQuietLane = !isBab3Walk && prog >= 0.48 && prog < WARUNG_T - 0.02;

    if (isBab3Walk && !quietShownB3 && prog >= 0.45) {
      quietShownB3 = true;
      showLine(bab3WalkHome.quietLine);
    }
    if (isBab3Walk && !warungClosedShownB3 && prog >= 0.73) {
      warungClosedShownB3 = true;
      showLine(bab3WalkHome.warungClosed);
    }

    if (lookingBack && !wasLookingBack && inQuietLane) {
      wasLookingBack = true;
      clearTimeout(echoTimer);
      const s2 = loadStory();
      const idx = Math.min(2, s2.flags.lookedBackCount || 0);
      applyFlagEffects(s2.flags, { lookedBackCount: 1 }, 2);
      saveStory(s2, { silent: true });
      story = s2;
      showLine(bab2WalkHome.lookBackLines[idx]);
    } else if (!lookingBack) {
      wasLookingBack = false;
    }

    if (!pausedForWarung && !buyingIce && !finished) {
      prog = Math.min(1, prog + dt * 0.034);
      stepAccum += dt;
      if (stepAccum >= 0.54) {
        stepAccum = 0;
        playFootstep(false);
        if (inQuietLane && !lookingBack) {
          clearTimeout(echoTimer);
          echoTimer = setTimeout(() => {
            if (body.isConnected && Math.cos(userYaw) >= -0.55) playFootstep(true);
          }, 480);
        }
      }

      if (isBab3Walk && prog >= BAB3_GATE_T && story.phase === 'PULANG_JALAN' && !story.school.bab3GateChatDone) {
        pausedForWarung = true;
        const s2 = loadStory();
        s2.school.bab3GateChatDone = true;
        s2.school.walkProgress = prog;
        saveStory(s2, { silent: true });
        story = s2;
        resumeChatWait('bab3_leave_school', 'Bab 3 • Keluar Gerbang');
        showLine('Ada pesan baru dari Ren di Chatcat.exe.');
        setTimeout(() => openWindow(chatcatApp), 550);
      }

      if (!isBab3Walk && prog >= WARUNG_T && story.phase === 'PULANG_JALAN' && !story.school.warungChatDone) {
        pausedForWarung = true;
        const s2 = loadStory();
        s2.school.warungChatDone = true;
        s2.school.walkProgress = prog;
        saveStory(s2, { silent: true });
        resumeChatWait('warung_chat', 'Bab 2 • Warung');
        showLine(bab2WalkHome.warungPrompt);
        setTimeout(() => openWindow(chatcatApp), 600);
      }

      if (prog >= 1 && !finished) {
        finished = true;
        clearTimeout(echoTimer);
        runOsTimeskip({
          time: '16.25',
          text: isBab3Walk ? bab3WalkHome.homeText : bab2WalkHome.homeText,
          theme: 'dusk',
          holdMs: 950,
          onMidpoint: () => {
            const s2 = loadStory();
            s2.phase = 'SORE_CHAT';
            s2.timeLabel = '16.25';
            s2.timeOfDay = 'night';
            s2.curtainsOpen = false;
            saveStory(s2, { silent: true });
            resumeChatWait(
              isBab3Walk ? 'bab3_reach_home' : 'reach_home',
              isBab3Walk ? 'Bab 3 • Sampai Rumah' : 'Bab 2 • Sampai Rumah',
            );
            if (body.isConnected) rerender();
          },
        }).then(() => {
          openWindow(chatcatApp);
        });
      }
    }

    const pos = walkCurve.getPointAt(prog);
    const tangent = walkCurve.getTangentAt(prog);
    const targetBaseYaw = buyingIce ? Math.PI / 2 : Math.atan2(-tangent.x, -tangent.z);
    if (smoothBaseYaw === null) smoothBaseYaw = targetBaseYaw;
    else {
      let diff = targetBaseYaw - smoothBaseYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      smoothBaseYaw += diff * 0.1;
    }

    // Step right up close to Warung Bu Sari's counter (X = -10.45) when buying ice!
    const bob = !pausedForWarung && !buyingIce && !finished ? Math.sin(now * 0.011) * 0.03 : 0;
    const desiredX = buyingIce ? -10.35 : pos.x;
    const desiredZ = buyingIce ? -38.1 : pos.z;
    if (buyingIce) {
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, desiredX, 0.08);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, desiredZ, 0.08);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, 1.52, 0.1);
    } else {
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, desiredX, 0.18);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, desiredZ, 0.18);
      camera.position.y = 1.52 + bob;
    }
    camera.rotation.y = smoothBaseYaw + (buyingIce ? 0 : userYaw);
    camera.rotation.x = buyingIce ? -0.04 : pitch;

    let area = 'Gerbang Sekolah & Jalan Raya';
    if (prog >= 0.85) area = 'Halaman Depan Rumah';
    else if (prog >= 0.73) area = 'Warung Bu Sari';
    else if (prog >= 0.48) area = 'Gang Perumahan';
    else if (prog >= 0.24) area = 'Kompleks Perumahan';

    barText.textContent = buyingIce
      ? 'Warung Bu Sari • Beli es dulu'
      : pausedForWarung
        ? `${area} • Cek Chatcat.exe dulu`
        : `${area} • Perjalanan pulang`;

    renderer.render(scene, camera);
  };
  requestAnimationFrame(animate);
}


// =========================================================
// 3. REALISTIC 3D SCHOOL CANTEEN SCENE (KANTIN — Istirahat Ke-2!)
//    Cream tiled floor, pillars, 3 glass-display food stalls, dark-framed tables + red-orange stools, SMA students!
// =========================================================
function makeCanteenTileTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#efe9df';
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#d4cbc0';
  g.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 9);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCanteenTableSet(hasStudents = false, seed = 0) {
  const g = new THREE.Group();
  const topMat = mat(0xf3ece0, { roughness: 0.45 });
  const frameMat = mat(0x3a2e2a);
  const metalMat = mat(0x9ea5ad, { roughness: 0.35, metalness: 0.55 });
  const seatMat = mat(0xe04f36); // iconic bright red-orange canteen stools!

  // Cream tabletop with dark-brown edge frame
  const edge = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.06, 0.86), frameMat);
  edge.position.y = 0.74;
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.065, 0.78), topMat);
  top.position.y = 0.742;
  g.add(edge, top);

  [[-0.64, -0.36], [0.64, -0.36], [-0.64, 0.36], [0.64, 0.36]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.73, 0.055), frameMat);
    leg.position.set(lx, 0.365, lz);
    g.add(leg);
  });

  // 4 round red-orange metal stools around the table
  [[-0.36, -0.56], [0.36, -0.56], [-0.36, 0.56], [0.36, 0.56]].forEach(([sx, sz]) => {
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 14), seatMat);
    seat.position.set(sx, 0.45, sz);
    const sLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.44, 8), metalMat);
    sLeg.position.set(sx - 0.1, 0.22, sz);
    const sLeg2 = sLeg.clone();
    sLeg2.position.x = sx + 0.1;
    const backRing = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.014, 6, 12, Math.PI), metalMat);
    backRing.position.set(sx, 0.64, sz + (sz > 0 ? 0.14 : -0.14));
    backRing.rotation.x = Math.PI / 2;
    backRing.rotation.z = sz > 0 ? 0 : Math.PI;
    g.add(seat, sLeg, sLeg2, backRing);
  });

  // Optional SMA students sitting & eating at the canteen table!
  if (hasStudents) {
    const st1 = createHumanoid({
      shirtCol: 0xf5f7fa, pantsCol: 0x6f7c91, hairCol: 0x241f26,
      hairStyle: seed % 2 === 0 ? 'short' : 'bob', skirt: seed % 2 !== 0,
      tieCol: 0x64728a, seated: true, scale: 0.93,
    });
    st1.position.set(-0.36, 0.04, -0.56);
    g.add(st1);
    if (seed % 2 === 0) {
      const st2 = createHumanoid({
        shirtCol: 0xf5f7fa, pantsCol: 0x6f7c91, hairCol: 0x3b2a2d,
        hairStyle: 'ponytail', skirt: true, tieCol: 0x64728a, seated: true, scale: 0.92,
      });
      st2.position.set(0.36, 0.04, 0.56);
      st2.rotation.y = Math.PI;
      g.add(st2);
    }
    // Bowls & iced tea glasses on the table
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.06, 10), mat(0xffffff));
    bowl.position.set(-0.34, 0.8, -0.2);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.11, 10), mat(0xd48c46));
    cup.position.set(-0.16, 0.83, -0.18);
    g.add(bowl, cup);
  }
  return g;
}

export function renderCanteenScene(body, rerender) {
  body.innerHTML = `
    <div class="cam-wrap morning">
      <canvas class="cam-canvas"></canvas>
      <div class="cam-vignette"></div>

      <div class="cam-hud-top">
        <span class="cam-rec"><i class="cam-dot"></i> KANTIN • ISTIRAHAT_2</span>
        <span class="cam-hint-drag">360° • Klik stand kantin buat jajan</span>
      </div>

      <div class="cam-pap-bar">
        <span class="cam-pap-text">Kantin Sekolah (12.20) • Klik Stand Kantin untuk beli jajan atau Dita di meja</span>
        <button class="cam-skip-pap" data-back-class type="button">Balik ke Kelas</button>
      </div>

      <div class="cam-hover-tag" hidden></div>

      <div class="cam-vn" hidden>
        <div class="cam-vn-name">Kantin Sekolah</div>
        <div class="cam-vn-text"></div>
        <div class="cam-vn-choices"></div>
      </div>
    </div>`;

  const wrap = body.querySelector('.cam-wrap');
  const canvas = body.querySelector('.cam-canvas');
  const backBtn = body.querySelector('[data-back-class]');
  const hoverTag = body.querySelector('.cam-hover-tag');
  const vnBox = body.querySelector('.cam-vn');
  const vnName = body.querySelector('.cam-vn-name');
  const vnText = body.querySelector('.cam-vn-text');
  const vnChoices = body.querySelector('.cam-vn-choices');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcce4ff);
  scene.fog = new THREE.Fog(0xefe9df, 18, 42);

  // Canteen hall: 9.6m wide (X: -4.8..+4.8) x 3.5m high x 15m long (Z: -7.5..+7.5)
  const W = 9.6, H = 3.5, D = 15.0;
  const camera = new THREE.PerspectiveCamera(62, 16 / 10, 0.1, 50);
  camera.position.set(0.15, 1.5, 3.6);
  camera.rotation.order = 'YXZ';
  let yaw = 0.25; // facing slightly left toward the row of food stalls + tables!
  let pitch = -0.04;

  // Glossy cream tiled floor + bright white ceiling with recessed lights
  const tileTex = makeCanteenTileTexture();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), mat(0xffffff, { map: tileTex, roughness: 0.35 }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), mat(0xf7f5f0));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = H;
  scene.add(ceil);

  // Cream plaster walls + beige lower wall tile band
  const wallM = mat(0xe6dfd3);
  const mkW = (w, x, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), wallM);
    m.position.set(x, H / 2, z);
    m.rotation.y = ry;
    scene.add(m);
  };
  mkW(W, 0, -D / 2, 0);          // Far back wall
  mkW(W, 0, D / 2, Math.PI);     // Behind player
  mkW(D, -W / 2, 0, Math.PI / 2);// Left wall (behind food stalls!)
  mkW(D, W / 2, 0, -Math.PI / 2);// Right wall

  // Big bright glass window/exit on far right wall + clock (matching reference photo!)
  const farWin = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.5), new THREE.MeshBasicMaterial({ color: 0xdff2ff }));
  farWin.position.set(3.2, 1.45, -D / 2 + 0.03);
  const clockTex = makeClockTexture();
  const cClock = new THREE.Mesh(new THREE.CircleGeometry(0.22, 20), new THREE.MeshBasicMaterial({ map: clockTex }));
  cClock.position.set(0.8, 2.75, -D / 2 + 0.03);
  scene.add(farWin, cClock);

  scene.add(new THREE.AmbientLight(0xfffaf2, 1.75));
  const cLight1 = new THREE.PointLight(0xfff5e0, 1.1, 16);
  cLight1.position.set(0, 3.2, 2.5);
  const cLight2 = new THREE.PointLight(0xfff5e0, 1.1, 16);
  cLight2.position.set(0, 3.2, -3.5);
  scene.add(cLight1, cLight2);

  // Cream concrete pillars along the food-stall aisle (X = -2.4, just like reference photo!)
  const pillarMat = mat(0xdcd4c6);
  [-5.2, -1.6, 2.0, 5.4].forEach((pz) => {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.42, H, 0.42), pillarMat);
    pil.position.set(-2.35, H / 2, pz);
    scene.add(pil);
  });

  const interactables = [];
  const hotspotGroups = new Map();
  const LABELS = {
    stall0: 'Stand Es & Minuman',
    stall1: 'Stand Cilok & Jajanan',
    stall2: 'Stand Mie Ayam & Bakso',
    ditaKantin: 'Dita',
  };

  function addHotspot(id, obj) {
    hotspotGroups.set(id, obj);
    obj.traverse((c) => {
      if (c.isMesh) {
        c.userData.hotspot = id;
        c.userData.baseEmissive = c.material.emissive ? c.material.emissive.getHex() : 0;
        interactables.push(c);
      }
    });
    scene.add(obj);
  }

  // 3 Brown-Wood & Glass-Display Canteen Food Stalls along the left wall!
  const stallDefs = [
    { id: 'stall0', z: 3.7, hoodCol: 0x9e5938, sellerCol: 0x4e8c57 },
    { id: 'stall1', z: 0.2, hoodCol: 0x8f4e32, sellerCol: 0x3f6fa3 },
    { id: 'stall2', z: -3.4, hoodCol: 0x9e5938, sellerCol: 0xb55a6e },
  ];
  stallDefs.forEach((st) => {
    const g = new THREE.Group();
    // Warm brown wood counter base
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.96, 2.85), mat(0xb07449));
    base.position.set(-2.75, 0.48, st.z);
    // Aluminum & glass food display case (`etalase kaca`) on top
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.65, 2.75),
      new THREE.MeshStandardMaterial({ color: 0xe6f4ff, transparent: true, opacity: 0.42, roughness: 0.15 }),
    );
    glass.position.set(-2.75, 1.28, st.z);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.05, 2.8), mat(0x454a52));
    trim.position.set(-2.75, 1.61, st.z);
    // Exhaust hood above back counter
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.85, 1.15), mat(st.hoodCol));
    hood.position.set(-4.35, 2.65, st.z);
    // Canteen seller standing behind counter (humanoid with apron & cap/bun)
    const seller = createHumanoid({
      shirtCol: st.sellerCol, pantsCol: 0x3b3838, hairCol: 0x221e20,
      hairStyle: st.id === 'stand0' ? 'short' : 'bun', apronCol: 0xf4efe6,
      capCol: st.id === 'stand0' ? 0x2f5e46 : null, scale: 0.98,
    });
    seller.position.set(-3.7, 0.02, st.z);
    seller.rotation.y = Math.PI / 2;
    g.add(base, glass, trim, hood, seller);
    addHotspot(st.id, g);
  });

  // Rows of Canteen Tables with Bright Red-Orange Stools + SMA Students Eating!
  const tablePositions = [
    [-0.2, 1.6, true], [2.4, 1.6, true],
    [-0.2, -1.2, true], [2.4, -1.2, false],
    [-0.2, -4.0, true], [2.4, -4.0, true],
  ];
  tablePositions.forEach(([tx, tz, hasSt], idx) => {
    const t = makeCanteenTableSet(hasSt, idx);
    t.position.set(tx, 0, tz);
    scene.add(t);
  });

  // Dita standing near a canteen table waving at Iko
  const ditaKantin = createHumanoid({
    shirtCol: 0xf5f7fa, pantsCol: 0x6f7c91, hairCol: 0x3b242b, hairStyle: 'ponytail',
    skirt: true, tieCol: 0x64728a, scale: 0.94,
  });
  ditaKantin.position.set(1.55, 0.02, 2.65);
  ditaKantin.rotation.y = -0.6;
  addHotspot('ditaKantin', ditaKantin);

  // ---------- Canteen Interactions ----------
  let modalLocked = false;
  const finishCanteen = async () => {
    vnBox.hidden = true;
    playSchoolBell();
    await runOsTimeskip({
      time: '15.10',
      text: 'Pelajaran terakhir selesai • Bel pulang berbunyi...',
      theme: 'dawn',
      holdMs: 900,
      onMidpoint: () => {
        const s2 = loadStory();
        s2.school.didBreak2 = true;
        s2.phase = 'PULANG_PACK';
        s2.timeLabel = '15.10';
        saveStory(s2);
        if (body.isConnected) rerender();
      },
    });
  };
  backBtn.onclick = finishCanteen;

  const showVn = (speaker, text, choices = null) => {
    vnName.textContent = speaker;
    vnText.textContent = text;
    vnChoices.innerHTML = '';
    vnBox.hidden = false;
    modalLocked = !!choices?.length;
    if (choices?.length) {
      choices.forEach((c) => {
        const b = document.createElement('button');
        b.className = 'cc-choice';
        b.textContent = c.label;
        b.onclick = (e) => {
          e.stopPropagation();
          modalLocked = false;
          c.onPick();
        };
        vnChoices.appendChild(b);
      });
    }
  };

  const handleClick = (id) => {
    const items = bab2Classroom.break2.canteen.items;
    if (id === 'stall0' || id === 'stall1' || id === 'stall2') {
      const idx = id === 'stall0' ? 0 : id === 'stall1' ? 1 : 2;
      const it = items[idx];
      playClick();
      showVn(LABELS[id], `Penjual: "Mau pesan ${it.label} neng?"`, [
        {
          label: `Beli ${it.label}`,
          onPick: () => {
            playCorrect();
            showVn('Iko', it.reply, [
              { label: 'Balik ke kelas (jam terakhir)', onPick: finishCanteen },
              { label: 'Lihat-lihat kantin dulu', onPick: () => { vnBox.hidden = true; } },
            ]);
          },
        },
        { label: 'Lihat stand lain dulu', onPick: () => { vnBox.hidden = true; } },
      ]);
      return;
    }
    if (id === 'ditaKantin') {
      playClick();
      showVn('Dita', '"Ko, beli es teh atau mie ayam tuh enak banget siang-siang gini! HBD ya sekali lagi!"');
    }
  };

  // ---------- 360° Drag + Raycasting ----------
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hoveredId = null;
  let dragging = false;
  let downPos = null;

  const pickHotspot = (cx, cy) => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    pointer.x = ((cx - r.left) / r.width) * 2 - 1;
    pointer.y = -((cy - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(interactables, false);
    return hits[0]?.object?.userData?.hotspot || null;
  };

  const setHovered = (id) => {
    if (hoveredId === id) return;
    if (hoveredId && hotspotGroups.has(hoveredId)) {
      hotspotGroups.get(hoveredId).traverse((c) => {
        if (c.isMesh && c.material.emissive) c.material.emissive.setHex(c.userData.baseEmissive || 0);
      });
    }
    hoveredId = id;
    if (id && hotspotGroups.has(id)) {
      hotspotGroups.get(id).traverse((c) => {
        if (c.isMesh && c.material.emissive) c.material.emissive.setHex(0x3a2e1f);
      });
      hoverTag.textContent = LABELS[id] || id;
      hoverTag.hidden = false;
      canvas.style.cursor = 'pointer';
    } else {
      hoverTag.hidden = true;
      canvas.style.cursor = dragging ? 'grabbing' : 'grab';
    }
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    downPos = { x: e.clientX, y: e.clientY, yaw, pitch };
    dragging = false;
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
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
        pitch = Math.max(-0.9, Math.min(0.8, downPos.pitch + dy * 0.0045));
        return;
      }
    }
    if (modalLocked) return;
    const id = pickHotspot(e.clientX, e.clientY);
    setHovered(id);
    if (id) {
      const r = wrap.getBoundingClientRect();
      hoverTag.style.left = `${e.clientX - r.left}px`;
      hoverTag.style.top = `${Math.max(28, e.clientY - r.top - 26)}px`;
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!downPos) return;
    const wasDrag = dragging;
    downPos = null;
    dragging = false;
    canvas.style.cursor = hoveredId ? 'pointer' : 'grab';
    if (!wasDrag && !modalLocked) {
      const id = pickHotspot(e.clientX, e.clientY);
      if (id) handleClick(id);
      else vnBox.hidden = true;
    }
  });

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

  const animate = (now) => {
    if (!body.isConnected) {
      ro.disconnect();
      tileTex.dispose();
      clockTex.dispose();
      renderer.dispose();
      return;
    }
    requestAnimationFrame(animate);
    const ditaKantinTarget =
      !vnBox.hidden && vnName.textContent === 'Dita'
        ? Math.atan2(camera.position.x - ditaKantin.position.x, camera.position.z - ditaKantin.position.z)
        : -0.6 + Math.sin(now * 0.002) * 0.1;
    let dkDiff = ditaKantinTarget - ditaKantin.rotation.y;
    while (dkDiff > Math.PI) dkDiff -= Math.PI * 2;
    while (dkDiff < -Math.PI) dkDiff += Math.PI * 2;
    ditaKantin.rotation.y += dkDiff * 0.12;
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
    renderer.render(scene, camera);
  };
  requestAnimationFrame(animate);
}
