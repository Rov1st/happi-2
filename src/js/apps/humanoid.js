import * as THREE from 'three';

const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.05, flatShading: true, ...opts });

/**
 * Proportional low-poly humanoid (~1.66m tall at scale 1.0) with structured shoulders, waist,
 * articulated arms & legs, clothing layers, hairstyles, and accessories.
 */
export function createHumanoid({
  shirtCol = 0xf5f7fa,
  pantsCol = 0x6f7c91,
  skinCol = 0xf5d6c1,
  hairCol = 0x241f26,
  shoeCol = 0x22252c,
  hairStyle = 'short', // 'short' | 'bob' | 'ponytail' | 'bun' | 'none'
  skirt = false,
  longSleeves = false,
  tieCol = null, // e.g. 0x67758c for SMA tie
  jacketCol = null, // open jacket / cardigan layer
  apronCol = null, // canteen / warung apron
  capCol = null, // baseball / security cap
  glasses = false,
  bagCol = null, // school backpack
  beltCol = 0x2a2d36,
  seated = false,
  scale = 1.0,
} = {}) {
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);

  const skinM = mat(skinCol, { roughness: 0.78 });
  const shirtM = mat(shirtCol);
  const pantsM = mat(pantsCol);
  const shoeM = mat(shoeCol, { roughness: 0.65 });
  const hairM = mat(hairCol, { roughness: 0.88 });
  const sleeveM = jacketCol ? mat(jacketCol) : shirtM;

  // --- PELVIS / HIPS (y = 0.82) ---
  const hips = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.18), pantsM);
  hips.position.y = 0.82;
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.045, 0.19), mat(beltCol));
  belt.position.y = 0.89;
  rig.add(hips, belt);

  // Optional pleated low-poly skirt
  let skirtMesh = null;
  if (skirt) {
    skirtMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.24, 0.42, 8), pantsM);
    skirtMesh.position.y = 0.68;
    rig.add(skirtMesh);
  }

  // --- UPPER TORSO (structured shoulders & tapered waist) ---
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.91;
  rig.add(torsoGroup);

  const waist = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.17), shirtM);
  waist.position.y = 0.09;
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.2), shirtM);
  chest.position.y = 0.3;
  const shoulders = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.08, 0.19), jacketCol ? mat(jacketCol) : shirtM);
  shoulders.position.y = 0.42;
  torsoGroup.add(waist, chest, shoulders);

  // Collar + SMA Tie / Badge
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.19), shirtM);
  collar.position.set(0, 0.46, 0.01);
  torsoGroup.add(collar);
  if (tieCol !== null) {
    const tieKnot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.03), mat(tieCol));
    tieKnot.position.set(0, 0.42, 0.11);
    const tieBody = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.25, 0.025), mat(tieCol));
    tieBody.position.set(0, 0.27, 0.11);
    const pocketBadge = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.06, 0.015), mat(0x4b6a9b));
    pocketBadge.position.set(0.1, 0.33, 0.105);
    torsoGroup.add(tieKnot, tieBody, pocketBadge);
  }

  // Optional open jacket / cardigan / black hoodie jacket
  if (jacketCol !== null) {
    const jM = mat(jacketCol);
    const jBack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.48, 0.07), jM);
    jBack.position.set(0, 0.22, -0.09);
    const jLeft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.47, 0.17), jM);
    jLeft.position.set(-0.135, 0.22, 0.03);
    const jRight = jLeft.clone();
    jRight.position.x = 0.135;
    torsoGroup.add(jBack, jLeft, jRight);
  }

  // Optional apron (Warung Bu Sari / Ibu Kantin)
  if (apronCol !== null) {
    const apM = mat(apronCol);
    const apBib = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.025), apM);
    apBib.position.set(0, 0.24, 0.115);
    const apSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.03), apM);
    apSkirt.position.set(0, -0.1, 0.115);
    torsoGroup.add(apBib, apSkirt);
  }

  // Optional school backpack
  if (bagCol !== null) {
    const bagM = mat(bagCol);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.15), bagM);
    pack.position.set(0, 0.22, -0.18);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.04), mat(0x2d3448));
    pocket.position.set(0, 0.15, -0.26);
    torsoGroup.add(pack, pocket);
  }

  // --- NECK & HEAD (faceted low-poly proportions) ---
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.48;
  torsoGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.09, 7), skinM);
  neck.position.y = 0.04;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.24, 0.21), skinM);
  head.position.y = 0.19;
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.06, 0.18), skinM);
  jaw.position.set(0, 0.085, 0.01);
  headGroup.add(neck, head, jaw);

  // Subtle low-poly eyes
  const eyeM = mat(0x1f1b24, { roughness: 0.4 });
  [-0.048, 0.048].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.024, 0.015), eyeM);
    eye.position.set(ex, 0.195, 0.106);
    headGroup.add(eye);
  });

  // Glasses accessory
  if (glasses) {
    const glM = mat(0x2a2d36, { metalness: 0.4, roughness: 0.3 });
    [-0.048, 0.048].forEach((gx) => {
      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.044, 0.016), glM);
      rim.position.set(gx, 0.198, 0.112);
      const lens = new THREE.Mesh(
        new THREE.BoxGeometry(0.048, 0.032, 0.018),
        new THREE.MeshBasicMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.55 }),
      );
      lens.position.set(gx, 0.198, 0.114);
      headGroup.add(rim, lens);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.012, 0.016), glM);
    bridge.position.set(0, 0.204, 0.112);
    headGroup.add(bridge);
  }

  // Hairstyles
  if (hairStyle !== 'none') {
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.09, 0.23), hairM);
    hairTop.position.set(0, 0.295, -0.005);
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.2, 0.07), hairM);
    hairBack.position.set(0, 0.2, -0.095);
    const hairSideL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.15, 0.16), hairM);
    hairSideL.position.set(-0.105, 0.22, -0.015);
    const hairSideR = hairSideL.clone();
    hairSideR.position.x = 0.105;
    headGroup.add(hairTop, hairBack, hairSideL, hairSideR);

    if (hairStyle === 'bob' || hairStyle === 'ponytail') {
      const sideLongL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.24, 0.13), hairM);
      sideLongL.position.set(-0.105, 0.15, -0.035);
      const sideLongR = sideLongL.clone();
      sideLongR.position.x = 0.105;
      const backLong = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.06), hairM);
      backLong.position.set(0, 0.13, -0.1);
      headGroup.add(sideLongL, sideLongR, backLong);
    }
    if (hairStyle === 'ponytail') {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.045), mat(0xf2a6c7));
      tie.position.set(0, 0.21, -0.14);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.24, 0.07), hairM);
      tail.position.set(0, 0.12, -0.175);
      tail.rotation.x = 0.22;
      headGroup.add(tie, tail);
    }
    if (hairStyle === 'bun') {
      const bun = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075, 0), hairM);
      bun.position.set(0, 0.26, -0.145);
      headGroup.add(bun);
    }
  }

  // Optional cap (baseball cap or security guard cap)
  if (capCol !== null) {
    const cM = mat(capCol);
    const dome = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.24), cM);
    dome.position.set(0, 0.315, 0);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 0.14), cM);
    visor.position.set(0, 0.275, 0.15);
    visor.rotation.x = 0.08;
    headGroup.add(dome, visor);
  }

  // --- ARTICULATED ARMS (pivoted at shoulders) ---
  const mkArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.26, 0.4, 0);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.1), sleeveM);
    upper.position.y = -0.11;
    const lower = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.24, 0.085),
      longSleeves || jacketCol ? sleeveM : skinM,
    );
    lower.position.y = -0.34;
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.08, 0.075), skinM);
    hand.position.y = -0.49;
    pivot.add(upper, lower, hand);
    torsoGroup.add(pivot);
    return pivot;
  };
  const leftArm = mkArm(-1);
  const rightArm = mkArm(1);

  // --- ARTICULATED LEGS (pivoted at hips) ---
  const mkLeg = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.095, 0.78, 0);
    const thigh = new THREE.Mesh(
      new THREE.BoxGeometry(0.125, 0.38, 0.13),
      skirt ? skinM : pantsM,
    );
    thigh.position.y = -0.19;
    const calfPivot = new THREE.Group();
    calfPivot.position.y = -0.38;
    const calf = new THREE.Mesh(
      new THREE.BoxGeometry(0.105, 0.34, 0.11),
      skirt ? mat(0xf5f5f5) : pantsM, // white socks if skirt!
    );
    calf.position.y = -0.17;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.085, 0.19), shoeM);
    shoe.position.set(0, -0.36, 0.035);
    calfPivot.add(calf, shoe);
    pivot.add(thigh, calfPivot);
    pivot.userData.calf = calfPivot;
    rig.add(pivot);
    return pivot;
  };
  const leftLeg = mkLeg(-1);
  const rightLeg = mkLeg(1);

  root.userData.rig = { root, rig, torsoGroup, headGroup, leftArm, rightArm, leftLeg, rightLeg, skirtMesh };
  root.scale.setScalar(scale);

  if (seated) setHumanoidPose(root, 'sit');
  return root;
}

export function setHumanoidPose(humanoid, pose = 'stand') {
  const r = humanoid?.userData?.rig;
  if (!r) return;
  if (pose === 'sit') {
    r.rig.position.y = -0.32;
    r.torsoGroup.rotation.x = 0.04;
    r.leftLeg.rotation.x = -Math.PI * 0.48;
    r.rightLeg.rotation.x = -Math.PI * 0.48;
    r.leftLeg.userData.calf.rotation.x = Math.PI * 0.48;
    r.rightLeg.userData.calf.rotation.x = Math.PI * 0.48;
    r.leftArm.rotation.x = -0.55;
    r.rightArm.rotation.x = -0.55;
    if (r.skirtMesh) r.skirtMesh.rotation.x = -0.35;
  } else if (pose === 'peek') {
    r.rig.position.y = 0;
    r.torsoGroup.rotation.x = 0.18;
    r.leftLeg.rotation.x = -0.06;
    r.rightLeg.rotation.x = 0.08;
    r.leftLeg.userData.calf.rotation.x = 0;
    r.rightLeg.userData.calf.rotation.x = 0;
    r.leftArm.rotation.x = -0.25;
    r.rightArm.rotation.x = -0.25;
  } else {
    r.rig.position.y = 0;
    r.torsoGroup.rotation.x = 0;
    r.leftLeg.rotation.x = 0;
    r.rightLeg.rotation.x = 0;
    r.leftLeg.userData.calf.rotation.x = 0;
    r.rightLeg.userData.calf.rotation.x = 0;
    r.leftArm.rotation.x = 0;
    r.rightArm.rotation.x = 0;
    if (r.skirtMesh) r.skirtMesh.rotation.x = 0;
  }
}

export function animateHumanoidWalk(humanoid, phase, amp = 0.65) {
  const r = humanoid?.userData?.rig;
  if (!r) return;
  const s = Math.sin(phase) * amp;
  r.rig.position.y = Math.abs(Math.cos(phase)) * 0.045;
  r.leftLeg.rotation.x = s;
  r.rightLeg.rotation.x = -s;
  r.leftLeg.userData.calf.rotation.x = Math.max(0, -s * 0.55);
  r.rightLeg.userData.calf.rotation.x = Math.max(0, s * 0.55);
  r.leftArm.rotation.x = -s * 0.72;
  r.rightArm.rotation.x = s * 0.72;
}
