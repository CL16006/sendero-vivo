import * as THREE from 'three';
import { ProceduralTextures } from './textures';
import { ClueType, InteractableKind, SampleType } from './types';

export interface ExplorerRig {
  root: THREE.Group;
  hips: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  leftFoot: THREE.Group;
  rightFoot: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  scannerBeam: THREE.Mesh;
  contactShadow: THREE.Mesh;
}

export interface AnimalLegJoint {
  hip: THREE.Group;
  knee?: THREE.Group;
  side: -1 | 1;
  isFront?: boolean;
  baseRotX?: number;
  baseRotY?: number;
  baseRotZ?: number;
  kneeBaseRotX?: number;
}

export interface AnimalLocomotionRig {
  kind: 'quadruped' | 'hop' | 'wader' | 'reptile' | 'crab' | 'butterfly';
  bodyRig: THREE.Group;
  baseBodyY: number;
  headPivot?: THREE.Object3D;
  tailPivot?: THREE.Group;
  legs: AnimalLegJoint[];
  clawPivot?: THREE.Group;
  wingLeft?: THREE.Group;
  wingRight?: THREE.Group;
  contactShadow?: THREE.Mesh;
}

function createAnimalContactShadow(
  textures: ProceduralTextures,
  size: number,
  opacity = 0.42,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(size, size);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity,
  });
  const shadow = new THREE.Mesh(geo, mat);
  shadow.position.y = 0.03;
  return shadow;
}

export function createExplorerCharacter(textures: ProceduralTextures): ExplorerRig {
  const root = new THREE.Group();

  const shadowGeo = new THREE.PlaneGeometry(1.45, 1.45);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.48,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  // Tailored material palette with distinct roughness contrast
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x422a1d, roughness: 0.78, metalness: 0.06 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x1f2421, roughness: 0.94, metalness: 0.0 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2f3e36, roughness: 0.88, metalness: 0.0 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0xc97435, roughness: 0.72, metalness: 0.04 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xede6d8, roughness: 0.84, metalness: 0.0 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0x247a63, roughness: 0.8, metalness: 0.0 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x2b5540, roughness: 0.68, metalness: 0.06 });
  const strapMat = new THREE.MeshStandardMaterial({ color: 0x543825, roughness: 0.78, metalness: 0.05 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9ab4e, roughness: 0.24, metalness: 0.88 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xdca580, roughness: 0.56, metalness: 0.0 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.76, metalness: 0.02 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x7c6047, roughness: 0.84, metalness: 0.0 });
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.1,
    metalness: 0.1,
    clearcoat: 1.0,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.75,
  });

  // Hips / Pelvis root at natural human hip height (0.88 m -> boots rest flush at y = 0.00)
  const hips = new THREE.Group();
  hips.position.y = 0.88;
  root.add(hips);

  const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.12, 8, 14), pantsMat);
  pelvis.rotation.z = Math.PI / 2;
  pelvis.scale.set(0.85, 1.0, 0.78);
  pelvis.position.y = 0.01;
  pelvis.castShadow = true;
  hips.add(pelvis);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.172, 0.065, 18), strapMat);
  belt.scale.set(1.02, 1, 0.74);
  belt.position.y = 0.07;
  hips.add(belt);

  const buckle = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.025, 12), brassMat);
  buckle.rotation.x = Math.PI / 2;
  buckle.position.set(0, 0.07, 0.128);
  hips.add(buckle);

  const sidePouch = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.055, 6, 10), strapMat);
  sidePouch.position.set(-0.175, 0.03, 0.02);
  hips.add(sidePouch);

  // Articulated legs: hip -> thigh -> knee -> calf -> ankle -> sculpted boot
  const thighProfile = [
    new THREE.Vector2(0.058, 0.0),
    new THREE.Vector2(0.068, 0.1),
    new THREE.Vector2(0.088, 0.28),
    new THREE.Vector2(0.095, 0.39),
    new THREE.Vector2(0.075, 0.42),
  ];
  const thighGeo = new THREE.LatheGeometry(thighProfile, 14);
  thighGeo.translate(0, -0.41, 0);

  const calfProfile = [
    new THREE.Vector2(0.048, 0.0),
    new THREE.Vector2(0.056, 0.1),
    new THREE.Vector2(0.074, 0.24),
    new THREE.Vector2(0.066, 0.34),
    new THREE.Vector2(0.058, 0.37),
  ];
  const calfGeo = new THREE.LatheGeometry(calfProfile, 14);
  calfGeo.translate(0, -0.37, 0);

  function buildArticulatedLeg(xOffset: number) {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, -0.02, 0);

    const hipCap = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), pantsMat);
    legPivot.add(hipCap);

    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    thigh.castShadow = true;
    legPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.y = -0.39;
    legPivot.add(kneePivot);

    const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.064, 12, 10), pantsMat);
    kneePivot.add(kneeJoint);

    const calf = new THREE.Mesh(calfGeo, pantsMat);
    calf.castShadow = true;
    kneePivot.add(calf);

    const footPivot = new THREE.Group();
    footPivot.position.y = -0.36;
    kneePivot.add(footPivot);

    const bootCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 0.09, 12), bootMat);
    bootCuff.position.y = -0.02;
    bootCuff.castShadow = true;
    footPivot.add(bootCuff);

    const bootUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.13, 8, 12), bootMat);
    bootUpper.rotation.x = Math.PI / 2;
    bootUpper.scale.set(1.06, 1.0, 0.86);
    bootUpper.position.set(0, -0.065, 0.055);
    bootUpper.castShadow = true;
    footPivot.add(bootUpper);

    const bootSole = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.135, 6, 12), soleMat);
    bootSole.rotation.x = Math.PI / 2;
    bootSole.scale.set(1.1, 1.0, 0.48);
    bootSole.position.set(0, -0.088, 0.055);
    footPivot.add(bootSole);

    return { legPivot, kneePivot, footPivot };
  }

  const leftLegBuilt = buildArticulatedLeg(-0.115);
  const rightLegBuilt = buildArticulatedLeg(0.115);
  hips.add(leftLegBuilt.legPivot, rightLegBuilt.legPivot);

  // Sculpted Torso pivoted at waist above hips
  const torso = new THREE.Group();
  torso.position.y = 0.08;
  hips.add(torso);

  const torsoProfile = [
    new THREE.Vector2(0.152, 0.0),
    new THREE.Vector2(0.142, 0.12),
    new THREE.Vector2(0.178, 0.34),
    new THREE.Vector2(0.195, 0.48),
    new THREE.Vector2(0.165, 0.56),
    new THREE.Vector2(0.072, 0.6),
  ];
  const shirtGeo = new THREE.LatheGeometry(torsoProfile, 18);
  const shirtChest = new THREE.Mesh(shirtGeo, shirtMat);
  shirtChest.scale.set(1.02, 1.0, 0.68);
  shirtChest.castShadow = true;
  torso.add(shirtChest);

  // Tailored Field Vest wrapping torso with open front chest silhouette
  const vestGeo = new THREE.CylinderGeometry(0.206, 0.168, 0.47, 18, 1, false, 0.38, Math.PI * 2 - 0.76);
  const vest = new THREE.Mesh(vestGeo, vestMat);
  vest.scale.set(1.03, 1.0, 0.72);
  vest.position.y = 0.27;
  vest.castShadow = true;
  torso.add(vest);

  // Vest shoulder lapels & chest pocket accent
  for (const side of [-1, 1]) {
    const lapel = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.24, 6, 10), vestMat);
    lapel.position.set(side * 0.082, 0.36, 0.125);
    lapel.rotation.z = side * -0.14;
    lapel.rotation.x = -0.15;
    torso.add(lapel);
  }
  const pocket = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.055, 4, 8), strapMat);
  pocket.rotation.z = Math.PI / 2;
  pocket.position.set(-0.115, 0.35, 0.115);
  torso.add(pocket);

  // Soft expedition scarf around collar
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.032, 10, 18), scarfMat);
  scarf.rotation.x = Math.PI / 2 + 0.12;
  scarf.position.set(0, 0.585, 0.01);
  torso.add(scarf);

  const scarfTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.11, 6, 8), scarfMat);
  scarfTail.position.set(0.035, 0.51, 0.105);
  scarfTail.rotation.set(-0.32, 0, -0.22);
  torso.add(scarfTail);

  // Contoured Expedition Backpack (rounded organic shells, zero boxes)
  const packBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.22, 10, 14), packMat);
  packBody.scale.set(1.12, 1.0, 0.68);
  packBody.position.set(0, 0.33, -0.2);
  packBody.castShadow = true;
  torso.add(packBody);

  const packFlap = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 10), packMat);
  packFlap.scale.set(1.12, 0.52, 0.72);
  packFlap.position.set(0, 0.46, -0.19);
  packFlap.castShadow = true;
  torso.add(packFlap);

  const bedroll = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.26, 8, 12), hatMat);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 0.54, -0.19);
  bedroll.castShadow = true;
  torso.add(bedroll);

  for (const side of [-1, 1]) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.022, 8, 16, Math.PI * 1.15), strapMat);
    strap.rotation.y = Math.PI / 2;
    strap.rotation.z = 0.25;
    strap.position.set(side * 0.115, 0.39, -0.02);
    torso.add(strap);
  }

  const packBuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.025, 10), brassMat);
  packBuckle.rotation.x = Math.PI / 2;
  packBuckle.position.set(0, 0.39, -0.305);
  torso.add(packBuckle);

  const canteen = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.08, 6, 10), brassMat);
  canteen.position.set(0.175, 0.25, -0.19);
  canteen.rotation.z = -0.18;
  torso.add(canteen);

  // Articulated Neck & Sculpted Head
  const head = new THREE.Group();
  head.position.set(0, 0.6, 0.01);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.068, 0.14, 12), skinMat);
  neck.position.set(0, 0.05, 0.01);
  neck.rotation.x = 0.08;
  head.add(neck);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.158, 18, 16), skinMat);
  cranium.scale.set(0.95, 1.08, 1.0);
  cranium.position.set(0, 0.21, 0.02);
  cranium.castShadow = true;
  head.add(cranium);

  // Subtle jaw/chin taper for natural face profile
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.092, 12, 10), skinMat);
  chin.scale.set(0.9, 0.85, 0.92);
  chin.position.set(0, 0.135, 0.062);
  head.add(chin);

  // Hair cap & soft back/side hair volume
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.164, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hairCap.position.set(0, 0.225, 0.01);
  hairCap.rotation.x = -0.22;
  head.add(hairCap);

  const hairBack = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.09, 6, 10), hairMat);
  hairBack.position.set(0, 0.15, -0.115);
  hairBack.rotation.x = 0.35;
  head.add(hairBack);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), skinMat);
    ear.scale.set(0.55, 1.0, 0.8);
    ear.position.set(side * 0.148, 0.2, 0.01);
    head.add(ear);
  }

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.05, 8), skinMat);
  nose.rotation.x = Math.PI / 2 - 0.15;
  nose.position.set(0, 0.195, 0.175);
  head.add(nose);

  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15 });
  for (const side of [-1, 1]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), scleraMat);
    sclera.scale.set(1.0, 1.1, 0.6);
    sclera.position.set(side * 0.056, 0.222, 0.148);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), pupilMat);
    pupil.position.set(side * 0.056, 0.222, 0.16);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.036, 4, 6), hairMat);
    brow.rotation.z = Math.PI / 2 + side * 0.08;
    brow.position.set(side * 0.056, 0.256, 0.148);
    head.add(sclera, pupil, brow);
  }

  // Sculpted Curved Explorer Hat (LatheGeometry with natural rolled brim & pinched crown)
  const brimProfile = [
    new THREE.Vector2(0.14, 0.015),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.30, 0.012),
    new THREE.Vector2(0.34, 0.036),
  ];
  const brimGeo = new THREE.LatheGeometry(brimProfile, 24);
  const hatBrim = new THREE.Mesh(brimGeo, hatMat);
  hatBrim.scale.set(0.96, 1.0, 1.08);
  hatBrim.position.set(0, 0.305, 0.02);
  hatBrim.rotation.x = -0.08;
  hatBrim.castShadow = true;
  head.add(hatBrim);

  const crownProfile = [
    new THREE.Vector2(0.162, 0.0),
    new THREE.Vector2(0.152, 0.06),
    new THREE.Vector2(0.128, 0.125),
    new THREE.Vector2(0.08, 0.145),
    new THREE.Vector2(0.0, 0.132),
  ];
  const crownGeo = new THREE.LatheGeometry(crownProfile, 20);
  const hatCrown = new THREE.Mesh(crownGeo, hatMat);
  hatCrown.scale.set(0.95, 1.0, 1.08);
  hatCrown.position.set(0, 0.315, 0.018);
  hatCrown.rotation.x = -0.08;
  hatCrown.castShadow = true;
  head.add(hatCrown);

  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.164, 0.038, 20), strapMat);
  hatBand.scale.set(0.95, 1.0, 1.08);
  hatBand.position.set(0, 0.335, 0.018);
  hatBand.rotation.x = -0.08;
  head.add(hatBand);

  // Articulated Arms: shoulder -> upper arm -> elbow -> forearm -> hand
  function buildArticulatedArm(side: -1 | 1, withScanner: boolean) {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * 0.225, 0.51, 0);

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.066, 12, 10), shirtMat);
    shoulderPivot.add(deltoid);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.18, 8, 10), shirtMat);
    upperArm.position.y = -0.12;
    upperArm.castShadow = true;
    shoulderPivot.add(upperArm);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 8, 12), shirtMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.22;
    shoulderPivot.add(cuff);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.y = -0.25;
    shoulderPivot.add(elbowPivot);

    const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), skinMat);
    elbowPivot.add(elbowCap);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.17, 8, 10), skinMat);
    forearm.position.y = -0.115;
    forearm.castShadow = true;
    elbowPivot.add(forearm);

    const wristBand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.032, 10), strapMat);
    wristBand.position.y = -0.205;
    elbowPivot.add(wristBand);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 10), skinMat);
    hand.scale.set(0.85, 1.15, 0.95);
    hand.position.y = -0.245;
    elbowPivot.add(hand);

    if (withScanner) {
      const scannerGrip = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.09, 6, 10), strapMat);
      scannerGrip.position.set(0, -0.26, 0.035);
      scannerGrip.rotation.x = 0.35;
      elbowPivot.add(scannerGrip);

      const scannerHead = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.075, 8, 12), brassMat);
      scannerHead.position.set(0, -0.295, 0.045);
      elbowPivot.add(scannerHead);

      const scannerLens = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), lensMat);
      scannerLens.position.set(0, -0.35, 0.045);
      elbowPivot.add(scannerLens);
    }

    return { shoulderPivot, elbowPivot };
  }

  const leftArmBuilt = buildArticulatedArm(-1, false);
  const rightArmBuilt = buildArticulatedArm(1, true);
  torso.add(leftArmBuilt.shoulderPivot, rightArmBuilt.shoulderPivot);

  // Volumetric scanner beam aligned directly with the handheld scanner lens axis
  const beamGeo = new THREE.ConeGeometry(1.15, 3.4, 20, 1, true);
  beamGeo.translate(0, -1.7, 0);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const scannerBeam = new THREE.Mesh(beamGeo, beamMat);
  scannerBeam.position.set(0, -0.35, 0.045);
  scannerBeam.visible = false;
  rightArmBuilt.elbowPivot.add(scannerBeam);

  return {
    root,
    hips,
    leftLeg: leftLegBuilt.legPivot,
    rightLeg: rightLegBuilt.legPivot,
    leftKnee: leftLegBuilt.kneePivot,
    rightKnee: rightLegBuilt.kneePivot,
    leftFoot: leftLegBuilt.footPivot,
    rightFoot: rightLegBuilt.footPivot,
    torso,
    head,
    leftArm: leftArmBuilt.shoulderPivot,
    rightArm: rightArmBuilt.shoulderPivot,
    leftElbow: leftArmBuilt.elbowPivot,
    rightElbow: rightArmBuilt.elbowPivot,
    scannerBeam,
    contactShadow,
  };
}

export function createResearchCamp(textures: ProceduralTextures): THREE.Group {
  const camp = new THREE.Group();

  const timberMat = new THREE.MeshStandardMaterial({ map: textures.bark, color: 0x8b674b, roughness: 0.85 });
  const plankMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.78 });
  const canvasMat = new THREE.MeshStandardMaterial({
    color: 0xe9e0cc,
    roughness: 0.9,
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.85 });
  const solarMat = new THREE.MeshPhysicalMaterial({
    map: textures.solarPanel,
    roughness: 0.15,
    metalness: 0.2,
    clearcoat: 1.0,
  });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.35, 5.4), plankMat);
  deck.position.y = 0.175;
  deck.receiveShadow = true;
  deck.castShadow = true;
  camp.add(deck);

  for (const [px, pz] of [
    [-3.0, -2.3],
    [3.0, -2.3],
    [-3.0, 2.3],
    [3.0, 2.3],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.1, 10), timberMat);
    post.position.set(px, 1.7, pz);
    post.castShadow = true;
    camp.add(post);
  }

  const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 5.8), canvasMat);
  roofLeft.position.set(-1.65, 3.5, 0);
  roofLeft.rotation.z = 0.28;
  roofLeft.castShadow = true;
  camp.add(roofLeft);

  const roofRight = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 5.8), canvasMat);
  roofRight.position.set(1.65, 3.5, 0);
  roofRight.rotation.z = -0.28;
  roofRight.castShadow = true;
  camp.add(roofRight);

  const solar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 1.6), solarMat);
  solar.position.set(1.6, 3.6, 0.8);
  solar.rotation.z = -0.28;
  camp.add(solar);

  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 1.1), plankMat);
  tableTop.position.set(-0.6, 1.15, -0.6);
  tableTop.castShadow = true;
  camp.add(tableTop);

  for (const [lx, lz] of [
    [-1.55, -1.02],
    [0.35, -1.02],
    [-1.55, -0.18],
    [0.35, -0.18],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.1), timberMat);
    leg.position.set(lx, 0.75, lz);
    leg.castShadow = true;
    camp.add(leg);
  }

  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 0.75), plankMat);
  crate.position.set(1.8, 0.68, -1.2);
  crate.castShadow = true;
  camp.add(crate);

  const lanternPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.4, 8), metalMat);
  lanternPole.position.set(3.6, 1.2, 2.7);
  camp.add(lanternPole);

  const lanternLamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
  );
  lanternLamp.position.set(3.6, 2.45, 2.7);
  camp.add(lanternLamp);

  camp.userData.roofMaterials = [canvasMat, solarMat];
  camp.userData.roofMeshes = [roofLeft, roofRight, solar];
  return camp;
}

export function createWetlandDock(textures: ProceduralTextures): THREE.Group {
  const dock = new THREE.Group();
  const plankMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.82 });
  const postMat = new THREE.MeshStandardMaterial({ map: textures.bark, color: 0x5c4033, roughness: 0.9 });

  const walkway = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 9.6), plankMat);
  walkway.position.set(0, 0.62, 0);
  walkway.castShadow = true;
  walkway.receiveShadow = true;
  dock.add(walkway);

  for (let z = -4.0; z <= 4.0; z += 2.0) {
    for (const x of [-1.15, 1.15]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.0, 8), postMat);
      piling.position.set(x, 0.1, z);
      piling.castShadow = true;
      dock.add(piling);
    }
  }

  return dock;
}

export function createAncientRuins(textures: ProceduralTextures): THREE.Group {
  const ruins = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.carvedStone, roughness: 0.88, metalness: 0.05 });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.95 });

  const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 4.6, 1.2), stoneMat);
  leftPillar.position.set(-2.2, 2.3, 0);
  leftPillar.castShadow = true;
  leftPillar.receiveShadow = true;
  ruins.add(leftPillar);

  const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 4.6, 1.2), stoneMat);
  rightPillar.position.set(2.2, 2.3, 0);
  rightPillar.castShadow = true;
  rightPillar.receiveShadow = true;
  ruins.add(rightPillar);

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.95, 1.4), stoneMat);
  lintel.position.set(0, 4.9, 0);
  lintel.castShadow = true;
  lintel.receiveShadow = true;
  ruins.add(lintel);

  const mossCap = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.24, 1.2), mossMat);
  mossCap.position.set(-0.3, 5.45, 0);
  ruins.add(mossCap);

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.2, 0.9, 8), stoneMat);
  pedestal.position.set(0, 0.45, 2.4);
  pedestal.castShadow = true;
  ruins.add(pedestal);

  // Bioluminescent carved runes & moss mushrooms activated as Claro Ancestral heals
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0x5eead4,
    emissive: 0x2dd4bf,
    emissiveIntensity: 0.15,
    roughness: 0.35,
  });
  const runesGroup = new THREE.Group();
  runesGroup.name = 'ruinBioluminescentRunes';
  for (const px of [-2.2, 2.2]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.18, 1.24), runeMat);
    band.position.set(px, 2.75, 0);
    runesGroup.add(band);
  }
  const lintelRune = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), runeMat);
  lintelRune.position.set(0, 4.9, 0.68);
  runesGroup.add(lintelRune);
  ruins.add(runesGroup);

  const mushGroup = new THREE.Group();
  mushGroup.name = 'ruinGlowMushrooms';
  const mushMat = new THREE.MeshStandardMaterial({
    color: 0xa78bfa,
    emissive: 0x8b5cf6,
    emissiveIntensity: 0.2,
    roughness: 0.4,
  });
  for (const [mx, mz, ms] of [
    [-2.8, 0.85, 1.0],
    [-1.4, 1.15, 0.78],
    [1.6, 1.0, 0.9],
    [2.7, -0.75, 0.85],
  ]) {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.22 * ms, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      mushMat,
    );
    cap.position.set(mx, 0.22 * ms, mz);
    mushGroup.add(cap);
  }
  ruins.add(mushGroup);

  return ruins;
}

/** Small translucent underwater fish school for the restored Wetland Lagoon. */
export function createLagoonFishSchool(): THREE.Group {
  const school = new THREE.Group();
  const bodyGeo = new THREE.ConeGeometry(0.11, 0.42, 6);
  bodyGeo.rotateX(Math.PI / 2);
  const tailGeo = new THREE.ConeGeometry(0.08, 0.18, 4);
  tailGeo.rotateX(-Math.PI / 2);
  tailGeo.translate(0, 0, -0.24);
  const fishMat = new THREE.MeshStandardMaterial({
    color: 0x99f6e4,
    roughness: 0.3,
    metalness: 0.15,
  });

  for (let i = 0; i < 10; i++) {
    const fish = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, fishMat);
    const tail = new THREE.Mesh(tailGeo, fishMat);
    fish.add(body, tail);
    school.add(fish);
  }
  school.visible = false;
  return school;
}

/** Pioneer lava fern clusters growing on lower volcanic slopes as restoration advances. */
export function createVolcanoPioneerFerns(
  groundHeightAt: (x: number, z: number) => number,
): THREE.Group {
  const ferns = new THREE.Group();
  const frondGeo = new THREE.ConeGeometry(0.32, 0.95, 5);
  frondGeo.translate(0, 0.45, 0);
  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x65a30d,
    roughness: 0.75,
  });

  const spots: Array<[number, number]> = [
    [54, -52],
    [60, -44],
    [48, -64],
    [66, -38],
    [92, -46],
    [102, -62],
    [50, -82],
    [98, -94],
  ];

  for (const [fx, fz] of spots) {
    const cluster = new THREE.Group();
    for (let f = 0; f < 4; f++) {
      const frond = new THREE.Mesh(frondGeo, frondMat);
      const ang = (f / 4) * Math.PI * 2;
      frond.rotation.z = 0.42;
      frond.rotation.y = ang;
      cluster.add(frond);
    }
    cluster.position.set(fx, groundHeightAt(fx, fz) - 0.05, fz);
    ferns.add(cluster);
  }
  ferns.visible = false;
  return ferns;
}

export function createAlpineWatchtower(textures: ProceduralTextures): THREE.Group {
  const tower = new THREE.Group();
  const timberMat = new THREE.MeshStandardMaterial({ map: textures.bark, color: 0x6b4b35, roughness: 0.88 });
  const plankMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.75 });

  for (const [lx, lz] of [
    [-1.4, -1.4],
    [1.4, -1.4],
    [-1.4, 1.4],
    [1.4, 1.4],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 6.2, 8), timberMat);
    leg.position.set(lx, 3.1, lz);
    leg.castShadow = true;
    tower.add(leg);
  }

  const platform = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 3.8), plankMat);
  platform.position.y = 4.6;
  platform.castShadow = true;
  platform.receiveShadow = true;
  tower.add(platform);

  const rail = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 0.12), plankMat);
  rail.position.set(0, 5.4, 1.85);
  const rail2 = rail.clone();
  rail2.position.z = -1.85;
  tower.add(rail, rail2);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.1, 1.8, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 7.0;
  roof.castShadow = true;
  tower.add(roof);

  return tower;
}

export function createCoastalBeaconPier(textures: ProceduralTextures): THREE.Group {
  const pier = new THREE.Group();
  const plankMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.85 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.basaltStone, roughness: 0.9 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.6,
    roughness: 0.15,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.2, 1.4, 10), stoneMat);
  base.position.y = 0.7;
  base.castShadow = true;
  pier.add(base);

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.35, 5.2, 12), whiteMat);
  tower.position.y = 4.0;
  tower.castShadow = true;
  pier.add(tower);

  const lanternRoom = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.9, 12), beaconMat);
  lanternRoom.position.y = 6.9;
  pier.add(lanternRoom);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.9, 12), stoneMat);
  cap.position.y = 7.75;
  pier.add(cap);

  const walkway = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.2, 7.2), plankMat);
  walkway.position.set(4.5, 0.9, 0);
  walkway.castShadow = true;
  pier.add(walkway);

  return pier;
}

export function createBasaltColumnCluster(textures: ProceduralTextures): THREE.Group {
  const cluster = new THREE.Group();
  const basaltMat = new THREE.MeshStandardMaterial({
    map: textures.basaltStone,
    roughness: 0.88,
    metalness: 0.08,
  });

  const cols = [
    [0, 0, 1.1, 4.4],
    [1.3, 0.7, 0.95, 3.2],
    [-1.2, 0.6, 1.0, 3.7],
    [0.5, -1.2, 0.9, 2.8],
    [-0.9, -1.0, 0.85, 2.4],
  ];
  for (const [cx, cz, r, h] of cols) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, h, 6), basaltMat);
    col.position.set(cx, h * 0.5, cz);
    col.castShadow = true;
    col.receiveShadow = true;
    cluster.add(col);
  }

  return cluster;
}

export function createVolcanoFumarole(textures: ProceduralTextures): THREE.Group {
  const fumarole = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({ map: textures.basaltStone, roughness: 0.92 });
  const sulfurMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    emissive: 0xca8a04,
    emissiveIntensity: 0.35,
    roughness: 0.72,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xfb923c,
    emissive: 0xf97316,
    emissiveIntensity: 1.4,
    roughness: 0.3,
  });

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.05, 0.55, 9), rockMat);
  rim.position.y = 0.25;
  rim.castShadow = true;
  rim.receiveShadow = true;
  fumarole.add(rim);

  const sulfurCap = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.14, 7, 12), sulfurMat);
  sulfurCap.rotation.x = Math.PI / 2;
  sulfurCap.position.y = 0.52;
  fumarole.add(sulfurCap);

  const throat = new THREE.Mesh(new THREE.CircleGeometry(0.45, 12), glowMat);
  throat.rotation.x = -Math.PI / 2;
  throat.position.y = 0.53;
  fumarole.add(throat);

  return fumarole;
}

/**
 * Organic Procedural Geometry Builders for Realistic Flora, Fauna & Minerals
 */
function createCurvedPetalGeo(
  length: number,
  width: number,
  cupDepth = 0.04,
  archDrop = 0.06,
  tipPinch = 0.18,
  baseWidthFactor = 0.16,
): THREE.BufferGeometry {
  const segX = 6;
  const segY = 8;
  const geo = new THREE.PlaneGeometry(width, length, segX, segY);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const halfW = width * 0.5;
  const halfL = length * 0.5;

  for (let i = 0; i < pos.count; i++) {
    const rawX = pos.getX(i);
    const rawY = pos.getY(i);
    const y = rawY + halfL; // 0 .. length
    const t = Math.max(0, Math.min(1, y / length));
    const u = halfW > 0 ? rawX / halfW : 0; // -1 .. 1

    const bell = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const envelope = (baseWidthFactor * (1 - t) + bell * (1 - tipPinch * t)) / (1 + baseWidthFactor * 0.25);
    const x = rawX * Math.max(0.02, envelope);

    const cup = cupDepth * (1 - u * u) * Math.sin(t * Math.PI);
    const midrib = -Math.abs(u) * cupDepth * 0.18 * Math.sin(t * Math.PI);
    const arch = -archDrop * t * t;

    pos.setXYZ(i, x, y, cup + midrib + arch);
  }
  geo.computeVertexNormals();
  return geo;
}

function createBranchingTube(
  points: THREE.Vector3[],
  radiusFn: (t: number) => number,
  radialSegs = 8,
  tubularSegs = 14,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, tubularSegs, 1, radialSegs, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const ringVerts = radialSegs + 1;
  const center = new THREE.Vector3();
  const offset = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, center);
    const r = Math.max(0.002, radiusFn(t));
    for (let j = 0; j < ringVerts; j++) {
      const idx = i * ringVerts + j;
      offset.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(r).add(center);
      pos.setXYZ(idx, offset.x, offset.y, offset.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function createHexCrystalGeo(radius: number, shaftHeight: number, tipHeight: number): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(radius, 0.02),
    new THREE.Vector2(radius * 0.92, shaftHeight),
    new THREE.Vector2(0.001, shaftHeight + tipHeight),
  ];
  const lathe = new THREE.LatheGeometry(profile, 6);
  const faceted = lathe.toNonIndexed();
  lathe.dispose();
  faceted.computeVertexNormals();
  return faceted;
}

function createLayeredEye(
  radius: number,
  irisColor: number,
  pupilColor = 0x090b0f,
  slitPupil = false,
): THREE.Group {
  const eye = new THREE.Group();
  const irisMat = new THREE.MeshPhysicalMaterial({
    color: irisColor,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const pupilMat = new THREE.MeshStandardMaterial({ color: pupilColor, roughness: 0.15 });
  const gleamMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const eyeball = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), irisMat);
  eye.add(eyeball);

  const pupil = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.56, 8, 8), pupilMat);
  pupil.scale.set(slitPupil ? 0.42 : 0.9, slitPupil ? 1.05 : 0.9, 0.55);
  pupil.position.z = radius * 0.58;
  eye.add(pupil);

  const catchlight = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.18, 6, 6), gleamMat);
  catchlight.position.set(radius * 0.24, radius * 0.26, radius * 0.88);
  eye.add(catchlight);

  return eye;
}

function createPinnateFrond(
  rachisMat: THREE.Material,
  pinnaMat: THREE.Material,
  length: number,
  maxPinnaLen: number,
  archRise: number,
  archDrop: number,
  pairs: number,
): THREE.Group {
  const frond = new THREE.Group();

  const rachisPoints = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, archRise, length * 0.34),
    new THREE.Vector3(0, archRise * 0.72 - archDrop * 0.28, length * 0.7),
    new THREE.Vector3(0, archRise * 0.15 - archDrop, length),
  ];
  const curve = new THREE.CatmullRomCurve3(rachisPoints);
  const rachisGeo = createBranchingTube(
    rachisPoints,
    (t) => THREE.MathUtils.lerp(0.022, 0.005, t),
    6,
    12,
  );
  const rachis = new THREE.Mesh(rachisGeo, rachisMat);
  rachis.castShadow = true;
  frond.add(rachis);

  const pinnaGeo = createCurvedPetalGeo(1, 0.28, 0.03, 0.08, 0.4, 0.25);
  const tangent = new THREE.Vector3();
  const pt = new THREE.Vector3();

  for (let i = 0; i < pairs; i++) {
    const t = 0.16 + (i / Math.max(1, pairs - 1)) * 0.78;
    curve.getPointAt(t, pt);
    curve.getTangentAt(t, tangent);
    const envelope = Math.sin(Math.pow((t - 0.08) / 0.92, 0.75) * Math.PI);
    const pLen = maxPinnaLen * Math.max(0.28, envelope);

    for (const side of [-1, 1]) {
      const pinna = new THREE.Mesh(pinnaGeo, pinnaMat);
      pinna.position.copy(pt);
      pinna.scale.set(pLen * 0.75, pLen, pLen * 0.75);
      pinna.rotation.order = 'YXZ';
      pinna.rotation.set(Math.PI / 2 + 0.14, side * 1.18, side * 0.12);
      pinna.castShadow = true;
      frond.add(pinna);
    }
  }

  return frond;
}

function createRibbedCactusGeo(
  radiusBottom: number,
  radiusTop: number,
  height: number,
  ribs = 10,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, ribs * 3, 12, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const halfH = height * 0.5;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 0.001) continue;
    const angle = Math.atan2(z, x);
    const t = (y + halfH) / height; // 0..1
    const crownDome = t > 0.86 ? Math.cos(((t - 0.86) / 0.14) * (Math.PI * 0.42)) : 1.0;
    const ribWave = 1 + 0.15 * Math.cos(angle * ribs);
    const swell = 1 + Math.sin(t * Math.PI) * 0.08;
    const scale = ribWave * crownDome * swell;
    pos.setXYZ(i, x * scale, y, z * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * High-Detail Procedural Models for all 22 Ecological Species.
 */
export function createSpeciesModel(speciesId: string, textures: ProceduralTextures): THREE.Group {
  const group = new THREE.Group();

  switch (speciesId) {
    case 'zorro_rojo': {
      const furMat = new THREE.MeshPhysicalMaterial({
        color: 0xc95216,
        roughness: 0.76,
        sheen: 0.55,
        sheenColor: new THREE.Color(0xf59e0b),
      });
      const flankMat = new THREE.MeshStandardMaterial({ color: 0x9a3a10, roughness: 0.82 });
      const creamMat = new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.85 });
      const darkFurMat = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.75 });
      const noseMat = new THREE.MeshPhysicalMaterial({ color: 0x111317, roughness: 0.18, clearcoat: 0.9 });

      const contactShadow = createAnimalContactShadow(textures, 1.32, 0.42);
      group.add(contactShadow);

      const bodyRig = new THREE.Group();
      group.add(bodyRig);

      // Sculpted vulpine torso (deep chest -> narrow waist -> muscular haunches)
      const torsoProfile = [
        new THREE.Vector2(0.001, -0.44),
        new THREE.Vector2(0.14, -0.39),
        new THREE.Vector2(0.21, -0.22),
        new THREE.Vector2(0.175, -0.02),
        new THREE.Vector2(0.225, 0.22),
        new THREE.Vector2(0.19, 0.38),
        new THREE.Vector2(0.001, 0.45),
      ];
      const torsoGeo = new THREE.LatheGeometry(torsoProfile, 14);
      torsoGeo.rotateX(Math.PI / 2);
      const torso = new THREE.Mesh(torsoGeo, furMat);
      torso.scale.set(0.92, 1.05, 1.0);
      torso.position.set(0, 0.46, 0.02);
      torso.castShadow = true;
      bodyRig.add(torso);

      // Fluffy cream chest ruff & underbelly
      const chestRuff = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), creamMat);
      chestRuff.scale.set(0.82, 1.08, 0.92);
      chestRuff.position.set(0, 0.43, 0.31);
      bodyRig.add(chestRuff);

      const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.42, 6, 10), creamMat);
      belly.rotation.x = Math.PI / 2;
      belly.position.set(0, 0.32, 0.02);
      bodyRig.add(belly);

      // Neck & sculpted vulpine head
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.165, 0.24, 12), furMat);
      neck.position.set(0, 0.56, 0.36);
      neck.rotation.x = 0.42;
      neck.castShadow = true;
      bodyRig.add(neck);

      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.66, 0.47);
      bodyRig.add(headGroup);

      const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), furMat);
      cranium.scale.set(1.06, 0.9, 1.05);
      cranium.castShadow = true;
      headGroup.add(cranium);

      // White cheek ruffs
      for (const side of [-1, 1]) {
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), creamMat);
        cheek.scale.set(1.15, 0.72, 1.05);
        cheek.position.set(side * 0.085, -0.045, 0.04);
        headGroup.add(cheek);
      }

      // Tapered fox muzzle (Lathe)
      const muzzleProfile = [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.032, 0.02),
        new THREE.Vector2(0.062, 0.14),
        new THREE.Vector2(0.09, 0.24),
      ];
      const muzzleGeo = new THREE.LatheGeometry(muzzleProfile, 10);
      muzzleGeo.rotateX(-Math.PI / 2);
      const muzzle = new THREE.Mesh(muzzleGeo, furMat);
      muzzle.position.set(0, -0.025, 0.29);
      muzzle.rotation.x = 0.1;
      headGroup.add(muzzle);

      const lowerJaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.13, 4, 8), creamMat);
      lowerJaw.rotation.x = Math.PI / 2 + 0.06;
      lowerJaw.position.set(0, -0.065, 0.16);
      headGroup.add(lowerJaw);

      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), noseMat);
      nose.scale.set(1.1, 0.85, 0.9);
      nose.position.set(0, -0.022, 0.295);
      headGroup.add(nose);

      // Amber fox eyes with vertical slit pupils
      for (const side of [-1, 1]) {
        const eye = createLayeredEye(0.027, 0xd97706, 0x090b0f, true);
        eye.position.set(side * 0.072, 0.035, 0.118);
        eye.rotation.y = side * 0.34;
        headGroup.add(eye);

        // Tall triangular fox ears (black back, cream inner fuzz)
        const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 6), darkFurMat);
        earOuter.scale.set(0.9, 1, 0.55);
        earOuter.position.set(side * 0.095, 0.155, -0.03);
        earOuter.rotation.set(0.15, side * 0.18, -side * 0.22);
        const earBase = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.1, 6), furMat);
        earBase.scale.set(0.95, 1, 0.6);
        earBase.position.set(side * 0.09, 0.115, -0.025);
        earBase.rotation.copy(earOuter.rotation);
        const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.11, 5), creamMat);
        earInner.scale.set(0.85, 1, 0.3);
        earInner.position.set(side * 0.095, 0.145, -0.012);
        earInner.rotation.copy(earOuter.rotation);
        headGroup.add(earOuter, earBase, earInner);
      }

      // 4 Articulated leg joints pivoted at shoulders & hips with knee joints & paws at y=0
      const legConfigs: Array<[number, number, boolean]> = [
        [-0.125, 0.24, true],
        [0.125, 0.24, true],
        [-0.13, -0.26, false],
        [0.13, -0.26, false],
      ];
      const foxLegs: AnimalLegJoint[] = [];
      for (const [lx, lz, isFront] of legConfigs) {
        const hipPivot = new THREE.Group();
        hipPivot.position.set(lx, 0.4, lz);

        const upper = new THREE.Mesh(
          new THREE.CapsuleGeometry(isFront ? 0.054 : 0.066, 0.15, 6, 8),
          isFront ? furMat : flankMat,
        );
        upper.position.set(0, -0.075, isFront ? 0.01 : -0.015);
        upper.rotation.x = isFront ? 0.12 : -0.24;
        upper.castShadow = true;
        hipPivot.add(upper);

        const kneePivot = new THREE.Group();
        kneePivot.position.set(0, -0.17, isFront ? 0.01 : -0.045);
        hipPivot.add(kneePivot);

        const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.028, 0.21, 8), darkFurMat);
        lower.position.set(0, -0.105, 0.01);
        lower.rotation.x = isFront ? -0.06 : 0.18;
        lower.castShadow = true;
        kneePivot.add(lower);

        const paw = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), darkFurMat);
        paw.scale.set(0.95, 0.55, 1.35);
        paw.position.set(0, -0.208, 0.028);
        kneePivot.add(paw);

        bodyRig.add(hipPivot);
        foxLegs.push({
          hip: hipPivot,
          knee: kneePivot,
          side: lx < 0 ? -1 : 1,
          isFront,
        });
      }

      // Curved fluffy brush tail (animatedPart rotates Y)
      const tailPivot = new THREE.Group();
      tailPivot.name = 'animatedPart';
      tailPivot.position.set(0, 0.45, -0.39);

      const tailGeo = createBranchingTube(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0, 0.06, -0.22),
          new THREE.Vector3(0, 0.16, -0.44),
          new THREE.Vector3(0, 0.22, -0.58),
        ],
        (t) => 0.045 + Math.sin(t * Math.PI) * 0.095,
        10,
        12,
      );
      const tailMesh = new THREE.Mesh(tailGeo, furMat);
      tailMesh.castShadow = true;

      const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), creamMat);
      tailTip.scale.set(0.9, 0.9, 1.45);
      tailTip.position.set(0, 0.23, -0.61);
      tailPivot.add(tailMesh, tailTip);
      bodyRig.add(tailPivot);

      group.userData.locomotion = {
        kind: 'quadruped',
        bodyRig,
        baseBodyY: 0,
        headPivot: headGroup,
        tailPivot,
        legs: foxLegs,
        contactShadow,
      } satisfies AnimalLocomotionRig;
      break;
    }

    case 'orquidea_niebla': {
      const barkMat = new THREE.MeshStandardMaterial({ map: textures.bark, color: 0x4b3828, roughness: 0.94 });
      const mossMat = new THREE.MeshStandardMaterial({ color: 0x3b6e3c, roughness: 0.9 });
      const rootMat = new THREE.MeshStandardMaterial({ color: 0xa3b899, roughness: 0.65 });
      const leafMat = new THREE.MeshPhysicalMaterial({
        color: 0x2d6a3e,
        roughness: 0.42,
        clearcoat: 0.25,
        side: THREE.DoubleSide,
      });
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x4d7c47, roughness: 0.62 });
      const sepalMat = new THREE.MeshPhysicalMaterial({
        color: 0x3b82f6,
        roughness: 0.28,
        clearcoat: 0.45,
        sheen: 0.5,
        sheenColor: new THREE.Color(0x93c5fd),
        side: THREE.DoubleSide,
      });
      const petalMat = new THREE.MeshPhysicalMaterial({
        color: 0x60a5fa,
        roughness: 0.26,
        clearcoat: 0.45,
        side: THREE.DoubleSide,
      });
      const lipMat = new THREE.MeshPhysicalMaterial({
        color: 0x1d4ed8,
        emissive: 0x1e3a8a,
        emissiveIntensity: 0.25,
        roughness: 0.24,
        clearcoat: 0.55,
        side: THREE.DoubleSide,
      });
      const nectarMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xca8a04,
        emissiveIntensity: 0.35,
        roughness: 0.3,
      });

      // Mossy bark mount & clinging velamen roots
      const mount = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), barkMat);
      mount.scale.set(1.25, 0.55, 1.05);
      mount.position.y = 0.14;
      mount.castShadow = true;
      group.add(mount);

      const mossPad = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mossMat);
      mossPad.scale.set(1.2, 0.4, 1.1);
      mossPad.position.set(0, 0.24, 0.02);
      group.add(mossPad);

      for (let r = 0; r < 4; r++) {
        const ang = (r / 4) * Math.PI * 2 + 0.4;
        const rootGeo = createBranchingTube(
          [
            new THREE.Vector3(0, 0.26, 0),
            new THREE.Vector3(Math.cos(ang) * 0.2, 0.22, Math.sin(ang) * 0.2),
            new THREE.Vector3(Math.cos(ang) * 0.34, 0.06, Math.sin(ang) * 0.34),
          ],
          (t) => THREE.MathUtils.lerp(0.018, 0.009, t),
          6,
          8,
        );
        group.add(new THREE.Mesh(rootGeo, rootMat));
      }

      // Rosette of curved strap-like basal leaves
      const basalLeafGeo = createCurvedPetalGeo(0.54, 0.14, 0.035, 0.16, 0.15, 0.42);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + (i % 2) * 0.2;
        const leaf = new THREE.Mesh(basalLeafGeo, leafMat);
        leaf.position.set(0, 0.25 + (i % 2) * 0.04, 0);
        leaf.rotation.order = 'YXZ';
        leaf.rotation.y = ang;
        leaf.rotation.x = 0.85 + (i % 2) * 0.22;
        leaf.castShadow = true;
        group.add(leaf);
      }

      // Arching flower spike & 2 detailed cobalt orchid blossoms
      const spikeGroup = new THREE.Group();
      spikeGroup.name = 'animatedPart';
      spikeGroup.position.set(0, 0.28, 0);

      const spikeGeo = createBranchingTube(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0.02, 0.35, -0.02),
          new THREE.Vector3(0.0, 0.65, 0.08),
          new THREE.Vector3(-0.02, 0.78, 0.22),
        ],
        (t) => THREE.MathUtils.lerp(0.032, 0.015, t),
        7,
        12,
      );
      const spike = new THREE.Mesh(spikeGeo, stemMat);
      spike.castShadow = true;
      spikeGroup.add(spike);

      const sepalGeo = createCurvedPetalGeo(0.28, 0.16, 0.04, 0.05, 0.12, 0.3);
      const latPetalGeo = createCurvedPetalGeo(0.25, 0.15, 0.035, 0.04, 0.15, 0.28);
      const lipGeo = createCurvedPetalGeo(0.2, 0.14, -0.05, 0.07, 0.3, 0.38);

      const buildBlossom = (scale: number) => {
        const b = new THREE.Group();
        b.scale.setScalar(scale);

        // Dorsal sepal + 2 lower lateral sepals
        const dorsal = new THREE.Mesh(sepalGeo, sepalMat);
        dorsal.position.set(0, 0.02, 0);
        b.add(dorsal);

        for (const side of [-1, 1]) {
          const latSepal = new THREE.Mesh(sepalGeo, sepalMat);
          latSepal.rotation.z = side * 2.35;
          latSepal.rotation.x = 0.12;
          b.add(latSepal);

          const latPetal = new THREE.Mesh(latPetalGeo, petalMat);
          latPetal.rotation.z = side * 1.15;
          latPetal.rotation.x = 0.08;
          latPetal.position.z = 0.015;
          b.add(latPetal);
        }

        // Sculpted ruffled labellum (lip) & golden nectar column
        const lip = new THREE.Mesh(lipGeo, lipMat);
        lip.rotation.z = Math.PI;
        lip.rotation.x = -0.35;
        lip.position.set(0, 0.01, 0.03);
        b.add(lip);

        const column = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.045, 4, 8), nectarMat);
        column.rotation.x = Math.PI / 2;
        column.position.set(0, 0, 0.055);
        b.add(column);
        return b;
      };

      const topFlower = buildBlossom(1.0);
      topFlower.position.set(-0.02, 0.77, 0.23);
      topFlower.rotation.x = 0.15;
      spikeGroup.add(topFlower);

      const lowerFlower = buildBlossom(0.84);
      lowerFlower.position.set(0.02, 0.56, 0.08);
      lowerFlower.rotation.set(0.08, 0.45, 0);
      spikeGroup.add(lowerFlower);

      group.add(spikeGroup);
      break;
    }

    case 'helecho_arbol': {
      const trunkMat = new THREE.MeshStandardMaterial({ map: textures.bark, color: 0x4e3726, roughness: 0.95 });
      const rachisMat = new THREE.MeshStandardMaterial({ color: 0x4d7c3f, roughness: 0.72 });
      const frondMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.52, side: THREE.DoubleSide });
      const freshFrondMat = new THREE.MeshStandardMaterial({
        color: 0x4ade80,
        roughness: 0.46,
        side: THREE.DoubleSide,
      });

      // Fibrous tapered caudex trunk with root flare
      const trunkProfile = [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.36, 0.02),
        new THREE.Vector2(0.24, 0.35),
        new THREE.Vector2(0.19, 1.05),
        new THREE.Vector2(0.17, 1.65),
        new THREE.Vector2(0.2, 1.78),
        new THREE.Vector2(0.001, 1.82),
      ];
      const trunk = new THREE.Mesh(new THREE.LatheGeometry(trunkProfile, 12), trunkMat);
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      group.add(trunk);

      // Coiled fiddlehead croziers (circinación) emerging from crown center
      const crown = new THREE.Group();
      crown.name = 'animatedPart';
      crown.position.y = 1.76;

      for (let f = 0; f < 3; f++) {
        const ang = (f / 3) * Math.PI * 2 + 0.4;
        const fiddleGroup = new THREE.Group();
        fiddleGroup.rotation.y = ang;
        const stemGeo = createBranchingTube(
          [
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0, 0.24, 0.06),
            new THREE.Vector3(0, 0.38, 0.14),
            new THREE.Vector3(0, 0.32, 0.2),
            new THREE.Vector3(0, 0.27, 0.14),
          ],
          (t) => THREE.MathUtils.lerp(0.024, 0.012, t),
          6,
          12,
        );
        const fiddle = new THREE.Mesh(stemGeo, freshFrondMat);
        fiddleGroup.add(fiddle);
        crown.add(fiddleGroup);
      }

      // Two tiers of arching pinnate tree-fern fronds
      for (let i = 0; i < 6; i++) {
        const frond = createPinnateFrond(rachisMat, frondMat, 1.55, 0.34, 0.38, 0.42, 8);
        frond.rotation.y = (i / 6) * Math.PI * 2;
        crown.add(frond);
      }
      for (let i = 0; i < 4; i++) {
        const upperFrond = createPinnateFrond(rachisMat, freshFrondMat, 1.15, 0.25, 0.56, 0.2, 7);
        upperFrond.rotation.y = (i / 4) * Math.PI * 2 + 0.52;
        crown.add(upperFrond);
      }
      group.add(crown);
      break;
    }

    case 'rana_esmeralda': {
      const skinMat = new THREE.MeshPhysicalMaterial({
        color: 0x059669,
        roughness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        sheen: 0.35,
        sheenColor: new THREE.Color(0x6ee7b7),
      });
      const throatMat = new THREE.MeshPhysicalMaterial({
        color: 0x6ee7b7,
        roughness: 0.16,
        clearcoat: 0.9,
      });
      const spotMat = new THREE.MeshPhysicalMaterial({
        color: 0x064e3b,
        roughness: 0.18,
        clearcoat: 0.9,
      });

      const contactShadow = createAnimalContactShadow(textures, 0.72, 0.38);
      group.add(contactShadow);

      // Articulated hopping frog seated directly on shoreline/ground (y = 0)
      const frog = new THREE.Group();
      frog.name = 'animatedPart';
      group.add(frog);

      // Tapered crouched frog torso
      const bodyProfile = [
        new THREE.Vector2(0.001, -0.22),
        new THREE.Vector2(0.11, -0.18),
        new THREE.Vector2(0.185, -0.02),
        new THREE.Vector2(0.165, 0.14),
        new THREE.Vector2(0.11, 0.24),
        new THREE.Vector2(0.001, 0.28),
      ];
      const bodyGeo = new THREE.LatheGeometry(bodyProfile, 12);
      bodyGeo.rotateX(Math.PI / 2);
      const body = new THREE.Mesh(bodyGeo, skinMat);
      body.scale.set(1.06, 0.72, 1.0);
      body.position.set(0, 0.15, 0.01);
      body.rotation.x = -0.32;
      body.castShadow = true;
      frog.add(body);

      // Throat pouch & dark emerald dorsal markings
      const throat = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), throatMat);
      throat.scale.set(0.95, 0.65, 1.05);
      throat.position.set(0, 0.14, 0.17);
      frog.add(throat);

      for (const [sx, sy, sz, sr] of [
        [-0.06, 0.22, 0.04, 0.036],
        [0.065, 0.2, -0.04, 0.04],
        [-0.045, 0.17, -0.11, 0.032],
      ]) {
        const spot = new THREE.Mesh(new THREE.SphereGeometry(sr, 7, 7), spotMat);
        spot.scale.y = 0.45;
        spot.position.set(sx, sy, sz);
        frog.add(spot);
      }

      const frogLegs: AnimalLegJoint[] = [];

      // Protruding golden-iris eyes + articulated fore & hind legs
      for (const side of [-1, 1] as const) {
        const ridge = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), skinMat);
        ridge.position.set(side * 0.095, 0.265, 0.17);
        frog.add(ridge);

        const eye = createLayeredEye(0.048, 0xfacc15, 0x090b0f, false);
        eye.position.set(side * 0.105, 0.275, 0.195);
        eye.rotation.y = side * 0.45;
        frog.add(eye);

        // Articulated forelimb pivoted at shoulder
        const foreHip = new THREE.Group();
        foreHip.position.set(side * 0.13, 0.13, 0.14);
        const foreArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.11, 4, 7), skinMat);
        foreArm.position.set(side * 0.02, -0.055, 0.02);
        foreArm.rotation.set(0.28, 0, side * 0.28);
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 7, 6), skinMat);
        hand.scale.set(1.2, 0.38, 1.3);
        hand.position.set(side * 0.035, -0.115, 0.065);
        foreHip.add(foreArm, hand);
        frog.add(foreHip);
        frogLegs.push({ hip: foreHip, side, isFront: true });

        // Articulated folded hind leg (hip -> thigh -> knee -> calf + webbed foot)
        const hindHip = new THREE.Group();
        hindHip.position.set(side * 0.14, 0.11, -0.12);

        const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.15, 5, 8), skinMat);
        thigh.position.set(side * 0.035, -0.01, 0.035);
        thigh.rotation.set(-0.9, side * 0.32, side * 0.24);
        hindHip.add(thigh);

        const kneePivot = new THREE.Group();
        kneePivot.position.set(side * 0.06, -0.02, 0.06);
        hindHip.add(kneePivot);

        const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.14, 4, 8), skinMat);
        calf.position.set(0.005 * side, -0.04, -0.05);
        calf.rotation.set(1.1, side * 0.18, -side * 0.14);
        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.048, 7, 6), skinMat);
        foot.scale.set(1.1, 0.35, 1.65);
        foot.position.set(side * 0.005, -0.075, 0.035);
        kneePivot.add(calf, foot);

        frog.add(hindHip);
        frogLegs.push({ hip: hindHip, knee: kneePivot, side, isFront: false });
      }

      group.userData.locomotion = {
        kind: 'hop',
        bodyRig: frog,
        baseBodyY: 0,
        headPivot: throat,
        legs: frogLegs,
        contactShadow,
      } satisfies AnimalLocomotionRig;
      break;
    }

    case 'loto_dorado': {
      const padMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.52 });
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x3f7d40, roughness: 0.65 });
      const outerPetalMat = new THREE.MeshPhysicalMaterial({
        color: 0xfde047,
        emissive: 0xca8a04,
        emissiveIntensity: 0.14,
        roughness: 0.26,
        clearcoat: 0.55,
        sheen: 0.6,
        sheenColor: new THREE.Color(0xfef9c3),
        side: THREE.DoubleSide,
      });
      const innerPetalMat = new THREE.MeshPhysicalMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 0.18,
        roughness: 0.22,
        clearcoat: 0.6,
        side: THREE.DoubleSide,
      });
      const podMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 });
      const seedMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.4 });
      const stamenMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 });

      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 0.88, 0.045, 24, 1, false, 0.2, Math.PI * 1.88),
        padMat,
      );
      pad.position.y = 0.03;
      pad.receiveShadow = true;
      group.add(pad);

      // Curved stalk rising from pad center
      const stalkGeo = createBranchingTube(
        [
          new THREE.Vector3(0, 0.03, 0),
          new THREE.Vector3(0.02, 0.12, 0),
          new THREE.Vector3(0, 0.22, 0),
        ],
        (t) => THREE.MathUtils.lerp(0.038, 0.028, t),
        7,
        6,
      );
      group.add(new THREE.Mesh(stalkGeo, stemMat));

      const blossom = new THREE.Group();
      blossom.name = 'animatedPart';
      blossom.position.y = 0.2;

      // Three overlapping cupped petal tiers
      const outerGeo = createCurvedPetalGeo(0.42, 0.2, 0.085, 0.04, 0.18, 0.22);
      const midGeo = createCurvedPetalGeo(0.35, 0.17, 0.08, 0.02, 0.2, 0.24);
      const innerGeo = createCurvedPetalGeo(0.27, 0.13, 0.07, 0.0, 0.24, 0.26);

      const tiers = [
        { count: 9, radius: 0.09, tilt: 1.08, geo: outerGeo, mat: outerPetalMat, offset: 0 },
        { count: 8, radius: 0.07, tilt: 0.72, geo: midGeo, mat: innerPetalMat, offset: 0.35 },
        { count: 7, radius: 0.05, tilt: 0.38, geo: innerGeo, mat: innerPetalMat, offset: 0.7 },
      ];
      for (const tier of tiers) {
        for (let i = 0; i < tier.count; i++) {
          const angle = (i / tier.count) * Math.PI * 2 + tier.offset;
          const pHolder = new THREE.Group();
          pHolder.rotation.y = angle;
          const petal = new THREE.Mesh(tier.geo, tier.mat);
          petal.position.set(0, 0.02, tier.radius);
          petal.rotation.x = tier.tilt;
          petal.castShadow = true;
          pHolder.add(petal);
          blossom.add(pHolder);
        }
      }

      // Authentic perforated flat-topped lotus seed receptacle + stamens
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.055, 0.14, 12), podMat);
      pod.position.y = 0.11;
      blossom.add(pod);

      for (let s = 0; s < 7; s++) {
        const sAng = (s / 6) * Math.PI * 2;
        const sr = s === 0 ? 0 : 0.065;
        const seed = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), seedMat);
        seed.position.set(Math.cos(sAng) * sr, 0.18, Math.sin(sAng) * sr);
        blossom.add(seed);
      }
      for (let st = 0; st < 12; st++) {
        const stAng = (st / 12) * Math.PI * 2;
        const stamen = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.11, 5), stamenMat);
        stamen.position.set(Math.cos(stAng) * 0.11, 0.13, Math.sin(stAng) * 0.11);
        stamen.rotation.z = -Math.cos(stAng) * 0.25;
        stamen.rotation.x = Math.sin(stAng) * 0.25;
        blossom.add(stamen);
      }

      group.add(blossom);
      break;
    }

    case 'garza_real': {
      const whiteMat = new THREE.MeshPhysicalMaterial({
        color: 0xf8fafc,
        roughness: 0.62,
        sheen: 0.45,
        sheenColor: new THREE.Color(0xe0f2fe),
      });
      const covertMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.68, side: THREE.DoubleSide });
      const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.62 });
      const blackMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
      const beakMat = new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.28, clearcoat: 0.4 });
      const loreMat = new THREE.MeshStandardMaterial({ color: 0xd9f99d, roughness: 0.5 });

      const contactShadow = createAnimalContactShadow(textures, 1.05, 0.36);
      group.add(contactShadow);

      const bodyRig = new THREE.Group();
      group.add(bodyRig);

      // Long articulated wading legs with backward ankle joints & 3-toed spreading feet
      const heronLegs: AnimalLegJoint[] = [];
      for (const side of [-1, 1] as const) {
        const hipPivot = new THREE.Group();
        hipPivot.position.set(side * 0.085, 0.84, -0.02);

        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.024, 0.32, 8), whiteMat);
        thigh.position.set(0, -0.14, 0);
        thigh.rotation.x = 0.14;

        const tibio = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.017, 0.28, 7), legMat);
        tibio.position.set(0, -0.37, -0.035);
        tibio.rotation.x = 0.16;
        tibio.castShadow = true;

        const kneePivot = new THREE.Group();
        kneePivot.position.set(0, -0.49, -0.055);
        hipPivot.add(thigh, tibio, kneePivot);

        const tarsus = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.34, 7), legMat);
        tarsus.position.set(0, -0.17, 0.02);
        tarsus.rotation.x = -0.12;
        tarsus.castShadow = true;
        kneePivot.add(tarsus);

        for (const toeAng of [-0.45, 0, 0.45]) {
          const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.005, 0.14, 5), legMat);
          toe.rotation.x = Math.PI / 2;
          toe.rotation.z = -toeAng;
          toe.position.set(Math.sin(toeAng) * 0.055, -0.34, 0.07 + Math.cos(toeAng) * 0.04);
          kneePivot.add(toe);
        }

        bodyRig.add(hipPivot);
        heronLegs.push({ hip: hipPivot, knee: kneePivot, side });
      }

      // Aerodynamic heron body + layered folded wings & breeding aigrettes
      const bodyProfile = [
        new THREE.Vector2(0.001, -0.36),
        new THREE.Vector2(0.11, -0.24),
        new THREE.Vector2(0.185, -0.02),
        new THREE.Vector2(0.19, 0.16),
        new THREE.Vector2(0.13, 0.3),
        new THREE.Vector2(0.001, 0.36),
      ];
      const bodyGeo = new THREE.LatheGeometry(bodyProfile, 14);
      bodyGeo.rotateX(Math.PI / 2);
      const body = new THREE.Mesh(bodyGeo, whiteMat);
      body.scale.set(0.88, 1.02, 1.0);
      body.position.set(0, 0.94, 0);
      body.rotation.x = -0.28;
      body.castShadow = true;
      bodyRig.add(body);

      const wingPlumeGeo = createCurvedPetalGeo(0.56, 0.24, 0.045, 0.08, 0.35, 0.35);
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(wingPlumeGeo, covertMat);
        wing.position.set(side * 0.155, 0.97, 0.12);
        wing.rotation.order = 'ZYX';
        wing.rotation.set(-Math.PI / 2 - 0.26, side * (Math.PI / 2 - 0.12), 0);
        wing.castShadow = true;
        bodyRig.add(wing);
      }

      // S-curved neck & crested head (animatedPart rotates Y/X)
      const neckGroup = new THREE.Group();
      neckGroup.name = 'animatedPart';
      neckGroup.position.set(0, 1.06, 0.24);

      const neckGeo = createBranchingTube(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0, 0.14, 0.11),
          new THREE.Vector3(0, 0.36, 0.02),
          new THREE.Vector3(0, 0.54, 0.09),
        ],
        (t) => THREE.MathUtils.lerp(0.068, 0.038, t),
        10,
        14,
      );
      const neck = new THREE.Mesh(neckGeo, whiteMat);
      neck.castShadow = true;
      neckGroup.add(neck);

      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.56, 0.1);
      neckGroup.add(headGroup);

      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), whiteMat);
      skull.scale.set(0.86, 0.88, 1.35);
      headGroup.add(skull);

      // Trailing dark occipital crown plumes
      for (const side of [-1, 1]) {
        const plume = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.24, 5), blackMat);
        plume.rotation.x = -Math.PI / 2 + 0.15;
        plume.rotation.z = side * 0.14;
        plume.position.set(side * 0.02, 0.04, -0.15);
        headGroup.add(plume);

        const lore = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), loreMat);
        lore.scale.set(0.6, 0.7, 1.6);
        lore.position.set(side * 0.038, 0.008, 0.085);
        headGroup.add(lore);

        const eye = createLayeredEye(0.02, 0xfacc15, 0x090b0f, false);
        eye.position.set(side * 0.052, 0.018, 0.045);
        eye.rotation.y = side * 0.72;
        headGroup.add(eye);
      }

      // Upper and lower tapered dagger bill
      const upperBill = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.34, 7), beakMat);
      upperBill.scale.set(0.7, 1, 0.85);
      upperBill.rotation.x = Math.PI / 2 + 0.04;
      upperBill.position.set(0, 0.005, 0.24);
      const lowerBill = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.31, 6), beakMat);
      lowerBill.scale.set(0.65, 1, 0.75);
      lowerBill.rotation.x = Math.PI / 2 - 0.01;
      lowerBill.position.set(0, -0.014, 0.22);
      headGroup.add(upperBill, lowerBill);

      bodyRig.add(neckGroup);

      group.userData.locomotion = {
        kind: 'wader',
        bodyRig,
        baseBodyY: 0,
        headPivot: neckGroup,
        legs: heronLegs,
        contactShadow,
      } satisfies AnimalLocomotionRig;
      break;
    }

    case 'mariposa_monarca': {
      const thoraxMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.62 });
      const spotMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.5 });
      const wingMat = new THREE.MeshPhysicalMaterial({
        map: textures.monarchWing,
        transparent: true,
        alphaTest: 0.22,
        side: THREE.DoubleSide,
        roughness: 0.38,
        sheen: 0.5,
        sheenColor: new THREE.Color(0xfdba74),
      });

      const holder = new THREE.Group();
      holder.name = 'animatedPart';

      // Segmented insect thorax + tapered abdomen
      const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), thoraxMat);
      thorax.scale.set(0.9, 0.95, 1.35);
      thorax.position.set(0, 0, 0.05);
      thorax.castShadow = true;
      holder.add(thorax);

      const abdomenProfile = [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.026, 0.03),
        new THREE.Vector2(0.042, 0.14),
        new THREE.Vector2(0.045, 0.24),
        new THREE.Vector2(0.001, 0.29),
      ];
      const abdomenGeo = new THREE.LatheGeometry(abdomenProfile, 10);
      abdomenGeo.rotateX(Math.PI / 2);
      const abdomen = new THREE.Mesh(abdomenGeo, thoraxMat);
      abdomen.position.set(0, -0.01, -0.28);
      holder.add(abdomen);

      // Head, compound eyes, clubbed antennae & curled proboscis
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), thoraxMat);
      head.position.set(0, 0.01, 0.15);
      holder.add(head);

      for (const side of [-1, 1]) {
        const spot = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), spotMat);
        spot.position.set(side * 0.038, 0.032, 0.06);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), thoraxMat);
        eye.position.set(side * 0.032, 0.014, 0.16);
        const antGeo = createBranchingTube(
          [
            new THREE.Vector3(side * 0.015, 0.025, 0.18),
            new THREE.Vector3(side * 0.075, 0.085, 0.29),
            new THREE.Vector3(side * 0.115, 0.115, 0.37),
          ],
          (t) => (t > 0.84 ? 0.01 : 0.0045),
          5,
          8,
        );
        holder.add(spot, eye, new THREE.Mesh(antGeo, thoraxMat));
      }

      // Cambered wing planes preserving exact monarchWing UVs
      const makeCamberedWing = (isLeft: boolean) => {
        const geo = new THREE.PlaneGeometry(0.74, 0.74, 8, 8);
        const pos = geo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const y = pos.getY(i);
          const normX = (x + 0.37) / 0.74; // 0..1 across wing span
          const camber = Math.sin(normX * Math.PI) * 0.045 - Math.abs(y) * 0.02;
          pos.setZ(i, camber);
        }
        geo.computeVertexNormals();
        const wing = new THREE.Mesh(geo, wingMat);
        wing.rotation.x = -Math.PI / 2;
        if (isLeft) {
          wing.rotation.z = Math.PI;
          wing.position.set(-0.37, 0, 0);
        } else {
          wing.position.set(0.37, 0, 0);
        }
        return wing;
      };

      const leftWingPivot = new THREE.Group();
      leftWingPivot.name = 'wingLeft';
      leftWingPivot.add(makeCamberedWing(true));

      const rightWingPivot = new THREE.Group();
      rightWingPivot.name = 'wingRight';
      rightWingPivot.add(makeCamberedWing(false));

      holder.add(leftWingPivot, rightWingPivot);
      group.add(holder);

      group.userData.locomotion = {
        kind: 'butterfly',
        bodyRig: holder,
        baseBodyY: 0,
        legs: [],
        wingLeft: leftWingPivot,
        wingRight: rightWingPivot,
      } satisfies AnimalLocomotionRig;
      break;
    }

    case 'girasol_alpino': {
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.76 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.65, side: THREE.DoubleSide });
      const petalMat = new THREE.MeshPhysicalMaterial({
        color: 0xfacc15,
        emissive: 0xca8a04,
        emissiveIntensity: 0.1,
        roughness: 0.36,
        sheen: 0.4,
        sheenColor: new THREE.Color(0xfef08a),
        side: THREE.DoubleSide,
      });
      const innerPetalMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        roughness: 0.4,
        side: THREE.DoubleSide,
      });
      const diskMat = new THREE.MeshStandardMaterial({ color: 0x3b1704, roughness: 0.92 });
      const pollenMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.65 });

      // Curved fibrous stem
      const stemGeo = createBranchingTube(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(-0.02, 0.45, -0.01),
          new THREE.Vector3(0.02, 0.96, 0.03),
          new THREE.Vector3(0, 1.38, 0.08),
        ],
        (t) => THREE.MathUtils.lerp(0.058, 0.036, t),
        8,
        12,
      );
      const stem = new THREE.Mesh(stemGeo, stemMat);
      stem.castShadow = true;
      group.add(stem);

      // Broad heart-shaped cauline leaves along stem
      const leafGeo = createCurvedPetalGeo(0.42, 0.28, 0.03, 0.14, 0.3, 0.12);
      for (const [ly, rotY, tiltX] of [
        [0.42, 0.3, 1.05],
        [0.72, 2.5, 0.95],
        [0.98, 4.4, 0.88],
      ]) {
        const leaf = new THREE.Mesh(leafGeo, leafMat);
        leaf.position.set(0, ly, 0.01);
        leaf.rotation.order = 'YXZ';
        leaf.rotation.y = rotY;
        leaf.rotation.x = tiltX;
        leaf.castShadow = true;
        group.add(leaf);
      }

      // Heliotropic flower head (animatedPart sways gently)
      const head = new THREE.Group();
      head.name = 'animatedPart';
      head.position.set(0, 1.38, 0.08);
      head.rotation.x = -0.32;

      // Green involucre bract cup behind receptacle
      const calyx = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 12), stemMat);
      calyx.rotation.x = -Math.PI / 2;
      calyx.position.z = -0.07;
      head.add(calyx);

      const bractGeo = createCurvedPetalGeo(0.16, 0.08, 0.02, 0.05, 0.4, 0.4);
      for (let b = 0; b < 12; b++) {
        const ang = (b / 12) * Math.PI * 2;
        const bract = new THREE.Mesh(bractGeo, leafMat);
        bract.position.set(Math.cos(ang) * 0.2, Math.sin(ang) * 0.2, -0.04);
        bract.rotation.z = ang - Math.PI / 2;
        bract.rotation.x = -0.55;
        head.add(bract);
      }

      // Richly textured Fibonacci seed disk + golden pollen collar
      const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.08, 18), diskMat);
      disk.rotation.x = Math.PI / 2;
      head.add(disk);

      const centerDome = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), diskMat);
      centerDome.scale.set(1.15, 1.15, 0.28);
      centerDome.position.z = 0.03;
      head.add(centerDome);

      const pollenRing = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.024, 6, 18), pollenMat);
      pollenRing.position.z = 0.036;
      head.add(pollenRing);

      // 20 overlapping golden ray petals in 2 staggered rows
      const rayGeo = createCurvedPetalGeo(0.32, 0.1, 0.025, 0.04, 0.35, 0.38);
      for (let row = 0; row < 2; row++) {
        const count = row === 0 ? 12 : 10;
        const mat = row === 0 ? petalMat : innerPetalMat;
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2 + row * 0.26;
          const petal = new THREE.Mesh(rayGeo, mat);
          petal.position.set(Math.cos(ang) * 0.2, Math.sin(ang) * 0.2, row === 0 ? 0.01 : 0.025);
          petal.rotation.z = ang - Math.PI / 2;
          petal.rotation.x = row === 0 ? 0.14 : -0.04;
          petal.castShadow = true;
          head.add(petal);
        }
      }

      group.add(head);
      break;
    }

    case 'venado_cola_blanca': {
      const coatMat = new THREE.MeshPhysicalMaterial({
        color: 0xb16735,
        roughness: 0.78,
        sheen: 0.35,
        sheenColor: new THREE.Color(0xfde68a),
      });
      const creamMat = new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.84 });
      const hoofMat = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.55 });
      const antlerMat = new THREE.MeshStandardMaterial({ color: 0xe6dac5, roughness: 0.42 });
      const earInnerMat = new THREE.MeshStandardMaterial({ color: 0xf1d4be, roughness: 0.8 });

      const contactShadow = createAnimalContactShadow(textures, 1.72, 0.44);
      group.add(contactShadow);

      const bodyRig = new THREE.Group();
      group.add(bodyRig);

      // Sculpted deer torso (deep chest, slender flank, rounded haunches)
      const torsoProfile = [
        new THREE.Vector2(0.001, -0.58),
        new THREE.Vector2(0.22, -0.52),
        new THREE.Vector2(0.31, -0.28),
        new THREE.Vector2(0.27, 0.02),
        new THREE.Vector2(0.33, 0.34),
        new THREE.Vector2(0.26, 0.52),
        new THREE.Vector2(0.001, 0.6),
      ];
      const torsoGeo = new THREE.LatheGeometry(torsoProfile, 14);
      torsoGeo.rotateX(Math.PI / 2);
      const torso = new THREE.Mesh(torsoGeo, coatMat);
      torso.scale.set(0.86, 1.06, 1.0);
      torso.position.set(0, 0.92, 0);
      torso.castShadow = true;
      bodyRig.add(torso);

      const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.62, 6, 10), creamMat);
      belly.rotation.x = Math.PI / 2;
      belly.position.set(0, 0.72, 0.02);
      bodyRig.add(belly);

      // Signature lifted white-tailed deer flag tail
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.96, -0.55);
      const tailUnderside = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.3, 8), creamMat);
      tailUnderside.position.set(0, 0.06, -0.05);
      tailUnderside.rotation.x = -0.62;
      const tailTop = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.25, 8), coatMat);
      tailTop.position.set(0, 0.08, -0.07);
      tailTop.rotation.x = -0.62;
      tailPivot.add(tailUnderside, tailTop);
      bodyRig.add(tailPivot);

      // 4 Articulated deer legs (shoulder/thigh -> hock/knee -> cannon bone -> cloven hooves at y=0)
      const legs: Array<[number, number, boolean]> = [
        [-0.165, 0.36, true],
        [0.165, 0.36, true],
        [-0.175, -0.38, false],
        [0.175, -0.38, false],
      ];
      const deerLegs: AnimalLegJoint[] = [];
      for (const [lx, lz, isFront] of legs) {
        const hipPivot = new THREE.Group();
        hipPivot.position.set(lx, 0.8, lz);

        const upper = new THREE.Mesh(
          new THREE.CapsuleGeometry(isFront ? 0.068 : 0.095, 0.27, 6, 8),
          coatMat,
        );
        upper.position.set(0, -0.14, isFront ? 0.01 : -0.02);
        upper.rotation.x = isFront ? 0.1 : -0.22;
        upper.castShadow = true;
        hipPivot.add(upper);

        const kneePivot = new THREE.Group();
        kneePivot.position.set(0, -0.33, isFront ? 0.02 : -0.055);
        hipPivot.add(kneePivot);

        const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.026, 0.42, 8), coatMat);
        lower.position.set(0, -0.21, 0.015);
        lower.rotation.x = isFront ? -0.04 : 0.14;
        lower.castShadow = true;
        kneePivot.add(lower);

        const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.06, 8), hoofMat);
        hoof.position.set(0, -0.44, 0.03);
        kneePivot.add(hoof);

        bodyRig.add(hipPivot);
        deerLegs.push({
          hip: hipPivot,
          knee: kneePivot,
          side: lx < 0 ? -1 : 1,
          isFront,
        });
      }

      // Neck & sculpted antlered head (animatedPart nods gently on X)
      const neckHead = new THREE.Group();
      neckHead.name = 'animatedPart';
      neckHead.position.set(0, 1.06, 0.45);

      const neckGeo = createBranchingTube(
        [
          new THREE.Vector3(0, -0.04, -0.04),
          new THREE.Vector3(0, 0.22, 0.06),
          new THREE.Vector3(0, 0.46, 0.14),
        ],
        (t) => THREE.MathUtils.lerp(0.175, 0.105, t),
        10,
        10,
      );
      const neck = new THREE.Mesh(neckGeo, coatMat);
      neck.castShadow = true;
      neckHead.add(neck);

      const throatPatch = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.24, 6, 8), creamMat);
      throatPatch.position.set(0, 0.2, 0.14);
      throatPatch.rotation.x = 0.34;
      neckHead.add(throatPatch);

      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.48, 0.16);
      neckHead.add(headGroup);

      const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), coatMat);
      cranium.scale.set(0.9, 0.92, 1.15);
      headGroup.add(cranium);

      const muzzleProfile = [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.042, 0.02),
        new THREE.Vector2(0.072, 0.16),
        new THREE.Vector2(0.1, 0.28),
      ];
      const muzzleGeo = new THREE.LatheGeometry(muzzleProfile, 10);
      muzzleGeo.rotateX(-Math.PI / 2);
      const muzzle = new THREE.Mesh(muzzleGeo, coatMat);
      muzzle.position.set(0, -0.03, 0.32);
      muzzle.rotation.x = 0.18;
      headGroup.add(muzzle);

      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), hoofMat);
      nose.position.set(0, -0.032, 0.318);
      headGroup.add(nose);

      for (const side of [-1, 1]) {
        const eye = createLayeredEye(0.026, 0x291a10, 0x050505, false);
        eye.position.set(side * 0.088, 0.02, 0.075);
        eye.rotation.y = side * 0.52;
        headGroup.add(eye);

        // Large cupped alert deer ears
        const earOut = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.22, 6), coatMat);
        earOut.scale.set(0.9, 1, 0.42);
        earOut.position.set(side * 0.125, 0.11, -0.05);
        earOut.rotation.set(0.25, side * 0.35, -side * 0.58);
        const earIn = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.15, 5), earInnerMat);
        earIn.scale.set(0.8, 1, 0.25);
        earIn.position.set(side * 0.125, 0.105, -0.035);
        earIn.rotation.copy(earOut.rotation);
        headGroup.add(earOut, earIn);

        // Curved branching TubeGeometry antlers with brow tine & 3 points
        const beamGeo = createBranchingTube(
          [
            new THREE.Vector3(side * 0.055, 0.09, -0.01),
            new THREE.Vector3(side * 0.16, 0.22, -0.06),
            new THREE.Vector3(side * 0.25, 0.36, 0.02),
            new THREE.Vector3(side * 0.19, 0.47, 0.15),
          ],
          (t) => THREE.MathUtils.lerp(0.026, 0.008, t),
          6,
          10,
        );
        const tine1 = createBranchingTube(
          [
            new THREE.Vector3(side * 0.11, 0.16, -0.04),
            new THREE.Vector3(side * 0.12, 0.25, 0.05),
          ],
          (t) => THREE.MathUtils.lerp(0.016, 0.006, t),
          5,
          6,
        );
        const tine2 = createBranchingTube(
          [
            new THREE.Vector3(side * 0.21, 0.29, -0.02),
            new THREE.Vector3(side * 0.23, 0.44, -0.02),
          ],
          (t) => THREE.MathUtils.lerp(0.017, 0.006, t),
          5,
          6,
        );
        const tine3 = createBranchingTube(
          [
            new THREE.Vector3(side * 0.24, 0.38, 0.05),
            new THREE.Vector3(side * 0.25, 0.5, 0.08),
          ],
          (t) => THREE.MathUtils.lerp(0.015, 0.005, t),
          5,
          6,
        );
        headGroup.add(
          new THREE.Mesh(beamGeo, antlerMat),
          new THREE.Mesh(tine1, antlerMat),
          new THREE.Mesh(tine2, antlerMat),
          new THREE.Mesh(tine3, antlerMat),
        );
      }

      bodyRig.add(neckHead);

      group.userData.locomotion = {
        kind: 'quadruped',
        bodyRig,
        baseBodyY: 0,
        headPivot: neckHead,
        tailPivot,
        legs: deerLegs,
        contactShadow,
      } satisfies AnimalLocomotionRig;
      break;
    }

    case 'buho_nival': {
      const perchMat = new THREE.MeshStandardMaterial({ map: textures.carvedStone, roughness: 0.9 });
      const featherMat = new THREE.MeshPhysicalMaterial({
        color: 0xf1f5f9,
        roughness: 0.72,
        sheen: 0.4,
        sheenColor: new THREE.Color(0xffffff),
      });
      const barringMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78 });
      const wingMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.74, side: THREE.DoubleSide });
      const talonMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 });

      // Weathered stone pillar extending downward to ground (yOffset: 1.5)
      const perch = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 1.55, 10), perchMat);
      perch.position.y = -0.775;
      perch.castShadow = true;
      perch.receiveShadow = true;
      group.add(perch);

      const perchCap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.14, 10), perchMat);
      perchCap.position.y = -0.05;
      group.add(perchCap);

      // Plump snowy-owl body + barred chest accents
      const bodyProfile = [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.14, 0.06),
        new THREE.Vector2(0.245, 0.28),
        new THREE.Vector2(0.23, 0.5),
        new THREE.Vector2(0.15, 0.64),
        new THREE.Vector2(0.001, 0.68),
      ];
      const body = new THREE.Mesh(new THREE.LatheGeometry(bodyProfile, 14), featherMat);
      body.scale.set(1.04, 1.0, 0.94);
      body.position.y = 0.05;
      body.castShadow = true;
      group.add(body);

      // Subtle slate barring speckles across lower breast
      for (const [bx, by, bz] of [
        [-0.08, 0.25, 0.21],
        [0.08, 0.25, 0.21],
        [0, 0.19, 0.22],
        [-0.12, 0.34, 0.19],
        [0.12, 0.34, 0.19],
      ]) {
        const fleck = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.04, 4, 6), barringMat);
        fleck.rotation.z = Math.PI / 2;
        fleck.position.set(bx, by, bz);
        group.add(fleck);
      }

      // Folded layered wings & tail fan
      const wingGeo = createCurvedPetalGeo(0.56, 0.26, 0.06, 0.08, 0.35, 0.35);
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(wingGeo, wingMat);
        wing.position.set(side * 0.22, 0.56, -0.01);
        wing.rotation.order = 'ZYX';
        wing.rotation.set(Math.PI + 0.18, side * (Math.PI / 2 - 0.14), 0);
        wing.castShadow = true;
        group.add(wing);

        // Feathered legs & curved black talons gripping perch cap
        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), featherMat);
        foot.position.set(side * 0.11, 0.05, 0.11);
        group.add(foot);
        for (const tAng of [-0.35, 0, 0.35]) {
          const talon = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.06, 5), talonMat);
          talon.position.set(side * 0.11 + tAng * 0.07, 0.025, 0.16);
          talon.rotation.x = 1.95;
          group.add(talon);
        }
      }

      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 7), wingMat);
      tail.scale.set(1.1, 1, 0.35);
      tail.position.set(0, 0.12, -0.22);
      tail.rotation.x = -Math.PI + 0.42;
      group.add(tail);

      // Articulated snowy owl head & facial disc (animatedPart rotates Y)
      const head = new THREE.Group();
      head.name = 'animatedPart';
      head.position.set(0, 0.72, 0.02);

      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.205, 14, 12), featherMat);
      skull.scale.set(1.06, 0.96, 0.98);
      skull.castShadow = true;
      head.add(skull);

      // Facial disc rings & expressive golden eyes
      for (const side of [-1, 1]) {
        const disc = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.024, 6, 12), wingMat);
        disc.position.set(side * 0.08, 0.02, 0.165);
        disc.rotation.y = side * 0.22;
        head.add(disc);

        const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.06, 4, 6), barringMat);
        brow.position.set(side * 0.085, 0.09, 0.155);
        brow.rotation.z = side * 1.15;
        head.add(brow);

        const eye = createLayeredEye(0.048, 0xfbbf24, 0x050507, false);
        eye.position.set(side * 0.08, 0.02, 0.168);
        eye.rotation.y = side * 0.2;
        head.add(eye);
      }

      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.11, 6), talonMat);
      beak.rotation.x = Math.PI / 2 + 0.42;
      beak.position.set(0, -0.025, 0.215);
      head.add(beak);
      group.add(head);
      break;
    }

    case 'hongo_luminoso': {
      const logMat = new THREE.MeshStandardMaterial({ map: textures.bark, color: 0x3b2a1e, roughness: 0.94 });
      const mossMat = new THREE.MeshStandardMaterial({ color: 0x2f6b3d, roughness: 0.88 });
      const stemMat = new THREE.MeshPhysicalMaterial({
        color: 0xa7f3d0,
        emissive: 0x14b8a6,
        emissiveIntensity: 0.35,
        roughness: 0.32,
        clearcoat: 0.6,
      });
      const gillMat = new THREE.MeshStandardMaterial({
        color: 0x5eead4,
        emissive: 0x0d9488,
        emissiveIntensity: 1.45,
        roughness: 0.35,
        side: THREE.DoubleSide,
      });
      const capMat = new THREE.MeshPhysicalMaterial({
        color: 0x2dd4bf,
        emissive: 0x14b8a6,
        emissiveIntensity: 0.95,
        roughness: 0.18,
        clearcoat: 0.85,
        sheen: 0.4,
        sheenColor: new THREE.Color(0x99f6e4),
        side: THREE.DoubleSide,
      });

      // Curved mossy decaying nurse log
      const logGeo = createBranchingTube(
        [
          new THREE.Vector3(-0.68, 0.14, 0.08),
          new THREE.Vector3(-0.22, 0.22, -0.03),
          new THREE.Vector3(0.24, 0.2, 0.02),
          new THREE.Vector3(0.68, 0.15, -0.06),
        ],
        (t) => 0.22 + Math.sin(t * Math.PI) * 0.07,
        10,
        12,
      );
      const log = new THREE.Mesh(logGeo, logMat);
      log.castShadow = true;
      log.receiveShadow = true;
      group.add(log);

      for (const [mx, my, mz, sx] of [
        [-0.36, 0.34, 0.04, 0.22],
        [0.08, 0.36, -0.04, 0.26],
        [0.42, 0.29, 0.03, 0.18],
      ]) {
        const moss = new THREE.Mesh(new THREE.SphereGeometry(sx, 8, 6), mossMat);
        moss.scale.set(1.2, 0.42, 1.0);
        moss.position.set(mx, my, mz);
        group.add(moss);
      }

      // Bioluminescent Mycena cluster with hollow stems, gill undersides & bell caps
      const cluster = new THREE.Group();
      cluster.name = 'animatedPart';

      const specs: Array<[number, number, number, number, number, number]> = [
        [-0.02, 0.41, 0.0, 0.34, 0.42, 0.06],
        [-0.34, 0.36, 0.1, 0.23, 0.32, -0.14],
        [0.32, 0.35, -0.05, 0.26, 0.35, 0.18],
        [0.13, 0.37, 0.16, 0.17, 0.24, 0.1],
        [-0.16, 0.35, -0.14, 0.14, 0.2, -0.08],
      ];

      for (const [mx, my, mz, r, h, lean] of specs) {
        const stemGeo = createBranchingTube(
          [
            new THREE.Vector3(mx, my, mz),
            new THREE.Vector3(mx + lean * 0.45, my + h * 0.55, mz + lean * 0.2),
            new THREE.Vector3(mx + lean, my + h, mz),
          ],
          (t) => THREE.MathUtils.lerp(r * 0.16, r * 0.09, t),
          8,
          8,
        );
        cluster.add(new THREE.Mesh(stemGeo, stemMat));

        const capProfile = [
          new THREE.Vector2(r * 1.02, 0.0),
          new THREE.Vector2(r * 0.92, r * 0.18),
          new THREE.Vector2(r * 0.58, r * 0.42),
          new THREE.Vector2(r * 0.22, r * 0.54),
          new THREE.Vector2(0.001, r * 0.58),
        ];
        const cap = new THREE.Mesh(new THREE.LatheGeometry(capProfile, 14), capMat);
        cap.position.set(mx + lean, my + h - r * 0.12, mz);
        cap.rotation.z = -lean * 0.7;

        const gills = new THREE.Mesh(new THREE.CircleGeometry(r * 0.95, 14), gillMat);
        gills.rotation.x = Math.PI / 2;
        gills.position.set(mx + lean, my + h - r * 0.1, mz);
        cluster.add(cap, gills);
      }

      group.add(cluster);
      break;
    }

    case 'cristal_savia': {
      const rootMat = new THREE.MeshStandardMaterial({ map: textures.bark, color: 0x463122, roughness: 0.92 });
      const mossMat = new THREE.MeshStandardMaterial({ color: 0x3f6e3a, roughness: 0.88 });
      const amberMat = new THREE.MeshPhysicalMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.45,
        roughness: 0.08,
        metalness: 0.04,
        clearcoat: 1.0,
        ior: 1.55,
      });
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 1.15,
        roughness: 0.2,
      });

      // Gnarled intertwining ancient root cradle
      const bed = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 1), mossMat);
      bed.scale.set(1.3, 0.38, 1.25);
      bed.position.y = 0.14;
      group.add(bed);

      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const rootGeo = createBranchingTube(
          [
            new THREE.Vector3(Math.cos(ang) * 0.12, 0.34, Math.sin(ang) * 0.12),
            new THREE.Vector3(Math.cos(ang + 0.3) * 0.36, 0.24, Math.sin(ang + 0.3) * 0.36),
            new THREE.Vector3(Math.cos(ang + 0.5) * 0.66, 0.04, Math.sin(ang + 0.5) * 0.66),
          ],
          (t) => THREE.MathUtils.lerp(0.085, 0.025, t),
          7,
          10,
        );
        const root = new THREE.Mesh(rootGeo, rootMat);
        root.castShadow = true;
        group.add(root);
      }

      // Faceted hexagonal amber resin crystals + trapped golden core droplets
      const crystalGroup = new THREE.Group();
      crystalGroup.name = 'animatedPart';
      const shards: Array<[number, number, number, number, number, number, number, number]> = [
        [0, 0.24, 0, 0.21, 0.82, 0.28, 0.04, -0.04],
        [-0.2, 0.22, 0.12, 0.14, 0.52, 0.2, 0.24, 0.26],
        [0.2, 0.22, -0.09, 0.15, 0.58, 0.22, -0.22, -0.22],
        [0.08, 0.2, 0.2, 0.11, 0.4, 0.16, 0.34, -0.14],
        [-0.14, 0.2, -0.18, 0.12, 0.44, 0.17, -0.28, 0.22],
      ];
      for (const [sx, sy, sz, sr, sh, th, rx, rz] of shards) {
        const shard = new THREE.Mesh(createHexCrystalGeo(sr, sh, th), amberMat);
        shard.position.set(sx, sy, sz);
        shard.rotation.set(rx, sx * 2, rz);
        shard.castShadow = true;
        crystalGroup.add(shard);
      }
      const coreDroplet = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), coreMat);
      coreDroplet.position.set(0, 0.68, 0);
      crystalGroup.add(coreDroplet);

      group.add(crystalGroup);
      break;
    }

    case 'iguana_basalto': {
      const scaleMat = new THREE.MeshPhysicalMaterial({
        color: 0x3e4c5e,
        roughness: 0.48,
        clearcoat: 0.25,
        sheen: 0.2,
      });
      const bellyMat = new THREE.MeshStandardMaterial({ color: 0x7c8a99, roughness: 0.62 });
      const crestMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.36 });

      const contactShadow = createAnimalContactShadow(textures, 1.35, 0.42);
      group.add(contactShadow);

      const bodyRig = new THREE.Group();
      group.add(bodyRig);

      // Sculpted reptile torso walking directly on canyon terrain (feet at y=0)
      const bodyProfile = [
        new THREE.Vector2(0.001, -0.32),
        new THREE.Vector2(0.095, -0.26),
        new THREE.Vector2(0.165, -0.04),
        new THREE.Vector2(0.16, 0.16),
        new THREE.Vector2(0.115, 0.28),
        new THREE.Vector2(0.001, 0.34),
      ];
      const bodyGeo = new THREE.LatheGeometry(bodyProfile, 12);
      bodyGeo.rotateX(Math.PI / 2);
      const body = new THREE.Mesh(bodyGeo, scaleMat);
      body.scale.set(1.12, 0.72, 1.0);
      body.position.set(0, 0.14, 0);
      body.castShadow = true;
      bodyRig.add(body);

      // Head + brow ridges + turquoise gular dewlap
      const headPivot = new THREE.Group();
      headPivot.position.set(0, 0.19, 0.33);
      bodyRig.add(headPivot);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), scaleMat);
      head.scale.set(0.95, 0.72, 1.38);
      head.position.set(0, 0.02, 0.06);
      head.rotation.x = -0.1;
      head.castShadow = true;
      headPivot.add(head);

      const dewlap = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.15, 6), crestMat);
      dewlap.scale.set(0.32, 1, 1.15);
      dewlap.rotation.x = Math.PI + 0.15;
      dewlap.position.set(0, -0.08, 0.05);
      headPivot.add(dewlap);

      for (const side of [-1, 1]) {
        const eye = createLayeredEye(0.024, 0xf59e0b, 0x050505, false);
        eye.position.set(side * 0.08, 0.045, 0.08);
        eye.rotation.y = side * 0.65;
        headPivot.add(eye);
      }

      // Graded curved dorsal crest spines along neck & back
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        const h = 0.075 + Math.sin(t * Math.PI) * 0.055;
        const spine = new THREE.Mesh(new THREE.ConeGeometry(0.02, h, 5), crestMat);
        spine.position.set(0, 0.26 - t * 0.05, 0.28 - i * 0.08);
        spine.rotation.x = -0.25;
        bodyRig.add(spine);
      }

      // 4 Sprawled jointed reptile legs pivoted at shoulder/hip sockets (claws at y=0.01)
      const iguanaLegs: AnimalLegJoint[] = [];
      for (const [lx, lz, isFront] of [
        [-0.13, 0.18, true],
        [0.13, 0.18, true],
        [-0.14, -0.18, false],
        [0.14, -0.18, false],
      ] as Array<[number, number, boolean]>) {
        const side: -1 | 1 = lx > 0 ? 1 : -1;
        const hipPivot = new THREE.Group();
        hipPivot.position.set(lx, 0.115, lz);

        const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.13, 4, 7), scaleMat);
        upper.position.set(side * 0.065, -0.005, 0);
        upper.rotation.z = side * 1.18;

        const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.02, 0.125, 6), bellyMat);
        lower.position.set(side * 0.125, -0.055, isFront ? 0.02 : -0.02);
        lower.rotation.z = -side * 0.18;

        const claws = new THREE.Mesh(new THREE.SphereGeometry(0.034, 6, 6), scaleMat);
        claws.scale.set(1.25, 0.35, 1.35);
        claws.position.set(side * 0.135, -0.1, isFront ? 0.04 : 0);

        hipPivot.add(upper, lower, claws);
        bodyRig.add(hipPivot);
        iguanaLegs.push({ hip: hipPivot, side, isFront });
      }

      // Long sweeping tapered whip tail pivoted at pelvis
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.12, -0.28);
      const tailGeo = createBranchingTube(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0.04, -0.045, -0.28),
          new THREE.Vector3(0.14, -0.09, -0.56),
          new THREE.Vector3(0.28, -0.1, -0.76),
        ],
        (t) => THREE.MathUtils.lerp(0.078, 0.012, t),
        8,
        14,
      );
      const tail = new THREE.Mesh(tailGeo, scaleMat);
      tail.castShadow = true;
      tailPivot.add(tail);
      bodyRig.add(tailPivot);

      group.userData.locomotion = {
        kind: 'reptile',
        bodyRig,
        baseBodyY: 0,
        headPivot,
        tailPivot,
        legs: iguanaLegs,
        contactShadow,
      } satisfies AnimalLocomotionRig;
      break;
    }

    case 'cactus_candelabro': {
      const cactusMat = new THREE.MeshStandardMaterial({ color: 0x4b7718, roughness: 0.68 });
      const spineMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 });
      const bloomMat = new THREE.MeshPhysicalMaterial({
        color: 0xfacc15,
        emissive: 0xca8a04,
        emissiveIntensity: 0.22,
        roughness: 0.32,
        clearcoat: 0.3,
        side: THREE.DoubleSide,
      });

      // Deeply pleated columnar trunk
      const trunk = new THREE.Mesh(createRibbedCactusGeo(0.24, 0.19, 1.95, 10), cactusMat);
      trunk.position.y = 0.975;
      trunk.castShadow = true;
      group.add(trunk);

      // Curved ribbed candelabra arms via TubeGeometry + ribbed vertical arm tips
      const armSpecs: Array<[number, number, number]> = [
        [-1, 0.85, 0.72],
        [1, 1.08, 0.64],
        [0.45, 0.72, 0.52],
      ];
      const petalGeo = createCurvedPetalGeo(0.14, 0.065, 0.025, 0.02, 0.3, 0.35);

      const addCrownBloom = (bx: number, by: number, bz: number, scale = 1.0) => {
        const crown = new THREE.Group();
        crown.position.set(bx, by, bz);
        crown.scale.setScalar(scale);
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const holder = new THREE.Group();
          holder.rotation.y = ang;
          const p = new THREE.Mesh(petalGeo, bloomMat);
          p.rotation.x = 0.75;
          p.position.z = 0.03;
          holder.add(p);
          crown.add(holder);
        }
        const center = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), spineMat);
        crown.add(center);
        group.add(crown);
      };

      for (const [dir, hStart, armHeight] of armSpecs) {
        const ang = dir === 0.45 ? 1.15 : dir > 0 ? 0 : Math.PI;
        const cx = Math.cos(ang);
        const cz = Math.sin(ang);
        const elbowGeo = createBranchingTube(
          [
            new THREE.Vector3(cx * 0.15, hStart, cz * 0.15),
            new THREE.Vector3(cx * 0.42, hStart + 0.04, cz * 0.42),
            new THREE.Vector3(cx * 0.54, hStart + 0.24, cz * 0.54),
          ],
          (t) => THREE.MathUtils.lerp(0.105, 0.13, t),
          9,
          10,
        );
        const elbow = new THREE.Mesh(elbowGeo, cactusMat);
        elbow.castShadow = true;
        group.add(elbow);

        const arm = new THREE.Mesh(createRibbedCactusGeo(0.135, 0.115, armHeight, 8), cactusMat);
        arm.position.set(cx * 0.54, hStart + 0.22 + armHeight * 0.5, cz * 0.54);
        arm.castShadow = true;
        group.add(arm);

        addCrownBloom(cx * 0.54, hStart + 0.2 + armHeight, cz * 0.54, 0.82);
      }

      // Fine spine tufts along main trunk ribs
      for (let h = 0.4; h <= 1.65; h += 0.35) {
        for (let r = 0; r < 5; r++) {
          const ang = (r / 5) * Math.PI * 2 + h;
          const spine = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.065, 4), spineMat);
          spine.position.set(Math.cos(ang) * 0.24, h, Math.sin(ang) * 0.24);
          spine.rotation.z = -Math.cos(ang) * Math.PI * 0.5;
          spine.rotation.x = Math.sin(ang) * Math.PI * 0.5;
          group.add(spine);
        }
      }

      addCrownBloom(0, 1.92, 0, 1.08);
      break;
    }

    case 'geoda_volcanica': {
      const shellMat = new THREE.MeshStandardMaterial({ map: textures.basaltStone, roughness: 0.94 });
      const agateMat = new THREE.MeshStandardMaterial({ color: 0xd8b4fe, roughness: 0.42 });
      const quartzMat = new THREE.MeshPhysicalMaterial({
        color: 0xa855f7,
        emissive: 0x7e22ce,
        emissiveIntensity: 0.55,
        roughness: 0.08,
        metalness: 0.06,
        clearcoat: 1.0,
        iridescence: 0.4,
      });

      // Hollow tilted volcanic basalt shell with banded chalcedony rim
      const shellProfile = [
        new THREE.Vector2(0.001, -0.58),
        new THREE.Vector2(0.55, -0.5),
        new THREE.Vector2(0.84, -0.18),
        new THREE.Vector2(0.76, 0.14),
        new THREE.Vector2(0.64, 0.14),
        new THREE.Vector2(0.58, -0.12),
        new THREE.Vector2(0.32, -0.35),
        new THREE.Vector2(0.001, -0.39),
      ];
      const geodeHolder = new THREE.Group();
      geodeHolder.position.set(0, 0.56, 0);
      geodeHolder.rotation.x = 0.72;
      group.add(geodeHolder);

      const shell = new THREE.Mesh(new THREE.LatheGeometry(shellProfile, 11), shellMat);
      shell.castShadow = true;
      shell.receiveShadow = true;
      geodeHolder.add(shell);

      const agateRim = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.055, 8, 18), agateMat);
      agateRim.rotation.x = Math.PI / 2;
      agateRim.position.y = 0.14;
      geodeHolder.add(agateRim);

      // Cluster of sharp faceted amethyst crystal points lining the cavity
      const cluster = new THREE.Group();
      cluster.name = 'animatedPart';
      const points: Array<[number, number, number, number, number, number, number]> = [
        [0, -0.36, 0, 0.14, 0.36, 0.05, 0],
        [-0.22, -0.3, 0.14, 0.11, 0.28, -0.35, -0.45],
        [0.24, -0.3, 0.12, 0.12, 0.32, -0.32, 0.45],
        [-0.18, -0.3, -0.18, 0.11, 0.3, 0.35, -0.38],
        [0.18, -0.28, -0.2, 0.1, 0.27, 0.42, 0.36],
        [0, -0.28, 0.25, 0.1, 0.25, -0.5, 0],
        [0, -0.26, -0.26, 0.1, 0.26, 0.52, 0],
      ];
      for (const [cx, cy, cz, cr, ch, rx, rz] of points) {
        const prism = new THREE.Mesh(createHexCrystalGeo(cr, ch, cr * 1.15), quartzMat);
        prism.position.set(cx, cy, cz);
        prism.rotation.set(rx, cx * 3, rz);
        cluster.add(prism);
      }
      geodeHolder.add(cluster);
      break;
    }

    case 'cangrejo_violinista': {
      const shellMat = new THREE.MeshPhysicalMaterial({
        color: 0xe11d48,
        roughness: 0.26,
        clearcoat: 0.75,
      });
      const clawMat = new THREE.MeshPhysicalMaterial({
        color: 0xf97316,
        roughness: 0.3,
        clearcoat: 0.65,
      });
      const creamClawMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35 });
      const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0x090b0f, roughness: 0.1, clearcoat: 1.0 });

      const contactShadow = createAnimalContactShadow(textures, 1.02, 0.38);
      group.add(contactShadow);

      const bodyRig = new THREE.Group();
      group.add(bodyRig);

      // Sculpted trapezoidal fiddler carapace directly above walking legs
      const carapaceShape = new THREE.Shape();
      carapaceShape.moveTo(-0.28, 0.14);
      carapaceShape.quadraticCurveTo(0, 0.22, 0.28, 0.14);
      carapaceShape.lineTo(0.2, -0.16);
      carapaceShape.quadraticCurveTo(0, -0.21, -0.2, -0.16);
      carapaceShape.closePath();

      const carapaceGeo = new THREE.ExtrudeGeometry(carapaceShape, {
        depth: 0.12,
        bevelEnabled: true,
        bevelThickness: 0.055,
        bevelSize: 0.05,
        bevelSegments: 3,
      });
      carapaceGeo.rotateX(Math.PI / 2);
      const carapace = new THREE.Mesh(carapaceGeo, shellMat);
      carapace.position.set(0, 0.2, 0);
      carapace.castShadow = true;
      bodyRig.add(carapace);

      // Vertical eyestalks & glossy eyes
      for (const side of [-1, 1]) {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.16, 6), shellMat);
        stalk.position.set(side * 0.085, 0.28, 0.16);
        stalk.rotation.z = -side * 0.12;
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), eyeMat);
        eye.position.set(side * 0.095, 0.36, 0.16);
        bodyRig.add(stalk, eye);
      }

      // 4 pairs of articulated walking legs touching y = 0 on shore sand
      const crabLegs: AnimalLegJoint[] = [];
      for (const side of [-1, 1] as const) {
        for (let l = 0; l < 4; l++) {
          const zOff = 0.09 - l * 0.085;
          const baseYaw = side * (1.5 - l) * 0.24;
          const legHolder = new THREE.Group();
          legHolder.position.set(side * 0.24, 0.13, zOff);
          legHolder.rotation.y = baseYaw;

          const femur = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.16, 4, 6), shellMat);
          femur.position.set(side * 0.08, 0.04, 0);
          femur.rotation.z = -side * 1.15;

          const dactyl = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.18, 5), shellMat);
          dactyl.position.set(side * 0.17, -0.045, 0);
          dactyl.rotation.z = side * (Math.PI - 0.35);
          legHolder.add(femur, dactyl);
          bodyRig.add(legHolder);
          crabLegs.push({
            hip: legHolder,
            side,
            baseRotY: baseYaw,
          });
        }
      }

      // Small left feeding claw
      const smallClaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.1, 4, 6), clawMat);
      smallClaw.position.set(-0.26, 0.13, 0.2);
      smallClaw.rotation.set(0.3, 0.6, Math.PI / 2);
      bodyRig.add(smallClaw);

      // Articulated oversized right crusher claw (animatedPart rotates Z)
      const bigClaw = new THREE.Group();
      bigClaw.name = 'animatedPart';
      bigClaw.position.set(0.24, 0.17, 0.2);

      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), clawMat);
      palm.scale.set(1.35, 0.92, 0.65);
      palm.position.set(0.14, 0.02, 0.03);
      palm.castShadow = true;

      const fixedFinger = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.24, 7), creamClawMat);
      fixedFinger.rotation.z = -Math.PI / 2 - 0.14;
      fixedFinger.position.set(0.31, -0.02, 0.03);

      const dactylFinger = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.25, 7), creamClawMat);
      dactylFinger.rotation.z = -Math.PI / 2 + 0.24;
      dactylFinger.position.set(0.31, 0.085, 0.03);

      bigClaw.add(palm, fixedFinger, dactylFinger);
      bodyRig.add(bigClaw);

      group.userData.locomotion = {
        kind: 'crab',
        bodyRig,
        baseBodyY: 0,
        legs: crabLegs,
        clawPivot: bigClaw,
        contactShadow,
      } satisfies AnimalLocomotionRig;
      break;
    }

    case 'estrella_mar': {
      const rockMat = new THREE.MeshStandardMaterial({ map: textures.basaltStone, roughness: 0.72 });
      const kelpMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45, side: THREE.DoubleSide });
      const starMat = new THREE.MeshPhysicalMaterial({
        color: 0x2563eb,
        roughness: 0.22,
        clearcoat: 0.92,
        sheen: 0.3,
        sheenColor: new THREE.Color(0x93c5fd),
      });
      const noduleMat = new THREE.MeshPhysicalMaterial({
        color: 0x93c5fd,
        roughness: 0.25,
        clearcoat: 0.9,
      });

      // Wave-smoothed coastal rock mound + kelp ribbon accents
      const rock = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.94, 0.26, 12), rockMat);
      rock.position.y = 0.13;
      rock.receiveShadow = true;
      rock.castShadow = true;
      group.add(rock);

      const kelpGeo = createCurvedPetalGeo(0.45, 0.14, 0.03, 0.16, 0.2, 0.35);
      for (const ang of [0.8, 3.6]) {
        const kelp = new THREE.Mesh(kelpGeo, kelpMat);
        kelp.position.set(Math.cos(ang) * 0.52, 0.24, Math.sin(ang) * 0.52);
        kelp.rotation.order = 'YXZ';
        kelp.rotation.y = ang;
        kelp.rotation.x = 1.28;
        group.add(kelp);
      }

      // Organic 5-armed Linckia sea star conforming gently over the rock dome
      const star = new THREE.Group();
      star.position.y = 0.285;

      const disc = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), starMat);
      disc.scale.set(1.1, 0.45, 1.1);
      disc.castShadow = true;
      star.add(disc);

      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const armHolder = new THREE.Group();
        armHolder.rotation.y = ang + (i === 2 ? 0.1 : 0);

        const armGeo = createBranchingTube(
          [
            new THREE.Vector3(0.05, 0.01, 0),
            new THREE.Vector3(0.24, 0.005, i === 1 ? 0.04 : 0),
            new THREE.Vector3(0.44, -0.02, i === 1 ? 0.06 : -0.02),
            new THREE.Vector3(0.58, -0.045, i === 1 ? 0.05 : -0.02),
          ],
          (t) => THREE.MathUtils.lerp(0.085, 0.02, t),
          8,
          10,
        );
        const arm = new THREE.Mesh(armGeo, starMat);
        arm.castShadow = true;
        armHolder.add(arm);

        // Dorsal papillae nodules along each arm
        for (let n = 0; n < 4; n++) {
          const nod = new THREE.Mesh(new THREE.SphereGeometry(0.018 - n * 0.002, 6, 6), noduleMat);
          nod.position.set(0.14 + n * 0.11, 0.058 - n * 0.018, 0);
          armHolder.add(nod);
        }
        star.add(armHolder);
      }
      group.add(star);
      break;
    }

    case 'espada_plateada': {
      const ashMat = new THREE.MeshStandardMaterial({ map: textures.basaltStone, color: 0x3b3736, roughness: 0.95 });
      const silverMat = new THREE.MeshPhysicalMaterial({
        color: 0xdbeafe,
        roughness: 0.42,
        metalness: 0.18,
        sheen: 0.9,
        sheenColor: new THREE.Color(0xffffff),
        side: THREE.DoubleSide,
      });
      const stalkMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.65 });
      const bloomMat = new THREE.MeshPhysicalMaterial({
        color: 0xe11d48,
        emissive: 0x9f1239,
        emissiveIntensity: 0.25,
        roughness: 0.34,
        sheen: 0.4,
        side: THREE.DoubleSide,
      });
      const stamenMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35 });

      const mound = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.76, 0.22, 12), ashMat);
      mound.position.y = 0.11;
      mound.receiveShadow = true;
      group.add(mound);

      // Dense 3-tier silver velvet rosette blades
      const bladeGeo = createCurvedPetalGeo(0.76, 0.11, 0.032, 0.12, 0.45, 0.45);
      const bladeTiers = [
        { count: 12, tilt: 1.08, y: 0.22, scale: 1.0 },
        { count: 10, tilt: 0.68, y: 0.27, scale: 0.9 },
        { count: 7, tilt: 0.34, y: 0.31, scale: 0.74 },
      ];
      for (const tier of bladeTiers) {
        for (let i = 0; i < tier.count; i++) {
          const ang = (i / tier.count) * Math.PI * 2 + tier.tilt;
          const blade = new THREE.Mesh(bladeGeo, silverMat);
          blade.scale.setScalar(tier.scale);
          blade.position.set(Math.sin(ang) * 0.08, tier.y, Math.cos(ang) * 0.08);
          blade.rotation.order = 'YXZ';
          blade.rotation.y = ang;
          blade.rotation.x = tier.tilt;
          blade.castShadow = true;
          group.add(blade);
        }
      }

      // Central burgundy flower stalk with spiraled rosette flower heads
      const spike = new THREE.Group();
      spike.name = 'animatedPart';
      spike.position.y = 0.28;

      const stemGeo = createBranchingTube(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0.02, 0.65, 0),
          new THREE.Vector3(0, 1.35, 0),
        ],
        (t) => THREE.MathUtils.lerp(0.08, 0.028, t),
        8,
        10,
      );
      const stem = new THREE.Mesh(stemGeo, stalkMat);
      stem.castShadow = true;
      spike.add(stem);

      for (let f = 0; f < 10; f++) {
        const t = f / 9;
        const ang = f * 2.4;
        const fy = 0.56 + t * 0.72;
        const rad = THREE.MathUtils.lerp(0.11, 0.05, t);
        const floret = new THREE.Mesh(new THREE.SphereGeometry(0.075 - t * 0.025, 8, 8), bloomMat);
        floret.position.set(Math.cos(ang) * rad, fy, Math.sin(ang) * rad);
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), stamenMat);
        core.position.set(Math.cos(ang) * (rad + 0.045), fy, Math.sin(ang) * (rad + 0.045));
        spike.add(floret, core);
      }
      group.add(spike);
      break;
    }

    case 'salamandra_ceniza': {
      const skinMat = new THREE.MeshPhysicalMaterial({
        color: 0x16181d,
        roughness: 0.1,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
      });
      const magmaMat = new THREE.MeshStandardMaterial({
        color: 0xfb923c,
        emissive: 0xea580c,
        emissiveIntensity: 0.78,
        roughness: 0.28,
      });

      const contactShadow = createAnimalContactShadow(textures, 1.05, 0.4);
      group.add(contactShadow);

      const bodyRig = new THREE.Group();
      group.add(bodyRig);

      // Glistening obsidian salamander torso walking directly on volcanic ash/basalt
      const bodyProfile = [
        new THREE.Vector2(0.001, -0.26),
        new THREE.Vector2(0.085, -0.2),
        new THREE.Vector2(0.135, -0.02),
        new THREE.Vector2(0.125, 0.15),
        new THREE.Vector2(0.085, 0.24),
        new THREE.Vector2(0.001, 0.28),
      ];
      const bodyGeo = new THREE.LatheGeometry(bodyProfile, 12);
      bodyGeo.rotateX(Math.PI / 2);
      const body = new THREE.Mesh(bodyGeo, skinMat);
      body.scale.set(1.08, 0.74, 1.0);
      body.position.set(0, 0.11, 0.02);
      body.castShadow = true;
      bodyRig.add(body);

      // Sculpted rounded amphibian head + parotoid glands + golden eyes
      const headPivot = new THREE.Group();
      headPivot.position.set(0, 0.13, 0.27);
      bodyRig.add(headPivot);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), skinMat);
      head.scale.set(1.08, 0.72, 1.24);
      head.position.set(0, 0, 0.05);
      headPivot.add(head);

      for (const side of [-1, 1]) {
        const gland = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.06, 4, 6), magmaMat);
        gland.rotation.x = Math.PI / 2;
        gland.position.set(side * 0.075, 0.03, -0.03);
        const eye = createLayeredEye(0.028, 0xfacc15, 0x050505, false);
        eye.position.set(side * 0.072, 0.045, 0.1);
        eye.rotation.y = side * 0.48;
        headPivot.add(gland, eye);
      }

      // Magma-orange dorsal aposematic spots
      for (const [sx, sy, sz, sr] of [
        [-0.045, 0.195, 0.11, 0.038],
        [0.055, 0.2, -0.03, 0.042],
        [-0.04, 0.185, -0.14, 0.034],
        [0.045, 0.175, 0.2, 0.03],
      ]) {
        const spot = new THREE.Mesh(new THREE.SphereGeometry(sr, 7, 7), magmaMat);
        spot.scale.set(0.95, 0.42, 1.25);
        spot.position.set(sx, sy, sz);
        bodyRig.add(spot);
      }

      // 4 Sprawled amphibian limbs with delicate splayed toes at y = 0.01
      const salamanderLegs: AnimalLegJoint[] = [];
      for (const [lx, lz, isFront] of [
        [-0.115, 0.16, true],
        [0.115, 0.16, true],
        [-0.115, -0.16, false],
        [0.115, -0.16, false],
      ] as Array<[number, number, boolean]>) {
        const side: -1 | 1 = lx > 0 ? 1 : -1;
        const hipPivot = new THREE.Group();
        hipPivot.position.set(lx, 0.088, lz);

        const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.09, 4, 6), skinMat);
        upper.position.set(side * 0.045, -0.005, 0);
        upper.rotation.z = side * 1.12;

        const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.09, 6), skinMat);
        lower.position.set(side * 0.09, -0.045, isFront ? 0.02 : -0.02);
        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), skinMat);
        foot.scale.set(1.2, 0.35, 1.3);
        foot.position.set(side * 0.1, -0.075, isFront ? 0.035 : 0);

        hipPivot.add(upper, lower, foot);
        bodyRig.add(hipPivot);
        salamanderLegs.push({ hip: hipPivot, side, isFront });
      }

      // Curved undulating tail (animatedPart rotates Y)
      const tailPivot = new THREE.Group();
      tailPivot.name = 'animatedPart';
      tailPivot.position.set(0, 0.1, -0.22);

      const tailGeo = createBranchingTube(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0.04, -0.01, -0.18),
          new THREE.Vector3(-0.02, -0.015, -0.36),
          new THREE.Vector3(0.03, 0.01, -0.52),
        ],
        (t) => THREE.MathUtils.lerp(0.068, 0.014, t),
        8,
        12,
      );
      const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), magmaMat);
      tailTip.position.set(0.01, 0.015, -0.38);
      tailPivot.add(new THREE.Mesh(tailGeo, skinMat), tailTip);
      bodyRig.add(tailPivot);

      group.userData.locomotion = {
        kind: 'reptile',
        bodyRig,
        baseBodyY: 0,
        headPivot,
        tailPivot,
        legs: salamanderLegs,
        contactShadow,
      } satisfies AnimalLocomotionRig;
      break;
    }

    case 'helecho_lava': {
      const basaltMat = new THREE.MeshStandardMaterial({ map: textures.basaltStone, roughness: 0.94 });
      const rachisMat = new THREE.MeshStandardMaterial({ color: 0x7f3f26, roughness: 0.72 });
      const frondMat = new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x15803d,
        emissiveIntensity: 0.14,
        roughness: 0.45,
        side: THREE.DoubleSide,
      });

      // Split pahoehoe volcanic rock crevice
      const rockA = new THREE.Mesh(new THREE.DodecahedronGeometry(0.54, 1), basaltMat);
      rockA.scale.set(1.25, 0.56, 1.05);
      rockA.position.set(-0.22, 0.22, -0.04);
      rockA.rotation.z = 0.18;
      rockA.castShadow = true;

      const rockB = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), basaltMat);
      rockB.scale.set(1.15, 0.5, 0.96);
      rockB.position.set(0.28, 0.18, 0.08);
      rockB.rotation.z = -0.22;
      rockB.castShadow = true;
      group.add(rockA, rockB);

      // Crown of 7 arched pinnate lava-fern fronds + central fiddlehead
      const fronds = new THREE.Group();
      fronds.name = 'animatedPart';
      fronds.position.set(0.02, 0.34, 0.02);

      for (let i = 0; i < 7; i++) {
        const frond = createPinnateFrond(
          rachisMat,
          frondMat,
          0.95 + (i % 2) * 0.16,
          0.2,
          0.32 + (i % 2) * 0.1,
          0.26,
          7,
        );
        frond.rotation.y = (i / 7) * Math.PI * 2;
        fronds.add(frond);
      }
      group.add(fronds);
      break;
    }

    case 'halcon_crater': {
      const spireMat = new THREE.MeshStandardMaterial({ map: textures.basaltStone, roughness: 0.92 });
      const slateMat = new THREE.MeshPhysicalMaterial({
        color: 0x334155,
        roughness: 0.55,
        sheen: 0.35,
        sheenColor: new THREE.Color(0x94a3b8),
      });
      const wingMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.58,
        side: THREE.DoubleSide,
      });
      const chestMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
      const barMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72 });
      const beakMat = new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.25, clearcoat: 0.5 });
      const talonMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });

      // Jagged volcanic basalt pinnacle extending to ground (yOffset: 1.5)
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.54, 1.56, 7), spireMat);
      spire.position.y = -0.78;
      spire.castShadow = true;
      spire.receiveShadow = true;
      group.add(spire);

      // Proud upright peregrine falcon breast & slate mantle
      const torsoProfile = [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.11, 0.08),
        new THREE.Vector2(0.195, 0.3),
        new THREE.Vector2(0.185, 0.48),
        new THREE.Vector2(0.12, 0.6),
        new THREE.Vector2(0.001, 0.64),
      ];
      const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 14), chestMat);
      torso.position.set(0, 0.06, 0.02);
      torso.rotation.x = 0.22;
      torso.castShadow = true;
      group.add(torso);

      // Subtle dark horizontal barring on lower falcon breast
      for (const [bx, by, bz] of [
        [-0.07, 0.25, 0.19],
        [0.07, 0.25, 0.19],
        [0, 0.18, 0.18],
      ]) {
        const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.04, 4, 6), barMat);
        bar.rotation.z = Math.PI / 2;
        bar.position.set(bx, by, bz);
        group.add(bar);
      }

      // Swept-back pointed primary wings crossing over banded tail
      const wingGeo = createCurvedPetalGeo(0.64, 0.22, 0.045, 0.06, 0.55, 0.4);
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(wingGeo, wingMat);
        wing.position.set(side * 0.165, 0.56, 0.0);
        wing.rotation.order = 'ZYX';
        wing.rotation.set(Math.PI + 0.26, side * (Math.PI / 2 - 0.16), 0);
        wing.castShadow = true;
        group.add(wing);

        // Yellow feathered legs & gripping talons
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.02, 0.14, 7), beakMat);
        leg.position.set(side * 0.09, 0.07, 0.08);
        group.add(leg);
        for (const tAng of [-0.35, 0, 0.35]) {
          const talon = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.055, 5), talonMat);
          talon.position.set(side * 0.09 + tAng * 0.06, 0.015, 0.12);
          talon.rotation.x = 1.95;
          group.add(talon);
        }
      }

      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.46, 6), slateMat);
      tail.scale.set(1.0, 1, 0.3);
      tail.position.set(0, 0.06, -0.23);
      tail.rotation.x = -Math.PI + 0.38;
      group.add(tail);

      // Helmeted raptor head with malar stripe (bigotera), golden cere & hooked beak
      const headGroup = new THREE.Group();
      headGroup.name = 'animatedPart';
      headGroup.position.set(0, 0.68, 0.1);

      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.142, 12, 10), slateMat);
      skull.scale.set(0.96, 0.94, 1.08);
      skull.castShadow = true;
      headGroup.add(skull);

      for (const side of [-1, 1]) {
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), chestMat);
        cheek.scale.set(0.9, 0.85, 1.1);
        cheek.position.set(side * 0.075, -0.04, 0.07);
        const malar = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.06, 4, 6), talonMat);
        malar.position.set(side * 0.078, -0.025, 0.115);
        malar.rotation.z = side * 0.2;
        const eyeRing = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 6, 10), beakMat);
        eyeRing.position.set(side * 0.088, 0.025, 0.095);
        eyeRing.rotation.y = side * 0.45;
        const eye = createLayeredEye(0.025, 0x1e1b18, 0x000000, false);
        eye.position.set(side * 0.09, 0.025, 0.098);
        eye.rotation.y = side * 0.45;
        headGroup.add(cheek, malar, eyeRing, eye);
      }

      const cere = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), beakMat);
      cere.position.set(0, 0.005, 0.145);
      const upperBeak = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.13, 6), talonMat);
      upperBeak.rotation.x = Math.PI / 2 + 0.48;
      upperBeak.position.set(0, -0.025, 0.185);
      headGroup.add(cere, upperBeak);

      group.add(headGroup);
      break;
    }

    case 'ajolote_manantial': {
      const skinMat = new THREE.MeshPhysicalMaterial({
        color: 0xfcd34d,
        emissive: 0xd97706,
        emissiveIntensity: 0.16,
        roughness: 0.24,
        clearcoat: 0.85,
      });
      const bellyMat = new THREE.MeshPhysicalMaterial({ color: 0xfef3c7, roughness: 0.3, clearcoat: 0.6 });
      const gillMat = new THREE.MeshStandardMaterial({
        color: 0xfb7185,
        emissive: 0xe11d48,
        emissiveIntensity: 0.32,
        roughness: 0.45,
      });

      const contactShadow = createAnimalContactShadow(textures, 1.0, 0.3);
      group.add(contactShadow);

      const bodyRig = new THREE.Group();
      group.add(bodyRig);

      const torsoGeo = new THREE.CapsuleGeometry(0.11, 0.4, 8, 12);
      torsoGeo.rotateX(Math.PI / 2);
      const torso = new THREE.Mesh(torsoGeo, skinMat);
      torso.scale.set(1.1, 0.85, 1.0);
      torso.position.set(0, 0.14, 0);
      torso.castShadow = true;
      bodyRig.add(torso);

      const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.34, 6, 10), bellyMat);
      belly.rotation.x = Math.PI / 2;
      belly.position.set(0, 0.105, 0);
      bodyRig.add(belly);

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.14, -0.24);
      const tailGeo = createBranchingTube(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0, -0.01, -0.24),
          new THREE.Vector3(0, 0.01, -0.5),
        ],
        (t) => THREE.MathUtils.lerp(0.075, 0.014, t),
        7,
        10,
      );
      const tail = new THREE.Mesh(tailGeo, skinMat);
      const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.16, 0.44), bellyMat);
      tailFin.position.set(0, 0.03, -0.26);
      tailPivot.add(tail, tailFin);
      bodyRig.add(tailPivot);

      const axLegs: AnimalLegJoint[] = [];
      for (const [lx, lz, isFront] of [
        [-0.12, 0.16, true],
        [0.12, 0.16, true],
        [-0.12, -0.15, false],
        [0.12, -0.15, false],
      ] as Array<[number, number, boolean]>) {
        const legPivot = new THREE.Group();
        legPivot.position.set(lx, 0.12, lz);
        const side = lx < 0 ? -1 : 1;
        const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.12, 5, 8), skinMat);
        limb.rotation.z = side * 0.72;
        limb.position.set(side * 0.06, -0.05, 0);
        legPivot.add(limb);
        bodyRig.add(legPivot);
        axLegs.push({ hip: legPivot, side, isFront });
      }

      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.16, 0.28);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), skinMat);
      head.scale.set(1.22, 0.78, 1.05);
      headGroup.add(head);

      for (const side of [-1, 1]) {
        const eye = createLayeredEye(0.022, 0x1e293b, 0x020617, false);
        eye.position.set(side * 0.095, 0.04, 0.08);
        headGroup.add(eye);
        for (let g = 0; g < 3; g++) {
          const gill = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.14, 5), gillMat);
          gill.position.set(side * (0.14 + g * 0.012), 0.03 + g * 0.028, -0.02 - g * 0.025);
          gill.rotation.z = -side * (1.2 - g * 0.18);
          headGroup.add(gill);
        }
      }
      bodyRig.add(headGroup);

      group.userData.locomotion = {
        kind: 'reptile',
        bodyRig,
        baseBodyY: 0,
        headPivot: headGroup,
        tailPivot,
        legs: axLegs,
        contactShadow,
      } satisfies AnimalLocomotionRig;
      break;
    }

    case 'seta_espectral': {
      const woodMat = new THREE.MeshStandardMaterial({ map: textures.bark, color: 0x423326, roughness: 0.94 });
      const stemMat = new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        emissive: 0x0284c7,
        emissiveIntensity: 0.28,
        roughness: 0.25,
        transparent: true,
        opacity: 0.9,
      });
      const capMat = new THREE.MeshPhysicalMaterial({
        color: 0x7dd3fc,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.95,
        roughness: 0.18,
        clearcoat: 0.9,
        transparent: true,
        opacity: 0.88,
      });

      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.1, 10), woodMat);
      log.rotation.z = Math.PI / 2;
      log.position.y = 0.16;
      log.castShadow = true;
      group.add(log);

      const cluster = new THREE.Group();
      cluster.name = 'animatedPart';
      for (const [mx, my, mz, s] of [
        [0, 0.28, 0, 1.0],
        [-0.25, 0.24, 0.08, 0.72],
        [0.24, 0.26, -0.05, 0.82],
        [0.08, 0.23, 0.14, 0.56],
      ]) {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022 * s, 0.036 * s, 0.42 * s, 8), stemMat);
        stem.position.set(mx, my + 0.18 * s, mz);
        const cap = new THREE.Mesh(
          new THREE.SphereGeometry(0.2 * s, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
          capMat,
        );
        cap.scale.set(1.12, 0.75, 1.12);
        cap.position.set(mx, my + 0.36 * s, mz);
        cluster.add(stem, cap);
      }
      group.add(cluster);
      break;
    }

    case 'colibri_esmeralda': {
      const emeraldMat = new THREE.MeshPhysicalMaterial({
        color: 0x10b981,
        emissive: 0x047857,
        emissiveIntensity: 0.25,
        roughness: 0.22,
        metalness: 0.35,
        clearcoat: 0.8,
      });
      const throatMat = new THREE.MeshPhysicalMaterial({
        color: 0x2dd4bf,
        emissive: 0x0d9488,
        emissiveIntensity: 0.45,
        roughness: 0.18,
        metalness: 0.4,
      });
      const wingMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.55,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
      });
      const beakMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 });

      const holder = new THREE.Group();
      holder.name = 'animatedPart';

      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.22, 8, 12), emeraldMat);
      body.rotation.x = Math.PI / 2 - 0.35;
      body.castShadow = true;
      holder.add(body);

      const gorget = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), throatMat);
      gorget.position.set(0, 0.04, 0.11);
      holder.add(gorget);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), emeraldMat);
      head.position.set(0, 0.12, 0.15);
      holder.add(head);

      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.26, 6), beakMat);
      beak.rotation.x = Math.PI / 2 + 0.08;
      beak.position.set(0, 0.11, 0.32);
      holder.add(beak);

      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 5), wingMat);
      tail.scale.set(1.2, 1, 0.3);
      tail.rotation.x = -Math.PI + 0.45;
      tail.position.set(0, -0.1, -0.18);
      holder.add(tail);

      const wingGeo = createCurvedPetalGeo(0.32, 0.11, 0.02, 0.01, 0.4, 0.2);
      const wingLeft = new THREE.Group();
      const wL = new THREE.Mesh(wingGeo, wingMat);
      wL.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
      wL.position.set(-0.04, 0.08, 0.02);
      wingLeft.add(wL);

      const wingRight = new THREE.Group();
      const wR = new THREE.Mesh(wingGeo, wingMat);
      wR.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
      wR.position.set(0.04, 0.08, 0.02);
      wingRight.add(wR);

      holder.add(wingLeft, wingRight);
      group.add(holder);

      group.userData.locomotion = {
        kind: 'butterfly',
        bodyRig: holder,
        baseBodyY: 0,
        legs: [],
        wingLeft,
        wingRight,
      } satisfies AnimalLocomotionRig;
      break;
    }

    case 'pelicano_costero':
    default: {
      const postMat = new THREE.MeshStandardMaterial({ map: textures.bark, color: 0x563d2d, roughness: 0.92 });
      const ropeMat = new THREE.MeshStandardMaterial({ color: 0xc2a378, roughness: 0.88 });
      const bodyMat = new THREE.MeshPhysicalMaterial({
        color: 0x94a3b8,
        roughness: 0.66,
        sheen: 0.3,
        sheenColor: new THREE.Color(0xe2e8f0),
      });
      const wingMat = new THREE.MeshStandardMaterial({
        color: 0x64748b,
        roughness: 0.72,
        side: THREE.DoubleSide,
      });
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.66 });
      const crestMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.65 });
      const billMat = new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.3, clearcoat: 0.45 });
      const pouchMat = new THREE.MeshPhysicalMaterial({
        color: 0xea580c,
        roughness: 0.42,
        clearcoat: 0.35,
      });

      // Barnacle-weathered wooden dock piling (yOffset: 0.9) + coiled rope
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.0, 12), postMat);
      piling.position.y = -0.45;
      piling.castShadow = true;
      piling.receiveShadow = true;
      group.add(piling);

      for (let r = 0; r < 2; r++) {
        const rope = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.025, 6, 14), ropeMat);
        rope.rotation.x = Math.PI / 2;
        rope.position.y = -0.14 - r * 0.05;
        group.add(rope);
      }

      // Heavy perched seabird torso + layered folded wings & webbed feet
      const torsoProfile = [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.14, 0.08),
        new THREE.Vector2(0.24, 0.28),
        new THREE.Vector2(0.22, 0.48),
        new THREE.Vector2(0.13, 0.62),
        new THREE.Vector2(0.001, 0.66),
      ];
      const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 14), bodyMat);
      torso.position.set(0, 0.06, -0.02);
      torso.rotation.x = 0.26;
      torso.castShadow = true;
      group.add(torso);

      const wingGeo = createCurvedPetalGeo(0.58, 0.26, 0.065, 0.06, 0.35, 0.35);
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(wingGeo, wingMat);
        wing.position.set(side * 0.215, 0.54, 0.02);
        wing.rotation.order = 'ZYX';
        wing.rotation.set(Math.PI + 0.22, side * (Math.PI / 2 - 0.15), 0);
        wing.castShadow = true;
        group.add(wing);

        const webFoot = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.12, 5), billMat);
        webFoot.scale.set(1.1, 0.35, 1.2);
        webFoot.rotation.x = Math.PI / 2;
        webFoot.position.set(side * 0.11, 0.06, 0.1);
        group.add(webFoot);
      }

      // Curved S-neck, crested head, hooked upper mandible & sagging gular pouch (animatedPart rotates Y)
      const headGroup = new THREE.Group();
      headGroup.name = 'animatedPart';
      headGroup.position.set(0, 0.66, 0.12);

      const neckGeo = createBranchingTube(
        [
          new THREE.Vector3(0, -0.06, -0.04),
          new THREE.Vector3(0, 0.06, -0.08),
          new THREE.Vector3(0, 0.18, 0.0),
        ],
        (t) => THREE.MathUtils.lerp(0.105, 0.072, t),
        9,
        8,
      );
      headGroup.add(new THREE.Mesh(neckGeo, whiteMat));

      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), whiteMat);
      skull.scale.set(0.92, 0.9, 1.18);
      skull.position.set(0, 0.2, 0.02);
      headGroup.add(skull);

      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 6), crestMat);
      crest.rotation.x = -Math.PI / 2 + 0.35;
      crest.position.set(0, 0.22, -0.1);
      headGroup.add(crest);

      for (const side of [-1, 1]) {
        const eye = createLayeredEye(0.024, 0x38bdf8, 0x050505, false);
        eye.position.set(side * 0.078, 0.22, 0.075);
        eye.rotation.y = side * 0.58;
        headGroup.add(eye);
      }

      // Long slender upper bill with hooked tip + sagging gular throat pouch underneath
      const upperBill = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.48, 8), billMat);
      upperBill.scale.set(0.85, 1, 0.55);
      upperBill.rotation.x = Math.PI / 2 + 0.18;
      upperBill.position.set(0, 0.15, 0.29);

      const billHook = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.05, 5), pouchMat);
      billHook.rotation.x = Math.PI + 0.2;
      billHook.position.set(0, 0.095, 0.52);

      const pouchGeo = createBranchingTube(
        [
          new THREE.Vector3(0, 0.14, 0.08),
          new THREE.Vector3(0, 0.04, 0.22),
          new THREE.Vector3(0, 0.06, 0.38),
          new THREE.Vector3(0, 0.11, 0.5),
        ],
        (t) => 0.015 + Math.sin(t * Math.PI) * 0.068,
        8,
        10,
      );
      const pouch = new THREE.Mesh(pouchGeo, pouchMat);
      pouch.scale.set(0.75, 1.15, 1.0);
      headGroup.add(upperBill, billHook, pouch);

      group.add(headGroup);
      break;
    }
  }

  return group;
}

export function createMissionPropModel(kind: InteractableKind, textures: ProceduralTextures): THREE.Group {
  const group = new THREE.Group();

  if (kind === 'debris') {
    const plasticMat = new THREE.MeshPhysicalMaterial({ color: 0x60a5fa, roughness: 0.22, clearcoat: 0.8 });
    const crateMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.55 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.55, 12), crateMat);
    barrel.rotation.z = 1.15;
    barrel.position.set(0, 0.24, 0);
    barrel.castShadow = true;
    group.add(barrel);

    const bottle1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.34, 8), plasticMat);
    bottle1.rotation.set(0.4, 0.6, 1.3);
    bottle1.position.set(0.32, 0.12, 0.22);
    group.add(bottle1);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 8, 14), capMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(-0.28, 0.06, 0.26);
    group.add(ring);
  } else if (kind === 'sapling_plot') {
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x3b2718, roughness: 0.95 });
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.8 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.5 });
    const trunkMat = new THREE.MeshStandardMaterial({ map: textures.bark, color: 0x6b4423, roughness: 0.88 });

    const mound = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 0.18, 12), soilMat);
    mound.position.y = 0.09;
    mound.receiveShadow = true;
    group.add(mound);

    const marker = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.65, 8), ringMat);
    marker.position.set(0.42, 0.32, 0);
    group.add(marker);

    const sapling = new THREE.Group();
    sapling.name = 'grownSapling';
    sapling.scale.setScalar(0.001);
    sapling.visible = false;

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.5, 8), trunkMat);
    trunk.position.y = 0.75;
    trunk.castShadow = true;
    sapling.add(trunk);

    const canopy1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.7, 1), leafMat);
    canopy1.position.y = 1.75;
    canopy1.castShadow = true;
    const canopy2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 1), leafMat);
    canopy2.position.set(0.32, 1.4, 0.2);
    canopy2.castShadow = true;
    sapling.add(canopy1, canopy2);
    group.add(sapling);
  } else if (kind === 'ghost_net') {
    const netMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.88, wireframe: true });
    const floatMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });

    const tangle = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 1), netMat);
    tangle.scale.set(1.4, 0.55, 1.2);
    tangle.position.y = 0.22;
    group.add(tangle);

    for (const [fx, fz] of [
      [-0.4, 0.3],
      [0.35, -0.25],
      [0.15, 0.42],
    ]) {
      const buoy = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), floatMat);
      buoy.position.set(fx, 0.18, fz);
      buoy.castShadow = true;
      group.add(buoy);
    }
  } else if (kind === 'geothermal_vent') {
    const rockMat = new THREE.MeshStandardMaterial({ map: textures.basaltStone, roughness: 0.9 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });

    const crater = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.28, 8, 14), rockMat);
    crater.rotation.x = Math.PI / 2;
    crater.position.y = 0.2;
    crater.castShadow = true;
    group.add(crater);

    const plug = new THREE.Group();
    plug.name = 'ventPlug';
    const b1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), rockMat);
    b1.position.set(0, 0.38, 0);
    b1.castShadow = true;
    const b2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), rockMat);
    b2.position.set(0.28, 0.32, 0.22);
    plug.add(b1, b2);
    group.add(plug);

    const steamCore = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.8, 12, 1, true), glowMat);
    steamCore.name = 'ventSteam';
    steamCore.position.y = 0.9;
    steamCore.visible = false;
    group.add(steamCore);
  } else if (kind === 'volcano_info') {
    const obsidianMat = new THREE.MeshStandardMaterial({ map: textures.basaltStone, color: 0x262626, roughness: 0.72 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.32, metalness: 0.8 });
    const screenMat = new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      emissive: 0xf97316,
      emissiveIntensity: 1.25,
      roughness: 0.2,
    });

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 0.5, 6), obsidianMat);
    plinth.position.y = 0.25;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.35, 0.24), obsidianMat);
    pillar.position.y = 1.1;
    pillar.castShadow = true;
    group.add(pillar);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.64, 0.14), brassMat);
    frame.position.set(0, 1.68, 0.08);
    frame.rotation.x = -0.35;
    frame.castShadow = true;
    group.add(frame);

    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.5, 0.05), screenMat);
    screen.name = 'volcanoScreen';
    screen.position.set(0, 1.71, 0.14);
    screen.rotation.x = -0.35;
    group.add(screen);
  } else if (kind === 'invasive_weed') {
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x701a75, roughness: 0.78 });
    const thornMat = new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      emissive: 0x9f1239,
      emissiveIntensity: 0.25,
      roughness: 0.52,
    });
    const podMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.4 });

    const rootMound = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.68, 0.14, 10), stemMat);
    rootMound.position.y = 0.07;
    group.add(rootMound);

    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const stalk = new THREE.Mesh(new THREE.ConeGeometry(0.09, 1.15 + (i % 2) * 0.35, 6), thornMat);
      stalk.position.set(Math.cos(ang) * 0.26, 0.56, Math.sin(ang) * 0.26);
      stalk.rotation.z = -Math.cos(ang) * 0.38;
      stalk.rotation.x = Math.sin(ang) * 0.38;
      stalk.castShadow = true;
      const bud = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), podMat);
      bud.position.set(Math.cos(ang) * 0.45, 1.02 + (i % 2) * 0.24, Math.sin(ang) * 0.45);
      group.add(stalk, bud);
    }
  } else {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.85 });
    const solarMat = new THREE.MeshPhysicalMaterial({ map: textures.solarPanel, roughness: 0.15, clearcoat: 1.0 });
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.0,
      roughness: 0.2,
    });

    const tripodBase = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 0.25, 6), steelMat);
    tripodBase.position.y = 0.125;
    tripodBase.castShadow = true;
    group.add(tripodBase);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 10), steelMat);
    mast.position.y = 1.15;
    mast.castShadow = true;
    group.add(mast);

    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.5), solarMat);
    panel.position.set(0, 1.75, 0.18);
    panel.rotation.x = 0.45;
    group.add(panel);

    const beaconOrb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), ledMat);
    beaconOrb.name = 'beaconOrb';
    beaconOrb.position.y = 2.35;
    group.add(beaconOrb);
  }

  return group;
}

export function createClueModel(clueType: ClueType, textures: ProceduralTextures): THREE.Group {
  const group = new THREE.Group();

  if (clueType === 'huellas') {
    const printMat = new THREE.MeshStandardMaterial({
      color: 0x3b2718,
      roughness: 0.92,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.16,
    });
    for (let step = 0; step < 3; step++) {
      const side = step % 2 === 0 ? -0.18 : 0.18;
      const z = (step - 1) * 0.42;
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.03, 10), printMat);
      pad.position.set(side, 0.04, z);
      group.add(pad);
      for (let t = -1; t <= 1; t++) {
        const toe = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), printMat);
        toe.scale.set(1, 0.35, 1.2);
        toe.position.set(side + t * 0.075, 0.045, z + 0.14);
        group.add(toe);
      }
    }
  } else if (clueType === 'plumas') {
    const featherMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.18,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    const quillMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
    const vaneGeo = createCurvedPetalGeo(0.54, 0.16, 0.02, 0.04, 0.25, 0.1);
    for (let i = 0; i < 2; i++) {
      const f = new THREE.Group();
      const vane = new THREE.Mesh(vaneGeo, featherMat);
      vane.rotation.x = Math.PI / 2 - 0.12;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.58, 6), quillMat);
      shaft.rotation.x = Math.PI / 2;
      shaft.position.z = 0.26;
      f.add(vane, shaft);
      f.position.set((i - 0.5) * 0.28, 0.08 + i * 0.03, (i - 0.5) * 0.14);
      f.rotation.y = i === 0 ? 0.5 : -0.7;
      group.add(f);
    }
  } else if (clueType === 'nido') {
    const twigMat = new THREE.MeshStandardMaterial({ map: textures.bark, color: 0x78553a, roughness: 0.92 });
    const mossMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.88 });
    const cup = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.12, 8, 16), twigMat);
    cup.rotation.x = Math.PI / 2;
    cup.position.y = 0.12;
    cup.castShadow = true;
    const lining = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.1, 12), mossMat);
    lining.position.y = 0.06;
    group.add(cup, lining);
  } else {
    // Acoustic call marker
    const postMat = new THREE.MeshStandardMaterial({ map: textures.bark, color: 0x5c4033, roughness: 0.9 });
    const waveMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    const perch = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.7, 8), postMat);
    perch.position.y = 0.35;
    group.add(perch);
    const wave = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 8, 20), waveMat);
    wave.name = 'clueWave';
    wave.position.y = 0.85;
    group.add(wave);
  }

  return group;
}

export function createSampleNodeModel(sampleType: SampleType, textures: ProceduralTextures): THREE.Group {
  const group = new THREE.Group();
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: sampleType === 'agua' ? 0x38bdf8 : sampleType === 'esporas' ? 0x2dd4bf : sampleType === 'adn' ? 0xf472b6 : 0xfb923c,
    emissive: sampleType === 'agua' ? 0x0284c7 : sampleType === 'esporas' ? 0x0d9488 : sampleType === 'adn' ? 0xdb2777 : 0xea580c,
    emissiveIntensity: 0.65,
    roughness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.85 });
  const rockMat = new THREE.MeshStandardMaterial({ map: textures.basaltStone, roughness: 0.9 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.52, 0.14, 10), rockMat);
  base.position.y = 0.07;
  group.add(base);

  const vial = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.52, 12), glassMat);
  vial.name = 'sampleOrb';
  vial.position.y = 0.44;
  vial.castShadow = true;
  group.add(vial);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.09, 12), metalMat);
  cap.position.y = 0.72;
  group.add(cap);

  return group;
}

export function createRescueAnimalModel(speciesId: string, textures: ProceduralTextures): THREE.Group {
  const group = new THREE.Group();
  const animal = createSpeciesModel(speciesId, textures);
  animal.name = 'rescueBody';
  // Resting/injured lowered posture until treated
  animal.rotation.z = 0.28;
  animal.position.y = -0.05;
  group.add(animal);

  const auraMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const auraGeo = new THREE.RingGeometry(0.75, 0.96, 24);
  auraGeo.rotateX(-Math.PI / 2);
  const aura = new THREE.Mesh(auraGeo, auraMat);
  aura.name = 'rescueAura';
  aura.position.y = 0.08;
  group.add(aura);

  return group;
}

export function createCameraTrapModel(textures: ProceduralTextures): THREE.Group {
  const group = new THREE.Group();
  const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.65 });
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2f4838, roughness: 0.65, metalness: 0.2 });
  const solarMat = new THREE.MeshPhysicalMaterial({ map: textures.solarPanel, roughness: 0.18, clearcoat: 0.9 });
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x10b981,
    emissiveIntensity: 0.9,
    roughness: 0.1,
    clearcoat: 1.0,
  });

  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.95, 6), legMat);
    leg.position.set(Math.cos(ang) * 0.18, 0.44, Math.sin(ang) * 0.18);
    leg.rotation.z = Math.cos(ang) * 0.28;
    leg.rotation.x = -Math.sin(ang) * 0.28;
    leg.castShadow = true;
    group.add(leg);
  }

  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.18), bodyMat);
  housing.position.y = 0.92;
  housing.castShadow = true;
  group.add(housing);

  const solar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.18), solarMat);
  solar.position.set(0, 1.05, 0);
  group.add(solar);

  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.08, 12), lensMat);
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, 0.92, 0.11);
  group.add(lens);

  return group;
}

export function createEcoDroneModel(textures: ProceduralTextures): {
  root: THREE.Group;
  rotors: THREE.Group[];
} {
  const root = new THREE.Group();
  const hullMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.28,
    metalness: 0.18,
    clearcoat: 0.8,
  });
  const armMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.72 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const solarMat = new THREE.MeshPhysicalMaterial({ map: textures.solarPanel, roughness: 0.2 });

  const chassis = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.22, 8, 12), hullMat);
  chassis.rotation.x = Math.PI / 2;
  chassis.scale.set(1.2, 1.0, 0.65);
  chassis.castShadow = true;
  root.add(chassis);

  const topPlate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.26), solarMat);
  topPlate.position.y = 0.1;
  root.add(topPlate);

  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), accentMat);
  lens.position.set(0, -0.04, 0.2);
  root.add(lens);

  const rotors: THREE.Group[] = [];
  for (const [rx, rz] of [
    [-0.32, 0.28],
    [0.32, 0.28],
    [-0.32, -0.28],
    [0.32, -0.28],
  ]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.42, 6), armMat);
    arm.position.set(rx * 0.5, 0.02, rz * 0.5);
    arm.rotation.z = Math.PI / 2;
    arm.rotation.y = Math.atan2(-rz, rx);
    root.add(arm);

    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.06, 8), armMat);
    motor.position.set(rx, 0.04, rz);
    root.add(motor);

    const rotor = new THREE.Group();
    rotor.position.set(rx, 0.08, rz);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.008, 0.032), accentMat);
    rotor.add(blade);
    root.add(rotor);
    rotors.push(rotor);
  }

  return { root, rotors };
}
