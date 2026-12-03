import * as THREE from 'three';
import { intruderConfig } from '../../data/bab4-scenes.js';
import { createHumanoid, animateHumanoidWalk, animateHumanoidRun, setHumanoidPose } from './humanoid.js';
import {
  playSpatialFootstep,
  playWindowForcingSfx,
  playHeartbeat,
  playClick,
} from '../sound.js';

// Exact obstacle-free navigation graph matching Bab 4's 5-room house + wrap-around exterior yard!
const NAV_NODES = {
  kamar_win:     { x: -4.35, z: -1.65, next: ['kamar_mid', 'yard_back'] },
  kamar_mid:     { x: -2.3,  z: -1.65, next: ['kamar_win', 'kamar_door_in'] },
  kamar_door_in: { x: -0.65, z: -0.55, next: ['kamar_mid', 'lorong_west'] },
  lorong_west:   { x: 0.85,  z: -0.65, next: ['kamar_door_in', 'lorong_bend', 'lorong_mid'] },
  lorong_bend:   { x: 0.85,  z: -2.9,  next: ['lorong_west', 'dapur_entry'] },
  dapur_entry:   { x: 0.85,  z: -4.6,  next: ['lorong_bend', 'dapur_mid'] },
  dapur_mid:     { x: 0.45,  z: -6.15, next: ['dapur_entry'] },
  lorong_mid:    { x: 2.6,   z: -0.65, next: ['lorong_west', 'lorong_east', 'rg_arch'] },
  lorong_east:   { x: 4.2,   z: -0.65, next: ['lorong_mid', 'wc_door_in'] },
  wc_door_in:    { x: 4.2,   z: -2.3,  next: ['lorong_east', 'wc_mid'] },
  wc_mid:        { x: 3.9,   z: -3.25, next: ['wc_door_in'] },
  rg_arch:       { x: 2.6,   z: 1.0,   next: ['lorong_mid', 'rg_north', 'rg_east'] },
  rg_north:      { x: 1.1,   z: 1.35,  next: ['rg_arch', 'rg_west'] },
  rg_west:       { x: 1.1,   z: 3.6,   next: ['rg_north', 'rg_south'] },
  rg_south:      { x: 4.4,   z: 3.6,   next: ['rg_west', 'rg_east'] },
  rg_east:       { x: 5.5,   z: 1.85,  next: ['rg_arch', 'rg_south', 'yard_front'] },
  // Outdoor wrap-around yard loop (Front Door -> Front Yard -> South Side -> Backyard -> Kamar Window!)
  yard_front:    { x: 7.7,   z: 1.85,  next: ['rg_east', 'yard_se'] },
  yard_se:       { x: 7.7,   z: 6.35,  next: ['yard_front', 'yard_south'] },
  yard_south:    { x: 0.5,   z: 6.35,  next: ['yard_se', 'yard_sw'] },
  yard_sw:       { x: -6.8,  z: 6.35,  next: ['yard_south', 'yard_back'] },
  yard_back:     { x: -6.4,  z: -1.65, next: ['yard_sw', 'kamar_win'] },
};

const ROOM_WAYPOINT_MAP = {
  kamar: 'kamar_mid',
  lorong: 'lorong_mid',
  ruangKeluarga: 'rg_east',
  dapur: 'dapur_mid',
  wc: 'wc_mid',
  halaman: 'yard_south',
};

function nearestNodeId(x, z) {
  let best = 'lorong_mid';
  let bestD = Infinity;
  for (const [id, n] of Object.entries(NAV_NODES)) {
    const d = (n.x - x) ** 2 + (n.z - z) ** 2;
    if (d < bestD) {
      bestD = d;
      best = id;
    }
  }
  return best;
}

function findNavPath(fromX, fromZ, toX, toZ) {
  const start = nearestNodeId(fromX, fromZ);
  const goal = nearestNodeId(toX, toZ);
  if (start === goal) return [{ x: toX, z: toZ }];

  const queue = [[start]];
  const visited = new Set([start]);
  let found = null;
  while (queue.length) {
    const path = queue.shift();
    const cur = path[path.length - 1];
    if (cur === goal) {
      found = path;
      break;
    }
    for (const nb of NAV_NODES[cur].next) {
      if (!visited.has(nb)) {
        visited.add(nb);
        queue.push([...path, nb]);
      }
    }
  }
  if (!found) return [{ x: toX, z: toZ }];
  const pts = found.slice(1).map((id) => ({ x: NAV_NODES[id].x, z: NAV_NODES[id].z, id }));
  pts.push({ x: toX, z: toZ });
  return pts;
}

/**
 * Bab 4 Intruder Stealth AI (Bagian 6.4, 10.2, 11, 13)
 * PG, low-poly silhouette (no visible face), directional 3D footsteps, heartbeat proximity,
 * wall-occluded vision cone, noise investigation, patrol loops, give-up & flee states.
 */
export function createBab4Intruder({
  scene,
  doors,
  wallMeshes,
  onStateChange,
  onSpotted,
  onCaught,
  onGiveUp,
  onFleeDone,
  onHideCheckStart,
  onHideCheckSurvived,
  onWindowBroken,
}) {
  // Faceless dark silhouette humanoid (uses MeshStandardMaterial — obeys Blackout!)
  const mesh = createHumanoid({
    shirtCol: 0x0e1017,
    pantsCol: 0x0b0d14,
    skinCol: 0x15161e,
    hairCol: 0x090a0f,
    jacketCol: 0x0f111a,
    capCol: 0x08090e,
    longSleeves: true,
    scale: 1.02,
  });
  mesh.position.set(-5.8, 0, -1.65);
  mesh.visible = false;
  scene.add(mesh);

  let state = 'DORMANT';
  let stateTimer = 0;
  let initialChaseActive = false;
  let totalActiveElapsed = 0;
  let patrolIdx = 0;
  let patrolLoops = 0;
  let path = [];
  let walkPhase = 0;
  let stepAccum = 0;
  let heartAccum = 0;
  let forcingCreak2Done = false;
  let lostSightTimer = 0;
  let sightGraceTimer = 0;
  let spottedNotified = false;
  let debugGhost = false;
  let investigateTarget = null;
  let pendingHideTarget = null;
  let lastDistToPlayer = 99;
  let hideCheckCount = 0;
  let hideCheckCooldown = 0;
  let hideCheckExposed = false;

  const raycaster = new THREE.Raycaster();
  const originVec = new THREE.Vector3();
  const targetVec = new THREE.Vector3();
  const dirVec = new THREE.Vector3();

  const setState = (next) => {
    if (state === next) return;
    state = next;
    stateTimer = 0;
    onStateChange?.(state);
  };

  const openDoorIfNear = (ix, iz) => {
    doors.forEach((d) => {
      if (d.open) return;
      const c = d.collider;
      const cx = (c.minX + c.maxX) / 2;
      const cz = (c.minZ + c.maxZ) / 2;
      if (Math.hypot(ix - cx, iz - cz) < 1.15) {
        d.open = true;
        d.collider.active = false;
        playClick();
      }
    });
  };

  const toCameraLocal = (camera, wx, wz) => {
    const dx = wx - camera.position.x;
    const dz = wz - camera.position.z;
    const sinY = Math.sin(camera.rotation.y);
    const cosY = Math.cos(camera.rotation.y);
    // Right vector = (cosY, -sinY); Back vector = (sinY, cosY)
    const localX = dx * cosY - dz * sinY;
    const localZ = dx * sinY + dz * cosY;
    return [localX, localZ];
  };

  const hasLineOfSight = (camera) => {
    originVec.set(mesh.position.x, 1.48, mesh.position.z);
    targetVec.set(camera.position.x, 1.4, camera.position.z);
    dirVec.subVectors(targetVec, originVec);
    const dist = dirVec.length();
    if (dist < 0.01) return true;
    dirVec.divideScalar(dist);
    raycaster.set(originVec, dirVec);
    raycaster.far = dist - 0.15;
    const closedDoorMeshes = [];
    doors.forEach((d) => {
      if (!d.open) d.pivot.traverse((c) => { if (c.isMesh) closedDoorMeshes.push(c); });
    });
    const hits = raycaster.intersectObjects([...wallMeshes, ...closedDoorMeshes], false);
    return hits.length === 0;
  };

  const canSeePlayer = (camera, flashOn, isHiding) => {
    if (debugGhost || isHiding) return false;
    const dx = camera.position.x - mesh.position.x;
    const dz = camera.position.z - mesh.position.z;
    const dist = Math.hypot(dx, dz);
    const maxDist = flashOn ? intruderConfig.vision.withFlashlight : intruderConfig.vision.dark;
    if (dist > maxDist) return false;

    // Front vision cone check (±42°): CANNOT see behind his back!
    const fwdX = Math.sin(mesh.rotation.y);
    const fwdZ = Math.cos(mesh.rotation.y);
    const dot = (dx * fwdX + dz * fwdZ) / Math.max(0.001, dist);
    const minCos = Math.cos((intruderConfig.vision.coneDeg * Math.PI) / 180);

    if (dot < minCos) {
      // Behind the intruder: ONLY detects player if player shines flashlight directly onto his back!
      if (!flashOn) return false;
      const camFwdX = -Math.sin(camera.rotation.y);
      const camFwdZ = -Math.cos(camera.rotation.y);
      const toIntruderX = -dx / Math.max(0.001, dist);
      const toIntruderZ = -dz / Math.max(0.001, dist);
      const aimDot = camFwdX * toIntruderX + camFwdZ * toIntruderZ;
      if (aimDot < 0.86) return false;
    }

    return hasLineOfSight(camera);
  };

  const moveAlongPath = (dt, speed, camera, isRunning = false) => {
    if (!path.length) return true;
    const wp = path[0];
    const dx = wp.x - mesh.position.x;
    const dz = wp.z - mesh.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.22) {
      path.shift();
      return path.length === 0;
    }
    const step = Math.min(dist, speed * dt);
    mesh.position.x += (dx / dist) * step;
    mesh.position.z += (dz / dist) * step;

    const targetYaw = Math.atan2(dx, dz);
    let diff = targetYaw - mesh.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    mesh.rotation.y += diff * Math.min(1, dt * 8.5);

    openDoorIfNear(mesh.position.x, mesh.position.z);

    walkPhase += dt * (isRunning ? 13.5 : 7.4);
    if (isRunning) animateHumanoidRun(mesh, walkPhase);
    else animateHumanoidWalk(mesh, walkPhase, 0.7);

    stepAccum += dt;
    const stepInterval = isRunning ? 0.28 : 0.56;
    if (stepAccum >= stepInterval) {
      stepAccum = 0;
      const [lx, lz] = toCameraLocal(camera, mesh.position.x, mesh.position.z);
      playSpatialFootstep(lx, lz, isRunning);
    }
    return false;
  };

  const startNextPatrolWaypoint = () => {
    const wpKey = intruderConfig.waypoints[patrolIdx % intruderConfig.waypoints.length];
    const nodeId = ROOM_WAYPOINT_MAP[wpKey] || 'lorong_mid';
    const target = NAV_NODES[nodeId];
    path = findNavPath(mesh.position.x, mesh.position.z, target.x, target.z);
    patrolIdx += 1;
    if (patrolIdx > 0 && patrolIdx % intruderConfig.waypoints.length === 0) {
      patrolLoops += 1;
    }
  };

  return {
    startForcingWindow() {
      // Visible silhouette standing right outside Kamar Iko's West window forcing the latch!
      mesh.position.set(-5.68, 0, -1.65);
      mesh.rotation.y = Math.PI / 2;
      mesh.visible = !debugGhost;
      totalActiveElapsed = 0;
      patrolIdx = 0;
      patrolLoops = 0;
      path = [];
      forcingCreak2Done = false;
      spottedNotified = false;
      setState('FORCING_WINDOW');
      playWindowForcingSfx();
    },

    resetForCheckpoint(startState = 'IN_ROOM') {
      totalActiveElapsed = 0;
      patrolIdx = 0;
      patrolLoops = 0;
      initialChaseActive = false;
      spottedNotified = false;
      lostSightTimer = 0;
      investigateTarget = null;
      if (startState === 'DORMANT') {
        mesh.visible = false;
        mesh.position.set(-5.8, 0, -1.65);
        path = [];
        setState('DORMANT');
      } else {
        mesh.position.set(-4.35, 0, -1.65);
        mesh.rotation.y = Math.PI / 2;
        mesh.visible = !debugGhost;
        path = [{ x: -2.3, z: -1.65 }, { x: -0.9, z: -0.8 }];
        setState('IN_ROOM');
      }
    },

    hearNoise(x, z, radius) {
      if (
        state === 'DORMANT' ||
        state === 'FORCING_WINDOW' ||
        state === 'GIVE_UP' ||
        state === 'FLEE' ||
        state === 'HUNT'
      ) {
        return false;
      }
      const dist = Math.hypot(mesh.position.x - x, mesh.position.z - z);
      if (dist > radius) return false;
      investigateTarget = { x, z };
      path = findNavPath(mesh.position.x, mesh.position.z, x, z);
      setState('INVESTIGATE');
      return true;
    },

    triggerFlee() {
      if (state === 'DORMANT' || state === 'GIVE_UP' || state === 'FLEE') return;
      mesh.visible = !debugGhost;
      path = findNavPath(mesh.position.x, mesh.position.z, NAV_NODES.kamar_win.x, NAV_NODES.kamar_win.z);
      setState('FLEE');
    },

    // Triggered when player opens the front yard gate (loud security alarm -> relentless high-speed street pursuit!)
    triggerAlarmChase(camera) {
      if (state === 'GIVE_UP' || state === 'FLEE') return;
      mesh.visible = !debugGhost;
      // If intruder is far inside/dormant, burst out from the side yard corner so pursuit feels immediate & logical!
      const d = Math.hypot(camera.position.x - mesh.position.x, camera.position.z - mesh.position.z);
      if (state === 'DORMANT' || state === 'FORCING_WINDOW' || d > 9.5) {
        mesh.position.set(7.6, 0, 6.2);
      }
      setHumanoidPose(mesh, 'stand');
      path = [{ x: camera.position.x, z: camera.position.z }];
      setState('ALARM_HUNT');
    },

    // Scripted first hide encounter: intruder automatically knows & moves to investigate player's hiding spot!
    forceInvestigateSpot(x, z) {
      if (state === 'DORMANT' || state === 'GIVE_UP' || state === 'FLEE') return;
      if (state === 'FORCING_WINDOW') {
        pendingHideTarget = { x, z };
        return;
      }
      pendingHideTarget = null;
      investigateTarget = { x, z };
      path = findNavPath(mesh.position.x, mesh.position.z, x, z);
      setState('INVESTIGATE');
    },

    setDebugGhost(val) {
      debugGhost = !!val;
      if (state !== 'DORMANT' && state !== 'FORCING_WINDOW') {
        mesh.visible = !debugGhost;
      }
      return debugGhost;
    },

    getState() {
      return state;
    },

    getDebugInfo() {
      return {
        state,
        dist: lastDistToPlayer < 50 ? lastDistToPlayer.toFixed(1) : '-',
        loops: patrolLoops,
        maxLoops: intruderConfig.maxPatrolLoops,
        elapsed: Math.floor(totalActiveElapsed),
        ghost: debugGhost,
      };
    },

    update(dt, { camera, flashOn, isHiding = false, holdingBreath = false, gasping = false, frozen = false }) {
      if (frozen || state === 'DORMANT') {
        lastDistToPlayer = 99;
        return;
      }

      stateTimer += dt;
      if (hideCheckCooldown > 0) hideCheckCooldown = Math.max(0, hideCheckCooldown - dt);
      if (state !== 'GIVE_UP' && state !== 'FLEE') {
        totalActiveElapsed += dt;
      }

      lastDistToPlayer = Math.hypot(
        camera.position.x - mesh.position.x,
        camera.position.z - mesh.position.z,
      );

      // Heartbeat audio grows faster & louder when intruder is within 7m
      if (state !== 'FORCING_WINDOW' && state !== 'GIVE_UP' && state !== 'FLEE' && lastDistToPlayer < 7.0) {
        const proximity = Math.max(0, 1 - lastDistToPlayer / 7.0);
        const hbInterval = THREE.MathUtils.lerp(1.05, 0.42, proximity);
        heartAccum += dt;
        if (heartAccum >= hbInterval) {
          heartAccum = 0;
          playHeartbeat(0.25 + proximity * 0.75);
        }
      } else {
        heartAccum = 0;
      }

      // Check catch distance (<= 1.0m, fair play: never catches during FORCING_WINDOW / GIVE_UP / FLEE / debugGhost / hiding)
      if (
        !debugGhost &&
        (!isHiding || state === 'ALARM_HUNT') &&
        (state === 'IN_ROOM' || state === 'PATROL' || state === 'INVESTIGATE' || state === 'HUNT' || state === 'ALARM_HUNT') &&
        lastDistToPlayer <= intruderConfig.catchDistance
      ) {
        onCaught?.();
        return;
      }

      // If player is hiding and intruder arrives close (< 2.65m) during INVESTIGATE, PATROL, IN_ROOM, or initial HUNT -> SEARCH_HIDING!
      if (
        isHiding &&
        !debugGhost &&
        hideCheckCooldown <= 0 &&
        (state === 'INVESTIGATE' || state === 'PATROL' || state === 'IN_ROOM' || (state === 'HUNT' && initialChaseActive)) &&
        lastDistToPlayer < 2.65
      ) {
        hideCheckExposed = false;
        setState('SEARCH_HIDING');
        onHideCheckStart?.();
        return;
      }

      // Give-up timer / max patrol loops check (Bagian 6.4)
      if (
        (state === 'PATROL' || state === 'INVESTIGATE') &&
        (totalActiveElapsed >= intruderConfig.giveUpAfterSec || patrolLoops >= intruderConfig.maxPatrolLoops)
      ) {
        path = findNavPath(mesh.position.x, mesh.position.z, NAV_NODES.kamar_win.x, NAV_NODES.kamar_win.z);
        setState('GIVE_UP');
        return;
      }

      // Vision detection -> HUNT (with brief 0.45s reaction grace so accidental 0.1s flashlight clips aren't unfair!)
      if (state === 'IN_ROOM' || state === 'PATROL' || state === 'INVESTIGATE') {
        if (canSeePlayer(camera, flashOn, isHiding)) {
          sightGraceTimer += dt;
          if (sightGraceTimer >= 0.45) {
            sightGraceTimer = 0;
            investigateTarget = { x: camera.position.x, z: camera.position.z };
            path = findNavPath(mesh.position.x, mesh.position.z, camera.position.x, camera.position.z);
            lostSightTimer = 0;
            if (!spottedNotified) {
              spottedNotified = true;
              onSpotted?.();
            }
            setState('HUNT');
            return;
          }
        } else {
          sightGraceTimer = Math.max(0, sightGraceTimer - dt * 1.5);
        }
      }

      // State updates
      if (state === 'SEARCH_HIDING') {
        setHumanoidPose(mesh, 'stand');
        // Turn slowly toward hiding spot
        const dx = camera.position.x - mesh.position.x;
        const dz = camera.position.z - mesh.position.z;
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - mesh.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        mesh.rotation.y += diff * Math.min(1, dt * 4.5);

        // If player leaves hiding mid-check or turns flashlight on / gasps -> exposed!
        if (!isHiding) {
          setState('HUNT');
          return;
        }
        if (flashOn || gasping) {
          hideCheckExposed = true;
        }
        if (stateTimer >= intruderConfig.hideCheckDelaySec) {
          hideCheckCount += 1;
          hideCheckCooldown = 14.0;
          const firstSafe = hideCheckCount === 1 && !flashOn && !gasping;
          const safe = !hideCheckExposed && (holdingBreath || firstSafe);
          if (safe) {
            initialChaseActive = false;
            onHideCheckSurvived?.();
            startNextPatrolWaypoint();
            setState('PATROL');
          } else {
            onCaught?.();
          }
        }
        return;
      }
      if (state === 'FORCING_WINDOW') {
        // Animate visible silhouette outside Kamar window gripping & prying the frame!
        mesh.visible = !debugGhost;
        const r = mesh.userData.rig;
        if (r) {
          const pry = Math.sin(stateTimer * 7.5);
          r.rig.position.y = Math.abs(pry) * 0.03;
          r.torsoGroup.rotation.x = 0.24 + pry * 0.06;
          r.leftArm.rotation.x = -1.35 + pry * 0.22;
          r.rightArm.rotation.x = -1.45 - pry * 0.22;
          if (r.leftArm.userData.forearm) r.leftArm.userData.forearm.rotation.x = -0.65;
          if (r.rightArm.userData.forearm) r.rightArm.userData.forearm.rotation.x = -0.65;
        }
        if (!forcingCreak2Done && stateTimer >= 4.2) {
          forcingCreak2Done = true;
          playWindowForcingSfx();
        }
        if (stateTimer >= 8.5) {
          setHumanoidPose(mesh, 'stand');
          mesh.position.set(-4.35, 0, -1.65);
          mesh.rotation.y = Math.PI / 2;
          mesh.visible = !debugGhost;
          // Immediately knows player position & launches first-time chase until player hides & survives!
          initialChaseActive = true;
          investigateTarget = { x: camera.position.x, z: camera.position.z };
          path = findNavPath(mesh.position.x, mesh.position.z, camera.position.x, camera.position.z);
          lostSightTimer = 0;
          spottedNotified = true;
          onWindowBroken?.();
          onSpotted?.();
          setState('HUNT');
        }
        return;
      }

      if (state === 'IN_ROOM') {
        if (pendingHideTarget && stateTimer >= 2.2) {
          const tgt = pendingHideTarget;
          pendingHideTarget = null;
          investigateTarget = tgt;
          path = findNavPath(mesh.position.x, mesh.position.z, tgt.x, tgt.z);
          setState('INVESTIGATE');
          return;
        }
        const done = moveAlongPath(dt, intruderConfig.speed.patrol * 0.85, camera, false);
        if (done) {
          setHumanoidPose(mesh, 'stand');
          mesh.rotation.y += Math.sin(stateTimer * 1.4) * dt * 0.9;
        }
        if (stateTimer >= 12.0) {
          patrolIdx = 1; // already checked kamar -> start heading into lorong!
          startNextPatrolWaypoint();
          setState('PATROL');
        }
        return;
      }

      if (state === 'PATROL') {
        if (!path.length) startNextPatrolWaypoint();
        const done = moveAlongPath(dt, intruderConfig.speed.patrol, camera, false);
        if (done) {
          if (stateTimer > 1.2) {
            stateTimer = 0;
            startNextPatrolWaypoint();
          }
        }
        return;
      }

      if (state === 'INVESTIGATE') {
        const done = moveAlongPath(dt, intruderConfig.speed.patrol * 1.22, camera, false);
        if (done) {
          setHumanoidPose(mesh, 'stand');
          mesh.rotation.y += Math.sin(stateTimer * 2.1) * dt * 1.4;
          if (stateTimer >= intruderConfig.hideCheckDelaySec) {
            spottedNotified = false;
            startNextPatrolWaypoint();
            setState('PATROL');
          }
        } else {
          stateTimer = 0;
        }
        return;
      }

      if (state === 'HUNT') {
        if (initialChaseActive || canSeePlayer(camera, flashOn, isHiding)) {
          lostSightTimer = 0;
          investigateTarget = { x: camera.position.x, z: camera.position.z };
          // Refresh path periodically toward player's live spot
          if (stateTimer >= 0.45 || !path.length) {
            stateTimer = 0;
            path = findNavPath(mesh.position.x, mesh.position.z, camera.position.x, camera.position.z);
          }
        } else {
          lostSightTimer += dt;
          if (lostSightTimer >= 2.6) {
            if (investigateTarget) {
              path = findNavPath(mesh.position.x, mesh.position.z, investigateTarget.x, investigateTarget.z);
            }
            setState('INVESTIGATE');
            return;
          }
        }
        moveAlongPath(dt, intruderConfig.speed.hunt, camera, true);
        return;
      }

      if (state === 'ALARM_HUNT') {
        // Relentless fast sprint (3.25 m/s) straight out through the open gate onto the street after Iko!
        const playerOutOnStreet = camera.position.x > 8.6;
        if (playerOutOnStreet && mesh.position.x < 8.6) {
          path = [{ x: 8.75, z: 2.68 }, { x: camera.position.x, z: camera.position.z }];
        } else {
          path = [{ x: camera.position.x, z: camera.position.z }];
        }
        moveAlongPath(dt, 3.25, camera, true);
        return;
      }

      if (state === 'GIVE_UP') {
        const done = moveAlongPath(dt, intruderConfig.speed.patrol * 1.1, camera, false);
        if (done) {
          mesh.visible = false;
          playWindowForcingSfx();
          setState('DORMANT');
          onGiveUp?.();
        }
        return;
      }

      if (state === 'FLEE') {
        const done = moveAlongPath(dt, intruderConfig.speed.hunt * 1.15, camera, true);
        if (done) {
          mesh.visible = false;
          playWindowForcingSfx();
          setState('DORMANT');
          onFleeDone?.();
        }
      }
    },
  };
}
