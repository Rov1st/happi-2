import * as THREE from 'three';
import { createHumanoid } from './humanoid.js';

const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.06, ...opts });

function makeWindowGridTexture(wallHex = '#e6eaf0', winHex = '#5f87ad', litHex = '#fff0b8') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = wallHex;
  g.fillRect(0, 0, 128, 256);
  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 5; col++) {
      const lit = ((row * 7 + col * 13) % 9) === 0;
      g.fillStyle = lit ? litHex : winHex;
      g.fillRect(10 + col * 23, 10 + row * 20, 14, 11);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeShopSignTexture(label, bgHex, fgHex = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = bgHex;
  g.fillRect(0, 0, 256, 64);
  g.strokeStyle = 'rgba(255,255,255,0.65)';
  g.lineWidth = 4;
  g.strokeRect(4, 4, 248, 56);
  g.fillStyle = fgHex;
  g.font = 'bold 26px sans-serif';
  g.textAlign = 'center';
  g.fillText(label, 128, 41);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 2-story Indonesian Ruko / Toko strip
function makeRukoStrip(specs) {
  const g = new THREE.Group();
  const unitW = 4.2;
  const totalW = specs.length * unitW;
  specs.forEach((sp, i) => {
    const ux = -totalW / 2 + unitW / 2 + i * unitW;
    if (sp.openInterior) {
      // Open ground floor Ruko (e.g., Ruko Bakso Mie buka malam hari!): recessed lit shop room + counter + Mang Bakso!
      const upperBody = new THREE.Mesh(new THREE.BoxGeometry(unitW - 0.08, 3.65, 5.2), mat(sp.wall));
      upperBody.position.set(ux, 4.38, 0);
      const backW = new THREE.Mesh(new THREE.BoxGeometry(unitW - 0.08, 2.55, 0.2), mat(0xf6eedf));
      backW.position.set(ux, 1.28, -2.5);
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.55, 5.2), mat(0xefe6d5));
      sideL.position.set(ux - (unitW - 0.16) / 2, 1.28, 0);
      const sideR = sideL.clone();
      sideR.position.x = ux + (unitW - 0.16) / 2;
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(unitW - 0.2, 5.1), mat(0xcfc8bc));
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(ux, 0.03, 0);
      const counter = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.96, 0.72), mat(0x7c4c2b));
      counter.position.set(ux - 0.75, 0.48, 1.35);
      const glassCase = new THREE.Mesh(
        new THREE.BoxGeometry(0.88, 0.56, 0.62),
        mat(0xdff2ff, { transparent: true, opacity: 0.42, roughness: 0.14 }),
      );
      glassCase.position.set(ux - 1.05, 1.24, 1.35);
      const soupPot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.22, 0.34, 14),
        mat(0xcfd6de, { metalness: 0.72, roughness: 0.25 }),
      );
      soupPot.position.set(ux - 0.28, 1.12, 1.35);
      // Warm dining table & chairs inside the open ruko
      const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.07, 0.76), mat(0x785436));
      tbl.position.set(ux + 0.95, 0.76, 0.35);
      const tblLeg = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.48), mat(0x5a3e27));
      tblLeg.position.set(ux + 0.95, 0.36, 0.35);
      const teaGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.038, 0.13, 10),
        mat(0xc8823c, { transparent: true, opacity: 0.8 }),
      );
      teaGlass.position.set(ux + 0.95, 0.86, 0.35);
      const mangBakso = createHumanoid({
        shirtCol: 0x4b6a58,
        pantsCol: 0x343844,
        apronCol: 0xd9c7a8,
        capCol: 0x3c4352,
        hairStyle: 'short',
        scale: 1.0,
      });
      mangBakso.position.set(ux - 0.75, 0.04, 0.48);
      mangBakso.rotation.y = 0.1;
      const rukoLamp = new THREE.PointLight(0xffd27a, 3.4, 16, 1.2);
      rukoLamp.position.set(ux, 2.35, 1.45);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 8),
        mat(0xfff4c8, { emissive: 0xffd275, emissiveIntensity: 1.0 }),
      );
      bulb.position.set(ux, 2.42, 1.45);
      g.add(upperBody, backW, sideL, sideR, floor, counter, glassCase, soupPot, tbl, tblLeg, teaGlass, mangBakso, rukoLamp, bulb);
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(unitW - 0.08, 6.2, 5.2), mat(sp.wall));
      body.position.set(ux, 3.1, 0);
      // Ground-floor rolling door / shopfront
      const shopFront = new THREE.Mesh(new THREE.BoxGeometry(unitW - 0.55, 2.35, 0.14), mat(sp.door || 0x768596, { metalness: 0.25 }));
      shopFront.position.set(ux, 1.18, 2.62);
      g.add(body, shopFront);
    }
    // Colorful awning canopy
    const awning = new THREE.Mesh(new THREE.BoxGeometry(unitW - 0.2, 0.22, 0.95), mat(sp.awning));
    awning.position.set(ux, 2.55, 2.95);
    awning.rotation.x = 0.22;
    // Signboard
    const sTex = makeShopSignTexture(sp.name, sp.signBg);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(unitW - 0.45, 0.72), new THREE.MeshBasicMaterial({ map: sTex }));
    sign.position.set(ux, 3.18, 2.66);
    // 2nd floor windows
    [-0.95, 0.95].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 0.12), mat(0x6d99bd, { roughness: 0.25 }));
      win.position.set(ux + wx, 4.7, 2.61);
      g.add(win);
    });
    // Roof parapet + AC unit
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(unitW - 0.04, 0.42, 5.35), mat(0xd8d3ca));
    parapet.position.set(ux, 6.38, 0);
    g.add(awning, sign, parapet);
  });
  return g;
}

// Industrial Factory (Pabrik) with wide warehouse, sawtooth roof, silos & tall striped smokestacks
function makeFactoryComplex() {
  const g = new THREE.Group();
  const hall = new THREE.Mesh(new THREE.BoxGeometry(15.5, 6.4, 11.5), mat(0xd2d6dc));
  hall.position.set(0, 3.2, 0);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.75, 11.6), mat(0x3a648c));
  stripe.position.set(0, 5.2, 0);
  g.add(hall, stripe);

  // Sawtooth / industrial gable roof bays
  for (let i = -1; i <= 1; i++) {
    const roofBay = new THREE.Mesh(new THREE.ConeGeometry(4.8, 2.1, 4), mat(0x6e7885));
    roofBay.rotation.y = Math.PI / 4;
    roofBay.scale.set(0.85, 1, 1.75);
    roofBay.position.set(i * 4.8, 7.4, 0);
    g.add(roofBay);
  }

  // Loading bay roller doors
  [-3.8, 1.8].forEach((dx) => {
    const bay = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.2, 0.18), mat(0x525a66, { metalness: 0.3 }));
    bay.position.set(dx, 1.6, 5.78);
    g.add(bay);
  });

  // 2 tall smokestacks with red/white warning bands
  [[-5.8, -3.5, 16.5], [-2.8, -3.5, 14.0]].forEach(([sx, sz, sh]) => {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.88, sh, 10), mat(0xbec4cc));
    stack.position.set(sx, sh / 2, sz);
    const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 1.3, 10), mat(0xd14343));
    band1.position.set(sx, sh - 2.0, sz);
    const band2 = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.62, 1.1, 10), mat(0xf5f5f5));
    band2.position.set(sx, sh - 0.8, sz);
    g.add(stack, band1, band2);
  });

  // 2 silver cylindrical storage silos
  [[6.4, -3.2], [6.4, 0.8]].forEach(([tx, tz]) => {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 7.6, 12), mat(0xb4bcc7, { metalness: 0.35, roughness: 0.4 }));
    tank.position.set(tx, 3.8, tz);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xc8cfd9));
    cap.position.set(tx, 7.6, tz);
    g.add(tank, cap);
  });

  return g;
}

// Mid-rise / High-rise office or apartment tower (Gedung)
function makeCityTower(w, h, d, tint, winTex) {
  const g = new THREE.Group();
  const tClone = winTex.clone();
  tClone.needsUpdate = true;
  tClone.repeat.set(Math.max(1, Math.round(w / 5)), Math.max(1, Math.round(h / 9)));
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(tint, { map: tClone }));
  body.position.y = h / 2;
  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.5, d + 0.35), mat(0xd2d6de));
  roofTrim.position.y = h + 0.25;
  const mechBox = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, 1.8, d * 0.45), mat(0xb6bcc7));
  mechBox.position.set(0, h + 1.1, 0);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 4.2, 6), mat(0x7c828d));
  antenna.position.set(w * 0.18, h + 3.4, 0);
  g.add(body, roofTrim, mechBox, antenna);
  return g;
}

// Compact outer neighborhood house (for dense layered rooflines outside the main streets)
function makeOuterHouse(w, h, d, wallCol, roofCol) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(wallCol));
  body.position.y = h / 2;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 1.5, 4), mat(roofCol));
  roof.rotation.y = Math.PI / 4;
  roof.position.y = h + 0.72;
  const win = new THREE.Mesh(new THREE.BoxGeometry(w * 0.32, 0.9, 0.12), mat(0x769ec2));
  win.position.set(0, h * 0.55, d / 2 + 0.04);
  g.add(body, roof, win);
  return g;
}

// Elevated municipal water tower (Toren Air)
function makeWaterTower() {
  const g = new THREE.Group();
  const legMat = mat(0x8c929c);
  [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 9.5, 8), legMat);
    leg.position.set(lx, 4.75, lz);
    g.add(leg);
  });
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.0, 3.6, 14), mat(0xdfe6ed));
  tank.position.y = 11.2;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.14, 2.14, 0.55, 14), mat(0x3a7bd5));
  band.position.y = 11.2;
  const lid = new THREE.Mesh(new THREE.ConeGeometry(2.25, 1.1, 14), mat(0x6c7a89));
  lid.position.y = 13.55;
  g.add(tank, band, lid);
  return g;
}

// Red/white Telecom BTS Tower
function makeBtsTower() {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18 + (4 - i) * 0.14, 0.32 + (4 - i) * 0.14, 4.2, 4),
      mat(i % 2 === 0 ? 0xd94444 : 0xf2f2f2),
    );
    seg.position.y = 2.1 + i * 4.2;
    g.add(seg);
  }
  const topAnt = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 2.5, 6), mat(0xe6e6e6));
  topAnt.position.y = 22.2;
  g.add(topAnt);
  return g;
}

const HOUSE_WALLS = [0xf5f0e8, 0xeef3f7, 0xf7eee6, 0xf2f4f0, 0xefe9f2, 0xf4ece2];
const HOUSE_ROOFS = [0xb85a43, 0x4b5b73, 0xa3513d, 0x56647a, 0x7c5c52, 0x3f4e63];
const TOWER_TINTS = [0xe8edf2, 0xf0ebe4, 0xdce4ee, 0xeae5ec, 0xe3e8e6];

// =========================================================
// 1. DENSE URBAN BACKDROP FOR WALK-HOME SCENE (PULANG_JALAN)
//    Keeps inner neighborhood identical, packs outer ring with ruko, gedung, pabrik, rumah!
// =========================================================
export function addWalkHomeCityBackdrop(scene, { excludeBox = null, openBaksoRuko = false } = {}) {
  const winTex = makeWindowGridTexture();

  // A. Ruko / Toko Strips along the Main Road (outside the inner neighborhood!)
  const rukoWest = makeRukoStrip([
    { name: 'MINIMARKET', signBg: '#1e5aa8', awning: 0xd94141, wall: 0xf4f2ed },
    { name: 'FOTOKOPI',   signBg: '#2e7d5b', awning: 0x2e7d5b, wall: 0xedf2f5 },
    { name: 'APOTEK',     signBg: '#1f7a8c', awning: 0x1f7a8c, wall: 0xf6f5f0 },
    { name: 'BAKSO MIE',  signBg: '#c95c2d', awning: 0xd98a2b, wall: 0xf7efe4, openInterior: openBaksoRuko },
  ]);
  rukoWest.position.set(-19.5, 0, -18.5);
  scene.add(rukoWest);

  const rukoEast = makeRukoStrip([
    { name: 'TOKO BUKU',  signBg: '#5a4f8a', awning: 0x6f5ea8, wall: 0xf4f0f7 },
    { name: 'LAUNDRY',    signBg: '#2c7da0', awning: 0x3b96bd, wall: 0xeef5f9 },
    { name: 'WARKOP',     signBg: '#8c5332', awning: 0xb86d3b, wall: 0xf5ede4 },
  ]);
  rukoEast.position.set(29.5, 0, -18.5);
  scene.add(rukoEast);

  // B. Industrial Factories (Pabrik) on the outer West & far Northeast flanks
  const factoryWest = makeFactoryComplex();
  factoryWest.position.set(-36, 0, -34);
  factoryWest.rotation.y = Math.PI / 2;
  scene.add(factoryWest);

  const factoryNE = makeFactoryComplex();
  factoryNE.position.set(44, 0, -52);
  factoryNE.rotation.y = -Math.PI / 2;
  scene.add(factoryNE);

  // C. Municipal Water Tower & Telecom BTS Tower
  const wt = makeWaterTower();
  wt.position.set(-28, 0, -58);
  const bts = makeBtsTower();
  bts.position.set(34, 0, -28);
  scene.add(wt, bts);

  // D. Dense Outer Housing Layers right behind the neighborhood fences (zero empty grass!)
  const outerHouses = [
    // Behind West side (behind Iko's street & Warung, X = -21..-30)
    [-22, -44], [-22, -50], [-22, -56], [-22, -62],
    [-29, -46], [-29, -52], [-29, -66],
    // Behind North side (beyond Iko's house, Z = -64..-72)
    [-16, -65], [-10, -65], [-4, -65], [2, -65], [8, -65], [14, -65], [20, -65], [26, -65],
    [-13, -72], [-5, -72], [3, -72], [11, -72], [19, -72], [27, -72],
    // Behind East side (behind Jalan Perumahan 1, X = +27..+36)
    [28, -26], [28, -32], [28, -38], [28, -44], [28, -50], [28, -56],
    [35, -34], [35, -40], [35, -46], [35, -58],
    // South flanks of school road
    [-25, -4], [-32, -4], [28, -4], [35, -4],
  ];
  outerHouses.forEach(([hx, hz], idx) => {
    if (
      excludeBox &&
      hx >= excludeBox.minX &&
      hx <= excludeBox.maxX &&
      hz >= excludeBox.minZ &&
      hz <= excludeBox.maxZ
    ) {
      return;
    }
    const stories = idx % 3 === 0 ? 1 : 2;
    const h = makeOuterHouse(
      5.2 + (idx % 3) * 0.4,
      stories === 2 ? 5.2 : 3.3,
      4.8,
      HOUSE_WALLS[idx % HOUSE_WALLS.length],
      HOUSE_ROOFS[idx % HOUSE_ROOFS.length],
    );
    h.position.set(hx, 0, hz);
    h.rotation.y = (idx % 4) * (Math.PI / 2);
    scene.add(h);
  });

  // E. Tall Mid-Rise & High-Rise City Skyline Ring (Gedung Kantor & Apartemen)
  const towers = [
    // Far North skyline (visible straight ahead when walking down Iko's street!)
    [-28, -82, 11, 24, 9], [-14, -84, 12, 30, 10], [0, -86, 14, 34, 10],
    [16, -84, 11, 26, 9], [30, -82, 13, 28, 10], [44, -76, 10, 22, 9],
    // Far West skyline
    [-46, -54, 10, 22, 10], [-48, -16, 12, 26, 10], [-42, 10, 11, 20, 9],
    // Far East skyline
    [46, -12, 11, 25, 10], [48, -32, 12, 30, 10], [46, 8, 10, 21, 9],
    // Far South skyline (behind SMA school campus)
    [-24, 28, 12, 22, 9], [-6, 32, 14, 28, 10], [14, 30, 12, 24, 9], [30, 26, 11, 20, 9],
  ];
  towers.forEach(([tx, tz, tw, th, td], idx) => {
    const twr = makeCityTower(tw, th, td, TOWER_TINTS[idx % TOWER_TINTS.length], winTex);
    twr.position.set(tx, 0, tz);
    scene.add(twr);
  });

  return () => winTex.dispose();
}

// =========================================================
// 2. DENSE URBAN BACKDROP FOR SCHOOL GATE SCENE (SEKOLAH_TIBA / GERBANG)
// =========================================================
export function addSchoolGateCityBackdrop(scene) {
  const winTex = makeWindowGridTexture();

  // Ruko strip across the main street (visible when looking back/sideways!)
  const rukoOpp = makeRukoStrip([
    { name: 'FOTOKOPI',   signBg: '#2e7d5b', awning: 0x2e7d5b, wall: 0xedf2f5 },
    { name: 'MINIMARKET', signBg: '#1e5aa8', awning: 0xd94141, wall: 0xf4f2ed },
    { name: 'WARUNG MIE', signBg: '#c95c2d', awning: 0xd98a2b, wall: 0xf7efe4 },
    { name: 'APOTEK',     signBg: '#1f7a8c', awning: 0x1f7a8c, wall: 0xf6f5f0 },
  ]);
  rukoOpp.position.set(22, 0, 17.8);
  rukoOpp.rotation.y = Math.PI;
  scene.add(rukoOpp);

  const rukoLeft = makeRukoStrip([
    { name: 'TOKO BUKU', signBg: '#5a4f8a', awning: 0x6f5ea8, wall: 0xf4f0f7 },
    { name: 'ES TEH',    signBg: '#2c7da0', awning: 0x3b96bd, wall: 0xeef5f9 },
    { name: 'ATK SMA',   signBg: '#8c5332', awning: 0xb86d3b, wall: 0xf5ede4 },
  ]);
  rukoLeft.position.set(-26, 0, 17.8);
  rukoLeft.rotation.y = Math.PI;
  scene.add(rukoLeft);

  // Factory + Water Tower + BTS Tower on outer flanks
  const fac = makeFactoryComplex();
  fac.position.set(-42, 0, -26);
  fac.rotation.y = Math.PI / 2;
  const wt = makeWaterTower();
  wt.position.set(34, 0, -30);
  const bts = makeBtsTower();
  bts.position.set(-34, 0, 26);
  scene.add(fac, wt, bts);

  // Dense houses & shops flanking left/right/behind the school & across the street
  const houses = [
    [-28, 2], [-34, 2], [-28, -6], [-34, -12],
    [28, 2], [34, 2], [28, -6], [34, -12],
    [-22, 26], [-12, 26], [-2, 26], [8, 26], [18, 26], [28, 26],
  ];
  houses.forEach(([hx, hz], idx) => {
    const h = makeOuterHouse(
      5.4,
      idx % 3 === 0 ? 3.4 : 5.2,
      4.8,
      HOUSE_WALLS[idx % HOUSE_WALLS.length],
      HOUSE_ROOFS[idx % HOUSE_ROOFS.length],
    );
    h.position.set(hx, 0, hz);
    scene.add(h);
  });

  // Tall city towers rising behind the SMA campus & across the street!
  const towers = [
    [-28, -42, 12, 26, 10], [-10, -46, 14, 32, 10], [10, -45, 13, 28, 10], [28, -42, 11, 24, 9],
    [-46, -4, 11, 24, 10], [46, -6, 12, 28, 10],
    [-24, 42, 13, 26, 10], [0, 44, 15, 32, 10], [24, 40, 12, 25, 10],
  ];
  towers.forEach(([tx, tz, tw, th, td], idx) => {
    const twr = makeCityTower(tw, th, td, TOWER_TINTS[idx % TOWER_TINTS.length], winTex);
    twr.position.set(tx, 0, tz);
    scene.add(twr);
  });

  return () => winTex.dispose();
}

// =========================================================
// 3. DENSE CITY SKYLINE OUTSIDE CLASSROOM WINDOW (Y = -2.6 ground level!)
// =========================================================
export function addClassroomCityBackdrop(scene) {
  const winTex = makeWindowGridTexture();
  const y0 = -2.6;

  // Ruko across the street outside school gate
  const ruko = makeRukoStrip([
    { name: 'FOTOKOPI',   signBg: '#2e7d5b', awning: 0x2e7d5b, wall: 0xedf2f5 },
    { name: 'MINIMARKET', signBg: '#1e5aa8', awning: 0xd94141, wall: 0xf4f2ed },
    { name: 'APOTEK',     signBg: '#1f7a8c', awning: 0x1f7a8c, wall: 0xf6f5f0 },
  ]);
  ruko.position.set(-14, y0, 26.5);
  ruko.rotation.y = Math.PI;
  scene.add(ruko);

  // Factory behind west wing
  const fac = makeFactoryComplex();
  fac.position.set(-46, y0, -24);
  fac.rotation.y = Math.PI / 2;
  const bts = makeBtsTower();
  bts.position.set(-40, y0, 18);
  const wt = makeWaterTower();
  wt.position.set(-38, y0, -32);
  scene.add(fac, bts, wt);

  // Dense outer houses & city skyline towers beyond west & north school wings
  const towers = [
    [-48, -6, 11, 24, 10], [-52, 8, 13, 30, 10], [-46, 28, 12, 26, 10],
    [-30, -36, 12, 25, 10], [-14, -38, 14, 30, 10], [-28, 38, 13, 28, 10],
  ];
  towers.forEach(([tx, tz, tw, th, td], idx) => {
    const twr = makeCityTower(tw, th, td, TOWER_TINTS[idx % TOWER_TINTS.length], winTex);
    twr.position.set(tx, y0, tz);
    scene.add(twr);
  });

  return () => winTex.dispose();
}
