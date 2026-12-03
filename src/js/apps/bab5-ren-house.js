import * as THREE from 'three';
import {
  bab5IntroData,
  bab5RenHouseData,
  bab5Ending3Data,
  bab5Ending4Data,
} from '../../data/bab5-scenes.js';
import { bab4ArchiveData } from '../../data/bab4-scenes.js';
import { EVIDENCE_ENTRIES } from '../../data/evidence.js';
import { loadStory, saveStory, applyFlagEffects } from '../story.js';
import { triggerAutoSave } from '../save-system.js';
import {
  playClick,
  playFootstep,
  playLockClickSfx,
  playBreathSfx,
  playDoorCreakSfx,
  playUninstallBeepSfx,
} from '../sound.js';
import { openCatatanIkoModal } from './catatan-iko.js';
import { openArsipRekamanModal } from './arsip-rekaman.js';
import { createRenHumanoid, setHumanoidPose, animateHumanoidWalk } from './humanoid.js';
import { buildRenHouse3D, buildWarungBakso3D } from './ren-house-3d.js';
import { buildUnifiedSchoolAndNeighborhood } from './school-world.js';
import { showRenOsTwistAndCard } from './bab5-renos-twist.js';
import { requestSafePointerLock, createMouseLookFilter } from './pointer-lock-utils.js';
import { openEndingGallery } from './ending-gallery.js';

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
 * Bab 5 — Tahap 4 (Band B):
 * - startMode: 'start'   (MENGINAP_RUMAH_REN -> 3D Jalan kaki ke Rumah Ren di sebelah kiri entry neighborhood pinggir jalan lurus sekolah
 *                         -> Rumah Ren [pintu kamar tamu buka/tutup] -> Kamar Ren -> Pengakuan -> Konfrontasi -> Pilihan 9)
 *              'ending3' (cabang 9A Marah -> Bakso -> Sore -> Tengah malam Ren masuk kamar tamu & mencekik [low-poly]
 *                         -> Keesokan harinya bangun 3D WASD di kamar Ren -> cek pintu terkunci + Ren bicara di balik pintu -> Ending 3)
 *              'ending4' (cabang 9B Memaafkan -> Ren suruh tidur dulu di kamar tamu -> besok pagi uninstall REN_OS
 *                         -> 3D jalan kaki pagi diantar Ren pulang mulai dari entry neighborhood ke gerbang rumah Iko -> Ending 4)
 */
export function renderBab5RenHouseScene(body, rerender, startMode = 'start') {
  let destroyed = false;

  body.innerHTML = `
    <div class="cam-wrap b4-wrap b5-ren-wrap">
      <canvas class="cam-canvas"></canvas>
      <div class="cam-vignette b5-vignette"></div>
      <div class="b5-e3-narrow" data-rh-narrow></div>

      <div class="cam-hud-top">
        <span class="cam-rec" data-rh-rec><i class="cam-dot"></i> REC • ${esc(bab5RenHouseData.timeLabel.replace('.', ':'))}:03</span>
        <span class="cam-hint-drag" data-rh-title>${esc(bab5RenHouseData.title)}</span>
        <button class="cam-arsip-btn" type="button" data-rh-arsip title="${esc(bab4ArchiveData.title)}">📼 ${esc(bab4ArchiveData.buttonLabel)}</button>
        <button class="cam-catatan-btn" type="button" title="Catatan Iko">📓</button>
      </div>
      <div class="cam-id-tag" data-rh-tag>${esc(bab5RenHouseData.camTag)}</div>

      <div class="b4-objective" data-rh-obj></div>
      <div class="b4-crosshair" data-rh-cross></div>
      <div class="b4-prompt" data-rh-prompt hidden></div>

      <div class="b4-lock-overlay" data-rh-lock hidden>
        <div class="b4-lock-box">
          <div class="b4-lock-title" data-rh-locktitle></div>
          <div class="b4-lock-hint">Klik layar untuk jalan (WASD + Mouse) • E: interaksi • Esc: jeda</div>
        </div>
      </div>

      <!-- Intertitle / Time Transition Overlay -->
      <div class="b5-stage-overlay" data-rh-stage hidden>
        <div class="b5-stage-card">
          <div class="b5-stage-tag" data-rh-stagetag></div>
          <div class="b5-stage-title" data-rh-stagetitle></div>
          <div class="b5-stage-text" data-rh-stagetext></div>
        </div>
      </div>

      <!-- Optional Konfrontasi Catatan Iko Modal (Bagian 9.4) -->
      <div class="b5-mini-modal" data-rh-confront hidden>
        <div class="b5-confront-card">
          <div class="b5-mini-title">${esc(bab5RenHouseData.confrontationUi.title)}</div>
          <div class="b5-mini-hint">${esc(bab5RenHouseData.confrontationUi.subtitle)}</div>
          <div class="b5-confront-reply" data-rh-creply hidden></div>
          <div class="b5-confront-list" data-rh-clist></div>
          <button type="button" class="b5-choice-btn" data-rh-cproceed>${esc(bab5RenHouseData.confrontationUi.proceedChoiceBtn)}</button>
        </div>
      </div>

      <!-- Ending 4: Interactive REN_OS Desktop Uninstall Overlay (Bagian 9.6) -->
      <div class="b5-renos-overlay" data-rh-renos hidden>
        <div class="b5-renos-bar">
          <span>${esc(bab5Ending4Data.renOsUninstall.osTitle)}</span>
          <span>TARGET: HP_IKO</span>
        </div>
        <div class="b5-renos-desk">
          <div class="b5-renos-icons">
            <div class="b5-renos-icon" data-rh-ic-cam>📹<span>Camera.exe</span></div>
            <div class="b5-renos-icon" data-rh-ic-chat>💬<span>Chatcat.exe</span></div>
            <div class="b5-renos-icon" data-rh-ic-fold>📁<span>Iko (2,418)</span></div>
          </div>
          <div class="b5-renos-dlg">
            <div class="b5-renos-dlgh">${esc(bab5Ending4Data.renOsUninstall.dialogTitle)}</div>
            <div class="b5-renos-dlgp">${esc(bab5Ending4Data.renOsUninstall.dialogPrompt)}</div>
            <div class="b5-renos-progwrap" data-rh-progwrap hidden>
              <div class="b5-renos-progbar"><div class="b5-renos-progfill" data-rh-progfill></div></div>
              <div class="b5-renos-progtxt" data-rh-progtxt></div>
            </div>
            <button type="button" class="b5-choice-btn danger" data-rh-delbtn>${esc(bab5Ending4Data.renOsUninstall.deleteBtn)}</button>
          </div>
        </div>
      </div>

      <!-- Final Ending Card Overlay (Ending 3 or Ending 4) -->
      <div class="b5-endcard-overlay" data-rh-endcard hidden>
        <div class="b5-endcard-box">
          <div class="b5-endcard-badge" data-rh-ecbadge></div>
          <div class="b5-endcard-name" data-rh-ecname></div>
          <div class="b5-endcard-tag" data-rh-ectag></div>
          <div class="b5-endcard-sub" data-rh-ecsub></div>
          <button type="button" class="b5-choice-btn" data-rh-ecback></button>
        </div>
      </div>

      <div class="cam-vn b5-vn" data-rh-vn hidden>
        <div class="cam-vn-name" data-rh-vnname></div>
        <div class="cam-vn-text" data-rh-vntext></div>
        <div class="cam-vn-choices" data-rh-vnchoices></div>
        <div class="b5-vn-skip" data-rh-skip hidden>${esc(bab5IntroData.skipHint)}</div>
      </div>
    </div>`;

  const wrap = body.querySelector('.cam-wrap');
  const canvas = body.querySelector('.cam-canvas');
  const narrowEl = body.querySelector('[data-rh-narrow]');
  const recEl = body.querySelector('[data-rh-rec]');
  const titleEl = body.querySelector('[data-rh-title]');
  const tagEl = body.querySelector('[data-rh-tag]');
  const objEl = body.querySelector('[data-rh-obj]');
  const crossEl = body.querySelector('[data-rh-cross]');
  const promptEl = body.querySelector('[data-rh-prompt]');
  const lockOverlay = body.querySelector('[data-rh-lock]');
  const lockTitle = body.querySelector('[data-rh-locktitle]');
  const stageEl = body.querySelector('[data-rh-stage]');
  const stageTagEl = body.querySelector('[data-rh-stagetag]');
  const stageTitleEl = body.querySelector('[data-rh-stagetitle]');
  const stageTextEl = body.querySelector('[data-rh-stagetext]');
  const confrontEl = body.querySelector('[data-rh-confront]');
  const cReplyEl = body.querySelector('[data-rh-creply]');
  const cListEl = body.querySelector('[data-rh-clist]');
  const renOsEl = body.querySelector('[data-rh-renos]');
  const progWrapEl = body.querySelector('[data-rh-progwrap]');
  const progFillEl = body.querySelector('[data-rh-progfill]');
  const progTxtEl = body.querySelector('[data-rh-progtxt]');
  const delBtnEl = body.querySelector('[data-rh-delbtn]');
  const endCardEl = body.querySelector('[data-rh-endcard]');
  const vnBox = body.querySelector('[data-rh-vn]');
  const vnNameEl = body.querySelector('[data-rh-vnname]');
  const vnTextEl = body.querySelector('[data-rh-vntext]');
  const vnChoicesEl = body.querySelector('[data-rh-vnchoices]');
  const vnSkipEl = body.querySelector('[data-rh-skip]');

  body.querySelector('.cam-catatan-btn').onclick = (e) => {
    e.stopPropagation();
    document.exitPointerLock?.();
    openCatatanIkoModal(wrap);
  };
  body.querySelector('[data-rh-arsip]').onclick = (e) => {
    e.stopPropagation();
    document.exitPointerLock?.();
    openArsipRekamanModal(wrap);
  };

  // ---------- Helpers: Timers, Objectives & Auto-Advancing Dialogue ----------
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

  let objTimer = null;
  const setObjective = (text) => {
    if (!objEl) return;
    clearTimeout(objTimer);
    if (!text) {
      objEl.classList.remove('visible', 'pulse');
      objEl.textContent = '';
      return;
    }
    objEl.textContent = `• ${text}`;
    objEl.classList.add('visible', 'pulse');
    objTimer = safeTimeout(() => objEl.classList.remove('pulse'), 2100);
  };

  let dialogLocked = true;
  let freeLookDuringDialog = false;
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
    const canWalk = activeWorld === 'ren_house' && walkEnabled && !dialogLocked && !modalOpen;
    lockOverlay.hidden = !canWalk || isLocked;
    lockTitle.textContent = hasLockedOnce ? 'Dijeda' : '';
    crossEl.style.display = canWalk ? '' : 'none';
  };

  const showToastLine = (text, speaker = 'Iko', ms = 3600) => {
    if (!text) return;
    clearTimeout(toastTimer);
    vnNameEl.textContent = speaker;
    vnTextEl.textContent = text;
    vnChoicesEl.innerHTML = '';
    if (vnSkipEl) vnSkipEl.hidden = true;
    vnBox.hidden = false;
    toastTimer = safeTimeout(() => {
      if (!dialogLocked) vnBox.hidden = true;
    }, ms);
  };

  const runAutoDialog = (items, onFinish, { allowLook = false } = {}) => {
    clearTimeout(toastTimer);
    clearAutoAdvance();
    dialogLocked = true;
    freeLookDuringDialog = !!allowLook;
    if (!allowLook) {
      document.exitPointerLock?.();
    }
    updateLockUI();

    const step = (idx) => {
      if (destroyed || !wrap.isConnected) return;
      clearAutoAdvance();
      const it = items[idx];
      if (!it) {
        freeLookDuringDialog = false;
        vnBox.hidden = true;
        onFinish?.();
        return;
      }
      const showNow = () => {
        if (destroyed || !wrap.isConnected) return;
        vnNameEl.textContent = it.speaker || '';
        vnTextEl.textContent = it.text || '';
        vnChoicesEl.innerHTML = '';
        if (vnSkipEl) vnSkipEl.hidden = false;
        vnBox.hidden = false;
        const next = () => step(idx + 1);
        advanceLineNow = next;
        const durMs = it.ms || Math.min(3100, Math.max(1950, 1150 + (it.text?.length || 0) * 38));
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

  const showChoiceDialog = (speaker, text, choices = []) => {
    clearTimeout(toastTimer);
    clearAutoAdvance();
    dialogLocked = true;
    document.exitPointerLock?.();
    updateLockUI();
    vnNameEl.textContent = speaker;
    vnTextEl.textContent = text;
    vnChoicesEl.innerHTML = '';
    if (vnSkipEl) vnSkipEl.hidden = true;
    vnBox.hidden = false;
    choices.forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `cc-choice${c.cls ? ` ${c.cls}` : ''}`;
      b.textContent = c.label;
      b.onclick = (e) => {
        e.stopPropagation();
        playClick();
        c.onPick();
      };
      vnChoicesEl.appendChild(b);
    });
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

  // ---------- Three.js Renderer + Rumah Ren & Exterior World Scenes ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const EYE_Y = 1.54;
  const PLAYER_R = 0.28;
  const camera = new THREE.PerspectiveCamera(64, 16 / 10, 0.08, 160);
  camera.rotation.order = 'YXZ';
  let yaw = 0;
  let pitch = -0.04;

  // Scene A: 3D Rumah Ren
  const renScene = new THREE.Scene();
  renScene.background = new THREE.Color(0x0f101a);
  renScene.fog = new THREE.FogExp2(0x0f101a, 0.035);
  const renAmbient = new THREE.AmbientLight(0xc2c0d8, 0.82);
  renScene.add(renAmbient);
  const renHouse = buildRenHouse3D(renScene);

  // 3D Ren inside Rumah Ren
  const renNpc = createRenHumanoid({ scale: 0.95 });
  renNpc.position.set(-0.6, 0.02, -2.2);
  renNpc.rotation.y = 0;
  renScene.add(renNpc);

  // Register interactive objects in Rumah Ren (including openable Kamar Tamu door + E3 wake-up props!)
  renHouse.registerInteractable('ren_sofa', renHouse.sofaGroup);
  renHouse.registerInteractable('ren_dapur', renHouse.kitchenGroup);
  renHouse.registerInteractable('ren_kamar_tamu', renHouse.guestBedGroup);
  renHouse.registerInteractable('ren_pintu_tamu', renHouse.guestDoorPivot);
  renHouse.registerInteractable('ren_pintu_kamar', renHouse.renDoorPivot);
  renHouse.registerInteractable('ren_dinding_foto', renHouse.photoWallGroup);
  renHouse.registerInteractable('ren_buku_catatan', renHouse.notebookGroup);
  renHouse.registerInteractable('ren_monitor', renHouse.monitorGroup);
  renHouse.registerInteractable('ren_laci', renHouse.laciGroup);
  renHouse.registerInteractable('ren_hp', renHouse.renPhoneGroup);
  renHouse.registerInteractable('e3_hp', renHouse.coffeeTable);
  renHouse.registerInteractable('e3_pintu', renHouse.frontDoorGroup);
  renHouse.registerInteractable('e3_jendela', renHouse.livingWindowGroup);
  renHouse.registerInteractable('e3_jendela_papan', renHouse.boardedPlanksGroup);
  renHouse.registerInteractable('e3_hp_lantai', renHouse.floorPhoneGroup);

  const questRing = new THREE.Mesh(
    new THREE.RingGeometry(0.1, 0.16, 20),
    new THREE.MeshStandardMaterial({
      color: 0x9be2ff,
      emissive: 0x6ecbff,
      emissiveIntensity: 0.6,
      side: THREE.DoubleSide,
    }),
  );
  questRing.visible = false;
  renScene.add(questRing);

  // Scene B: Reusable Exterior 3D Scene (Walk to Ren's house, Warung Bakso, or Morning Walk Home!)
  let extScene = null;
  let extDispose = null;
  let extUpdate = null;
  let extRen = null;
  let activeWorld = 'ren_house'; // 'ren_house' | 'ext'
  let walkEnabled = false;

  const clearExtScene = () => {
    extRen?.userData?.disposeRenTextures?.();
    extRen = null;
    extDispose?.();
    extDispose = null;
    extUpdate = null;
    extScene = null;
  };

  /**
   * Builds a live 3D guided walk along `buildUnifiedSchoolAndNeighborhood` with Ren walking right beside Iko!
   */
  const startGuidedNeighborhoodWalk = ({
    nighttime = true,
    curvePoints,
    durationSec = 20,
    lookAtEndTarget = null,
    lines = [],
    timeTag = '22.30',
    camTag = 'CAM_01',
    onArrive,
  }) => {
    clearExtScene();
    activeWorld = 'ext';
    walkEnabled = false;
    dialogLocked = true;
    document.exitPointerLock?.();
    updateLockUI();

    recEl.innerHTML = `<i class="cam-dot"></i> REC • ${esc(timeTag.replace('.', ':'))}:03`;
    tagEl.textContent = camTag;

    const s = new THREE.Scene();
    s.background = new THREE.Color(nighttime ? 0x0d1224 : 0xaad0f0);
    s.fog = new THREE.FogExp2(nighttime ? 0x0d1224 : 0xaad0f0, nighttime ? 0.015 : 0.008);
    s.add(new THREE.AmbientLight(nighttime ? 0x8ea0cc : 0xfff6e8, nighttime ? 0.68 : 1.15));
    if (nighttime) {
      const moon = new THREE.DirectionalLight(0xa8bfff, 0.55);
      moon.position.set(-14, 24, -18);
      s.add(moon);
      // Warm streetlights along the neighborhood & school road so the walk is crisp & atmospheric
      [
        [-8, 5.2, -46],
        [-8, 5.2, -38],
        [4, 5.2, -38],
        [16, 5.2, -34],
        [16, 5.2, -20],
        [12, 5.2, -12],
        [2.8, 4.5, -14.5],
      ].forEach(([lx, ly, lz]) => {
        const pl = new THREE.PointLight(0xffdca0, 2.2, 18, 1.35);
        pl.position.set(lx, ly, lz);
        s.add(pl);
      });
    } else {
      const sun = new THREE.DirectionalLight(0xfff1d6, 1.4);
      sun.position.set(16, 28, 14);
      s.add(sun);
    }

    const world = buildUnifiedSchoolAndNeighborhood(s, {
      closedWarung: nighttime,
      showLobbyBeacon: false,
      bab4Exterior: false,
    });
    extDispose = () => world.dispose?.();

    const ren = createRenHumanoid({ scale: 0.95 });
    s.add(ren);
    extRen = ren;
    extScene = s;

    const curve = new THREE.CatmullRomCurve3(curvePoints.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    let walkProg = 0;
    let stepAccum = 0;
    let walkDone = false;
    let dialogDone = false;
    let finishedCalled = false;
    const maybeFinish = () => {
      if (finishedCalled || destroyed) return;
      if (walkDone && dialogDone) {
        finishedCalled = true;
        onArrive?.();
      }
    };

    // Place camera & Ren at start immediately
    const p0 = curve.getPointAt(0);
    const t0 = curve.getTangentAt(0).normalize();
    camera.position.set(p0.x, EYE_Y, p0.z);
    yaw = Math.atan2(-t0.x, -t0.z);
    pitch = -0.02;

    extUpdate = (nowSec, dt) => {
      if (finishedCalled) return;
      if (!walkDone) {
        walkProg = Math.min(1, walkProg + dt / durationSec);
        if (walkProg >= 1) {
          walkDone = true;
          setHumanoidPose(ren, 'stand');
          maybeFinish();
          if (finishedCalled) return;
        }
      }
      const p = curve.getPointAt(walkProg);
      const tan = curve.getTangentAt(walkProg).normalize();
      const right = new THREE.Vector3(-tan.z, 0, tan.x);

      // Walk bob for Iko's camera
      const bobY = walkDone ? 0 : Math.sin(nowSec * 8.4) * 0.032;
      camera.position.set(p.x, EYE_Y + bobY, p.z);

      // Ren walks slightly ahead and to Iko's right so he stays comfortably in view!
      const renT = Math.min(1, walkProg + (walkDone ? 0 : 0.026));
      const rp = curve.getPointAt(renT);
      const rtan = curve.getTangentAt(renT).normalize();
      const rRight = new THREE.Vector3(-rtan.z, 0, rtan.x);
      if (walkDone && lookAtEndTarget) {
        // Stand cleanly in front of Iko near the gate facing Iko directly!
        ren.position.set(p.x + tan.x * 1.35 + right.x * 0.28, 0.02, p.z + tan.z * 1.35 + right.z * 0.28);
        ren.rotation.y = Math.atan2(camera.position.x - ren.position.x, camera.position.z - ren.position.z);
        if (ren.userData.rig?.headGroup) {
          ren.userData.rig.headGroup.rotation.y = THREE.MathUtils.lerp(ren.userData.rig.headGroup.rotation.y, 0, Math.min(1, dt * 6));
        }
      } else {
        ren.position.set(rp.x + rRight.x * 0.52, 0.02, rp.z + rRight.z * 0.52);
        ren.rotation.y = Math.atan2(rtan.x, rtan.z);
        if (!walkDone) {
          animateHumanoidWalk(ren, nowSec * 6.8, 0.78);
          // Ren occasionally glances slightly back toward Iko while chatting
          if (ren.userData.rig?.headGroup) {
            ren.userData.rig.headGroup.rotation.y = Math.sin(nowSec * 1.3) * 0.35 - 0.18;
          }
          stepAccum += dt;
          if (stepAccum >= 0.48) {
            stepAccum = 0;
            playFootstep(false);
          }
        }
      }

      // Smoothly steer camera yaw ONLY while walking (or before free-look takes over at the gate!)
      if (!walkDone) {
        const lookPt = curve.getPointAt(Math.min(1, walkProg + 0.04));
        const targetYaw = Math.atan2(-(lookPt.x - camera.position.x), -(lookPt.z - camera.position.z));
        let diff = targetYaw - yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        yaw += diff * Math.min(1, dt * 3.8);
      } else if (!freeLookDuringDialog && lookAtEndTarget) {
        const targetYaw = Math.atan2(-(ren.position.x - camera.position.x), -(ren.position.z - camera.position.z));
        let diff = targetYaw - yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        yaw += diff * Math.min(1, dt * 5.0);
      }
    };

    runAutoDialog(lines, () => {
      dialogDone = true;
      // If player clicked/pressed E quickly through chat, gently speed up remaining walk so they never sit waiting silently
      if (!walkDone && walkProg < 0.85) {
        durationSec = Math.max(4.5, durationSec * 0.32);
      }
      maybeFinish();
    });
  };

  // ---------- STORY PHASE STATE MACHINE ----------
  // Phases: 'INTRO' | 'WALK_TO_REN' | 'EXPLORE_LIVING' | 'KAMAR_REN' | 'CONFESSION'
  //       | 'E3_EVENING' | 'E3_MIDNIGHT' | 'E3_LOCKED_WAKEUP'
  //       | 'E4_GO_SLEEP' | 'E4_UNINSTALL' | 'E4_WALK_HOME' | 'DONE'
  let phase = 'INTRO';
  let livingInspected = 0;
  let calledToRoom = false;
  const roomInspected = new Set();
  let roomTimerSec = 0;
  let confessionStarted = false;
  const answeredEvidence = new Set();

  // Ending 3 midnight animation state (Ren enters guest room, approaches bed, reaches both hands toward camera/neck!)
  let e3MidAnim = null;

  const showEndingCard = (endingId) => {
    modalOpen = true;
    walkEnabled = false;
    dialogLocked = true;
    document.exitPointerLock?.();
    setObjective('');
    vnBox.hidden = true;
    stageEl.hidden = true;
    renOsEl.hidden = true;
    confrontEl.hidden = true;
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

  // ---------- ENDING 4: "Maaf" (True — Sleep First -> Morning Uninstall -> 3D Walk Home from Neighborhood Entry!) ----------
  const startEnding4Branch = () => {
    phase = 'E4_CHOICE';
    titleEl.textContent = bab5Ending4Data.title;
    showChoiceDialog(
      'Iko',
      '...',
      bab5Ending4Data.choiceE4_1.map((ch) => ({
        label: ch.label,
        onPick: () => {
          const s2 = loadStory();
          applyFlagEffects(s2.flags, ch.effects, 5);
          saveStory(s2, { silent: true });
          const replyItems = [
            ...ch.replies.map((t) => ({ speaker: 'Ren', text: t })),
            ...bab5Ending4Data.sleepFirstLines,
          ];
          runAutoDialog(replyItems, () => {
            // Ren unlocks & opens Kamar Ren door so player walks to Kamar Tamu to sleep first!
            phase = 'E4_GO_SLEEP';
            activeWorld = 'ren_house';
            renHouse.setRenDoorOpen(true);
            renHouse.setGuestDoorOpen(false, true);
            dialogLocked = false;
            modalOpen = false;
            walkEnabled = true;
            setObjective(bab5Ending4Data.sleepObjective);
            updateLockUI();
          });
        },
      })),
    );
  };

  const triggerEnding4MorningAfterSleep = () => {
    phase = 'E4_MORNING';
    walkEnabled = false;
    dialogLocked = true;
    document.exitPointerLock?.();
    setObjective('');
    updateLockUI();

    stageTagEl.textContent = bab5Ending4Data.saturdayMorning.timeTag;
    stageTitleEl.textContent = bab5Ending4Data.title;
    stageTextEl.textContent = '';
    stageEl.hidden = false;
    recEl.innerHTML = `<i class="cam-dot"></i> REC • 08:10:03`;
    runAutoDialog(bab5Ending4Data.saturdayMorning.lines, () => {
      stageEl.hidden = true;
      openRenOsUninstallOverlay();
    });
  };

  const openRenOsUninstallOverlay = () => {
    phase = 'E4_UNINSTALL';
    modalOpen = true;
    walkEnabled = false;
    dialogLocked = true;
    setObjective('');
    updateLockUI();
    progWrapEl.hidden = true;
    delBtnEl.disabled = false;
    delBtnEl.hidden = false;
    renOsEl.hidden = false;

    const icCam = body.querySelector('[data-rh-ic-cam]');
    const icChat = body.querySelector('[data-rh-ic-chat]');
    const icFold = body.querySelector('[data-rh-ic-fold]');
    [icCam, icChat, icFold].forEach((el) => el?.classList.remove('removed'));

    delBtnEl.onclick = () => {
      playClick();
      delBtnEl.disabled = true;
      delBtnEl.hidden = true;
      progWrapEl.hidden = false;
      const steps = bab5Ending4Data.renOsUninstall.progressSteps;
      let idx = 0;
      const tick = () => {
        if (destroyed) return;
        const pct = Math.round(((idx + 1) / steps.length) * 100);
        progFillEl.style.width = `${pct}%`;
        progTxtEl.textContent = steps[idx] || '';
        playUninstallBeepSfx(idx >= steps.length - 1);
        if (idx === 1) icCam?.classList.add('removed');
        if (idx === 2) icChat?.classList.add('removed');
        if (idx === 3) icFold?.classList.add('removed');
        idx += 1;
        if (idx < steps.length) {
          safeTimeout(tick, 1000);
        } else {
          safeTimeout(() => {
            renOsEl.hidden = true;
            modalOpen = false;
            startEnding4WalkHome();
          }, 850);
        }
      };
      tick();
    };
  };

  const startEnding4WalkHome = () => {
    phase = 'E4_WALK_HOME';
    // REAL 3D Daytime Walk Home with Ren starting from Neighborhood Entry (16, -12.8) -> Warung Bu Sari -> Iko's Front Gate (-9.4, -51.8)!
    startGuidedNeighborhoodWalk({
      nighttime: false,
      timeTag: '09.15',
      camTag: bab5Ending4Data.walkHomeGate.timeTag,
      durationSec: 18,
      curvePoints: [
        [16.0, -13.0],
        [16.0, -25.0],
        [16.0, -38.0],
        [4.0, -38.0],
        [-8.0, -38.0],
        [-8.0, -45.5],
        [-8.6, -51.6],
      ],
      lookAtEndTarget: [-11.8, -51.8],
      lines: bab5Ending4Data.walkHomeGate.walkLines,
      onArrive: () => {
        // Aim straight at Ren in front of Iko's gate and let player freely pan/move the camera while talking!
        if (extRen) {
          yaw = Math.atan2(-(extRen.position.x - camera.position.x), -(extRen.position.z - camera.position.z));
          pitch = -0.02;
        }
        runAutoDialog(
          bab5Ending4Data.walkHomeGate.gateLines,
          () => {
            document.exitPointerLock?.();
            stageTagEl.textContent = 'REN_OS';
            stageTitleEl.textContent = '';
            stageTextEl.textContent = '';
            stageEl.hidden = false;
            const [line1, line2] = bab5Ending4Data.finalBlackLines;
            safeTimeout(() => {
              stageTextEl.textContent = line1;
              playUninstallBeepSfx(false);
            }, 450);
            safeTimeout(() => {
              stageTextEl.textContent = `${line1}\n${line2}`;
              playUninstallBeepSfx(true);
            }, 1750);
            safeTimeout(() => {
              showEndingCard(4, bab5Ending4Data.endingCard);
            }, 3500);
          },
          { allowLook: true },
        );
      },
    });
  };

  // ---------- ENDING 3: "Kunci" (Bakso -> Sore -> Midnight Choke Visual -> Playable Wake-Up & Locked Door Dialogue!) ----------
  const startEnding3Branch = () => {
    phase = 'E3_ANGRY';
    titleEl.textContent = bab5Ending3Data.title;
    runAutoDialog(bab5Ending3Data.afterAngryLines, () => {
      stageTagEl.textContent = bab5Ending3Data.saturdayMorning.timeTag;
      stageTitleEl.textContent = bab5Ending3Data.title;
      stageTextEl.textContent = '';
      stageEl.hidden = false;
      recEl.innerHTML = `<i class="cam-dot"></i> REC • 09:15:03`;
      runAutoDialog(bab5Ending3Data.saturdayMorning.lines, () => {
        stageEl.hidden = true;
        startEnding3BaksoScene();
      });
    });
  };

  const startEnding3BaksoScene = () => {
    clearExtScene();
    activeWorld = 'ext';
    extScene = new THREE.Scene();
    const bakso = buildWarungBakso3D(extScene, { daytime: true });
    extRen = createRenHumanoid({ scale: 0.95 });
    extRen.position.set(1.15, 0.02, -2.18);
    extRen.rotation.y = 0;
    setHumanoidPose(extRen, 'sit');
    extScene.add(extRen);
    extUpdate = (nowSec) => bakso.updateSteam(nowSec);

    camera.position.set(1.15, 1.24, -0.72);
    yaw = 0.06;
    pitch = -0.05;
    recEl.innerHTML = `<i class="cam-dot"></i> REC • 11:40:03`;
    tagEl.textContent = bab5Ending3Data.warungBakso.camTag;

    runAutoDialog(bab5Ending3Data.warungBakso.lines, () => {
      clearExtScene();
      startEnding3SaturdayEvening();
    });
  };

  const startEnding3SaturdayEvening = () => {
    activeWorld = 'ren_house';
    phase = 'E3_EVENING';
    recEl.innerHTML = `<i class="cam-dot"></i> REC • 18:20:03`;
    tagEl.textContent = bab5Ending3Data.saturdayEvening.timeTag;
    renScene.background.setHex(0x161420);
    renAmbient.intensity = 0.72;
    renHouse.livingLight.intensity = 1.1;
    renHouse.guestLight.intensity = 0.95;
    renHouse.setRenDoorOpen(false);
    renHouse.setGuestDoorOpen(false, true);
    setHumanoidPose(renNpc, 'stand');
    renNpc.position.set(-2.0, 0.02, -1.5);
    renNpc.rotation.y = -Math.PI / 2;
    renNpc.visible = true;

    camera.position.set(0.8, EYE_Y, 2.2);
    yaw = 0.6;
    pitch = -0.04;

    runAutoDialog(bab5Ending3Data.saturdayEvening.introLines, () => {
      dialogLocked = false;
      modalOpen = false;
      walkEnabled = true;
      setObjective(bab5Ending3Data.saturdayEvening.objective);
      updateLockUI();
    });
  };

  const startEnding3MidnightChoke = () => {
    phase = 'E3_MIDNIGHT';
    walkEnabled = false;
    dialogLocked = true;
    document.exitPointerLock?.();
    setObjective('');
    updateLockUI();

    // Dim guest room view lying on bed looking toward Kamar Tamu door
    recEl.innerHTML = `<i class="cam-dot"></i> REC • ${esc(bab5Ending3Data.midnight.timeTag.replace('.', ':'))}:03`;
    tagEl.textContent = `CAM_01 • ${bab5Ending3Data.midnight.timeTag}`;
    renAmbient.intensity = 0.16;
    renHouse.roomLights.forEach((l) => { l.intensity = 0; });
    renHouse.guestLight.intensity = 0.34;
    renHouse.livingLight.intensity = 0.25;
    renHouse.setGuestDoorOpen(false, true);

    camera.position.set(2.55, 0.92, -2.05);
    yaw = Math.PI - 0.32;
    pitch = 0.06;

    // Position Ren just outside Kamar Tamu door, then creak it open and walk straight to Iko's bed!
    setHumanoidPose(renNpc, 'stand');
    renNpc.position.set(1.88, 0.02, 0.45);
    renNpc.rotation.y = Math.PI;
    renNpc.visible = true;

    e3MidAnim = {
      stage: 'DOOR_OPEN',
      t: 0,
      stepAccum: 0,
    };

    playDoorCreakSfx();
    renHouse.setGuestDoorOpen(true, false);

    runAutoDialog(
      [
        { speaker: 'Iko', text: bab5Ending3Data.midnight.stepNote, ms: 2100 },
        ...bab5Ending3Data.midnight.lines,
      ],
      () => {
        // Trigger low-poly hands reaching over bed toward camera/neck + tremble + narrowing blackout + breath SFX!
        if (e3MidAnim) {
          e3MidAnim.stage = 'CHOKE';
          e3MidAnim.t = 0;
        }
        narrowEl.classList.add('closing');
        playBreathSfx();
        safeTimeout(() => {
          narrowEl.classList.add('black');
          safeTimeout(() => startEnding3PlayableWakeup(), 1650);
        }, 1650);
      },
    );
  };

  const startEnding3PlayableWakeup = () => {
    phase = 'E3_LOCKED_WAKEUP';
    e3MidAnim = null;
    narrowEl.classList.remove('closing', 'black');
    // Reset Ren rig poses cleanly
    setHumanoidPose(renNpc, 'stand');
    if (renNpc.userData.rig) {
      renNpc.userData.rig.torsoGroup.rotation.x = 0;
      renNpc.userData.rig.leftArm.rotation.set(0, 0, 0);
      renNpc.userData.rig.rightArm.rotation.set(0, 0, 0);
      if (renNpc.userData.rig.leftArm.userData.forearm) renNpc.userData.rig.leftArm.userData.forearm.rotation.x = 0;
      if (renNpc.userData.rig.rightArm.userData.forearm) renNpc.userData.rig.rightArm.userData.forearm.rotation.x = 0;
    }
    renNpc.visible = false;

    renAmbient.intensity = 0.65;
    renHouse.renRoomLight.intensity = 0.8;
    renHouse.monitorGlow.intensity = 0.7;
    renHouse.setRenDoorOpen(false);
    renHouse.boardedPlanksGroup.visible = true;
    renHouse.floorPhoneGroup.visible = true;

    // Player wakes up inside Kamar Ren with full WASD + Mouse control (clear of desk & bed colliders!)
    camera.position.set(-1.85, EYE_Y, -5.1);
    yaw = Math.PI - 0.12;
    pitch = -0.04;
    recEl.innerHTML = `<i class="cam-dot"></i> REC • 07:45:03`;
    tagEl.textContent = bab5Ending3Data.lockedFinal.timeTag;

    runAutoDialog(bab5Ending3Data.lockedFinal.wakeLines, () => {
      dialogLocked = false;
      modalOpen = false;
      walkEnabled = true;
      setObjective(bab5Ending3Data.lockedFinal.objective);
      updateLockUI();
    });
  };

  // ---------- PILIHAN 9 & OPTIONAL KONFRONTASI CATATAN IKO (Bagian 9.4) ----------
  const openChoice9 = () => {
    confrontEl.hidden = true;
    modalOpen = false;
    showChoiceDialog(bab5RenHouseData.speakerRen, bab5RenHouseData.choice9.prompt, [
      {
        label: bab5RenHouseData.choice9.btnAngry,
        cls: 'danger',
        onPick: () => startEnding3Branch(),
      },
      {
        label: bab5RenHouseData.choice9.btnForgive,
        onPick: () => startEnding4Branch(),
      },
    ]);
  };

  const openConfrontationModal = () => {
    modalOpen = true;
    walkEnabled = false;
    dialogLocked = true;
    document.exitPointerLock?.();
    setObjective(bab5RenHouseData.objectives.CONFRONT_OR_CHOOSE);
    updateLockUI();

    const sNow = loadStory();
    const collected = Array.isArray(sNow.flags?.evidence) ? sNow.flags.evidence : [];
    const ui = bab5RenHouseData.confrontationUi;

    const renderList = () => {
      if (!collected.length) {
        cListEl.innerHTML = `<div class="b5-confront-empty">${esc(ui.emptyNote)}</div>`;
        return;
      }
      cListEl.innerHTML = collected
        .map((evId) => {
          const entry = EVIDENCE_ENTRIES[evId];
          if (!entry) return '';
          const done = answeredEvidence.has(evId);
          return `
            <button type="button" class="b5-confront-item${done ? ' answered' : ''}" data-ev="${esc(evId)}">
              <span class="b5-confront-txt">${esc(entry.text)}</span>
              ${done ? `<span class="b5-confront-badge">${esc(ui.answeredBadge)}</span>` : ''}
            </button>`;
        })
        .join('');
      cListEl.querySelectorAll('[data-ev]').forEach((btn) => {
        btn.onclick = () => {
          playClick();
          const evId = btn.dataset.ev;
          answeredEvidence.add(evId);
          const lines = ui.answersByEvidence[evId] || ui.defaultAnswer;
          cReplyEl.innerHTML = `<strong>Ren:</strong> ${lines.map((l) => esc(l)).join('<br>')}`;
          cReplyEl.hidden = false;
          renderList();
        };
      });
    };

    cReplyEl.hidden = true;
    renderList();
    confrontEl.hidden = false;
    body.querySelector('[data-rh-cproceed]').onclick = () => {
      playClick();
      openChoice9();
    };
  };

  const triggerRenConfession = () => {
    if (confessionStarted || destroyed) return;
    confessionStarted = true;
    phase = 'CONFESSION';
    walkEnabled = false;
    setObjective('');
    // Gently face Ren at the start of confession while letting the player freely rotate camera with mouse!
    yaw = Math.atan2(-(renNpc.position.x - camera.position.x), -(renNpc.position.z - camera.position.z));
    pitch = -0.02;
    runAutoDialog(
      bab5RenHouseData.confessionLines,
      () => {
        document.exitPointerLock?.();
        openConfrontationModal();
      },
      { allowLook: true },
    );
  };

  // ---------- ENTER KAMAR REN (Bagian 9.3) ----------
  const enterKamarRen = () => {
    if (phase === 'KAMAR_REN' || phase === 'CONFESSION') return;
    phase = 'KAMAR_REN';
    walkEnabled = false;
    dialogLocked = true;
    document.exitPointerLock?.();
    renHouse.setRenDoorOpen(false);
    playLockClickSfx(1);

    camera.position.set(-1.85, EYE_Y, -3.95);
    yaw = 0.05;
    pitch = -0.04;
    renNpc.position.set(-1.75, 0.02, -5.85);
    renNpc.rotation.y = 0;
    setHumanoidPose(renNpc, 'stand');
    tagEl.textContent = 'CAM_01 • KAMAR REN';

    runAutoDialog(
      [
        { speaker: 'Sistem', text: bab5RenHouseData.doorLockedSubtleNote, ms: 2000 },
        ...bab5RenHouseData.kamarRenEnterLines,
      ],
      () => {
        dialogLocked = false;
        walkEnabled = true;
        roomTimerSec = 0;
        setObjective(bab5RenHouseData.objectives.INSPECT_REN_ROOM);
        updateLockUI();
      },
    );
  };

  // ---------- ENTER 3D RUMAH REN LIVING ROOM ----------
  const beginRumahRenLiving = () => {
    clearExtScene();
    activeWorld = 'ren_house';
    phase = 'EXPLORE_LIVING';
    recEl.innerHTML = `<i class="cam-dot"></i> REC • 22:35:03`;
    tagEl.textContent = bab5RenHouseData.camTag;
    camera.position.set(0.2, EYE_Y, 3.35);
    yaw = 0.1;
    pitch = -0.04;
    renHouse.setRenDoorOpen(false);
    renHouse.setGuestDoorOpen(false, true);
    renNpc.position.set(-0.45, 0.02, -2.05);
    renNpc.rotation.y = 0;
    setHumanoidPose(renNpc, 'stand');

    runAutoDialog(bab5RenHouseData.arrivalLines, () => {
      dialogLocked = false;
      walkEnabled = true;
      setObjective(bab5RenHouseData.objectives.EXPLORE_LIVING);
      updateLockUI();
      safeTimeout(() => {
        if (phase === 'EXPLORE_LIVING' && !calledToRoom) {
          calledToRoom = true;
          showToastLine(bab5RenHouseData.callToRoomLines[0].text, 'Ren', 4000);
          setObjective(bab5RenHouseData.objectives.ENTER_REN_ROOM);
        }
      }, 14000);
    });
  };

  // ---------- INITIAL FLOW DISPATCH ----------
  if (startMode === 'ending3') {
    camera.position.set(-1.35, EYE_Y, -3.95);
    yaw = 0.25;
    renNpc.position.set(-1.15, 0.02, -5.65);
    startEnding3Branch();
  } else if (startMode === 'ending4') {
    camera.position.set(-1.35, EYE_Y, -3.95);
    yaw = 0.25;
    renNpc.position.set(-1.15, 0.02, -5.65);
    startEnding4Branch();
  } else {
    // Full Band B flow: "boleh" (1s pause) -> REAL 3D Night Walk from Iko's house out of neighborhood & left along school road to Ren's house!
    camera.position.set(0.2, EYE_Y, 3.35);
    stageTagEl.textContent = bab5IntroData.timeLabel;
    stageTitleEl.textContent = bab5RenHouseData.title;
    stageTextEl.textContent = '';
    stageEl.hidden = false;
    runAutoDialog(bab5RenHouseData.introDialog, () => {
      stageEl.hidden = true;
      phase = 'WALK_TO_REN';
      const chats = bab5RenHouseData.walkOverlay.casualChats;
      const pickedChat = chats[Math.floor(Math.random() * chats.length)] || bab5RenHouseData.walkOverlay.lines;
      startGuidedNeighborhoodWalk({
        nighttime: true,
        timeTag: bab5RenHouseData.walkOverlay.timeLabel,
        camTag: bab5RenHouseData.walkOverlay.camTag,
        durationSec: 22,
        curvePoints: [
          [-8.6, -51.6],
          [-8.0, -45.0],
          [-8.0, -38.0],
          [4.0, -38.0],
          [16.0, -38.0],
          [16.0, -25.0],
          [16.0, -12.4],
          [9.2, -12.2],
          [2.4, -13.6],
        ],
        lookAtEndTarget: [2.8, -16.6], // Faces Ren's House exterior!
        lines: pickedChat,
        onArrive: () => {
          // Smooth cinematic fade + door open transition before entering Rumah Ren interior!
          narrowEl.classList.add('black');
          playDoorCreakSfx();
          safeTimeout(() => playFootstep(false), 450);
          safeTimeout(() => {
            stageTagEl.textContent = bab5RenHouseData.arrivalTransition.timeTag;
            stageTitleEl.textContent = bab5RenHouseData.arrivalTransition.title;
            stageTextEl.textContent = bab5RenHouseData.arrivalTransition.text;
            stageEl.hidden = false;
            narrowEl.classList.remove('black');
          }, 700);
          safeTimeout(() => {
            stageEl.hidden = true;
            beginRumahRenLiving();
          }, 2600);
        },
      });
    });
  }

  // ---------- POINTER LOCK, WASD & INTERACTIONS ----------
  const keys = new Set();
  const lookFilter = createMouseLookFilter();
  const requestLock = () => {
    const canLookNow =
      !modalOpen &&
      ((activeWorld === 'ren_house' && walkEnabled && !dialogLocked) || freeLookDuringDialog);
    if (destroyed || !canLookNow) return;
    requestSafePointerLock(canvas);
  };
  lockOverlay.addEventListener('click', () => {
    playClick();
    requestLock();
  });
  canvas.addEventListener('click', () => {
    if (!isLocked) requestLock();
  });

  // Fallback drag-look when unlocked during confession so camera ALWAYS moves smoothly!
  let draggingLook = false;
  let lastDragX = 0;
  let lastDragY = 0;
  const onPointerDown = (e) => {
    if (freeLookDuringDialog && !isLocked && !modalOpen) {
      draggingLook = true;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
    }
  };
  const onPointerUp = () => { draggingLook = false; };
  const onPointerMove = (e) => {
    if (!draggingLook || isLocked || destroyed || !freeLookDuringDialog || modalOpen) return;
    const dx = e.clientX - lastDragX;
    const dy = e.clientY - lastDragY;
    lastDragX = e.clientX;
    lastDragY = e.clientY;
    yaw -= dx * 0.004;
    pitch = Math.max(-1.2, Math.min(1.15, pitch - dy * 0.0035));
  };
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointermove', onPointerMove);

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
    const canLook =
      !modalOpen &&
      ((activeWorld === 'ren_house' && walkEnabled && !dialogLocked) || freeLookDuringDialog);
    if (!isLocked || destroyed || !canLook) return;
    const delta = lookFilter.filter(e);
    if (!delta) return;
    yaw -= delta.dx * 0.0022;
    pitch = Math.max(-1.2, Math.min(1.15, pitch - delta.dy * 0.002));
  };
  document.addEventListener('mousemove', onMouseMove);

  const handleInteract = () => {
    if (!activeTargetId || !walkEnabled || dialogLocked || modalOpen) return;
    playClick();

    // Openable/closable Kamar Tamu door works in every Rumah Ren walkable phase!
    if (
      activeTargetId === 'ren_pintu_tamu' &&
      (phase === 'EXPLORE_LIVING' || phase === 'E3_EVENING' || phase === 'E4_GO_SLEEP')
    ) {
      const nextOpen = !renHouse.guestDoorState.open;
      renHouse.setGuestDoorOpen(nextOpen, false);
      playDoorCreakSfx();
      return;
    }

    if (phase === 'EXPLORE_LIVING') {
      if (activeTargetId === 'ren_pintu_kamar') {
        enterKamarRen();
        return;
      }
      const objInfo = bab5RenHouseData.livingObjects[activeTargetId];
      if (objInfo?.line) {
        livingInspected += 1;
        showToastLine(objInfo.line, 'Iko');
        if (livingInspected >= 1 && !calledToRoom) {
          calledToRoom = true;
          safeTimeout(() => {
            if (phase === 'EXPLORE_LIVING') {
              showToastLine(bab5RenHouseData.callToRoomLines[0].text, 'Ren', 4000);
              setObjective(bab5RenHouseData.objectives.ENTER_REN_ROOM);
            }
          }, 2400);
        }
      }
      return;
    }

    if (phase === 'KAMAR_REN') {
      const targetKey = activeTargetId === 'ren_pintu_kamar' ? 'ren_pintu_terkunci' : activeTargetId;
      const roomObj = bab5RenHouseData.roomObjects[targetKey];
      if (roomObj) {
        roomInspected.add(targetKey);
        runAutoDialog(
          [
            { speaker: 'Iko', text: roomObj.ikoLine },
            { speaker: 'Ren', text: roomObj.renLine },
          ],
          () => {
            if (roomInspected.size >= 3) {
              triggerRenConfession();
            } else {
              dialogLocked = false;
              walkEnabled = true;
              updateLockUI();
            }
          },
          { allowLook: true },
        );
      }
      return;
    }

    if (phase === 'E3_EVENING') {
      const clues = bab5Ending3Data.saturdayEvening.clues;
      if (activeTargetId === 'ren_kamar_tamu') {
        startEnding3MidnightChoke();
        return;
      }
      if (clues[activeTargetId]?.line) {
        showToastLine(clues[activeTargetId].line, 'Iko');
      }
      return;
    }

    if (phase === 'E3_LOCKED_WAKEUP') {
      if (activeTargetId === 'ren_pintu_kamar') {
        playLockClickSfx(1);
        safeTimeout(() => playLockClickSfx(2), 160);
        walkEnabled = false;
        setObjective('');
        runAutoDialog(bab5Ending3Data.lockedFinal.doorLockedDialogue, () => {
          showEndingCard(3, bab5Ending3Data.endingCard);
        });
        return;
      }
      if (activeTargetId === 'e3_jendela_papan') {
        showToastLine(bab5Ending3Data.lockedFinal.windowLine, 'Iko');
        return;
      }
      if (activeTargetId === 'e3_hp_lantai') {
        runAutoDialog(bab5Ending3Data.lockedFinal.phoneLines, () => {
          dialogLocked = false;
          walkEnabled = true;
          updateLockUI();
        });
      }
      return;
    }

    if (phase === 'E4_GO_SLEEP') {
      if (activeTargetId === 'ren_kamar_tamu') {
        triggerEnding4MorningAfterSleep();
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
    for (let i = 0; i < renHouse.colliders.length; i++) {
      const c = renHouse.colliders[i];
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
  const allPick = [...renHouse.wallMeshes, ...renHouse.interactables];
  const isVis = (o) => {
    let cur = o;
    while (cur) {
      if (cur.visible === false) return false;
      cur = cur.parent;
    }
    return true;
  };

  const updateCrosshair = () => {
    if (activeWorld !== 'ren_house' || !walkEnabled || dialogLocked || modalOpen) {
      activeTargetId = null;
      crossEl.classList.remove('active');
      promptEl.hidden = true;
      return;
    }
    raycaster.setFromCamera(centerNdc, camera);
    raycaster.far = 2.4;
    const hit = raycaster.intersectObjects(allPick, false).find((h) => isVis(h.object));
    const id = hit?.object?.userData?.interactId || null;
    activeTargetId = id;
    let prompt = '';
    if (
      id === 'ren_pintu_tamu' &&
      (phase === 'EXPLORE_LIVING' || phase === 'E3_EVENING' || phase === 'E4_GO_SLEEP')
    ) {
      prompt = renHouse.guestDoorState.open
        ? bab5RenHouseData.livingObjects.ren_pintu_tamu_close
        : bab5RenHouseData.livingObjects.ren_pintu_tamu_open;
    } else if (phase === 'EXPLORE_LIVING') {
      prompt = bab5RenHouseData.livingObjects[id]?.prompt || '';
    } else if (phase === 'KAMAR_REN') {
      const key = id === 'ren_pintu_kamar' ? 'ren_pintu_terkunci' : id;
      prompt = bab5RenHouseData.roomObjects[key]?.prompt || '';
    } else if (phase === 'E3_EVENING') {
      const clues = bab5Ending3Data.saturdayEvening.clues;
      if (id === 'ren_kamar_tamu') prompt = clues.e3_tidur.prompt;
      else prompt = clues[id]?.prompt || '';
    } else if (phase === 'E3_LOCKED_WAKEUP') {
      const p = bab5Ending3Data.lockedFinal.prompts;
      if (id === 'ren_pintu_kamar') prompt = p.door;
      else if (id === 'e3_jendela_papan') prompt = p.window;
      else if (id === 'e3_hp_lantai') prompt = p.phone;
    } else if (phase === 'E4_GO_SLEEP') {
      if (id === 'ren_kamar_tamu') prompt = bab5Ending4Data.sleepPrompt;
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
      clearAllTimers();
      clearAutoAdvance();
      ro.disconnect();
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      document.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (document.pointerLockElement === canvas) document.exitPointerLock?.();
      renNpc.userData.disposeRenTextures?.();
      clearExtScene();
      renHouse.dispose?.();
      renderer.dispose();
      return;
    }
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;

    if (activeWorld === 'ren_house') {
      renHouse.updateDoors(dt);

      // Ending 3 Midnight: Ren walks through open guest door to bed & raises both arms toward Iko!
      if (phase === 'E3_MIDNIGHT' && e3MidAnim) {
        e3MidAnim.t += dt;
        const rig = renNpc.userData.rig;
        if (e3MidAnim.stage === 'DOOR_OPEN') {
          const p = Math.min(1, e3MidAnim.t / 3.4);
          renNpc.position.set(
            THREE.MathUtils.lerp(1.88, 1.84, p),
            0.02,
            THREE.MathUtils.lerp(0.45, -1.96, p),
          );
          if (p < 0.96) {
            renNpc.rotation.y = Math.PI;
            animateHumanoidWalk(renNpc, now * 0.0055, 0.55);
            e3MidAnim.stepAccum += dt;
            if (e3MidAnim.stepAccum >= 0.62) {
              e3MidAnim.stepAccum = 0;
              playFootstep(false);
            }
          } else {
            setHumanoidPose(renNpc, 'stand');
            renNpc.rotation.y = THREE.MathUtils.lerp(renNpc.rotation.y, Math.PI / 2, Math.min(1, dt * 4));
          }
          // Camera tracks Ren approaching the bed
          const toRenYaw = Math.atan2(-(renNpc.position.x - camera.position.x), -(renNpc.position.z - camera.position.z));
          let yDiff = toRenYaw - yaw;
          while (yDiff > Math.PI) yDiff -= Math.PI * 2;
          while (yDiff < -Math.PI) yDiff += Math.PI * 2;
          yaw += yDiff * Math.min(1, dt * 3.0);
        } else if (e3MidAnim.stage === 'CHOKE') {
          // Ren leans over bed and reaches both hands straight toward the camera/neck!
          renNpc.position.x = THREE.MathUtils.lerp(renNpc.position.x, 2.02, Math.min(1, dt * 3.2));
          renNpc.position.z = THREE.MathUtils.lerp(renNpc.position.z, -2.02, Math.min(1, dt * 3.2));
          renNpc.rotation.y = Math.PI / 2;
          if (rig) {
            rig.torsoGroup.rotation.x = THREE.MathUtils.lerp(rig.torsoGroup.rotation.x, 0.34, Math.min(1, dt * 5));
            rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, -1.48, Math.min(1, dt * 6));
            rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, -1.48, Math.min(1, dt * 6));
            rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, 0.22, Math.min(1, dt * 6));
            rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, -0.22, Math.min(1, dt * 6));
            if (rig.leftArm.userData.forearm) {
              rig.leftArm.userData.forearm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.userData.forearm.rotation.x, -0.28, Math.min(1, dt * 6));
            }
            if (rig.rightArm.userData.forearm) {
              rig.rightArm.userData.forearm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.userData.forearm.rotation.x, -0.28, Math.min(1, dt * 6));
            }
          }
          const toRenYaw = Math.atan2(-(renNpc.position.x - camera.position.x), -(renNpc.position.z - camera.position.z));
          yaw = toRenYaw + (Math.random() - 0.5) * 0.045;
          pitch = 0.24 + (Math.random() - 0.5) * 0.035;
        }
      } else if (renNpc.visible && renNpc.userData.rig?.headGroup) {
        // Ren's head subtly tracks Iko
        const dx = camera.position.x - renNpc.position.x;
        const dz = camera.position.z - renNpc.position.z;
        const worldToPlayer = Math.atan2(dx, dz);
        let rel = worldToPlayer - renNpc.rotation.y;
        while (rel > Math.PI) rel -= Math.PI * 2;
        while (rel < -Math.PI) rel += Math.PI * 2;
        const clamped = Math.max(-1.15, Math.min(1.15, rel));
        renNpc.userData.rig.headGroup.rotation.y = THREE.MathUtils.lerp(
          renNpc.userData.rig.headGroup.rotation.y,
          clamped,
          Math.min(1, dt * 4.5),
        );
      }

      // 40s timer fallback in Kamar Ren
      if (phase === 'KAMAR_REN' && walkEnabled && !dialogLocked && !confessionStarted) {
        roomTimerSec += dt;
        if (roomTimerSec >= 40) {
          triggerRenConfession();
        }
      }

      const paused = !isLocked || !walkEnabled || dialogLocked || modalOpen;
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
      }

      let ringPos = null;
      if (walkEnabled && !dialogLocked && !modalOpen) {
        if (phase === 'EXPLORE_LIVING' && calledToRoom) ringPos = [-0.46, 1.28, -2.86];
        else if (phase === 'E3_EVENING' || phase === 'E4_GO_SLEEP') ringPos = [2.55, 0.92, -1.9];
        else if (phase === 'E3_LOCKED_WAKEUP') ringPos = [-0.46, 1.25, -3.14];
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
      renderer.render(renScene, camera);
    } else if (extScene) {
      extUpdate?.(now * 0.001, dt);
      camera.rotation.y = yaw;
      camera.rotation.x = pitch;
      renderer.render(extScene, camera);
    }
  };
  requestAnimationFrame(animate);
}
