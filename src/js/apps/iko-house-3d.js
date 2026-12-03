import * as THREE from 'three';
import { buildUnifiedSchoolAndNeighborhood } from './school-world.js';
import { loadStory } from '../story.js';

const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, ...opts });

/**
 * Shared 100% verbatim 1:1 copy of Iko's 1-story house & exterior world from Bab 4
 * (`camera-bab4-house.js`) so Bab 5 has the EXACT same rooms, walls, doorways, trims,
 * furniture, doors, windows, backyard, perimeter fences, iron gate, and Walk-Home neighborhood.
 */
export function buildIkoHouse3D(scene, { openInteriorDoors = true, openFrontDoor = false, openBaksoRuko = false } = {}) {
  const story = loadStory();

  const roomLights = [];
  const addRoomLight = (x, y, z, color, intensity, dist) => {
    const l = new THREE.PointLight(color, intensity, dist, 1.6);
    l.position.set(x, y, z);
    l.userData.baseIntensity = intensity;
    scene.add(l);
    roomLights.push(l);
    return l;
  };
  const kamarLight = addRoomLight(-2.6, 2.75, -1.8, 0xffdced, 1.05, 8.5); // Kamar Iko
  const lorongLight = addRoomLight(2.4, 2.75, -0.7, 0xd8dcff, 0.85, 8.0);  // Lorong
  addRoomLight(0.9, 2.75, -3.0, 0xd8dcff, 0.7, 6.5);                       // Belokan Lorong
  const dapurLight = addRoomLight(-0.3, 2.75, -6.0, 0xfff0d4, 1.0, 8.5);   // Dapur
  addRoomLight(4.2, 2.75, -3.2, 0xdff2ff, 0.9, 7.0);                       // WC
  const livingLight = addRoomLight(3.4, 2.75, 2.8, 0xffe4d0, 1.05, 9.5);   // Ruang Keluarga

  // Exact Bab 4 outdoor lights (in lit mode)
  const streetLight = new THREE.PointLight(0xffe19c, 2.4, 18, 1.2);
  streetLight.position.set(12.2, 4.6, 3.8);
  scene.add(streetLight);
  const backyardLight = new THREE.PointLight(0xaec6f0, 1.2, 15, 1.4);
  backyardLight.position.set(-8.2, 3.3, -1.65);
  scene.add(backyardLight);
  const porchLight = new THREE.PointLight(0xffe5bd, 1.35, 9.5, 1.3);
  porchLight.position.set(7.45, 2.48, 2.1);
  scene.add(porchLight);

  // ---------- Colliders, Walls & Interactables Registry ----------
  const H = 3.0;
  const WALL_T = 0.14;
  const colliders = [];
  const wallMeshes = [];
  const interactables = [];

  const addCollider = (minX, maxX, minZ, maxZ, id = null, isWall = false) => {
    const c = { minX, maxX, minZ, maxZ, id, isWall, active: true };
    colliders.push(c);
    return c;
  };

  const addBoxCollider = (cx, cz, w, d, id = null, isWall = false) =>
    addCollider(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, id, isWall);

  const registerInteractable = (id, obj) => {
    obj.traverse((child) => {
      if (child.isMesh) {
        child.userData.interactId = id;
        interactables.push(child);
      }
    });
    return obj;
  };

  // Materials (EXACT 1:1 copy from camera-bab4-house.js)
  const mWallKamar = mat(0x6e5b8c);
  const mWallKamarAcc = mat(0x635082);
  const mWallHall = mat(0xc7bfb5);
  const mWallDapur = mat(0xd4cfc5);
  const mWallWc = mat(0xb8ccd1);
  const mWallLiving = mat(0xd2c7b8);
  const mCeiling = mat(0x4c4658);
  const mCeilingKamar = mat(0x33294a);
  const mFloorWood = mat(0x4b3b57);
  const mFloorTile = mat(0x9a968e);
  const mFloorWc = mat(0x8aa1a8);
  const mWoodDark = mat(0x4d3659);
  const mWoodMid = mat(0x7c5d7e);
  const mWoodWarm = mat(0x7a5b44);

  const addFloorCeil = (minX, maxX, minZ, maxZ, floorMat, ceilMat = mCeiling) => {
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
    if (collide) addBoxCollider(cx, cz, w, d, null, true);
    return mesh;
  };

  // ---------- 1. FLOORS & CEILINGS FOR ALL 5 ROOMS (EXACT Bab 4) ----------
  addFloorCeil(-5.2, 0.0, -4.2, 0.6, mFloorWood, mCeilingKamar); // Kamar Iko
  addFloorCeil(0.0, 6.4, -1.6, 0.2, mFloorTile);                 // Lorong utama (Timur-Barat)
  addFloorCeil(0.0, 1.8, -4.2, -1.6, mFloorTile);                // Lorong belokan (ke Dapur)
  addFloorCeil(-2.6, 2.2, -7.8, -4.2, mFloorTile);               // Dapur
  addFloorCeil(2.4, 6.0, -4.8, -1.6, mFloorWc);                  // WC
  addFloorCeil(0.0, 6.8, 0.2, 5.4, mFloorTile);                  // Ruang Keluarga

  // ---------- 2. WALLS & DOORWAY OPENINGS (EXACT Bab 4) ----------
  // --- Kamar Iko (X: -5.2..0.0, Z: -4.2..+0.6) ---
  addWall(-5.2, -4.2, 0.0, -4.2, mWallKamarAcc);
  addWall(-5.2, 0.6, 0.0, 0.6, mWallKamar);
  addWall(-5.2, -4.2, -5.2, -2.36, mWallKamar, { collide: false });
  addWall(-5.2, -0.94, -5.2, 0.6, mWallKamar, { collide: false });
  addWall(-5.2, -2.36, -5.2, -0.94, mWallKamar, { y0: 0, y1: 1.0, collide: false });
  addWall(-5.2, -2.36, -5.2, -0.94, mWallKamar, { y0: 2.24, y1: H, collide: false });
  addBoxCollider(-5.2, -1.8, WALL_T, 4.8);
  addWall(0.0, -4.2, 0.0, -1.03, mWallKamarAcc);
  addWall(0.0, -0.07, 0.0, 0.6, mWallKamarAcc);
  addWall(0.0, -1.03, 0.0, -0.07, mWallKamarAcc, { y0: 2.2, y1: H, collide: false });

  // --- Lorong (Main E-W X: 0..6.4, Z: -1.6..0.2; North bend X: 0..1.8, Z: -4.2..-1.6) ---
  addWall(0.0, 0.2, 1.8, 0.2, mWallHall);
  addWall(3.4, 0.2, 6.4, 0.2, mWallHall);
  addWall(1.8, 0.2, 3.4, 0.2, mWallHall, { y0: 2.35, y1: H, collide: false });
  addWall(6.4, -1.6, 6.4, 0.2, mWallHall);
  addWall(1.8, -1.6, 3.7, -1.6, mWallHall);
  addWall(4.7, -1.6, 6.4, -1.6, mWallHall);
  addWall(3.7, -1.6, 4.7, -1.6, mWallHall, { y0: 2.2, y1: H, collide: false });
  addWall(1.8, -4.2, 1.8, -1.6, mWallHall);
  addWall(0.0, -4.2, 1.8, -4.2, mWallHall, { y0: 2.4, y1: H, collide: false });

  // --- Dapur (X: -2.6..+2.2, Z: -7.8..-4.2) ---
  addWall(-2.6, -7.8, 2.2, -7.8, mWallDapur);
  addWall(-2.6, -7.8, -2.6, -4.2, mWallDapur);
  addWall(2.2, -7.8, 2.2, -4.2, mWallDapur);
  addWall(1.8, -4.2, 2.2, -4.2, mWallDapur);

  // --- WC (X: +2.4..+6.0, Z: -4.8..-1.6) ---
  addWall(2.4, -4.8, 6.0, -4.8, mWallWc);
  addWall(2.4, -4.8, 2.4, -1.6, mWallWc);
  addWall(6.0, -4.8, 6.0, -1.6, mWallWc);

  // --- Ruang Keluarga (X: 0.0..+6.8, Z: +0.2..+5.4) ---
  addWall(0.0, 0.6, 0.0, 5.4, mWallLiving);
  addWall(0.0, 5.4, 6.8, 5.4, mWallLiving);
  addWall(6.4, 0.2, 6.8, 0.2, mWallLiving);
  addWall(6.8, 0.2, 6.8, 1.37, mWallLiving);
  addWall(6.8, 1.37, 6.8, 2.33, mWallLiving, { y0: 2.2, y1: H, collide: false });
  addWall(6.8, 2.33, 6.8, 3.1, mWallLiving, { collide: false });
  addWall(6.8, 4.5, 6.8, 5.4, mWallLiving, { collide: false });
  addWall(6.8, 3.1, 6.8, 4.5, mWallLiving, { y0: 0, y1: 1.0, collide: false });
  addWall(6.8, 3.1, 6.8, 4.5, mWallLiving, { y0: 2.24, y1: H, collide: false });
  addBoxCollider(6.8, 3.865, WALL_T, 3.07, null, true); // Z: 2.33..5.4

  // ---------- 3. HINGED DOORS (EXACT Bab 4) ----------
  const doors = new Map();
  const makeHingedDoor = (id, { x, z, width = 0.96, axis = 'z', openAngle = Math.PI * 0.48, color = 0x574169, startOpen = false }) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0, z);
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(axis === 'z' ? 0.06 : width, 2.16, axis === 'z' ? width : 0.06),
      mat(color),
    );
    if (axis === 'z') panel.position.set(0, 1.08, width / 2);
    else panel.position.set(width / 2, 1.08, 0);

    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mat(0xf0e4f5, { roughness: 0.35, metalness: 0.3 }));
    if (axis === 'z') knob.position.set(0, 1.02, width - 0.14);
    else knob.position.set(width - 0.14, 1.02, 0);
    pivot.add(panel, knob);
    pivot.rotation.y = startOpen ? openAngle : 0;
    scene.add(pivot);

    const col = axis === 'z'
      ? addBoxCollider(x, z + width / 2, 0.18, width, id)
      : addBoxCollider(x + width / 2, z, width, 0.18, id);
    col.active = !startOpen;

    const state = { id, pivot, open: startOpen, angle: startOpen ? openAngle : 0, openAngle, collider: col };
    doors.set(id, state);
    return state;
  };

  const kamarDoorState = makeHingedDoor('kamar_pintu', {
    x: 0.0,
    z: -1.03,
    width: 0.96,
    axis: 'z',
    openAngle: -Math.PI * 0.48,
    color: 0x574169,
    startOpen: openInteriorDoors,
  });
  makeHingedDoor('wc_pintu', {
    x: 3.72,
    z: -1.6,
    width: 0.96,
    axis: 'x',
    openAngle: Math.PI * 0.48,
    color: 0x627c85,
    startOpen: openInteriorDoors,
  });
  const frontDoorState = makeHingedDoor('rg_pintu_depan', {
    x: 6.8,
    z: 1.37,
    width: 0.96,
    axis: 'z',
    openAngle: -Math.PI * 0.48,
    color: 0x7a5b44,
    startOpen: openFrontDoor,
  });

  // ---------- 4. ROOM FURNISHINGS (EXACT 1:1 Bab 4) ----------
  const kX = (xOld) => -2.6 - xOld;
  const kZ = (zOld) => -1.8 - zOld;

  // Rug
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.8), mat(0xd8b4e2));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(kX(0.35), 0.01, kZ(0.1));
  scene.add(rug);

  // 1. BED
  const bedGroup = new THREE.Group();
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 2.25), mat(0x5c4368));
  bedFrame.position.set(kX(-1.55), 0.21, kZ(1.05));
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.22, 2.15), mat(0xfff0f6));
  mattress.position.set(kX(-1.55), 0.52, kZ(1.05));
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.67, 0.24, 1.45), mat(0xe5b8dc));
  blanket.position.set(kX(-1.55), 0.53, kZ(0.72));
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.95, 0.12), mat(0x4d3659));
  headboard.position.set(kX(-1.55), 0.68, kZ(2.14));
  const pillow1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.38), mat(0xf8e4f4));
  pillow1.position.set(kX(-1.9), 0.69, kZ(1.82));
  const pillow2 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.38), mat(0xe6dcfb));
  pillow2.position.set(kX(-1.2), 0.69, kZ(1.82));
  bedGroup.add(bedFrame, mattress, blanket, headboard, pillow1, pillow2);
  scene.add(bedGroup);
  addBoxCollider(kX(-1.55), kZ(1.05), 1.82, 2.3);

  // 2. CLOSET / LEMARI PAKAIAN (exact Bab 1-4 louvered 2-door closet)
  const closetGroup = new THREE.Group();
  const clWood = mat(0x5b446e);
  const clTrim = mat(0x473359);
  const clDoorM = mat(0x6e5482);
  const clSlatM = mat(0x4c375e);
  const clHandleM = mat(0xf8e4f4, { roughness: 0.4, metalness: 0.2 });
  const cw = 1.36;
  const ch = 2.18;
  const cd = 0.66;
  const clBack = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, 0.05), mat(0x231a30));
  clBack.position.set(0, ch / 2, cd / 2 - 0.025);
  const clSideL = new THREE.Mesh(new THREE.BoxGeometry(0.06, ch, cd), clWood);
  clSideL.position.set(-cw / 2 + 0.03, ch / 2, 0);
  const clSideR = clSideL.clone();
  clSideR.position.x = cw / 2 - 0.03;
  const clBase = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.1, cd), clTrim);
  clBase.position.set(0, 0.05, 0);
  const clTop = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.06, 0.08, cd + 0.05), clTrim);
  clTop.position.set(0, ch + 0.02, -0.01);
  closetGroup.add(clBack, clSideL, clSideR, clBase, clTop);

  [-1, 1].forEach((side) => {
    const doorW = (cw - 0.14) / 2;
    const doorH = ch - 0.16;
    const cx = side * (doorW / 2 + 0.008);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.012, doorH, 0.035), clDoorM);
    panel.position.set(cx, 0.1 + doorH / 2, -cd / 2 + 0.02);
    const louverFrame = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.12, 0.78, 0.042), clTrim);
    louverFrame.position.set(cx, 0.1 + doorH * 0.68, -cd / 2 + 0.016);
    closetGroup.add(panel, louverFrame);
    for (let i = 0; i < 8; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.16, 0.045, 0.05), clSlatM);
      slat.position.set(cx, 0.1 + doorH * 0.68 - 0.31 + i * 0.088, -cd / 2 + 0.011);
      slat.rotation.x = 0.25;
      closetGroup.add(slat);
    }
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.18, 0.04), clHandleM);
    handle.position.set(side * 0.06, 0.1 + doorH * 0.48, -cd / 2 - 0.012);
    closetGroup.add(handle);
  });
  const topBox1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.34), mat(0xd8b4e2));
  topBox1.position.set(-0.26, ch + 0.17, 0.04);
  topBox1.rotation.y = 0.12;
  const topBox2 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.28), mat(0xf2b8dc));
  topBox2.position.set(0.28, ch + 0.14, 0.06);
  topBox2.rotation.y = -0.18;
  closetGroup.add(topBox1, topBox2);
  closetGroup.position.set(kX(1.35), 0, kZ(2.03));
  closetGroup.rotation.y = Math.PI;
  scene.add(closetGroup);
  addBoxCollider(kX(1.35), kZ(2.03), 1.4, 0.72);

  // 3. STUDY DESK + CHAIR + BOOKS + MUG + LAMP
  const deskGroup = new THREE.Group();
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 0.82), mWoodMid);
  deskTop.position.set(kX(0.55), 0.82, kZ(-1.92));
  [[-0.3, -2.25], [1.4, -2.25], [-0.3, -1.58], [1.4, -1.58]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.8, 0.08), mat(0x533c59));
    leg.position.set(kX(lx), 0.4, kZ(lz));
    deskGroup.add(leg);
  });
  const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.07, 0.52), mat(0xb9a6e8));
  chairSeat.position.set(kX(0.35), 0.5, kZ(-1.28));
  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.07), mat(0xb9a6e8));
  chairBack.position.set(kX(0.35), 0.78, kZ(-1.04));
  const book1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.22), mat(0xf2b8dc));
  book1.position.set(kX(-0.08), 0.885, kZ(-1.85));
  book1.rotation.y = 0.22;
  const book2 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.2), mat(0xc9b8f0));
  book2.position.set(kX(-0.06), 0.93, kZ(-1.84));
  book2.rotation.y = -0.15;
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.12, 12), mat(0xffe1ed));
  mug.position.set(kX(0.88), 0.92, kZ(-1.78));
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.04, 12), mWoodDark);
  lampBase.position.set(kX(1.18), 0.88, kZ(-2.05));
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.38, 8), mWoodDark);
  lampStem.position.set(kX(1.18), 1.08, kZ(-2.05));
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.2, 12, 1, true), mat(0xffd9ec, { side: THREE.DoubleSide }));
  lampShade.position.set(kX(1.12), 1.28, kZ(-1.98));
  lampShade.rotation.z = -0.28;
  deskGroup.add(deskTop, chairSeat, chairBack, book1, book2, mug, lampBase, lampStem, lampShade);
  scene.add(deskGroup);
  addBoxCollider(kX(0.55), kZ(-1.7), 1.92, 1.25);

  // 3b. LAPTOP
  const laptopGroup = new THREE.Group();
  const lapBase = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.025, 0.34), mat(0xd8cef0));
  lapBase.position.set(kX(0.38), 0.875, kZ(-1.86));
  const lapLid = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.32, 0.02), mat(0xc6b6e8));
  lapLid.position.set(kX(0.38), 1.03, kZ(-2.02));
  lapLid.rotation.x = -0.22;
  const lapScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.43, 0.27),
    mat(0x1b182a, { emissive: 0x7b6eb8, emissiveIntensity: 0.45, roughness: 0.3 }),
  );
  lapScreen.position.set(kX(0.38), 1.03, kZ(-2.008));
  lapScreen.rotation.x = -0.22;
  lapScreen.rotation.y = Math.PI;
  laptopGroup.add(lapBase, lapLid, lapScreen);
  scene.add(laptopGroup);

  // 4. DRAWER
  const drawerGroup = new THREE.Group();
  const drBox = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.74), mat(0x644969));
  drBox.position.set(kX(1.16), 0.42, kZ(-1.92));
  const drFace1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.03), mat(0x88698f));
  drFace1.position.set(kX(1.16), 0.58, kZ(-1.54));
  const drFace2 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.03), mat(0x88698f));
  drFace2.position.set(kX(1.16), 0.28, kZ(-1.54));
  const knob1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.04), mat(0xf8e4f4));
  knob1.position.set(kX(1.16), 0.58, kZ(-1.51));
  const knob2 = knob1.clone();
  knob2.position.set(kX(1.16), 0.28, kZ(-1.51));
  drawerGroup.add(drBox, drFace1, drFace2, knob1, knob2);
  scene.add(drawerGroup);

  // 5. FRAMED PHOTO
  const photoGroup = new THREE.Group();
  photoGroup.add(
    new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.04), mat(0xf2b8dc)),
    new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.05), mat(0xc7b8e8)),
  );
  photoGroup.position.set(kX(0.38), 1.72, kZ(-2.31));
  scene.add(photoGroup);

  // 6. SCHOOLBAG + CAT KEYCHAIN
  const bagGroup = new THREE.Group();
  const bagMain = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.24), mat(0x6c588c));
  bagMain.position.y = 0.22;
  const bagFront = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.06), mat(0x8b75ad));
  bagFront.position.set(0, 0.16, -0.14);
  if (story.flags?.openedGift) {
    const kc = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mat(0xffbfd9));
    kc.position.set(-0.08, 0.26, -0.17);
    bagGroup.add(kc);
  }
  bagGroup.add(bagMain, bagFront);
  bagGroup.position.set(kX(-0.66), 0.01, kZ(-1.86));
  bagGroup.rotation.y = 0.35;
  scene.add(bagGroup);

  // AC box
  const acBox = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.24, 0.22), mat(0xe6dcfb));
  acBox.position.set(kX(-1.35), 2.55, kZ(-2.22));
  scene.add(acBox);

  // 7. WINDOWS + CURTAINS (EXACT Bab 4)
  const mkWindowAssembly = (x, y, z, ry) => {
    const g = new THREE.Group();
    const fM = mat(0x4a3963);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 1.56), fM);
    top.position.set(0, 0.64, 0);
    const bot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 1.62), fM);
    bot.position.set(0, -0.64, 0);
    const lJ = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.24, 0.08), fM);
    lJ.position.set(0, 0, -0.74);
    const rJ = lJ.clone();
    rJ.position.z = 0.74;
    const mulV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.22, 0.045), fM);
    const mulH = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 1.42), fM);
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(1.42, 1.22),
      mat(0x6d93ba, { transparent: true, opacity: 0.16, roughness: 0.14, depthWrite: false, side: THREE.DoubleSide }),
    );
    glass.rotation.y = Math.PI / 2;
    g.add(top, bot, lJ, rJ, mulV, mulH, glass);
    g.position.set(x, y, z);
    g.rotation.y = ry;
    scene.add(g);
    return g;
  };
  const kamarWindowGroup = mkWindowAssembly(-5.18, 1.62, kZ(-0.15), 0);

  const kRod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.85, 8), mat(0x4a3963));
  kRod.rotation.x = Math.PI / 2;
  kRod.position.set(-5.05, 2.36, kZ(-0.15));
  const kCurtL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.52, 0.45), mat(0xf3c6e4));
  kCurtL.position.set(-5.05, 1.58, kZ(-0.15) - 0.62);
  const kCurtR = kCurtL.clone();
  kCurtR.position.z = kZ(-0.15) + 0.62;
  scene.add(kRod, kCurtL, kCurtR);

  // ---------- BACKYARD + SIDE YARD + GAPLESS 360° FENCES + IRON FRONT GATE (EXACT Bab 4) ----------
  const byGround = new THREE.Mesh(new THREE.PlaneGeometry(22, 13.5), mat(0x283a2e, { roughness: 0.95 }));
  byGround.rotation.x = -Math.PI / 2;
  byGround.position.set(-1.2, -0.02, 1.5);
  const byPatio = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 5.2), mat(0x4b4e5a));
  byPatio.position.set(-5.78, 0.02, -1.65);
  const frontYardPad = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 7.3), mat(0x55565e));
  frontYardPad.rotation.x = -Math.PI / 2;
  frontYardPad.position.set(7.78, 0.0, 3.8);
  const yardFenceMat = mat(0x4c5366);
  const yardCapMat = mat(0x363b4a);
  const ikoBrickMat = mat(0x888196);
  const pillarMat = mat(0xd8d3cc);

  const byFence = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.85, 11.75), yardFenceMat);
  byFence.position.set(-10.5, 0.92, 1.625);
  const byFenceCap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 11.85), yardCapMat);
  byFenceCap.position.set(-10.5, 1.88, 1.625);
  addBoxCollider(-10.5, 1.625, 0.3, 11.85, null, true);

  const northYardFence = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.85, 0.22), yardFenceMat);
  northYardFence.position.set(-7.85, 0.92, -4.2);
  const northYardCap = new THREE.Mesh(new THREE.BoxGeometry(5.45, 0.1, 0.3), yardCapMat);
  northYardCap.position.set(-7.85, 1.88, -4.2);
  addBoxCollider(-7.85, -4.2, 5.5, 0.3, null, true);

  const southYardFence = new THREE.Mesh(new THREE.BoxGeometry(19.35, 1.75, 0.22), yardFenceMat);
  southYardFence.position.set(-0.88, 0.875, 7.45);
  const southYardCap = new THREE.Mesh(new THREE.BoxGeometry(19.45, 0.1, 0.3), yardCapMat);
  southYardCap.position.set(-0.88, 1.78, 7.45);
  addBoxCollider(-0.88, 7.45, 19.45, 0.3, null, true);

  const northFrontFence = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.45, 0.2), ikoBrickMat);
  northFrontFence.position.set(7.78, 0.72, 0.15);
  addBoxCollider(7.78, 0.15, 2.1, 0.28, null, true);

  const frontFenceN = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.38, 1.88), ikoBrickMat);
  frontFenceN.position.set(8.75, 0.69, 1.07);
  addBoxCollider(8.75, 1.07, 0.28, 1.9, null, true);
  const frontFenceS = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.38, 4.12), ikoBrickMat);
  frontFenceS.position.set(8.75, 0.69, 5.42);
  addBoxCollider(8.75, 5.42, 0.28, 4.15, null, true);
  const gatePilN = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.56, 0.26), pillarMat);
  gatePilN.position.set(8.75, 0.78, 2.0);
  const gatePilS = gatePilN.clone();
  gatePilS.position.z = 3.38;
  const alarmBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.12), mat(0x3a3f4a));
  alarmBox.position.set(8.75, 1.35, 1.86);
  const alarmLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.04, 0.04),
    mat(0xff2e44, { emissive: 0xff2233, emissiveIntensity: 0.75 }),
  );
  alarmLed.position.set(8.67, 1.38, 1.86);

  const gatePivot = new THREE.Group();
  gatePivot.position.set(8.75, 0, 2.04);
  const gateIronMat = mat(0x343b4a, { roughness: 0.5, metalness: 0.45 });
  const gateWidth = 1.28;
  const gateTopRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, gateWidth), gateIronMat);
  gateTopRail.position.set(0, 1.26, gateWidth / 2);
  const gateBotRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, gateWidth), gateIronMat);
  gateBotRail.position.set(0, 0.18, gateWidth / 2);
  gatePivot.add(gateTopRail, gateBotRail);
  for (let i = 0; i <= 6; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.14, 0.035), gateIronMat);
    bar.position.set(0, 0.72, 0.04 + (i / 6) * (gateWidth - 0.08));
    gatePivot.add(bar);
  }
  scene.add(gatePivot);
  const gateCol = addBoxCollider(8.75, 2.04 + gateWidth / 2, 0.24, gateWidth, 'yard_gerbang');
  doors.set('yard_gerbang', {
    id: 'yard_gerbang',
    pivot: gatePivot,
    open: false,
    angle: 0,
    openAngle: Math.PI * 0.55,
    collider: gateCol,
  });

  scene.add(
    byGround, byPatio, frontYardPad,
    byFence, byFenceCap, northYardFence, northYardCap, southYardFence, southYardCap,
    northFrontFence, frontFenceN, frontFenceS, gatePilN, gatePilS, alarmBox, alarmLed,
  );
  for (let i = 0; i < 4; i++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.04, 0.44), mat(0x4b4e5a));
    st.position.set(-6.75 - i * 0.88, 0.01, -1.65 + (i % 2 === 0 ? -0.18 : 0.16));
    scene.add(st);
  }
  [[-9.7, 0.42, -4.1, 0.65], [-9.75, 0.42, 0.95, 0.68]].forEach(([bx, by, bz, br]) => {
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 1), mat(0x233829));
    bush.position.set(bx, by, bz);
    bush.scale.set(1.0, 0.78, 1.15);
    scene.add(bush);
  });
  const westNeighbor = new THREE.Mesh(new THREE.BoxGeometry(3.8, 4.4, 5.2), mat(0x3a4052));
  westNeighbor.position.set(-14.8, 2.2, -1.65);
  const westLitWin = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.9, 1.1),
    mat(0xfff0b8, { emissive: 0xffd275, emissiveIntensity: 0.75 }),
  );
  westLitWin.position.set(-12.88, 1.95, -1.65);
  scene.add(westNeighbor, westLitWin);

  // === LORONG (EXACT Bab 4) ===
  const saklarGroup = new THREE.Group();
  saklarGroup.add(
    new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.11), mat(0xe8e4dc)),
    new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.03), mat(0xcbc6be)),
  );
  saklarGroup.position.set(0.09, 1.32, 0.04);
  scene.add(saklarGroup);

  const famPhoto = new THREE.Group();
  famPhoto.add(
    new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.04), mWoodWarm),
    new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.05), mat(0xe2d6c5)),
  );
  famPhoto.position.set(2.75, 1.58, -1.51);
  scene.add(famPhoto);

  const hallMirror = new THREE.Group();
  hallMirror.add(
    new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.78, 0.56), mWoodWarm),
    new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.66, 0.44), mat(0x9cb4c9, { roughness: 0.12, metalness: 0.65 })),
  );
  hallMirror.position.set(6.31, 1.56, -0.7);
  scene.add(hallMirror);

  // === DAPUR (EXACT Bab 4) ===
  const fridge = new THREE.Group();
  const frBody = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.84, 0.72), mat(0xdde4ea, { roughness: 0.45 }));
  frBody.position.y = 0.92;
  const frLine = new THREE.Mesh(new THREE.BoxGeometry(0.77, 0.02, 0.73), mat(0x8894a0));
  frLine.position.y = 1.24;
  const frHandle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.05), mat(0x9ba6b2));
  frHandle.position.set(0.28, 1.02, 0.38);
  fridge.add(frBody, frLine, frHandle);
  fridge.position.set(-2.08, 0, -7.3);
  scene.add(fridge);
  addBoxCollider(-2.08, -7.3, 0.84, 0.8);

  const smallCab = new THREE.Group();
  const scBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.86, 0.56), mWoodWarm);
  scBody.position.y = 0.43;
  const scTop = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 0.6), mat(0xe3dfd6));
  scTop.position.y = 0.88;
  smallCab.add(scBody, scTop);
  smallCab.position.set(-1.02, 0, -7.38);
  scene.add(smallCab);
  addBoxCollider(-1.02, -7.38, 1.02, 0.62);

  // Kotak MCB on North wall ABOVE small cabinet (restored ON state in Bab 5)
  const mcbGroup = new THREE.Group();
  const mcbBox = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.1), mat(0xd9d6ce, { roughness: 0.5 }));
  const mcbBackplate = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.03), mat(0x2a2d36));
  mcbBackplate.position.set(0, 0, 0.045);
  const mcbLever = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.05), mat(0xc93b32));
  mcbLever.position.set(0, 0.02, 0.075);
  mcbLever.rotation.x = -0.55; // ON
  const mcbLidPivot = new THREE.Group();
  mcbLidPivot.position.set(-0.15, 0, 0.06);
  const mcbLid = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.36, 0.028), mat(0xc7c4bc));
  mcbLid.position.set(0.15, 0, 0);
  const mcbLabel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.032), mat(0xba433a));
  mcbLabel.position.set(0.15, 0.11, 0.005);
  mcbLidPivot.add(mcbLid, mcbLabel);
  mcbLidPivot.rotation.y = -Math.PI * 0.55;
  mcbGroup.add(mcbBox, mcbBackplate, mcbLever, mcbLidPivot);
  mcbGroup.position.set(-1.02, 1.56, -7.68);
  scene.add(mcbGroup);

  const sinkCab = new THREE.Group();
  const skBody = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.86, 0.62), mat(0x9a8f82));
  skBody.position.y = 0.43;
  const skBasin = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.42), mat(0xb8c0c8, { metalness: 0.4 }));
  skBasin.position.set(0, 0.88, 0);
  const skFaucet = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 8), mat(0xc8cfd6, { metalness: 0.5 }));
  skFaucet.position.set(0, 0.98, -0.18);
  sinkCab.add(skBody, skBasin, skFaucet);
  sinkCab.position.set(1.22, 0, -7.36);
  scene.add(sinkCab);
  addBoxCollider(1.22, -7.36, 1.4, 0.68);

  const diningGroup = new THREE.Group();
  const dtTop = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.07, 0.86), mWoodWarm);
  dtTop.position.y = 0.78;
  [[-0.64, -0.36], [0.64, -0.36], [-0.64, 0.36], [0.64, 0.36]].forEach(([lx, lz]) => {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.76, 0.07), mWoodDark);
    l.position.set(lx, 0.38, lz);
    diningGroup.add(l);
  });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.025, 14), mat(0xeae6dc));
  plate.position.set(-0.22, 0.83, 0.08);
  diningGroup.add(dtTop, plate);
  diningGroup.position.set(-1.15, 0, -5.55);
  scene.add(diningGroup);
  addBoxCollider(-1.15, -5.55, 1.48, 0.92);

  // === WC (EXACT Bab 4) ===
  const wcMirror = new THREE.Group();
  wcMirror.add(
    new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.76, 0.62), mat(0xe2e8ec)),
    new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.66, 0.52), mat(0x9cb4c9, { roughness: 0.1, metalness: 0.7 })),
  );
  wcMirror.position.set(2.49, 1.56, -3.1);
  scene.add(wcMirror);

  const wcSink = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.56), mat(0xeaf0f3, { roughness: 0.35 }));
  wcSink.position.set(2.69, 0.84, -3.1);
  const wcSinkPed = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.78, 10), mat(0xe2e8ec));
  wcSinkPed.position.set(2.66, 0.39, -3.1);
  const wcSinkTap = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 8), mat(0xc8cfd6, { metalness: 0.55 }));
  wcSinkTap.position.set(2.55, 0.98, -3.1);
  scene.add(wcSink, wcSinkPed, wcSinkTap);
  addBoxCollider(2.69, -3.1, 0.48, 0.6);

  const toilet = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.58), mat(0xe6ebee));
  toilet.position.set(3.45, 0.22, -4.38);
  const toiletTank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.2), mat(0xe6ebee));
  toiletTank.position.set(3.45, 0.62, -4.58);
  scene.add(toilet, toiletTank);
  addBoxCollider(3.45, -4.42, 0.52, 0.66);

  const tubMat = mat(0xf0f4f7, { roughness: 0.28, metalness: 0.08 });
  const tubInnerMat = mat(0xd8e2e8, { roughness: 0.3 });
  const chromeMat = mat(0xcfd6de, { roughness: 0.22, metalness: 0.72 });
  const bathtubGroup = new THREE.Group();
  const tubFloor = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 1.78), tubInnerMat);
  tubFloor.position.y = 0.07;
  const tubFront = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 1.78), tubMat);
  tubFront.position.set(-0.37, 0.28, 0);
  const tubBack = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 1.78), tubMat);
  tubBack.position.set(0.37, 0.28, 0);
  const tubEndN = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.56, 0.12), tubMat);
  tubEndN.position.set(0, 0.28, -0.83);
  const tubEndS = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.56, 0.12), tubMat);
  tubEndS.position.set(0, 0.28, 0.83);
  const tubSpout = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.16), chromeMat);
  tubSpout.position.set(0, 0.68, -0.78);
  const shPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.35, 8), chromeMat);
  shPipe.position.set(0, 1.35, -0.84);
  const shHead = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.075, 0.08, 10), chromeMat);
  shHead.position.set(0, 1.98, -0.72);
  shHead.rotation.x = 0.45;
  bathtubGroup.add(tubFloor, tubFront, tubBack, tubEndN, tubEndS, tubSpout, shPipe, shHead);
  bathtubGroup.position.set(5.48, 0, -3.82);
  scene.add(bathtubGroup);
  addBoxCollider(5.48, -3.82, 0.9, 1.84);

  const showerCurtain = new THREE.Group();
  const shRod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.85, 8), chromeMat);
  shRod.rotation.x = Math.PI / 2;
  shRod.position.set(5.02, 2.12, -3.82);
  const shCloth = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.92, 1.28), mat(0xd8e8ee, { roughness: 0.7 }));
  shCloth.position.set(5.02, 1.12, -3.55);
  showerCurtain.add(shRod, shCloth);
  scene.add(showerCurtain);

  // === RUANG KELUARGA (EXACT Bab 4) ===
  const sofaGroup = new THREE.Group();
  const sofaSeat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 0.84), mat(0x645c7a));
  sofaSeat.position.y = 0.24;
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.58, 0.22), mat(0x554d69));
  sofaBack.position.set(0, 0.64, -0.32);
  const sofaArmL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.58, 0.84), mat(0x554d69));
  sofaArmL.position.set(-0.98, 0.42, 0);
  const sofaArmR = sofaArmL.clone();
  sofaArmR.position.x = 0.98;
  sofaGroup.add(sofaSeat, sofaBack, sofaArmL, sofaArmR);
  sofaGroup.position.set(2.55, 0, 2.55);
  scene.add(sofaGroup);
  addBoxCollider(2.55, 2.55, 2.18, 0.92);

  const coffeeTable = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.42, 0.62), mWoodWarm);
  coffeeTable.position.set(2.55, 0.21, 3.68);
  scene.add(coffeeTable);
  addBoxCollider(2.55, 3.68, 1.26, 0.68);

  const tvGroup = new THREE.Group();
  const tvStand = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.52, 0.46), mWoodDark);
  tvStand.position.y = 0.26;
  const tvScreen = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.68, 0.06), mat(0x161820, { roughness: 0.25 }));
  tvScreen.position.set(0, 0.92, 0);
  tvGroup.add(tvStand, tvScreen);
  tvGroup.position.set(2.55, 0, 5.02);
  scene.add(tvGroup);
  addBoxCollider(2.55, 5.02, 1.66, 0.52);

  const shoeRack = new THREE.Group();
  const srBody = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.54, 0.92), mWoodWarm);
  srBody.position.y = 0.27;
  const shoe1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.14), mat(0x2d3240));
  shoe1.position.set(0, 0.58, -0.22);
  const shoe2 = shoe1.clone();
  shoe2.position.z = -0.04;
  const shoe3 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.14), mat(0x8c4e5b));
  shoe3.position.set(0, 0.58, 0.2);
  shoeRack.add(srBody, shoe1, shoe2, shoe3);
  shoeRack.position.set(6.48, 0, 0.72);
  scene.add(shoeRack);
  addBoxCollider(6.48, 0.72, 0.44, 0.96);

  // Jendela Depan + FULL Walk-Home Neighborhood + City Skyline (EXACT Bab 4)
  const frontWindowGroup = mkWindowAssembly(6.78, 1.62, 3.8, Math.PI);

  const extWorldGroup = new THREE.Group();
  const extWorld = buildUnifiedSchoolAndNeighborhood(extWorldGroup, {
    closedWarung: true,
    showLobbyBeacon: false,
    bab4Exterior: true,
    openBaksoRuko,
  });
  extWorldGroup.position.set(19.4, 0, 54.4);
  scene.add(extWorldGroup);

  return {
    kX,
    kZ,
    colliders,
    wallMeshes,
    interactables,
    doors,
    roomLights,
    kamarLight,
    lorongLight,
    dapurLight,
    livingLight,
    porchLight,
    streetLight,
    backyardLight,
    frontDoorPivot: frontDoorState.pivot,
    frontDoorCol: frontDoorState.collider,
    kamarDoorPivot: kamarDoorState.pivot,
    gatePivot,
    bedGroup,
    closetGroup,
    kamarWindowGroup,
    frontWindowGroup,
    sofaGroup,
    smallCab,
    fridge,
    registerInteractable,
    dispose() {
      extWorld.dispose?.();
    },
  };
}
