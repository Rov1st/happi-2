import * as THREE from 'three';
import { createHumanoid } from './humanoid.js';
import { addWalkHomeCityBackdrop } from './city-backdrop.js';

const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.05, ...opts });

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

function makeGateSignTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#f6f3eb';
  g.fillRect(0, 0, 512, 96);
  g.strokeStyle = '#c9a64b';
  g.lineWidth = 6;
  g.strokeRect(4, 4, 504, 88);
  g.fillStyle = '#1e355e';
  g.font = 'bold 34px sans-serif';
  g.textAlign = 'center';
  g.fillText('SMA NEGERI 1', 256, 56);
  g.fillStyle = '#556070';
  g.font = '15px sans-serif';
  g.fillText('GERBANG UTAMA', 256, 80);
  const tex = new THREE.CanvasTexture(c);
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

function makeSchoolWing(len = 22) {
  const g = new THREE.Group();
  const wallM = mat(0xf4f0e6);
  const roofM = mat(0xc45e43);
  const winM = mat(0x6e9bc2, { roughness: 0.25, metalness: 0.2 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(4.8, 6.8, len), wallM);
  body.position.y = 3.4;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.1, len + 0.8), roofM);
  roof.position.y = 7.35;
  g.add(body, roof);
  for (let z = -len / 2 + 2.2; z <= len / 2 - 2.2; z += 3.2) {
    [1.7, 5.0].forEach((wy) => {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.35, 2.0), winM);
      w.position.set(2.42, wy, z);
      g.add(w);
    });
  }
  return g;
}

function makeResidentialLot({
  lotW = 5.4,
  stories = 2,
  wallTex,
  wallTint = 0xf7f5f0,
  roofCol = 0x4b586e,
  brickCol = 0xc99c7c,
  openGate = false,
  litWindows = false,
  fenceOnly = false,
} = {}) {
  const g = new THREE.Group();
  const h = stories === 2 ? 5.1 : 3.2;
  const houseW = lotW - 0.35;
  const houseD = 4.8;

  if (!fenceOnly) {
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

    const winMat = litWindows
      ? mat(0xfff0b8, { emissive: 0xffd275, emissiveIntensity: 0.82, roughness: 0.3 })
      : mat(0x8ab4cf, { roughness: 0.25, metalness: 0.25 });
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
  }

  const yard = new THREE.Mesh(new THREE.PlaneGeometry(lotW - 0.1, 2.2), mat(0x9ab88a));
  yard.rotation.x = -Math.PI / 2;
  yard.position.set(0, 0.015, 0.1);
  const walkway = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 2.15), mat(0xcfcac2));
  walkway.rotation.x = -Math.PI / 2;
  walkway.position.set(-0.85, 0.025, 0.12);
  g.add(yard, walkway);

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

  const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.72), mat(0xffffff, { map: signTex, roughness: 0.75 }));
  signBoard.position.set(0, 2.48, 1.98);
  g.add(signBoard);

  if (closed) {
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

/**
 * UNIFIED 3D WORLD shared by BOTH Morning School Arrival (SEKOLAH_TIBA / SEKOLAH_GERBANG)
 * AND Afternoon Walk-Home (PULANG_JALAN / PULANG_LANJUT)!
 *
 * Canonical Layout:
 * - Z >= -4.5  : Monumental SMA NEGERI 1 Gate, Pos Satpam + Pak Anto, Courtyard, Flagpole, 3 School Wings, Lobby Entrance
 * - Z = -10.0  : Main Asphalt Street + Zebra Cross + Moving Car
 * - Z <= -14.3 : Tight Neighborhood Houses, Warung Bu Sari, Ruko Strips, Factories, Towers & Dense City Skyline
 */
export function buildUnifiedSchoolAndNeighborhood(
  scene,
  { closedWarung = false, showLobbyBeacon = false, bab4Exterior = false, openBaksoRuko = false } = {},
) {
  const tileTex = makeTileWallTexture();
  const gateSignTex = makeGateSignTexture();
  const warungSignTex = makeWarungSignTexture();

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), mat(0xcad0c8));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.05, -24);
  scene.add(ground);

  // ---------- 1. SEAMLESS CONTINUOUS ASPHALT ROAD NETWORK ----------
  const asphaltMat = new THREE.MeshStandardMaterial({
    color: 0x51555e,
    roughness: 0.9,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const curbMat = mat(0xd2d0ca);
  const lineMat = mat(0xf2f2f2);

  const addAsphalt = (x, z, w, d) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(w, d), asphaltMat);
    r.rotation.x = -Math.PI / 2;
    r.position.set(x, 0.015, z);
    scene.add(r);
  };
  const addCurb = (x, z, w, d) => {
    const c = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, d), curbMat);
    c.position.set(x, 0.035, z);
    scene.add(c);
  };

  addAsphalt(0, -7.25, 5.0, 5.5);
  addAsphalt(4, -10.0, 80.0, 6.8);
  addAsphalt(16, -25.0, 4.4, 30.0);
  addAsphalt(4.05, -38.0, 28.3, 4.0);
  addAsphalt(-8, -48.0, 4.2, 24.0);

  addCurb(-19.2, -5.7, 33.4, 1.8);
  addCurb(23.2, -5.7, 41.4, 1.8);
  addCurb(-11.1, -14.3, 49.8, 1.8);
  addCurb(31.1, -14.3, 25.8, 1.8);

  addCurb(13.66, -25.6, 0.28, 20.8);
  addCurb(18.34, -27.6, 0.28, 24.8);
  addCurb(4.0, -35.86, 19.6, 0.28);
  addCurb(6.1, -40.14, 24.4, 0.28);
  addCurb(-10.24, -49.0, 0.28, 18.0);
  addCurb(-5.76, -49.0, 0.28, 18.0);

  for (let s = 0; s < 7; s++) {
    const zc = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.44), lineMat);
    zc.rotation.x = -Math.PI / 2;
    zc.position.set(0, 0.022, -7.2 - s * 0.88);
    scene.add(zc);
  }

  // ---------- 2. BEAUTIFUL UNIFIED SMA NEGERI 1 CAMPUS (Z >= -4.5) ----------
  const courtyard = new THREE.Mesh(new THREE.PlaneGeometry(36, 28), mat(0xc7c2b9));
  courtyard.rotation.x = -Math.PI / 2;
  courtyard.position.set(0, 0.012, 9.5);
  scene.add(courtyard);

  const walkway = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 15.6), mat(0xdcd6cb));
  walkway.rotation.x = -Math.PI / 2;
  walkway.position.set(0, 0.024, 3.3);
  scene.add(walkway);

  // Flagpole + Merah Putih off to the side of the central walkway
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 8.4, 8), mat(0xf4f4f4));
  flagPole.position.set(5.8, 4.2, 4.3);
  const fRed = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.52, 0.04), mat(0xd93838));
  fRed.position.set(6.48, 7.9, 4.3);
  const fWhite = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.52, 0.04), mat(0xffffff));
  fWhite.position.set(6.48, 7.38, 4.3);
  scene.add(flagPole, fRed, fWhite);

  // Main 2-story SMA building + Left & Right wings enclosing the courtyard
  const mainBuilding = makeSchoolWing(28);
  mainBuilding.rotation.y = Math.PI / 2;
  mainBuilding.position.set(0, 0, 13.5);
  const leftWing = makeSchoolWing(22);
  leftWing.position.set(-16.5, 0, 7.5);
  const rightWing = makeSchoolWing(22);
  rightWing.rotation.y = Math.PI;
  rightWing.position.set(16.5, 0, 7.5);
  scene.add(mainBuilding, leftWing, rightWing);

  // Perimeter walls flanking the gate
  const pLeft = new THREE.Mesh(new THREE.BoxGeometry(24, 2.2, 0.35), mat(0xede8df));
  pLeft.position.set(-16.4, 1.1, -4.5);
  const pRight = pLeft.clone();
  pRight.position.x = 16.4;
  scene.add(pLeft, pRight);

  // Monumental SMA NEGERI 1 Gate (double-sided signboard readable arriving AND leaving!)
  const gateGroup = new THREE.Group();
  const whiteMat = mat(0xf6f3eb);
  const goldMat = mat(0xc9a64b);
  const roofMat = mat(0xc45e43);
  const pilL = new THREE.Mesh(new THREE.BoxGeometry(1.35, 4.4, 1.2), whiteMat);
  pilL.position.set(-4.1, 2.2, -4.5);
  const pilR = pilL.clone();
  pilR.position.x = 4.1;
  const beam = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.45, 1.3), whiteMat);
  beam.position.set(0, 4.75, -4.5);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.14, 1.38), goldMat);
  trim.position.set(0, 4.02, -4.5);
  const gRoof = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.65, 1.8), roofMat);
  gRoof.position.set(0, 5.75, -4.5);
  const signMat = bab4Exterior
    ? mat(0xffffff, { map: gateSignTex, roughness: 0.7 })
    : new THREE.MeshBasicMaterial({ map: gateSignTex });
  const signFront = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.2), signMat);
  signFront.position.set(0, 4.75, -5.17);
  signFront.rotation.y = Math.PI; // Faces street (-Z) for arriving students!
  const signBack = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.2), signMat);
  signBack.position.set(0, 4.75, -3.83); // Faces courtyard (+Z) for leaving students!
  gateGroup.add(pilL, pilR, beam, trim, gRoof, signFront, signBack);
  scene.add(gateGroup);

  // Pos Satpam + Pak Anto (right beside the gate on street-right when arriving / left when exiting!)
  const posSatpamGroup = new THREE.Group();
  const booth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.5, 2.0), mat(0xf2efe6));
  booth.position.set(-5.9, 1.25, -5.1);
  const boothRoof = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.25, 2.4), roofMat);
  boothRoof.position.set(-5.9, 2.6, -5.1);
  const boothWin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.08), mat(0x9ec5e3));
  boothWin.position.set(-5.9, 1.55, -6.12);
  const pakAnto = createHumanoid({
    shirtCol: 0x4b5563, pantsCol: 0x222936, hairCol: 0x222222, hairStyle: 'short',
    tieCol: 0x1e293b, capCol: 0x222936, beltCol: 0x111318, longSleeves: true, scale: 1.0,
  });
  pakAnto.position.set(-4.5, 0.02, -6.25);
  pakAnto.rotation.y = Math.PI - 0.6;
  posSatpamGroup.add(booth, boothRoof, boothWin, pakAnto);
  scene.add(posSatpamGroup);

  // School Lobby Entrance attached flush to the Main Building front facade (Z = +11.0)
  const lorongGroup = new THREE.Group();
  const lobbyCanopy = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.32, 2.6), roofMat);
  lobbyCanopy.position.set(0, 3.25, 9.85);
  const lobbyPilL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.2, 0.32), mat(0xf4f0e6));
  lobbyPilL.position.set(-2.2, 1.6, 8.8);
  const lobbyPilR = lobbyPilL.clone();
  lobbyPilR.position.x = 2.2;
  const lobbySteps = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 2.4), mat(0xd8d2c7));
  lobbySteps.position.set(0, 0.08, 9.8);
  const archFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.75, 0.28), mat(0xeae4d8));
  archFrame.position.set(0, 1.48, 11.02);
  const archDoorL = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.45, 0.16), mat(0x7d5d42));
  archDoorL.position.set(-0.62, 1.34, 10.92);
  const archDoorR = archDoorL.clone();
  archDoorR.position.x = 0.62;
  const doorGlassL = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.15, 0.18), mat(0x9ec5e3));
  doorGlassL.position.set(-0.62, 1.72, 10.92);
  const doorGlassR = doorGlassL.clone();
  doorGlassR.position.x = 0.62;
  const beacon = new THREE.Mesh(
    new THREE.RingGeometry(0.16, 0.24, 20),
    new THREE.MeshBasicMaterial({ color: 0xffd966, side: THREE.DoubleSide }),
  );
  beacon.position.set(0, 1.75, 10.35);
  beacon.visible = showLobbyBeacon;
  lorongGroup.add(
    lobbyCanopy, lobbyPilL, lobbyPilR, lobbySteps,
    archFrame, archDoorL, archDoorR, doorGlassL, doorGlassR, beacon,
  );
  scene.add(lorongGroup);

  // Tiang Listrik di Seberang Jalan (across Main Street on North sidewalk, Z = -14.8)
  const tiangGroup = new THREE.Group();
  const oppPole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 7.6, 10), mat(0x7d8087));
  oppPole.position.set(-2.4, 3.8, -14.8);
  const oppCross = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.12), mat(0x63666e));
  oppCross.position.set(-2.4, 7.1, -14.8);
  const oppBench = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 0.5), mat(0x9e9a92));
  oppBench.position.set(-1.5, 0.22, -15.0);
  tiangGroup.add(oppPole, oppCross, oppBench);
  scene.add(tiangGroup);

  // Moving car on Main Street
  const carGroup = new THREE.Group();
  const carBody = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.72, 1.1), mat(0xd96259));
  carBody.position.y = 0.45;
  const carCab = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.48, 0.98), mat(0xe8f3fa));
  carCab.position.set(-0.08, 0.98, 0);
  carGroup.add(carBody, carCab);
  carGroup.position.set(-20, 0, -11.4);
  if (bab4Exterior) {
    pakAnto.visible = false;
    carGroup.visible = false;
  }
  scene.add(carGroup);

  // ---------- 3. TIGHTLY PACKED NEIGHBORHOOD HOUSES (IDENTICAL IN ARRIVAL & WALK-HOME!) ----------
  const lots = [
    { x: 19.8, z: -18.2, ry: -Math.PI / 2, stories: 2, wallTint: 0xf7f6f2, roofCol: 0x46566e, brickCol: 0xd8d3cb },
    { x: 19.8, z: -23.8, ry: -Math.PI / 2, stories: 2, wallTint: 0xf2ede4, roofCol: 0xa85844, brickCol: 0xc49a7c },
    { x: 19.8, z: -29.4, ry: -Math.PI / 2, stories: 1, wallTint: 0xeef3f7, roofCol: 0x526075, brickCol: 0xcfcac2 },
    { x: 19.8, z: -35.0, ry: -Math.PI / 2, stories: 2, wallTint: 0xf6f3ee, roofCol: 0x4b586e, brickCol: 0xd5d0c8 },

    { x: 12.2, z: -18.8, ry: Math.PI / 2, stories: 2, wallTint: 0xfaf7f2, roofCol: 0xb85e47, brickCol: 0xc99c7c },
    { x: 12.2, z: -24.4, ry: Math.PI / 2, stories: 1, wallTint: 0xf3f0ea, roofCol: 0x4b586e, brickCol: 0xd8d3cb },
    { x: 12.2, z: -30.0, ry: Math.PI / 2, stories: 2, wallTint: 0xf5f2ec, roofCol: 0x526075, brickCol: 0xcfcac2 },

    { x: 9.2,  z: -34.4, ry: Math.PI, stories: 2, wallTint: 0xf6f4ef, roofCol: 0x495a73, brickCol: 0xd5d0c8 },
    { x: 3.6,  z: -34.4, ry: Math.PI, stories: 2, wallTint: 0xf2ebe1, roofCol: 0xb05a46, brickCol: 0xc49576 },
    { x: -2.0, z: -34.4, ry: Math.PI, stories: 1, wallTint: 0xf4f2ed, roofCol: 0x4b586e, brickCol: 0xd8d3cb },

    { x: 12.8, z: -41.6, ry: 0, stories: 2, wallTint: 0xf5f2eb, roofCol: 0xb55d47, brickCol: 0xc99c7c },
    { x: 7.2,  z: -41.6, ry: 0, stories: 1, wallTint: 0xf7f5f0, roofCol: 0x546278, brickCol: 0xd8d3cb },
    { x: 1.6,  z: -41.6, ry: 0, stories: 2, wallTint: 0xeef2f6, roofCol: 0x46566e, brickCol: 0xc99c7c },

    { x: -4.2, z: -44.2, ry: -Math.PI / 2, stories: 2, wallTint: 0xf7f5f0, roofCol: 0x4b586e, brickCol: 0xd8d3cb },
    { x: -4.2, z: -49.8, ry: -Math.PI / 2, stories: 1, wallTint: 0xf3ece2, roofCol: 0xb55d47, brickCol: 0xc49a7c },
    { x: -4.2, z: -55.4, ry: -Math.PI / 2, stories: 2, wallTint: 0xf2f4f7, roofCol: 0x46566e, brickCol: 0xd5d0c8 },

    { x: -11.8, z: -45.6, ry: Math.PI / 2, stories: 2, wallTint: 0xf5f3ee, roofCol: 0x506078, brickCol: 0xd5d0c8, isSouthNeighbor: true },
    { x: -11.8, z: -51.8, ry: Math.PI / 2, stories: 2, wallTint: 0xfaf5f8, roofCol: 0x6e5b8c, brickCol: 0xe2dce8, openGate: true, isIkoHouse: true },
    { x: -11.8, z: -57.4, ry: Math.PI / 2, stories: 1, wallTint: 0xf4eee6, roofCol: 0xb05a46, brickCol: 0xc99c7c, isNorthNeighbor: true },
  ];
  lots.forEach((cfg) => {
    const isIko = !!cfg.isIkoHouse;
    if (bab4Exterior && isIko) return; // Bab 4 builds Iko's full gapless fence + interactive hinged gate directly!
    const zPos = bab4Exterior && cfg.isNorthNeighbor
      ? -63.2
      : bab4Exterior && cfg.isSouthNeighbor
        ? -43.2
        : cfg.z;
    const lot = makeResidentialLot({
      ...cfg,
      wallTex: tileTex,
      openGate: cfg.openGate,
      fenceOnly: false,
      litWindows: bab4Exterior && !isIko,
    });
    lot.position.set(cfg.x, 0, zPos);
    lot.rotation.y = cfg.ry;
    scene.add(lot);
  });

  // Authentic Warung Bu Sari
  const warung = makeWarungKelontong(warungSignTex, closedWarung);
  warung.position.set(-12.4, 0, -38.0);
  warung.rotation.y = Math.PI / 2;
  scene.add(warung);

  // Rumah Ren — di luar neighborhood, sebelah kiri jalan masuk neighborhood, pinggir jalan lurus sekolah!
  const renHouseExt = makeResidentialLot({
    lotW: 5.8,
    stories: 1,
    wallTex: tileTex,
    wallTint: 0xd6d4d0,
    roofCol: 0x383e4e,
    brickCol: 0x6b707d,
    openGate: true,
    litWindows: bab4Exterior,
  });
  renHouseExt.position.set(2.8, 0, -16.6);
  renHouseExt.rotation.y = 0; // Faces South (+Z) onto the straight school road Z = -10.0!
  scene.add(renHouseExt);

  // Utility poles & overhead power lines
  const poleCoords = [
    [13.42, -16.0], [13.42, -26.0], [13.42, -35.6],
    [4.5, -35.6], [-5.55, -35.6], [-5.55, -47.0],
  ];
  const poleMat = mat(0x9e9d99);
  const wireMat = new THREE.LineBasicMaterial({ color: 0x2b2d33 });
  poleCoords.forEach(([px, pz], idx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 5.8, 10), poleMat);
    pole.position.set(px, 2.9, pz);
    const crossArm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.06, 0.06), mat(0x55585e));
    crossArm.position.set(px, 5.35, pz);
    scene.add(pole, crossArm);
    if (idx > 0) {
      const [prevX, prevZ] = poleCoords[idx - 1];
      [-0.25, 0.25].forEach((off) => {
        const p0 = new THREE.Vector3(prevX + off * 0.4, 5.35, prevZ);
        const pMid = new THREE.Vector3((prevX + px) / 2 + off * 0.4, 5.05, (prevZ + pz) / 2);
        const p1 = new THREE.Vector3(px + off * 0.4, 5.35, pz);
        const curve = new THREE.QuadraticBezierCurve3(p0, pMid, p1);
        scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(12)), wireMat));
      });
    }
  });

  // Courtyard & roadside trees
  [[-8.5, 1.0, 1.3], [8.5, 1.0, 1.35], [-8.5, -16.2, 1.2], [6.5, -16.2, 1.15], [23.8, -15.5, 1.25]].forEach(([tx, tz, ts]) => {
    const tr = makeTree(ts);
    tr.position.set(tx, 0, tz);
    scene.add(tr);
  });

  // Dense urban backdrop (ruko, factories, water tower, BTS, outer houses, city towers)
  const disposeCity = addWalkHomeCityBackdrop(scene, {
    excludeBox: bab4Exterior ? { minX: -32.5, maxX: -10.5, minZ: -64.5, maxZ: -47.0 } : null,
    openBaksoRuko,
  });

  return {
    gateGroup,
    posSatpamGroup,
    pakAnto,
    tiangGroup,
    lorongGroup,
    beacon,
    carGroup,
    dispose() {
      tileTex.dispose();
      gateSignTex.dispose();
      warungSignTex.dispose();
      disposeCity();
    },
  };
}
