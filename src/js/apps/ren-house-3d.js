import * as THREE from 'three';
import { createHumanoid } from './humanoid.js';

const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, ...opts });

/**
 * Procedural canvas texture for Ren's photo wall covered in candid/cropped low-poly photos of Iko.
 */
function makePhotoWallTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const g = c.getContext('2d');
  g.fillStyle = '#332f3d';
  g.fillRect(0, 0, 512, 320);

  // Subtle red yarn/string connecting a few candid shots
  g.strokeStyle = 'rgba(205, 76, 98, 0.55)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(76, 82);
  g.lineTo(192, 134);
  g.lineTo(318, 86);
  g.lineTo(426, 152);
  g.moveTo(192, 134);
  g.lineTo(148, 232);
  g.lineTo(342, 224);
  g.stroke();

  const bgs = ['#64708c', '#45516d', '#7b6a88', '#526078', '#5e5673', '#495a6e'];
  const shots = [
    [28, 26, 92, 108, -0.06],
    [136, 44, 102, 114, 0.04],
    [258, 24, 96, 108, -0.03],
    [372, 42, 104, 116, 0.05],
    [54, 168, 98, 112, 0.05],
    [176, 178, 106, 110, -0.04],
    [304, 168, 96, 110, 0.03],
    [412, 182, 78, 98, -0.07],
  ];

  shots.forEach(([x, y, w, h, rot], idx) => {
    g.save();
    g.translate(x + w / 2, y + h / 2);
    g.rotate(rot);
    // Polaroid / printed photo frame
    g.fillStyle = '#f2eef5';
    g.fillRect(-w / 2, -h / 2, w, h);
    g.fillStyle = bgs[idx % bgs.length];
    g.fillRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 24);
    // Low-poly silhouette of Iko from afar (hair + uniform)
    g.fillStyle = '#252130';
    g.beginPath();
    g.arc(0, -10, 12, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#e8ecf2';
    g.fillRect(-13, 3, 26, 26);
    g.fillStyle = '#5c6a84';
    g.fillRect(-12, 24, 24, 14);
    // Tape strip at top
    g.fillStyle = 'rgba(244, 226, 188, 0.78)';
    g.fillRect(-14, -h / 2 - 4, 28, 9);
    g.restore();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural canvas texture for Ren's PC monitor displaying REN_OS with Camera.exe & Chatcat.exe open!
 */
function makeRenOsMonitorTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const g = c.getContext('2d');
  g.fillStyle = '#141122';
  g.fillRect(0, 0, 512, 320);

  // Top bar: REN_OS
  g.fillStyle = '#241e3a';
  g.fillRect(0, 0, 512, 28);
  g.fillStyle = '#ff98be';
  g.font = 'bold 14px monospace';
  g.fillText('REN_OS v2.4  •  TUNNEL ACTIVE', 12, 19);
  g.fillStyle = '#9ea8c6';
  g.fillText('TARGET: HP_IKO', 376, 19);

  // Left window: Camera.exe
  g.fillStyle = '#1c182f';
  g.fillRect(14, 42, 248, 222);
  g.fillStyle = '#332852';
  g.fillRect(14, 42, 248, 22);
  g.fillStyle = '#f5e4ff';
  g.font = 'bold 12px monospace';
  g.fillText('Camera.exe — CAM_01', 22, 57);
  g.fillStyle = '#25203a';
  g.fillRect(22, 72, 232, 182);
  g.fillStyle = '#5d4776';
  g.fillRect(46, 158, 92, 48);
  g.fillStyle = '#e5b8dc';
  g.fillRect(54, 152, 76, 20);
  g.fillStyle = '#ff4b66';
  g.beginPath();
  g.arc(36, 88, 5, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ffffff';
  g.font = '11px monospace';
  g.fillText('REC • LIVE FEED', 48, 92);

  // Right window: Chatcat.exe
  g.fillStyle = '#1b1d2e';
  g.fillRect(274, 42, 224, 222);
  g.fillStyle = '#352e54';
  g.fillRect(274, 42, 224, 22);
  g.fillStyle = '#ffd0e6';
  g.font = 'bold 12px monospace';
  g.fillText('Chatcat.exe — Iko', 284, 57);
  g.fillStyle = '#2d324d';
  g.fillRect(286, 80, 156, 28);
  g.fillStyle = '#e9edf8';
  g.font = '11px monospace';
  g.fillText('ko, kamu gapapa?', 294, 98);
  g.fillStyle = '#5a3a66';
  g.fillRect(326, 118, 160, 28);
  g.fillText('ren aku boleh nginep?', 334, 136);
  g.fillStyle = '#2d324d';
  g.fillRect(286, 156, 128, 28);
  g.fillText('boleh. ayo.', 294, 174);

  // Taskbar
  g.fillStyle = '#1d1930';
  g.fillRect(0, 290, 512, 30);
  g.fillStyle = '#b4b8d8';
  g.font = '11px monospace';
  g.fillText('[REN_OS]  Camera.exe   Chatcat.exe   Folder: Iko (2,418)', 14, 309);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural canvas texture for Iko's unreachable phone screen in Ending 3 DIKURUNG.
 */
function makeLockedPhoneTexture() {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#171525';
  g.fillRect(0, 0, 160, 256);
  g.fillStyle = '#2e2545';
  g.fillRect(0, 0, 160, 32);
  g.fillStyle = '#ffd2e6';
  g.font = 'bold 12px monospace';
  g.fillText('Chatcat • Ren', 12, 21);
  const msgs = ['jangan takut', 'aku di sini', 'kamu aman sekarang'];
  msgs.forEach((m, i) => {
    g.fillStyle = '#332e4f';
    g.fillRect(10, 50 + i * 48, 138, 34);
    g.fillStyle = '#f5f2ff';
    g.font = '11px sans-serif';
    g.fillText(m, 16, 71 + i * 48);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds 3D Low-Poly Rumah Ren (Bagian 9.2–9.3):
 * - Ruang Tamu:  X: -3.2..+3.2, Z:  0.0..+4.2  (front door at Z = 4.2, window at X = 3.2)
 * - Dapur:       X: -3.2..+0.4, Z: -3.0.. 0.0
 * - Kamar Tamu:  X: +0.4..+3.6, Z: -3.2.. 0.0  (open doorway at Z = 0.0, X: 1.4..2.4)
 * - Kamar Ren:   X: -3.6..+0.4, Z: -6.8..-3.0  (doorway at Z = -3.0, X: -0.95..0.05)
 */
export function buildRenHouse3D(scene) {
  const H = 2.95;
  const WALL_T = 0.14;
  const colliders = [];
  const wallMeshes = [];
  const interactables = [];
  const disposables = [];

  const addCollider = (minX, maxX, minZ, maxZ, id = null, isWall = false) => {
    const c = { minX, maxX, minZ, maxZ, id, isWall, active: true };
    colliders.push(c);
    return c;
  };
  const addBoxCol = (cx, cz, w, d, id = null, isWall = false) =>
    addCollider(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, id, isWall);

  const registerInteractable = (id, obj) => {
    obj.traverse((ch) => {
      if (ch.isMesh) {
        ch.userData.interactId = id;
        interactables.push(ch);
      }
    });
    return obj;
  };

  // Room lights
  const roomLights = [];
  const addLight = (x, y, z, color, intensity, dist) => {
    const l = new THREE.PointLight(color, intensity, dist, 1.5);
    l.position.set(x, y, z);
    l.userData.baseIntensity = intensity;
    scene.add(l);
    roomLights.push(l);
    return l;
  };
  const livingLight = addLight(0.0, 2.65, 2.2, 0xffe6cc, 1.15, 10.0);
  const kitchenLight = addLight(-1.5, 2.65, -1.5, 0xfff0dc, 0.95, 7.5);
  const guestLight = addLight(2.0, 2.65, -1.6, 0xffe4d6, 0.9, 7.5);
  const renRoomLight = addLight(-1.6, 2.6, -4.9, 0x9aa8e8, 0.72, 8.2);
  const monitorGlow = new THREE.PointLight(0x887cff, 0.85, 4.2, 1.6);
  monitorGlow.position.set(-2.95, 1.35, -4.75);
  scene.add(monitorGlow);

  // Materials (muted cool-gray/slate palette contrasting Iko's warm lavender house)
  const mWallLiving = mat(0xc2beb8);
  const mWallKitchen = mat(0xc8c5bc);
  const mWallGuest = mat(0xb8bcc4);
  const mWallRen = mat(0x3a3b4c);
  const mCeil = mat(0x454452);
  const mCeilRen = mat(0x282936);
  const mFloorTile = mat(0x87868a);
  const mFloorWood = mat(0x423b45);
  const mWoodDark = mat(0x3a323e);
  const mWoodMid = mat(0x63554b);

  const addFloorCeil = (minX, maxX, minZ, maxZ, floorMat, ceilMat = mCeil) => {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floorMat);
    fl.rotation.x = -Math.PI / 2;
    fl.position.set(cx, 0, cz);
    const ce = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ceilMat);
    ce.rotation.x = Math.PI / 2;
    ce.position.set(cx, H, cz);
    scene.add(fl, ce);
  };

  const addWall = (x1, z1, x2, z2, wallMat, { y0 = 0, y1 = H, collide = true } = {}) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.001) return null;
    const isX = Math.abs(dx) >= Math.abs(dz);
    const w = isX ? len : WALL_T;
    const d = isX ? WALL_T : len;
    const h = y1 - y0;
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    mesh.position.set(cx, y0 + h / 2, cz);
    scene.add(mesh);
    wallMeshes.push(mesh);
    if (collide) addBoxCol(cx, cz, w, d, null, true);
    return mesh;
  };

  // Floors & ceilings
  addFloorCeil(-3.2, 3.2, 0.0, 4.2, mFloorTile);           // Ruang Tamu
  addFloorCeil(-3.2, 0.4, -3.0, 0.0, mFloorTile);          // Dapur
  addFloorCeil(0.4, 3.6, -3.2, 0.0, mFloorWood);           // Kamar Tamu
  addFloorCeil(-3.6, 0.4, -6.8, -3.0, mFloorWood, mCeilRen); // Kamar Ren

  // --- Ruang Tamu Walls ---
  addWall(-3.2, 0.0, -3.2, 4.2, mWallLiving);
  // South wall w/ Front Door (X: -0.5..0.5)
  addWall(-3.2, 4.2, -0.5, 4.2, mWallLiving);
  addWall(0.5, 4.2, 3.2, 4.2, mWallLiving);
  addWall(-0.5, 4.2, 0.5, 4.2, mWallLiving, { y0: 2.2, y1: H, collide: false });
  // East wall w/ Window (Z: 1.5..2.9, Y: 1.0..2.2)
  addWall(3.2, 0.0, 3.2, 1.5, mWallLiving);
  addWall(3.2, 2.9, 3.2, 4.2, mWallLiving);
  addWall(3.2, 1.5, 3.2, 2.9, mWallLiving, { y0: 0, y1: 1.0, collide: true });
  addWall(3.2, 1.5, 3.2, 2.9, mWallLiving, { y0: 2.2, y1: H, collide: false });

  // --- Partition between Living & Kamar Tamu (Z = 0.0, doorway X: 1.4..2.4) ---
  addWall(0.4, 0.0, 1.4, 0.0, mWallLiving);
  addWall(2.4, 0.0, 3.6, 0.0, mWallLiving);
  addWall(1.4, 0.0, 2.4, 0.0, mWallLiving, { y0: 2.2, y1: H, collide: false });

  // --- Dapur & Kamar Tamu Walls ---
  addWall(-3.2, -3.0, -3.2, 0.0, mWallKitchen);
  addWall(0.4, -3.2, 0.4, 0.0, mWallGuest);
  addWall(0.4, -3.2, 3.6, -3.2, mWallGuest);
  addWall(3.6, -3.2, 3.6, 0.0, mWallGuest);

  // --- Partition between Dapur & Kamar Ren (Z = -3.0, doorway X: -0.95..0.05) ---
  addWall(-3.6, -3.0, -0.95, -3.0, mWallRen);
  addWall(0.05, -3.0, 0.4, -3.0, mWallRen);
  addWall(-0.95, -3.0, 0.05, -3.0, mWallRen, { y0: 2.2, y1: H, collide: false });

  // --- Kamar Ren Outer Walls (X: -3.6..0.4, Z: -6.8..-3.0) ---
  addWall(-3.6, -6.8, 0.4, -6.8, mWallRen);
  addWall(-3.6, -6.8, -3.6, -3.0, mWallRen);
  addWall(0.4, -6.8, 0.4, -3.0, mWallRen);

  // ---------- FRONT DOOR (Ruang Tamu South, X: -0.5..0.5, Z = 4.2) ----------
  const frontDoorGroup = new THREE.Group();
  const fdPanel = new THREE.Mesh(new THREE.BoxGeometry(0.98, 2.18, 0.07), mWoodMid);
  fdPanel.position.set(0, 1.09, 0);
  const fdKnob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), mat(0xd8d6d0, { metalness: 0.5 }));
  fdKnob.position.set(0.36, 1.02, -0.05);
  frontDoorGroup.add(fdPanel, fdKnob);
  frontDoorGroup.position.set(0, 0, 4.18);
  scene.add(frontDoorGroup);
  addBoxCol(0, 4.18, 1.05, 0.2, 'ren_front_door', true);

  // Living Room Window + New Latch (X = 3.16, Z = 2.2)
  const livingWindowGroup = new THREE.Group();
  const lwFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.24, 1.44), mWoodDark);
  const lwGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.32, 1.12),
    mat(0x526b88, { transparent: true, opacity: 0.24, side: THREE.DoubleSide }),
  );
  lwGlass.rotation.y = Math.PI / 2;
  const lwLatch = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.06), mat(0xdce2ea, { metalness: 0.85, roughness: 0.2 }));
  lwLatch.position.set(-0.07, -0.1, 0.1);
  livingWindowGroup.add(lwFrame, lwGlass, lwLatch);
  livingWindowGroup.position.set(3.16, 1.6, 2.2);
  scene.add(livingWindowGroup);

  // ---------- RUANG TAMU FURNITURE ----------
  const sofaGroup = new THREE.Group();
  const sfSeat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.42, 0.82), mat(0x4b5364));
  sfSeat.position.y = 0.24;
  const sfBack = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.56, 0.2), mat(0x3f4656));
  sfBack.position.set(0, 0.62, -0.32);
  sofaGroup.add(sfSeat, sfBack);
  sofaGroup.position.set(-1.65, 0, 1.9);
  sofaGroup.rotation.y = Math.PI / 2;
  scene.add(sofaGroup);
  addBoxCol(-1.65, 1.9, 0.9, 1.96);

  const coffeeTable = new THREE.Group();
  const ctTop = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.06, 1.1), mWoodMid);
  ctTop.position.y = 0.44;
  const ctBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.42, 0.96), mWoodDark);
  ctBase.position.y = 0.21;
  const ctHit = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.55, 1.2), mat(0xffffff, { transparent: true, opacity: 0.01 }));
  ctHit.position.y = 0.42;
  coffeeTable.add(ctTop, ctBase, ctHit);
  coffeeTable.position.set(-0.35, 0, 1.9);
  scene.add(coffeeTable);
  addBoxCol(-0.35, 1.9, 0.72, 1.15);

  // ---------- DAPUR FURNITURE ----------
  const kitchenGroup = new THREE.Group();
  const kcBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.86, 2.2), mat(0x8a8278));
  kcBody.position.set(-2.78, 0.43, -1.5);
  const mug1 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.11, 10), mat(0xf4e8ec));
  mug1.position.set(-2.65, 0.92, -1.25);
  const mug2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.11, 10), mat(0xcfd8ea));
  mug2.position.set(-2.65, 0.92, -1.55);
  kitchenGroup.add(kcBody, mug1, mug2);
  scene.add(kitchenGroup);
  addBoxCol(-2.78, -1.5, 0.76, 2.25);

  // ---------- KAMAR TAMU FURNITURE (Guest Bed) ----------
  const guestBedGroup = new THREE.Group();
  const gbFrame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.38, 2.05), mWoodMid);
  gbFrame.position.set(2.55, 0.19, -1.9);
  const gbMat = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.2, 1.96), mat(0xedf0f6));
  gbMat.position.set(2.55, 0.46, -1.9);
  const gbBlanket = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.22, 1.32), mat(0x9fb0c8));
  gbBlanket.position.set(2.55, 0.47, -1.62);
  const gbPillow = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.34), mat(0xf7f8fc));
  gbPillow.position.set(2.55, 0.62, -2.62);
  guestBedGroup.add(gbFrame, gbMat, gbBlanket, gbPillow);
  scene.add(guestBedGroup);
  addBoxCol(2.55, -1.9, 1.56, 2.12);

  // ---------- HINGED DOOR TO KAMAR TAMU (Z = 0.0, X: 1.4..2.4 — openable & closable with E!) ----------
  const guestDoorPivot = new THREE.Group();
  guestDoorPivot.position.set(1.42, 0, 0.0);
  const gdPanel = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.16, 0.06), mWoodMid);
  gdPanel.position.set(0.48, 1.08, 0);
  const gdKnobOut = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), mat(0xd8d8e0, { metalness: 0.5 }));
  gdKnobOut.position.set(0.84, 1.02, 0.05);
  const gdKnobIn = gdKnobOut.clone();
  gdKnobIn.position.z = -0.05;
  guestDoorPivot.add(gdPanel, gdKnobOut, gdKnobIn);
  scene.add(guestDoorPivot);
  const guestDoorCol = addBoxCol(1.9, 0.0, 0.98, 0.18, 'guest_door');
  const guestDoorState = {
    pivot: guestDoorPivot,
    collider: guestDoorCol,
    open: false,
    angle: 0,
    openAngle: Math.PI * 0.48, // Swings cleanly into Kamar Tamu (-Z)
  };

  // ---------- HINGED DOOR TO KAMAR REN (Z = -3.0, X: -0.95..0.05) ----------
  const renDoorPivot = new THREE.Group();
  renDoorPivot.position.set(-0.95, 0, -3.0);
  const rdPanel = new THREE.Mesh(new THREE.BoxGeometry(0.98, 2.16, 0.06), mat(0x2c2b38));
  rdPanel.position.set(0.49, 1.08, 0);
  const rdKnob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), mat(0xd8d8e0, { metalness: 0.5 }));
  rdKnob.position.set(0.84, 1.02, 0.05);
  const rdKnobIn = rdKnob.clone();
  rdKnobIn.position.z = -0.05;
  renDoorPivot.add(rdPanel, rdKnob, rdKnobIn);
  scene.add(renDoorPivot);
  const renDoorCol = addBoxCol(-0.46, -3.0, 1.0, 0.18, 'ren_door');

  // ---------- KAMAR REN: 6 INTERACTIVE OBSESSION OBJECTS (Bagian 9.3) ----------

  // 1. Dinding Foto (`ren_dinding_foto`) on North Wall (X = -1.6, Y = 1.62, Z = -6.71)
  const photoWallTex = makePhotoWallTexture();
  disposables.push(photoWallTex);
  const photoWallGroup = new THREE.Group();
  const pwBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(2.35, 1.48),
    mat(0xffffff, { map: photoWallTex, roughness: 0.7 }),
  );
  const pwFrame = new THREE.Mesh(new THREE.BoxGeometry(2.44, 1.56, 0.04), mWoodDark);
  pwFrame.position.z = -0.025;
  photoWallGroup.add(pwFrame, pwBoard);
  photoWallGroup.position.set(-1.6, 1.66, -6.69);
  scene.add(photoWallGroup);

  // Desk along West wall of Kamar Ren (X = -3.12, Z = -4.9)
  const renDesk = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.07, 1.85), mWoodDark);
  renDesk.position.set(-3.12, 0.78, -4.9);
  const rdLeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.76, 0.08), mat(0x27232f));
  rdLeg1.position.set(-3.12, 0.38, -5.74);
  const rdLeg2 = rdLeg1.clone();
  rdLeg2.position.z = -4.06;
  scene.add(renDesk, rdLeg1, rdLeg2);
  addBoxCol(-3.12, -4.9, 0.84, 1.9);

  // 2. Buku Catatan Jadwal Iko (`ren_buku_catatan`) on Desk
  const notebookGroup = new THREE.Group();
  const nbCover = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.025, 0.34), mat(0x222638));
  const nbPage = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.31), mat(0xf4efe2));
  nbPage.position.y = 0.008;
  const nbHit = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.42), mat(0xffffff, { transparent: true, opacity: 0.01 }));
  nbHit.position.y = 0.06;
  notebookGroup.add(nbCover, nbPage, nbHit);
  notebookGroup.position.set(-3.04, 0.825, -4.32);
  notebookGroup.rotation.y = 0.22;
  scene.add(notebookGroup);

  // 3. Monitor PC `REN_OS` (`ren_monitor`) on Desk
  const monTex = makeRenOsMonitorTexture();
  disposables.push(monTex);
  const monitorGroup = new THREE.Group();
  const monStand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.18), mat(0x22242c));
  monStand.position.set(-0.08, 0.08, 0);
  const monBezel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.46, 0.72), mat(0x1e2028));
  monBezel.position.set(-0.06, 0.38, 0);
  const monScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.66, 0.4),
    new THREE.MeshBasicMaterial({ map: monTex }),
  );
  monScreen.rotation.y = Math.PI / 2;
  monScreen.position.set(-0.032, 0.38, 0);
  monitorGroup.add(monStand, monBezel, monScreen);
  monitorGroup.position.set(-3.18, 0.815, -5.08);
  scene.add(monitorGroup);

  // 4. Laci Meja (`ren_laci`) — slightly ajar drawer with printouts & note
  const laciGroup = new THREE.Group();
  const lcBox = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.56, 0.48), mat(0x302b38));
  lcBox.position.set(0, 0.28, 0);
  const lcOpen = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.42), mat(0x3e3748));
  lcOpen.position.set(0.24, 0.42, 0);
  const lcPaper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.28), mat(0xf6f2e8));
  lcPaper.position.set(0.26, 0.48, 0);
  const lcNote = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.024, 0.09), mat(0xffe79b));
  lcNote.position.set(0.28, 0.495, 0.08);
  laciGroup.add(lcBox, lcOpen, lcPaper, lcNote);
  laciGroup.position.set(-3.04, 0, -5.92);
  scene.add(laciGroup);

  // Ren's Bed (East side of Kamar Ren) + 5. Handphone Ren (`ren_hp`) on bed
  const renBed = new THREE.Group();
  const rbFrame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.38, 2.05), mat(0x2a2936));
  rbFrame.position.set(-0.4, 0.19, -5.4);
  const rbMat = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.2, 1.96), mat(0x474a5c));
  rbMat.position.set(-0.4, 0.46, -5.4);
  const rbPil = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.34), mat(0x64687d));
  rbPil.position.set(-0.4, 0.62, -6.12);
  renBed.add(rbFrame, rbMat, rbPil);
  scene.add(renBed);
  addBoxCol(-0.4, -5.4, 1.5, 2.12);

  const renPhoneGroup = new THREE.Group();
  const rpBody = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.015, 0.16), mat(0x161820));
  const rpScr = new THREE.Mesh(
    new THREE.PlaneGeometry(0.075, 0.135),
    mat(0x8a7ee6, { emissive: 0x7a6ee0, emissiveIntensity: 0.75 }),
  );
  rpScr.rotation.x = -Math.PI / 2;
  rpScr.position.y = 0.009;
  const rpHit = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.32), mat(0xffffff, { transparent: true, opacity: 0.01 }));
  rpHit.position.y = 0.07;
  renPhoneGroup.add(rpBody, rpScr, rpHit);
  renPhoneGroup.position.set(-0.78, 0.57, -4.95);
  renPhoneGroup.rotation.y = 0.3;
  scene.add(renPhoneGroup);

  // Ending 3 DIKURUNG extras (hidden by default): Boarded window planks on East wall + unreachable phone on floor!
  const boardedPlanksGroup = new THREE.Group();
  const plankMat = mat(0x9b7047, { roughness: 0.92 });
  const bpWin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.15, 1.35), mat(0x2b2d3a));
  const bp1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 1.46), plankMat);
  bp1.position.set(-0.05, 0.14, 0);
  bp1.rotation.x = 0.25;
  const bp2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 1.46), plankMat);
  bp2.position.set(-0.05, -0.14, 0);
  bp2.rotation.x = -0.22;
  boardedPlanksGroup.add(bpWin, bp1, bp2);
  boardedPlanksGroup.position.set(0.32, 1.6, -4.8);
  boardedPlanksGroup.visible = false;
  scene.add(boardedPlanksGroup);

  const lockedPhoneTex = makeLockedPhoneTexture();
  disposables.push(lockedPhoneTex);
  const floorPhoneGroup = new THREE.Group();
  const fpBody = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 0.19), mat(0x181920));
  const fpScr = new THREE.Mesh(
    new THREE.PlaneGeometry(0.095, 0.165),
    new THREE.MeshBasicMaterial({ map: lockedPhoneTex }),
  );
  fpScr.rotation.x = -Math.PI / 2;
  fpScr.position.y = 0.011;
  const fpLight = new THREE.PointLight(0xb8a8ff, 0.55, 2.2, 1.8);
  fpLight.position.y = 0.22;
  const fpHit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.36), mat(0xffffff, { transparent: true, opacity: 0.01 }));
  fpHit.position.y = 0.08;
  floorPhoneGroup.add(fpBody, fpScr, fpLight, fpHit);
  floorPhoneGroup.position.set(-1.35, 0.01, -3.55);
  floorPhoneGroup.rotation.y = 0.35;
  floorPhoneGroup.visible = false;
  scene.add(floorPhoneGroup);

  return {
    colliders,
    wallMeshes,
    interactables,
    roomLights,
    livingLight,
    kitchenLight,
    guestLight,
    renRoomLight,
    monitorGlow,
    frontDoorGroup,
    livingWindowGroup,
    sofaGroup,
    coffeeTable,
    kitchenGroup,
    guestBedGroup,
    guestDoorPivot,
    guestDoorCol,
    guestDoorState,
    renDoorPivot,
    renDoorCol,
    photoWallGroup,
    notebookGroup,
    monitorGroup,
    laciGroup,
    renPhoneGroup,
    boardedPlanksGroup,
    floorPhoneGroup,
    registerInteractable,
    setGuestDoorOpen(open, instant = false) {
      guestDoorState.open = !!open;
      guestDoorCol.active = !open;
      if (instant) {
        guestDoorState.angle = open ? guestDoorState.openAngle : 0;
        guestDoorPivot.rotation.y = guestDoorState.angle;
      }
    },
    updateDoors(dt) {
      const target = guestDoorState.open ? guestDoorState.openAngle : 0;
      guestDoorState.angle = THREE.MathUtils.lerp(guestDoorState.angle, target, Math.min(1, dt * 6.5));
      guestDoorPivot.rotation.y = guestDoorState.angle;
    },
    setRenDoorOpen(open) {
      renDoorPivot.rotation.y = open ? -Math.PI * 0.52 : 0;
      renDoorCol.active = !open;
    },
    dispose() {
      disposables.forEach((d) => d.dispose?.());
    },
  };
}

/**
 * Reusable 3D Low-Poly Warung Bakso Dekat Sekolah + Mang Bakso NPC
 * (Used in Ending 3 Saturday lunch AND Ending 5 Chase finish!).
 */
export function buildWarungBakso3D(scene, { daytime = true } = {}) {
  scene.background = new THREE.Color(daytime ? 0x9fc4e8 : 0x0d1020);
  scene.fog = new THREE.FogExp2(daytime ? 0x9fc4e8 : 0x0d1020, daytime ? 0.018 : 0.032);

  const amb = new THREE.AmbientLight(daytime ? 0xfff4e6 : 0x9aa4cc, daytime ? 1.15 : 0.45);
  scene.add(amb);
  if (daytime) {
    const sun = new THREE.DirectionalLight(0xfff1d6, 1.35);
    sun.position.set(8, 14, 6);
    scene.add(sun);
  }
  const tentLamp = new THREE.PointLight(0xffd27a, daytime ? 0.55 : 2.2, 12, 1.3);
  tentLamp.position.set(0, 2.5, -1.2);
  scene.add(tentLamp);

  // Street + sidewalk + school fence backdrop
  const road = new THREE.Mesh(new THREE.PlaneGeometry(36, 16), mat(0x464a54, { roughness: 0.95 }));
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, 5.5);
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(36, 9), mat(0x9a968e));
  walk.rotation.x = -Math.PI / 2;
  walk.position.set(0, 0.02, -3.5);
  const schoolWall = new THREE.Mesh(new THREE.BoxGeometry(28, 2.2, 0.25), mat(0xd4ccb8));
  schoolWall.position.set(0, 1.1, -6.4);
  const schoolBldg = new THREE.Mesh(new THREE.BoxGeometry(16, 6.2, 4.5), mat(0xc4bba8));
  schoolBldg.position.set(-2.5, 3.1, -10.5);
  scene.add(road, walk, schoolWall, schoolBldg);

  // Yellow-orange street tent (tenda warung bakso)
  const tentRoof = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, 3.8), mat(0xe6a139));
  tentRoof.position.set(0, 2.85, -1.6);
  tentRoof.rotation.x = 0.08;
  scene.add(tentRoof);
  [[-2.6, -3.3], [2.6, -3.3], [-2.6, 0.1], [2.6, 0.1]].forEach(([px, pz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.85, 8), mat(0x6b6f7a));
    pole.position.set(px, 1.42, pz);
    scene.add(pole);
  });

  // Gerobak Bakso (classic wooden cart + glass display + stainless soup pot + wheels)
  const cart = new THREE.Group();
  const cBody = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.05, 0.78), mat(0x7d4c2c));
  cBody.position.y = 0.76;
  const cGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.62, 0.72),
    mat(0xdceeff, { transparent: true, opacity: 0.38, roughness: 0.15 }),
  );
  cGlass.position.set(-0.4, 1.58, 0);
  const cPot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.34, 14), mat(0xcad2da, { metalness: 0.7, roughness: 0.25 }));
  cPot.position.set(0.45, 1.4, 0);
  const cSign = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.24, 0.05), mat(0xc83c34));
  cSign.position.set(0, 1.98, 0.36);
  [-0.78, 0.78].forEach((wx) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 12), mat(0x282a30));
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.26, 0.42);
    cart.add(wheel);
  });
  cart.add(cBody, cGlass, cPot, cSign);
  cart.position.set(-1.15, 0, -2.5);
  scene.add(cart);

  // Rising low-poly soup steam puffs!
  const steamPuffs = [];
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.11 + i * 0.015, 0),
      mat(0xf5f8ff, { transparent: true, opacity: 0.36 }),
    );
    puff.position.set(-0.7 + (i % 2) * 0.08, 1.65 + i * 0.28, -2.5);
    puff.userData.phase = i * 1.4;
    scene.add(puff);
    steamPuffs.push(puff);
  }

  // Mang Bakso NPC behind the cart
  const mangBakso = createHumanoid({
    shirtCol: 0x4b6a58,
    pantsCol: 0x343844,
    apronCol: 0xd9c7a8,
    capCol: 0x3c4352,
    hairStyle: 'short',
    scale: 1.0,
  });
  mangBakso.position.set(-1.15, 0.02, -3.28);
  mangBakso.rotation.y = 0.12;
  scene.add(mangBakso);

  // Wooden dining table + 2 benches + 2 bowls of bakso + 2 warm tea glasses
  const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 0.85), mat(0x7c5838));
  tbl.position.set(1.15, 0.78, -1.45);
  const tblLeg = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.74, 0.6), mat(0x5e4128));
  tblLeg.position.set(1.15, 0.37, -1.45);
  const benchA = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.44, 0.34), mat(0x6d4c30));
  benchA.position.set(1.15, 0.22, -2.18);
  const benchB = benchA.clone();
  benchB.position.z = -0.72;
  scene.add(tbl, tblLeg, benchA, benchB);

  // 2 Bakso bowls + warm tea glasses
  [0.75, 1.52].forEach((bx) => {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.09, 12), mat(0xf2f4f8));
    bowl.position.set(bx, 0.86, -1.52);
    const broth = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 12), mat(0xcfa56b));
    broth.position.set(bx, 0.9, -1.52);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.12, 10), mat(0xb8763b, { transparent: true, opacity: 0.75 }));
    glass.position.set(bx + 0.18, 0.88, -1.32);
    scene.add(bowl, broth, glass);
  });

  // Streetlamp pole (used for Ren silhouette in Ending 5 too!)
  const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.6, 8), mat(0x3a3f4c));
  lampPole.position.set(4.8, 2.3, 1.6);
  const lampHead = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.14, 0.24),
    mat(0xfff0c2, { emissive: 0xffd57a, emissiveIntensity: daytime ? 0.1 : 0.9 }),
  );
  lampHead.position.set(4.55, 4.55, 1.6);
  scene.add(lampPole, lampHead);

  return {
    mangBakso,
    steamPuffs,
    updateSteam(nowSec) {
      steamPuffs.forEach((p) => {
        const t = (nowSec * 0.55 + p.userData.phase) % 1;
        p.position.y = 1.62 + t * 0.95;
        p.scale.setScalar(0.75 + t * 0.65);
        p.material.opacity = Math.sin(t * Math.PI) * 0.36;
      });
    },
  };
}
