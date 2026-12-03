import * as THREE from 'three';
import {
  bab5BandCData,
  bab5IntroData,
  chaseConfig,
} from '../../data/bab5-scenes.js';
import { bab4ArchiveData } from '../../data/bab4-scenes.js';
import { loadStory, saveStory } from '../story.js';
import { triggerAutoSave } from '../save-system.js';
import {
  playClick,
  playFootstep,
  playFlashlightClick,
  playLockClickSfx,
  playDisconnectSfx,
  playBreathSfx,
  playBumpSfx,
  playVibrate,
  playStatic,
  playDoorCreakSfx,
  playJumpscareStinger,
  startBab5ChaseMusic,
} from '../sound.js';
import { openCatatanIkoModal } from './catatan-iko.js';
import { openArsipRekamanModal } from './arsip-rekaman.js';
import { requestSafePointerLock, createMouseLookFilter } from './pointer-lock-utils.js';
import {
  createRenHumanoid,
  setHumanoidPose,
  animateHumanoidWalk,
  animateHumanoidRun,
} from './humanoid.js';
import { buildIkoHouse3D } from './iko-house-3d.js';
import { createEnding6EpilogueDirector } from './bab5-ending6-epilogue.js';
import { showRenOsTwistAndCard } from './bab5-renos-twist.js';
import { openEndingGallery } from './ending-gallery.js';

const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, ...opts });

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function recordEndingUnlocked(endingId) {
  const s = loadStory();
  if (!Array.isArray(s.flags.endingUnlocked)) s.flags.endingUnlocked = [];
  if (!s.flags.endingUnlocked.includes(endingId)) {
    s.flags.endingUnlocked.push(endingId);
    s.flags.endingUnlocked.sort((a, b) => a - b);
  }
  s.phase = 'ENDING_DONE';
  saveStory(s, { silent: true });
  triggerAutoSave(`Bab 5 • Ending ${endingId}`);
}

/**
 * Bab 5 — Tahap 5 (Band C):
 * - startMode:
 *   'send_away' -> Dialog "Ren, pergi." -> ke kasur -> Ren muncul di jendela -> CHASE_RUMAH -> CHASE_LUAR -> Ruko Bakso (E5) / Secret at Pagar (E6)
 *   'chase'     -> Langsung ke awal CHASE_RUMAH di kamar Iko (debug jump E5)
 *   'secret'    -> Langsung ke titik keputusan pagar (debug jump E6, memastikan foundLaptopEasterEgg = true)
 */
export function renderBab5ChaseScene(body, rerender, startMode = 'send_away') {
  let destroyed = false;
  const initStory = loadStory();
  let battery = typeof initStory.flags?.flashBatteryLeft === 'number' ? Math.max(25, initStory.flags.flashBatteryLeft) : 62;
  let caughtCount = Number(initStory.flags?.caughtInChase) || 0;

  body.innerHTML = `
    <div class="cam-wrap b4-wrap b5-chase-wrap">
      <canvas class="cam-canvas"></canvas>
      <div class="cam-vignette b5-vignette"></div>
      <div class="b5-danger-vignette" data-ch-danger></div>
      <div class="b5-e3-narrow" data-ch-narrow></div>

      <div class="cam-hud-top">
        <span class="cam-rec" data-ch-rec><i class="cam-dot"></i> REC • 22:18:03</span>
        <span class="b4-battery" data-ch-bat title="Senter (F)">
          <span class="b4-bat-icon"><span class="b4-bat-fill" data-ch-batfill></span></span>
          <span class="b4-bat-pct" data-ch-batpct>${Math.ceil(battery)}%</span>
        </span>
        <button class="cam-arsip-btn" type="button" data-ch-arsip title="${esc(bab4ArchiveData.title)}">📼 ${esc(bab4ArchiveData.buttonLabel)}</button>
        <button class="cam-catatan-btn" type="button" title="Catatan Iko">📓</button>
      </div>
      <div class="cam-id-tag" data-ch-tag>${esc(bab5BandCData.camTag)}</div>

      <div class="b4-objective" data-ch-obj></div>
      <div class="b4-crosshair" data-ch-cross></div>
      <div class="b4-prompt" data-ch-prompt hidden></div>
      <div class="b4-hold-wrap" data-ch-holdwrap hidden>
        <div class="b4-hold-fill" data-ch-holdfill></div>
      </div>

      <div class="b4-lock-overlay" data-ch-lock hidden>
        <div class="b4-lock-box">
          <div class="b4-lock-title" data-ch-locktitle></div>
          <div class="b4-lock-hint">Klik layar untuk bergerak (WASD + Mouse) • E: interaksi/rintangan • F: senter • Esc: jeda</div>
        </div>
      </div>

      <!-- PG Disconnect Caught Overlay (Zero Violence!) -->
      <div class="b4-caught-overlay" data-ch-caught hidden>
        <div class="b4-caught-box">
          <div class="b4-caught-title">${esc(bab5BandCData.chaseUi.caughtOverlay.title)}</div>
          <div class="b4-caught-sub" data-ch-caughtsub>${esc(bab5BandCData.chaseUi.caughtOverlay.sub)}</div>
        </div>
      </div>

      <!-- Ending 6 Secret Freeze-Time Choice at Pagar (ONLY shown if foundLaptopEasterEgg === true!) -->
      <div class="b5-freeze-overlay" data-ch-freeze hidden>
        <div class="b5-freeze-card">
          <div class="b5-freeze-title">${esc(bab5BandCData.ending6.freezeTitle)}</div>
          <div class="b5-freeze-sub">${esc(bab5BandCData.ending6.freezeSub)}</div>
          <div class="b5-freeze-btns">
            <button type="button" class="b5-choice-btn secret-hug" data-ch-hug>${esc(bab5BandCData.ending6.btnHug)}</button>
            <button type="button" class="b5-choice-btn" data-ch-keeprun>${esc(bab5BandCData.ending6.btnKeepRunning)}</button>
          </div>
        </div>
      </div>

      <!-- Ending 5 Phone Notification Overlay -->
      <div class="b5-mini-modal" data-ch-phone hidden>
        <div class="b5-mini-card">
          <div class="b5-locked-phone">
            <div class="b5-locked-phhead">${esc(bab5BandCData.ending5.phoneOverlay.header)}</div>
            <div class="b5-locked-msg">${esc(bab5BandCData.ending5.phoneOverlay.msg)}</div>
          </div>
          <button type="button" class="b5-choice-btn" data-ch-phoneoff>${esc(bab5BandCData.ending5.phoneOverlay.turnOffBtn)}</button>
        </div>
      </div>

      <!-- REN_OS Reveal Overlay (Ending 5 & Ending 6) -->
      <div class="b5-renos-overlay" data-ch-renos hidden>
        <div class="b5-renos-bar">
          <span data-ch-renostitle>REN_OS</span>
          <span>TARGET: HP_IKO</span>
        </div>
        <div class="b5-renos-desk">
          <div class="b5-renos-dlg">
            <div class="b5-renos-dlgh">SYSTEM STATUS</div>
            <div class="b5-renos-dlgp b5-renos-status-lines" data-ch-renoslines></div>
            <button type="button" class="b5-choice-btn" data-ch-renosnext></button>
          </div>
        </div>
      </div>

      <!-- Ending 6 Typed Confession Overlay (with Glitch + Shake Uppercase Line!) -->
      <div class="b5-secret-confess" data-ch-confess hidden>
        <div class="b5-secret-speaker" data-ch-cspeaker></div>
        <div class="b5-secret-text" data-ch-ctext></div>
        <div class="b5-vn-skip">${esc(bab5IntroData.skipHint)}</div>
      </div>

      <!-- Stage Intertitle Overlay (Ending 6 walk & living-together epilogue vignettes) -->
      <div class="b5-stage-overlay" data-ch-stage hidden>
        <div class="b5-stage-card">
          <div class="b5-stage-tag" data-ch-stagetag></div>
          <div class="b5-stage-title" data-ch-stagetitle></div>
          <div class="b5-stage-text" data-ch-stagetext></div>
        </div>
      </div>

      <!-- Final Ending Card Overlay (Ending 5 or Ending 6) -->
      <div class="b5-endcard-overlay" data-ch-endcard hidden>
        <div class="b5-endcard-box">
          <div class="b5-endcard-badge" data-ch-ecbadge></div>
          <div class="b5-endcard-name" data-ch-ecname></div>
          <div class="b5-endcard-tag" data-ch-ectag></div>
          <div class="b5-endcard-sub" data-ch-ecsub></div>
          <button type="button" class="b5-choice-btn" data-ch-ecback></button>
        </div>
      </div>

      <div class="cam-vn b5-vn" data-ch-vn hidden>
        <div class="cam-vn-name" data-ch-vnname></div>
        <div class="cam-vn-text" data-ch-vntext></div>
        <div class="b5-vn-skip" data-ch-skip hidden>${esc(bab5IntroData.skipHint)}</div>
      </div>
    </div>`;

  const wrap = body.querySelector('.cam-wrap');
  const canvas = body.querySelector('.cam-canvas');
  const dangerEl = body.querySelector('[data-ch-danger]');
  const narrowEl = body.querySelector('[data-ch-narrow]');
  const recEl = body.querySelector('[data-ch-rec]');
  const batFillEl = body.querySelector('[data-ch-batfill]');
  const batPctEl = body.querySelector('[data-ch-batpct]');
  const tagEl = body.querySelector('[data-ch-tag]');
  const objEl = body.querySelector('[data-ch-obj]');
  const crossEl = body.querySelector('[data-ch-cross]');
  const promptEl = body.querySelector('[data-ch-prompt]');
  const holdWrapEl = body.querySelector('[data-ch-holdwrap]');
  const holdFillEl = body.querySelector('[data-ch-holdfill]');
  const lockOverlay = body.querySelector('[data-ch-lock]');
  const lockTitle = body.querySelector('[data-ch-locktitle]');
  const caughtEl = body.querySelector('[data-ch-caught]');
  const caughtSubEl = body.querySelector('[data-ch-caughtsub]');
  const freezeEl = body.querySelector('[data-ch-freeze]');
  const phoneEl = body.querySelector('[data-ch-phone]');
  const renOsEl = body.querySelector('[data-ch-renos]');
  const confessEl = body.querySelector('[data-ch-confess]');
  const cSpeakerEl = body.querySelector('[data-ch-cspeaker]');
  const cTextEl = body.querySelector('[data-ch-ctext]');
  const stageEl = body.querySelector('[data-ch-stage]');
  const stageTagEl = body.querySelector('[data-ch-stagetag]');
  const stageTitleEl = body.querySelector('[data-ch-stagetitle]');
  const stageTextEl = body.querySelector('[data-ch-stagetext]');
  const endCardEl = body.querySelector('[data-ch-endcard]');
  const vnBox = body.querySelector('[data-ch-vn]');
  const vnNameEl = body.querySelector('[data-ch-vnname]');
  const vnTextEl = body.querySelector('[data-ch-vntext]');
  const vnSkipEl = body.querySelector('[data-ch-skip]');

  body.querySelector('.cam-catatan-btn').onclick = (e) => {
    e.stopPropagation();
    document.exitPointerLock?.();
    openCatatanIkoModal(wrap);
  };
  body.querySelector('[data-ch-arsip]').onclick = (e) => {
    e.stopPropagation();
    document.exitPointerLock?.();
    openArsipRekamanModal(wrap);
  };

  // ---------- Timers, Objective & Auto-Advancing Dialogue ----------
  const pendingTimers = new Set();
  const safeTimeout = (fn, ms) => {
    const id = setTimeout(() => {
      pendingTimers.delete(id);
      if (!destroyed && wrap.isConnected) fn();
    }, ms);
    pendingTimers.add(id);
    return id;
  };
  const clearAllTimers = () => {
    pendingTimers.forEach((id) => clearTimeout(id));
    pendingTimers.clear();
  };

  const setObjective = (text) => {
    if (!objEl) return;
    if (!text) {
      objEl.classList.remove('visible', 'pulse');
      objEl.textContent = '';
      return;
    }
    objEl.textContent = `• ${text}`;
    objEl.classList.add('visible', 'pulse');
    safeTimeout(() => objEl.classList.remove('pulse'), 1800);
  };

  let dialogLocked = true;
  let modalOpen = false;
  let isLocked = false;
  let hasLockedOnce = false;
  let activeTargetId = null;

  let activeAutoTimer = null;
  let advanceLineNow = null;
  let toastTimer = null;

  const clearAutoAdvance = () => {
    clearTimeout(activeAutoTimer);
    activeAutoTimer = null;
    advanceLineNow = null;
    if (vnSkipEl) vnSkipEl.hidden = true;
  };

  const updateLockUI = () => {
    const canControl = !dialogLocked && !modalOpen && (phase === 'GO_BED' || phase === 'CHASE');
    lockOverlay.hidden = !canControl || isLocked;
    lockTitle.textContent = hasLockedOnce ? 'Dijeda' : '';
    crossEl.style.display = canControl ? '' : 'none';
  };

  const showToast = (text, speaker = 'Sistem', ms = 2600) => {
    if (!text) return;
    clearTimeout(toastTimer);
    vnNameEl.textContent = speaker;
    vnTextEl.textContent = text;
    if (vnSkipEl) vnSkipEl.hidden = true;
    vnBox.hidden = false;
    toastTimer = safeTimeout(() => {
      if (!dialogLocked) vnBox.hidden = true;
    }, ms);
  };

  const runAutoDialog = (items, onFinish) => {
    clearTimeout(toastTimer);
    clearAutoAdvance();
    dialogLocked = true;
    document.exitPointerLock?.();
    updateLockUI();

    const step = (idx) => {
      if (destroyed || !wrap.isConnected) return;
      clearAutoAdvance();
      const it = items[idx];
      if (!it) {
        vnBox.hidden = true;
        onFinish?.();
        return;
      }
      const showNow = () => {
        if (destroyed || !wrap.isConnected) return;
        vnNameEl.textContent = it.speaker || '';
        vnTextEl.textContent = it.text || '';
        if (vnSkipEl) vnSkipEl.hidden = false;
        vnBox.hidden = false;
        const next = () => step(idx + 1);
        advanceLineNow = next;
        const durMs = it.ms || Math.min(2900, Math.max(1750, 1050 + (it.text?.length || 0) * 36));
        activeAutoTimer = safeTimeout(next, durMs);
      };
      if (it.pauseBeforeMs) {
        vnBox.hidden = true;
        activeAutoTimer = safeTimeout(showNow, it.pauseBeforeMs);
      } else {
        showNow();
      }
    };
    step(0);
  };

  vnBox.addEventListener('click', (e) => {
    e.stopPropagation();
    if (advanceLineNow) {
      playClick();
      const fn = advanceLineNow;
      clearAutoAdvance();
      fn();
    }
  });

  // ---------- Three.js Seamless World: Exact Bab 4/5 Iko House + Full Neighborhood + OPEN Ruko Bakso Mie! ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0e1c);
  scene.fog = new THREE.FogExp2(0x0b0e1c, 0.022);

  const EYE_Y = 1.54;
  const PLAYER_R = 0.28;
  const camera = new THREE.PerspectiveCamera(68, 16 / 10, 0.08, 165);
  camera.rotation.order = 'YXZ';
  let yaw = -Math.PI / 2;
  let pitch = -0.02;
  scene.add(camera);

  // Flashlight attached to camera (F toggle)
  let flashOn = false;
  const flashlight = new THREE.SpotLight(0xfff5e4, 0, 18, Math.PI / 5.2, 0.55, 1.35);
  flashlight.position.set(0, -0.03, 0);
  const flashTarget = new THREE.Object3D();
  flashTarget.position.set(0, -0.03, -4);
  camera.add(flashlight, flashTarget);
  flashlight.target = flashTarget;

  const ambient = new THREE.AmbientLight(0xb8b2d4, 0.85);
  scene.add(ambient);

  const house = buildIkoHouse3D(scene, {
    openInteriorDoors: true,
    openFrontDoor: false,
    openBaksoRuko: true, // OPEN brightly lit Ruko Bakso Mie across from school + Mang Bakso NPC!
  });

  // Warm streetlamps guiding the outdoor chase route from Iko's street -> Warung -> Neighborhood Exit -> Zebra -> Ruko Bakso!
  [
    [11.4, 4.8, 11.0],
    [11.4, 4.8, 16.4],
    [23.5, 4.8, 16.4],
    [35.4, 4.8, 16.4],
    [35.4, 4.8, 30.0],
    [35.4, 4.8, 43.4],
    [25.0, 4.8, 44.0],
    [17.0, 4.8, 40.5], // Streetlamp where Ren stops in Ending 5!
  ].forEach(([lx, ly, lz]) => {
    const sl = new THREE.PointLight(0xffdca0, 2.2, 19, 1.3);
    sl.position.set(lx, ly, lz);
    scene.add(sl);
  });

  // Register interactive house props
  house.registerInteractable('chase_bed', house.bedGroup);
  house.registerInteractable('chase_front_door', house.frontDoorPivot);
  house.registerInteractable('chase_gate', house.gatePivot);

  // Large roadside wheeled trash bins along the curb (knock with E -> tips ACROSS road & slows Ren 25% for 2.0s!)
  const obstacles = [];
  const makeObstacle = (id, x, z, fallAxis, fallSign, shiftX, shiftZ) => {
    const g = new THREE.Group();
    const binMat = mat(0x2f5e48, { roughness: 0.78 });
    const lidMat = mat(0x1f3d2f, { roughness: 0.72 });
    const wheelMat = mat(0x1e2026);
    const stripeMat = mat(0xf2d15b, { emissive: 0x6b5816, emissiveIntensity: 0.35 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.96, 0.56), binMat);
    body.position.y = 0.54;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.1, 0.58), stripeMat);
    stripe.position.y = 0.72;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.62), lidMat);
    lid.position.y = 1.06;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.08), wheelMat);
    handle.position.set(0, 1.0, -0.32);
    [-0.24, 0.24].forEach((wx) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 10), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.11, -0.22);
      g.add(w);
    });
    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, 1.15), mat(0xffffff, { transparent: true, opacity: 0.01 }));
    hit.position.y = 0.68;
    g.add(body, stripe, lid, handle, hit);
    g.position.set(x, 0, z);
    scene.add(g);
    house.registerInteractable(id, g);
    const rec = {
      id,
      group: g,
      origX: x,
      origZ: z,
      pos: new THREE.Vector3(x, 0, z),
      fallAxis,
      fallSign,
      shiftX,
      shiftZ,
      knocked: false,
      slowedRen: false,
    };
    obstacles.push(rec);
    return rec;
  };
  // Right-hand rule: +rotZ tips +Y toward -X; -rotZ tips +Y toward +X; +rotX tips +Y toward +Z; -rotX tips +Y toward -Z!
  makeObstacle('obs_2', 13.05, 9.8,  'z',  1, -0.95, 0);    // Jalan Iko (N-S): falls West (-X) ACROSS road!
  makeObstacle('obs_3', 22.8,  18.1, 'x', -1,  0,   -0.95); // Jalan tengah (E-W): falls North (-Z) ACROSS road!
  makeObstacle('obs_4', 33.55, 29.5, 'z', -1,  0.95, 0);    // Jalan keluar (N-S): falls East (+X) ACROSS road!
  makeObstacle('obs_5', 25.0,  41.2, 'x',  1,  0,    1.15); // Jalan sekolah (E-W): falls South (+Z) ACROSS road!

  // 3D Ren Chaser
  const renMesh = createRenHumanoid({ scale: 0.95 });
  renMesh.position.set(5.28, 0.02, 2.22);
  renMesh.rotation.y = -Math.PI / 2;
  scene.add(renMesh);

  // Guiding waypoint beacon ring so the player always knows where to sprint!
  const guideRing = new THREE.Mesh(
    new THREE.RingGeometry(0.22, 0.34, 24),
    mat(0xffd97d, { emissive: 0xffb84d, emissiveIntensity: 0.85, side: THREE.DoubleSide }),
  );
  guideRing.visible = false;
  scene.add(guideRing);

  // Ordered Chase Waypoints (exact coordinates in iko-house-3d world!)
  // Ruko Bakso Mie open doorway: X = -13.2 + 19.4 = 6.2, Z = -15.88 + 54.4 = 38.52
  const CHASE_WAYPOINTS = [
    new THREE.Vector3(-4.35, 0, -1.65), // 0: Kamar window
    new THREE.Vector3(0.0, 0, -0.55),   // 1: Pintu kamar (CP 1)
    new THREE.Vector3(2.55, 0, -0.55),  // 2: Lorong -> Archway
    new THREE.Vector3(4.35, 0, 1.85),   // 3: Ruang Keluarga
    new THREE.Vector3(6.8, 0, 1.85),    // 4: Pintu depan (CP 2, hold E 1.2s)
    new THREE.Vector3(8.75, 0, 2.68),   // 5: Pagar depan (CP 3, Secret Choice!)
    new THREE.Vector3(11.4, 0, 2.68),   // 6: Jalan rumah Iko
    new THREE.Vector3(11.4, 0, 16.4),   // 7: Sudut Warung Bu Sari
    new THREE.Vector3(35.4, 0, 16.4),   // 8: Sudut jalan perumahan
    new THREE.Vector3(35.4, 0, 44.2),   // 9: Keluar entry perumahan -> jalan lurus sekolah
    new THREE.Vector3(19.4, 0, 44.2),   // 10: Zebra Cross depan SMA (CP 4)
    new THREE.Vector3(6.2, 0, 42.0),    // 11: Seberang Ruko Bakso Mie
    new THREE.Vector3(6.2, 0, 38.4),    // 12: Masuk Ruko Bakso Mie (Ending 5!)
  ];

  const CHECKPOINT_DATA = {
    start: {
      // Dead center of Kamar Iko on the rug (-2.75, -1.55) — 100% clear of bed, desk, closet & doorway!
      player: [-2.75, -1.55],
      yaw: -Math.PI / 2, // Facing East toward the open bedroom doorway!
      ren: [-5.52, -1.65], // Ren stays outside the window until Iko exits Kamar Iko!
      renWp: 1,
      frontOpen: false,
      gateOpen: false,
      outside: false,
      waitUntilExitRoom: true,
    },
    pintuKamar: {
      player: [0.85, -0.55],
      yaw: -Math.PI / 2,
      ren: [-4.45, -1.65], // Well behind in Kamar Iko (~5.4m gap)
      renWp: 1,
      frontOpen: false,
      gateOpen: false,
      outside: false,
    },
    pintuDepan: {
      player: [7.65, 2.05],
      yaw: -Math.PI / 2,
      ren: [1.65, -0.55], // Back in Lorong (~6.5m gap)
      renWp: 3,
      frontOpen: true,
      gateOpen: false,
      outside: false,
    },
    pagar: {
      player: [11.4, 4.4],
      yaw: Math.PI,
      ren: [5.6, 1.85], // Back inside living room doorway (~6.3m gap)
      renWp: 5,
      frontOpen: true,
      gateOpen: true,
      outside: true,
    },
    zebra: {
      player: [19.4, 44.2],
      yaw: Math.PI / 2,
      ren: [31.5, 44.2], // ~12m behind on outdoor sprint street!
      renWp: 10,
      frontOpen: true,
      gateOpen: true,
      outside: true,
    },
  };

  // ---------- CHASE & STORY STATE ----------
  // Phases: 'SEND_AWAY' | 'GO_BED' | 'WINDOW_APPEAR' | 'CHASE' | 'FREEZE_SECRET' | 'E5_SHELTER' | 'E6_HUG' | 'DONE'
  let phase = 'SEND_AWAY';
  let currentCheckpoint = 'start';
  let frontDoorOpened = false;
  let frontDoorHoldSec = 0;
  let gateOpened = false;
  let secretChoiceDone = false;
  let renWpIdx = 1;
  let renWaitingWindow = false;
  let renSlowTimer = 0;
  let respawnGraceTimer = 0;
  let renCaughtLock = false;
  let renStepAccum = 0;
  let breathAccum = 0;
  let renLeavingAnim = null;
  let e6HugAnim = null;
  let e6Epilogue = null;
  let chaseMusic = null;

  const ensureChaseMusic = (active) => {
    if (active && !chaseMusic) {
      chaseMusic = startBab5ChaseMusic();
    } else if (!active && chaseMusic) {
      chaseMusic.stop();
      chaseMusic = null;
    }
  };

  const setFrontDoorOpen = (open) => {
    frontDoorOpened = !!open;
    house.frontDoorPivot.rotation.y = open ? -Math.PI * 0.48 : 0;
    house.frontDoorCol.active = !open;
  };
  const setGateOpen = (open) => {
    gateOpened = !!open;
    const gState = house.doors.get('yard_gerbang');
    if (gState) {
      gState.open = !!open;
      gState.pivot.rotation.y = open ? gState.openAngle : 0;
      gState.collider.active = !open;
    }
  };

  const updateBatteryUI = () => {
    const pct = Math.max(0, Math.ceil(battery));
    if (batPctEl) batPctEl.textContent = `${pct}%`;
    if (batFillEl) batFillEl.style.width = `${Math.min(100, pct)}%`;
  };
  updateBatteryUI();

  const toggleFlashlight = () => {
    if (phase !== 'CHASE' && phase !== 'GO_BED') return;
    if (!flashOn && battery <= 0) return;
    flashOn = !flashOn;
    playFlashlightClick(flashOn);
    flashlight.intensity = flashOn ? 5.2 : 0;
    if (flashOn) showToast(bab5BandCData.chaseUi.flashOnLine, 'Iko', 2200);
  };

  const loadCheckpoint = (cpKey) => {
    const cp = CHECKPOINT_DATA[cpKey] || CHECKPOINT_DATA.start;
    currentCheckpoint = cpKey;
    camera.position.set(cp.player[0], EYE_Y, cp.player[1]);
    yaw = cp.yaw;
    pitch = -0.02;
    renMesh.position.set(cp.ren[0], 0.02, cp.ren[1]);
    renMesh.rotation.y = cp.waitUntilExitRoom ? Math.PI / 2 : 0;
    renMesh.visible = true;
    setHumanoidPose(renMesh, 'stand');
    renWpIdx = cp.renWp;
    renWaitingWindow = !!cp.waitUntilExitRoom;
    renSlowTimer = 0;
    respawnGraceTimer = 0.65;
    frontDoorHoldSec = 0;
    holdWrapEl.hidden = true;
    setFrontDoorOpen(cp.frontOpen);
    setGateOpen(cp.gateOpen);

    // Reset ALL roadside trash bins upright whenever respawning at a checkpoint!
    obstacles.forEach((o) => {
      o.knocked = false;
      o.slowedRen = false;
      o.pos.set(o.origX, 0, o.origZ);
      o.group.position.set(o.origX, 0, o.origZ);
      o.group.rotation.set(0, 0, 0);
    });

    // Dim interior slightly during tense chase while keeping streetlights & Ruko Bakso super visible
    ambient.intensity = 0.44;
    house.roomLights.forEach((l) => { l.intensity = (l.userData.baseIntensity || 1) * 0.62; });
    tagEl.textContent = cp.outside ? bab5BandCData.chaseUi.camTagOutside : bab5BandCData.chaseUi.camTagHouse;
    setObjective(
      cp.outside
        ? bab5BandCData.chaseUi.objectives.STREET
        : cp.frontOpen
          ? bab5BandCData.chaseUi.objectives.YARD
          : bab5BandCData.chaseUi.objectives.HOUSE,
    );
  };

  const showEndingCard = (endingId) => {
    ensureChaseMusic(false);
    phase = 'DONE';
    modalOpen = true;
    dialogLocked = true;
    document.exitPointerLock?.();
    setObjective('');
    guideRing.visible = false;
    dangerEl.style.opacity = '0';
    wrap.classList.remove('b5-timefreeze', 'b5-screen-shake', 'b5-secret-mood');
    vnBox.hidden = true;
    phoneEl.hidden = true;
    renOsEl.hidden = true;
    confessEl.hidden = true;
    stageEl.hidden = true;
    freezeEl.hidden = true;
    updateLockUI();

    showRenOsTwistAndCard(wrap, {
      endingId,
      onBackToMenu: () => {
        const sBack = loadStory();
        sBack.phase = 'PILIHAN_UTAMA';
        saveStory(sBack, { silent: true });
        destroyed = true;
        rerender?.();
      },
      onOpenGallery: () => openEndingGallery(),
    });
  };

  // ---------- ENDING 5: RUKO BAKSO DEKAT SEKOLAH (Bagian 11.4 + Ruko Bakso!) ----------
  const startEnding5Shelter = () => {
    if (phase === 'E5_SHELTER' || phase === 'DONE') return;
    ensureChaseMusic(false);
    phase = 'E5_SHELTER';
    dialogLocked = true;
    document.exitPointerLock?.();
    setObjective('');
    guideRing.visible = false;
    dangerEl.style.opacity = '0';
    flashOn = false;
    flashlight.intensity = 0;
    updateLockUI();

    tagEl.textContent = bab5BandCData.ending5.camTag;
    recEl.innerHTML = `<i class="cam-dot"></i> REC • 22:26:03`;

    // Position Iko cleanly right at the open front of Ruko Bakso Mie facing Mang Bakso
    camera.position.set(6.55, 1.42, 38.65);
    yaw = 0.42;
    pitch = -0.02;

    // Position Ren stopping clearly visible under the streetlamp outside (16.8, 41.2)!
    setHumanoidPose(renMesh, 'stand');
    renMesh.position.set(16.8, 0.02, 41.2);
    renMesh.rotation.y = Math.atan2(6.55 - 16.8, 39.2 - 41.2);

    runAutoDialog(bab5BandCData.ending5.shelterLines, () => {
      // Step slightly outside the ruko doorway (Z = 39.4) so the side wall NEVER blocks the view of Ren under the streetlamp!
      camera.position.set(6.6, 1.48, 39.45);
      yaw = Math.atan2(-(16.8 - camera.position.x), -(41.2 - camera.position.z));
      pitch = -0.01;
      renLeavingAnim = { t: 0, leaving: false };
      safeTimeout(() => {
        if (renLeavingAnim) renLeavingAnim.leaving = true;
      }, 2600);

      runAutoDialog(bab5BandCData.ending5.streetlampLines, () => {
        renLeavingAnim = null;
        renMesh.visible = false;
        // Turn back inside Ruko toward Mang Bakso & warm tea on table
        camera.position.set(6.55, 1.42, 38.65);
        yaw = 0.42;
        pitch = -0.04;
        runAutoDialog(bab5BandCData.ending5.teaLines, () => {
          // Phone vibrates with Ren's message: "kamu aman kan?"
          playVibrate();
          modalOpen = true;
          updateLockUI();
          phoneEl.hidden = false;
          body.querySelector('[data-ch-phoneoff]').onclick = () => {
            playClick();
            phoneEl.hidden = true;
            showEndingCard(5);
          };
        });
      });
    });
  };

  // ---------- ENDING 6: TAWANAN SUKARELA (SECRET DARK — Bagian 11.5) ----------
  let secretSkipFn = null;

  const runTypedSecretConfession = (lines, onDone) => {
    confessEl.hidden = false;
    let idx = 0;
    let typeTimer = null;

    const showLineAt = (i) => {
      clearTimeout(typeTimer);
      clearAutoAdvance();
      wrap.classList.remove('b5-screen-shake');
      cTextEl.classList.remove('b5-glitch-line');
      const item = lines[i];
      if (!item) {
        secretSkipFn = null;
        confessEl.hidden = true;
        onDone?.();
        return;
      }
      cSpeakerEl.textContent = item.speaker;
      cTextEl.textContent = '';
      if (item.glitch) {
        cTextEl.classList.add('b5-glitch-line');
        wrap.classList.add('b5-screen-shake');
        playStatic(0.32, 0.085);
      }

      const full = item.text;
      let ch = 0;
      const finishLine = () => {
        clearTimeout(typeTimer);
        cTextEl.textContent = full;
        const goNext = () => showLineAt(i + 1);
        secretSkipFn = goNext;
        activeAutoTimer = safeTimeout(goNext, item.ms || 2400);
      };

      secretSkipFn = finishLine;
      const stepChar = () => {
        if (destroyed) return;
        ch += 1;
        cTextEl.textContent = full.slice(0, ch);
        if (ch < full.length) {
          typeTimer = safeTimeout(stepChar, item.glitch ? 36 : 42);
        } else {
          finishLine();
        }
      };
      stepChar();
    };
    showLineAt(0);
  };

  confessEl.addEventListener('click', (e) => {
    e.stopPropagation();
    if (secretSkipFn) {
      playClick();
      const fn = secretSkipFn;
      secretSkipFn = null;
      fn();
    }
  });

  const startEnding6HugSequence = () => {
    ensureChaseMusic(false);
    phase = 'E6_HUG';
    freezeEl.hidden = true;
    modalOpen = true;
    dialogLocked = true;
    setObjective('');
    guideRing.visible = false;
    dangerEl.style.opacity = '0';
    updateLockUI();

    // Smoothly turn Iko around & walk straight up to frozen Ren to hug him!
    e6HugAnim = {
      startPos: camera.position.clone(),
      targetPos: new THREE.Vector3(renMesh.position.x + 0.56, EYE_Y - 0.08, renMesh.position.z),
      prog: 0,
    };

    safeTimeout(() => {
      // Unfreeze world into unsettling muted dark mood (NOT romantic sweet!)
      wrap.classList.remove('b5-timefreeze');
      wrap.classList.add('b5-secret-mood');
      setHumanoidPose(renMesh, 'stand');
      renMesh.rotation.y = Math.atan2(camera.position.x - renMesh.position.x, camera.position.z - renMesh.position.z);

      runTypedSecretConfession(bab5BandCData.ending6.confessionLines, () => {
        wrap.classList.remove('b5-screen-shake');
        runAutoDialog(bab5BandCData.ending6.renReactionLines, () => {
          // Brief dark transition into Ren's kos, then 3 LIVE 3D epilogue scenes (dinner, morning school foreshadow, goodnight)!
          stageTagEl.textContent = '22:32 • TEMPAT KOS REN';
          stageTitleEl.textContent = '';
          stageTextEl.textContent = bab5BandCData.ending6.walkToRenNote;
          stageEl.hidden = false;

          e6Epilogue = createEnding6EpilogueDirector({
            camera,
            canvas,
            wrap,
            narrowEl,
            runAutoDialog,
            safeTimeout,
            setHud: (camTagText, clockStr) => {
              stageEl.hidden = true;
              tagEl.textContent = camTagText;
              recEl.innerHTML = `<i class="cam-dot"></i> REC • ${esc(clockStr)}:03`;
            },
            onFinished: () => {
              showEndingCard(6);
            },
          });

          safeTimeout(() => {
            e6Epilogue.start();
          }, 2200);
        });
      });
    }, 1550);
  };

  // Trigger Freeze-Time Secret Choice ONLY when foundLaptopEasterEgg === true!
  const triggerPagarInteraction = () => {
    const sNow = loadStory();
    const hasEgg = !!sNow.flags?.foundLaptopEasterEgg;
    if (hasEgg && !secretChoiceDone) {
      phase = 'FREEZE_SECRET';
      chaseMusic?.setPaused(true);
      secretChoiceDone = true;
      modalOpen = true;
      dialogLocked = true;
      document.exitPointerLock?.();
      keys.clear();
      wrap.classList.add('b5-timefreeze');
      playStatic(0.18, 0.05);
      updateLockUI();

      // Ensure Ren is visibly frozen mid-sprint just behind Iko in the front yard
      if (renMesh.position.distanceTo(camera.position) > 4.2 || renMesh.position.x < 5.5) {
        renMesh.position.set(6.95, 0.02, 2.15);
        renMesh.rotation.y = Math.atan2(camera.position.x - renMesh.position.x, camera.position.z - renMesh.position.z);
        animateHumanoidRun(renMesh, 1.4);
      }

      freezeEl.hidden = false;
      body.querySelector('[data-ch-hug]').onclick = () => {
        playClick();
        startEnding6HugSequence();
      };
      body.querySelector('[data-ch-keeprun]').onclick = () => {
        playClick();
        wrap.classList.remove('b5-timefreeze');
        freezeEl.hidden = true;
        modalOpen = false;
        dialogLocked = false;
        phase = 'CHASE';
        ensureChaseMusic(true);
        chaseMusic?.setPaused(false);
        setGateOpen(true);
        currentCheckpoint = 'pagar';
        // Step player cleanly past the open gate & give Ren fair trailing gap + grace timer so player NEVER gets insta-caught!
        camera.position.set(10.6, EYE_Y, 3.1);
        yaw = Math.PI;
        pitch = -0.02;
        renMesh.position.set(5.8, 0.02, 1.95);
        renWpIdx = 5;
        renSlowTimer = 0;
        respawnGraceTimer = 1.6;
        tagEl.textContent = bab5BandCData.chaseUi.camTagOutside;
        setObjective(bab5BandCData.chaseUi.objectives.STREET);
        showToast(bab5BandCData.chaseUi.checkpointToast.pagar, 'Sistem', 1800);
        updateLockUI();
        requestSafePointerLock(canvas);
      };
      return;
    }

    // Standard path (foundLaptopEasterEgg === false OR player already picked "Lanjut lari"): open gate cleanly!
    if (!gateOpened) {
      playLockClickSfx(1);
      setGateOpen(true);
      currentCheckpoint = 'pagar';
      tagEl.textContent = bab5BandCData.chaseUi.camTagOutside;
      setObjective(bab5BandCData.chaseUi.objectives.STREET);
      showToast(bab5BandCData.chaseUi.checkpointToast.pagar, 'Sistem', 1800);
    }
  };

  // ---------- START CHASE (`REN_MASUK_JENDELA` -> `CHASE_RUMAH` -> `CHASE_LUAR`) ----------
  const beginChaseFromWindow = () => {
    phase = 'WINDOW_APPEAR';
    dialogLocked = true;
    document.exitPointerLock?.();
    setObjective('');
    updateLockUI();

    // Place Iko in open center of Kamar Iko looking West at bedroom window (-5.18, 1.62, -1.65)
    camera.position.set(-2.75, EYE_Y, -1.55);
    yaw = Math.PI / 2;
    pitch = 0.02;
    ambient.intensity = 0.34;
    house.roomLights.forEach((l) => { l.intensity = (l.userData.baseIntensity || 1) * 0.4; });

    // Ren appears outside the bedroom window lit faintly by backyard/street glow!
    setHumanoidPose(renMesh, 'stand');
    renMesh.position.set(-5.52, 0.02, -1.65);
    renMesh.rotation.y = Math.PI / 2;
    renMesh.visible = true;
    playDoorCreakSfx();

    runAutoDialog(bab5BandCData.windowAppearLines, () => {
      phase = 'CHASE';
      dialogLocked = false;
      modalOpen = false;
      loadCheckpoint('start');
      playJumpscareStinger();
      ensureChaseMusic(true);
      updateLockUI();
      requestSafePointerLock(canvas);
    });
  };

  // ---------- INITIAL MODE DISPATCH ----------
  if (startMode === 'secret') {
    const sEgg = loadStory();
    sEgg.flags.foundLaptopEasterEgg = true;
    saveStory(sEgg, { silent: true });
    loadCheckpoint('pintuDepan');
    camera.position.set(8.2, EYE_Y, 2.68);
    yaw = -Math.PI / 2;
    renMesh.position.set(6.8, 0.02, 2.05);
    phase = 'CHASE';
    dialogLocked = false;
    triggerPagarInteraction();
  } else if (startMode === 'chase') {
    beginChaseFromWindow();
  } else {
    // Full Band C flow: "Ren, pergi." -> Ren leaves -> Iko clicks bed -> Ren at window -> Chase!
    phase = 'SEND_AWAY';
    // Clear standing position beside sofa (4.18, 2.35 — well outside Sofa x <= 3.64 + 0.28!)
    camera.position.set(4.18, EYE_Y, 2.35);
    yaw = -Math.PI / 2 + 0.06;
    pitch = -0.02;
    renMesh.position.set(5.28, 0.02, 2.22);
    renMesh.rotation.y = -Math.PI / 2;
    runAutoDialog(bab5BandCData.sendAwayDialog, () => {
      renMesh.visible = false;
      setFrontDoorOpen(false);
      showToast(bab5BandCData.afterLeaveNote, 'Iko', 3400);
      phase = 'GO_BED';
      dialogLocked = false;
      modalOpen = false;
      setObjective(bab5BandCData.bedObjective);
      updateLockUI();
    });
  }

  // ---------- CONTROLS, POINTER LOCK & COLLISION ----------
  const keys = new Set();
  const lookFilter = createMouseLookFilter();
  const requestLock = () => {
    if (destroyed || dialogLocked || modalOpen || (phase !== 'GO_BED' && phase !== 'CHASE')) return;
    requestSafePointerLock(canvas);
  };
  lockOverlay.addEventListener('click', () => {
    playClick();
    requestLock();
  });
  canvas.addEventListener('click', () => {
    if (!isLocked) requestLock();
  });

  const onPointerLockChange = () => {
    isLocked = document.pointerLockElement === canvas;
    if (isLocked) {
      hasLockedOnce = true;
      lookFilter.onLockAcquired();
    }
    if (!isLocked) keys.clear();
    updateLockUI();
  };
  document.addEventListener('pointerlockchange', onPointerLockChange);

  const onMouseMove = (e) => {
    if (!isLocked || destroyed || dialogLocked || modalOpen) return;
    const delta = lookFilter.filter(e);
    if (!delta) return;
    yaw -= delta.dx * 0.0022;
    pitch = Math.max(-1.2, Math.min(1.15, pitch - delta.dy * 0.002));
  };
  document.addEventListener('mousemove', onMouseMove);

  const onKeyDown = (e) => {
    if (destroyed || !body.isConnected) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.code === 'Escape' && isLocked && !e.repeat) {
      e.preventDefault();
      document.exitPointerLock?.();
      return;
    }
    if (secretSkipFn && (e.code === 'KeyE' || e.code === 'Space') && !e.repeat) {
      e.preventDefault();
      playClick();
      const fn = secretSkipFn;
      secretSkipFn = null;
      fn();
      return;
    }
    if (advanceLineNow && (e.code === 'KeyE' || e.code === 'Space') && !e.repeat) {
      e.preventDefault();
      playClick();
      const fn = advanceLineNow;
      clearAutoAdvance();
      fn();
      return;
    }
    if (!isLocked) return;
    keys.add(e.code);
    if (e.code === 'KeyF' && !e.repeat) {
      e.preventDefault();
      toggleFlashlight();
      return;
    }
    if (e.code === 'KeyE' && !e.repeat) {
      e.preventDefault();
      if (phase === 'GO_BED' && activeTargetId === 'chase_bed') {
        playClick();
        beginChaseFromWindow();
      } else if (phase === 'CHASE') {
        if (activeTargetId === 'chase_gate' && !gateOpened) {
          triggerPagarInteraction();
        } else {
          const obs = obstacles.find((o) => o.id === activeTargetId && !o.knocked);
          if (obs) {
            obs.knocked = true;
            if (obs.fallAxis === 'z') obs.group.rotation.z = obs.fallSign * Math.PI * 0.48;
            else obs.group.rotation.x = obs.fallSign * Math.PI * 0.48;
            obs.group.position.y = 0.32;
            obs.pos.x = obs.origX + obs.shiftX;
            obs.pos.z = obs.origZ + obs.shiftZ;
            obs.group.position.x = obs.pos.x;
            obs.group.position.z = obs.pos.z;
            playBumpSfx();
            showToast(bab5BandCData.chaseUi.obstacleSlowToast, 'Iko', 1600);
          }
        }
      }
    }
  };
  const onKeyUp = (e) => keys.delete(e.code);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  const findCol = (px, pz) => {
    // Loose exterior world bounds when outside so player stays cleanly on the streets
    if (px < -10.4 || px > 41.5 || pz < -8.0 || pz > 49.5) return { id: 'world_bound' };
    for (let i = 0; i < house.colliders.length; i++) {
      const c = house.colliders[i];
      if (!c.active) continue;
      const cx = Math.max(c.minX, Math.min(px, c.maxX));
      const cz = Math.max(c.minZ, Math.min(pz, c.maxZ));
      const dx = px - cx;
      const dz = pz - cz;
      if (dx * dx + dz * dz < PLAYER_R * PLAYER_R) return c;
    }
    return null;
  };

  const raycaster = new THREE.Raycaster();
  const centerNdc = new THREE.Vector2(0, 0);
  const allPick = [...house.wallMeshes, ...house.interactables];
  const isVis = (o) => {
    let cur = o;
    while (cur) {
      if (cur.visible === false) return false;
      cur = cur.parent;
    }
    return true;
  };

  const updateCrosshair = () => {
    if (dialogLocked || modalOpen || (phase !== 'GO_BED' && phase !== 'CHASE')) {
      activeTargetId = null;
      crossEl.classList.remove('active');
      promptEl.hidden = true;
      return;
    }
    raycaster.setFromCamera(centerNdc, camera);
    raycaster.far = 3.2;
    const hit = raycaster.intersectObjects(allPick, false).find((h) => isVis(h.object));
    const id = hit?.object?.userData?.interactId || null;
    activeTargetId = id;
    let prompt = '';
    if (phase === 'GO_BED' && id === 'chase_bed') {
      prompt = bab5BandCData.bedPrompt;
    } else if (phase === 'CHASE') {
      if (id === 'chase_front_door' && !frontDoorOpened) {
        prompt = bab5BandCData.chaseUi.prompts.frontDoorHold;
      } else if (id === 'chase_gate' && !gateOpened) {
        prompt = bab5BandCData.chaseUi.prompts.gateOpen;
      } else if (obstacles.some((o) => o.id === id && !o.knocked)) {
        prompt = bab5BandCData.chaseUi.prompts.obstacleKnock;
      }
    }
    if (prompt) {
      crossEl.classList.add('active');
      promptEl.textContent = prompt;
      promptEl.hidden = false;
    } else {
      crossEl.classList.remove('active');
      promptEl.hidden = true;
    }
  };

  // ---------- CAUGHT HANDLER (PG Disconnect -> Respawn at Checkpoint!) ----------
  const handleCaught = () => {
    if (renCaughtLock || phase !== 'CHASE') return;
    renCaughtLock = true;
    keys.clear();
    caughtCount += 1;
    const s2 = loadStory();
    s2.flags.caughtInChase = caughtCount;
    saveStory(s2, { silent: true });

    playDisconnectSfx();
    caughtSubEl.textContent = bab5BandCData.chaseUi.caughtOverlay.sub;
    caughtEl.hidden = false;

    safeTimeout(() => {
      caughtEl.hidden = true;
      loadCheckpoint(currentCheckpoint);
      renCaughtLock = false;
    }, 1500);
  };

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
  let stepAccum = 0;

  const animate = (now) => {
    if (destroyed || !wrap.isConnected || !body.isConnected) {
      destroyed = true;
      clearAllTimers();
      clearAutoAdvance();
      ro.disconnect();
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      document.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (document.pointerLockElement === canvas) document.exitPointerLock?.();
      ensureChaseMusic(false);
      e6Epilogue?.dispose?.();
      renMesh.userData.disposeRenTextures?.();
      house.dispose?.();
      renderer.dispose();
      return;
    }
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;

    // If Ending 6 live 3D epilogue scenes are active, render them directly!
    if (e6Epilogue?.isRunning()) {
      e6Epilogue.render(renderer, now * 0.001, dt);
      return;
    }

    // Ending 5: Ren turns and walks away from streetlamp
    if (renLeavingAnim && renLeavingAnim.leaving && renMesh.visible) {
      renMesh.position.x += dt * 1.45;
      renMesh.rotation.y = Math.PI / 2;
      animateHumanoidWalk(renMesh, now * 0.006, 0.72);
    }

    // Ending 6: Smooth camera turn & glide toward frozen Ren to hug him!
    if (e6HugAnim && e6HugAnim.prog < 1) {
      e6HugAnim.prog = Math.min(1, e6HugAnim.prog + dt * 0.72);
      camera.position.lerpVectors(e6HugAnim.startPos, e6HugAnim.targetPos, e6HugAnim.prog);
      const toRenYaw = Math.atan2(-(renMesh.position.x - camera.position.x), -(renMesh.position.z - camera.position.z));
      let diff = toRenYaw - yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      yaw += diff * Math.min(1, dt * 5.2);
      pitch = THREE.MathUtils.lerp(pitch, 0.04, Math.min(1, dt * 4));
    }

    // Flashlight battery drain
    if (flashOn && (phase === 'CHASE' || phase === 'GO_BED') && !dialogLocked && !modalOpen) {
      battery = Math.max(0, battery - dt * 1.4);
      updateBatteryUI();
      if (battery <= 0) {
        flashOn = false;
        flashlight.intensity = 0;
      }
    }

    const paused = !isLocked || dialogLocked || modalOpen || renCaughtLock;
    if (chaseMusic) {
      chaseMusic.setPaused(paused || phase !== 'CHASE');
    }
    if (!paused && (phase === 'GO_BED' || phase === 'CHASE')) {
      const outside = camera.position.x > 8.6;
      const speedMul = phase === 'CHASE' && outside ? 2.4 : 1.0;
      const playerSpeed = chaseConfig.playerSpeed * speedMul;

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
        const sinY = Math.sin(yaw);
        const cosY = Math.cos(yaw);
        const nx = camera.position.x + (-sinY * fwd + cosY * strafe) * playerSpeed * dt;
        const nz = camera.position.z + (-cosY * fwd - sinY * strafe) * playerSpeed * dt;
        if (!findCol(nx, camera.position.z)) camera.position.x = nx;
        if (!findCol(camera.position.x, nz)) camera.position.z = nz;
        stepAccum += dt;
        if (stepAccum >= (phase === 'CHASE' ? 0.34 : 0.48)) {
          stepAccum = 0;
          playFootstep(false);
        }
      }

      // ---------- CHASE MECHANICS (Bagian 11.3 & 14.4) ----------
      if (phase === 'CHASE') {
        // 1. Hold E (1.2s) to unlock front door!
        const distDoor = Math.hypot(camera.position.x - 6.8, camera.position.z - 1.85);
        if (!frontDoorOpened && keys.has('KeyE') && (activeTargetId === 'chase_front_door' || distDoor < 1.65)) {
          frontDoorHoldSec += dt;
          holdWrapEl.hidden = false;
          holdFillEl.style.width = `${Math.min(100, Math.round((frontDoorHoldSec / chaseConfig.doorOpenSec) * 100))}%`;
          if (frontDoorHoldSec >= chaseConfig.doorOpenSec) {
            playLockClickSfx(3);
            setFrontDoorOpen(true);
            holdWrapEl.hidden = true;
            currentCheckpoint = 'pintuDepan';
            setObjective(bab5BandCData.chaseUi.objectives.YARD);
            showToast(bab5BandCData.chaseUi.checkpointToast.pintuDepan, 'Sistem', 1800);
          }
        } else {
          frontDoorHoldSec = Math.max(0, frontDoorHoldSec - dt * 1.5);
          if (frontDoorHoldSec <= 0.02) holdWrapEl.hidden = true;
          else holdFillEl.style.width = `${Math.round((frontDoorHoldSec / chaseConfig.doorOpenSec) * 100)}%`;
        }

        // 2. Checkpoints & Pagar Secret Trigger & Ruko Bakso Finish!
        // Let player run out of Kamar Iko first; once past bedroom door (x > 0.15), Ren climbs in through the window & chases!
        if (renWaitingWindow && camera.position.x > 0.15) {
          renWaitingWindow = false;
          renMesh.position.set(-4.35, 0.02, -1.65);
          renWpIdx = 1;
          playBumpSfx();
          currentCheckpoint = 'pintuKamar';
          showToast(bab5BandCData.chaseUi.checkpointToast.pintuKamar, 'Sistem', 1600);
        } else if (currentCheckpoint === 'start' && !renWaitingWindow && camera.position.x > 0.3) {
          currentCheckpoint = 'pintuKamar';
          showToast(bab5BandCData.chaseUi.checkpointToast.pintuKamar, 'Sistem', 1600);
        }
        const distGate = Math.hypot(camera.position.x - 8.75, camera.position.z - 2.68);
        if (!gateOpened && distGate < 1.35) {
          triggerPagarInteraction();
        }
        const distZebra = Math.hypot(camera.position.x - 19.4, camera.position.z - 44.2);
        if (currentCheckpoint !== 'zebra' && distZebra < 3.4) {
          currentCheckpoint = 'zebra';
          showToast(bab5BandCData.chaseUi.checkpointToast.zebra, 'Sistem', 1800);
        }
        // Reached OPEN Ruko Bakso Mie across from school (6.2, 38.4)!
        const distRuko = Math.hypot(camera.position.x - 6.2, camera.position.z - 38.4);
        if (distRuko < 3.4) {
          startEnding5Shelter();
          return;
        }

        // 3. Ren AI Pursuit (waits outside window until Iko exits Kamar Iko; NEVER runs backwards; knocked bins slow Ren by 1/4 for 2s!)
        if (respawnGraceTimer > 0) respawnGraceTimer = Math.max(0, respawnGraceTimer - dt);
        if (renWaitingWindow) {
          setHumanoidPose(renMesh, 'stand');
          dangerEl.style.opacity = '0.22';
        } else {
          if (renSlowTimer > 0) {
            renSlowTimer = Math.max(0, renSlowTimer - dt);
          }
          // Check if Ren ran into a knocked roadside trash bin (25% speed reduction for 2.0s — keeps moving!)
          for (let i = 0; i < obstacles.length; i++) {
            const obs = obstacles[i];
            if (obs.knocked && !obs.slowedRen && Math.hypot(renMesh.position.x - obs.pos.x, renMesh.position.z - obs.pos.z) < 2.2) {
              obs.slowedRen = true;
              renSlowTimer = chaseConfig.obstacleSlowSec;
              playBumpSfx();
              break;
            }
          }

          const slowMul = renSlowTimer > 0 ? 0.75 : 1.0; // -1/4 speed during 1s trash bin slow!
          const renOutside = outside || renMesh.position.x > 8.6;
          const baseRenSpd = renOutside ? (chaseConfig.outsideRenSpeed || 4.8) : chaseConfig.renSpeed;
          const renSpd = baseRenSpd * slowMul;

          // Helper: find closest segment index along CHASE_WAYPOINTS so Ren NEVER backtracks to a passed waypoint!
          const getNearestSeg = (px, pz) => {
            let bestSeg = 0;
            let bestD2 = Infinity;
            for (let i = 0; i < CHASE_WAYPOINTS.length - 1; i++) {
              const a = CHASE_WAYPOINTS[i];
              const b = CHASE_WAYPOINTS[i + 1];
              const abx = b.x - a.x;
              const abz = b.z - a.z;
              const len2 = abx * abx + abz * abz || 1;
              const t = Math.max(0, Math.min(1, ((px - a.x) * abx + (pz - a.z) * abz) / len2));
              const cx = a.x + abx * t;
              const cz = a.z + abz * t;
              const d2 = (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
              if (d2 < bestD2) {
                bestD2 = d2;
                bestSeg = i;
              }
            }
            return bestSeg;
          };

          const renSeg = getNearestSeg(renMesh.position.x, renMesh.position.z);
          const playerSeg = getNearestSeg(camera.position.x, camera.position.z);

          // Advance renWpIdx monotonically forward toward player's segment — NEVER behind Ren!
          renWpIdx = Math.max(renWpIdx, Math.min(CHASE_WAYPOINTS.length - 1, renSeg + 1));
          while (
            renWpIdx < Math.min(CHASE_WAYPOINTS.length - 1, playerSeg + 1) &&
            Math.hypot(renMesh.position.x - CHASE_WAYPOINTS[renWpIdx].x, renMesh.position.z - CHASE_WAYPOINTS[renWpIdx].z) < 1.35
          ) {
            renWpIdx += 1;
          }

          const playerPos2D = new THREE.Vector3(camera.position.x, 0, camera.position.z);
          const directDist = Math.hypot(camera.position.x - renMesh.position.x, camera.position.z - renMesh.position.z);
          const sameSegment = renSeg === playerSeg;
          const useDirect = sameSegment || (directDist < 3.6 && outside === renOutside);
          const targetPt = useDirect ? playerPos2D : CHASE_WAYPOINTS[renWpIdx];
          const dx = targetPt.x - renMesh.position.x;
          const dz = targetPt.z - renMesh.position.z;
          const distT = Math.hypot(dx, dz);
          if (distT > 0.05) {
            renMesh.position.x += (dx / distT) * renSpd * dt;
            renMesh.position.z += (dz / distT) * renSpd * dt;
            renMesh.rotation.y = Math.atan2(dx, dz);
            animateHumanoidRun(renMesh, now * (renSlowTimer > 0 ? 0.0085 : 0.012));
          }

          // Proximity footsteps, breathing & danger vignette pulse
          const pDist = Math.hypot(camera.position.x - renMesh.position.x, camera.position.z - renMesh.position.z);
          const dangerAmt = Math.max(0, Math.min(1, (4.8 - pDist) / 3.6));
          dangerEl.style.opacity = String((dangerAmt * 0.85).toFixed(2));
          chaseMusic?.setIntensity(Math.max(0.28, dangerAmt));
          renStepAccum += dt;
          if (renStepAccum >= Math.max(0.24, 0.52 - dangerAmt * 0.24)) {
            renStepAccum = 0;
            if (pDist < 11) playFootstep(false);
          }
          breathAccum += dt;
          if (pDist < 4.2 && breathAccum >= 1.7) {
            breathAccum = 0;
            playBreathSfx();
          }

          if (respawnGraceTimer <= 0 && pDist <= chaseConfig.catchDistance) {
            handleCaught();
          }
        }
      }
    }

    // Update guiding ring position cleanly along route
    let gPos = null;
    if (phase === 'GO_BED' && !dialogLocked) {
      gPos = [house.kX(-1.55), 1.05, house.kZ(1.05)];
    } else if (phase === 'CHASE' && !dialogLocked && !modalOpen) {
      if (!frontDoorOpened) gPos = [6.6, 1.35, 1.85];
      else if (!gateOpened) gPos = [8.75, 1.35, 2.68];
      else if (camera.position.z < 15.0) gPos = [11.4, 1.4, 16.4];
      else if (camera.position.x < 33.0 && camera.position.z < 24.0) gPos = [35.4, 1.4, 16.4];
      else if (camera.position.z < 41.5 && camera.position.x > 26.0) gPos = [35.4, 1.4, 44.2];
      else if (camera.position.x > 20.5) gPos = [19.4, 1.4, 44.2];
      else gPos = [6.2, 1.65, 38.4]; // Glowing beacon right at OPEN Ruko Bakso Mie!
    }
    if (gPos) {
      guideRing.visible = true;
      guideRing.position.set(gPos[0], gPos[1], gPos[2]);
      guideRing.lookAt(camera.position);
      guideRing.scale.setScalar(1 + Math.sin(now * 0.0065) * 0.16);
    } else {
      guideRing.visible = false;
    }

    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
    updateCrosshair();
    renderer.render(scene, camera);
  };
  requestAnimationFrame(animate);
}
