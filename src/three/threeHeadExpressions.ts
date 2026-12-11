import * as THREE from 'three';
import { charToViseme } from '../utils/audioUtils';
import type { AvatarBehaviorId, AvatarTrait, SpokenWordPulse } from '../types/bridge';
import type { EyeRig, HeadRig } from './threeHeadBuilder';

export interface ExpressionRuntimeState {
  headY: number;
  headZ: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  leftEyeOpen: number;
  rightEyeOpen: number;
  leftLowerSquint: number;
  rightLowerSquint: number;
  pupilScale: number;
  gazeX: number;
  gazeY: number;
  leftBrowY: number;
  rightBrowY: number;
  leftBrowRot: number;
  rightBrowRot: number;
  blushOpacity: number;
  mouthOpen: number;
  mouthWidth: number;
  mouthSmile: number;
  mouthSmirk: number;
}

export function createInitialExpressionState(): ExpressionRuntimeState {
  return {
    headY: 0,
    headZ: 0,
    rotX: 0,
    rotY: 0,
    rotZ: 0,
    leftEyeOpen: 1,
    rightEyeOpen: 1,
    leftLowerSquint: 0,
    rightLowerSquint: 0,
    pupilScale: 1,
    gazeX: 0,
    gazeY: 0,
    leftBrowY: 0,
    rightBrowY: 0,
    leftBrowRot: 0,
    rightBrowRot: 0,
    blushOpacity: 0.3,
    mouthOpen: 0.05,
    mouthWidth: 1,
    mouthSmile: 0.25,
    mouthSmirk: 0,
  };
}

function applyEyeRig(
  eye: EyeRig,
  openness: number,
  lowerSquint: number,
  gazeX: number,
  gazeY: number,
  pupilScale: number,
  showStar: boolean,
  showHeart: boolean,
  showHappyArch: boolean
) {
  eye.irisGroup.position.x = gazeX * 0.045;
  eye.irisGroup.position.y = gazeY * 0.038;
  eye.pupil.scale.set(pupilScale, pupilScale * 1.06, 0.48);

  eye.starOverlay.visible = showStar;
  eye.heartOverlay.visible = showHeart;
  eye.pupil.visible = !showStar && !showHeart && !showHappyArch;

  eye.happyArch.visible = showHappyArch;
  eye.irisGroup.visible = !showHappyArch;

  // Upper lid closes from -PI*0.45 (open) down toward +0.18 (shut)
  const clampedOpen = THREE.MathUtils.clamp(openness, 0.02, 1.15);
  eye.upperLid.rotation.x = THREE.MathUtils.lerp(0.24, -Math.PI * 0.48, clampedOpen);
  eye.lowerLid.rotation.x = THREE.MathUtils.lerp(
    Math.PI * 0.46,
    0.05,
    THREE.MathUtils.clamp(lowerSquint, 0, 1)
  );
}

export function updateHeadRigExpression(
  rig: HeadRig,
  state: ExpressionRuntimeState,
  trait: AvatarTrait,
  behavior: AvatarBehaviorId,
  t: number,
  dt: number,
  isSpeaking: boolean,
  isSynthesizing: boolean,
  wordPulse: SpokenWordPulse,
  audioLevel: number,
  pointerX: number,
  pointerY: number
) {
  // Natural blink cycle (~every 3.7 seconds)
  const blinkPhase = t % 3.7;
  const autoBlink = blinkPhase > 3.52 && blinkPhase < 3.68 ? 0.05 : 1.0;

  // Target values derived from 18 rich expressions
  let tHeadY = Math.sin(t * 2.0) * 0.045;
  let tHeadZ = 0;
  let tRotX = pointerY * -0.14 + Math.sin(t * 1.4) * 0.035;
  let tRotY = pointerX * 0.24 + Math.sin(t * 0.85) * 0.07;
  let tRotZ = Math.sin(t * 1.05) * 0.04;

  let tLeftEyeOpen = autoBlink;
  let tRightEyeOpen = autoBlink;
  let tLeftLower = 0.05;
  let tRightLower = 0.05;
  let tPupilScale = 1.0;
  let tGazeX = pointerX * 0.65 + Math.sin(t * 0.9) * 0.2;
  let tGazeY = pointerY * 0.5;

  let tLeftBrowY = isSpeaking ? Math.sin(t * 7) * 0.02 + 0.015 : 0;
  let tRightBrowY = tLeftBrowY;
  let tLeftBrowRot = 0;
  let tRightBrowRot = 0;

  let tBlush = 0.28;
  let tMouthSmile = isSpeaking ? 0.2 : 0.26;
  let tMouthSmirk = 0;
  let tOpen = 0.06;
  let tWidth = 1.0;

  let showStar = false;
  let showHeart = false;
  let showHappyArch = false;

  rig.heartsGroup.visible = false;
  rig.starsGroup.visible = false;
  rig.angerMark.visible = false;
  rig.sweatDrop.visible = false;
  rig.questionMark.visible = false;

  switch (behavior) {
    case 'HAPPY_SMILE': {
      tHeadY += Math.abs(Math.sin(t * 4.5)) * 0.05;
      tRotZ = Math.sin(t * 2.4) * 0.09;
      tLeftLower = 0.65;
      tRightLower = 0.65;
      tLeftBrowY = 0.055;
      tRightBrowY = 0.055;
      tBlush = 0.68;
      tMouthSmile = 0.95;
      tWidth = 1.22;
      if (!isSpeaking) showHappyArch = true;
      break;
    }
    case 'LAUGH_LOL': {
      tHeadY += Math.abs(Math.sin(t * 11.5)) * 0.095;
      tRotX = -0.14 + Math.sin(t * 11) * 0.06;
      tRotZ = Math.sin(t * 5.5) * 0.12;
      showHappyArch = true;
      tLeftBrowY = 0.07;
      tRightBrowY = 0.07;
      tBlush = 0.78;
      tMouthSmile = 1.0;
      tOpen = 0.58 + Math.abs(Math.sin(t * 13)) * 0.35;
      tWidth = 1.28;
      break;
    }
    case 'WINK_PLAYFUL': {
      tRotZ = 0.18;
      tRotY = -0.15;
      tRightEyeOpen = 0.04;
      tRightLower = 0.85;
      tLeftEyeOpen = 1.0;
      tLeftBrowY = 0.06;
      tRightBrowY = -0.02;
      tBlush = 0.55;
      tMouthSmile = 0.72;
      tMouthSmirk = 0.65;
      break;
    }
    case 'GIFT_EXCITED': {
      tHeadY += Math.abs(Math.sin(t * 9.5)) * 0.12;
      tRotZ = Math.sin(t * 6.5) * 0.14;
      tRotY = Math.sin(t * 3.5) * 0.18;
      tLeftEyeOpen = 1.12;
      tRightEyeOpen = 1.12;
      tPupilScale = 1.28;
      tLeftBrowY = 0.095;
      tRightBrowY = 0.095;
      tBlush = 0.72;
      tMouthSmile = 0.98;
      tWidth = 1.25;
      showStar = true;
      rig.starsGroup.visible = true;
      rig.starsGroup.rotation.z = t * 1.4;
      rig.starsGroup.position.y = Math.sin(t * 5) * 0.08;
      break;
    }
    case 'LOVE_HEART': {
      tRotZ = Math.sin(t * 2.2) * 0.14;
      tRotX = -0.05;
      tPupilScale = 1.25;
      tLeftBrowY = 0.05;
      tRightBrowY = 0.05;
      tLeftBrowRot = -0.14;
      tRightBrowRot = 0.14;
      tBlush = 0.92;
      tMouthSmile = 0.82;
      showHeart = true;
      rig.heartsGroup.visible = true;
      rig.heartsGroup.children.forEach((c, idx) => {
        c.position.y = 0.35 + idx * 0.24 + Math.sin(t * 3.2 + idx * 1.4) * 0.12;
        c.rotation.y = Math.sin(t * 2 + idx) * 0.45;
      });
      break;
    }
    case 'SHOCKED_WOW': {
      tHeadZ = -0.22;
      tRotX = -0.1;
      tLeftEyeOpen = 1.15;
      tRightEyeOpen = 1.15;
      tPupilScale = 0.56;
      tLeftBrowY = 0.13;
      tRightBrowY = 0.13;
      tLeftBrowRot = -0.1;
      tRightBrowRot = 0.1;
      tBlush = 0.15;
      tMouthSmile = 0;
      tOpen = 0.85;
      tWidth = 0.58;
      break;
    }
    case 'CONFUSED_TILT': {
      tRotZ = 0.28;
      tRotY = 0.12;
      tGazeX = 0.45;
      tGazeY = 0.28;
      tLeftBrowY = 0.085;
      tRightBrowY = -0.025;
      tLeftBrowRot = -0.2;
      tRightBrowRot = 0.12;
      tMouthSmile = -0.22;
      tMouthSmirk = -0.35;
      tWidth = 0.72;
      rig.questionMark.visible = true;
      rig.questionMark.position.y = 0.72 + Math.sin(t * 3.4) * 0.08;
      rig.questionMark.rotation.y = Math.sin(t * 2.1) * 0.28;
      rig.sweatDrop.visible = true;
      rig.sweatDrop.position.y = 0.44 - ((t * 0.35) % 0.18);
      break;
    }
    case 'THINKING': {
      tRotZ = -0.14;
      tRotX = -0.12;
      tRotY = -0.22;
      tGazeX = 0.65;
      tGazeY = 0.65;
      tLeftEyeOpen = 0.72;
      tRightEyeOpen = 0.88;
      tLeftBrowY = -0.03;
      tRightBrowY = 0.065;
      tLeftBrowRot = 0.18;
      tRightBrowRot = -0.12;
      tMouthSmile = -0.1;
      tMouthSmirk = 0.35;
      tWidth = 0.75;
      rig.questionMark.visible = true;
      rig.questionMark.position.y = 0.74 + Math.sin(t * 2.8) * 0.06;
      break;
    }
    case 'SAD_POUT': {
      tHeadY = -0.09 + Math.sin(t * 1.4) * 0.02;
      tRotX = 0.2;
      tRotZ = Math.sin(t * 1.1) * 0.05;
      tGazeY = -0.48;
      tLeftEyeOpen = 0.62 * autoBlink;
      tRightEyeOpen = 0.62 * autoBlink;
      tLeftBrowY = 0.03;
      tRightBrowY = 0.03;
      tLeftBrowRot = -0.38;
      tRightBrowRot = 0.38;
      tBlush = 0.2;
      tMouthSmile = -0.95;
      tWidth = 0.82;
      break;
    }
    case 'ANGRY_GRR': {
      tHeadZ = 0.14;
      tRotX = 0.14;
      tRotZ = Math.sin(t * 16) * 0.025;
      tLeftEyeOpen = 0.7;
      tRightEyeOpen = 0.7;
      tLeftLower = 0.45;
      tRightLower = 0.45;
      tPupilScale = 0.78;
      tLeftBrowY = -0.045;
      tRightBrowY = -0.045;
      tLeftBrowRot = 0.44;
      tRightBrowRot = -0.44;
      tBlush = 0.65;
      tMouthSmile = -0.78;
      tWidth = 1.05;
      tOpen = isSpeaking ? 0.5 : 0.22;
      rig.angerMark.visible = true;
      const pulseScale = 1.0 + Math.sin(t * 12) * 0.16;
      rig.angerMark.scale.setScalar(pulseScale);
      break;
    }
    case 'SLEEPY_BLINK': {
      tHeadY = -0.08 + Math.sin(t * 1.2) * 0.04;
      tRotX = 0.18 + Math.sin(t * 1.1) * 0.09;
      tRotZ = Math.sin(t * 0.7) * 0.1;
      tLeftEyeOpen = 0.24;
      tRightEyeOpen = 0.24;
      tLeftBrowY = -0.02;
      tRightBrowY = -0.02;
      tMouthSmile = -0.12;
      tOpen = 0.08 + Math.sin(t * 1.2) * 0.04;
      tWidth = 0.72;
      break;
    }
    case 'YAWN': {
      tRotX = -0.18;
      tLeftEyeOpen = 0.12;
      tRightEyeOpen = 0.12;
      tLeftLower = 0.65;
      tRightLower = 0.65;
      tLeftBrowY = 0.05;
      tRightBrowY = 0.05;
      tLeftBrowRot = -0.18;
      tRightBrowRot = 0.18;
      tOpen = 0.95;
      tWidth = 0.66;
      tMouthSmile = 0;
      break;
    }
    case 'SHY_BLUSH': {
      tRotY = -0.24;
      tRotZ = 0.12;
      tRotX = 0.1;
      tGazeX = 0.55;
      tGazeY = -0.18;
      tLeftEyeOpen = 0.82 * autoBlink;
      tRightEyeOpen = 0.82 * autoBlink;
      tLeftBrowY = 0.03;
      tRightBrowY = 0.03;
      tLeftBrowRot = -0.22;
      tRightBrowRot = 0.22;
      tBlush = 0.96;
      tMouthSmile = 0.35;
      tWidth = 0.76;
      rig.sweatDrop.visible = true;
      rig.sweatDrop.position.y = 0.44 - ((t * 0.32) % 0.16);
      break;
    }
    case 'COOL_SMUG': {
      tRotX = -0.1;
      tRotY = 0.22;
      tRotZ = -0.08;
      tLeftEyeOpen = 0.6;
      tRightEyeOpen = 0.6;
      tLeftBrowY = -0.02;
      tRightBrowY = 0.075;
      tLeftBrowRot = 0.1;
      tRightBrowRot = -0.15;
      tMouthSmile = 0.42;
      tMouthSmirk = 0.85;
      break;
    }
    case 'READ_COMMENTS': {
      tRotX = 0.12;
      tRotZ = -0.08;
      tGazeX = Math.sin(t * 3.8) * 0.75;
      tGazeY = -0.35 + Math.cos(t * 2.1) * 0.15;
      tLeftBrowY = 0.025;
      tRightBrowY = 0.025;
      tMouthSmile = 0.28;
      break;
    }
    case 'NOD_AGREE': {
      tRotX = Math.sin(t * 7.8) * 0.22 + 0.05;
      tHeadY += Math.abs(Math.sin(t * 7.8)) * 0.05;
      tMouthSmile = 0.55;
      tLeftBrowY = 0.035;
      tRightBrowY = 0.035;
      break;
    }
    case 'WAVE_HI': {
      tRotZ = Math.sin(t * 4.5) * 0.18;
      tRotY = Math.sin(t * 2.4) * 0.2;
      tHeadY += Math.abs(Math.sin(t * 4.5)) * 0.07;
      tLeftBrowY = 0.06;
      tRightBrowY = 0.06;
      tBlush = 0.55;
      tMouthSmile = 0.85;
      tWidth = 1.15;
      break;
    }
    case 'AUTO':
    default: {
      // Lively natural micro-expressions while idle or speaking
      tMouthSmile = isSpeaking ? 0.36 : 0.32 + Math.sin(t * 0.7) * 0.1;
      break;
    }
  }

  // Override / mix lip-sync when speaking or synthesizing
  if (isSpeaking && behavior !== 'YAWN') {
    const viseme = charToViseme(wordPulse.activeChar || 'a');
    const energy = 0.6 + Math.abs(Math.sin(t * 19)) * 0.32 + audioLevel * 0.45;
    tOpen = Math.max(tOpen, Math.min(1.0, viseme.open * energy));
    tWidth = THREE.MathUtils.lerp(tWidth, viseme.width, 0.75);
    tHeadY += Math.sin(t * 9) * (0.015 + audioLevel * 0.03);
    tRotX += Math.sin(t * 6.5) * 0.03;
  } else if (isSynthesizing && behavior !== 'YAWN') {
    tOpen = 0.14 + Math.sin(t * 6) * 0.06;
  }

  // Exponential frame-rate independent damping
  const d = Math.min(dt, 0.1);
  state.headY = THREE.MathUtils.damp(state.headY, tHeadY, 10, d);
  state.headZ = THREE.MathUtils.damp(state.headZ, tHeadZ, 10, d);
  state.rotX = THREE.MathUtils.damp(state.rotX, tRotX, 9, d);
  state.rotY = THREE.MathUtils.damp(state.rotY, tRotY, 9, d);
  state.rotZ = THREE.MathUtils.damp(state.rotZ, tRotZ, 9, d);

  state.leftEyeOpen = THREE.MathUtils.damp(state.leftEyeOpen, tLeftEyeOpen, 20, d);
  state.rightEyeOpen = THREE.MathUtils.damp(state.rightEyeOpen, tRightEyeOpen, 20, d);
  state.leftLowerSquint = THREE.MathUtils.damp(state.leftLowerSquint, tLeftLower, 12, d);
  state.rightLowerSquint = THREE.MathUtils.damp(state.rightLowerSquint, tRightLower, 12, d);
  state.pupilScale = THREE.MathUtils.damp(state.pupilScale, tPupilScale, 11, d);
  state.gazeX = THREE.MathUtils.damp(state.gazeX, tGazeX, 12, d);
  state.gazeY = THREE.MathUtils.damp(state.gazeY, tGazeY, 12, d);

  state.leftBrowY = THREE.MathUtils.damp(state.leftBrowY, tLeftBrowY, 12, d);
  state.rightBrowY = THREE.MathUtils.damp(state.rightBrowY, tRightBrowY, 12, d);
  state.leftBrowRot = THREE.MathUtils.damp(state.leftBrowRot, tLeftBrowRot, 12, d);
  state.rightBrowRot = THREE.MathUtils.damp(state.rightBrowRot, tRightBrowRot, 12, d);
  state.blushOpacity = THREE.MathUtils.damp(state.blushOpacity, tBlush, 8, d);

  state.mouthOpen = THREE.MathUtils.damp(state.mouthOpen, tOpen, 22, d);
  state.mouthWidth = THREE.MathUtils.damp(state.mouthWidth, tWidth, 18, d);
  state.mouthSmile = THREE.MathUtils.damp(state.mouthSmile, tMouthSmile, 10, d);
  state.mouthSmirk = THREE.MathUtils.damp(state.mouthSmirk, tMouthSmirk, 10, d);

  // Apply transforms to HeadPivot
  rig.headPivot.position.set(0, state.headY, state.headZ);
  rig.headPivot.rotation.set(state.rotX, state.rotY, state.rotZ);

  // Apply Eyes
  applyEyeRig(
    rig.leftEye,
    state.leftEyeOpen,
    state.leftLowerSquint,
    state.gazeX,
    state.gazeY,
    state.pupilScale,
    showStar,
    showHeart,
    showHappyArch
  );
  applyEyeRig(
    rig.rightEye,
    state.rightEyeOpen,
    state.rightLowerSquint,
    state.gazeX,
    state.gazeY,
    state.pupilScale,
    showStar,
    showHeart,
    showHappyArch
  );

  // Apply Eyebrows
  const baseBrowY = trait === 'FROG' ? 0.88 : 0.39;
  rig.leftBrow.position.y = baseBrowY + state.leftBrowY;
  rig.rightBrow.position.y = baseBrowY + state.rightBrowY;
  rig.leftBrow.rotation.z = Math.PI / 2 + state.leftBrowRot;
  rig.rightBrow.rotation.z = Math.PI / 2 + state.rightBrowRot;

  // Apply Cheek Blush
  rig.leftCheekMat.opacity = state.blushOpacity;
  rig.rightCheekMat.opacity = state.blushOpacity;
  const blushBoost = 1 + state.blushOpacity * 0.25;
  rig.leftCheek.scale.set(1.2 * blushBoost, 0.65 * blushBoost, 0.25);
  rig.rightCheek.scale.set(1.2 * blushBoost, 0.65 * blushBoost, 0.25);

  // Apply Mouth / Beak / OLED Visualizer
  if (rig.isBeakFace && rig.beakLowerPivot && rig.beakUpper) {
    rig.beakLowerPivot.rotation.x = state.mouthOpen * 0.58;
    rig.beakUpper.rotation.x = Math.PI / 2 - state.mouthSmile * 0.1;
  } else if (rig.isVisorFace && rig.ledBars) {
    rig.ledBars.forEach((bar, idx) => {
      const dist = Math.abs(idx - 2);
      const wave =
        0.04 +
        state.mouthOpen * (0.34 - dist * 0.07) * (0.7 + 0.3 * Math.sin(t * 20 + idx));
      bar.scale.y = Math.max(1, wave / 0.04);
      // Smile curve bends outer bars up/down
      const curveY = (dist === 2 ? 0.055 : dist === 1 ? 0.025 : 0) * state.mouthSmile;
      bar.position.y = curveY;
    });
  } else {
    rig.mouthGroup.scale.x = state.mouthWidth;
    const openScale = 0.22 + state.mouthOpen * 1.45;
    rig.mouthCavity.scale.set(1.05, openScale, 0.35);
    rig.mouthCavity.visible = state.mouthOpen > 0.1;
    rig.mouthTongue.visible = state.mouthOpen > 0.28;
    rig.mouthUpperTeeth.visible = state.mouthOpen > 0.18 && state.mouthSmile > 0.05;

    rig.mouthUpperLip.position.y = 0.032 + state.mouthOpen * 0.045;
    rig.mouthLowerLip.position.y = -0.032 - state.mouthOpen * 0.115;

    const baseCornerY = state.mouthSmile * 0.075;
    rig.mouthLeftCorner.position.y = baseCornerY - state.mouthSmirk * 0.03;
    rig.mouthRightCorner.position.y = baseCornerY + state.mouthSmirk * 0.05;
    rig.mouthLeftCorner.rotation.z = -state.mouthSmile * 0.42 + state.mouthSmirk * 0.2;
    rig.mouthRightCorner.rotation.z = state.mouthSmile * 0.42 + state.mouthSmirk * 0.25;
  }

  // Secondary 3D physics for ears, wings, halo, gills, and glowing antennae
  const earBounce = Math.sin(t * 3.1) * 0.05 + state.headY * 0.65;
  if (rig.leftEarPivot) {
    rig.leftEarPivot.rotation.z =
      (trait === 'BUNNY' ? 0.14 : trait === 'ANGEL_HALO' ? 0.08 : 0.34) + earBounce;
  }
  if (rig.rightEarPivot) {
    const baseRightRot =
      trait === 'HUMAN_GIRL_PONY'
        ? 0
        : trait === 'BUNNY'
        ? -0.14
        : trait === 'ANGEL_HALO'
        ? -0.08
        : -0.34;
    rig.rightEarPivot.rotation.z = baseRightRot - earBounce;
  }
  if (rig.haloGroup) {
    rig.haloGroup.rotation.y = t * 1.2;
    rig.haloGroup.position.y = 1.18 + Math.sin(t * 2.5) * 0.04;
  }
  rig.gillsLeft.forEach((g, idx) => {
    g.rotation.y = Math.sin(t * 2.6 + idx * 0.5) * 0.16;
  });
  rig.gillsRight.forEach((g, idx) => {
    g.rotation.y = -Math.sin(t * 2.6 + idx * 0.5) * 0.16;
  });
  for (const mat of rig.antennaGlowMats) {
    mat.emissiveIntensity = isSpeaking ? 1.25 + Math.sin(t * 18) * 0.45 : 0.75 + Math.sin(t * 2.4) * 0.2;
  }
}
