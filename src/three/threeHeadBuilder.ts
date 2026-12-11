import * as THREE from 'three';
import type { AvatarTrait, VirtualAvatarConfig } from '../types/bridge';

export interface EyeRig {
  group: THREE.Group;
  irisGroup: THREE.Group;
  pupil: THREE.Mesh;
  irisMat: THREE.MeshStandardMaterial;
  starOverlay: THREE.Mesh;
  heartOverlay: THREE.Mesh;
  happyArch: THREE.Mesh;
  upperLid: THREE.Mesh;
  lowerLid: THREE.Mesh;
  baseScale: number;
}

export interface HeadRig {
  root: THREE.Group;
  headPivot: THREE.Group;
  leftEye: EyeRig;
  rightEye: EyeRig;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  leftCheek: THREE.Mesh;
  rightCheek: THREE.Mesh;
  leftCheekMat: THREE.MeshStandardMaterial;
  rightCheekMat: THREE.MeshStandardMaterial;
  mouthGroup: THREE.Group;
  mouthCavity: THREE.Mesh;
  mouthUpperLip: THREE.Mesh;
  mouthLowerLip: THREE.Mesh;
  mouthLeftCorner: THREE.Group;
  mouthRightCorner: THREE.Group;
  mouthUpperTeeth: THREE.Mesh;
  mouthTongue: THREE.Mesh;
  beakUpper?: THREE.Mesh;
  beakLowerPivot?: THREE.Group;
  ledBars?: THREE.Mesh[];
  leftEarPivot?: THREE.Group;
  rightEarPivot?: THREE.Group;
  haloGroup?: THREE.Group;
  antennaGlowMats: THREE.MeshStandardMaterial[];
  gillsLeft: THREE.Group[];
  gillsRight: THREE.Group[];
  heartsGroup: THREE.Group;
  starsGroup: THREE.Group;
  angerMark: THREE.Group;
  sweatDrop: THREE.Mesh;
  questionMark: THREE.Group;
  isVisorFace: boolean;
  isBeakFace: boolean;
  dispose: () => void;
}

const HUMAN_TRAITS = new Set<AvatarTrait>([
  'NERD_GLASSES',
  'STUDIO_BOB',
  'POP_STAR',
  'GAMER_HEADSET',
  'HUMAN_HIJAB',
  'HUMAN_GIRL_PONY',
  'HUMAN_BOY_CASUAL',
  'HUMAN_KOREA_IDOL',
  'HUMAN_BOSS_SUIT',
  'HUMAN_BEANIE',
  'HUMAN_CAP_STREET',
  'HUMAN_CHEF_BAKER',
  'HUMAN_CURLY_AFRO',
  'HUMAN_TEACHER_GLASS',
  'HUMAN_PAKDHE_JAWA',
]);

const FEMALE_LASH_TRAITS = new Set<AvatarTrait>([
  'STUDIO_BOB',
  'POP_STAR',
  'HUMAN_HIJAB',
  'HUMAN_GIRL_PONY',
  'HUMAN_KOREA_IDOL',
  'HUMAN_CHEF_BAKER',
  'HUMAN_CURLY_AFRO',
]);

function isHumanTrait(trait: AvatarTrait): boolean {
  return HUMAN_TRAITS.has(trait);
}

function createHeartGeometry(scale = 0.08): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.25);
  shape.bezierCurveTo(0, 0.55, -0.5, 0.55, -0.5, 0.15);
  shape.bezierCurveTo(-0.5, -0.2, 0, -0.45, 0, -0.65);
  shape.bezierCurveTo(0, -0.45, 0.5, -0.2, 0.5, 0.15);
  shape.bezierCurveTo(0.5, 0.55, 0, 0.55, 0, 0.25);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  geo.center();
  geo.scale(scale, scale, scale);
  return geo;
}

function createStarGeometry(outer = 0.09, inner = 0.038, points = 4): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.025,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
  });
  geo.center();
  return geo;
}

function createQuestionGeometry(): THREE.Group {
  const grp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: '#FBBF24',
    emissive: '#F59E0B',
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.1,
  });
  const curve = new THREE.Mesh(
    new THREE.TorusGeometry(0.085, 0.024, 10, 20, Math.PI * 1.45),
    mat
  );
  curve.rotation.z = -Math.PI * 0.22;
  curve.position.y = 0.06;
  const stem = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.05, 4, 8), mat);
  stem.position.set(0.01, -0.04, 0);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 12), mat);
  dot.position.set(0.01, -0.11, 0);
  grp.add(curve, stem, dot);
  return grp;
}

function getHumanIrisColor(avatar: VirtualAvatarConfig): string {
  switch (avatar.trait) {
    case 'STUDIO_BOB':
      return '#0284C7';
    case 'POP_STAR':
      return '#6D28D9';
    case 'HUMAN_KOREA_IDOL':
      return '#4E342E';
    case 'HUMAN_TEACHER_GLASS':
    case 'HUMAN_BOSS_SUIT':
      return '#2E1F1B';
    default:
      return '#3E2723';
  }
}

function createEye(
  side: -1 | 1,
  avatar: VirtualAvatarConfig,
  lidColor: string,
  isVisorFace: boolean,
  humanMode: boolean
): EyeRig {
  const group = new THREE.Group();
  const isFrog = avatar.trait === 'FROG';
  const eyeX = side * (isFrog ? 0.34 : humanMode ? 0.275 : 0.31);
  const eyeY = isFrog ? 0.64 : avatar.trait === 'ALIEN_ANTENNA' ? 0.1 : humanMode ? 0.13 : 0.14;
  const eyeZ = isFrog ? 0.56 : isVisorFace ? 0.72 : humanMode ? 0.74 : 0.75;
  const baseScale = avatar.trait === 'ALIEN_ANTENNA' ? 1.18 : humanMode ? 0.92 : 1.0;

  group.position.set(eyeX, eyeY, eyeZ);
  group.scale.setScalar(baseScale);

  const scleraMat = isVisorFace
    ? new THREE.MeshStandardMaterial({
        color: '#0F172A',
        roughness: 0.2,
        metalness: 0.3,
      })
    : new THREE.MeshPhysicalMaterial({
        color: '#FFFFFF',
        roughness: 0.12,
        metalness: 0.0,
        clearcoat: 0.85,
        clearcoatRoughness: 0.08,
      });

  const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.155, 24, 20), scleraMat);
  sclera.scale.set(humanMode ? 1.05 : 1.02, humanMode ? 1.0 : 1.1, 0.65);
  group.add(sclera);

  const irisGroup = new THREE.Group();
  irisGroup.position.set(0, 0, 0.072);

  const irisColor = isVisorFace
    ? avatar.accentColor
    : humanMode
    ? getHumanIrisColor(avatar)
    : avatar.trait === 'DEVIL_HORNS'
    ? '#E11D48'
    : avatar.trait === 'DRAGON_HORNS'
    ? '#F59E0B'
    : avatar.trait === 'ALIEN_ANTENNA'
    ? '#0F172A'
    : '#1E293B';

  const irisMat = new THREE.MeshStandardMaterial({
    color: irisColor,
    emissive: isVisorFace ? avatar.accentColor : '#000000',
    emissiveIntensity: isVisorFace ? 1.15 : 0.0,
    roughness: 0.18,
    metalness: isVisorFace ? 0.1 : 0.05,
  });

  const iris = new THREE.Mesh(new THREE.SphereGeometry(0.102, 20, 18), irisMat);
  iris.scale.set(1, 1.06, 0.45);
  irisGroup.add(iris);

  const pupilMat = new THREE.MeshStandardMaterial({
    color: isVisorFace ? '#ECFEFF' : '#090D16',
    emissive: isVisorFace ? '#ECFEFF' : '#000000',
    emissiveIntensity: isVisorFace ? 0.4 : 0,
    roughness: 0.1,
  });
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.06, 18, 16), pupilMat);
  pupil.scale.set(1, 1.05, 0.48);
  pupil.position.set(0, 0, 0.022);
  irisGroup.add(pupil);

  const catchMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const catchMain = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 12), catchMat);
  catchMain.position.set(-0.034, 0.04, 0.05);
  const catchSub = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 10), catchMat);
  catchSub.position.set(0.03, -0.03, 0.048);
  irisGroup.add(catchMain, catchSub);

  const starMat = new THREE.MeshBasicMaterial({ color: '#FACC15' });
  const starOverlay = new THREE.Mesh(createStarGeometry(0.08, 0.032, 4), starMat);
  starOverlay.position.set(0, 0, 0.055);
  starOverlay.visible = false;
  irisGroup.add(starOverlay);

  const heartMat = new THREE.MeshBasicMaterial({ color: '#FB7185' });
  const heartOverlay = new THREE.Mesh(createHeartGeometry(0.13), heartMat);
  heartOverlay.position.set(0, 0, 0.055);
  heartOverlay.visible = false;
  irisGroup.add(heartOverlay);

  group.add(irisGroup);

  const archMat = new THREE.MeshStandardMaterial({
    color: isVisorFace ? avatar.accentColor : '#1E293B',
    emissive: isVisorFace ? avatar.accentColor : '#000000',
    emissiveIntensity: isVisorFace ? 0.9 : 0,
    roughness: 0.3,
  });
  const happyArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.098, 0.024, 10, 20, Math.PI),
    archMat
  );
  happyArch.position.set(0, -0.02, 0.115);
  happyArch.visible = false;
  group.add(happyArch);

  const lidMat = new THREE.MeshStandardMaterial({
    color: lidColor,
    roughness: 0.62,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const upperLid = new THREE.Mesh(
    new THREE.SphereGeometry(0.168, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
    lidMat
  );
  upperLid.scale.set(1.06, 1.12, 0.72);
  upperLid.rotation.x = -Math.PI * 0.45;
  group.add(upperLid);

  const lowerLid = new THREE.Mesh(
    new THREE.SphereGeometry(0.166, 20, 14, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48),
    lidMat
  );
  lowerLid.scale.set(1.05, 1.1, 0.71);
  lowerLid.rotation.x = Math.PI * 0.45;
  group.add(lowerLid);

  // Subtle curved upper eyelash rim for human female hosts
  if (FEMALE_LASH_TRAITS.has(avatar.trait)) {
    const lashMat = new THREE.MeshStandardMaterial({ color: '#18181B', roughness: 0.4 });
    const lash = new THREE.Mesh(
      new THREE.TorusGeometry(0.145, 0.014, 8, 18, Math.PI * 0.8),
      lashMat
    );
    lash.rotation.z = Math.PI * 0.1;
    lash.position.set(0, 0.02, 0.088);
    group.add(lash);
  }

  return {
    group,
    irisGroup,
    pupil,
    irisMat,
    starOverlay,
    heartOverlay,
    happyArch,
    upperLid,
    lowerLid,
    baseScale,
  };
}

function addHumanEars(
  headPivot: THREE.Group,
  skinMat: THREE.Material,
  shadowSkinMat: THREE.Material,
  earringMat?: THREE.Material,
  hoopEarrings = false
) {
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 14), skinMat);
    ear.scale.set(0.36, 1.08, 0.62);
    ear.position.set(side * 0.79, 0.02, -0.02);
    ear.rotation.z = side * -0.14;
    ear.rotation.y = side * 0.2;
    headPivot.add(ear);

    const innerEar = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), shadowSkinMat);
    innerEar.scale.set(0.32, 0.92, 0.45);
    innerEar.position.set(side * 0.805, 0.02, 0.02);
    headPivot.add(innerEar);

    if (earringMat) {
      const earring = hoopEarrings
        ? new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.015, 8, 18), earringMat)
        : new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 12), earringMat);
      earring.position.set(side * 0.82, -0.17, 0.02);
      if (hoopEarrings) earring.rotation.y = Math.PI / 2;
      headPivot.add(earring);
    }
  }
}

export function buildProcedural3DHead(avatar: VirtualAvatarConfig): HeadRig {
  const root = new THREE.Group();
  const headPivot = new THREE.Group();
  root.add(headPivot);

  const humanMode = isHumanTrait(avatar.trait);
  const isVisorFace = avatar.trait === 'ROBOT' || avatar.trait === 'CRT_TV';
  const isBeakFace = avatar.trait === 'CHICK_BEAK';
  const isBoxyHead = avatar.trait === 'ROBOT' || avatar.trait === 'CRT_TV' || avatar.trait === 'MECHA_CREST';

  const skinMat = new THREE.MeshStandardMaterial({
    color: avatar.skinBase,
    roughness: isBoxyHead ? 0.35 : humanMode ? 0.62 : 0.68,
    metalness: isBoxyHead ? 0.25 : 0.02,
  });

  const shadowSkinMat = new THREE.MeshStandardMaterial({
    color: avatar.skinShadow,
    roughness: isBoxyHead ? 0.42 : humanMode ? 0.66 : 0.72,
    metalness: isBoxyHead ? 0.2 : 0.02,
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: avatar.hairColor,
    roughness: 0.48,
    metalness: 0.08,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: avatar.accentColor,
    roughness: 0.28,
    metalness: 0.45,
  });

  const lipMat = new THREE.MeshStandardMaterial({
    color: avatar.lipColor,
    roughness: humanMode ? 0.32 : 0.4,
    metalness: 0.05,
  });

  const antennaGlowMats: THREE.MeshStandardMaterial[] = [];
  const gillsLeft: THREE.Group[] = [];
  const gillsRight: THREE.Group[] = [];
  let leftEarPivot: THREE.Group | undefined;
  let rightEarPivot: THREE.Group | undefined;
  let haloGroup: THREE.Group | undefined;

  // 1. PRIMARY SILHOUETTE: Sculpted Head Cranium (Head-Only, Zero Neck / Zero Body)
  if (avatar.trait === 'CRT_TV') {
    const casingGeo = new THREE.BoxGeometry(1.62, 1.38, 1.36, 6, 6, 6);
    const pos = casingGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const len = Math.hypot(vx * 0.9, vy, vz) || 1;
      pos.setXYZ(
        i,
        vx * 0.86 + (vx / len) * 0.14,
        vy * 0.86 + (vy / len) * 0.14,
        vz * 0.86 + (vz / len) * 0.14
      );
    }
    casingGeo.computeVertexNormals();
    const casing = new THREE.Mesh(casingGeo, skinMat);
    casing.castShadow = true;
    casing.receiveShadow = true;
    headPivot.add(casing);

    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 1.1, 0.12),
      new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.5, metalness: 0.3 })
    );
    bezel.position.set(0, 0.02, 0.67);
    headPivot.add(bezel);

    const screenGlass = new THREE.Mesh(
      new THREE.BoxGeometry(1.24, 0.98, 0.06),
      new THREE.MeshPhysicalMaterial({
        color: '#0B1221',
        roughness: 0.12,
        metalness: 0.1,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      })
    );
    screenGlass.position.set(0, 0.02, 0.7);
    headPivot.add(screenGlass);

    for (const side of [-1, 1] as const) {
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.028, 0.52, 10),
        new THREE.MeshStandardMaterial({ color: '#64748B', metalness: 0.85, roughness: 0.25 })
      );
      rod.position.set(side * 0.28, 0.88, -0.05);
      rod.rotation.z = side * -0.4;
      const tipMat = new THREE.MeshStandardMaterial({
        color: avatar.accentColor,
        emissive: avatar.accentColor,
        emissiveIntensity: 0.8,
        roughness: 0.2,
      });
      antennaGlowMats.push(tipMat);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 16), tipMat);
      tip.position.set(side * 0.4, 1.12, -0.05);
      headPivot.add(rod, tip);
    }
  } else if (avatar.trait === 'ROBOT' || avatar.trait === 'MECHA_CREST') {
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.84, 32, 28), skinMat);
    helmet.scale.set(1.02, 0.98, 0.96);
    helmet.castShadow = true;
    headPivot.add(helmet);

    for (const side of [-1, 1] as const) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, 0.56), shadowSkinMat);
      plate.position.set(side * 0.78, -0.1, 0.1);
      plate.rotation.z = side * 0.12;
      headPivot.add(plate);

      const earPod = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 20), accentMat);
      earPod.rotation.z = Math.PI / 2;
      earPod.position.set(side * 0.89, 0.06, 0);
      headPivot.add(earPod);
    }

    if (avatar.trait === 'ROBOT') {
      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 0.74, 0.24),
        new THREE.MeshPhysicalMaterial({
          color: '#0F172A',
          roughness: 0.15,
          metalness: 0.2,
          clearcoat: 0.9,
        })
      );
      visor.position.set(0, 0.04, 0.65);
      headPivot.add(visor);

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.36, 12), shadowSkinMat);
      stem.position.set(0, 0.98, 0);
      const orbMat = new THREE.MeshStandardMaterial({
        color: avatar.accentColor,
        emissive: avatar.accentColor,
        emissiveIntensity: 0.9,
        roughness: 0.2,
      });
      antennaGlowMats.push(orbMat);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 18, 18), orbMat);
      orb.position.set(0, 1.2, 0);
      headPivot.add(stem, orb);
    } else {
      const crown = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.85), hairMat);
      crown.position.set(0, 0.82, 0.05);
      headPivot.add(crown);

      const jewelMat = new THREE.MeshStandardMaterial({
        color: '#22D3EE',
        emissive: '#22D3EE',
        emissiveIntensity: 1.0,
        roughness: 0.15,
      });
      antennaGlowMats.push(jewelMat);
      const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), jewelMat);
      jewel.position.set(0, 0.68, 0.74);
      headPivot.add(jewel);

      const finMat = new THREE.MeshStandardMaterial({
        color: avatar.accentColor,
        metalness: 0.88,
        roughness: 0.18,
      });
      for (const side of [-1, 1] as const) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.06), finMat);
        fin.position.set(side * 0.34, 0.84, 0.68);
        fin.rotation.z = side * 0.48;
        fin.rotation.y = side * -0.22;
        headPivot.add(fin);
      }
    }
  } else if (humanMode) {
    // Sculpted Human Head Anatomy: tapered cranium + cheekbones + sculpted jawline/chin
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.8, 36, 30), skinMat);
    cranium.scale.set(0.95, 1.02, 0.96);
    cranium.position.set(0, 0.08, -0.02);
    cranium.castShadow = true;
    cranium.receiveShadow = true;
    headPivot.add(cranium);

    const isMaleJaw =
      avatar.trait === 'HUMAN_BOY_CASUAL' ||
      avatar.trait === 'HUMAN_BOSS_SUIT' ||
      avatar.trait === 'HUMAN_TEACHER_GLASS' ||
      avatar.trait === 'HUMAN_CAP_STREET' ||
      avatar.trait === 'HUMAN_PAKDHE_JAWA';

    const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.68, 28, 24), skinMat);
    jaw.scale.set(isMaleJaw ? 0.96 : 0.86, 0.86, 0.88);
    jaw.position.set(0, -0.22, 0.09);
    jaw.castShadow = true;
    jaw.receiveShadow = true;
    headPivot.add(jaw);

    const chin = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), skinMat);
    chin.scale.set(isMaleJaw ? 1.18 : 0.92, 0.78, 0.85);
    chin.position.set(0, -0.58, 0.25);
    headPivot.add(chin);
  } else {
    // Stylized mascot / creature head cranium
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.84, 36, 30), skinMat);
    const sx =
      avatar.trait === 'FROG' || avatar.trait === 'AXOLOTL_GILLS'
        ? 1.12
        : avatar.trait === 'OCTOPUS_CURL'
        ? 1.04
        : 1.02;
    const sy =
      avatar.trait === 'FROG'
        ? 0.84
        : avatar.trait === 'GHOST_BOO'
        ? 1.08
        : 0.96;
    cranium.scale.set(sx, sy, 0.94);
    cranium.castShadow = true;
    cranium.receiveShadow = true;
    headPivot.add(cranium);

    const jawCheeks = new THREE.Mesh(new THREE.SphereGeometry(0.76, 28, 22), skinMat);
    jawCheeks.scale.set(1.08, 0.72, 0.88);
    jawCheeks.position.set(0, -0.18, 0.08);
    headPivot.add(jawCheeks);
  }

  // 2. HUMAN HAIR, HIJAB, HEADGEAR, EARS OR CREATURE FEATURES
  if (humanMode) {
    // Human ears (hidden under hijab or gamer headset cups)
    if (avatar.trait !== 'HUMAN_HIJAB' && avatar.trait !== 'GAMER_HEADSET') {
      const goldMat = new THREE.MeshStandardMaterial({
        color: '#FACC15',
        metalness: 0.85,
        roughness: 0.2,
      });
      const useEarAcc =
        avatar.trait === 'HUMAN_CURLY_AFRO'
          ? goldMat
          : avatar.trait === 'HUMAN_KOREA_IDOL' || avatar.trait === 'POP_STAR'
          ? accentMat
          : undefined;
      addHumanEars(
        headPivot,
        skinMat,
        shadowSkinMat,
        useEarAcc,
        avatar.trait === 'HUMAN_CURLY_AFRO'
      );
    }

    if (avatar.trait === 'HUMAN_HIJAB') {
      // Head-only contoured hijab wrap framing face gracefully
      const hijabMain = new THREE.Mesh(new THREE.SphereGeometry(0.86, 32, 28), hairMat);
      hijabMain.scale.set(1.01, 1.06, 1.02);
      hijabMain.position.set(0, 0.08, -0.07);
      headPivot.add(hijabMain);

      const innerCiput = new THREE.Mesh(new THREE.SphereGeometry(0.825, 28, 24), accentMat);
      innerCiput.scale.set(0.99, 1.01, 0.96);
      innerCiput.position.set(0, 0.14, 0.01);
      headPivot.add(innerCiput);

      // Chin under-wrap drape (no neck/shoulders)
      const chinWrap = new THREE.Mesh(
        new THREE.TorusGeometry(0.56, 0.13, 14, 28, Math.PI * 1.1),
        hairMat
      );
      chinWrap.position.set(0, -0.35, 0.18);
      chinWrap.rotation.x = 0.35;
      chinWrap.rotation.z = Math.PI * 0.95;
      headPivot.add(chinWrap);

      // Decorative pearl pin
      const pin = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 14, 14),
        new THREE.MeshStandardMaterial({ color: '#FDE68A', metalness: 0.75, roughness: 0.2 })
      );
      pin.position.set(-0.52, -0.32, 0.56);
      headPivot.add(pin);
    } else if (avatar.trait === 'HUMAN_CURLY_AFRO') {
      // Voluminous sculpted curly afro puffs
      const afroPositions = [
        [0, 0.76, -0.04, 0.48],
        [-0.56, 0.58, -0.08, 0.42],
        [0.56, 0.58, -0.08, 0.42],
        [-0.72, 0.22, -0.14, 0.36],
        [0.72, 0.22, -0.14, 0.36],
        [-0.36, 0.86, -0.12, 0.38],
        [0.36, 0.86, -0.12, 0.38],
        [0, 0.58, -0.58, 0.48],
      ];
      for (const [px, py, pz, r] of afroPositions) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 16), hairMat);
        puff.position.set(px, py, pz);
        headPivot.add(puff);
      }
      const frontBangs = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.54, 6, 12), hairMat);
      frontBangs.rotation.z = Math.PI / 2;
      frontBangs.position.set(0, 0.58, 0.56);
      headPivot.add(frontBangs);
    } else {
      // Standard sculpted human hair cap
      const hairCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.845, 30, 24, 0, Math.PI * 2, 0, Math.PI * 0.56),
        hairMat
      );
      hairCap.scale.set(0.98, 1.03, 0.99);
      hairCap.position.set(0, 0.08, -0.04);
      hairCap.rotation.x = -0.3;
      headPivot.add(hairCap);

      // Curtain bangs / hair fringe framing forehead cleanly above eyebrows
      if (
        avatar.trait === 'HUMAN_GIRL_PONY' ||
        avatar.trait === 'HUMAN_KOREA_IDOL' ||
        avatar.trait === 'STUDIO_BOB' ||
        avatar.trait === 'POP_STAR' ||
        avatar.trait === 'HUMAN_CHEF_BAKER'
      ) {
        for (const side of [-1, 1] as const) {
          const bang = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.36, 6, 12), hairMat);
          bang.position.set(side * 0.32, 0.54, 0.58);
          bang.rotation.z = side * -0.52;
          bang.rotation.x = 0.25;
          headPivot.add(bang);

          const sideLock = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.12, avatar.trait === 'HUMAN_KOREA_IDOL' ? 0.62 : 0.45, 6, 12),
            hairMat
          );
          sideLock.position.set(side * 0.72, -0.08, 0.16);
          sideLock.rotation.z = side * 0.08;
          headPivot.add(sideLock);
        }
      }

      if (avatar.trait === 'HUMAN_GIRL_PONY') {
        const scrunchie = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 10, 20), accentMat);
        scrunchie.position.set(0, 0.64, -0.78);
        scrunchie.rotation.x = 0.6;
        const ponyPivot = new THREE.Group();
        ponyPivot.position.set(0, 0.64, -0.82);
        const ponyTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.62, 8, 16), hairMat);
        ponyTail.position.set(0, -0.32, -0.14);
        ponyTail.rotation.x = 0.42;
        ponyPivot.add(ponyTail);
        headPivot.add(scrunchie, ponyPivot);
        rightEarPivot = ponyPivot;
      }

      if (avatar.trait === 'HUMAN_KOREA_IDOL') {
        const pin = new THREE.Mesh(createStarGeometry(0.1, 0.04, 5), accentMat);
        pin.position.set(0.48, 0.48, 0.62);
        headPivot.add(pin);
      }

      if (avatar.trait === 'HUMAN_BOY_CASUAL' || avatar.trait === 'HUMAN_BOSS_SUIT') {
        // Textured swept quiff / side-part hair
        const quiff = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.56, 8, 14), hairMat);
        quiff.position.set(-0.08, 0.68, 0.48);
        quiff.rotation.z = 1.32;
        quiff.rotation.y = 0.24;
        headPivot.add(quiff);
      }

      if (avatar.trait === 'HUMAN_CHEF_BAKER') {
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 16), hairMat);
        bun.position.set(0, 0.94, -0.25);
        const headband = new THREE.Mesh(
          new THREE.TorusGeometry(0.8, 0.055, 10, 32, Math.PI * 1.15),
          accentMat
        );
        headband.position.set(0, 0.22, 0.08);
        headband.rotation.z = -Math.PI * 0.075;
        headband.rotation.x = -0.35;
        headPivot.add(bun, headband);
      }

      if (avatar.trait === 'HUMAN_BEANIE') {
        const beanieMat = new THREE.MeshStandardMaterial({
          color: avatar.accentColor,
          roughness: 0.78,
        });
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.87, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.5),
          beanieMat
        );
        dome.position.set(0, 0.16, -0.02);
        dome.rotation.x = -0.22;
        const cuff = new THREE.Mesh(
          new THREE.TorusGeometry(0.79, 0.12, 12, 32),
          new THREE.MeshStandardMaterial({ color: avatar.jacketColor, roughness: 0.82 })
        );
        cuff.position.set(0, 0.44, 0.04);
        cuff.rotation.x = Math.PI / 2 - 0.22;
        const pom = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 14), beanieMat);
        pom.position.set(0, 1.06, -0.18);
        headPivot.add(dome, cuff, pom);

        // Podcaster boom mic
        const micMat = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.6, roughness: 0.3 });
        const mic = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.12, 6, 10), micMat);
        mic.position.set(-0.48, -0.32, 0.68);
        mic.rotation.z = 1.2;
        headPivot.add(mic);
      }

      if (avatar.trait === 'HUMAN_CAP_STREET') {
        const capMat = new THREE.MeshStandardMaterial({ color: avatar.accentColor, roughness: 0.65 });
        const crown = new THREE.Mesh(
          new THREE.SphereGeometry(0.86, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.48),
          capMat
        );
        crown.position.set(0, 0.18, -0.02);
        crown.rotation.x = -0.18;
        const brim = new THREE.Mesh(
          new THREE.CylinderGeometry(0.74, 0.76, 0.05, 24, 1, false, -0.9, 1.8),
          new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.55 })
        );
        brim.position.set(0, 0.44, 0.34);
        brim.rotation.x = 0.08;
        brim.rotation.y = 0.25; // slight street tilt
        headPivot.add(crown, brim);
      }

      if (avatar.trait === 'POP_STAR') {
        for (const side of [-1, 1] as const) {
          const bun = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 16), hairMat);
          bun.position.set(side * 0.64, 0.76, -0.08);
          const pin = new THREE.Mesh(createStarGeometry(0.1, 0.042, 5), accentMat);
          pin.position.set(side * 0.5, 0.52, 0.6);
          headPivot.add(bun, pin);
        }
      }

      // Glasses for MILO, RAMA, BUDI
      if (
        avatar.trait === 'NERD_GLASSES' ||
        avatar.trait === 'HUMAN_BOSS_SUIT' ||
        avatar.trait === 'HUMAN_TEACHER_GLASS'
      ) {
        const frameColor =
          avatar.trait === 'HUMAN_BOSS_SUIT'
            ? '#D97706'
            : avatar.trait === 'HUMAN_TEACHER_GLASS'
            ? '#78350F'
            : '#1E293B';
        const frameMat = new THREE.MeshStandardMaterial({
          color: frameColor,
          roughness: 0.25,
          metalness: avatar.trait === 'HUMAN_BOSS_SUIT' ? 0.85 : 0.4,
        });
        const lensMat = new THREE.MeshPhysicalMaterial({
          color: '#E0F2FE',
          transparent: true,
          opacity: 0.26,
          roughness: 0.08,
          clearcoat: 1.0,
        });
        for (const side of [-1, 1] as const) {
          if (avatar.trait === 'HUMAN_BOSS_SUIT') {
            const rectFrame = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.03), frameMat);
            rectFrame.position.set(side * 0.275, 0.13, 0.85);
            const rectLens = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.036), lensMat);
            rectLens.position.set(side * 0.275, 0.13, 0.852);
            headPivot.add(rectFrame, rectLens);
          } else {
            const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.028, 10, 24), frameMat);
            rim.position.set(side * 0.275, 0.13, 0.85);
            const lens = new THREE.Mesh(new THREE.CircleGeometry(0.185, 22), lensMat);
            lens.position.set(side * 0.275, 0.13, 0.848);
            headPivot.add(rim, lens);
          }
        }
        const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 8), frameMat);
        bridge.rotation.z = Math.PI / 2;
        bridge.position.set(0, 0.15, 0.86);
        headPivot.add(bridge);
      }

      // Blangkon Jawa (traditional Javanese batik cap + front pleated band + rear mondolan knot)
      if (avatar.trait === 'HUMAN_PAKDHE_JAWA') {
        const blangkonMat = new THREE.MeshStandardMaterial({
          color: avatar.jacketColor,
          roughness: 0.72,
        });
        const blangkonDome = new THREE.Mesh(
          new THREE.SphereGeometry(0.87, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.49),
          blangkonMat
        );
        blangkonDome.position.set(0, 0.16, -0.02);
        blangkonDome.rotation.x = -0.18;

        const wironTrim = new THREE.Mesh(
          new THREE.TorusGeometry(0.79, 0.085, 12, 32),
          accentMat
        );
        wironTrim.position.set(0, 0.44, 0.03);
        wironTrim.rotation.x = Math.PI / 2 - 0.18;

        const wironInner = new THREE.Mesh(
          new THREE.TorusGeometry(0.8, 0.055, 10, 32),
          blangkonMat
        );
        wironInner.position.set(0, 0.49, 0.02);
        wironInner.rotation.x = Math.PI / 2 - 0.18;

        // Traditional rear mondolan bun on back of blangkon
        const mondolan = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), blangkonMat);
        mondolan.scale.set(0.95, 1.05, 0.9);
        mondolan.position.set(0, 0.2, -0.88);
        headPivot.add(blangkonDome, wironTrim, wironInner, mondolan);
      }

      // Mustache for Mentor Rama, Pak Budi & Pakdhe Joyo (stays clear above mouth for lip-sync)
      if (
        avatar.trait === 'HUMAN_BOSS_SUIT' ||
        avatar.trait === 'HUMAN_TEACHER_GLASS' ||
        avatar.trait === 'HUMAN_PAKDHE_JAWA'
      ) {
        for (const side of [-1, 1] as const) {
          const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.13, 6, 10), hairMat);
          stache.position.set(side * 0.085, -0.175, 0.81);
          stache.rotation.z = Math.PI / 2 + side * -0.22;
          headPivot.add(stache);
        }
      }

      if (avatar.trait === 'GAMER_HEADSET') {
        const bandMat = new THREE.MeshStandardMaterial({
          color: '#0F172A',
          roughness: 0.4,
          metalness: 0.45,
        });
        const headband = new THREE.Mesh(
          new THREE.TorusGeometry(0.89, 0.07, 12, 32, Math.PI * 1.08),
          bandMat
        );
        headband.rotation.z = -Math.PI * 0.04;
        headband.position.set(0, 0.08, 0.02);
        headPivot.add(headband);

        const ledMat = new THREE.MeshStandardMaterial({
          color: avatar.accentColor,
          emissive: avatar.accentColor,
          emissiveIntensity: 0.9,
          roughness: 0.2,
        });
        antennaGlowMats.push(ledMat);

        for (const side of [-1, 1] as const) {
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.15, 20), bandMat);
          cup.rotation.z = Math.PI / 2;
          cup.position.set(side * 0.88, 0.06, 0.02);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.026, 10, 24), ledMat);
          ring.rotation.y = Math.PI / 2;
          ring.position.set(side * 0.96, 0.06, 0.02);
          headPivot.add(cup, ring);
        }
        const micArm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.46, 8), bandMat);
        micArm.position.set(-0.7, -0.22, 0.36);
        micArm.rotation.x = 1.1;
        micArm.rotation.z = -0.45;
        headPivot.add(micArm);
      }
    }
  } else if (avatar.trait === 'CAT_EARS' || avatar.trait === 'FOX' || avatar.trait === 'SHIBA_DOG') {
    for (const side of [-1, 1] as const) {
      const earPivot = new THREE.Group();
      earPivot.position.set(side * 0.56, 0.66, -0.04);
      earPivot.rotation.z = side * -0.34;
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 16), skinMat);
      outer.position.y = 0.2;
      const inner = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.36, 14),
        avatar.trait === 'SHIBA_DOG' ? hairMat : accentMat
      );
      inner.position.set(0, 0.16, 0.08);
      earPivot.add(outer, inner);
      headPivot.add(earPivot);
      if (side === -1) leftEarPivot = earPivot;
      else rightEarPivot = earPivot;
    }
    if (avatar.trait === 'FOX' || avatar.trait === 'SHIBA_DOG') {
      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), hairMat);
      muzzle.scale.set(1.22, 0.75, 1.05);
      muzzle.position.set(0, -0.18, 0.68);
      headPivot.add(muzzle);
    }
  } else if (avatar.trait === 'BUNNY') {
    for (const side of [-1, 1] as const) {
      const earPivot = new THREE.Group();
      earPivot.position.set(side * 0.36, 0.74, -0.02);
      earPivot.rotation.z = side * -0.14;
      const outer = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.68, 8, 16), skinMat);
      outer.position.y = 0.42;
      const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.5, 6, 14), accentMat);
      inner.position.set(0, 0.4, 0.08);
      earPivot.add(outer, inner);
      headPivot.add(earPivot);
      if (side === -1) leftEarPivot = earPivot;
      else rightEarPivot = earPivot;
    }
  } else if (avatar.trait === 'PANDA' || avatar.trait === 'BEAR') {
    const earMat = avatar.trait === 'PANDA' ? hairMat : shadowSkinMat;
    for (const side of [-1, 1] as const) {
      const earPivot = new THREE.Group();
      earPivot.position.set(side * 0.64, 0.68, -0.06);
      const outer = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 18), earMat);
      outer.scale.set(1, 1, 0.62);
      const inner = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 16, 14),
        avatar.trait === 'BEAR' ? accentMat : hairMat
      );
      inner.scale.set(1, 1, 0.65);
      inner.position.z = 0.08;
      earPivot.add(outer, inner);
      headPivot.add(earPivot);
      if (side === -1) leftEarPivot = earPivot;
      else rightEarPivot = earPivot;
    }
    if (avatar.trait === 'PANDA') {
      for (const side of [-1, 1] as const) {
        const patch = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 18), hairMat);
        patch.scale.set(1.05, 0.85, 0.32);
        patch.position.set(side * 0.32, 0.14, 0.7);
        patch.rotation.z = side * -0.24;
        headPivot.add(patch);
      }
    } else {
      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), accentMat);
      muzzle.scale.set(1.25, 0.82, 0.85);
      muzzle.position.set(0, -0.16, 0.72);
      headPivot.add(muzzle);
    }
  } else if (avatar.trait === 'FROG') {
    for (const side of [-1, 1] as const) {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.26, 22, 18), skinMat);
      dome.position.set(side * 0.34, 0.64, 0.42);
      headPivot.add(dome);
    }
  } else if (avatar.trait === 'DINO') {
    for (let i = 0; i < 4; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 12), hairMat);
      const angle = 0.25 + i * 0.44;
      spike.position.set(0, Math.cos(angle) * 0.88, -Math.sin(angle) * 0.82);
      spike.rotation.x = -angle;
      headPivot.add(spike);
    }
  } else if (avatar.trait === 'DRAGON_HORNS') {
    const hornMat = new THREE.MeshStandardMaterial({
      color: avatar.accentColor,
      roughness: 0.28,
      metalness: 0.35,
    });
    for (const side of [-1, 1] as const) {
      const earPivot = new THREE.Group();
      earPivot.position.set(side * 0.46, 0.72, -0.05);
      const hornLower = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.46, 14), hornMat);
      hornLower.position.set(side * 0.05, 0.2, 0);
      hornLower.rotation.z = side * -0.35;
      hornLower.rotation.x = -0.25;
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.32, 8), hairMat);
      fin.position.set(side * 0.28, -0.45, -0.06);
      fin.rotation.z = side * -1.1;
      earPivot.add(hornLower, fin);
      headPivot.add(earPivot);
      if (side === -1) leftEarPivot = earPivot;
      else rightEarPivot = earPivot;
    }
  } else if (avatar.trait === 'DEVIL_HORNS') {
    const hornMat = new THREE.MeshPhysicalMaterial({
      color: avatar.accentColor,
      roughness: 0.16,
      metalness: 0.15,
      clearcoat: 0.9,
    });
    for (const side of [-1, 1] as const) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.42, 16), hornMat);
      horn.position.set(side * 0.42, 0.86, 0.12);
      horn.rotation.z = side * -0.28;
      horn.rotation.x = 0.18;
      headPivot.add(horn);
    }
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.86, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.46),
      hairMat
    );
    hairCap.scale.set(1.03, 0.98, 0.96);
    hairCap.rotation.x = -0.22;
    headPivot.add(hairCap);
  } else if (avatar.trait === 'ANGEL_HALO') {
    haloGroup = new THREE.Group();
    haloGroup.position.set(0, 1.18, 0);
    const haloMat = new THREE.MeshStandardMaterial({
      color: '#FACC15',
      emissive: '#F59E0B',
      emissiveIntensity: 0.55,
      metalness: 0.88,
      roughness: 0.18,
    });
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.048, 14, 36), haloMat);
    haloRing.rotation.x = Math.PI / 2;
    haloGroup.add(haloRing);
    headPivot.add(haloGroup);

    const wingMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.5 });
    for (const side of [-1, 1] as const) {
      const wingPivot = new THREE.Group();
      wingPivot.position.set(side * 0.84, 0.12, -0.05);
      const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.06), wingMat);
      w1.position.set(side * 0.16, 0.06, 0);
      w1.rotation.z = side * 0.35;
      const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.05), wingMat);
      w2.position.set(side * 0.12, -0.08, 0);
      w2.rotation.z = side * 0.15;
      wingPivot.add(w1, w2);
      headPivot.add(wingPivot);
      if (side === -1) leftEarPivot = wingPivot;
      else rightEarPivot = wingPivot;
    }
  } else if (avatar.trait === 'ALIEN_ANTENNA') {
    for (const side of [-1, 1] as const) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.45, 10), skinMat);
      stalk.position.set(side * 0.32, 0.94, 0.02);
      stalk.rotation.z = side * -0.26;
      const bulbMat = new THREE.MeshStandardMaterial({
        color: avatar.accentColor,
        emissive: avatar.accentColor,
        emissiveIntensity: 0.9,
        roughness: 0.2,
      });
      antennaGlowMats.push(bulbMat);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), bulbMat);
      bulb.position.set(side * 0.4, 1.18, 0.02);
      headPivot.add(stalk, bulb);
    }
  } else if (avatar.trait === 'GHOST_BOO') {
    for (const side of [-1, 1] as const) {
      const wisp = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 12), shadowSkinMat);
      wisp.position.set(side * 0.78, -0.25, -0.08);
      wisp.rotation.z = side * 0.6;
      headPivot.add(wisp);
    }
    const crownGemMat = new THREE.MeshStandardMaterial({
      color: avatar.accentColor,
      emissive: avatar.accentColor,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });
    antennaGlowMats.push(crownGemMat);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), crownGemMat);
    gem.position.set(0, 1.06, 0.06);
    headPivot.add(gem);
  } else if (avatar.trait === 'OCTOPUS_CURL') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.54, 24, 20), hairMat);
    dome.position.set(0, 0.56, -0.14);
    headPivot.add(dome);
    for (const side of [-1, 1] as const) {
      for (let k = 0; k < 2; k++) {
        const curl = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.075, 10, 18, Math.PI * 1.4), hairMat);
        curl.position.set(side * (0.78 + k * 0.1), -0.15 - k * 0.22, -0.08 + k * 0.14);
        curl.rotation.z = side * (0.6 + k * 0.4);
        headPivot.add(curl);
      }
    }
  } else if (avatar.trait === 'AXOLOTL_GILLS') {
    const gillMat = new THREE.MeshStandardMaterial({
      color: avatar.accentColor,
      emissive: avatar.hairColor,
      emissiveIntensity: 0.15,
      roughness: 0.45,
    });
    for (let i = 0; i < 3; i++) {
      const yOff = 0.24 - i * 0.22;
      const rotZ = 0.38 - i * 0.34;
      const gL = new THREE.Group();
      gL.position.set(-0.88, yOff, -0.05);
      gL.rotation.z = rotZ;
      const frillL = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.34, 6, 12), gillMat);
      frillL.rotation.z = Math.PI / 2;
      frillL.position.x = -0.18;
      gL.add(frillL);
      headPivot.add(gL);
      gillsLeft.push(gL);

      const gR = new THREE.Group();
      gR.position.set(0.88, yOff, -0.05);
      gR.rotation.z = -rotZ;
      const frillR = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.34, 6, 12), gillMat);
      frillR.rotation.z = Math.PI / 2;
      frillR.position.x = 0.18;
      gR.add(frillR);
      headPivot.add(gR);
      gillsRight.push(gR);
    }
  } else if (avatar.trait === 'LION_MANE') {
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), hairMat);
      tuft.scale.set(1.05, 1.05, 0.65);
      tuft.position.set(Math.cos(angle) * 0.84, Math.sin(angle) * 0.8, -0.18);
      headPivot.add(tuft);
    }
    for (const side of [-1, 1] as const) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), skinMat);
      ear.position.set(side * 0.64, 0.64, 0.08);
      headPivot.add(ear);
    }
  } else if (avatar.trait === 'CHICK_BEAK') {
    for (let i = -1; i <= 1; i++) {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 10), hairMat);
      tuft.position.set(i * 0.11, 0.9, 0.05);
      tuft.rotation.z = i * -0.25;
      headPivot.add(tuft);
    }
  }

  // 3. EXPRESSIVE EYES & EYEBROWS
  const lidColor = isVisorFace ? '#1E293B' : avatar.skinBase;
  const leftEye = createEye(-1, avatar, lidColor, isVisorFace, humanMode);
  const rightEye = createEye(1, avatar, lidColor, isVisorFace, humanMode);
  headPivot.add(leftEye.group, rightEye.group);

  const browMat = new THREE.MeshStandardMaterial({
    color: isVisorFace ? avatar.accentColor : avatar.hairColor,
    emissive: isVisorFace ? avatar.accentColor : '#000000',
    emissiveIntensity: isVisorFace ? 0.65 : 0,
    roughness: 0.4,
  });
  const browThickness = humanMode ? 0.024 : 0.03;
  const browLen = humanMode ? 0.18 : 0.2;
  const browX = humanMode ? 0.275 : 0.31;
  const browZ = isVisorFace ? 0.78 : humanMode ? 0.78 : 0.79;

  const leftBrow = new THREE.Mesh(new THREE.CapsuleGeometry(browThickness, browLen, 6, 12), browMat);
  leftBrow.rotation.z = Math.PI / 2;
  leftBrow.position.set(-browX, avatar.trait === 'FROG' ? 0.88 : 0.39, browZ);

  const rightBrow = new THREE.Mesh(new THREE.CapsuleGeometry(browThickness, browLen, 6, 12), browMat);
  rightBrow.rotation.z = Math.PI / 2;
  rightBrow.position.set(browX, avatar.trait === 'FROG' ? 0.88 : 0.39, browZ);
  headPivot.add(leftBrow, rightBrow);

  // 4. CHEEK BLUSH DISCS
  const leftCheekMat = new THREE.MeshStandardMaterial({
    color: avatar.lipColor,
    emissive: avatar.lipColor,
    emissiveIntensity: 0.15,
    transparent: true,
    opacity: humanMode ? 0.22 : 0.32,
    roughness: 0.8,
  });
  const rightCheekMat = leftCheekMat.clone();
  const cheekX = humanMode ? 0.42 : 0.46;
  const leftCheek = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 14), leftCheekMat);
  leftCheek.scale.set(1.2, 0.65, 0.25);
  leftCheek.position.set(-cheekX, -0.09, 0.67);
  leftCheek.rotation.y = -0.38;

  const rightCheek = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 14), rightCheekMat);
  rightCheek.scale.set(1.2, 0.65, 0.25);
  rightCheek.position.set(cheekX, -0.09, 0.67);
  rightCheek.rotation.y = 0.38;
  headPivot.add(leftCheek, rightCheek);

  // 5. NOSE & MOUTH / BEAK / OLED EQUALIZER
  if (!isVisorFace && !isBeakFace) {
    if (humanMode) {
      // Sculpted human nose bridge + tip
      const bridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.13, 6, 12), shadowSkinMat);
      bridge.position.set(0, 0.03, 0.78);
      bridge.rotation.x = 0.28;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 14), skinMat);
      tip.scale.set(1.15, 0.85, 1.0);
      tip.position.set(0, -0.055, 0.835);
      headPivot.add(bridge, tip);
    } else {
      const isAnimalNose =
        avatar.trait === 'CAT_EARS' ||
        avatar.trait === 'FOX' ||
        avatar.trait === 'SHIBA_DOG' ||
        avatar.trait === 'BEAR' ||
        avatar.trait === 'PANDA' ||
        avatar.trait === 'LION_MANE';
      const nose = new THREE.Mesh(
        new THREE.SphereGeometry(isAnimalNose ? 0.068 : 0.048, 14, 14),
        isAnimalNose
          ? new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.28 })
          : shadowSkinMat
      );
      nose.scale.set(1.2, 0.85, 0.85);
      nose.position.set(
        0,
        -0.05,
        avatar.trait === 'FOX' || avatar.trait === 'SHIBA_DOG' ? 0.94 : 0.84
      );
      headPivot.add(nose);
    }
  }

  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(
    0,
    humanMode ? -0.31 : -0.29,
    isVisorFace
      ? 0.77
      : avatar.trait === 'FOX' || avatar.trait === 'SHIBA_DOG'
      ? 0.88
      : humanMode
      ? 0.74
      : 0.79
  );
  headPivot.add(mouthGroup);

  const mouthCavity = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 18, 16),
    new THREE.MeshStandardMaterial({ color: '#3B0718', roughness: 0.85 })
  );
  mouthCavity.scale.set(1.1, 0.25, 0.35);

  const mouthTongue = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 14, 12),
    new THREE.MeshStandardMaterial({ color: '#FB7185', roughness: 0.55 })
  );
  mouthTongue.scale.set(1.0, 0.45, 0.45);
  mouthTongue.position.set(0, -0.04, 0.02);

  const mouthUpperTeeth = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.04, 0.05),
    new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.25 })
  );
  mouthUpperTeeth.position.set(0, 0.04, 0.03);

  const mouthUpperLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.15, 6, 12), lipMat);
  mouthUpperLip.rotation.z = Math.PI / 2;
  mouthUpperLip.position.set(0, 0.04, 0.05);

  const mouthLowerLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.15, 6, 12), lipMat);
  mouthLowerLip.rotation.z = Math.PI / 2;
  mouthLowerLip.position.set(0, -0.04, 0.05);

  const mouthLeftCorner = new THREE.Group();
  mouthLeftCorner.position.set(-0.12, 0, 0.05);
  const leftCornerMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.021, 0.09, 5, 10), lipMat);
  leftCornerMesh.rotation.z = Math.PI / 2;
  leftCornerMesh.position.x = -0.04;
  mouthLeftCorner.add(leftCornerMesh);

  const mouthRightCorner = new THREE.Group();
  mouthRightCorner.position.set(0.12, 0, 0.05);
  const rightCornerMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.021, 0.09, 5, 10), lipMat);
  rightCornerMesh.rotation.z = Math.PI / 2;
  rightCornerMesh.position.x = 0.04;
  mouthRightCorner.add(rightCornerMesh);

  let beakUpper: THREE.Mesh | undefined;
  let beakLowerPivot: THREE.Group | undefined;
  let ledBars: THREE.Mesh[] | undefined;

  if (isBeakFace) {
    const beakMat = new THREE.MeshStandardMaterial({ color: '#F97316', roughness: 0.32 });
    beakUpper = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.28, 16), beakMat);
    beakUpper.rotation.x = Math.PI / 2;
    beakUpper.scale.set(1.2, 1, 0.55);
    beakUpper.position.set(0, 0.12, 0.12);

    beakLowerPivot = new THREE.Group();
    beakLowerPivot.position.set(0, 0.06, 0.02);
    const lowerBeak = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.23, 14), beakMat);
    lowerBeak.rotation.x = Math.PI / 2;
    lowerBeak.scale.set(1.15, 1, 0.45);
    lowerBeak.position.set(0, -0.02, 0.1);
    beakLowerPivot.add(lowerBeak);
    mouthGroup.add(beakUpper, beakLowerPivot);
  } else if (isVisorFace) {
    ledBars = [];
    const barMat = new THREE.MeshStandardMaterial({
      color: avatar.accentColor,
      emissive: avatar.accentColor,
      emissiveIntensity: 1.1,
      roughness: 0.2,
    });
    for (let i = -2; i <= 2; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.04), barMat);
      bar.position.set(i * 0.085, 0, 0.02);
      mouthGroup.add(bar);
      ledBars.push(bar);
    }
  } else {
    mouthGroup.add(
      mouthCavity,
      mouthTongue,
      mouthUpperTeeth,
      mouthUpperLip,
      mouthLowerLip,
      mouthLeftCorner,
      mouthRightCorner
    );
  }

  // 6. 3D EXPRESSION PROPS
  const heartsGroup = new THREE.Group();
  const propHeartMat = new THREE.MeshStandardMaterial({
    color: '#FB7185',
    emissive: '#F43F5E',
    emissiveIntensity: 0.6,
    roughness: 0.25,
  });
  const heartGeo = createHeartGeometry(0.24);
  for (let i = 0; i < 3; i++) {
    const h = new THREE.Mesh(heartGeo, propHeartMat);
    h.position.set(i === 0 ? -1.05 : i === 1 ? 1.05 : 0.85, 0.35 + i * 0.25, 0.25);
    heartsGroup.add(h);
  }
  heartsGroup.visible = false;
  headPivot.add(heartsGroup);

  const starsGroup = new THREE.Group();
  const propStarMat = new THREE.MeshStandardMaterial({
    color: '#FACC15',
    emissive: '#F59E0B',
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });
  const starGeo = createStarGeometry(0.14, 0.055, 4);
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(starGeo, propStarMat);
    const ang = (i / 4) * Math.PI * 2 + 0.5;
    s.position.set(Math.cos(ang) * 1.15, Math.sin(ang) * 0.85 + 0.2, 0.2);
    starsGroup.add(s);
  }
  starsGroup.visible = false;
  headPivot.add(starsGroup);

  const angerMark = new THREE.Group();
  const angerMat = new THREE.MeshStandardMaterial({
    color: '#EF4444',
    emissive: '#DC2626',
    emissiveIntensity: 0.8,
    roughness: 0.25,
  });
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Mesh(
      new THREE.TorusGeometry(0.065, 0.018, 8, 12, Math.PI * 0.65),
      angerMat
    );
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    arm.position.set(Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0);
    arm.rotation.z = a + Math.PI * 0.65;
    angerMark.add(arm);
  }
  angerMark.position.set(0.56, 0.56, 0.65);
  angerMark.visible = false;
  headPivot.add(angerMark);

  const sweatDrop = new THREE.Mesh(
    new THREE.ConeGeometry(0.065, 0.18, 14),
    new THREE.MeshPhysicalMaterial({
      color: '#38BDF8',
      roughness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    })
  );
  sweatDrop.position.set(-0.68, 0.42, 0.54);
  sweatDrop.visible = false;
  headPivot.add(sweatDrop);

  const questionMark = createQuestionGeometry();
  questionMark.position.set(0.95, 0.72, 0.25);
  questionMark.visible = false;
  headPivot.add(questionMark);

  const dispose = () => {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        if (m.geometry) geometries.add(m.geometry);
        if (Array.isArray(m.material)) m.material.forEach((mat) => materials.add(mat));
        else if (m.material) materials.add(m.material);
      }
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return {
    root,
    headPivot,
    leftEye,
    rightEye,
    leftBrow,
    rightBrow,
    leftCheek,
    rightCheek,
    leftCheekMat,
    rightCheekMat,
    mouthGroup,
    mouthCavity,
    mouthUpperLip,
    mouthLowerLip,
    mouthLeftCorner,
    mouthRightCorner,
    mouthUpperTeeth,
    mouthTongue,
    beakUpper,
    beakLowerPivot,
    ledBars,
    leftEarPivot,
    rightEarPivot,
    haloGroup,
    antennaGlowMats,
    gillsLeft,
    gillsRight,
    heartsGroup,
    starsGroup,
    angerMark,
    sweatDrop,
    questionMark,
    isVisorFace,
    isBeakFace,
    dispose,
  };
}
