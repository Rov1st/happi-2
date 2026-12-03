import * as THREE from 'three';
import { bab5BandCData } from '../../data/bab5-scenes.js';
import { createHumanoid, createRenHumanoid, setHumanoidPose, animateHumanoidWalk } from './humanoid.js';
import { buildRenHouse3D } from './ren-house-3d.js';
import { buildUnifiedSchoolAndNeighborhood } from './school-world.js';
import { playFootstep, playLockClickSfx, playDoorCreakSfx } from '../sound.js';

const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, ...opts });

/**
 * 3 TRUE First-Person Iko-POV 3D epilogue scenes for Ending 6 ("Tawanan Sukarela" — Secret Dark):
 * 1. Makan Bakso Berdua — Iko's own eyes seated right at a dining table across from Ren,
 *    with Iko's steaming bakso bowl & moving first-person spoon right in front, watching Ren eat bakso together!
 * 2. Berangkat Sekolah — Iko's own eyes walking right out of Ren's kos gate (passing Ren standing by the gate),
 *    crossing the road among animated SMA students, walking ALL the way through the SMA NEGERI 1 gate!
 * 3. Tidur di Kamar Tamu — Iko's own eyes lying right on the pillow (blanket visible at bottom of view)
 *    looking straight at Ren standing in the open Kamar Tamu doorway saying goodnight, then closing the door as eyelids close!
 */
export function createEnding6EpilogueDirector({
  camera: refCamera,
  canvas,
  wrap,
  narrowEl,
  runAutoDialog,
  safeTimeout,
  setHud,
  onFinished,
}) {
  // Dedicated unparented camera so Three.js ALWAYS updates matrixWorld cleanly across all 3 epilogue scenes!
  const camera = new THREE.PerspectiveCamera(68, refCamera?.aspect || 16 / 10, 0.08, 165);
  camera.rotation.order = 'YXZ';
  let activeScene = null;
  let activeDispose = null;
  let activeUpdate = null;
  let activeRen = null;
  let baseYaw = 0;
  let basePitch = -0.04;
  let lookOffX = 0;
  let lookOffY = 0;
  let running = false;

  // Subtle first-person mouse lookaround (head movement from Iko's POV!)
  const onPointerMove = (e) => {
    if (!running || !canvas) return;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    lookOffX = -nx * 0.42;
    lookOffY = -ny * 0.22;
  };
  window.addEventListener('pointermove', onPointerMove);

  const clearScene = () => {
    activeRen?.userData?.disposeRenTextures?.();
    activeRen = null;
    activeDispose?.();
    activeDispose = null;
    activeUpdate = null;
    activeScene = null;
  };

  // ---------- 1. TRUE FIRST-PERSON: MAKAN BAKSO BERDUA ----------
  const startBaksoDinnerScene = (v, next) => {
    clearScene();
    wrap?.classList.remove('b5-secret-mood', 'b5-timefreeze');
    narrowEl?.classList.remove('closing', 'black');
    setHud(v.tag, '19:45');

    const s = new THREE.Scene();
    s.background = new THREE.Color(0x11121c);
    s.fog = new THREE.FogExp2(0x11121c, 0.032);
    s.add(new THREE.AmbientLight(0xd4cae0, 0.85));
    const house = buildRenHouse3D(s);
    house.livingLight.intensity = 1.45;
    house.livingLight.color.setHex(0xffe2be);
    house.setRenDoorOpen(false);
    house.setGuestDoorOpen(false, true);

    // Hide the low coffee table and place a proper height dining table right between Iko & Ren!
    house.coffeeTable.visible = false;
    const tableGroup = new THREE.Group();
    const tTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 1.32), mat(0x74553d));
    tTop.position.set(-0.32, 0.74, 1.9);
    [[-0.7, 1.32], [0.06, 1.32], [-0.7, 2.48], [0.06, 2.48]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.72, 0.07), mat(0x4e3929));
      leg.position.set(lx, 0.36, lz);
      tableGroup.add(leg);
    });
    s.add(tTop, tableGroup);

    // 2 steaming bowls of bakso (Iko's bowl close in foreground at X=-0.02, Ren's bowl at X=-0.62)
    const steamPuffs = [];
    [
      [-0.62, 1.9], // Ren's bowl
      [-0.02, 1.9], // Iko's bowl right in front of Iko's eyes!
    ].forEach(([bx, bz], idx) => {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.09, 0.1, 14), mat(0xf6f6fa));
      bowl.position.set(bx, 0.82, bz);
      const broth = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.02, 14), mat(0xd4a96a));
      broth.position.set(bx, 0.865, bz);
      [[-0.04, -0.02], [0.045, 0.015], [-0.01, 0.048], [0.02, -0.045]].forEach(([mx, mz]) => {
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.029, 8, 8), mat(0x9a7d66));
        ball.position.set(bx + mx, 0.88, bz + mz);
        s.add(ball);
      });
      // Green scallion / veggie garnish
      const scallion = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.04), mat(0x52994c));
      scallion.position.set(bx - 0.02, 0.878, bz + 0.01);
      const glass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.034, 0.13, 10),
        mat(0xc87f3a, { transparent: true, opacity: 0.8 }),
      );
      glass.position.set(bx + (idx === 0 ? 0.08 : -0.06), 0.835, bz + 0.28);
      s.add(bowl, broth, scallion, glass);

      for (let k = 0; k < 3; k++) {
        const puff = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.042, 0),
          mat(0xf5f8ff, { transparent: true, opacity: 0.34 }),
        );
        puff.position.set(bx, 0.92 + k * 0.12, bz);
        puff.userData.baseX = bx;
        puff.userData.baseZ = bz;
        puff.userData.phase = idx * 0.4 + k * 0.33;
        s.add(puff);
        steamPuffs.push(puff);
      }
    });

    // First-person held spoon right in front of Iko's hand (dipping softly into Iko's bakso bowl!)
    const ikoSpoon = new THREE.Group();
    const spHandle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.022), mat(0xdde4ec, { metalness: 0.72, roughness: 0.25 }));
    const spHead = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), mat(0xdde4ec, { metalness: 0.72, roughness: 0.25 }));
    spHead.scale.set(1.2, 0.35, 0.85);
    spHead.position.x = -0.12;
    ikoSpoon.add(spHandle, spHead);
    ikoSpoon.position.set(0.14, 0.95, 1.98);
    s.add(ikoSpoon);

    // 3D Ren seated close across the table facing Iko (+X), holding a spoon and actually eating bakso!
    const ren = createRenHumanoid({ scale: 0.95 });
    ren.position.set(-1.12, 0.02, 1.9);
    ren.rotation.y = Math.PI / 2;
    setHumanoidPose(ren, 'sit');
    const renSpoon = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.2, 0.02), mat(0xdde4ec, { metalness: 0.7 }));
    if (ren.userData.rig?.rightArm?.userData?.forearm) {
      renSpoon.position.set(0, -0.24, 0.08);
      renSpoon.rotation.x = Math.PI / 2;
      ren.userData.rig.rightArm.userData.forearm.add(renSpoon);
    }
    s.add(ren);

    activeScene = s;
    activeRen = ren;
    activeDispose = () => house.dispose?.();

    // True first-person POV right at Iko's seat (0.42, 1.24, 1.9) looking directly across the bowls at Ren's face!
    camera.position.set(0.42, 1.24, 1.9);
    baseYaw = Math.PI / 2; // Looks -X directly across Iko's bowl -> Ren's bowl -> Ren!
    basePitch = -0.2;

    activeUpdate = (nowSec) => {
      steamPuffs.forEach((p) => {
        const t = (nowSec * 0.55 + p.userData.phase) % 1;
        p.position.y = 0.9 + t * 0.34;
        p.position.x = p.userData.baseX + Math.sin(nowSec * 2 + p.userData.phase * 6) * 0.018;
        p.scale.setScalar(0.75 + t * 0.65);
        p.material.opacity = Math.sin(t * Math.PI) * 0.34;
      });
      // Animate Iko's first-person spoon gently scooping bakso
      const eatWave = Math.sin(nowSec * 1.9);
      ikoSpoon.position.y = 0.93 + Math.max(0, eatWave) * 0.14;
      ikoSpoon.position.x = 0.1 + Math.max(0, eatWave) * 0.12;
      ikoSpoon.rotation.z = 0.25 - Math.max(0, eatWave) * 0.35;

      // Animate Ren actively eating bakso & looking up warmly/eerily at Iko!
      const rig = ren.userData.rig;
      if (rig) {
        const rWave = Math.sin(nowSec * 1.55 + 1.2);
        const lift = Math.max(0, rWave);
        rig.rightArm.rotation.x = -0.65 - lift * 0.55;
        if (rig.rightArm.userData.forearm) {
          rig.rightArm.userData.forearm.rotation.x = -0.85 - lift * 0.7;
        }
        rig.leftArm.rotation.x = -0.45;
        rig.headGroup.rotation.x = 0.14 - lift * 0.1;
      }

      camera.rotation.y = baseYaw + lookOffX * 0.7;
      camera.rotation.x = basePitch + lookOffY * 0.7;
    };

    runAutoDialog(v.lines, () => safeTimeout(next, 450));
  };

  // ---------- 2. TRUE FIRST-PERSON: JALAN KAKI DARI LUAR KOS REN -> GERBANG SEKOLAH + MURID LALU LALANG ----------
  const startSchoolWalkFromRenKos = (v, next) => {
    clearScene();
    setHud(v.tag, '07:12');

    const s = new THREE.Scene();
    s.background = new THREE.Color(0xa6ccf0);
    s.fog = new THREE.FogExp2(0xa6ccf0, 0.009);
    s.add(new THREE.AmbientLight(0xfff6ea, 1.18));
    const sun = new THREE.DirectionalLight(0xfff1d4, 1.42);
    sun.position.set(14, 24, 10);
    s.add(sun);

    const world = buildUnifiedSchoolAndNeighborhood(s, {
      closedWarung: false,
      showLobbyBeacon: false,
      bab4Exterior: false,
    });

    // Animated SMA students walking along sidewalks & streaming through SMA NEGERI 1 gate right around Iko!
    const studentDefs = [
      { start: [-6.0, -6.2],  end: [-1.4, 3.2],  speed: 0.12, skirt: true,  hairStyle: 'ponytail', bagCol: 0x3b4d78, phase: 0.05 },
      { start: [6.8, -6.4],   end: [1.5, 3.8],   speed: 0.11, skirt: false, hairStyle: 'short',    bagCol: 0x2f3542, phase: 0.30 },
      { start: [-1.6, -12.4], end: [-1.0, 4.2],  speed: 0.12, skirt: false, hairStyle: 'short',    bagCol: 0x5c4252, phase: 0.45 },
      { start: [3.8, -12.8],  end: [1.1, 2.0],   speed: 0.11, skirt: true,  hairStyle: 'bob',      bagCol: 0x6f558c, phase: 0.65 },
      { start: [-10.0, -5.8], end: [11.0, -5.8], speed: 0.08, skirt: true,  hairStyle: 'bun',      bagCol: 0x3d5c50, phase: 0.22 },
      { start: [9.5, -13.6],  end: [-8.5, -13.6], speed: 0.08, skirt: false, hairStyle: 'short',   bagCol: 0x454a5c, phase: 0.58 },
      { start: [-0.8, -7.8],  end: [-0.7, 5.2],  speed: 0.10, skirt: true,  hairStyle: 'ponytail', bagCol: 0x7b4c68, phase: 0.12 },
    ];
    const students = studentDefs.map((def) => {
      const m = createHumanoid({
        shirtCol: 0xf5f7fa,
        pantsCol: 0x6c7a92,
        tieCol: 0x5c6b84,
        skirt: def.skirt,
        hairStyle: def.hairStyle,
        bagCol: def.bagCol,
        scale: 0.94,
      });
      s.add(m);
      return { mesh: m, ...def };
    });

    // Ren stands right outside his kos gate (1.2, 0.02, -14.7) watching Iko step out & walk toward school!
    const ren = createRenHumanoid({ scale: 0.95 });
    ren.position.set(1.25, 0.02, -14.8);
    ren.rotation.y = 0.25;
    setHumanoidPose(ren, 'stand');
    s.add(ren);

    activeScene = s;
    activeRen = ren;
    activeDispose = () => world.dispose?.();

    // TRUE first-person walking route: step out of Ren's kos gate (2.0, -15.5) -> sidewalk -> zebra cross (0, -10) -> RIGHT THROUGH SMA NEGERI 1 Gate (0, -2.5)!
    const walkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.0, 0, -15.6),
      new THREE.Vector3(1.85, 0, -14.0),
      new THREE.Vector3(0.55, 0, -12.0),
      new THREE.Vector3(0.0, 0, -9.8),
      new THREE.Vector3(0.0, 0, -6.2),
      new THREE.Vector3(0.0, 0, -2.4),
    ]);

    let prog = 0;
    let stepAcc = 0;
    let walkDone = false;
    let dialogDone = false;
    let advanced = false;
    const tryNext = () => {
      if (advanced) return;
      if (walkDone && dialogDone) {
        advanced = true;
        safeTimeout(next, 350);
      }
    };

    camera.position.set(2.0, 1.54, -15.6);
    baseYaw = Math.PI; // Facing South (+Z) straight toward SMA NEGERI 1 across the street!
    basePitch = -0.02;

    activeUpdate = (nowSec, dt) => {
      students.forEach((st) => {
        const u = (nowSec * st.speed + st.phase) % 1;
        const sx = THREE.MathUtils.lerp(st.start[0], st.end[0], u);
        const sz = THREE.MathUtils.lerp(st.start[1], st.end[1], u);
        st.mesh.position.set(sx, 0.02, sz);
        st.mesh.rotation.y = Math.atan2(st.end[0] - st.start[0], st.end[1] - st.start[1]);
        animateHumanoidWalk(st.mesh, nowSec * 5.8 + st.phase * 10, 0.72);
      });

      if (!walkDone) {
        const walkRate = dialogDone ? 0.22 : 0.095;
        prog = Math.min(1, prog + dt * walkRate);
        const p = walkCurve.getPointAt(prog);
        const tan = walkCurve.getTangentAt(prog).normalize();
        const bob = Math.sin(nowSec * 8.2) * 0.036;
        camera.position.set(p.x, 1.54 + bob, p.z);
        const targetYaw = Math.atan2(-tan.x, -tan.z);
        let diff = targetYaw - baseYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        baseYaw += diff * Math.min(1, dt * 3.8);
        camera.rotation.z = Math.cos(nowSec * 4.1) * 0.012; // Natural first-person walking sway!
        stepAcc += dt;
        if (stepAcc >= 0.45) {
          stepAcc = 0;
          playFootstep(false);
        }
        if (prog >= 1) {
          walkDone = true;
          camera.rotation.z = 0;
          tryNext();
        }
      }
      camera.rotation.y = baseYaw + lookOffX;
      camera.rotation.x = basePitch + lookOffY;
    };

    runAutoDialog(v.lines, () => {
      dialogDone = true;
      tryNext();
    });
  };

  // ---------- 3. TRUE FIRST-PERSON: TIDUR DI KAMAR TAMU + REN DI PINTU KAMAR TAMU ----------
  const startGuestRoomGoodnightScene = (v, next) => {
    clearScene();
    camera.rotation.z = 0;
    setHud(v.tag, '23:18');

    const s = new THREE.Scene();
    s.background = new THREE.Color(0x090a14);
    s.fog = new THREE.FogExp2(0x090a14, 0.042);
    const amb = new THREE.AmbientLight(0x8890bc, 0.48);
    s.add(amb);

    const house = buildRenHouse3D(s);
    house.roomLights.forEach((l) => { l.intensity = 0; });
    house.guestLight.intensity = 0.34;
    house.livingLight.intensity = 0.85; // Warm hallway backlight framing Ren right in the Kamar Tamu doorway!
    house.setRenDoorOpen(false);
    house.setGuestDoorOpen(true, true);

    // 3D Ren standing right at the open Kamar Tamu doorway (1.94, 0.02, 0.08) looking straight at Iko in bed!
    const ren = createRenHumanoid({ scale: 0.95 });
    ren.position.set(1.94, 0.02, 0.08);
    ren.rotation.y = Math.atan2(2.55 - 1.94, -2.55 - 0.08);
    setHumanoidPose(ren, 'stand');
    s.add(ren);

    activeScene = s;
    activeRen = ren;
    activeDispose = () => house.dispose?.();

    // TRUE first-person POV lying right on the pillow (2.55, 0.82, -2.56) — blanket visible at bottom of frame, looking straight at Ren in doorway!
    camera.position.set(2.55, 0.84, -2.54);
    baseYaw = Math.atan2(-(ren.position.x - camera.position.x), -(ren.position.z - camera.position.z));
    basePitch = 0.1;

    activeUpdate = (nowSec, dt) => {
      house.updateDoors(dt);
      if (ren.userData.rig?.torsoGroup) {
        ren.userData.rig.torsoGroup.position.y = 0.91 + Math.sin(nowSec * 2.1) * 0.006;
      }
      camera.rotation.y = baseYaw + lookOffX * 0.45;
      camera.rotation.x = basePitch + lookOffY * 0.35;
    };

    runAutoDialog(v.lines, () => {
      // Ren gently pulls the Kamar Tamu door shut + subtle lock click + Iko's eyelids close to black!
      playDoorCreakSfx();
      house.setGuestDoorOpen(false, false);
      safeTimeout(() => {
        playLockClickSfx(1);
        house.guestLight.intensity = 0.05;
        amb.intensity = 0.14;
        narrowEl?.classList.add('closing');
      }, 650);
      safeTimeout(() => {
        narrowEl?.classList.add('black');
      }, 1300);
      safeTimeout(() => {
        narrowEl?.classList.remove('closing', 'black');
        clearScene();
        running = false;
        onFinished?.();
      }, 2100);
    });
  };

  return {
    start() {
      running = true;
      const vignettes = bab5BandCData.ending6.epilogueVignettes || [];
      playDoorCreakSfx();
      safeTimeout(() => playLockClickSfx(1), 600);
      safeTimeout(() => playLockClickSfx(2), 850);
      safeTimeout(() => {
        startBaksoDinnerScene(vignettes[0], () => {
          startSchoolWalkFromRenKos(vignettes[1], () => {
            startGuestRoomGoodnightScene(vignettes[2], () => {});
          });
        });
      }, 1050);
    },
    isRunning() {
      return running && !!activeScene;
    },
    render(renderer, nowSec, dt) {
      if (!running || !activeScene) return false;
      if (refCamera && Math.abs(camera.aspect - refCamera.aspect) > 0.001) {
        camera.aspect = refCamera.aspect;
        camera.updateProjectionMatrix();
      }
      activeUpdate?.(nowSec, dt);
      camera.updateMatrixWorld(true);
      renderer.render(activeScene, camera);
      return true;
    },
    dispose() {
      running = false;
      window.removeEventListener('pointermove', onPointerMove);
      narrowEl?.classList.remove('closing', 'black');
      camera.rotation.z = 0;
      clearScene();
    },
  };
}
