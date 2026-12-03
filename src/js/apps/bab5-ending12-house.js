import * as THREE from 'three';
import {
  bab5Ending1Data,
  bab5Ending2Data,
  bab5IntroData,
} from '../../data/bab5-scenes.js';
import { bab4ArchiveData } from '../../data/bab4-scenes.js';
import { loadStory, saveStory, applyFlagEffects } from '../story.js';
import {
  playClick,
  playFootstep,
  playHammerHitSfx,
  playLockClickSfx,
  playTypingTickSfx,
} from '../sound.js';
import { openCatatanIkoModal } from './catatan-iko.js';
import { openArsipRekamanModal } from './arsip-rekaman.js';
import { createRenHumanoid, setHumanoidPose, animateHumanoidWalk } from './humanoid.js';
import { buildIkoHouse3D } from './iko-house-3d.js';
import { renderBab5MontageRaka } from './bab5-montage-raka.js';
import { requestSafePointerLock, createMouseLookFilter } from './pointer-lock-utils.js';

const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.84, metalness: 0.05, ...opts });

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function makeRenLaptopCamTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#120f1e';
  g.fillRect(0, 0, 256, 160);
  g.fillStyle = '#2c2345';
  g.fillRect(0, 0, 256, 20);
  g.fillStyle = '#ffd4ec';
  g.font = 'bold 10px monospace';
  g.fillText('REN_OS • Camera.exe (CAM_01)', 8, 13);
  g.fillStyle = '#1b1830';
  g.fillRect(8, 26, 240, 124);
  g.fillStyle = '#33284f';
  g.fillRect(8, 108, 240, 42);
  g.fillStyle = '#5c4368';
  g.fillRect(28, 88, 96, 36);
  g.fillStyle = '#e5b8dc';
  g.fillRect(36, 82, 82, 22);
  g.fillStyle = '#f2d9cc';
  g.beginPath();
  g.arc(54, 84, 8, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ff5468';
  g.beginPath();
  g.arc(22, 40, 4, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#f3ecff';
  g.font = '9px monospace';
  g.fillText('REC • 01:14:03 • LIVE', 30, 43);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Bab 5 — Tahap 3 (Layout 100% identik dengan rumah Iko di Bab 4 via `buildIkoHouse3D`!):
 * - Dialog linear otomatis lanjut tanpa tombol "Lanjut" (tekan E / klik untuk langsung lanjut tanpa delay)
 * - Ending 1 ("Dijaga"): Ngobrol sofa -> WASD ambil palu (lemari kecil dapur) & papan (rak samping kulkas)
 *   -> Minigame memaku jendela kamar (3 paku) -> Ren di ambang pintu kamar ("sekarang cuma ada satu pintu")
 *   -> Ren pamit -> 3 kunci pintu depan -> Montage Raka
 * - Ending 2 ("Tamu di Sofa"): Dialog sofa -> WASD ambil bantal & selimut (lemari kamar) -> taruh di sofa
 *   -> tidur di kasur kamar -> Frame malam laptop Ren di sofa -> Montage Raka
 */
export function renderBab5Ending12Scene(body, rerender, mode = 'ending1', { fromEntry = false } = {}) {
  const isE1 = mode === 'ending1';
  const cfg = isE1 ? bab5Ending1Data : bab5Ending2Data;
  let destroyed = false;

  body.innerHTML = `
    <div class="cam-wrap b4-wrap b5-house-wrap">
      <canvas class="cam-canvas"></canvas>
      <div class="cam-vignette b5-vignette"></div>

      <div class="cam-hud-top">
        <span class="cam-rec"><i class="cam-dot"></i> REC • ${esc(bab5IntroData.timeLabel.replace('.', ':'))}:03</span>
        <span class="cam-hint-drag">${esc(cfg.title)}</span>
        <button class="cam-arsip-btn" type="button" data-e12-arsip title="${esc(bab4ArchiveData.title)}">📼 ${esc(bab4ArchiveData.buttonLabel)}</button>
        <button class="cam-catatan-btn" type="button" title="Catatan Iko">📓</button>
      </div>
      <div class="cam-id-tag">CAM_01</div>

      <div class="b4-objective" data-e12-obj></div>
      <div class="b4-crosshair" data-e12-cross></div>
      <div class="b4-prompt" data-e12-prompt hidden></div>

      <div class="b4-lock-overlay" data-e12-lock hidden>
        <div class="b4-lock-box">
          <div class="b4-lock-title" data-e12-locktitle></div>
          <div class="b4-lock-hint">Klik layar untuk jalan (WASD + Mouse) • E: interaksi • Esc: jeda</div>
        </div>
      </div>

      <div class="b5-mini-modal" data-e12-nailmodal hidden>
        <div class="b5-mini-card">
          <div class="b5-mini-title">${esc(bab5Ending1Data.nailMinigame.title)}</div>
          <div class="b5-mini-hint">${esc(bab5Ending1Data.nailMinigame.hint)}</div>
          <div class="b5-nail-count" data-nail-count></div>
          <div class="b5-nail-track">
            <div class="b5-nail-zone"></div>
            <div class="b5-nail-cursor" data-nail-cursor></div>
          </div>
          <div class="b5-nail-fb" data-nail-fb></div>
          <button type="button" class="b5-choice-btn" data-nail-hit>${esc(bab5Ending1Data.nailMinigame.hitBtn)}</button>
        </div>
      </div>

      <div class="b5-mini-modal" data-e12-lockmodal hidden>
        <div class="b5-mini-card">
          <div class="b5-mini-title">${esc(bab5Ending1Data.doorLockModal.title)}</div>
          <div class="b5-mini-hint">${esc(bab5Ending1Data.doorLockModal.subtitle)}</div>
          <div class="b5-lock-list" data-lock-list></div>
        </div>
      </div>

      <div class="b5-reveal-overlay" data-e12-reveal hidden>
        <div class="b5-reveal-card">
          <div class="b5-reveal-tag">${esc(bab5Ending2Data.sofaReveal.camLabel)}</div>
          <div class="b5-reveal-whisper">${esc(bab5Ending2Data.sofaReveal.whisper)}</div>
          <div class="b5-reveal-cap">${esc(bab5Ending2Data.sofaReveal.caption)}</div>
          <button type="button" class="b5-choice-btn" data-reveal-next>${esc(bab5Ending2Data.sofaReveal.continueBtn)}</button>
        </div>
      </div>

      <div class="cam-vn b5-vn" data-e12-vn hidden>
        <div class="cam-vn-name" data-e12-vnname></div>
        <div class="cam-vn-text" data-e12-vntext></div>
        <div class="cam-vn-choices" data-e12-vnchoices></div>
        <div class="b5-vn-skip" data-e12-skip hidden>${esc(bab5IntroData.skipHint)}</div>
      </div>
    </div>`;

  const wrap = body.querySelector('.cam-wrap');
  const canvas = body.querySelector('.cam-canvas');
  const objEl = body.querySelector('[data-e12-obj]');
  const crossEl = body.querySelector('[data-e12-cross]');
  const promptEl = body.querySelector('[data-e12-prompt]');
  const lockOverlay = body.querySelector('[data-e12-lock]');
  const lockTitle = body.querySelector('[data-e12-locktitle]');
  const nailModal = body.querySelector('[data-e12-nailmodal]');
  const nailCountEl = body.querySelector('[data-nail-count]');
  const nailCursorEl = body.querySelector('[data-nail-cursor]');
  const nailFbEl = body.querySelector('[data-nail-fb]');
  const doorLockModal = body.querySelector('[data-e12-lockmodal]');
  const lockListEl = body.querySelector('[data-lock-list]');
  const revealEl = body.querySelector('[data-e12-reveal]');
  const vnBox = body.querySelector('[data-e12-vn]');
  const vnNameEl = body.querySelector('[data-e12-vnname]');
  const vnTextEl = body.querySelector('[data-e12-vntext]');
  const vnChoicesEl = body.querySelector('[data-e12-vnchoices]');
  const vnSkipEl = body.querySelector('[data-e12-skip]');

  body.querySelector('.cam-catatan-btn').onclick = (e) => {
    e.stopPropagation();
    document.exitPointerLock?.();
    openCatatanIkoModal(wrap);
  };
  body.querySelector('[data-e12-arsip]').onclick = (e) => {
    e.stopPropagation();
    document.exitPointerLock?.();
    openArsipRekamanModal(wrap);
  };

  let objTimer = null;
  const setObjective = (text) => {
    if (!objEl || !text) return;
    clearTimeout(objTimer);
    objEl.textContent = `• ${text}`;
    objEl.classList.add('visible', 'pulse');
    objTimer = setTimeout(() => objEl.classList.remove('pulse'), 2100);
  };

  let vnTimer = null;
  let activeAutoTimer = null;
  let advanceLineNow = null;

  const clearAutoAdvance = () => {
    clearTimeout(activeAutoTimer);
    activeAutoTimer = null;
    advanceLineNow = null;
    if (vnSkipEl) vnSkipEl.hidden = true;
  };

  const showToastLine = (text, speaker = 'Iko') => {
    if (!text) return;
    clearTimeout(vnTimer);
    vnNameEl.textContent = speaker;
    vnTextEl.textContent = text;
    vnChoicesEl.innerHTML = '';
    if (vnSkipEl) vnSkipEl.hidden = true;
    vnBox.hidden = false;
    vnTimer = setTimeout(() => {
      if (!dialogLocked) vnBox.hidden = true;
    }, 3800);
  };

  const showChoiceDialog = (speaker, text, choices = []) => {
    clearTimeout(vnTimer);
    clearAutoAdvance();
    dialogLocked = true;
    document.exitPointerLock?.();
    updateLockUI();
    vnNameEl.textContent = speaker;
    vnTextEl.textContent = text;
    vnChoicesEl.innerHTML = '';
    vnBox.hidden = false;
    choices.forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cc-choice';
      b.textContent = c.label;
      b.onclick = (e) => {
        e.stopPropagation();
        playClick();
        c.onPick();
      };
      vnChoicesEl.appendChild(b);
    });
  };

  // Auto-advancing dialog chain (NO "Lanjut" button — press E / click to skip delay!)
  const runAutoDialog = (items, onFinish) => {
    clearTimeout(vnTimer);
    clearAutoAdvance();
    dialogLocked = true;
    document.exitPointerLock?.();
    updateLockUI();
    const step = (i) => {
      if (destroyed || !wrap.isConnected) return;
      clearAutoAdvance();
      const it = items[i];
      if (!it) {
        onFinish();
        return;
      }
      vnNameEl.textContent = it.speaker;
      vnTextEl.textContent = it.text;
      vnChoicesEl.innerHTML = '';
      if (vnSkipEl) vnSkipEl.hidden = false;
      vnBox.hidden = false;
      const next = () => step(i + 1);
      advanceLineNow = next;
      const durMs = it.ms || Math.min(3000, Math.max(1900, 1100 + it.text.length * 38));
      activeAutoTimer = setTimeout(next, durMs);
    };
    step(0);
  };

  vnBox.addEventListener('click', (e) => {
    if (e.target.closest('.cc-choice')) return;
    if (advanceLineNow) {
      playClick();
      const fn = advanceLineNow;
      clearAutoAdvance();
      fn();
    }
  });

  // ---------- Three.js Canonical Bab 4 Iko House ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0e1c);
  scene.fog = new THREE.FogExp2(0x0b0e1c, 0.02);

  const EYE_Y = 1.54;
  const PLAYER_R = 0.28;
  const camera = new THREE.PerspectiveCamera(66, 16 / 10, 0.08, 150);
  // Safe clear position BESIDE the sofa (4.18, 2.75) — zero overlap with Sofa (x <= 3.64) or Coffee Table (x <= 3.18)!
  const playerEntryPos = new THREE.Vector3(4.18, EYE_Y, 2.35);
  const playerSofaSidePos = new THREE.Vector3(4.18, EYE_Y, 2.75);
  const sofaSideYaw = Math.atan2(-(2.55 - playerSofaSidePos.x), -(2.62 - playerSofaSidePos.z));
  camera.position.copy(fromEntry ? playerEntryPos : playerSofaSidePos);
  camera.rotation.order = 'YXZ';
  let yaw = fromEntry ? -Math.PI / 2 + 0.06 : sofaSideYaw;
  let pitch = -0.06;

  const ambient = new THREE.AmbientLight(0xb8b2d4, 0.85);
  scene.add(ambient);

  const house = buildIkoHouse3D(scene, { openInteriorDoors: true, openFrontDoor: false });
  const { kX, kZ, colliders, wallMeshes, interactables, registerInteractable } = house;

  // Register canonical Bab 4 furniture as interactive targets
  registerInteractable('e2_kasur', house.bedGroup);
  registerInteractable('e2_lemari', house.closetGroup);
  registerInteractable('e1_jendela', house.kamarWindowGroup);
  registerInteractable('e2_sofa', house.sofaGroup);
  registerInteractable('e1_pintu', house.frontDoorPivot);

  // ---------- ENDING 1 & 2 SPECIFIC PROPS IN CANONICAL ROOM POSITIONS ----------
  const plankMat = mat(0xa87a4c, { roughness: 0.9 });
  const nailMat = mat(0xd2d6de, { metalness: 0.85, roughness: 0.25 });

  // Crossed wooden boards + 3 nails on Kamar Iko's exact West window (-5.18, 1.62, -1.65)
  const board1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 1.56), plankMat);
  board1.position.set(-5.05, 1.62, -1.65);
  board1.rotation.x = 0.42;
  board1.visible = false;
  const board2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 1.56), plankMat);
  board2.position.set(-5.02, 1.62, -1.65);
  board2.rotation.x = -0.42;
  board2.visible = false;
  const nailMeshes = [
    [-5.0, 1.88, -2.2],
    [-5.0, 1.36, -1.1],
    [-4.98, 1.62, -1.65],
  ].map(([nx, ny, nz]) => {
    const n = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 8), nailMat);
    n.rotation.z = Math.PI / 2;
    n.position.set(nx, ny, nz);
    n.visible = false;
    scene.add(n);
    return n;
  });
  scene.add(board1, board2);

  // 3D Hammer (`e1_palu`) on canonical Lemari Kecil Dapur (-1.02, 0.92, -7.32)
  const hammerGroup = new THREE.Group();
  const hHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.34, 8), mat(0x9e6c41));
  hHandle.rotation.z = Math.PI / 2;
  const hHead = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.14), mat(0x525866, { metalness: 0.75, roughness: 0.35 }));
  hHead.position.set(0.14, 0, 0);
  const hHit = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.36), mat(0xffffff, { transparent: true, opacity: 0.01 }));
  hammerGroup.add(hHandle, hHead, hHit);
  hammerGroup.position.set(-1.02, 0.94, -7.32);
  hammerGroup.rotation.y = 0.35;
  hammerGroup.visible = isE1;
  scene.add(hammerGroup);
  registerInteractable('e1_palu', hammerGroup);

  // 3D Wooden Boards (`e1_papan`) leaning cleanly against West Dapur wall right beside Kulkas (-2.42, 0.62, -6.52)
  const boardsGroup = new THREE.Group();
  const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.25, 0.2), plankMat);
  p1.position.set(-2.42, 0.62, -6.58);
  p1.rotation.z = -0.14;
  const p2 = p1.clone();
  p2.position.set(-2.37, 0.62, -6.46);
  p2.rotation.z = -0.18;
  const pHit = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.32, 0.62), mat(0xffffff, { transparent: true, opacity: 0.01 }));
  pHit.position.set(-2.38, 0.65, -6.52);
  boardsGroup.add(p1, p2, pHit);
  boardsGroup.visible = isE1;
  scene.add(boardsGroup);
  registerInteractable('e1_papan', boardsGroup);

  // Pillow & folded blanket on canonical Sofa (2.55, 0, 2.55) for Ending 2
  const sofaBedding = new THREE.Group();
  const sPillow = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.15, 0.36), mat(0xf6e6f2));
  sPillow.position.set(1.9, 0.52, 2.58);
  const sBlanket = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 0.68), mat(0xc7b4e8));
  sBlanket.position.set(2.85, 0.5, 2.6);
  sofaBedding.add(sPillow, sBlanket);
  sofaBedding.visible = false;
  scene.add(sofaBedding);

  // 3D Ren: if coming smoothly from Band A menu (fromEntry), walk from standing spot (5.28, 2.22) to the Sofa (2.55, 2.62) and sit!
  const renNpc = createRenHumanoid({ scale: 0.95 });
  const renToSofaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(5.28, 0.02, 2.22),
    new THREE.Vector3(4.45, 0.02, 3.02),
    new THREE.Vector3(3.35, 0.02, 3.12),
    new THREE.Vector3(2.55, 0.02, 2.62),
  ]);
  let walkingToSofa = fromEntry;
  let sofaWalkProg = fromEntry ? 0 : 1;
  let sofaWalkStepAccum = 0;
  if (fromEntry) {
    renNpc.position.set(5.28, 0.02, 2.22);
    renNpc.rotation.y = -Math.PI / 2;
    setHumanoidPose(renNpc, 'stand');
  } else {
    renNpc.position.set(2.55, 0.02, 2.62);
    renNpc.rotation.y = 0; // Seated on Sofa facing South (+Z), head turns toward player!
    setHumanoidPose(renNpc, 'sit');
  }
  scene.add(renNpc);
  registerInteractable('e1_ren', renNpc);

  // Ren's glowing laptop for Ending 2 night sofa reveal (facing South toward camera!)
  const renLaptopTex = makeRenLaptopCamTexture();
  const renLapGroup = new THREE.Group();
  const rLapBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.24), mat(0x282a36));
  const rLapLid = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.018), mat(0x22242e));
  rLapLid.position.set(0, 0.12, 0.11);
  rLapLid.rotation.x = -0.24;
  const rLapScr = new THREE.Mesh(
    new THREE.PlaneGeometry(0.33, 0.21),
    new THREE.MeshBasicMaterial({ map: renLaptopTex, side: THREE.DoubleSide }),
  );
  rLapScr.position.set(0, 0.12, 0.098);
  rLapScr.rotation.x = -0.24;
  rLapScr.rotation.y = Math.PI;
  const rLapGlow = new THREE.PointLight(0xa698ff, 0.95, 3.2, 1.6);
  rLapGlow.position.set(0, 0.24, -0.1);
  renLapGroup.add(rLapBase, rLapLid, rLapScr, rLapGlow);
  renLapGroup.position.set(2.55, 0.72, 2.98);
  renLapGroup.visible = false;
  scene.add(renLapGroup);

  // Quest shimmer marker ring
  const questRing = new THREE.Mesh(
    new THREE.RingGeometry(0.11, 0.17, 20),
    mat(0x9be2ff, { emissive: 0x6ecbff, emissiveIntensity: 0.58, side: THREE.DoubleSide }),
  );
  questRing.visible = false;
  scene.add(questRing);

  // ---------- GAMEPLAY STATE ----------
  let dialogLocked = true;
  let miniModalOpen = false;
  let revealActive = false;
  let isLocked = false;
  let hasLockedOnce = false;
  let activeTargetId = null;

  let e1Step = 'DIALOG';
  let hasHammer = false;
  let hasBoards = false;
  let nailsDone = 0;
  let nailCursorPos = 0.1;
  let nailCursorDir = 1;
  let renIdleTimer = 0;
  let renIdleIdx = 0;

  let e2Step = 'DIALOG';

  const updateLockUI = () => {
    lockOverlay.hidden = isLocked || dialogLocked || miniModalOpen || revealActive;
    lockTitle.textContent = hasLockedOnce ? 'Dijeda' : '';
  };
  const lookFilter = createMouseLookFilter();
  const requestLock = () => {
    if (destroyed || dialogLocked || miniModalOpen || revealActive) return;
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

  const finishToMontage = (endingId) => {
    destroyed = true;
    clearAutoAdvance();
    document.exitPointerLock?.();
    renderBab5MontageRaka(body, {
      endingId,
      onDone: () => {
        const sBack = loadStory();
        sBack.phase = 'PILIHAN_UTAMA';
        saveStory(sBack, { silent: true });
        if (body.isConnected) rerender?.();
      },
    });
  };

  // ---------- ENDING 1: 3-NAIL TIMING MINIGAME ----------
  const openNailMinigame = () => {
    miniModalOpen = true;
    document.exitPointerLock?.();
    updateLockUI();
    nailsDone = 0;
    nailCursorPos = 0.1;
    nailCursorDir = 1;
    nailCountEl.textContent = bab5Ending1Data.nailMinigame.nailProgress(0, 3);
    nailFbEl.textContent = '';
    nailModal.hidden = false;
  };

  const tryHitNail = () => {
    if (nailModal.hidden || destroyed) return;
    const inZone = nailCursorPos >= 0.36 && nailCursorPos <= 0.64;
    if (inZone) {
      playHammerHitSfx(true);
      nailsDone += 1;
      nailCountEl.textContent = bab5Ending1Data.nailMinigame.nailProgress(nailsDone, 3);
      nailFbEl.textContent = bab5Ending1Data.nailMinigame.hitLines[nailsDone - 1] || '';
      if (nailsDone >= 1) {
        board1.visible = true;
        nailMeshes[0].visible = true;
      }
      if (nailsDone >= 2) {
        board2.visible = true;
        nailMeshes[1].visible = true;
      }
      if (nailsDone >= 3) {
        nailMeshes[2].visible = true;
        setTimeout(() => {
          if (destroyed) return;
          nailModal.hidden = true;
          miniModalOpen = false;
          const s2 = loadStory();
          s2.flags.windowBoarded = true;
          saveStory(s2, { silent: true });
          // Ren stands at bedroom doorway threshold looking in -> "sekarang cuma ada satu pintu"
          setHumanoidPose(renNpc, 'stand');
          renNpc.position.set(0.35, 0.02, -0.55);
          renNpc.rotation.y = -Math.PI / 2;
          runAutoDialog(bab5Ending1Data.afterBoardLines, () => {
            dialogLocked = false;
            vnBox.hidden = true;
            e1Step = 'REN_GOODBYE';
            renNpc.position.set(5.95, 0.02, 1.95);
            renNpc.rotation.y = -Math.PI / 2;
            setObjective(bab5Ending1Data.objectives.REN_GOODBYE);
            updateLockUI();
          });
        }, 550);
      }
    } else {
      playHammerHitSfx(false);
      nailFbEl.textContent = bab5Ending1Data.nailMinigame.missLine;
    }
  };
  body.querySelector('[data-nail-hit]').onclick = tryHitNail;

  // ---------- ENDING 1: 3-LOCK FRONT DOOR MODAL ----------
  const openDoorLockModal = () => {
    miniModalOpen = true;
    document.exitPointerLock?.();
    updateLockUI();
    const lockedSet = new Set();
    const locks = bab5Ending1Data.doorLockModal.locks;

    const renderLocks = () => {
      lockListEl.innerHTML = locks
        .map(
          (lk) => `
          <button type="button" class="b5-lock-btn${lockedSet.has(lk.id) ? ' done' : ''}" data-lk="${lk.id}" ${lockedSet.has(lk.id) ? 'disabled' : ''}>
            ${lockedSet.has(lk.id) ? `✓ ${esc(lk.doneLabel)}` : esc(lk.label)}
          </button>`,
        )
        .join('');
      lockListEl.querySelectorAll('[data-lk]').forEach((btn) => {
        btn.onclick = () => {
          const lid = btn.dataset.lk;
          if (lockedSet.has(lid)) return;
          lockedSet.add(lid);
          playLockClickSfx(lockedSet.size);
          renderLocks();
          if (lockedSet.size >= locks.length) {
            setTimeout(() => {
              if (destroyed) return;
              doorLockModal.hidden = true;
              miniModalOpen = false;
              const s2 = loadStory();
              s2.flags.doorLocked = true;
              saveStory(s2, { silent: true });
              runAutoDialog([{ speaker: 'Iko', text: bab5Ending1Data.doorLockModal.allLockedLine }], () => {
                finishToMontage(1);
              });
            }, 480);
          }
        };
      });
    };
    renderLocks();
    doorLockModal.hidden = false;
  };

  // ---------- ENDING 2: NIGHT BEDROOM -> SOFA LAPTOP REVEAL ----------
  let typingInterval = null;
  const startEnding2NightReveal = () => {
    e2Step = 'REVEAL';
    revealActive = true;
    document.exitPointerLock?.();
    updateLockUI();
    runAutoDialog(bab5Ending2Data.nightBedroomLines, () => {
      vnBox.hidden = true;
      ambient.intensity = 0.14;
      house.roomLights.forEach((l) => { l.intensity = 0; });
      house.livingLight.intensity = 0.12;
      house.porchLight.intensity = 0.25;
      setHumanoidPose(renNpc, 'sit');
      renNpc.position.set(2.55, 0.02, 2.62);
      renNpc.rotation.y = 0;
      renLapGroup.visible = true;
      camera.position.set(2.55, 1.32, 3.85);
      yaw = 0;
      pitch = -0.22;
      revealEl.hidden = false;
      typingInterval = setInterval(() => {
        if (!destroyed && body.isConnected) playTypingTickSfx();
      }, 460);
    });
  };
  body.querySelector('[data-reveal-next]').onclick = () => {
    playClick();
    if (typingInterval) clearInterval(typingInterval);
    finishToMontage(2);
  };

  // ---------- INTRO DIALOGS (starts after Ren walks to sofa if fromEntry, auto-advance + E to skip!) ----------
  const beginIntroDialog = () => {
    if (isE1) {
      runAutoDialog(bab5Ending1Data.chatIntro, () => {
        showChoiceDialog(
          'Iko',
          '...',
          bab5Ending1Data.choiceE1_1.map((ch) => ({
            label: ch.label,
            onPick: () => {
              const s2 = loadStory();
              applyFlagEffects(s2.flags, ch.effects, 5);
              saveStory(s2, { silent: true });
              const replyItems = [
                ...ch.replies.map((t) => ({ speaker: 'Ren', text: t })),
                ...bab5Ending1Data.afterChoiceLines.map((t) => ({ speaker: 'Ren', text: t })),
              ];
              runAutoDialog(replyItems, () => {
                dialogLocked = false;
                vnBox.hidden = true;
                e1Step = 'GET_TOOLS';
                setObjective(bab5Ending1Data.objectives.GET_TOOLS);
                showToastLine(bab5Ending1Data.taskSystemMsg, 'Sistem');
                updateLockUI();
              });
            },
          })),
        );
      });
    } else {
      runAutoDialog(bab5Ending2Data.introDialog, () => {
        showChoiceDialog(
          'Iko',
          '...',
          bab5Ending2Data.choiceE2_1.map((ch) => ({
            label: ch.label,
            onPick: () => {
              const s2 = loadStory();
              applyFlagEffects(s2.flags, ch.effects, 5);
              saveStory(s2, { silent: true });
              const replyItems = ch.replies.map((t) => ({ speaker: 'Ren', text: t }));
              runAutoDialog(replyItems, () => {
                dialogLocked = false;
                vnBox.hidden = true;
                e2Step = 'GET_BLANKET';
                setObjective(bab5Ending2Data.objectives.GET_BLANKET);
                updateLockUI();
              });
            },
          })),
        );
      });
    }
  };
  if (!walkingToSofa) beginIntroDialog();

  // ---------- CONTROLS & INTERACTION ----------
  const keys = new Set();
  const onMouseMove = (e) => {
    if (!isLocked || destroyed || dialogLocked || miniModalOpen || revealActive) return;
    const delta = lookFilter.filter(e);
    if (!delta) return;
    yaw -= delta.dx * 0.0022;
    pitch = Math.max(-1.2, Math.min(1.15, pitch - delta.dy * 0.002));
  };
  document.addEventListener('mousemove', onMouseMove);

  const handleInteract = () => {
    if (!activeTargetId || dialogLocked || miniModalOpen || revealActive) return;
    playClick();

    if (isE1) {
      if (activeTargetId === 'e1_palu' && !hasHammer) {
        hasHammer = true;
        hammerGroup.visible = false;
        showToastLine(bab5Ending1Data.pickupLines.hammer);
        if (hasBoards) {
          e1Step = 'BOARD_WINDOW';
          setObjective(bab5Ending1Data.objectives.BOARD_WINDOW);
        } else {
          setObjective(bab5Ending1Data.objectives.GET_BOARDS);
        }
        return;
      }
      if (activeTargetId === 'e1_papan' && !hasBoards) {
        hasBoards = true;
        boardsGroup.visible = false;
        showToastLine(bab5Ending1Data.pickupLines.boards);
        if (hasHammer) {
          e1Step = 'BOARD_WINDOW';
          setObjective(bab5Ending1Data.objectives.BOARD_WINDOW);
        } else {
          setObjective(bab5Ending1Data.objectives.GET_HAMMER);
        }
        return;
      }
      if (activeTargetId === 'e1_jendela') {
        if (e1Step === 'BOARD_WINDOW') {
          openNailMinigame();
        } else if (e1Step === 'GET_TOOLS') {
          showToastLine(bab5Ending1Data.pickupLines.needTools);
        }
        return;
      }
      if (activeTargetId === 'e1_ren') {
        if (e1Step === 'REN_GOODBYE') {
          runAutoDialog(bab5Ending1Data.goodbyeLines, () => {
            dialogLocked = false;
            vnBox.hidden = true;
            renNpc.visible = false;
            e1Step = 'LOCK_DOOR';
            setObjective(bab5Ending1Data.objectives.LOCK_DOOR);
            updateLockUI();
          });
        } else {
          showToastLine(bab5Ending1Data.renIdleLines[renIdleIdx % bab5Ending1Data.renIdleLines.length], 'Ren');
          renIdleIdx += 1;
        }
        return;
      }
      if (activeTargetId === 'e1_pintu') {
        if (e1Step === 'LOCK_DOOR') {
          openDoorLockModal();
        } else {
          showToastLine(bab5Ending1Data.prompts.doorEarly);
        }
      }
    } else {
      if (activeTargetId === 'e2_lemari' && e2Step === 'GET_BLANKET') {
        e2Step = 'PLACE_SOFA';
        showToastLine(bab5Ending2Data.pickupBlanketLine);
        setObjective(bab5Ending2Data.objectives.PLACE_SOFA);
        return;
      }
      if (activeTargetId === 'e2_sofa') {
        if (e2Step === 'PLACE_SOFA') {
          sofaBedding.visible = true;
          const s2 = loadStory();
          s2.flags.renStayedAtHome = true;
          saveStory(s2, { silent: true });
          runAutoDialog(bab5Ending2Data.placedSofaLines, () => {
            dialogLocked = false;
            vnBox.hidden = true;
            e2Step = 'GO_SLEEP';
            setObjective(bab5Ending2Data.objectives.GO_SLEEP);
            updateLockUI();
          });
        } else {
          showToastLine(bab5Ending2Data.prompts.sofaNeed);
        }
        return;
      }
      if (activeTargetId === 'e2_kasur') {
        if (e2Step === 'GO_SLEEP') {
          startEnding2NightReveal();
        } else {
          showToastLine(bab5Ending2Data.prompts.bedNeed);
        }
      }
    }
  };

  const onKeyDown = (e) => {
    if (destroyed || !body.isConnected) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.code === 'Escape' && isLocked && !e.repeat) {
      e.preventDefault();
      document.exitPointerLock?.();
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
    if (!nailModal.hidden && e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      tryHitNail();
      return;
    }
    if (!isLocked) return;
    keys.add(e.code);
    if (e.code === 'KeyE' && !e.repeat) {
      e.preventDefault();
      handleInteract();
    }
  };
  const onKeyUp = (e) => keys.delete(e.code);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  const findCol = (px, pz) => {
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

  const raycaster = new THREE.Raycaster();
  const centerNdc = new THREE.Vector2(0, 0);
  const allPick = [...wallMeshes, ...interactables];
  const isVis = (o) => {
    let cur = o;
    while (cur) {
      if (cur.visible === false) return false;
      cur = cur.parent;
    }
    return true;
  };

  const updateCrosshair = () => {
    if (dialogLocked || miniModalOpen || revealActive) {
      activeTargetId = null;
      crossEl.classList.remove('active');
      promptEl.hidden = true;
      return;
    }
    raycaster.setFromCamera(centerNdc, camera);
    raycaster.far = 2.2;
    const hit = raycaster.intersectObjects(allPick, false).find((h) => isVis(h.object));
    const id = hit?.object?.userData?.interactId || null;
    activeTargetId = id;
    let prompt = '';
    if (isE1) {
      if (id === 'e1_palu' && !hasHammer) prompt = bab5Ending1Data.prompts.hammer;
      else if (id === 'e1_papan' && !hasBoards) prompt = bab5Ending1Data.prompts.boards;
      else if (id === 'e1_jendela') prompt = e1Step === 'BOARD_WINDOW' ? bab5Ending1Data.prompts.windowReady : bab5Ending1Data.prompts.windowNeedTools;
      else if (id === 'e1_pintu') prompt = e1Step === 'LOCK_DOOR' ? bab5Ending1Data.prompts.doorLock : bab5Ending1Data.prompts.doorEarly;
      else if (id === 'e1_ren') prompt = bab5Ending1Data.prompts.renTalk;
    } else {
      if (id === 'e2_lemari' && e2Step === 'GET_BLANKET') prompt = bab5Ending2Data.prompts.closet;
      else if (id === 'e2_sofa') prompt = e2Step === 'PLACE_SOFA' ? bab5Ending2Data.prompts.sofaReady : bab5Ending2Data.prompts.sofaNeed;
      else if (id === 'e2_kasur') prompt = e2Step === 'GO_SLEEP' ? bab5Ending2Data.prompts.bedReady : bab5Ending2Data.prompts.bedNeed;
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
      clearTimeout(objTimer);
      clearTimeout(vnTimer);
      clearAutoAdvance();
      if (typingInterval) clearInterval(typingInterval);
      ro.disconnect();
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      document.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (document.pointerLockElement === canvas) document.exitPointerLock?.();
      renNpc.userData.disposeRenTextures?.();
      renLaptopTex.dispose();
      house.dispose?.();
      renderer.dispose();
      return;
    }
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;

    // Smooth non-teleport walk: Ren walks to Sofa and sits, while Iko walks beside the Sofa looking at Ren!
    if (walkingToSofa) {
      sofaWalkProg = Math.min(1, sofaWalkProg + dt * 0.34);
      const rp = renToSofaCurve.getPointAt(sofaWalkProg);
      const rtan = renToSofaCurve.getTangentAt(sofaWalkProg);
      renNpc.position.copy(rp);
      if (sofaWalkProg < 0.94) {
        renNpc.rotation.y = Math.atan2(rtan.x, rtan.z);
        animateHumanoidWalk(renNpc, sofaWalkProg * Math.PI * 10, 0.72);
      } else {
        setHumanoidPose(renNpc, 'sit');
        renNpc.rotation.y = 0;
      }
      camera.position.lerpVectors(playerEntryPos, playerSofaSidePos, Math.min(1, sofaWalkProg * 1.15));
      // Smoothly turn camera to keep Ren in sight as he sits on the sofa!
      const lookYaw = Math.atan2(-(renNpc.position.x - camera.position.x), -(renNpc.position.z - camera.position.z));
      let yDiff = lookYaw - yaw;
      while (yDiff > Math.PI) yDiff -= Math.PI * 2;
      while (yDiff < -Math.PI) yDiff += Math.PI * 2;
      yaw += yDiff * Math.min(1, dt * 4.2);
      sofaWalkStepAccum += dt;
      if (sofaWalkStepAccum >= 0.44 && sofaWalkProg < 0.94) {
        sofaWalkStepAccum = 0;
        playFootstep(false);
      }
      if (sofaWalkProg >= 1) {
        walkingToSofa = false;
        setHumanoidPose(renNpc, 'sit');
        renNpc.rotation.y = 0;
        beginIntroDialog();
      }
    }

    // Ren's head naturally turns to face Iko while seated/standing!
    if (renNpc.visible && !walkingToSofa && !revealActive) {
      const rig = renNpc.userData.rig;
      if (rig?.headGroup) {
        const dx = camera.position.x - renNpc.position.x;
        const dz = camera.position.z - renNpc.position.z;
        const worldToPlayer = Math.atan2(dx, dz);
        let relYaw = worldToPlayer - renNpc.rotation.y;
        while (relYaw > Math.PI) relYaw -= Math.PI * 2;
        while (relYaw < -Math.PI) relYaw += Math.PI * 2;
        const clampedHead = Math.max(-1.18, Math.min(1.18, relYaw));
        rig.headGroup.rotation.y = THREE.MathUtils.lerp(rig.headGroup.rotation.y, clampedHead, Math.min(1, dt * 5.0));
      }
    }

    if (!nailModal.hidden) {
      nailCursorPos += nailCursorDir * dt * 0.92;
      if (nailCursorPos >= 0.96) { nailCursorPos = 0.96; nailCursorDir = -1; }
      if (nailCursorPos <= 0.04) { nailCursorPos = 0.04; nailCursorDir = 1; }
      if (nailCursorEl) nailCursorEl.style.left = `${Math.round(nailCursorPos * 100)}%`;
    }

    if (revealActive && !revealEl.hidden) {
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, 4.45, dt * 0.45);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, 1.46, dt * 0.45);
    }

    const paused = !isLocked || dialogLocked || miniModalOpen || revealActive;
    if (!paused) {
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
        const spd = 2.05;
        const sinY = Math.sin(yaw);
        const cosY = Math.cos(yaw);
        const nx = camera.position.x + (-sinY * fwd + cosY * strafe) * spd * dt;
        const nz = camera.position.z + (-cosY * fwd - sinY * strafe) * spd * dt;
        if (!findCol(nx, camera.position.z)) camera.position.x = nx;
        if (!findCol(camera.position.x, nz)) camera.position.z = nz;
        stepAccum += dt;
        if (stepAccum >= 0.48) {
          stepAccum = 0;
          playFootstep(false);
        }
      }
      if (isE1 && (e1Step === 'GET_TOOLS' || e1Step === 'BOARD_WINDOW')) {
        renIdleTimer += dt;
        if (renIdleTimer >= 13) {
          renIdleTimer = 0;
          showToastLine(bab5Ending1Data.renIdleLines[renIdleIdx % bab5Ending1Data.renIdleLines.length], 'Ren');
          renIdleIdx += 1;
        }
      }
    }

    let ringPos = null;
    if (isE1 && !dialogLocked) {
      if (e1Step === 'GET_TOOLS' && !hasHammer) ringPos = [-1.02, 1.12, -7.25];
      else if (e1Step === 'GET_TOOLS' && !hasBoards) ringPos = [-2.35, 1.15, -6.52];
      else if (e1Step === 'BOARD_WINDOW') ringPos = [-4.98, 1.62, -1.65];
      else if (e1Step === 'REN_GOODBYE') ringPos = [5.95, 1.65, 1.95];
      else if (e1Step === 'LOCK_DOOR') ringPos = [6.62, 1.25, 1.95];
    } else if (!isE1 && !dialogLocked && !revealActive) {
      if (e2Step === 'GET_BLANKET') ringPos = [kX(1.35), 1.35, kZ(1.55)];
      else if (e2Step === 'PLACE_SOFA') ringPos = [2.55, 0.95, 2.75];
      else if (e2Step === 'GO_SLEEP') ringPos = [kX(-1.55), 0.92, kZ(1.05)];
    }
    if (ringPos) {
      questRing.visible = true;
      questRing.position.set(ringPos[0], ringPos[1], ringPos[2]);
      questRing.lookAt(camera.position);
      questRing.scale.setScalar(1 + Math.sin(now * 0.0055) * 0.14);
    } else {
      questRing.visible = false;
    }

    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
    updateCrosshair();
    renderer.render(scene, camera);
  };
  requestAnimationFrame(animate);
}
