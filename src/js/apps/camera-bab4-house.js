import * as THREE from 'three';
import {
  bab4WalkUi,
  bab4HouseObjects,
  blackoutConfig,
  intruderConfig,
  hideConfig,
  phoneRingEvent,
  bab4BlackoutChatAndCall,
  bab4PascaClues,
  bab4RenOutside,
  bab4ArchiveData,
  bab4LaptopEasterEgg,
} from '../../data/bab4-scenes.js';
import { loadStory, saveStory, addEvidence, applyFlagEffects, resumeChatWait } from '../story.js';
import { captureSnapshot, markChapterCompleted, saveChapterCheckpoint } from '../save-system.js';
import { bab5IntroData } from '../../data/bab5-scenes.js';
import { openWindow } from '../window-manager.js';
import { chatcatApp } from './chatcat.js';
import { requestSafePointerLock, createMouseLookFilter } from './pointer-lock-utils.js';
import {
  playClick,
  playFootstep,
  playFlashlightClick,
  playPowerOutage,
  startDrizzleAmbience,
  playBumpSfx,
  playDisconnectSfx,
  playBreathSfx,
  playGaspSfx,
  playPhoneRingSfx,
  playMcbFlipSfx,
  playVaultSfx,
  playGateAlarmSfx,
  playVibrate,
  startTenseAmbience,
  playJumpscareStinger,
} from '../sound.js';
import { openCatatanIkoModal } from './catatan-iko.js';
import { openArsipRekamanModal } from './arsip-rekaman.js';
import { openBab4LaptopEasterEggModal } from './bab4-laptop-egg.js';
import { buildUnifiedSchoolAndNeighborhood } from './school-world.js';
import { createBab4Intruder } from './bab4-intruder.js';
import { createRenHumanoid } from './humanoid.js';

const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, ...opts });

/**
 * Bab 4 — Tahap 1:
 * Mode kamera FIRST_PERSON_WALK (WASD + Mouse Look / Pointer Lock),
 * denah rumah 1 lantai lengkap:
 * - Kamar Iko (layout 100% konsisten dengan Bab 1–3 + halaman belakang di luar jendela),
 * - Lorong (1 tikungan ke dapur),
 * - Dapur (kulkas, meja makan H4, lemari kecil + Kotak MCB, wastafel H6),
 * - WC (kloset, wastafel + cermin, bathtub + tirai mandi H5),
 * - Ruang Keluarga (sofa + H3, meja, TV, rak sepatu di pinggir pintu keluar, pintu depan,
 *   jendela depan menghadap pagar rumah Iko + jalan & perumahan jalan pulang yang masih menyala).
 *
 * Semua material objek dunia memakai MeshStandardMaterial (siap untuk Blackout + Senter di Tahap 2).
 */
export function renderBab4HouseScene(body, rerender) {
  let destroyed = false;
  let story = loadStory();

  body.innerHTML = `
    <div class="cam-wrap b4-wrap">
      <canvas class="cam-canvas"></canvas>
      <div class="b4-dark-mask" data-b4-mask></div>
      <div class="b4-flash-flare" data-b4-flare hidden></div>
      <div class="b4-hide-slit" data-b4-slit hidden></div>
      <div class="b4-glare-flash" data-b4-glare hidden></div>
      <div class="cam-vignette b4-vignette"></div>

      <div class="cam-hud-top b4-hud-dim">
        <span class="cam-rec"><i class="cam-dot"></i> REC • ${(story.timeLabel || '21.30').replace('.', ':')}:03</span>
        <span class="b4-battery" data-b4-bat title="Baterai HP">
          <span class="b4-bat-icon"><span class="b4-bat-fill" data-b4-batfill></span></span>
          <span class="b4-bat-pct" data-b4-batpct>62%</span>
        </span>
        <button class="cam-arsip-btn" type="button" data-b4-arsip title="${bab4ArchiveData.title}">📼 ${bab4ArchiveData.buttonLabel}</button>
        <button class="cam-catatan-btn" type="button" title="Catatan Iko">📓</button>
      </div>
      <div class="cam-id-tag b4-hud-dim" data-b4-camtag>${bab4WalkUi.camLabel}</div>

      <div class="b4-objective" data-b4-obj></div>

      <div class="b4-noise-wrap" data-b4-noisewrap title="Indikator Suara">
        <div class="b4-noise-bar"><div class="b4-noise-fill" data-b4-noisefill></div></div>
        <div class="b4-noise-lbl">${bab4WalkUi.noiseBarLabel}</div>
      </div>

      <div class="b4-crosshair" data-b4-cross></div>
      <div class="b4-prompt" data-b4-prompt hidden></div>
      <div class="b4-hold-wrap" data-b4-holdwrap hidden>
        <div class="b4-hold-fill" data-b4-holdfill></div>
      </div>

      <div class="b4-breath-wrap" data-b4-breathwrap hidden>
        <div class="b4-breath-label" data-b4-breathlabel>${bab4WalkUi.hideUi.breathLabel}</div>
        <div class="b4-breath-bar"><div class="b4-breath-fill" data-b4-breathfill></div></div>
        <div class="b4-breath-hint">${bab4WalkUi.hideUi.controlsHint}</div>
      </div>

      <div class="b4-phone-ring" data-b4-phone hidden>
        <div class="b4-phone-head">📞 ${bab4WalkUi.phoneRingUi.caller}</div>
        <div class="b4-phone-msgs">${bab4WalkUi.phoneRingUi.previewMsgs.map((m) => `<span>Ren: ${m}</span>`).join('')}</div>
        <div class="b4-phone-timer"><div class="b4-phone-tfill" data-b4-phonetfill></div></div>
        <div class="b4-phone-actions">
          <button type="button" class="b4-phone-btn" data-b4-silence>${bab4WalkUi.phoneRingUi.btnSilence}</button>
          <button type="button" class="b4-phone-btn warn" data-b4-answer>${bab4WalkUi.phoneRingUi.btnAnswer}</button>
        </div>
      </div>

      <button type="button" class="b4-faint-notif" data-b4-faint hidden>
        <div class="b4-faint-head">${bab4BlackoutChatAndCall.faintHeader}</div>
        <div class="b4-faint-msgs" data-b4-faintmsgs></div>
        <div class="b4-faint-hint">${bab4BlackoutChatAndCall.phoneHint}</div>
      </button>

      <div class="b4-call-modal" data-b4-callmodal hidden>
        <div class="b4-call-card">
          <div class="b4-call-title" data-b4-calltitle></div>
          <div class="b4-call-log" data-b4-calllog></div>
          <div class="b4-call-slip-res" data-b4-callslipres hidden></div>
          <div class="b4-call-btns" data-b4-callbtns></div>
        </div>
      </div>

      <div class="b4-lock-overlay" data-b4-lock>
        <div class="b4-lock-box">
          <div class="b4-lock-title" data-b4-lock-title></div>
          <div class="b4-lock-hint">${bab4WalkUi.clickToLock}</div>
          <button class="b4-assist-btn" type="button" data-b4-assist>${bab4WalkUi.assistLabelOff}</button>
        </div>
      </div>

      <div class="b4-caught-overlay" data-b4-caught hidden>
        <div class="b4-caught-box">
          <div class="b4-caught-title">${bab4WalkUi.caughtOverlay.title}</div>
          <div class="b4-caught-sub">${bab4WalkUi.caughtOverlay.sub}</div>
        </div>
      </div>

      <div class="b4-ending-overlay" data-b4-ending hidden>
        <div class="b4-ending-box">
          <div class="b4-ending-title">${bab4RenOutside.endingTitle}</div>
          <div class="b4-ending-sub">${bab4RenOutside.endingSub}</div>
          <div class="b4-ending-watch" data-b4-endwatch hidden>${bab4RenOutside.nightWatchFlash}</div>
          <button type="button" class="b4-call-btn primary" data-b4-nextbab5>${bab5IntroData.continueFromBab4Btn}</button>
          <button type="button" class="b4-call-btn" data-b4-endbtn>${bab4RenOutside.closeBtn}</button>
        </div>
      </div>

      <div class="cam-vn b4-vn" hidden>
        <div class="cam-vn-name" data-b4-vnname>${bab4WalkUi.speaker}</div>
        <div class="cam-vn-text"></div>
      </div>
    </div>`;

  const wrap = body.querySelector('.cam-wrap');
  const canvas = body.querySelector('.cam-canvas');
  const maskEl = body.querySelector('[data-b4-mask]');
  const flareEl = body.querySelector('[data-b4-flare]');
  const slitEl = body.querySelector('[data-b4-slit]');
  const glareEl = body.querySelector('[data-b4-glare]');
  const batEl = body.querySelector('[data-b4-bat]');
  const batFillEl = body.querySelector('[data-b4-batfill]');
  const batPctEl = body.querySelector('[data-b4-batpct]');
  const camTagEl = body.querySelector('[data-b4-camtag]');
  const objEl = body.querySelector('[data-b4-obj]');
  const noiseFillEl = body.querySelector('[data-b4-noisefill]');
  const crossEl = body.querySelector('[data-b4-cross]');
  const promptEl = body.querySelector('[data-b4-prompt]');
  const holdWrapEl = body.querySelector('[data-b4-holdwrap]');
  const holdFillEl = body.querySelector('[data-b4-holdfill]');
  const breathWrapEl = body.querySelector('[data-b4-breathwrap]');
  const breathLabelEl = body.querySelector('[data-b4-breathlabel]');
  const breathFillEl = body.querySelector('[data-b4-breathfill]');
  const phoneEl = body.querySelector('[data-b4-phone]');
  const phoneTFillEl = body.querySelector('[data-b4-phonetfill]');
  const faintNotifEl = body.querySelector('[data-b4-faint]');
  const faintMsgsEl = body.querySelector('[data-b4-faintmsgs]');
  const callModalEl = body.querySelector('[data-b4-callmodal]');
  const callTitleEl = body.querySelector('[data-b4-calltitle]');
  const callLogEl = body.querySelector('[data-b4-calllog]');
  const callSlipResEl = body.querySelector('[data-b4-callslipres]');
  const callBtnsEl = body.querySelector('[data-b4-callbtns]');
  const lockOverlay = body.querySelector('[data-b4-lock]');
  const lockTitle = body.querySelector('[data-b4-lock-title]');
  const assistBtn = body.querySelector('[data-b4-assist]');
  const caughtOverlay = body.querySelector('[data-b4-caught]');
  const endingOverlay = body.querySelector('[data-b4-ending]');
  const endWatchEl = body.querySelector('[data-b4-endwatch]');
  body.querySelector('[data-b4-nextbab5]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    playClick();
    const sCur = loadStory();
    const nextB5 = {
      ...sCur,
      chapter: 5,
      phase: 'REN_DI_AMBANG_PINTU',
      timeLabel: bab5IntroData.timeLabel,
      timeOfDay: 'night',
      ptr: 0,
      waiting: 'bab5_main',
      unread: false,
      done: false,
      slept: false,
      log: [],
    };
    saveStory(nextB5);
    saveChapterCheckpoint('bab5', 'Bab 5: Pilihan');
    destroyed = true;
    rerender?.();
  });
  body.querySelector('[data-b4-endbtn]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    playClick();
    openWindow(chatcatApp);
  });
  const vnBox = body.querySelector('.cam-vn');
  const vnNameEl = body.querySelector('[data-b4-vnname]');
  const vnText = body.querySelector('.cam-vn-text');

  body.querySelector('.cam-catatan-btn').onclick = (e) => {
    e.stopPropagation();
    document.exitPointerLock?.();
    openCatatanIkoModal(wrap);
  };
  body.querySelector('[data-b4-arsip]').onclick = (e) => {
    e.stopPropagation();
    document.exitPointerLock?.();
    openArsipRekamanModal(wrap);
  };

  // ---------- Persistent Objective Banner (selalu tampil redup biar player tidak lupa langkah berikutnya!) ----------
  let objTimer = null;
  const showObjective = (text) => {
    if (!objEl || !text) return;
    clearTimeout(objTimer);
    objEl.textContent = `• ${text}`;
    objEl.classList.add('visible', 'pulse');
    objTimer = setTimeout(() => {
      objEl.classList.remove('pulse');
    }, 2200);
  };
  showObjective(bab4WalkUi.initialObjective);

  // ---------- Caption / Voice line Iko ----------
  let vnTimer = null;
  let lastHideHintAt = 0;
  const showLine = (text, speaker = bab4WalkUi.speaker, durationMs = 4200) => {
    if (!text) return;
    clearTimeout(vnTimer);
    if (vnNameEl) vnNameEl.textContent = speaker;
    vnText.textContent = text;
    vnBox.hidden = false;
    vnTimer = setTimeout(() => {
      vnBox.hidden = true;
    }, durationMs);
  };
  // Brief 2-second hiding hint with 10-second cooldown — NEVER touches the persistent Objective banner!
  const showBriefHideHint = (text, speaker = bab4WalkUi.speaker) => {
    const nowMs = Date.now();
    if (nowMs - lastHideHintAt < 10000) return;
    lastHideHintAt = nowMs;
    showLine(text, speaker, 2000);
  };

  // ---------- Three.js Setup ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(blackoutConfig.fogColor);
  scene.fog = new THREE.FogExp2(blackoutConfig.fogColor, blackoutConfig.fogDensity);

  const EYE_Y = 1.54;
  const PLAYER_R = 0.28;
  const camera = new THREE.PerspectiveCamera(66, 16 / 10, 0.08, 150);
  // Spawn outside front door if jumping straight into TEMUI_REN via debug, otherwise inside Kamar Iko
  if (story.phase === 'TEMUI_REN' || story.phase === 'REN_DI_DEPAN') {
    camera.position.set(5.45, EYE_Y, 2.05);
  } else {
    camera.position.set(-2.3, EYE_Y, -1.65);
  }
  camera.rotation.order = 'YXZ';
  let yaw = -Math.PI / 2;
  let pitch = -0.02;
  scene.add(camera);

  // Flashlight SpotLight attached directly to camera (aimed dead center at crosshair!)
  const flashlight = new THREE.SpotLight(
    0xfff5e4,
    0,
    blackoutConfig.flashlight.distance,
    blackoutConfig.flashlight.angle,
    blackoutConfig.flashlight.penumbra,
    blackoutConfig.flashlight.decay,
  );
  flashlight.position.set(0, -0.03, 0);
  const flashTarget = new THREE.Object3D();
  flashTarget.position.set(0, -0.03, -4);
  camera.add(flashlight, flashTarget);
  flashlight.target = flashTarget;

  // Ambient + room lights (default 0 in Blackout mode; enabled during intro flicker, MCB restore, or debug bright!)
  const ambientLight = new THREE.AmbientLight(0xb8b2d4, blackoutConfig.ambient);
  scene.add(ambientLight);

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
  addRoomLight(2.4, 2.75, -0.7, 0xd8dcff, 0.85, 8.0);  // Lorong
  addRoomLight(0.9, 2.75, -3.0, 0xd8dcff, 0.7, 6.5);   // Belokan Lorong
  addRoomLight(-0.3, 2.75, -6.0, 0xfff0d4, 1.0, 8.5);  // Dapur
  addRoomLight(4.2, 2.75, -3.2, 0xdff2ff, 0.9, 7.0);   // WC
  addRoomLight(3.4, 2.75, 2.8, 0xffe4d0, 1.05, 9.5);   // Ruang Keluarga

  // Outdoor streetlight & backyard spill (0 in blackout so only flashlight beam + emissive neighbor windows read inside mask!)
  const streetLight = new THREE.PointLight(0xffe19c, 0, 18, 1.2);
  streetLight.position.set(12.2, 4.6, 3.8);
  scene.add(streetLight);
  const backyardLight = new THREE.PointLight(0xaec6f0, 0, 15, 1.4);
  backyardLight.position.set(-8.2, 3.3, -1.65);
  scene.add(backyardLight);
  // Warm front porch light that softly illuminates Ren waiting outside during REN_DI_DEPAN / TEMUI_REN!
  const renPorchLight = new THREE.PointLight(0xffe5bd, 0, 9.5, 1.3);
  renPorchLight.position.set(7.45, 2.48, 2.1);
  scene.add(renPorchLight);

  // ---------- Colliders, Walls & Interactables Registry ----------
  const H = 3.0;
  const WALL_T = 0.14;
  const colliders = [];
  const wallMeshes = [];
  const interactables = [];
  const interactMap = new Map();

  const addCollider = (minX, maxX, minZ, maxZ, id = null, isWall = false) => {
    const c = { minX, maxX, minZ, maxZ, id, isWall, active: true };
    colliders.push(c);
    return c;
  };

  const addBoxCollider = (cx, cz, w, d, id = null, isWall = false) =>
    addCollider(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, id, isWall);

  const registerInteractable = (id, obj) => {
    interactMap.set(id, obj);
    obj.traverse((child) => {
      if (child.isMesh) {
        child.userData.interactId = id;
        interactables.push(child);
      }
    });
    return obj;
  };

  // Materials (100% MeshStandardMaterial — zero MeshBasicMaterial on world geometry!)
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
  const mTrim = mat(0x3f3159);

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

  // ---------- 1. FLOORS & CEILINGS FOR ALL 5 ROOMS (Bagian 5.2) ----------
  // Kamar Iko (X: -5.2..0.0, Z: -4.2..+0.6) -> exact 5.2m x 4.8m replica of Bab 1-3 bedroom!
  addFloorCeil(-5.2, 0.0, -4.2, 0.6, mFloorWood, mCeilingKamar);
  addFloorCeil(0.0, 6.4, -1.6, 0.2, mFloorTile);    // Lorong utama (Timur-Barat)
  addFloorCeil(0.0, 1.8, -4.2, -1.6, mFloorTile);   // Lorong belokan (ke Dapur)
  addFloorCeil(-2.6, 2.2, -7.8, -4.2, mFloorTile);  // Dapur
  addFloorCeil(2.4, 6.0, -4.8, -1.6, mFloorWc);     // WC
  addFloorCeil(0.0, 6.8, 0.2, 5.4, mFloorTile);     // Ruang Keluarga

  // ---------- 2. WALLS & DOORWAY OPENINGS ----------
  // --- Kamar Iko (X: -5.2..0.0, Z: -4.2..+0.6) ---
  addWall(-5.2, -4.2, 0.0, -4.2, mWallKamarAcc); // North wall (behind bed & closet; also South-West wall of Dapur!)
  addWall(-5.2, 0.6, 0.0, 0.6, mWallKamar);      // South wall (behind study desk, photo & AC!)
  // West wall with exact Bab 1-3 window opening (Z: -2.36..-0.94, center Z = -1.65, Y: 1.0..2.24)
  addWall(-5.2, -4.2, -5.2, -2.36, mWallKamar, { collide: false });
  addWall(-5.2, -0.94, -5.2, 0.6, mWallKamar, { collide: false });
  addWall(-5.2, -2.36, -5.2, -0.94, mWallKamar, { y0: 0, y1: 1.0, collide: false });
  addWall(-5.2, -2.36, -5.2, -0.94, mWallKamar, { y0: 2.24, y1: H, collide: false });
  addBoxCollider(-5.2, -1.8, WALL_T, 4.8);
  // East wall (X = 0.0): bedroom doorway at Z: -1.03..-0.07 (center Z = -0.55, opening directly into Lorong!)
  addWall(0.0, -4.2, 0.0, -1.03, mWallKamarAcc); // Also serves as West wall of Lorong North bend!
  addWall(0.0, -0.07, 0.0, 0.6, mWallKamarAcc);
  addWall(0.0, -1.03, 0.0, -0.07, mWallKamarAcc, { y0: 2.2, y1: H, collide: false });

  // --- Lorong (Main E-W X: 0..6.4, Z: -1.6..0.2; North bend X: 0..1.8, Z: -4.2..-1.6) ---
  // South wall w/ wide archway to Ruang Keluarga (X: 1.8..3.4)
  addWall(0.0, 0.2, 1.8, 0.2, mWallHall);
  addWall(3.4, 0.2, 6.4, 0.2, mWallHall);
  addWall(1.8, 0.2, 3.4, 0.2, mWallHall, { y0: 2.35, y1: H, collide: false });
  // East end of Lorong
  addWall(6.4, -1.6, 6.4, 0.2, mWallHall);
  // North wall of Lorong w/ open bend (X: 0..1.8) and WC doorway (X: 3.7..4.7)
  addWall(1.8, -1.6, 3.7, -1.6, mWallHall);
  addWall(4.7, -1.6, 6.4, -1.6, mWallHall);
  addWall(3.7, -1.6, 4.7, -1.6, mWallHall, { y0: 2.2, y1: H, collide: false });
  // North bend East wall (West wall X=0 already covered by Kamar Iko East wall!)
  addWall(1.8, -4.2, 1.8, -1.6, mWallHall);
  addWall(0.0, -4.2, 1.8, -4.2, mWallHall, { y0: 2.4, y1: H, collide: false });

  // --- Dapur (X: -2.6..+2.2, Z: -7.8..-4.2) ---
  addWall(-2.6, -7.8, 2.2, -7.8, mWallDapur);
  addWall(-2.6, -7.8, -2.6, -4.2, mWallDapur);
  addWall(2.2, -7.8, 2.2, -4.2, mWallDapur);
  addWall(1.8, -4.2, 2.2, -4.2, mWallDapur); // West half (-2.6..0.0) already covered by Kamar North wall!

  // --- WC (X: +2.4..+6.0, Z: -4.8..-1.6) ---
  addWall(2.4, -4.8, 6.0, -4.8, mWallWc);
  addWall(2.4, -4.8, 2.4, -1.6, mWallWc);
  addWall(6.0, -4.8, 6.0, -1.6, mWallWc);

  // --- Ruang Keluarga (X: 0.0..+6.8, Z: +0.2..+5.4) ---
  addWall(0.0, 0.6, 0.0, 5.4, mWallLiving);
  addWall(0.0, 5.4, 6.8, 5.4, mWallLiving);
  addWall(6.4, 0.2, 6.8, 0.2, mWallLiving);
  // East wall w/ OPENABLE Front Door (Z: 1.37..2.33) & Front Window (Z: 3.1..4.5, Y: 1.0..2.24)
  addWall(6.8, 0.2, 6.8, 1.37, mWallLiving);
  addWall(6.8, 1.37, 6.8, 2.33, mWallLiving, { y0: 2.2, y1: H, collide: false });
  addWall(6.8, 2.33, 6.8, 3.1, mWallLiving, { collide: false });
  addWall(6.8, 4.5, 6.8, 5.4, mWallLiving, { collide: false });
  addWall(6.8, 3.1, 6.8, 4.5, mWallLiving, { y0: 0, y1: 1.0, collide: false });
  addWall(6.8, 3.1, 6.8, 4.5, mWallLiving, { y0: 2.24, y1: H, collide: false });
  addBoxCollider(6.8, 3.865, WALL_T, 3.07, null, true); // Z: 2.33..5.4

  // ---------- 3. HINGED INTERACTIVE DOORS (Kamar, WC & Pintu Depan!) ----------
  const doors = new Map();
  const makeHingedDoor = (id, { x, z, width = 0.96, axis = 'z', openAngle = Math.PI * 0.48, color = 0x574169 }) => {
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
    scene.add(pivot);
    registerInteractable(id, pivot);

    const col = axis === 'z'
      ? addBoxCollider(x, z + width / 2, 0.18, width, id)
      : addBoxCollider(x + width / 2, z, width, 0.18, id);

    const state = { id, pivot, open: false, angle: 0, openAngle, collider: col };
    doors.set(id, state);
    return state;
  };

  // Kamar door hinges at (0, -1.03), spans Z: -1.03..-0.07, swings cleanly into Kamar
  makeHingedDoor('kamar_pintu', { x: 0.0, z: -1.03, width: 0.96, axis: 'z', openAngle: -Math.PI * 0.48, color: 0x574169 });
  // WC door hinges at (3.72, -1.6), spans X: 3.72..4.68, swings cleanly into WC
  makeHingedDoor('wc_pintu', { x: 3.72, z: -1.6, width: 0.96, axis: 'x', openAngle: Math.PI * 0.48, color: 0x627c85 });
  // Pintu Depan hinges at (6.8, 1.37), spans Z: 1.37..2.33, swings cleanly into Ruang Keluarga (allows looping outside!)
  makeHingedDoor('rg_pintu_depan', { x: 6.8, z: 1.37, width: 0.96, axis: 'z', openAngle: -Math.PI * 0.48, color: 0x7a5b44 });

  // ---------- 4. ROOM FURNISHINGS & INTERACTIVE OBJECTS (Bagian 5.3 & 5.4) ----------

  // === KAMAR IKO (EXACT 180° REPLICA OF BAB 1–3 BEDROOM: x = -2.6 - xOld, z = -1.8 - zOld) ===
  const kX = (xOld) => -2.6 - xOld;
  const kZ = (zOld) => -1.8 - zOld;

  // Rug (Bab 1-3: 0.35, 0.01, 0.1)
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.8), mat(0xd8b4e2));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(kX(0.35), 0.01, kZ(0.1));
  scene.add(rug);

  // 1. BED + H1 (Kolong kasur) — Bab 1-3: (-1.55, y, 1.05), headboard at zOld = 2.14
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
  registerInteractable('H1', bedGroup);

  // 2. CLOSET / LEMARI PAKAIAN (H2) — exact Bab 1-3 louvered 2-door closet at (1.35, 0, 2.03)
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
  registerInteractable('H2', closetGroup);

  // 3. STUDY DESK (`kamar_meja`) + LAPTOP + BOOKS + MUG + LAMP + CHAIR — exact Bab 1-3 coords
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
  registerInteractable('kamar_meja', deskGroup);

  // 3b. LAPTOP (`kamar_laptop`) — terpisah agar bisa jadi Easter Egg Folder "ren" saat PASCA_GELAP + listrik nyala (Bagian 3.1 & 10)
  const laptopGroup = new THREE.Group();
  const lapBase = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.025, 0.34), mat(0xd8cef0));
  lapBase.position.set(kX(0.38), 0.875, kZ(-1.86));
  const lapLid = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.32, 0.02), mat(0xc6b6e8));
  lapLid.position.set(kX(0.38), 1.03, kZ(-2.02));
  lapLid.rotation.x = -0.22;
  const lapScreenMat = mat(0x1b182a, { emissive: 0x7b6eb8, emissiveIntensity: 0, roughness: 0.3 });
  const lapScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.43, 0.27), lapScreenMat);
  lapScreen.position.set(kX(0.38), 1.03, kZ(-2.008));
  lapScreen.rotation.x = -0.22;
  lapScreen.rotation.y = Math.PI;
  const lapHit = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.38, 0.42),
    mat(0xffffff, { transparent: true, opacity: 0.01 }),
  );
  lapHit.position.set(kX(0.38), 1.02, kZ(-1.88));
  laptopGroup.add(lapBase, lapLid, lapScreen, lapHit);
  scene.add(laptopGroup);
  registerInteractable('kamar_laptop', laptopGroup);

  // 4. DRAWER (`kamar_laci`) — Bab 1-3: (1.16, 0.42, -1.92)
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
  registerInteractable('kamar_laci', drawerGroup);

  // 5. FRAMED PHOTO (`kamar_foto`) — Bab 1-3: (0.38, 1.72, -2.37)
  const photoGroup = new THREE.Group();
  photoGroup.add(
    new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.04), mat(0xf2b8dc)),
    new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.05), mat(0xc7b8e8)),
  );
  photoGroup.position.set(kX(0.38), 1.72, kZ(-2.31));
  scene.add(photoGroup);
  registerInteractable('kamar_foto', photoGroup);

  // 5b. SCISSORS (`kamar_gunting`) on Iko's study desk (used to cut tied MCB rope in Dapur!)
  const scissorsGroup = new THREE.Group();
  const bladeMat = mat(0xd8e0e8, { roughness: 0.25, metalness: 0.78 });
  const scHandleMat = mat(0xe88cb5, { roughness: 0.5 });
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, 0.022), bladeMat);
  blade1.position.set(0.05, 0.01, -0.008);
  blade1.rotation.y = 0.14;
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, 0.022), bladeMat);
  blade2.position.set(0.05, 0.014, 0.008);
  blade2.rotation.y = -0.14;
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.008, 6, 12), scHandleMat);
  ring1.rotation.x = Math.PI / 2;
  ring1.position.set(-0.045, 0.012, -0.024);
  const ring2 = ring1.clone();
  ring2.position.z = 0.024;
  // Slightly larger invisible hitbox so picking up scissors in the dark is effortless!
  const scHit = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.12, 0.22),
    mat(0xffffff, { transparent: true, opacity: 0.01 }),
  );
  scHit.position.set(0.02, 0.05, 0);
  scissorsGroup.add(blade1, blade2, ring1, ring2, scHit);
  scissorsGroup.position.set(kX(0.1), 0.865, kZ(-1.62));
  scissorsGroup.rotation.y = 0.45;
  scene.add(scissorsGroup);
  registerInteractable('kamar_gunting', scissorsGroup);

  // 6. SCHOOLBAG (`kamar_tas`) + cat keychain — Bab 1-3: (-0.66, 0.01, -1.86)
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
  registerInteractable('kamar_tas', bagGroup);

  // AC box above bag/door side — Bab 1-3: (-1.35, 2.55, -2.28)
  const acBox = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.24, 0.22), mat(0xe6dcfb));
  acBox.position.set(kX(-1.35), 2.55, kZ(-2.22));
  scene.add(acBox);

  // 7. WINDOW (`kamar_jendela`) + Curtains + EXACT BACKYARD outside West wall (X = -5.18, Z = -1.65)
  const mkWindowAssembly = (id, x, y, z, ry) => {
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
    registerInteractable(id, g);
    return g;
  };
  mkWindowAssembly('kamar_jendela', -5.18, 1.62, kZ(-0.15), 0);

  // Bagian 7.9 — 4 Objek Petunjuk Baru di Kamar Iko saat PASCA_GELAP (muncul setelah penyusup pergi / kabur)
  const pascaClueGroup = new THREE.Group();
  // 1. Gerendel jendela rusak (`pasca_gerendel`) — logam miring / dicongkel di sisi kusen jendela
  const gerendelGroup = new THREE.Group();
  const grBase = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.08), mat(0x9ca4b0, { metalness: 0.65, roughness: 0.35 }));
  const grPin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.12), mat(0xc4ccd6, { metalness: 0.7 }));
  grPin.rotation.x = 0.65; // Bengkok / dicongkel!
  grPin.position.set(0.02, 0.02, 0.05);
  const grHit = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.24), mat(0xffffff, { transparent: true, opacity: 0.01 }));
  gerendelGroup.add(grBase, grPin, grHit);
  gerendelGroup.position.set(-5.09, 1.54, kZ(-0.15) - 0.12);
  pascaClueGroup.add(gerendelGroup);
  registerInteractable('pasca_gerendel', gerendelGroup);

  // 2. Sobekan kain hitam (`pasca_kain`) — tersangkut di kusen bawah jendela
  const kainGroup = new THREE.Group();
  const kainMain = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.11), mat(0x16171d, { roughness: 0.95 }));
  kainMain.rotation.z = 0.28;
  const kainTail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.06), mat(0x1e2028, { roughness: 0.95 }));
  kainTail.position.set(0.02, -0.07, 0.04);
  kainTail.rotation.x = 0.35;
  const kainHit = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.24), mat(0xffffff, { transparent: true, opacity: 0.01 }));
  kainGroup.add(kainMain, kainTail, kainHit);
  kainGroup.position.set(-5.06, 1.02, kZ(-0.15) + 0.42);
  pascaClueGroup.add(kainGroup);
  registerInteractable('pasca_kain', kainGroup);

  // 3. Gantungan kucing kembar (`pasca_gantungan`) — jatuh di lantai dekat jendela
  const gantunganGroup = new THREE.Group();
  const kcHead = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mat(0xffbfd9, { roughness: 0.5 }));
  const kcEarL = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.036, 4), mat(0xffbfd9));
  kcEarL.position.set(-0.025, 0.048, 0);
  const kcEarR = kcEarL.clone();
  kcEarR.position.x = 0.025;
  const kcRing = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.004, 6, 10), mat(0xd8dde6, { metalness: 0.8 }));
  kcRing.position.set(0, 0.072, 0);
  const kcHit = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.28), mat(0xffffff, { transparent: true, opacity: 0.01 }));
  kcHit.position.y = 0.05;
  gantunganGroup.add(kcHead, kcEarL, kcEarR, kcRing, kcHit);
  gantunganGroup.position.set(-4.58, 0.055, kZ(-0.15) + 0.24);
  pascaClueGroup.add(gantunganGroup);
  registerInteractable('pasca_gantungan', gantunganGroup);

  // 4. Catatan di sela jendela (`pasca_catatan`) — kertas kecil terselip di sisi kanan bingkai jendela
  const catatanGroup = new THREE.Group();
  const catPaper = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 0.12), mat(0xfff5dc, { roughness: 0.8 }));
  catPaper.rotation.y = 0.22;
  const catHit = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.22), mat(0xffffff, { transparent: true, opacity: 0.01 }));
  catatanGroup.add(catPaper, catHit);
  catatanGroup.position.set(-5.08, 1.38, kZ(-0.15) + 0.62);
  pascaClueGroup.add(catatanGroup);
  registerInteractable('pasca_catatan', catatanGroup);

  pascaClueGroup.visible = story.phase === 'PASCA_GELAP' || story.phase === 'REN_DI_DEPAN';
  scene.add(pascaClueGroup);
  // Curtain rod & slightly parted pink curtains (matches Bab 1-3!)
  const kRod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.85, 8), mat(0x4a3963));
  kRod.rotation.x = Math.PI / 2;
  kRod.position.set(-5.05, 2.36, kZ(-0.15));
  const kCurtL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.52, 0.45), mat(0xf3c6e4));
  kCurtL.position.set(-5.05, 1.58, kZ(-0.15) - 0.62);
  const kCurtR = kCurtL.clone();
  kCurtR.position.z = kZ(-0.15) + 0.62;
  scene.add(kRod, kCurtL, kCurtR);

  // Continuous walkable Backyard + South Side Yard + Gapless 360° Perimeter Fences + Interactive Front Gate!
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

  // 1. West backyard wall (X = -10.5, Z: -4.2..+7.45 — flush from North fence to South fence!)
  const byFence = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.85, 11.75), yardFenceMat);
  byFence.position.set(-10.5, 0.92, 1.625);
  const byFenceCap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 11.85), yardCapMat);
  byFenceCap.position.set(-10.5, 1.88, 1.625);
  addBoxCollider(-10.5, 1.625, 0.3, 11.85, null, true);

  // 2. North backyard wall (Z = -4.2, X: -10.5..-5.2 — meets Kamar Iko North-West corner with ZERO gap!)
  const northYardFence = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.85, 0.22), yardFenceMat);
  northYardFence.position.set(-7.85, 0.92, -4.2);
  const northYardCap = new THREE.Mesh(new THREE.BoxGeometry(5.45, 0.1, 0.3), yardCapMat);
  northYardCap.position.set(-7.85, 1.88, -4.2);
  addBoxCollider(-7.85, -4.2, 5.5, 0.3, null, true);

  // 3. South yard perimeter wall (Z = +7.45, X: -10.5..+8.75 — meets West & East fences flush!)
  const southYardFence = new THREE.Mesh(new THREE.BoxGeometry(19.35, 1.75, 0.22), yardFenceMat);
  southYardFence.position.set(-0.88, 0.875, 7.45);
  const southYardCap = new THREE.Mesh(new THREE.BoxGeometry(19.45, 0.1, 0.3), yardCapMat);
  southYardCap.position.set(-0.88, 1.78, 7.45);
  addBoxCollider(-0.88, 7.45, 19.45, 0.3, null, true);

  // 4. North front-yard wall (Z = +0.15, X: 6.8..8.75 — meets Ruang Keluarga & East front fence flush!)
  const northFrontFence = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.45, 0.2), ikoBrickMat);
  northFrontFence.position.set(7.78, 0.72, 0.15);
  addBoxCollider(7.78, 0.15, 2.1, 0.28, null, true);

  // 5. East Front Fence along X = 8.75 (Z: 0.15..1.98 and Z: 3.38..7.45) + Interactive Hinged Iron Gate (Z: 2.04..3.32)!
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
  // Mailbox & alarm sensor box on gate pillar!
  const alarmBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.12), mat(0x3a3f4a));
  alarmBox.position.set(8.75, 1.35, 1.86);
  const alarmLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.04, 0.04),
    mat(0xff2e44, { emissive: 0xff2233, emissiveIntensity: 0.75 }),
  );
  alarmLed.position.set(8.67, 1.38, 1.86);

  // Hinged Interactive Iron Front Gate (`yard_gerbang`) — opening it triggers loud alarm & fast chaser pursuit!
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
  // Transparent hitbox across gate bars so aiming anywhere on the iron gate hits it cleanly!
  const gateHit = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 1.28, gateWidth),
    mat(0x222222, { transparent: true, opacity: 0.01 }),
  );
  gateHit.position.set(0, 0.72, gateWidth / 2);
  gatePivot.add(gateHit);
  scene.add(gatePivot);
  registerInteractable('yard_gerbang', gatePivot);
  const gateCol = addBoxCollider(8.75, 2.04 + gateWidth / 2, 0.24, gateWidth, 'yard_gerbang');
  doors.set('yard_gerbang', {
    id: 'yard_gerbang',
    pivot: gatePivot,
    open: false,
    angle: 0,
    openAngle: Math.PI * 0.55,
    collider: gateCol,
  });

  // Loose street outer containment if player runs out through the open gate onto Jalan Rumah Iko
  addBoxCollider(14.3, 3.0, 0.3, 18.0, null, true); // Opposite curb
  addBoxCollider(11.5, -5.5, 6.2, 0.3, null, true); // Street north bound
  addBoxCollider(11.5, 11.5, 6.2, 0.3, null, true); // Street south bound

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

  // === LORONG ===
  // Saklar dinding right outside bedroom door (X = 0.09, Z = +0.02, Y = 1.32)
  const saklarGroup = new THREE.Group();
  saklarGroup.add(
    new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.11), mat(0xe8e4dc)),
    new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.03), mat(0xcbc6be)),
  );
  saklarGroup.position.set(0.09, 1.32, 0.04);
  scene.add(saklarGroup);
  registerInteractable('lorong_saklar', saklarGroup);

  // Foto keluarga on hallway wall (X = 2.75, Y = 1.58, Z = -1.51)
  const famPhoto = new THREE.Group();
  famPhoto.add(
    new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.04), mWoodWarm),
    new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.05), mat(0xe2d6c5)),
  );
  famPhoto.position.set(2.75, 1.58, -1.51);
  scene.add(famPhoto);
  registerInteractable('lorong_foto_keluarga', famPhoto);

  // Cermin kecil at hallway East end wall (X = 6.31, Y = 1.56, Z = -0.7)
  const hallMirror = new THREE.Group();
  hallMirror.add(
    new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.78, 0.56), mWoodWarm),
    new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.66, 0.44), mat(0x9cb4c9, { roughness: 0.12, metalness: 0.65 })),
  );
  hallMirror.position.set(6.31, 1.56, -0.7);
  scene.add(hallMirror);
  registerInteractable('lorong_cermin', hallMirror);

  // === DAPUR (X: -2.6..+2.2, Z: -7.8..-4.2) ===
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
  registerInteractable('dapur_kulkas', fridge);

  const smallCab = new THREE.Group();
  const scBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.86, 0.56), mWoodWarm);
  scBody.position.y = 0.43;
  const scTop = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 0.6), mat(0xe3dfd6));
  scTop.position.y = 0.88;
  smallCab.add(scBody, scTop);
  smallCab.position.set(-1.02, 0, -7.38);
  scene.add(smallCab);
  addBoxCollider(-1.02, -7.38, 1.02, 0.62);
  registerInteractable('dapur_lemari_kecil', smallCab);

  // Kotak MCB on North wall ABOVE small cabinet near Kulkas (with hinged lid + manual lever DOWN/OFF!)
  const mcbGroup = new THREE.Group();
  const mcbBox = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.1), mat(0xd9d6ce, { roughness: 0.5 }));
  const mcbBackplate = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.03), mat(0x2a2d36));
  mcbBackplate.position.set(0, 0, 0.045);
  const mcbLever = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.05), mat(0xc93b32));
  mcbLever.position.set(0, -0.02, 0.075);
  mcbLever.rotation.x = 0.55; // Manually switched DOWN (OFF)
  const mcbLidPivot = new THREE.Group();
  mcbLidPivot.position.set(-0.15, 0, 0.06);
  const mcbLid = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.36, 0.028), mat(0xc7c4bc));
  mcbLid.position.set(0.15, 0, 0);
  const mcbLabel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.032), mat(0xba433a));
  mcbLabel.position.set(0.15, 0.11, 0.005);
  mcbLidPivot.add(mcbLid, mcbLabel);
  // Rope tightly tied around the MCB box (visible until player cuts it with scissors!)
  const ropeMat = mat(0xb89668, { roughness: 0.95 });
  const mcbRope = new THREE.Group();
  const ropeH1 = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.024, 0.14), ropeMat);
  ropeH1.position.set(0, 0.06, 0.02);
  const ropeH2 = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.024, 0.14), ropeMat);
  ropeH2.position.set(0, -0.07, 0.02);
  const ropeV = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.44, 0.14), ropeMat);
  ropeV.position.set(0.04, 0, 0.02);
  const ropeKnot = new THREE.Mesh(new THREE.DodecahedronGeometry(0.032, 0), ropeMat);
  ropeKnot.position.set(0.04, -0.07, 0.095);
  mcbRope.add(ropeH1, ropeH2, ropeV, ropeKnot);
  mcbGroup.add(mcbBox, mcbBackplate, mcbLever, mcbLidPivot, mcbRope);
  mcbGroup.position.set(-1.02, 1.56, -7.68);
  scene.add(mcbGroup);
  registerInteractable('dapur_mcb', mcbGroup);

  // Kitchen sink counter + H6 (Lemari kecil bawah wastafel)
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
  registerInteractable('H6', sinkCab);

  // Dining table (`dapur_meja_makan`) + H4 (Kolong meja makan)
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
  registerInteractable('dapur_meja_makan', diningGroup);

  const h4Trigger = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.72, 0.94),
    mat(0x2a242c, { transparent: true, opacity: 0.01 }),
  );
  h4Trigger.position.set(-1.15, 0.36, -5.55);
  scene.add(h4Trigger);
  registerInteractable('H4', h4Trigger);

  // === WC (X: +2.4..+6.0, Z: -4.8..-1.6) ===
  // Cermin WC + wastafel kecil on West wall
  const wcMirror = new THREE.Group();
  wcMirror.add(
    new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.76, 0.62), mat(0xe2e8ec)),
    new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.66, 0.52), mat(0x9cb4c9, { roughness: 0.1, metalness: 0.7 })),
  );
  wcMirror.position.set(2.49, 1.56, -3.1);
  scene.add(wcMirror);
  registerInteractable('wc_cermin', wcMirror);

  const wcSink = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.56), mat(0xeaf0f3, { roughness: 0.35 }));
  wcSink.position.set(2.69, 0.84, -3.1);
  const wcSinkPed = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.78, 10), mat(0xe2e8ec));
  wcSinkPed.position.set(2.66, 0.39, -3.1);
  const wcSinkTap = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 8), mat(0xc8cfd6, { metalness: 0.55 }));
  wcSinkTap.position.set(2.55, 0.98, -3.1);
  scene.add(wcSink, wcSinkPed, wcSinkTap);
  addBoxCollider(2.69, -3.1, 0.48, 0.6);

  // Toilet on North wall
  const toilet = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.58), mat(0xe6ebee));
  toilet.position.set(3.45, 0.22, -4.38);
  const toiletTank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.2), mat(0xe6ebee));
  toiletTank.position.set(3.45, 0.62, -4.58);
  scene.add(toilet, toiletTank);
  addBoxCollider(3.45, -4.42, 0.52, 0.66);

  // BATHTUB (porcelain shell + recessed inner tub + chrome faucet & showerhead) behind shower curtain!
  const tubMat = mat(0xf0f4f7, { roughness: 0.28, metalness: 0.08 });
  const tubInnerMat = mat(0xd8e2e8, { roughness: 0.3 });
  const chromeMat = mat(0xcfd6de, { roughness: 0.22, metalness: 0.72 });
  const bathtubGroup = new THREE.Group();
  // Outer walls of tub (length 1.78m along Z, width 0.84m along X, height 0.56m)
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
  // Chrome faucet + vertical shower riser & showerhead on North end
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
  registerInteractable('H5', bathtubGroup);

  // Tirai mandi (`H5` Balik tirai mandi) hanging cleanly along the front edge of the bathtub (partly parted so bathtub is visible!)
  const showerCurtain = new THREE.Group();
  const shRod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.85, 8), chromeMat);
  shRod.rotation.x = Math.PI / 2;
  shRod.position.set(5.02, 2.12, -3.82);
  const shCloth = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.92, 1.28), mat(0xd8e8ee, { roughness: 0.7 }));
  shCloth.position.set(5.02, 1.12, -3.55); // Leaves ~50cm gap at North end so the bathtub & showerhead are clearly visible!
  showerCurtain.add(shRod, shCloth);
  scene.add(showerCurtain);
  registerInteractable('H5', showerCurtain);

  // === RUANG KELUARGA (X: 0.0..+6.8, Z: +0.2..+5.4) ===
  // Sofa (`rg_sofa`) facing South toward TV, with space behind it for `H3` (Belakang sofa)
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
  registerInteractable('rg_sofa', sofaGroup);

  // Generous H3 hiding trigger behind sofa backrest (super easy to aim & hide from behind!)
  const h3Spot = new THREE.Mesh(
    new THREE.BoxGeometry(2.18, 1.08, 0.58),
    mat(0x2a242c, { transparent: true, opacity: 0.01 }),
  );
  h3Spot.position.set(2.55, 0.55, 1.88);
  scene.add(h3Spot);
  registerInteractable('H3', h3Spot);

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
  registerInteractable('rg_tv', tvGroup);

  // Rak Sepatu (`lorong_rak_sepatu`) right beside the hinged front exit door (X = 6.48, Z = +0.72)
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
  registerInteractable('lorong_rak_sepatu', shoeRack);

  // Jendela Depan (`rg_jendela_depan`) on East wall (X = 6.78, Z = +3.8)
  // Mount the FULL authentic Walk-Home neighborhood + Warung Bu Sari + SMA + dense city skyline!
  mkWindowAssembly('rg_jendela_depan', 6.78, 1.62, 3.8, Math.PI);

  const extWorldGroup = new THREE.Group();
  const extWorld = buildUnifiedSchoolAndNeighborhood(extWorldGroup, {
    closedWarung: true,
    showLobbyBeacon: false,
    bab4Exterior: true,
  });
  // Align Iko's Walk-Home house front wall (-12.6, -51.8) flush with Bab 4's East front wall (+6.8, +2.6)!
  extWorldGroup.position.set(19.4, 0, 54.4);
  scene.add(extWorldGroup);

  // Bagian 7.10 — 3D Ren waiting right outside Iko's front door during REN_DI_DEPAN / TEMUI_REN!
  const renOutside = createRenHumanoid({ scale: 0.95 });
  renOutside.position.set(7.72, 0.02, 2.25);
  renOutside.rotation.y = -Math.PI / 2; // Facing Iko's front door (-X)
  renOutside.visible = story.phase === 'REN_DI_DEPAN' || story.phase === 'TEMUI_REN' || story.phase === 'AKHIR_BAB';
  scene.add(renOutside);
  registerInteractable('ren_outside', renOutside);
  const renCollider = addBoxCollider(7.72, 2.25, 0.56, 0.56, 'ren_outside');
  renCollider.active = renOutside.visible;

  // ---------- 4b. BLACKOUT, FLASHLIGHT (F), RADIAL MASK, BATTERY & MODE BANTUAN (Bagian 6.1, 6.2, 10.1) ----------
  const ASSIST_KEY = 'happios-b4-assist';
  let assistMode = false;
  try { assistMode = localStorage.getItem(ASSIST_KEY) === '1'; } catch {}

  let debugBright = false;
  let lightsRestored =
    story.phase === 'REN_DI_DEPAN' ||
    story.phase === 'TEMUI_REN' ||
    story.phase === 'AKHIR_BAB' ||
    (story.phase === 'PASCA_GELAP' && !!story.flags?.mcbRestored);
  let introFlickerActive = false;
  let flashOn = false;
  let firstFlashTriggered = false;
  let lowBatWarned = false;
  let battery =
    typeof story.flags?.flashBatteryLeft === 'number' && story.flags.flashBatteryLeft >= 0
      ? Math.min(blackoutConfig.battery.start, story.flags.flashBatteryLeft)
      : blackoutConfig.battery.start;
  let lastSavedBatInt = Math.ceil(battery);
  let flickerState = 1;
  let flickerNextAt = 0;

  const updateAssistBtn = () => {
    if (!assistBtn) return;
    assistBtn.textContent = assistMode ? bab4WalkUi.assistLabelOn : bab4WalkUi.assistLabelOff;
    assistBtn.classList.toggle('on', assistMode);
  };
  updateAssistBtn();

  const updateBatteryUI = () => {
    const pct = Math.max(0, Math.ceil(battery));
    if (batPctEl) batPctEl.textContent = `${pct}%`;
    if (batFillEl) batFillEl.style.width = `${Math.max(0, Math.min(100, pct))}%`;
    if (batEl) {
      batEl.classList.toggle('low', pct <= blackoutConfig.battery.flickerBelow);
      batEl.classList.toggle('dead', pct <= 0);
    }
    if (pct !== lastSavedBatInt) {
      lastSavedBatInt = pct;
      const s2 = loadStory();
      s2.flags.flashBatteryLeft = pct;
      saveStory(s2, { silent: true });
    }
  };
  updateBatteryUI();

  const updateRadialMask = (mul = 1) => {
    if (!maskEl) return;
    if (debugBright || lightsRestored || introFlickerActive) {
      maskEl.style.display = 'none';
      if (flareEl) flareEl.hidden = true;
      return;
    }
    maskEl.style.display = 'block';
    if (!flashOn || battery <= blackoutConfig.battery.deadAt || mul <= 0.04) {
      // Wajib benar-benar gelap total saat senter mati!
      maskEl.style.background = assistMode ? 'rgba(0, 0, 0, 0.96)' : '#000000';
      if (flareEl) flareEl.hidden = true;
      return;
    }
    const h = wrap.clientHeight || 420;
    const baseRatio = assistMode
      ? blackoutConfig.accessibilityMode.radiusRatio
      : blackoutConfig.screenMask.radiusRatio;
    const r = Math.max(36, Math.round(h * baseRatio * (0.82 + 0.18 * mul)));
    const f = Math.max(18, Math.round(h * blackoutConfig.screenMask.feather));
    const inner = Math.round(r * 0.56);
    const midAlpha = (1 - mul * 0.84).toFixed(2);
    const edgeAlpha = Math.min(0.96, 0.88 + (1 - mul) * 0.1).toFixed(2);
    maskEl.style.background =
      `radial-gradient(circle at 50% 50%, rgba(0,0,0,${(1 - mul).toFixed(2)}) 0px, rgba(0,0,0,${midAlpha}) ${inner}px, rgba(0,0,0,${edgeAlpha}) ${r}px, #000000 ${r + f}px)`;
    if (flareEl) {
      flareEl.hidden = false;
      flareEl.style.opacity = String((0.55 * mul).toFixed(2));
    }
  };

  const applyLightingMode = () => {
    if (debugBright || lightsRestored) {
      scene.background.setHex(0x0b0e1c);
      scene.fog.color.setHex(0x0b0e1c);
      scene.fog.density = debugBright ? 0.008 : 0.02;
      ambientLight.intensity = debugBright ? 1.55 : 0.85;
      roomLights.forEach((l) => {
        l.intensity = debugBright ? (l.userData.baseIntensity || 1) * 1.6 : (l.userData.baseIntensity || 1);
      });
      streetLight.intensity = 2.4;
      backyardLight.intensity = 1.2;
      flashlight.intensity = flashOn ? blackoutConfig.flashlight.intensity * 0.45 : 0;
    } else if (!introFlickerActive) {
      // TRUE BLACKOUT (Bagian 6.1 & 10.1): ambient = 0, fog hitam pekat, semua lampu mati!
      scene.background.setHex(blackoutConfig.fogColor);
      scene.fog.color.setHex(blackoutConfig.fogColor);
      scene.fog.density = blackoutConfig.fogDensity;
      ambientLight.intensity = assistMode ? blackoutConfig.accessibilityMode.ambient : blackoutConfig.ambient;
      roomLights.forEach((l) => { l.intensity = 0; });
      streetLight.intensity = 0;
      backyardLight.intensity = 0;
      flashlight.intensity = flashOn && battery > 0 ? blackoutConfig.flashlight.intensity * flickerState : 0;
    }
    updateRadialMask(flickerState);
  };

  const toggleFlashlight = () => {
    if (introFlickerActive) return;
    if (!flashOn && battery <= blackoutConfig.battery.deadAt) {
      playFlashlightClick(false);
      showLine(bab4WalkUi.batteryDeadLine);
      return;
    }
    flashOn = !flashOn;
    playFlashlightClick(flashOn);
    if (flashOn && !firstFlashTriggered) {
      firstFlashTriggered = true;
      // Foreshadowing tunneling (Bagian 6.11): CAM_01 berkedip jadi HP_IKO 1 frame saat senter pertama nyala!
      if (camTagEl) {
        camTagEl.textContent = bab4WalkUi.camLabelGlitch;
        setTimeout(() => {
          if (camTagEl && !destroyed) camTagEl.textContent = bab4WalkUi.camLabel;
        }, 85);
      }
      const [line1, line2] = bab4WalkUi.firstFlashlightLines;
      showLine(line1);
      setTimeout(() => {
        if (body.isConnected && !destroyed) showLine(line2);
      }, 2200);
      // Bagian 7.6 — Notifikasi samar Chatcat Ren muncul setelah senter pertama dinyalakan (BLACKOUT_AWAL)
      if (currentPhase === 'BLACKOUT_AWAL' && !blackoutPhoneOffered) {
        blackoutPhoneOffered = true;
        setTimeout(() => {
          if (body.isConnected && !destroyed && !blackoutPhoneResolved && faintNotifEl && faintMsgsEl) {
            faintMsgsEl.innerHTML = '';
            faintNotifEl.hidden = false;
            bab4BlackoutChatAndCall.faintMsgs.forEach((msg, idx) => {
              setTimeout(() => {
                if (body.isConnected && !destroyed && faintMsgsEl) {
                  const row = document.createElement('span');
                  row.textContent = `Ren: ${msg}`;
                  faintMsgsEl.appendChild(row);
                }
              }, idx * 850);
            });
          }
        }, 3600);
      }
    }
    applyLightingMode();
  };

  // Blackout intro flicker sequence (Bagian 7.6) when entering BLACKOUT_AWAL
  const introTimers = [];
  if (story.phase === 'BLACKOUT_AWAL' && !lightsRestored) {
    introFlickerActive = true;
    scene.background.setHex(0x0b0a14);
    scene.fog.color.setHex(0x0b0a14);
    scene.fog.density = 0.05;
    ambientLight.intensity = 0.45;
    roomLights.forEach((l) => { l.intensity = 0; });
    kamarLight.intensity = 1.1;
    updateRadialMask(1);

    const schedule = [
      [180, 0.05],
      [290, 1.05],
      [560, 0.04],
      [660, 0.95],
      [810, 0.02],
      [920, 0.85],
    ];
    schedule.forEach(([ms, val]) => {
      introTimers.push(setTimeout(() => {
        if (destroyed) return;
        kamarLight.intensity = val;
        ambientLight.intensity = val * 0.4;
      }, ms));
    });
    introTimers.push(setTimeout(() => {
      if (destroyed) return;
      introFlickerActive = false;
      playPowerOutage();
      const s2 = loadStory();
      s2.flags.blackoutStarted = true;
      saveStory(s2, { silent: true });
      applyLightingMode();
      showObjective(bab4WalkUi.blackoutSystemMsg);
    }, 1060));
  } else {
    applyLightingMode();
  }

  assistBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    playClick();
    assistMode = !assistMode;
    try { localStorage.setItem(ASSIST_KEY, assistMode ? '1' : '0'); } catch {}
    updateAssistBtn();
    applyLightingMode();
  });

  // ---------- 4c. DRIZZLE AMBIENCE, NOISE SYSTEM, INTRUDER STEALTH AI & CHECKPOINTS (Bagian 6.3, 6.4, 6.8) ----------
  const drizzleAmb = startDrizzleAmbience();
  let chaseTenseAmb = null;
  let lastChaseStingerAt = 0;
  let currentPhase = story.phase || 'BLACKOUT_AWAL';
  let currentCheckpoint = currentPhase === 'PENYUSUP_MASUK' || currentPhase === 'PATROLI_STEALTH' ? 'lorong' : 'door';
  let lorongExploreSec = 0;
  let caughtLocked = false;
  let lastBumpAt = 0;

  // 6 Hiding Spots with peek camera pose, exit coordinates & special properties (Bagian 5.3, 6.5, 10.3)
  const HIDE_SPOTS = {
    H1: { id: 'H1', x: -1.05, y: 0.35, z: -2.85, hidePos: [-1.15, 0.34, -2.55], baseYaw: 0.72,          exitPos: [-2.52, -2.35], noise: 0, drainMult: 1.0 },
    H2: { id: 'H2', x: -3.95, y: 1.05, z: -3.55, hidePos: [-3.95, 1.32, -3.72], baseYaw: Math.PI,       exitPos: [-3.95, -2.95], noise: intruderConfig.noise.drawer, drainMult: 1.0 },
    H3: { id: 'H3', x: 2.55,  y: 0.55, z: 1.92,  hidePos: [2.55,  0.72,  1.88], baseYaw: 0,             exitPos: [2.55,   1.48], noise: 0, drainMult: 1.0 },
    H4: { id: 'H4', x: -1.15, y: 0.42, z: -5.55, hidePos: [-1.15, 0.48, -5.55], baseYaw: -Math.PI / 2,  exitPos: [0.12,  -5.55], noise: 0, drainMult: 1.0 },
    H5: { id: 'H5', x: 5.0,   y: 1.15, z: -3.55, hidePos: [5.38,  1.24, -3.72], baseYaw: Math.PI / 2,   exitPos: [4.42,  -3.55], noise: 0, drainMult: 1.0 },
    H6: { id: 'H6', x: 1.22,  y: 0.55, z: -7.05, hidePos: [1.22,  0.56, -7.15], baseYaw: Math.PI,       exitPos: [1.22,  -6.52], noise: intruderConfig.noise.drawer, drainMult: 1.45 },
  };
  const HIDE_SPOT_POS = Object.values(HIDE_SPOTS);
  const aidRing = new THREE.Mesh(
    new THREE.RingGeometry(0.14, 0.21, 20),
    mat(0xffdf88, { emissive: 0xffd266, emissiveIntensity: 0.55, side: THREE.DoubleSide }),
  );
  aidRing.visible = false;
  scene.add(aidRing);

  // Subtle quest highlight shimmer ring (visible inside flashlight cone for Scissors & MCB so items are easy to spot!)
  const questRing = new THREE.Mesh(
    new THREE.RingGeometry(0.09, 0.14, 18),
    mat(0x9be2ff, { emissive: 0x6ecbff, emissiveIntensity: 0.48, side: THREE.DoubleSide }),
  );
  questRing.visible = false;
  scene.add(questRing);

  // Hiding, Breath Meter, Phone Ring & MCB State (Tahap 4)
  let hidingSpotId = null;
  let preHidePos = null;
  let hideBaseYaw = 0;
  let hideElapsedSec = 0;
  let breathSec = hideConfig.breathMeterSec;
  let holdingBreath = false;
  let gaspRecoverSec = 0;
  let breathSfxAccum = 0;

  let phoneRingTriggered = false;
  let phoneRinging = false;
  let phoneRingLeft = 0;
  let phoneRingSfxAccum = 0;

  // Bagian 7.6 & 7.7 — Pilihan 6 & Telepon Mati Lampu (Pilihan 7)
  let blackoutPhoneOffered = false;
  let blackoutPhoneResolved = false;
  let blackoutCallActive = false;
  let callModalOpen = false;
  let laptopModalOpen = false;
  let waitedInRoomSec = 0;
  let waitedInRoomActive = false;

  const appendCallLine = (speaker, text, isSubtle = false) => {
    if (!callLogEl) return;
    const div = document.createElement('div');
    div.className = isSubtle ? 'b4-call-line subtle' : 'b4-call-line';
    div.textContent = speaker ? `${speaker}: ${text}` : text;
    callLogEl.appendChild(div);
    callLogEl.scrollTop = callLogEl.scrollHeight;
  };

  const closeBlackoutCallModal = () => {
    callModalOpen = false;
    if (callModalEl) callModalEl.hidden = true;
    if (callSlipResEl) callSlipResEl.hidden = true;
    playClick();
  };

  const startBlackoutCallChoice7 = () => {
    const cfg = bab4BlackoutChatAndCall;
    callTitleEl.textContent = cfg.callConnecting;
    callLogEl.innerHTML = '';
    callBtnsEl.innerHTML = '';
    if (callSlipResEl) callSlipResEl.hidden = true;
    setTimeout(() => {
      if (destroyed || !body.isConnected) return;
      callTitleEl.textContent = cfg.callConnectedTitle;
      cfg.callIntroLines.forEach((line, idx) => {
        setTimeout(() => {
          if (destroyed || !body.isConnected) return;
          appendCallLine('Ren', `"${line}"`);
          if (idx === cfg.callIntroLines.length - 1) {
            callBtnsEl.innerHTML = '';
            cfg.choice7Options.forEach((opt) => {
              const b = document.createElement('button');
              b.type = 'button';
              b.className = 'b4-call-btn';
              b.textContent = opt.label;
              b.onclick = () => {
                playClick();
                const s2 = loadStory();
                applyFlagEffects(s2.flags, opt.effects, 4);
                saveStory(s2);
                story = s2;
                appendCallLine('Iko', opt.label);
                callBtnsEl.innerHTML = '';
                blackoutCallActive = true;

                if (opt.id === '7A') {
                  const r = cfg.reply7A;
                  const sSlip = loadStory();
                  applyFlagEffects(sSlip.flags, r.effects, 4);
                  saveStory(sSlip);
                  story = sSlip;
                  r.linesBeforeSlip.forEach((l) => appendCallLine('Ren', `"${l}"`));
                  const slipBtn = document.createElement('button');
                  slipBtn.type = 'button';
                  slipBtn.className = 'b4-call-btn slip';
                  slipBtn.textContent = r.slipBtnLabel;
                  slipBtn.onclick = () => {
                    playClick();
                    if (callSlipResEl) {
                      callSlipResEl.innerHTML = `<b>${r.slipQuery}</b><br>${r.slipResult}`;
                      callSlipResEl.hidden = false;
                    }
                  };
                  appendCallLine('Ren', `"${r.lineAfter}"`);
                  const doneBtn = document.createElement('button');
                  doneBtn.type = 'button';
                  doneBtn.className = 'b4-call-btn primary';
                  doneBtn.textContent = cfg.callCloseBtn;
                  doneBtn.onclick = closeBlackoutCallModal;
                  callBtnsEl.append(slipBtn, doneBtn);
                } else if (opt.id === '7B') {
                  cfg.reply7B.lines.forEach((l) => appendCallLine('Ren', `"${l}"`));
                  waitedInRoomActive = true;
                  waitedInRoomSec = 0;
                  const doneBtn = document.createElement('button');
                  doneBtn.type = 'button';
                  doneBtn.className = 'b4-call-btn primary';
                  doneBtn.textContent = cfg.callCloseBtn;
                  doneBtn.onclick = closeBlackoutCallModal;
                  callBtnsEl.appendChild(doneBtn);
                } else {
                  cfg.reply7C.lines.forEach((l) => {
                    appendCallLine(l.startsWith('(') ? '' : 'Ren', l.startsWith('(') ? l : `"${l}"`, l.startsWith('('));
                  });
                  const doneBtn = document.createElement('button');
                  doneBtn.type = 'button';
                  doneBtn.className = 'b4-call-btn primary';
                  doneBtn.textContent = cfg.callCloseBtn;
                  doneBtn.onclick = closeBlackoutCallModal;
                  callBtnsEl.appendChild(doneBtn);
                }
              };
              callBtnsEl.appendChild(b);
            });
          }
        }, idx * 520);
      });
    }, 550);
  };

  const openBlackoutPhoneChoice6 = () => {
    if (blackoutPhoneResolved || callModalOpen || caughtLocked || destroyed) return;
    blackoutPhoneResolved = true;
    if (faintNotifEl) faintNotifEl.hidden = true;
    document.exitPointerLock?.();
    callModalOpen = true;
    const cfg = bab4BlackoutChatAndCall;
    callTitleEl.textContent = cfg.choice6Title;
    callLogEl.innerHTML = '';
    if (callSlipResEl) callSlipResEl.hidden = true;
    appendCallLine('', cfg.choice6Desc, true);
    cfg.faintMsgs.forEach((m) => appendCallLine('Ren', m));
    callBtnsEl.innerHTML = '';
    cfg.choice6Options.forEach((opt) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = opt.id === '6A' ? 'b4-call-btn primary' : 'b4-call-btn';
      b.textContent = opt.label;
      b.onclick = () => {
        playClick();
        const s2 = loadStory();
        applyFlagEffects(s2.flags, opt.effects, 4);
        saveStory(s2);
        story = s2;
        if (opt.id === '6A') {
          startBlackoutCallChoice7();
        } else {
          closeBlackoutCallModal();
        }
      };
      callBtnsEl.appendChild(b);
    });
    if (callModalEl) callModalEl.hidden = false;
  };

  // Bagian 7.9 & 7.10 — Tracking petunjuk PASCA_GELAP -> pemicu HP bergetar REN_DI_DEPAN & interaksi 3D Ren di luar!
  const pascaCluesFound = new Set();
  let renDiDepanTriggered = story.phase === 'REN_DI_DEPAN' || story.phase === 'TEMUI_REN' || story.phase === 'AKHIR_BAB';
  let renEndingActive = false;
  let pascaElapsedSec = 0;

  const syncRenOutside = () => {
    const sNow = loadStory();
    story = sNow;
    currentPhase = sNow.phase || currentPhase;
    const showRen = sNow.phase === 'REN_DI_DEPAN' || sNow.phase === 'TEMUI_REN' || sNow.phase === 'AKHIR_BAB';
    renOutside.visible = showRen;
    renCollider.active = showRen;
    renPorchLight.intensity = showRen ? 1.55 : 0;
    if (showRen) {
      renDiDepanTriggered = true;
      pascaClueGroup.visible = true;
      if (!lightsRestored) {
        lightsRestored = true;
        applyLightingMode();
      }
      // Place Ren slightly further back in the yard if Iko asked him to wait outside (8B), or right at the porch (8A/8C)
      const waitFurther = !!sNow.flags?.keptRenOutside;
      renOutside.position.set(waitFurther ? 8.18 : 7.68, 0.02, waitFurther ? 2.65 : 2.15);
      renCollider.minX = renOutside.position.x - 0.28;
      renCollider.maxX = renOutside.position.x + 0.28;
      renCollider.minZ = renOutside.position.z - 0.28;
      renCollider.maxZ = renOutside.position.z + 0.28;
    }
    if (sNow.phase === 'TEMUI_REN') {
      if (faintNotifEl) faintNotifEl.hidden = true;
      const objText = sNow.flags?.openedDoorForRen
        ? bab4RenOutside.objective8A
        : sNow.flags?.keptRenOutside
          ? bab4RenOutside.objective8B
          : bab4RenOutside.objective8C;
      showObjective(objText);
    }
  };
  syncRenOutside();
  const onBab4StoryUpdate = () => {
    if (destroyed || !wrap.isConnected || !body.isConnected) {
      window.removeEventListener('happios:story-updated', onBab4StoryUpdate);
      return;
    }
    syncRenOutside();
  };
  window.addEventListener('happios:story-updated', onBab4StoryUpdate);

  const interactWithRenOutside = () => {
    if (renEndingActive || destroyed) return;
    renEndingActive = true;
    keys.clear();
    document.exitPointerLock?.();
    if (lockOverlay) lockOverlay.hidden = true;
    crossEl.classList.remove('active');
    promptEl.hidden = true;
    if (maskEl) maskEl.style.opacity = '0';
    const sNow = loadStory();
    const branch = sNow.flags?.openedDoorForRen ? '8A' : sNow.flags?.keptRenOutside ? '8B' : '8C';
    const lines = bab4RenOutside.lines[branch] || bab4RenOutside.lines['8A'];
    playClick();
    showLine(lines[0], bab4RenOutside.speaker);
    if (lines[1]) {
      setTimeout(() => {
        if (!destroyed && body.isConnected) showLine(lines[1], bab4RenOutside.speaker);
      }, 2100);
    }
    setTimeout(() => {
      if (destroyed || !body.isConnected) return;
      resumeChatWait('bab4_meet_ren', 'Bab 4 Tamat');
      const sEnd = loadStory();
      markChapterCompleted(4, captureSnapshot('Bab 4: Retak Tamat'));
      // Automatically proceed straight into Bab 5 (no manual "Lanjut ke Bab 5" button!)
      const nextB5 = {
        ...sEnd,
        chapter: 5,
        phase: 'REN_DI_AMBANG_PINTU',
        timeLabel: bab5IntroData.timeLabel,
        timeOfDay: 'night',
        ptr: 0,
        waiting: 'bab5_main',
        unread: false,
        done: false,
        slept: false,
        log: [],
      };
      saveStory(nextB5);
      saveChapterCheckpoint('bab5', 'Bab 5: Pilihan');
      destroyed = true;
      rerender?.();
    }, 4300);
  };

  const triggerRenDiDepan = () => {
    if (renDiDepanTriggered || destroyed || !body.isConnected) return;
    renDiDepanTriggered = true;
    playVibrate();
    resumeChatWait('bab4_blackout_run', 'Bab 4 • Ren di Depan');
    showLine(bab4PascaClues.renIncomingLine);
    showObjective(bab4PascaClues.renIncomingObjective);
    if (faintNotifEl && faintMsgsEl) {
      faintNotifEl.querySelector('.b4-faint-head').textContent = bab4PascaClues.renIncomingHeader;
      faintMsgsEl.innerHTML = `<span>Ren: ${bab4PascaClues.renIncomingPreview}</span>`;
      faintNotifEl.querySelector('.b4-faint-hint').textContent = bab4PascaClues.renIncomingHint;
      faintNotifEl.hidden = false;
    }
  };

  faintNotifEl?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (renDiDepanTriggered) {
      playClick();
      document.exitPointerLock?.();
      openWindow(chatcatApp);
      return;
    }
    openBlackoutPhoneChoice6();
  });

  let mcbLidOpen = lightsRestored;
  let mcbRestoredLocal = lightsRestored;
  let mcbHoldSec = 0;
  // Guided stealth quest (persisted in story.flags.bab4McbStep so objectives NEVER reset/repeat!):
  // PRE_INTRUDER -> NEED_HIDE -> CHECK_WINDOW -> CHECK_MCB_TIED -> GET_SCISSORS -> CUT_AND_FLIP_MCB -> DONE
  const savedStep = story.flags?.bab4McbStep;
  let mcbStep = lightsRestored
    ? 'DONE'
    : savedStep && savedStep !== 'DONE'
      ? savedStep
      : story.phase === 'PASCA_GELAP'
        ? 'CHECK_MCB_TIED'
        : 'PRE_INTRUDER';
  // Scissors only stay taken if quest is already at CUT_AND_FLIP_MCB or DONE;
  // if objective reset to an earlier state, scissors also reset back onto the desk!
  let hasScissors =
    (mcbStep === 'CUT_AND_FLIP_MCB' || mcbStep === 'DONE') &&
    !!story.flags?.bab4HasScissors;
  scissorsGroup.visible = !hasScissors;

  const getActiveQuestObjective = () => {
    if (mcbStep === 'CHECK_WINDOW') return bab4WalkUi.questObjectives.CHECK_WINDOW;
    if (mcbStep === 'CHECK_MCB_TIED') return bab4WalkUi.questObjectives.CHECK_MCB_TIED;
    if (mcbStep === 'GET_SCISSORS') return bab4WalkUi.questObjectives.GET_SCISSORS;
    if (mcbStep === 'CUT_AND_FLIP_MCB') return bab4WalkUi.questObjectives.CUT_AND_FLIP_MCB;
    if (mcbStep === 'NEED_HIDE') return bab4WalkUi.questObjectives.NEED_HIDE;
    return null;
  };

  const setMcbStep = (nextStep, nextScissors = hasScissors) => {
    mcbStep = nextStep;
    hasScissors = !!nextScissors;
    scissorsGroup.visible = !hasScissors;
    const s2 = loadStory();
    s2.flags.bab4McbStep = mcbStep;
    s2.flags.bab4HasScissors = hasScissors;
    saveStory(s2, { silent: true });
    story = s2;
    const qObj = getActiveQuestObjective();
    if (qObj) showObjective(qObj);
  };

  const initQuestObj = getActiveQuestObjective();
  if (initQuestObj && !lightsRestored && currentPhase !== 'PASCA_GELAP') {
    showObjective(initQuestObj);
  }
  let windowBroken = story.phase !== 'BLACKOUT_AWAL' && story.phase !== 'BUKA_PINTU' && story.phase !== 'LORONG_EKSPLOR';
  let vaultAnim = null;
  let noiseDisplayLevel = 0;
  let gateAlarmCtrl = null;
  if (mcbLidOpen) {
    mcbLidPivot.rotation.y = -Math.PI * 0.62;
    mcbRope.visible = false;
  }
  if (mcbRestoredLocal) mcbLever.rotation.x = -0.55;

  const setBab4Phase = (nextPhase, objectiveText = null) => {
    currentPhase = nextPhase;
    const s2 = loadStory();
    s2.phase = nextPhase;
    saveStory(s2, { silent: true });
    story = s2;
    if (objectiveText) showObjective(objectiveText);
  };

  const exitHiding = (silent = false) => {
    if (!hidingSpotId) return;
    const spot = HIDE_SPOTS[hidingSpotId];
    hidingSpotId = null;
    holdingBreath = false;
    gaspRecoverSec = 0;
    breathSec = hideConfig.breathMeterSec;
    if (slitEl) slitEl.hidden = true;
    if (breathWrapEl) breathWrapEl.hidden = true;
    if (spot) {
      let [ex, ez] = spot.exitPos;
      if (findCollisionAt(ex, ez) && preHidePos && !findCollisionAt(preHidePos[0], preHidePos[1])) {
        [ex, ez] = preHidePos;
      }
      camera.position.set(ex, EYE_Y, ez);
      if (!silent && spot.noise > 0) {
        emitNoise(ex, ez, spot.noise, 'hide_exit');
      }
    }
    preHidePos = null;
    pitch = -0.02;
    if (!silent) playClick();
  };

  const enterHiding = (spotId) => {
    const spot = HIDE_SPOTS[spotId];
    if (!spot || caughtLocked) return;
    preHidePos = [camera.position.x, camera.position.z];
    hidingSpotId = spotId;
    hideBaseYaw = spot.baseYaw;
    yaw = spot.baseYaw;
    pitch = 0;
    hideElapsedSec = 0;
    holdingBreath = false;
    gaspRecoverSec = 0;
    breathSec = hideConfig.breathMeterSec;
    breathSfxAccum = 0.6;
    doorPushTarget = null;
    camera.position.set(spot.hidePos[0], spot.hidePos[1], spot.hidePos[2]);
    // Auto flashlight OFF when entering hiding (Bagian 6.5 & 10.3)
    if (hideConfig.autoFlashlightOff && flashOn) {
      flashOn = false;
      playFlashlightClick(false);
      applyLightingMode();
    }
    if (spot.noise > 0) {
      emitNoise(spot.x, spot.z, spot.noise, 'hide_enter');
    }
    if (slitEl) slitEl.hidden = false;
    if (breathWrapEl) breathWrapEl.hidden = false;
    crossEl.classList.remove('active');
    promptEl.hidden = true;
    playClick();
    showBriefHideHint(bab4WalkUi.hideUi.enterLines[spotId]);
    // Step 1 (NEED_HIDE): intruder automatically knows & moves to investigate player's hiding spot!
    if (mcbStep === 'NEED_HIDE') {
      intruder.forceInvestigateSpot(spot.x, spot.z);
    }
  };

  const resolvePhoneRing = (action) => {
    if (!phoneRinging) return;
    phoneRinging = false;
    if (phoneEl) phoneEl.hidden = true;
    currentCheckpoint = 'phone';
    const s2 = loadStory();
    if (action === 'silence') {
      s2.flags.silencedPhone = true;
      saveStory(s2, { silent: true });
      story = s2;
      playClick();
      showLine(bab4WalkUi.phoneRingUi.silencedLine);
      const follow = phoneRingEvent.actions.silence.followUp || [];
      follow.forEach((msg, idx) => {
        setTimeout(() => {
          if (!destroyed && body.isConnected) showLine(`"${msg}"`, 'Ren (chat)');
        }, 1400 + idx * 1800);
      });
    } else if (action === 'answer') {
      s2.flags.answeredCallHiding = true;
      saveStory(s2, { silent: true });
      story = s2;
      playClick();
      showLine(bab4WalkUi.phoneRingUi.answeredLine, bab4WalkUi.phoneRingUi.answeredSpeaker);
      emitNoise(camera.position.x, camera.position.z, intruderConfig.noise.phone, 'phone_answer');
    } else {
      showLine(bab4WalkUi.phoneRingUi.ignoredLine);
      emitNoise(camera.position.x, camera.position.z, intruderConfig.noise.phone, 'phone_ignore');
    }
  };

  const startPhoneRing = () => {
    if (phoneRinging || caughtLocked || destroyed) return;
    phoneRingTriggered = true;
    phoneRinging = true;
    phoneRingLeft = phoneRingEvent.ringTimeoutSec;
    phoneRingSfxAccum = 0;
    if (phoneEl) phoneEl.hidden = false;
    if (phoneTFillEl) phoneTFillEl.style.width = '100%';
    playPhoneRingSfx();
  };

  body.querySelector('[data-b4-silence]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    resolvePhoneRing('silence');
  });
  body.querySelector('[data-b4-answer]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    resolvePhoneRing('answer');
  });

  const flipMcbBreaker = () => {
    if (mcbRestoredLocal) return;
    mcbRestoredLocal = true;
    setMcbStep('DONE');
    mcbLever.rotation.x = -0.55; // UP / ON
    playMcbFlipSfx();
    emitNoise(camera.position.x, camera.position.z, intruderConfig.noise.mcb, 'mcb_flip');

    // Brief 0.3s bright white glare flash (Bagian 6.7)
    if (glareEl) {
      glareEl.hidden = false;
      setTimeout(() => {
        if (glareEl && !destroyed) glareEl.hidden = true;
      }, 300);
    }

    const s2 = loadStory();
    s2.flags.mcbRestored = true;
    saveStory(s2, { silent: true });
    story = s2;
    lightsRestored = true;
    applyLightingMode();
    showLine(bab4WalkUi.mcbUi.restoredLine);

    if (intruder.getState() !== 'DORMANT') {
      setBab4Phase('MCB_DIBALIK');
      intruder.triggerFlee();
    } else {
      setBab4Phase('PASCA_GELAP', bab4WalkUi.phaseObjectives.PASCA_GELAP);
    }
  };

  const triggerCaughtSoftFail = () => {
    if (caughtLocked || destroyed) return;
    caughtLocked = true;
    keys.clear();
    if (hidingSpotId) exitHiding(true);
    if (phoneRinging) {
      phoneRinging = false;
      if (phoneEl) phoneEl.hidden = true;
    }
    if (gateAlarmCtrl) {
      gateAlarmCtrl.stop();
      gateAlarmCtrl = null;
    }
    const yg = doors.get('yard_gerbang');
    if (yg) { yg.open = false; yg.collider.active = true; }
    playDisconnectSfx();
    const s2 = loadStory();
    s2.flags.caughtCount = Math.min(5, (Number(s2.flags.caughtCount) || 0) + 1);
    saveStory(s2, { silent: true });
    story = s2;

    if (caughtOverlay) caughtOverlay.hidden = false;
    setTimeout(() => {
      if (destroyed || !body.isConnected) return;
      // Respawn safely at last checkpoint (Bagian 6.8)
      if (currentCheckpoint === 'phone') {
        camera.position.set(2.55, EYE_Y, 1.4);
        yaw = Math.PI;
        intruder.resetForCheckpoint('IN_ROOM');
      } else if (currentCheckpoint === 'lorong') {
        const kd = doors.get('kamar_pintu');
        if (kd) { kd.open = true; kd.collider.active = false; }
        camera.position.set(1.85, EYE_Y, -0.65);
        yaw = -Math.PI / 2;
        intruder.resetForCheckpoint('IN_ROOM');
      } else {
        camera.position.set(-0.95, EYE_Y, -0.55);
        yaw = -Math.PI / 2;
        intruder.resetForCheckpoint('DORMANT');
      }
      pitch = -0.02;
      doorPushTarget = null;
      if (caughtOverlay) caughtOverlay.hidden = true;
      caughtLocked = false;
      if ((story.flags?.caughtCount || 0) >= 3) {
        // Show hiding aid ONLY as brief 2s toast (10s cooldown), NEVER overwrite active quest objective!
        showBriefHideHint(bab4WalkUi.caughtOverlay.aidHint);
      }
      const persistedObj = getActiveQuestObjective();
      if (persistedObj) showObjective(persistedObj);
    }, 2150);
  };

  const intruder = createBab4Intruder({
    scene,
    doors,
    wallMeshes,
    onStateChange: (st) => {
      if (st === 'IN_ROOM') {
        showLine(bab4WalkUi.intruderLines.enteredRoom);
      } else if (st === 'PATROL' && currentPhase !== 'PATROLI_STEALTH') {
        // NEVER overwrite an active quest objective when intruder switches to PATROL!
        const keepQuestObj = getActiveQuestObjective() || bab4WalkUi.phaseObjectives.PATROLI_STEALTH;
        setBab4Phase('PATROLI_STEALTH', keepQuestObj);
      }
    },
    onSpotted: () => {
      showLine(bab4WalkUi.intruderLines.spotted);
    },
    onCaught: () => {
      triggerCaughtSoftFail();
    },
    onHideCheckStart: () => {
      // Critical gameplay warning: ALWAYS show immediately so player knows to hold Space (tahan napas)!
      showLine(bab4WalkUi.hideUi.checkingWarn, bab4WalkUi.speaker, 4500);
    },
    onHideCheckSurvived: () => {
      const s2 = loadStory();
      s2.flags.hidSuccess = true;
      saveStory(s2, { silent: true });
      story = s2;
      showLine(bab4WalkUi.hideUi.survivedLine);
      if (mcbStep === 'NEED_HIDE') {
        setMcbStep('CHECK_WINDOW');
      }
    },
    onWindowBroken: () => {
      windowBroken = true;
    },
    onGiveUp: () => {
      const s2 = loadStory();
      s2.flags.intruderGaveUp = true;
      s2.phase = 'PASCA_GELAP';
      saveStory(s2, { silent: true });
      story = s2;
      currentPhase = 'PASCA_GELAP';
      pascaClueGroup.visible = true;
      pascaElapsedSec = 0;
      if (mcbStep === 'NEED_HIDE' || mcbStep === 'CHECK_WINDOW') {
        setMcbStep('CHECK_MCB_TIED');
      }
      const [l1, l2] = bab4WalkUi.intruderLines.gaveUp;
      showLine(l1);
      setTimeout(() => {
        if (!destroyed && body.isConnected) showLine(l2);
      }, 2100);
      // Bagian 3.1 poin 3: jika bertahan (Cara A) dan listrik belum menyala, beri petunjuk bahwa MCB bisa dibalik kapan saja!
      if (!lightsRestored) {
        setTimeout(() => {
          if (!destroyed && body.isConnected && !lightsRestored) {
            showLine(bab4PascaClues.pascaWayAMcbHint);
          }
        }, 4800);
      }
      showObjective(bab4PascaClues.pascaObjective);
    },
    onFleeDone: () => {
      const [l1, l2] = bab4WalkUi.intruderLines.fled;
      showLine(l1);
      setTimeout(() => {
        if (!destroyed && body.isConnected) showLine(l2);
      }, 1900);
      pascaClueGroup.visible = true;
      pascaElapsedSec = 0;
      setBab4Phase('PASCA_GELAP', bab4PascaClues.pascaObjective);
    },
  });

  const emitNoise = (x, z, radius, _kind = '') => {
    if (caughtLocked || destroyed || radius <= 0) return false;
    noiseDisplayLevel = Math.max(noiseDisplayLevel, Math.min(1, radius / 12));
    return intruder.hearNoise(x, z, radius);
  };

  const startWindowVault = () => {
    if (vaultAnim || hidingSpotId || caughtLocked) return;
    const isOutside = camera.position.x < -5.2;
    const fromX = camera.position.x;
    const fromZ = camera.position.z;
    const toX = isOutside ? -4.25 : -6.05;
    const toZ = -1.65;
    vaultAnim = { fromX, fromZ, toX, toZ, prog: 0, goingIn: isOutside };
    playVaultSfx();
    emitNoise(-5.2, -1.65, intruderConfig.noise.windowVault, 'window_vault');
    showLine(isOutside ? bab4WalkUi.windowVaultUi.vaultInLine : bab4WalkUi.windowVaultUi.vaultOutLine);
  };

  const startIntruderBreakIn = () => {
    currentCheckpoint = 'lorong';
    if (mcbStep === 'PRE_INTRUDER') setMcbStep('NEED_HIDE');
    setBab4Phase('PENYUSUP_MASUK', getActiveQuestObjective() || bab4WalkUi.questObjectives.NEED_HIDE);
    showLine(bab4WalkUi.intruderLines.forcingWindow);
    intruder.startForcingWindow();
  };

  // Debug jump presets for PENYUSUP_MASUK / TELEPON_BERDERING
  if (story.phase === 'PENYUSUP_MASUK' || story.phase === 'PATROLI_STEALTH') {
    const kd = doors.get('kamar_pintu');
    if (kd) { kd.open = true; kd.collider.active = false; kd.angle = kd.openAngle; kd.pivot.rotation.y = kd.angle; }
    camera.position.set(1.65, EYE_Y, -0.65);
    yaw = Math.PI / 2;
    startIntruderBreakIn();
  } else if (story.phase === 'TELEPON_BERDERING') {
    const kd = doors.get('kamar_pintu');
    if (kd) { kd.open = true; kd.collider.active = false; kd.angle = kd.openAngle; kd.pivot.rotation.y = kd.angle; }
    intruder.resetForCheckpoint('IN_ROOM');
    enterHiding('H3');
    startPhoneRing();
  }

  // ---------- 5. POINTER LOCK, MOUSE LOOK & KEYBOARD CONTROLS ----------
  const keys = new Set();
  let isLocked = false;
  let hasLockedOnce = false;
  let activeTargetId = null;

  const updateLockUI = () => {
    lockOverlay.hidden = isLocked || callModalOpen || laptopModalOpen || renEndingActive;
    lockTitle.textContent = hasLockedOnce ? bab4WalkUi.pausedTitle : '';
  };
  updateLockUI();

  const lookFilter = createMouseLookFilter();
  const requestLock = () => {
    if (destroyed || callModalOpen || laptopModalOpen || renEndingActive) return;
    requestSafePointerLock(canvas);
  };

  lockOverlay.addEventListener('click', (e) => {
    if (e.target.closest('[data-b4-assist]')) return;
    playClick();
    requestLock();
  });
  canvas.addEventListener('click', () => {
    if (isLocked && phoneRinging) {
      resolvePhoneRing('answer');
      return;
    }
    if (!isLocked) requestLock();
  });

  const onPointerLockChange = () => {
    isLocked = document.pointerLockElement === canvas;
    if (isLocked) {
      hasLockedOnce = true;
      lookFilter.onLockAcquired();
    }
    if (!isLocked) {
      keys.clear();
      holdingBreath = false;
      mcbHoldSec = 0;
      if (holdWrapEl) holdWrapEl.hidden = true;
    }
    updateLockUI();
  };
  document.addEventListener('pointerlockchange', onPointerLockChange);

  const onMouseMove = (e) => {
    if (!isLocked || destroyed || caughtLocked) return;
    const delta = lookFilter.filter(e);
    if (!delta) return;
    if (hidingSpotId) {
      // Limited subtle peek range while hiding inside a tight spot!
      const nextYaw = yaw - delta.dx * 0.0018;
      let diff = nextYaw - hideBaseYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      yaw = hideBaseYaw + Math.max(-0.36, Math.min(0.36, diff));
      pitch = Math.max(-0.24, Math.min(0.24, pitch - delta.dy * 0.0016));
      return;
    }
    yaw -= delta.dx * 0.0023;
    pitch = Math.max(-1.28, Math.min(1.22, pitch - delta.dy * 0.0021));
  };
  document.addEventListener('mousemove', onMouseMove);

  let doorPushTarget = null;
  const nudgePlayerOutOfDoor = (c) => {
    const px = camera.position.x;
    const pz = camera.position.z;
    const cx = Math.max(c.minX, Math.min(px, c.maxX));
    const cz = Math.max(c.minZ, Math.min(pz, c.maxZ));
    const dx = px - cx;
    const dz = pz - cz;
    if (dx * dx + dz * dz >= (PLAYER_R + 0.04) * (PLAYER_R + 0.04)) return;
    const halfW = (c.maxX - c.minX) / 2;
    const halfD = (c.maxZ - c.minZ) / 2;
    const margin = PLAYER_R + 0.1;
    if (halfW <= halfD) {
      const midX = (c.minX + c.maxX) / 2;
      const targetX = px < midX ? c.minX - margin : c.maxX + margin;
      doorPushTarget = { x: targetX, z: pz };
    } else {
      const midZ = (c.minZ + c.maxZ) / 2;
      const targetZ = pz < midZ ? c.minZ - margin : c.maxZ + margin;
      doorPushTarget = { x: px, z: targetZ };
    }
  };

  const handleInteract = () => {
    if (caughtLocked) return;
    // Pressing E while hiding exits the hiding spot!
    if (hidingSpotId) {
      exitHiding(false);
      return;
    }
    if (!activeTargetId) return;
    story = loadStory();

    // Easy H3 (behind sofa) shortcut if aiming at sofa from behind
    const effectiveId =
      activeTargetId === 'rg_sofa' && camera.position.z < 2.35
        ? 'H3'
        : activeTargetId;

    // Entering any of the 6 hiding spots (H1..H6) immediately on E!
    if (HIDE_SPOTS[effectiveId]) {
      enterHiding(effectiveId);
      return;
    }

    // Step 2 (CHECK_WINDOW): inspecting either exterior window confirms neighbor lights are ON -> unlocks MCB quest!
    if ((effectiveId === 'rg_jendela_depan' || effectiveId === 'kamar_jendela') && mcbStep === 'CHECK_WINDOW') {
      const isOutside = camera.position.x < -5.2;
      if (!isOutside) {
        playClick();
        const s2 = loadStory();
        if (addEvidence(s2.flags, 'ev_listrik_sengaja')) saveStory(s2, { silent: true });
        story = s2;
        setMcbStep('CHECK_MCB_TIED');
        showLine(bab4WalkUi.mcbUi.windowConfirmedLine);
        return;
      }
    }

    // Bagian 3.1 & 10 — Easter Egg Laptop di PASCA_GELAP (aktif HANYA setelah listrik menyala / mcbRestored = true)
    if (effectiveId === 'kamar_laptop') {
      playClick();
      const postBlackout =
        currentPhase === 'PASCA_GELAP' ||
        currentPhase === 'REN_DI_DEPAN' ||
        currentPhase === 'TEMUI_REN' ||
        currentPhase === 'AKHIR_BAB';
      if (postBlackout && lightsRestored) {
        showLine(bab4LaptopEasterEgg.preOpenLine);
        laptopModalOpen = true;
        document.exitPointerLock?.();
        updateLockUI();
        openBab4LaptopEasterEggModal(wrap, () => {
          laptopModalOpen = false;
          updateLockUI();
        });
      } else {
        showLine(bab4LaptopEasterEgg.darkLine);
      }
      return;
    }

    // Step 4 (GET_SCISSORS): pick up scissors from Iko's study desk!
    if (effectiveId === 'kamar_gunting') {
      playClick();
      if (mcbStep === 'GET_SCISSORS' && !hasScissors) {
        setMcbStep('CUT_AND_FLIP_MCB', true);
        showLine(bab4WalkUi.scissorsUi.takenLine);
      } else {
        showLine(bab4WalkUi.scissorsUi.idleLine);
      }
      return;
    }

    // Vaulting through Kamar Iko's West window (inside <-> outside backyard, loud 9.5m noise!)
    if (effectiveId === 'kamar_jendela') {
      const isOutside = camera.position.x < -5.2;
      if (isOutside || windowBroken) {
        startWindowVault();
        return;
      }
    }

    // Kotak MCB interaction (guided 5-step quest: Hide -> Check Window -> Tied MCB -> Scissors -> Cut 2s & Flip!)
    if (effectiveId === 'dapur_mcb') {
      if (mcbStep === 'PRE_INTRUDER') {
        playClick();
        showLine(bab4WalkUi.mcbUi.beforeIntruderLine);
        startIntruderBreakIn();
        return;
      }
      if (mcbStep === 'NEED_HIDE') {
        playClick();
        showLine(bab4WalkUi.mcbUi.needHideFirstLine);
        showObjective(bab4WalkUi.questObjectives.NEED_HIDE);
        return;
      }
      if (mcbStep === 'CHECK_WINDOW') {
        playClick();
        showLine(bab4WalkUi.mcbUi.needCheckWindowLine);
        showObjective(bab4WalkUi.questObjectives.CHECK_WINDOW);
        return;
      }
      if (mcbStep === 'CHECK_MCB_TIED') {
        playClick();
        setMcbStep('GET_SCISSORS');
        showLine(bab4WalkUi.mcbUi.tiedLine);
        return;
      }
      if (mcbStep === 'GET_SCISSORS') {
        playClick();
        showLine(bab4WalkUi.mcbUi.needScissorsLine);
        showObjective(bab4WalkUi.questObjectives.GET_SCISSORS);
        return;
      }
      if (mcbRestoredLocal) {
        playClick();
        showLine(bab4WalkUi.mcbUi.promptDone);
        return;
      }
      if (mcbLidOpen) {
        flipMcbBreaker();
        return;
      }
      // Step CUT_AND_FLIP_MCB & lid closed -> hold E 2s (handled in main loop!)
      return;
    }

    const def = bab4HouseObjects[effectiveId] || bab4PascaClues[effectiveId] || (effectiveId === 'ren_outside' ? bab4RenOutside : null);
    if (!def) return;

    // Bagian 7.10 — Interaksi langsung dengan Ren di luar rumah -> Bab 4 selesai!
    if (effectiveId === 'ren_outside') {
      interactWithRenOutside();
      return;
    }

    if (doors.has(effectiveId)) {
      const d = doors.get(effectiveId);
      // Opening the front yard gate triggers a LOUD security alarm & relentless chaser pursuit (anti-plothole!)
      if (effectiveId === 'yard_gerbang' && !d.open) {
        if (currentPhase === 'PASCA_GELAP' || currentPhase === 'REN_DI_DEPAN' || currentPhase === 'TEMUI_REN' || currentPhase === 'AKHIR_BAB') {
          playClick();
          showLine(bab4WalkUi.gateAlarmUi.postCalmLine);
          return;
        }
        d.open = true;
        d.collider.active = false;
        gateAlarmCtrl?.stop();
        gateAlarmCtrl = playGateAlarmSfx(6.5);
        noiseDisplayLevel = 1.0;
        showLine(bab4WalkUi.gateAlarmUi.alarmLine);
        intruder.triggerAlarmChase(camera);
        return;
      }
      d.open = !d.open;
      d.collider.active = !d.open;
      if (!d.open) nudgePlayerOutOfDoor(d.collider);
      playClick();
      emitNoise(camera.position.x, camera.position.z, intruderConfig.noise.door, 'door');
      showLine(d.open ? def.openText : def.closeText);
      if (effectiveId === 'kamar_pintu' && d.open && currentPhase === 'BLACKOUT_AWAL') {
        currentCheckpoint = 'door';
        setBab4Phase('BUKA_PINTU', bab4WalkUi.phaseObjectives.BUKA_PINTU);
      }
      return;
    }

    playClick();
    // Bagian 7.9 — Objek petunjuk baru di kamar saat PASCA_GELAP
    if (bab4PascaClues[effectiveId]) {
      const clue = bab4PascaClues[effectiveId];
      const s2 = loadStory();
      if (clue.evidence && addEvidence(s2.flags, clue.evidence)) saveStory(s2);
      story = s2;
      showLine(clue.text);
      pascaCluesFound.add(effectiveId);
      if (currentPhase === 'PASCA_GELAP' && !renDiDepanTriggered && pascaCluesFound.size >= 2) {
        setTimeout(() => triggerRenDiDepan(), 1900);
      }
      return;
    }

    if (effectiveId === 'kamar_laci' || effectiveId === 'dapur_lemari_kecil') {
      emitNoise(camera.position.x, camera.position.z, intruderConfig.noise.drawer, 'drawer');
    }
    const raw = typeof def.text === 'function' ? def.text(story.flags) : def.text;
    if (def.evidence) {
      const s2 = loadStory();
      if (addEvidence(s2.flags, def.evidence)) saveStory(s2);
    }
    showLine(raw);
  };

  const onKeyDown = (e) => {
    if (destroyed || !body.isConnected) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    // Single-press Esc unlocks pointer lock (pauses Bab 4) without leaving fullscreen when Keyboard Lock is active
    if (e.code === 'Escape' && isLocked && !e.repeat) {
      e.preventDefault();
      document.exitPointerLock?.();
      return;
    }
    // Phone ringing shortcuts (R = silence, T = answer)
    if (phoneRinging && !e.repeat) {
      if (e.code === 'KeyR') {
        e.preventDefault();
        resolvePhoneRing('silence');
        return;
      }
      if (e.code === 'KeyT') {
        e.preventDefault();
        resolvePhoneRing('answer');
        return;
      }
    }
    // Tombol H membuka Chatcat (REN_DI_DEPAN) atau pesan samar / Pilihan 6 saat blackout awal
    if (e.code === 'KeyH' && !e.repeat) {
      if (renDiDepanTriggered) {
        e.preventDefault();
        playClick();
        document.exitPointerLock?.();
        openWindow(chatcatApp);
        return;
      }
      if (blackoutPhoneOffered && !blackoutPhoneResolved) {
        e.preventDefault();
        openBlackoutPhoneChoice6();
        return;
      }
    }
    // Tombol F menyalakan/mematikan senter (aktif baik saat pointer-locked maupun setelah blackout)
    if (e.code === 'KeyF' && !e.repeat) {
      e.preventDefault();
      toggleFlashlight();
      return;
    }
    if (!isLocked) return;
    if (e.code === 'Space') e.preventDefault();
    keys.add(e.code);
    if (e.code === 'KeyE' && !e.repeat) {
      e.preventDefault();
      handleInteract();
    }
  };
  const onKeyUp = (e) => {
    keys.delete(e.code);
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // ---------- 6. SIMPLE AABB CIRCLE-VS-BOX COLLISION ----------
  const findCollisionAt = (px, pz) => {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (!c.active) continue;
      const cx = Math.max(c.minX, Math.min(px, c.maxX));
      const cz = Math.max(c.minZ, Math.min(pz, c.maxZ));
      const dx = px - cx;
      const dz = pz - cz;
      if (dx * dx + dz * dz < PLAYER_R * PLAYER_R) return c;
    }
    return null;
  };

  const getCurrentRoom = (px, pz) => {
    if (px < -5.2 || px > 6.8 || pz > 5.4) return bab4WalkUi.rooms.halaman;
    if (px < 0 && pz >= -4.2) return bab4WalkUi.rooms.kamar;
    if (pz < -4.2 && px <= 2.2) return bab4WalkUi.rooms.dapur;
    if (px >= 2.4 && pz < -1.6) return bab4WalkUi.rooms.wc;
    if (pz > 0.2) return bab4WalkUi.rooms.ruangKeluarga;
    return bab4WalkUi.rooms.lorong;
  };

  // ---------- 7. CROSSHAIR RAYCAST (<= 1.8m, wall-occluded) ----------
  const raycaster = new THREE.Raycaster();
  const centerNdc = new THREE.Vector2(0, 0);
  const allPickMeshes = [...wallMeshes, ...interactables];

  const isVisibleTree = (obj) => {
    let cur = obj;
    while (cur) {
      if (cur.visible === false) return false;
      cur = cur.parent;
    }
    return true;
  };

  const updateCrosshairTarget = () => {
    if (hidingSpotId) {
      activeTargetId = null;
      crossEl.classList.remove('active');
      promptEl.hidden = true;
      return;
    }
    raycaster.setFromCamera(centerNdc, camera);
    raycaster.far = bab4WalkUi.interactDistance;
    const hits = raycaster
      .intersectObjects(allPickMeshes, false)
      .filter((h) => isVisibleTree(h.object));
    const first = hits[0];
    const rawId = first?.object?.userData?.interactId || null;
    const id = rawId === 'rg_sofa' && camera.position.z < 2.35 ? 'H3' : rawId;
    activeTargetId = id;
    const def = id
      ? bab4HouseObjects[id] ||
        bab4PascaClues[id] ||
        (id === 'ren_outside' ? bab4RenOutside : id === 'kamar_laptop' ? bab4LaptopEasterEgg : null)
      : null;
    if (id && def) {
      let prompt = def.prompt;
      if (id === 'kamar_laptop') {
        const postBlackout =
          currentPhase === 'PASCA_GELAP' ||
          currentPhase === 'REN_DI_DEPAN' ||
          currentPhase === 'TEMUI_REN' ||
          currentPhase === 'AKHIR_BAB';
        prompt = postBlackout && lightsRestored ? bab4LaptopEasterEgg.promptLit : bab4LaptopEasterEgg.promptDark;
      } else if (doors.has(id)) {
        prompt = doors.get(id).open ? def.promptClose : def.promptOpen;
      } else if (id === 'kamar_gunting') {
        prompt = mcbStep === 'GET_SCISSORS' && !hasScissors
          ? bab4WalkUi.scissorsUi.promptTake
          : bab4WalkUi.scissorsUi.promptIdle;
      } else if (id === 'kamar_jendela') {
        const isOutside = camera.position.x < -5.2;
        if (isOutside) prompt = bab4WalkUi.windowVaultUi.promptIn;
        else if (mcbStep === 'CHECK_WINDOW') prompt = def.prompt;
        else if (windowBroken) prompt = bab4WalkUi.windowVaultUi.promptOut;
      } else if (id === 'dapur_mcb') {
        prompt = mcbRestoredLocal
          ? bab4WalkUi.mcbUi.promptDone
          : mcbLidOpen
            ? bab4WalkUi.mcbUi.promptFlip
            : mcbStep === 'CUT_AND_FLIP_MCB'
              ? bab4WalkUi.mcbUi.promptOpenHold
              : bab4WalkUi.mcbUi.promptCheckTied;
      }
      crossEl.classList.add('active');
      promptEl.textContent = prompt;
      promptEl.hidden = false;
    } else {
      crossEl.classList.remove('active');
      promptEl.hidden = true;
    }
  };

  // ---------- 8. DEBUG HOOK (Bagian 12.1) ----------
  window.__bab4Debug = {
    toggleLight() {
      debugBright = !debugBright;
      applyLightingMode();
      return debugBright;
    },
    toggleAssist() {
      assistMode = !assistMode;
      try { localStorage.setItem(ASSIST_KEY, assistMode ? '1' : '0'); } catch {}
      updateAssistBtn();
      applyLightingMode();
      return assistMode;
    },
    toggleFlashlight() {
      toggleFlashlight();
      return flashOn;
    },
    setBattery(val) {
      battery = Math.max(0, Math.min(100, Number(val) || 0));
      if (battery <= 0 && flashOn) flashOn = false;
      lowBatWarned = battery > blackoutConfig.battery.flickerBelow ? false : lowBatWarned;
      updateBatteryUI();
      applyLightingMode();
      return Math.ceil(battery);
    },
    toggleGhost() {
      const cur = intruder.getDebugInfo().ghost;
      return intruder.setDebugGhost(!cur);
    },
    pingNoise(radius = 12) {
      return emitNoise(camera.position.x, camera.position.z, radius, 'debug');
    },
    forcePhoneRing() {
      startPhoneRing();
      return true;
    },
    getState() {
      const ai = intruder.getDebugInfo();
      return {
        room: getCurrentRoom(camera.position.x, camera.position.z),
        pos: `${camera.position.x.toFixed(1)}, ${camera.position.z.toFixed(1)}`,
        debugBright,
        assistMode,
        flashOn,
        battery: Math.max(0, Math.ceil(battery)),
        locked: isLocked,
        hiding: hidingSpotId || '-',
        mcb: mcbRestoredLocal ? 'ON' : mcbLidOpen ? 'OPEN' : mcbStep,
        aiState: ai.state,
        aiDist: ai.dist,
        aiLoops: ai.loops,
        aiGhost: ai.ghost,
        caughtCount: story.flags?.caughtCount || 0,
      };
    },
  };

  // ---------- 9. RESIZE & MAIN LOOP ----------
  const resize = () => {
    const w = wrap.clientWidth || 640;
    const h = wrap.clientHeight || 400;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    updateRadialMask(flickerState);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(wrap);
  resize();

  let lastTs = performance.now();
  let bobPhase = 0;
  let stepAccum = 0;

  const animate = (now) => {
    if (!body.isConnected || destroyed) {
      destroyed = true;
      introTimers.forEach((t) => clearTimeout(t));
      clearTimeout(objTimer);
      clearTimeout(vnTimer);
      gateAlarmCtrl?.stop();
      chaseTenseAmb?.stop();
      chaseTenseAmb = null;
      drizzleAmb.stop();
      ro.disconnect();
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      document.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('happios:story-updated', onBab4StoryUpdate);
      if (document.pointerLockElement === canvas) document.exitPointerLock?.();
      if (window.__bab4Debug) delete window.__bab4Debug;
      renOutside.userData.disposeRenTextures?.();
      extWorld.dispose();
      renderer.dispose();
      return;
    }
    requestAnimationFrame(animate);

    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;

    // Gentle idle breathing & eye contact on 3D Ren waiting outside!
    if (renOutside.visible) {
      const rig = renOutside.userData.rig;
      if (rig) {
        rig.torsoGroup.position.y = 0.91 + Math.sin(now * 0.0028) * 0.009;
        const dx = camera.position.x - renOutside.position.x;
        const dz = camera.position.z - renOutside.position.z;
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - renOutside.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        renOutside.rotation.y += diff * Math.min(1, dt * 3.5);
      }
    }

    // Glow laptop screen gently when power is restored in PASCA_GELAP+ so player notices the easter egg!
    const lapPostBlackout =
      currentPhase === 'PASCA_GELAP' ||
      currentPhase === 'REN_DI_DEPAN' ||
      currentPhase === 'TEMUI_REN' ||
      currentPhase === 'AKHIR_BAB';
    lapScreenMat.emissiveIntensity = lapPostBlackout && lightsRestored ? 0.58 + Math.sin(now * 0.003) * 0.1 : 0;

    // TRUE PAUSE: when paused (Esc / cursor unlocked), modal open, ending active, or caught, freeze timers, battery, AI & movement!
    const isPaused = !isLocked || caughtLocked || callModalOpen || laptopModalOpen || renEndingActive;

    // Battery drain & low-battery (<10%) flashlight flicker (Bagian 6.2 & 10.1)
    if (!isPaused && flashOn && !introFlickerActive) {
      if (battery > blackoutConfig.battery.deadAt) {
        battery = Math.max(0, battery - blackoutConfig.battery.drainPerSec * dt);
        updateBatteryUI();
      }
      if (battery <= blackoutConfig.battery.deadAt) {
        flashOn = false;
        flickerState = 1;
        playFlashlightClick(false);
        showLine(bab4WalkUi.batteryDeadLine);
        applyLightingMode();
      } else if (battery <= blackoutConfig.battery.flickerBelow) {
        if (!lowBatWarned) {
          lowBatWarned = true;
          // Show low-battery warning as line so it NEVER overwrites persistent quest objective (like CHECK_WINDOW)!
          showLine(bab4WalkUi.batteryLowHint);
        }
        if (now >= flickerNextAt) {
          flickerState = Math.random() < 0.28 ? 0.08 + Math.random() * 0.25 : 0.72 + Math.random() * 0.28;
          flickerNextAt = now + 70 + Math.random() * 190;
          if (!debugBright && !lightsRestored) {
            flashlight.intensity = blackoutConfig.flashlight.intensity * flickerState;
            updateRadialMask(flickerState);
          }
        }
      } else if (flickerState !== 1) {
        flickerState = 1;
        if (!debugBright && !lightsRestored) {
          flashlight.intensity = blackoutConfig.flashlight.intensity;
          updateRadialMask(1);
        }
      }
    }

    // Animate MCB lid smoothly
    mcbLidPivot.rotation.y = THREE.MathUtils.lerp(
      mcbLidPivot.rotation.y,
      mcbLidOpen ? -Math.PI * 0.62 : 0,
      0.16,
    );

    // Hold E for 2 seconds to cut rope & open MCB cover (ONLY after taking scissors from Kamar Iko!)
    if (!isPaused && mcbStep === 'CUT_AND_FLIP_MCB' && !hidingSpotId && activeTargetId === 'dapur_mcb' && !mcbLidOpen && keys.has('KeyE')) {
      mcbHoldSec = Math.min(2.0, mcbHoldSec + dt);
      if (holdWrapEl) holdWrapEl.hidden = false;
      if (holdFillEl) holdFillEl.style.width = `${Math.round((mcbHoldSec / 2.0) * 100)}%`;
      if (mcbHoldSec >= 2.0) {
        mcbLidOpen = true;
        mcbRope.visible = false;
        mcbHoldSec = 0;
        if (holdWrapEl) holdWrapEl.hidden = true;
        playClick();
        emitNoise(camera.position.x, camera.position.z, intruderConfig.noise.drawer, 'mcb_lid');
        const s2 = loadStory();
        if (addEvidence(s2.flags, 'ev_mcb_turun')) saveStory(s2, { silent: true });
        story = s2;
        showLine(bab4WalkUi.mcbUi.clueLine);
      }
    } else if (mcbHoldSec > 0) {
      mcbHoldSec = 0;
      if (holdWrapEl) holdWrapEl.hidden = true;
    }

    // Hiding: Breath Meter (Space) & Phone Ring Trigger (Bagian 6.5, 6.6)
    if (!isPaused && hidingSpotId) {
      const spot = HIDE_SPOTS[hidingSpotId];
      hideElapsedSec += dt;
      if (gaspRecoverSec > 0) {
        holdingBreath = false;
        gaspRecoverSec = Math.max(0, gaspRecoverSec - dt);
        breathSec = hideConfig.breathMeterSec * (1 - gaspRecoverSec / hideConfig.recoverSec);
      } else if (keys.has('Space')) {
        holdingBreath = true;
        breathSec = Math.max(0, breathSec - dt * (spot?.drainMult || 1));
        if (breathSec <= 0) {
          holdingBreath = false;
          gaspRecoverSec = hideConfig.recoverSec;
          playGaspSfx();
          emitNoise(camera.position.x, camera.position.z, hideConfig.gaspNoiseRadius, 'gasp');
          showLine(bab4WalkUi.hideUi.gaspLine);
        }
      } else {
        holdingBreath = false;
        breathSec = Math.min(hideConfig.breathMeterSec, breathSec + dt * 1.5);
        breathSfxAccum += dt;
        if (breathSfxAccum >= 2.15) {
          breathSfxAccum = 0;
          playBreathSfx();
        }
      }
      if (breathFillEl) {
        breathFillEl.style.width = `${Math.round((breathSec / hideConfig.breathMeterSec) * 100)}%`;
        breathFillEl.classList.toggle('gasping', gaspRecoverSec > 0);
        breathFillEl.classList.toggle('holding', holdingBreath);
      }
      if (breathLabelEl) {
        breathLabelEl.textContent =
          gaspRecoverSec > 0
            ? bab4WalkUi.hideUi.gaspingLabel
            : holdingBreath
              ? bab4WalkUi.hideUi.holdingLabel
              : bab4WalkUi.hideUi.breathLabel;
      }

      // Trigger Phone Ring event once after 6s hiding while intruder is active!
      if (
        !phoneRingTriggered &&
        !phoneRinging &&
        hideElapsedSec >= phoneRingEvent.triggerAfterHidingSec &&
        intruder.getState() !== 'DORMANT' &&
        intruder.getState() !== 'GIVE_UP' &&
        intruder.getState() !== 'FLEE'
      ) {
        startPhoneRing();
      }
    }

    // Active phone ring 4s countdown (pauses cleanly when Esc/paused!)
    if (!isPaused && phoneRinging) {
      phoneRingLeft = Math.max(0, phoneRingLeft - dt);
      phoneRingSfxAccum += dt;
      if (phoneRingSfxAccum >= 1.35 && phoneRingLeft > 0.4) {
        phoneRingSfxAccum = 0;
        playPhoneRingSfx();
      }
      if (phoneTFillEl) {
        phoneTFillEl.style.width = `${Math.round((phoneRingLeft / phoneRingEvent.ringTimeoutSec) * 100)}%`;
      }
      if (phoneRingLeft <= 0) {
        resolvePhoneRing('ignore');
      }
    }

    // Smoothly push player out of doorway when closing a door while standing in the threshold
    if (!isPaused && doorPushTarget) {
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, doorPushTarget.x, 0.28);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, doorPushTarget.z, 0.28);
      if (Math.hypot(camera.position.x - doorPushTarget.x, camera.position.z - doorPushTarget.z) < 0.02) {
        camera.position.x = doorPushTarget.x;
        camera.position.z = doorPushTarget.z;
        doorPushTarget = null;
      }
    }

    // Smoothly animate hinged doors (pauses cleanly when paused)
    if (!isPaused) {
      doors.forEach((d) => {
        const target = d.open ? d.openAngle : 0;
        d.angle = THREE.MathUtils.lerp(d.angle, target, 0.14);
        d.pivot.rotation.y = d.angle;
      });
    }

    // Smoothly decay slim noise meter bar on left side
    if (!isPaused) {
      noiseDisplayLevel = Math.max(0, noiseDisplayLevel - dt * 1.15);
    }
    if (noiseFillEl) {
      noiseFillEl.style.height = `${Math.round(noiseDisplayLevel * 100)}%`;
      noiseFillEl.classList.toggle('med', noiseDisplayLevel >= 0.42 && noiseDisplayLevel < 0.72);
      noiseFillEl.classList.toggle('loud', noiseDisplayLevel >= 0.72);
    }

    // Window vault arc animation (jumping inside <-> outside backyard)
    if (!isPaused && vaultAnim) {
      vaultAnim.prog = Math.min(1, vaultAnim.prog + dt * 2.1);
      const t = vaultAnim.prog;
      camera.position.x = THREE.MathUtils.lerp(vaultAnim.fromX, vaultAnim.toX, t);
      camera.position.z = THREE.MathUtils.lerp(vaultAnim.fromZ, vaultAnim.toZ, t);
      camera.position.y = EYE_Y + Math.sin(t * Math.PI) * 0.34;
      if (t >= 1) {
        camera.position.y = EYE_Y;
        vaultAnim = null;
      }
    }

    // WASD Movement with wall/furniture sliding collision + bump noise (disabled while hiding, vaulting or paused!)
    let moving = false;
    const slow = keys.has('ShiftLeft') || keys.has('ShiftRight');
    if (!isPaused && !hidingSpotId && !vaultAnim) {
      let fwd = 0;
      let strafe = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) fwd += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) fwd -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) strafe += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) strafe -= 1;

      if (fwd !== 0 || strafe !== 0) {
        const len = Math.hypot(fwd, strafe);
        fwd /= len;
        strafe /= len;
        const speed = slow ? bab4WalkUi.speedSlow : bab4WalkUi.speedNormal;
        const sinY = Math.sin(yaw);
        const cosY = Math.cos(yaw);
        const mx = (-sinY * fwd + cosY * strafe) * speed * dt;
        const mz = (-cosY * fwd - sinY * strafe) * speed * dt;

        let bumpedFurniture = false;
        const nextX = camera.position.x + mx;
        const hitX = findCollisionAt(nextX, camera.position.z);
        if (!hitX) {
          camera.position.x = nextX;
          moving = true;
        } else if (!hitX.isWall && !hitX.id) {
          bumpedFurniture = true;
        }
        const nextZ = camera.position.z + mz;
        const hitZ = findCollisionAt(camera.position.x, nextZ);
        if (!hitZ) {
          camera.position.z = nextZ;
          moving = true;
        } else if (!hitZ.isWall && !hitZ.id) {
          bumpedFurniture = true;
        }

        if (bumpedFurniture && !slow && now - lastBumpAt > 2800) {
          lastBumpAt = now;
          playBumpSfx();
          emitNoise(camera.position.x, camera.position.z, intruderConfig.noise.bump, 'bump');
          showLine(bab4WalkUi.intruderLines.bumpFurniture);
        }
      }
    }

    if (moving) {
      bobPhase += dt * (slow ? 6.2 : 10.4);
      stepAccum += dt;
      const stepPeriod = slow ? 0.82 : 0.52;
      if (stepAccum >= stepPeriod) {
        stepAccum = 0;
        playFootstep(slow);
        const stepRadius = slow ? intruderConfig.noise.slow : intruderConfig.noise.walk;
        if (stepRadius > 0) {
          emitNoise(camera.position.x, camera.position.z, stepRadius, slow ? 'slow' : 'walk');
        }
      }
    } else {
      stepAccum = 0.25;
    }

    // Automatic phase progression: BUKA_PINTU -> LORONG_EKSPLOR (10s) -> PENYUSUP_MASUK! (pauses when paused)
    if (!isPaused && !introFlickerActive) {
      // Bagian 7.7 — Jika 6A + 7B (waitedInRoom): setelah 25 detik di kamar, penyusup memaksa masuk lewat jendela!
      if (waitedInRoomActive && camera.position.x <= 0.35 && (currentPhase === 'BLACKOUT_AWAL' || currentPhase === 'BUKA_PINTU')) {
        waitedInRoomSec += dt;
        if (waitedInRoomSec >= bab4BlackoutChatAndCall.reply7B.waitTriggerSec) {
          waitedInRoomActive = false;
          if (blackoutCallActive) {
            blackoutCallActive = false;
            playDisconnectSfx();
          }
          showLine(bab4BlackoutChatAndCall.reply7B.waitTimeoutLine);
          startIntruderBreakIn();
        }
      }

      if (camera.position.x > 0.35) {
        waitedInRoomActive = false;
        // Bagian 7.7 — Telepon Ren terputus saat Iko melangkah ke lorong!
        if (blackoutCallActive) {
          blackoutCallActive = false;
          const [d1, d2] = bab4BlackoutChatAndCall.disconnectLines;
          showLine(d1, 'Ren (Telepon)');
          setTimeout(() => {
            if (body.isConnected && !destroyed) showLine(d2, 'Ren (Telepon)');
          }, 1250);
          setTimeout(() => {
            if (body.isConnected && !destroyed) {
              playDisconnectSfx();
              showLine(bab4BlackoutChatAndCall.disconnectSys, 'HP Iko');
            }
          }, 2500);
        }
      }

      if (currentPhase === 'BUKA_PINTU' && camera.position.x > 0.35) {
        setBab4Phase('LORONG_EKSPLOR', bab4WalkUi.phaseObjectives.LORONG_EKSPLOR);
        lorongExploreSec = 0;
      } else if (currentPhase === 'LORONG_EKSPLOR') {
        lorongExploreSec += dt;
        if (lorongExploreSec >= 10.0) {
          startIntruderBreakIn();
        }
      } else if (currentPhase === 'PASCA_GELAP' && !renDiDepanTriggered) {
        pascaElapsedSec += dt;
        if (pascaElapsedSec >= 35.0) {
          triggerRenDiDepan();
        }
      }
    }

    // Update Intruder Stealth AI (Bagian 6.4 & 6.5 — freezes cleanly when paused!)
    intruder.update(dt, {
      camera,
      flashOn: flashOn && battery > 0,
      isHiding: !!hidingSpotId,
      holdingBreath,
      gasping: gaspRecoverSec > 0,
      frozen: isPaused || introFlickerActive,
    });

    // Sync Bab 3 window-runner tense backsound (`startTenseAmbience` + `playJumpscareStinger`) whenever intruder chases player!
    const aiStateNow = intruder.getState();
    const isBeingChased = !caughtLocked && (aiStateNow === 'HUNT' || aiStateNow === 'ALARM_HUNT');
    if (isBeingChased && !chaseTenseAmb) {
      chaseTenseAmb = startTenseAmbience();
      if (now - lastChaseStingerAt > 4000) {
        lastChaseStingerAt = now;
        playJumpscareStinger();
      }
    } else if (!isBeingChased && chaseTenseAmb) {
      chaseTenseAmb.stop();
      chaseTenseAmb = null;
    }

    // Subtle quest item marker (helps player spot Scissors on desk or MCB in kitchen inside flashlight beam!)
    if (!hidingSpotId && mcbStep === 'GET_SCISSORS' && !hasScissors) {
      questRing.visible = true;
      questRing.position.set(scissorsGroup.position.x, scissorsGroup.position.y + 0.14, scissorsGroup.position.z);
      questRing.lookAt(camera.position);
      questRing.scale.setScalar(1 + Math.sin(now * 0.0055) * 0.15);
    } else if (!hidingSpotId && (mcbStep === 'CHECK_MCB_TIED' || mcbStep === 'CUT_AND_FLIP_MCB') && !mcbRestoredLocal) {
      questRing.visible = true;
      questRing.position.set(-1.02, 1.56, -7.56);
      questRing.lookAt(camera.position);
      questRing.scale.setScalar(1 + Math.sin(now * 0.0055) * 0.15);
    } else {
      questRing.visible = false;
    }

    // Subtle nearest hiding-spot aid if caughtCount >= 3 (Bagian 6.8)
    const showAid = !hidingSpotId && (story.flags?.caughtCount || 0) >= 3 && intruder.getState() !== 'DORMANT';
    aidRing.visible = showAid;
    if (showAid) {
      let nearest = HIDE_SPOT_POS[0];
      let bestD = Infinity;
      HIDE_SPOT_POS.forEach((sp) => {
        const d = (sp.x - camera.position.x) ** 2 + (sp.z - camera.position.z) ** 2;
        if (d < bestD) { bestD = d; nearest = sp; }
      });
      aidRing.position.set(nearest.x, nearest.y, nearest.z);
      aidRing.lookAt(camera.position);
      aidRing.scale.setScalar(1 + Math.sin(now * 0.005) * 0.14);
    }

    if (!hidingSpotId && !vaultAnim) {
      const bobY = moving ? Math.sin(bobPhase) * (slow ? 0.014 : 0.03) : 0;
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, EYE_Y + bobY, 0.22);
    }
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;

    updateCrosshairTarget();
    renderer.render(scene, camera);
  };

  requestAnimationFrame(animate);
}
