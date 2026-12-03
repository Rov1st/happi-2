import * as THREE from 'three';
import { bab2Gate, bab2Hallway } from '../../data/bab2-scenes.js';
import { bab3Gate, bab3Hallway } from '../../data/bab3-scenes.js';
import { bab4SchoolScenes } from '../../data/bab4-scenes.js';
import { loadStory, saveStory, applyFlagEffects } from '../story.js';
import { playClick, playCorrect, playFootstep } from '../sound.js';
import { triggerAutoSave } from '../save-system.js';
import { runOsTimeskip } from '../timeskip.js';
import { buildUnifiedSchoolAndNeighborhood } from './school-world.js';
import { createHumanoid, animateHumanoidWalk } from './humanoid.js';

const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.05, ...opts });

function makeLowPolyNpc(shirtCol, pantsCol = 0x707b8c, hairCol = 0x241f26, scale = 1.0) {
  const g = new THREE.Group();
  const legs = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.34, 6, 10), mat(pantsCol));
  legs.position.y = 0.38;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.34, 6, 12), mat(shirtCol));
  torso.position.y = 0.78;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), mat(0xf6dccb));
  head.position.y = 1.18;
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.168, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    mat(hairCol),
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

function makeHallwayClockTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(64, 64, 58, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = '#5d534a';
  g.stroke();
  g.fillStyle = '#333';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.fillRect(62 + Math.sin(a) * 46, 62 - Math.cos(a) * 46, 4, 4);
  }
  // 06:52
  g.strokeStyle = '#222';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(64, 64);
  g.lineTo(50, 96); // hour hand near 7
  g.moveTo(64, 64);
  g.lineTo(36, 36); // minute hand at 52
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTileFloorTexture(base = '#eae4d8', line = '#d4cdc0') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = line;
  for (let i = 0; i < 256; i += 64) {
    g.fillRect(0, i, 256, 2);
    g.fillRect(i, 0, 2, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 9);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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

// =========================================================
// 1. TIBA DI GERBANG SEKOLAH (SEKOLAH_TIBA — 06.45)
// =========================================================
export function renderSchoolGateScene(body, rerender) {
  body.innerHTML = `
    <div class="cam-wrap morning">
      <canvas class="cam-canvas"></canvas>
      <div class="cam-vignette"></div>

      <div class="cam-hud-top">
        <span class="cam-rec"><i class="cam-dot"></i> SEKOLAH • GERBANG_SMA</span>
        <span class="cam-hint-drag">360° • Geser untuk menoleh</span>
      </div>

      <div class="cam-pap-bar">
        <span class="cam-pap-text">Pagi di Gerbang (06.45) • Sapa Pak Anto atau klik Pintu Masuk Lorong untuk masuk</span>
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
  const hoverTag = body.querySelector('.cam-hover-tag');
  const vnBox = body.querySelector('.cam-vn');
  const vnName = body.querySelector('.cam-vn-name');
  const vnText = body.querySelector('.cam-vn-text');
  const vnChoices = body.querySelector('.cam-vn-choices');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fd4ff);
  scene.fog = new THREE.Fog(0xdaf0ff, 46, 150);

  const camera = new THREE.PerspectiveCamera(60, 16 / 10, 0.1, 180);
  camera.position.set(0, 1.56, -9.5);
  camera.rotation.order = 'YXZ';
  let yaw = Math.PI;
  let pitch = -0.02;

  // Lighting (warm, bright morning)
  scene.add(new THREE.AmbientLight(0xfff9f0, 1.55));
  const sun = new THREE.DirectionalLight(0xfff0cc, 1.85);
  sun.position.set(14, 22, 10);
  scene.add(sun);

  // Unified SMA NEGERI 1 Campus + Walk-Home Neighborhood + Dense Urban Skyline (identical layout!)
  const world = buildUnifiedSchoolAndNeighborhood(scene, {
    closedWarung: false,
    showLobbyBeacon: true,
  });
  const { gateGroup, posSatpamGroup, pakAnto, tiangGroup, lorongGroup, beacon, carGroup } = world;

  // ---------- Interactables ----------
  const interactables = [];
  const hotspotGroups = new Map();
  const LABELS = {
    gerbang: 'Gerbang Sekolah',
    posSatpam: 'Pos Satpam (Pak Anto)',
    tiang: 'Tiang Listrik Seberang',
    murid: 'Murid Lalu-lalang',
    pintuLorong: 'Pintu Masuk Lorong (Ke Kelas)',
  };

  const addHotspot = (id, obj) => {
    hotspotGroups.set(id, obj);
    obj.traverse((c) => {
      if (c.isMesh) {
        c.userData.hotspot = id;
        c.userData.baseEmissive = c.material.emissive ? c.material.emissive.getHex() : 0;
        interactables.push(c);
      }
    });
    if (obj.parent !== scene) scene.add(obj);
  };

  addHotspot('gerbang', gateGroup);
  addHotspot('posSatpam', posSatpamGroup);
  addHotspot('tiang', tiangGroup);

  // 4. Murid lalu-lalang (terus berjalan masuk dari ujung jalan luar gerbang -> melewati gerbang -> masuk pintu lobi -> respawn!)
  const muridGroup = new THREE.Group();
  const walkerConfigs = [
    { fromLeft: true,  laneX: -1.6, speed: 0.044, initT: 0.04, skirt: false, hair: 'short',    hairCol: 0x241f24, jacket: null,     bag: 0x323b4f },
    { fromLeft: false, laneX:  1.4, speed: 0.041, initT: 0.21, skirt: true,  hair: 'bob',      hairCol: 0x3b262a, jacket: null,     bag: 0x6d5073 },
    { fromLeft: true,  laneX: -0.6, speed: 0.046, initT: 0.38, skirt: false, hair: 'short',    hairCol: 0x1e1d24, jacket: 0x3b4863, bag: 0x2b303a },
    { fromLeft: false, laneX:  0.8, speed: 0.042, initT: 0.55, skirt: true,  hair: 'ponytail', hairCol: 0x2f2126, jacket: null,     bag: 0x5c4b75 },
    { fromLeft: true,  laneX: -1.2, speed: 0.045, initT: 0.72, skirt: true,  hair: 'bob',      hairCol: 0x241e22, jacket: 0x7c5b6e, bag: 0x3f4c66 },
    { fromLeft: false, laneX:  1.7, speed: 0.043, initT: 0.89, skirt: false, hair: 'short',    hairCol: 0x222026, jacket: null,     bag: 0x2c3545 },
  ];
  const gateWalkers = walkerConfigs.map((cfg) => {
    const startX = cfg.fromLeft ? -22 : 22;
    const midX = cfg.fromLeft ? -5.5 : 5.5;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(startX, 0.02, -6.0),
      new THREE.Vector3(midX, 0.02, -5.8),
      new THREE.Vector3(cfg.laneX, 0.02, -4.2),
      new THREE.Vector3(cfg.laneX * 0.75, 0.02, 3.2),
      new THREE.Vector3(cfg.laneX * 0.3, 0.02, 10.6),
    ]);
    const mesh = createHumanoid({
      shirtCol: 0xf5f7fa, pantsCol: 0x6f7c91, hairCol: cfg.hairCol, hairStyle: cfg.hair,
      skirt: cfg.skirt, tieCol: 0x64728a, jacketCol: cfg.jacket, bagCol: cfg.bag, scale: 0.94,
    });
    muridGroup.add(mesh);
    return { mesh, curve, prog: cfg.initT, speed: cfg.speed };
  });
  addHotspot('murid', muridGroup);

  // 5. Pintu Masuk Lorong (terpasang rapi di lobi depan gedung utama sekolah!)
  addHotspot('pintuLorong', lorongGroup);

  // ---------- VN & Interaction ----------
  let modalLocked = false;
  let walkingToLorong = false;
  let gateWalkProg = 0;
  let gateStepAccum = 0;
  let gateLastTs = performance.now();
  const gateWalkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.56, -9.5),
    new THREE.Vector3(0, 1.56, 0.5),
    new THREE.Vector3(0, 1.56, 8.2),
  ]);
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

  // Show intro line on enter (and optional callWalk Ren phone lines for Bab 4!)
  const gateStory = loadStory();
  const isBab3Gate = gateStory.chapter === 3;
  const isBab4Gate = gateStory.chapter === 4;
  const gateData = isBab4Gate ? bab4SchoolScenes.gate : isBab3Gate ? bab3Gate : bab2Gate;
  const gateBarText = body.querySelector('.cam-pap-text');
  if (isBab4Gate && gateBarText) {
    gateBarText.textContent = gateData.barText;
  }
  if (isBab3Gate || isBab4Gate) {
    // Bab 3 & Bab 4 gerbang lebih tenang
    gateWalkers.slice(3).forEach((w) => { w.mesh.visible = false; });
  }
  setTimeout(() => {
    if (!body.isConnected) return;
    if (isBab4Gate && gateStory.flags?.callWalk) {
      const lines = gateData.callWalkLines;
      const showCallStep = (idx) => {
        const isLast = idx >= lines.length - 1;
        showVn(gateData.callWalkSpeaker, lines[idx], [
          {
            label: isLast ? gateData.callWalkDoneBtn : gateData.callWalkNextBtn,
            onPick: () => {
              playClick();
              if (!isLast) showCallStep(idx + 1);
              else showVn('Iko', gateData.startText);
            },
          },
        ]);
      };
      showCallStep(0);
    } else {
      showVn('Iko', gateData.startText);
    }
  }, 260);

  const enterHallway = async () => {
    vnBox.hidden = true;
    playCorrect();
    const nextTime = isBab4Gate ? '07.25' : isBab3Gate ? '07.30' : '06.52';
    await runOsTimeskip({
      time: nextTime,
      text: 'Masuk ke lorong sekolah...',
      theme: 'dawn',
      holdMs: 700,
      onMidpoint: () => {
        const s = loadStory();
        s.phase = 'SEKOLAH_LORONG';
        s.timeLabel = nextTime;
        saveStory(s);
        triggerAutoSave(`Bab ${s.chapter} • Lorong Sekolah`);
        if (body.isConnected) rerender();
      },
    });
  };

  const handleClick = (id) => {
    const s = loadStory();
    if (id === 'posSatpam') {
      playClick();
      if (!s.school.talkedPakAnto) {
        const pa = gateData.pakAnto;
        if (isBab3Gate || !pa.choices?.length) {
          const s2 = loadStory();
          s2.school.talkedPakAnto = true;
          saveStory(s2);
          showVn(pa.name, pa.lines.join('\n'));
          return;
        }
        showVn(
          pa.name,
          pa.lines.join('\n'),
          pa.choices.map((ch) => ({
            label: ch.label,
            onPick: () => {
              const s2 = loadStory();
              s2.school.talkedPakAnto = true;
              applyFlagEffects(s2.flags, ch.effects, 2);
              saveStory(s2);
              triggerAutoSave('Bab 2 • Pak Anto');
              showVn(pa.name, ch.reply);
            },
          })),
        );
      } else {
        showVn('Iko', gateData.pakAnto.afterText);
      }
      return;
    }

    if (id === 'pintuLorong') {
      if (walkingToLorong) return;
      playClick();
      walkingToLorong = true;
      modalLocked = true;
      setHovered(null);
      vnBox.hidden = true;
      gateWalkProg = 0;
      gateStepAccum = 0;
      gateLastTs = performance.now();
      return;
    }

    playClick();
    if (gateData.hotspots[id]) showVn('Iko', gateData.hotspots[id]);
  };

  // ---------- 360° Drag & Raycast ----------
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
        pitch = Math.max(-1.0, Math.min(0.9, downPos.pitch + dy * 0.0045));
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
    if (!wrap.isConnected || !body.isConnected) {
      ro.disconnect();
      world.dispose();
      renderer.dispose();
      return;
    }
    requestAnimationFrame(animate);
    const t = now * 0.001;
    const dt = Math.min(0.05, (now - gateLastTs) / 1000);
    gateLastTs = now;
    beacon.scale.setScalar(1 + Math.sin(t * 4) * 0.14);
    carGroup.position.x = ((now * 0.0075) % 60) - 24;

    // Endless walking students from street ends -> through gate -> into school lobby door -> respawn!
    gateWalkers.forEach((w, idx) => {
      if (!w.mesh.visible) return;
      w.prog = (w.prog + dt * w.speed) % 1;
      const p = w.curve.getPointAt(w.prog);
      const tan = w.curve.getTangentAt(w.prog);
      w.mesh.position.set(p.x, p.y, p.z);
      w.mesh.rotation.y = Math.atan2(tan.x, tan.z);
      animateHumanoidWalk(w.mesh, w.prog * Math.PI * 34 + idx * 1.3, 0.62);
    });

    // Pak Anto menghadap ke player saat diajak ngobrol!
    const talkingPakAnto = !vnBox.hidden && vnName.textContent === 'Pak Anto';
    const pakTargetYaw = talkingPakAnto
      ? Math.atan2(camera.position.x - pakAnto.position.x, camera.position.z - pakAnto.position.z)
      : Math.PI - 0.6;
    let pDiff = pakTargetYaw - pakAnto.rotation.y;
    while (pDiff > Math.PI) pDiff -= Math.PI * 2;
    while (pDiff < -Math.PI) pDiff += Math.PI * 2;
    pakAnto.rotation.y += pDiff * 0.12;
    if (walkingToLorong) {
      gateWalkProg = Math.min(1, gateWalkProg + dt * 0.48);
      gateStepAccum += dt;
      if (gateStepAccum >= 0.36 && gateWalkProg < 0.96) {
        gateStepAccum = 0;
        playFootstep(false);
      }
      const pt = gateWalkCurve.getPointAt(gateWalkProg);
      const bob = Math.sin(gateWalkProg * Math.PI * 8) * 0.035;
      camera.position.set(pt.x, pt.y + bob, pt.z);
      let diff = Math.PI - yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      yaw += diff * 0.1;
      pitch = THREE.MathUtils.lerp(pitch, -0.02, 0.1);
      if (gateWalkProg >= 1) {
        walkingToLorong = false;
        enterHallway();
      }
    }
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
    renderer.render(scene, camera);
  };
  requestAnimationFrame(animate);
}

// =========================================================
// 2. LORONG & MADING SEKOLAH (SEKOLAH_LORONG — 06.52)
// =========================================================
export function renderSchoolHallwayScene(body, rerender) {
  body.innerHTML = `
    <div class="cam-wrap morning">
      <canvas class="cam-canvas"></canvas>
      <div class="cam-vignette"></div>

      <div class="cam-hud-top">
        <span class="cam-rec"><i class="cam-dot"></i> SEKOLAH • LORONG_KELAS</span>
        <span class="cam-hint-drag">360° • Geser untuk menoleh</span>
      </div>

      <div class="cam-pap-bar">
        <span class="cam-pap-text">Lorong Sekolah (06.52) • Cek mading/jam/rak sepatu atau klik Pintu Kelas</span>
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
  const hoverTag = body.querySelector('.cam-hover-tag');
  const vnBox = body.querySelector('.cam-vn');
  const vnName = body.querySelector('.cam-vn-name');
  const vnText = body.querySelector('.cam-vn-text');
  const vnChoices = body.querySelector('.cam-vn-choices');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fd4ff);
  scene.fog = new THREE.Fog(0xe8f3ff, 20, 60);

  const camera = new THREE.PerspectiveCamera(60, 16 / 10, 0.1, 80);
  camera.position.set(0, 1.52, 3.3);
  camera.rotation.order = 'YXZ';
  let yaw = 0;
  let pitch = -0.03;

  const HW = 4.2, HH = 3.2, HD = 32.0;
  scene.add(new THREE.AmbientLight(0xfff9f0, 1.55));
  const sun = new THREE.DirectionalLight(0xfff2d2, 1.6);
  sun.position.set(-8, 9, 2);
  scene.add(sun);

  // Main long hallway floor & ceiling (Z: -16..+16)
  const floorTex = makeTileFloorTexture();
  floorTex.repeat.set(3, 20);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(HW, HD), mat(0xffffff, { map: floorTex, roughness: 0.55 }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(HW, HD), mat(0xf4f0e8));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = HH;
  scene.add(ceil);

  for (let lz = -14; lz <= 14; lz += 3.5) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.04, 0.16), new THREE.MeshBasicMaterial({ color: 0xfffef8 }));
    lamp.position.set(0, HH - 0.05, lz);
    scene.add(lamp);
  }

  // Right solid wall (full 32m) + end walls at Z = ±16 (closed on right, turning left into wings!)
  const plaster = mat(0xf2ece1);
  const wainscot = mat(0xc7925b);
  const mkWall = (w, x, z, ry) => {
    const up = new THREE.Mesh(new THREE.PlaneGeometry(w, HH - 0.9), plaster);
    up.position.set(x, 0.9 + (HH - 0.9) / 2, z);
    up.rotation.y = ry;
    const lo = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.9), wainscot);
    lo.position.set(x, 0.45, z);
    lo.rotation.y = ry;
    scene.add(up, lo);
  };
  mkWall(HD, HW / 2, 0, -Math.PI / 2);

  // Other classroom doors + windows along the long right wall (so it looks like a real row of classes!)
  [10.2, 4.8, -10.2].forEach((dz) => {
    const dp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.15, 1.25), mat(0xd8c39e));
    dp.position.set(HW / 2 - 0.04, 1.08, dz);
    const dw = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.68, 0.72), mat(0xcfe5f5));
    dw.position.set(HW / 2 - 0.05, 1.5, dz);
    const cw = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 2.2), mat(0xcfe5f5));
    cw.position.set(HW / 2 - 0.04, 1.72, dz - 2.1);
    scene.add(dp, dw, cw);
  });

  // Left open corridor railing + pillars along middle courtyard (Z: -11.9 .. +11.9)
  const midSpan = 23.8;
  const lowRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, midSpan), plaster);
  lowRail.position.set(-HW / 2, 0.52, 0);
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, midSpan), plaster);
  topBeam.position.set(-HW / 2, HH - 0.21, 0);
  scene.add(lowRail, topBeam);
  [-11.8, -8.0, -4.0, 0, 4.0, 8.0, 11.8].forEach((pz) => {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.24, HH, 0.24), plaster);
    pil.position.set(-HW / 2, HH / 2, pz);
    scene.add(pil);
  });

  // Turning corridors (BELOKAN KIRI) at BOTH ends (North Z = -14 & South Z = +14) — NO DEAD ENDS!
  const turnLen = 18.0;
  [-14.0, 14.0].forEach((tz) => {
    const isNorth = tz < 0;
    const tFloor = new THREE.Mesh(new THREE.PlaneGeometry(turnLen, 4.2), mat(0xeae4d8));
    tFloor.rotation.x = -Math.PI / 2;
    tFloor.position.set(-HW / 2 - turnLen / 2, 0.005, tz);
    const tCeil = new THREE.Mesh(new THREE.PlaneGeometry(turnLen, 4.2), mat(0xf4f0e8));
    tCeil.rotation.x = Math.PI / 2;
    tCeil.position.set(-HW / 2 - turnLen / 2, HH, tz);
    scene.add(tFloor, tCeil);

    // Outer solid wall spanning corner + turn (Z = ±16.1)
    mkWall(turnLen + HW, -turnLen / 2, isNorth ? -16.1 : 16.1, isNorth ? 0 : Math.PI);

    // Inner courtyard railing along the turning wing (Z = ±11.9)
    const tRail = new THREE.Mesh(new THREE.BoxGeometry(turnLen, 1.05, 0.18), plaster);
    tRail.position.set(-HW / 2 - turnLen / 2, 0.52, isNorth ? -11.9 : 11.9);
    const tBeam = new THREE.Mesh(new THREE.BoxGeometry(turnLen, 0.42, 0.22), plaster);
    tBeam.position.set(-HW / 2 - turnLen / 2, HH - 0.21, isNorth ? -11.9 : 11.9);
    scene.add(tRail, tBeam);

    [-6.0, -10.0, -14.0, -18.0].forEach((px) => {
      const tp = new THREE.Mesh(new THREE.BoxGeometry(0.24, HH, 0.24), plaster);
      tp.position.set(px, HH / 2, isNorth ? -11.9 : 11.9);
      const tLamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 1.2), new THREE.MeshBasicMaterial({ color: 0xfffef8 }));
      tLamp.position.set(px + 1.5, HH - 0.05, tz);
      scene.add(tp, tLamp);
    });

    // Classroom / lobby doors along the turning wing
    [-7.5, -13.5].forEach((dx) => {
      const td = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.15, 0.08), mat(0xd8c39e));
      td.position.set(dx, 1.08, isNorth ? -16.04 : 16.04);
      scene.add(td);
    });
  });

  // Outside courtyard + trees + opposite SMA wing visible from left corridor
  const outGround = new THREE.Mesh(new THREE.PlaneGeometry(75, 75), mat(0x88b36f));
  outGround.rotation.x = -Math.PI / 2;
  outGround.position.set(-22, -0.3, 0);
  scene.add(outGround);
  const courtyardPad = new THREE.Mesh(new THREE.PlaneGeometry(16, 22), mat(0xc7c2b9));
  courtyardPad.rotation.x = -Math.PI / 2;
  courtyardPad.position.set(-11, -0.26, 0);
  scene.add(courtyardPad);
  const oppWing = makeSchoolWing(30);
  oppWing.position.set(-22, -0.3, 0);
  scene.add(oppWing);
  [[-6.5, -5.5, 1.15], [-6.8, 5.5, 1.25], [-14.5, 0, 1.3]].forEach(([tx, tz, ts]) => {
    const t = makeTree(ts);
    t.position.set(tx, -0.3, tz);
    scene.add(t);
  });

  // Ambient students chatting further down hallway (both ahead & behind near the turn!)
  const st1 = createHumanoid({
    shirtCol: 0xf5f7fa, pantsCol: 0x6f7c91, hairCol: 0x262126, hairStyle: 'short',
    tieCol: 0x64728a, bagCol: 0x34425c, scale: 0.94,
  });
  st1.position.set(-1.1, 0.02, -6.2);
  st1.rotation.y = 0.7;
  const st2 = createHumanoid({
    shirtCol: 0xf5f7fa, pantsCol: 0x6f7c91, hairCol: 0x3b262a, hairStyle: 'bob',
    skirt: true, tieCol: 0x64728a, bagCol: 0x7a5778, scale: 0.92,
  });
  st2.position.set(-0.4, 0.02, -6.7);
  st2.rotation.y = -1.2;
  const st3 = createHumanoid({
    shirtCol: 0xf5f7fa, pantsCol: 0x6f7c91, hairCol: 0x1e1d24, hairStyle: 'short',
    tieCol: 0x64728a, glasses: true, bagCol: 0x2b3342, scale: 0.95,
  });
  st3.position.set(-0.9, 0.02, 9.8);
  st3.rotation.y = -0.5;
  const st4 = createHumanoid({
    shirtCol: 0xf5f7fa, pantsCol: 0x6f7c91, hairCol: 0x2e2226, hairStyle: 'ponytail',
    skirt: true, tieCol: 0x64728a, bagCol: 0x5c4b75, scale: 0.93,
  });
  st4.position.set(-4.2, 0.02, 13.6);
  st4.rotation.y = 1.4;
  scene.add(st1, st2, st3, st4);

  // ---------- Interactables ----------
  const interactables = [];
  const hotspotGroups = new Map();
  const LABELS = {
    mading: 'Mading Sekolah',
    jamDinding: 'Jam Dinding',
    rakSepatu: 'Rak Sepatu',
    dita: 'Dita',
    pintuKelas: 'Pintu Kelas',
  };

  const addHotspot = (id, obj) => {
    hotspotGroups.set(id, obj);
    obj.traverse((c) => {
      if (c.isMesh) {
        c.userData.hotspot = id;
        c.userData.baseEmissive = c.material.emissive ? c.material.emissive.getHex() : 0;
        interactables.push(c);
      }
    });
    scene.add(obj);
  };

  // 1. Mading (right wall)
  const madingGroup = new THREE.Group();
  const mFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.25, 2.1), mat(0x8c5f3c));
  const mBoard = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.12, 1.96), mat(0x4b6e57));
  madingGroup.add(mFrame, mBoard);
  [[-0.55, 0.25, 0xfff8dc], [0, 0.22, 0xffe4e8], [0.55, 0.2, 0xe0f2ff], [-0.35, -0.24, 0xffffff], [0.35, -0.24, 0xfaf0ff]].forEach(([nz, ny, col]) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.28), mat(col));
    p.position.set(-0.01, ny, nz);
    madingGroup.add(p);
  });
  madingGroup.position.set(HW / 2 - 0.05, 1.65, 0.9);
  addHotspot('mading', madingGroup);

  // 2. Jam Dinding (above mading)
  const clockTex = makeHallwayClockTexture();
  const clockGroup = new THREE.Group();
  const clockMesh = new THREE.Mesh(new THREE.CircleGeometry(0.24, 24), new THREE.MeshBasicMaterial({ map: clockTex }));
  clockMesh.rotation.y = -Math.PI / 2;
  clockMesh.position.set(HW / 2 - 0.04, 2.65, 0.9);
  clockGroup.add(clockMesh);
  addHotspot('jamDinding', clockGroup);

  // 3. Rak Sepatu (along right wall near classroom door)
  const rakGroup = new THREE.Group();
  const shelfFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 1.8), mat(0xb5804f));
  shelfFrame.position.set(HW / 2 - 0.24, 0.36, -1.6);
  rakGroup.add(shelfFrame);
  for (let i = 0; i < 6; i++) {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.16), mat(i === 2 ? 0x3b3b42 : 0x222228));
    shoe.position.set(HW / 2 - 0.24, 0.77, -2.25 + i * 0.26);
    if (i === 2) shoe.rotation.y = 0.45; // Iko's messy shoe!
    rakGroup.add(shoe);
  }
  addHotspot('rakSepatu', rakGroup);

  // 4. Dita NPC (SMA uniform + ponytail + skirt + pastel backpack)
  const ditaNpc = createHumanoid({
    shirtCol: 0xf5f7fa, pantsCol: 0x6f7c91, hairCol: 0x3b242b, hairStyle: 'ponytail',
    skirt: true, tieCol: 0x64728a, bagCol: 0x8b6ba8, scale: 0.94,
  });
  ditaNpc.position.set(-0.55, 0.02, 0.35);
  ditaNpc.rotation.y = 0.2;
  addHotspot('dita', ditaNpc);

  // 5. Pintu Kelas (on right wall ahead)
  const doorGroup = new THREE.Group();
  const dPanel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.15, 1.25), mat(0xd8c39e));
  const dWin = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.7, 0.75), mat(0xcfe5f5));
  dWin.position.set(-0.01, 0.42, 0);
  const dKnob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), mat(0x55585e));
  dKnob.position.set(-0.07, -0.05, 0.42);
  const doorBeacon = new THREE.Mesh(
    new THREE.RingGeometry(0.1, 0.15, 20),
    new THREE.MeshBasicMaterial({ color: 0xffd966, side: THREE.DoubleSide }),
  );
  doorBeacon.rotation.y = -Math.PI / 2;
  doorBeacon.position.set(-0.14, 0.2, 0);
  doorGroup.add(dPanel, dWin, dKnob, doorBeacon);
  doorGroup.position.set(HW / 2 - 0.04, 1.08, -3.5);
  addHotspot('pintuKelas', doorGroup);

  // ---------- VN & Dita Auto-Greeting ----------
  let modalLocked = false;
  let walkingToClass = false;
  let hallWalkProg = 0;
  let hallStepAccum = 0;
  let hallLastTs = performance.now();
  let ditaWalkingOut = false;
  let ditaWalkProg = 0;
  const ditaExitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.55, 0.02, 0.35),
    new THREE.Vector3(0.15, 0.02, -2.2),
    new THREE.Vector3(1.1, 0.02, -3.4),
    new THREE.Vector3(1.92, 0.02, -3.5),
  ]);
  const hallWalkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.52, 3.3),
    new THREE.Vector3(0.08, 1.52, -0.5),
    new THREE.Vector3(0.45, 1.52, -3.45),
    new THREE.Vector3(1.32, 1.52, -3.5),
  ]);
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

  const hallStory = loadStory();
  const isBab3Hall = hallStory.chapter === 3;
  const isBab4Hall = hallStory.chapter === 4;
  const hallData = isBab4Hall ? bab4SchoolScenes.hallway : isBab3Hall ? bab3Hallway : bab2Hallway;
  const hallBarText = body.querySelector('.cam-pap-text');
  if (isBab4Hall && hallBarText) {
    hallBarText.textContent = hallData.barText;
  }

  const triggerDita = () => {
    const dt = hallData.dita;
    if (isBab4Hall || !dt.choices?.length) {
      const s2 = loadStory();
      s2.school.talkedDitaLorong = true;
      saveStory(s2, { silent: true });
      ditaWalkingOut = true;
      ditaWalkProg = 0;
      showVn(dt.name, dt.greeting);
      return;
    }
    showVn(
      dt.name,
      dt.greeting,
      dt.choices.map((ch) => ({
        label: ch.label,
        onPick: () => {
          const s2 = loadStory();
          s2.school.talkedDitaLorong = true;
          applyFlagEffects(s2.flags, ch.effects, s2.chapter);
          saveStory(s2);
          triggerAutoSave(`Bab ${s2.chapter} • Dita di Lorong`);
          showVn(dt.name, ch.reply, [
            {
              label: 'Lanjut jalan',
              onPick: () => {
                ditaWalkingOut = true;
                ditaWalkProg = 0;
                if (dt.afterIko) showVn('Iko', dt.afterIko);
                else vnBox.hidden = true;
              },
            },
          ]);
        },
      })),
    );
  };

  const initStory = loadStory();
  if (isBab4Hall) {
    setTimeout(() => {
      if (body.isConnected) showVn('Iko', hallData.startText);
    }, 300);
  } else if (initStory.school.talkedDitaLorong) {
    ditaNpc.visible = false;
  } else {
    setTimeout(() => {
      if (body.isConnected && !loadStory().school.talkedDitaLorong) triggerDita();
    }, 550);
  }

  const enterClassroom = async () => {
    vnBox.hidden = true;
    playCorrect();
    const nextPhase = isBab4Hall ? 'KELAS_BAB4' : isBab3Hall ? 'KELAS_LACI' : 'KELAS_MASUK';
    const nextTime = isBab4Hall ? '08.20' : isBab3Hall ? '07.45' : '07.00';
    await runOsTimeskip({
      time: nextTime,
      text: 'Masuk ke dalam kelas...',
      theme: 'dawn',
      holdMs: 700,
      onMidpoint: () => {
        const s = loadStory();
        s.phase = nextPhase;
        s.timeLabel = nextTime;
        saveStory(s);
        triggerAutoSave(`Bab ${s.chapter} • Masuk Kelas`);
        if (body.isConnected) rerender();
      },
    });
  };

  const handleClick = (id) => {
    const s = loadStory();
    if (id === 'dita') {
      playClick();
      if (!s.school.talkedDitaLorong) triggerDita();
      else showVn('Iko', hallData.dita.afterText);
      return;
    }
    if (id === 'pintuKelas') {
      if (walkingToClass) return;
      playClick();
      walkingToClass = true;
      modalLocked = true;
      setHovered(null);
      vnBox.hidden = true;
      hallWalkProg = 0;
      hallStepAccum = 0;
      hallLastTs = performance.now();
      return;
    }
    playClick();
    if (hallData.hotspots[id]) showVn('Iko', hallData.hotspots[id]);
  };

  // ---------- 360° Drag & Raycast ----------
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
        pitch = Math.max(-1.0, Math.min(0.9, downPos.pitch + dy * 0.0045));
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
    if (!wrap.isConnected || !body.isConnected) {
      ro.disconnect();
      floorTex.dispose();
      clockTex.dispose();
      renderer.dispose();
      return;
    }
    requestAnimationFrame(animate);
    const t = now * 0.001;
    const dt = Math.min(0.05, (now - hallLastTs) / 1000);
    hallLastTs = now;
    doorBeacon.scale.setScalar(1 + Math.sin(t * 4) * 0.14);
    if (ditaWalkingOut && ditaNpc.visible) {
      ditaWalkProg = Math.min(1, ditaWalkProg + dt * 0.45);
      const dp = ditaExitCurve.getPointAt(ditaWalkProg);
      const dtan = ditaExitCurve.getTangentAt(ditaWalkProg);
      ditaNpc.position.set(dp.x, dp.y, dp.z);
      animateHumanoidWalk(ditaNpc, ditaWalkProg * Math.PI * 10, 0.65);
      ditaNpc.rotation.y = Math.atan2(dtan.x, dtan.z);
      if (ditaWalkProg >= 1) {
        ditaWalkingOut = false;
        ditaNpc.visible = false;
      }
    } else if (ditaNpc.visible) {
      // Dita menghadap ke arah player saat menyapa & mengobrol!
      const dTargetYaw = Math.atan2(camera.position.x - ditaNpc.position.x, camera.position.z - ditaNpc.position.z);
      let dDiff = dTargetYaw - ditaNpc.rotation.y;
      while (dDiff > Math.PI) dDiff -= Math.PI * 2;
      while (dDiff < -Math.PI) dDiff += Math.PI * 2;
      ditaNpc.rotation.y += dDiff * 0.12;
    }
    if (walkingToClass) {
      hallWalkProg = Math.min(1, hallWalkProg + dt * 0.5);
      hallStepAccum += dt;
      if (hallStepAccum >= 0.36 && hallWalkProg < 0.96) {
        hallStepAccum = 0;
        playFootstep(false);
      }
      const pt = hallWalkCurve.getPointAt(hallWalkProg);
      const tan = hallWalkCurve.getTangentAt(hallWalkProg);
      const bob = Math.sin(hallWalkProg * Math.PI * 7) * 0.034;
      camera.position.set(pt.x, pt.y + bob, pt.z);
      const targetYaw = Math.atan2(-tan.x, -tan.z);
      let diff = targetYaw - yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      yaw += diff * 0.1;
      pitch = THREE.MathUtils.lerp(pitch, -0.03, 0.1);
      if (hallWalkProg >= 1) {
        walkingToClass = false;
        enterClassroom();
      }
    }
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
    renderer.render(scene, camera);
  };
  requestAnimationFrame(animate);
}
