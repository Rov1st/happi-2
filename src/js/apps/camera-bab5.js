import * as THREE from 'three';
import {
  bab5IntroData,
  computeEndingBand,
  endings,
} from '../../data/bab5-scenes.js';
import { bab4ArchiveData } from '../../data/bab4-scenes.js';
import { loadStory, saveStory, applyFlagEffects } from '../story.js';
import { triggerAutoSave } from '../save-system.js';
import { playClick, playMcbFlipSfx, playFootstep } from '../sound.js';
import { openCatatanIkoModal } from './catatan-iko.js';
import { openArsipRekamanModal } from './arsip-rekaman.js';
import { createRenHumanoid, animateHumanoidWalk, setHumanoidPose } from './humanoid.js';
import { buildIkoHouse3D } from './iko-house-3d.js';
import { renderBab5Ending12Scene } from './bab5-ending12-house.js';
import { renderBab5RenHouseScene } from './bab5-ren-house.js';
import { renderBab5ChaseScene } from './bab5-chase.js';
import { openEndingGallery } from './ending-gallery.js';

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/**
 * Bab 5: "Pilihan" — Pembuka 3D di rumah Iko (layout 100% identik Bab 4!)
 * - Ren melangkah masuk dari pintu depan ke ruang tengah rumah Iko
 * - Dialog berjalan otomatis (tanpa tombol "Lanjut") & tekan E / klik untuk langsung lanjut tanpa delay
 * - Perhitungan ulang Band A/B/C tepat sebelum menu pilihan di Camera.exe (Bagian 4 & 5)
 */
export function renderBab5Scene(body, rerender) {
  let destroyed = false;
  let story = loadStory();

  // Route Tahap 3: Ending 1 ("Dijaga") & Ending 2 ("Tamu di Sofa") directly to 3D interactive house engine!
  if (story.phase === 'ENDING_1_NGOBROL' || story.phase === 'ENDING_1_TUGAS') {
    renderBab5Ending12Scene(body, rerender, 'ending1', { fromEntry: false });
    return;
  }
  if (story.phase === 'ENDING_2_SOFA') {
    renderBab5Ending12Scene(body, rerender, 'ending2', { fromEntry: false });
    return;
  }
  // Route Tahap 4 (Band B): Rumah Ren + Kamar Ren + Pengakuan + Ending 3 ("Kunci") & Ending 4 ("Maaf")!
  if (story.phase === 'ENDING_3_4_RUMAH_REN') {
    renderBab5RenHouseScene(body, rerender, 'start');
    return;
  }
  if (story.phase === 'ENDING_3_KUNCI') {
    renderBab5RenHouseScene(body, rerender, 'ending3');
    return;
  }
  if (story.phase === 'ENDING_4_MAAF') {
    renderBab5RenHouseScene(body, rerender, 'ending4');
    return;
  }
  // Route Tahap 5 (Band C): "Ren, pergi." -> Chase -> Ending 5 ("Gerobak/Ruko Bakso") & Ending 6 ("Tawanan Sukarela" Secret)!
  if (story.phase === 'ENDING_5_6_PERGI') {
    renderBab5ChaseScene(body, rerender, 'send_away');
    return;
  }
  if (story.phase === 'CHASE_RUMAH' || story.phase === 'CHASE_LUAR' || story.phase === 'ENDING_5_BAKSO') {
    renderBab5ChaseScene(body, rerender, 'chase');
    return;
  }
  if (story.phase === 'ENDING_6_TAWANAN') {
    renderBab5ChaseScene(body, rerender, 'secret');
    return;
  }

  body.innerHTML = `
    <div class="cam-wrap b5-wrap">
      <canvas class="cam-canvas"></canvas>
      <div class="cam-vignette b5-vignette"></div>

      <div class="cam-hud-top">
        <span class="cam-rec"><i class="cam-dot"></i> REC • ${esc(bab5IntroData.timeLabel.replace('.', ':'))}:03</span>
        <span class="cam-hint-drag">${esc(bab5IntroData.title)}</span>
        <button class="cam-arsip-btn" type="button" data-b5-gallery title="Galeri Ending">🏆 Galeri</button>
        <button class="cam-arsip-btn" type="button" data-b5-arsip title="${esc(bab4ArchiveData.title)}">📼 ${esc(bab4ArchiveData.buttonLabel)}</button>
        <button class="cam-catatan-btn" type="button" title="Catatan Iko">📓</button>
      </div>
      <div class="cam-id-tag">${esc(bab5IntroData.camTag)}</div>

      <div class="b5-menu-overlay" data-b5-menu hidden>
        <div class="b5-menu-card">
          <div class="b5-menu-sys">${esc(bab5IntroData.menuSystemMsg)}</div>
          <div class="b5-menu-sub" data-b5-menusub></div>
          <div class="b5-menu-btns" data-b5-menubtns></div>
        </div>
      </div>

      <div class="b5-route-overlay" data-b5-route hidden>
        <div class="b5-route-card">
          <div class="b5-route-title" data-b5-routetitle></div>
          <div class="b5-route-desc" data-b5-routedesc></div>
          <div class="b5-route-note" data-b5-routenote hidden></div>
          <button type="button" class="b5-choice-btn" data-b5-back>${esc(bab5IntroData.backToMenuBtn)}</button>
        </div>
      </div>

      <div class="cam-vn b5-vn" data-b5-vn hidden>
        <div class="cam-vn-name" data-b5-vnname>${esc(bab5IntroData.speakerRen)}</div>
        <div class="cam-vn-text" data-b5-vntext></div>
        <div class="b5-vn-skip" data-b5-skip>${esc(bab5IntroData.skipHint)}</div>
      </div>
    </div>`;

  const wrap = body.querySelector('.cam-wrap');
  const canvas = body.querySelector('.cam-canvas');
  const menuEl = body.querySelector('[data-b5-menu]');
  const menuSubEl = body.querySelector('[data-b5-menusub]');
  const menuBtnsEl = body.querySelector('[data-b5-menubtns]');
  const routeEl = body.querySelector('[data-b5-route]');
  const routeTitleEl = body.querySelector('[data-b5-routetitle]');
  const routeDescEl = body.querySelector('[data-b5-routedesc]');
  const routeNoteEl = body.querySelector('[data-b5-routenote]');
  const vnBox = body.querySelector('[data-b5-vn]');
  const vnNameEl = body.querySelector('[data-b5-vnname]');
  const vnTextEl = body.querySelector('[data-b5-vntext]');

  body.querySelector('.cam-catatan-btn').onclick = () => openCatatanIkoModal(wrap);
  body.querySelector('[data-b5-arsip]').onclick = () => openArsipRekamanModal(wrap);
  body.querySelector('[data-b5-gallery]').onclick = () => openEndingGallery();

  // ---------- Three.js Canonical Iko House (100% identical to Bab 4!) ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0e1c);
  scene.fog = new THREE.FogExp2(0x0b0e1c, 0.02);

  const camera = new THREE.PerspectiveCamera(60, 16 / 10, 0.1, 150);
  // Iko stands inside Ruang Keluarga looking East toward the front doorway & Ren entering!
  camera.position.set(4.18, 1.54, 2.35);
  camera.rotation.order = 'YXZ';
  const baseYaw = -Math.PI / 2 + 0.06;
  const basePitch = -0.02;
  let lookOffsetX = 0;
  let lookOffsetY = 0;

  const needsAutoMcb = !story.flags?.mcbRestored && story.phase === 'REN_DI_AMBANG_PINTU';
  const ambient = new THREE.AmbientLight(0xb8b2d4, needsAutoMcb ? 0.06 : 0.85);
  scene.add(ambient);

  const house = buildIkoHouse3D(scene, { openInteriorDoors: true, openFrontDoor: true });
  if (needsAutoMcb) {
    house.roomLights.forEach((l) => { l.intensity = 0; });
  }

  // 3D Ren enters through the front doorway into Iko's living room!
  const renMesh = createRenHumanoid({ scale: 0.95 });
  scene.add(renMesh);

  const renStartPos = new THREE.Vector3(7.42, 0.02, 1.98);
  const renInsidePos = new THREE.Vector3(5.28, 0.02, 2.22);
  let renWalkProg = story.phase === 'REN_DI_AMBANG_PINTU' ? 0 : 1;
  let renWalkingIn = story.phase === 'REN_DI_AMBANG_PINTU';
  let renStepAccum = 0;
  renMesh.position.copy(renWalkingIn ? renStartPos : renInsidePos);
  renMesh.rotation.y = -Math.PI / 2;
  house.frontDoorPivot.rotation.y = renWalkingIn ? -Math.PI * 0.48 : 0;

  // ---------- Auto-Advancing Dialogue (NO "Lanjut" button — press E / click to skip delay!) ----------
  let activeAutoTimer = null;
  let advanceLineNow = null;

  const clearAutoAdvance = () => {
    clearTimeout(activeAutoTimer);
    activeAutoTimer = null;
    advanceLineNow = null;
  };

  const runAutoDialog = (items, onFinish) => {
    clearAutoAdvance();
    const step = (idx) => {
      if (destroyed || !wrap.isConnected) return;
      clearAutoAdvance();
      const it = items[idx];
      if (!it) {
        vnBox.hidden = true;
        onFinish();
        return;
      }
      vnNameEl.textContent = it.speaker;
      vnTextEl.textContent = it.text;
      vnBox.hidden = false;
      const next = () => step(idx + 1);
      advanceLineNow = next;
      const durMs = it.ms || Math.min(3000, Math.max(1900, 1100 + it.text.length * 38));
      activeAutoTimer = setTimeout(next, durMs);
    };
    step(0);
  };

  const onKeyDown = (e) => {
    if (destroyed || !wrap.isConnected) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if ((e.code === 'KeyE' || e.code === 'Space') && !e.repeat && advanceLineNow) {
      e.preventDefault();
      playClick();
      const fn = advanceLineNow;
      clearAutoAdvance();
      fn();
    }
  };
  window.addEventListener('keydown', onKeyDown);

  vnBox.addEventListener('click', (e) => {
    e.stopPropagation();
    if (advanceLineNow) {
      playClick();
      const fn = advanceLineNow;
      clearAutoAdvance();
      fn();
    }
  });

  // ---------- Route / Choice Menu ----------
  const openRouteScreen = (phaseId) => {
    const sNow = loadStory();
    story = sNow;
    clearAutoAdvance();
    vnBox.hidden = true;
    menuEl.hidden = true;
    const info = bab5IntroData.routeReadyTexts[phaseId];
    if (!info) {
      showChoiceMenu();
      return;
    }
    routeTitleEl.textContent = info.title;
    routeDescEl.textContent = info.desc;
    if (phaseId === 'ENDING_5_6_PERGI') {
      routeNoteEl.textContent = sNow.flags?.foundLaptopEasterEgg
        ? info.secretReadyNote
        : info.secretMissingNote;
      routeNoteEl.hidden = false;
    } else {
      routeNoteEl.hidden = true;
    }
    routeEl.hidden = false;
  };

  const showChoiceMenu = () => {
    // Bagian 16 QA: Band WAJIB dihitung ulang tepat sebelum menu di 5.1!
    clearAutoAdvance();
    const sNow = loadStory();
    const band = computeEndingBand(sNow.flags);
    sNow.phase = 'PILIHAN_UTAMA';
    sNow.flags.endingBand = band;
    saveStory(sNow, { silent: true });
    story = sNow;

    vnBox.hidden = true;
    routeEl.hidden = true;
    menuSubEl.textContent = bab5IntroData.menuSubtitleByBand[band] || '';
    menuBtnsEl.innerHTML = '';

    const opts = bab5IntroData.bandChoices[band] || bab5IntroData.bandChoices.B;
    opts.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'b5-choice-btn';
      btn.textContent = opt.label;
      btn.onclick = () => {
        playClick();
        // IMPORTANT: hide menu BEFORE saveStory so onStorySync never overwrites the new phase!
        menuEl.hidden = true;
        const sNext = loadStory();
        sNext.phase = opt.targetPhase;
        sNext.flags.endingBand = band;
        saveStory(sNext);
        triggerAutoSave(`Bab 5 • ${endings[opt.endingPreview]?.name || opt.targetPhase}`);
        if (opt.targetPhase === 'ENDING_1_NGOBROL' || opt.targetPhase === 'ENDING_2_SOFA') {
          destroyed = true;
          renderBab5Ending12Scene(
            body,
            rerender,
            opt.targetPhase === 'ENDING_1_NGOBROL' ? 'ending1' : 'ending2',
            { fromEntry: true },
          );
          return;
        }
        if (opt.targetPhase === 'ENDING_3_4_RUMAH_REN') {
          destroyed = true;
          renderBab5RenHouseScene(body, rerender, 'start');
          return;
        }
        if (opt.targetPhase === 'ENDING_5_6_PERGI') {
          destroyed = true;
          renderBab5ChaseScene(body, rerender, 'send_away');
          return;
        }
        openRouteScreen(opt.targetPhase);
      };
      menuBtnsEl.appendChild(btn);
    });

    menuEl.hidden = false;
  };

  body.querySelector('[data-b5-back]').onclick = () => {
    playClick();
    showChoiceMenu();
  };

  const playOpeningSequence = () => {
    menuEl.hidden = true;
    routeEl.hidden = true;

    const lines = [
      ...bab5IntroData.askEnterLines.map((t) => ({ speaker: bab5IntroData.speakerRen, text: t })),
      ...bab5IntroData.openingLines.map((l) => ({ speaker: bab5IntroData.speakerRen, text: `"${l}"` })),
    ];

    if (needsAutoMcb) {
      setTimeout(() => {
        if (destroyed || !wrap.isConnected) return;
        playMcbFlipSfx();
        ambient.intensity = 0.85;
        house.roomLights.forEach((l) => { l.intensity = l.userData.baseIntensity; });
        const sMcb = loadStory();
        sMcb.flags.mcbRestored = true;
        applyFlagEffects(sMcb.flags, { slip: 1 }, 5);
        saveStory(sMcb, { silent: true });
        story = sMcb;
        runAutoDialog(
          [
            { speaker: bab5IntroData.speakerRen, text: `"${bab5IntroData.mcbAutoSlipLine}"` },
            { speaker: bab5IntroData.speakerIko, text: bab5IntroData.mcbAutoIkoNote },
            ...lines,
          ],
          showChoiceMenu,
        );
      }, 650);
    } else {
      runAutoDialog(lines, showChoiceMenu);
    }
  };

  // Dispatch initial phase cleanly
  if (story.phase === 'PILIHAN_UTAMA') {
    showChoiceMenu();
  } else if (bab5IntroData.routeReadyTexts[story.phase]) {
    openRouteScreen(story.phase);
  } else {
    playOpeningSequence();
  }

  // Re-sync ONLY if Debug HUD changes forcedBand while STILL on PILIHAN_UTAMA!
  const onStorySync = () => {
    if (destroyed || !wrap.isConnected || !body.isConnected) {
      window.removeEventListener('happios:story-updated', onStorySync);
      window.removeEventListener('happios:state-loaded', onStorySync);
      return;
    }
    const sCur = loadStory();
    if (sCur.chapter !== 5) {
      destroyed = true;
      rerender?.();
      return;
    }
    if (!menuEl.hidden && sCur.phase === 'PILIHAN_UTAMA') {
      showChoiceMenu();
    }
  };
  window.addEventListener('happios:story-updated', onStorySync);
  window.addEventListener('happios:state-loaded', onStorySync);

  // Subtle mouse parallax
  const onMove = (e) => {
    const r = wrap.getBoundingClientRect();
    if (!r.width || !r.height) return;
    lookOffsetX = ((e.clientX - r.left) / r.width - 0.5) * -0.14;
    lookOffsetY = ((e.clientY - r.top) / r.height - 0.5) * -0.07;
  };
  wrap.addEventListener('pointermove', onMove);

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
  const animate = (now) => {
    if (destroyed || !wrap.isConnected || !body.isConnected) {
      destroyed = true;
      clearAutoAdvance();
      ro.disconnect();
      wrap.removeEventListener('pointermove', onMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('happios:story-updated', onStorySync);
      window.removeEventListener('happios:state-loaded', onStorySync);
      renMesh.userData.disposeRenTextures?.();
      house.dispose?.();
      renderer.dispose();
      return;
    }
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;

    // Animate Ren physically walking inside through the front door into Iko's living room!
    if (renWalkingIn) {
      renWalkProg = Math.min(1, renWalkProg + dt * 0.42);
      renMesh.position.lerpVectors(renStartPos, renInsidePos, renWalkProg);
      animateHumanoidWalk(renMesh, renWalkProg * Math.PI * 6, 0.72);
      renStepAccum += dt;
      if (renStepAccum >= 0.42 && renWalkProg < 0.96) {
        renStepAccum = 0;
        playFootstep(false);
      }
      if (renWalkProg >= 1) {
        renWalkingIn = false;
        setHumanoidPose(renMesh, 'stand');
      }
    } else {
      // Gently close front door once Ren is inside + subtle breathing
      house.frontDoorPivot.rotation.y = THREE.MathUtils.lerp(house.frontDoorPivot.rotation.y, 0, dt * 3.2);
      const rig = renMesh.userData.rig;
      if (rig) rig.torsoGroup.position.y = 0.91 + Math.sin(now * 0.0026) * 0.008;
    }

    camera.rotation.y = THREE.MathUtils.lerp(camera.rotation.y, baseYaw + lookOffsetX, 0.08);
    camera.rotation.x = THREE.MathUtils.lerp(camera.rotation.x, basePitch + lookOffsetY, 0.08);

    renderer.render(scene, camera);
  };
  requestAnimationFrame(animate);
}
