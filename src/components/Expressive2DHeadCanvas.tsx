import React, { useEffect, useRef } from 'react';
import { charToViseme } from '../utils/audioUtils';
import type {
  AvatarBehaviorId,
  AvatarGesturePulse,
  SpokenWordPulse,
  StageBackdropMode,
  VirtualAvatarConfig,
} from '../types/bridge';

interface Expressive2DHeadCanvasProps {
  avatar: VirtualAvatarConfig;
  isSpeaking: boolean;
  isSynthesizing: boolean;
  wordPulse: SpokenWordPulse;
  behavior: AvatarBehaviorId;
  gesturePulse: AvatarGesturePulse;
  audioLevel?: number;
  backdropMode?: StageBackdropMode;
  className?: string;
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  innerR: number,
  points = 4
) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.35);
  ctx.bezierCurveTo(x - size * 0.9, y - size * 0.35, x - size * 0.55, y - size * 1.1, x, y - size * 0.42);
  ctx.bezierCurveTo(x + size * 0.55, y - size * 1.1, x + size * 0.9, y - size * 0.35, x, y + size * 0.35);
  ctx.closePath();
}

export const Expressive2DHeadCanvas: React.FC<Expressive2DHeadCanvasProps> = ({
  avatar,
  isSpeaking,
  isSynthesizing,
  wordPulse,
  behavior,
  gesturePulse,
  audioLevel = 0,
  backdropMode = 'STUDIO',
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const propsRef = useRef({
    avatar,
    isSpeaking,
    isSynthesizing,
    wordPulse,
    behavior,
    gesturePulse,
    audioLevel,
    backdropMode,
  });

  propsRef.current = {
    avatar,
    isSpeaking,
    isSynthesizing,
    wordPulse,
    behavior,
    gesturePulse,
    audioLevel,
    backdropMode,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;
    let lastGestureSeq = propsRef.current.gesturePulse.sequence;
    let gestureTriggeredAt = -10000;

    // Smoothed expression & physics state
    const anim = {
      headX: 0,
      headY: 0,
      headRot: 0,
      squashX: 1,
      squashY: 1,
      gazeX: 0,
      gazeY: 0,
      mouthOpen: 0.05,
      mouthWidth: 1,
      smileCurve: 0.35,
      browLift: 0,
      browTilt: 0,
      leftEyeOpen: 1,
      rightEyeOpen: 1,
      eyeHappySquint: 0,
      blushAlpha: 0.28,
      glassesDip: 0,
      mustacheLift: 0.15,
      mustacheFlare: 0,
      fxLove: 0,
      fxStar: 0,
      fxLaugh: 0,
      fxShock: 0,
      fxThink: 0,
      fxQuestion: 0,
      fxAngry: 0,
      fxSleep: 0,
      fxSweat: 0,
    };

    const handleResize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = parent.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    handleResize();
    const observer = new ResizeObserver(handleResize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const t = (now - startTime) / 1000;

      const {
        avatar: av,
        isSpeaking: speaking,
        isSynthesizing: synth,
        wordPulse: pulse,
        behavior: beh,
        gesturePulse: gp,
        audioLevel: level,
        backdropMode: bgMode,
      } = propsRef.current;

      if (gp.sequence !== lastGestureSeq) {
        lastGestureSeq = gp.sequence;
        gestureTriggeredAt = now;
      }

      const gestureAge = (now - gestureTriggeredAt) / 1000;
      const activeBehavior: AvatarBehaviorId =
        beh !== 'AUTO' ? beh : gestureAge >= 0 && gestureAge < 4.2 ? gp.behavior : 'AUTO';

      const w = canvas.clientWidth || 640;
      const h = canvas.clientHeight || 400;
      ctx.clearRect(0, 0, w, h);

      // Pure OBS Chroma Key or Warm Studio Stage
      if (bgMode === 'GREEN_SCREEN') {
        ctx.fillStyle = '#00FF00';
        ctx.fillRect(0, 0, w, h);
      } else if (bgMode === 'BLUE_SCREEN') {
        ctx.fillStyle = '#0000FF';
        ctx.fillRect(0, 0, w, h);
      } else {
        const bgGrad = ctx.createRadialGradient(
          w * 0.5,
          h * 0.44,
          18,
          w * 0.5,
          h * 0.52,
          Math.max(w, h) * 0.72
        );
        bgGrad.addColorStop(0, `${av.accentColor}2B`);
        bgGrad.addColorStop(0.55, '#111827');
        bgGrad.addColorStop(1, '#060A13');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);

        // Subtle warm Javanese pendopo / studio rays behind Pakdhe
        if (av.trait === 'HUMAN_PAKDHE_JAWA') {
          ctx.save();
          ctx.translate(w * 0.5, h * 0.52);
          ctx.globalAlpha = speaking ? 0.14 : 0.08;
          for (let i = 0; i < 12; i += 1) {
            const ang = (i * Math.PI) / 6 + t * 0.06;
            ctx.fillStyle = '#F59E0B';
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, Math.min(w, h) * 0.56, ang, ang + 0.12);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }
      }

      const cx = w * 0.5;
      const cy = h * 0.52;
      const s = Math.min(w, h) / 310;

      // Auto-expression cycling when in AUTO mode
      let expr = activeBehavior;
      if (expr === 'AUTO') {
        if (speaking) {
          const cycle = Math.floor(t / 3.4) % 4;
          expr = cycle === 0 ? 'HAPPY_SMILE' : cycle === 1 ? 'NOD_AGREE' : cycle === 2 ? 'WAVE_HI' : 'HAPPY_SMILE';
        } else if (synth) {
          expr = 'THINKING';
        } else {
          const idlePhase = Math.floor(t / 5.5) % 4;
          expr = idlePhase === 1 ? 'READ_COMMENTS' : idlePhase === 3 ? 'HAPPY_SMILE' : 'AUTO';
        }
      }

      // Compute expression targets
      let targetHeadX = pointerRef.current.x * 8 * s;
      let targetHeadY = Math.sin(t * 2.0) * 3.5 * s;
      let targetRot = Math.sin(t * 1.15) * 0.028 + pointerRef.current.x * 0.05;
      let targetSquashX = 1 + Math.sin(t * 2.0) * 0.012;
      let targetSquashY = 1 - Math.sin(t * 2.0) * 0.012;
      let targetGazeX = pointerRef.current.x * 0.7;
      let targetGazeY = pointerRef.current.y * 0.5;
      let targetSmile = 0.42;
      let targetBrowLift = 0.08;
      let targetBrowTilt = 0;
      let targetLeftEye = 1;
      let targetRightEye = 1;
      let targetHappySquint = 0;
      let targetBlush = 0.28;
      let targetGlassesDip = 0;
      let targetMustacheLift = 0.2;
      let targetMustacheFlare = 0;

      if (speaking) {
        const beat = Math.sin(t * 11) * level;
        targetHeadY -= Math.abs(beat) * 5.5 * s;
        targetRot += Math.sin(t * 4.8) * (0.04 + level * 0.05);
        targetSquashY += level * 0.045;
        targetSquashX -= level * 0.025;
        targetBrowLift += level * 0.35;
        targetMustacheFlare = level * 0.4;
      }

      switch (expr) {
        case 'HAPPY_SMILE':
          targetSmile = 0.92;
          targetBrowLift = 0.35;
          targetHappySquint = 0.55;
          targetBlush = 0.48;
          targetMustacheLift = 0.55;
          break;
        case 'LAUGH_LOL':
          targetSmile = 1.15;
          targetHeadY += Math.abs(Math.sin(t * 13)) * -10 * s;
          targetRot = Math.sin(t * 9) * 0.09;
          targetSquashY = 1.06 + Math.sin(t * 13) * 0.04;
          targetSquashX = 0.96 - Math.sin(t * 13) * 0.03;
          targetHappySquint = 1.0;
          targetBrowLift = 0.5;
          targetBlush = 0.65;
          targetMustacheLift = 0.9;
          break;
        case 'WINK_PLAYFUL':
          targetSmile = 0.85;
          targetRightEye = 0.06;
          targetBrowLift = 0.3;
          targetRot = -0.09;
          targetMustacheLift = 0.5;
          break;
        case 'GIFT_EXCITED':
          targetSmile = 1.1;
          targetHeadY -= Math.abs(Math.sin(t * 10)) * 12 * s;
          targetSquashY = 1.05;
          targetBrowLift = 0.72;
          targetBlush = 0.6;
          targetMustacheLift = 0.85;
          break;
        case 'LOVE_HEART':
          targetSmile = 0.95;
          targetRot = Math.sin(t * 3.2) * 0.08;
          targetBlush = 0.75;
          targetBrowLift = 0.25;
          targetMustacheLift = 0.6;
          break;
        case 'SHOCKED_WOW':
          targetSmile = -0.1;
          targetBrowLift = 0.95;
          targetHeadY -= 7 * s;
          targetSquashY = 1.08;
          targetSquashX = 0.94;
          targetGlassesDip = 1.0;
          targetMustacheFlare = 0.75;
          targetMustacheLift = -0.25;
          break;
        case 'CONFUSED_TILT':
          targetSmile = 0.05;
          targetRot = 0.22;
          targetBrowTilt = 0.7;
          targetGazeX = 0.5;
          targetGazeY = -0.35;
          targetGlassesDip = 0.5;
          break;
        case 'THINKING':
          targetSmile = 0.1;
          targetRot = 0.11;
          targetBrowLift = 0.28;
          targetBrowTilt = 0.45;
          targetGazeX = 0.75;
          targetGazeY = -0.65;
          targetMustacheLift = -0.05;
          break;
        case 'SAD_POUT':
          targetSmile = -0.78;
          targetHeadY += 8 * s;
          targetBrowTilt = -0.65;
          targetLeftEye = 0.76;
          targetRightEye = 0.76;
          targetMustacheLift = -0.65;
          break;
        case 'ANGRY_GRR':
          targetSmile = -0.58;
          targetBrowTilt = 0.85;
          targetBrowLift = -0.35;
          targetLeftEye = 0.72;
          targetRightEye = 0.72;
          targetBlush = 0.42;
          targetMustacheLift = -0.4;
          targetMustacheFlare = 0.8;
          targetHeadX += Math.sin(t * 28) * 1.8 * s;
          break;
        case 'SLEEPY_BLINK':
          targetSmile = 0.15;
          targetHeadY += 7 * s;
          targetRot = Math.sin(t * 1.1) * 0.09;
          targetLeftEye = 0.18;
          targetRightEye = 0.18;
          targetMustacheLift = -0.25;
          break;
        case 'YAWN':
          targetSmile = -0.2;
          targetHeadY += 4 * s;
          targetLeftEye = 0.12;
          targetRightEye = 0.12;
          targetSquashY = 1.05;
          targetMustacheLift = -0.45;
          break;
        case 'SHY_BLUSH':
          targetSmile = 0.65;
          targetRot = -0.1;
          targetGazeX = -0.55;
          targetGazeY = 0.35;
          targetHappySquint = 0.35;
          targetBlush = 0.85;
          break;
        case 'COOL_SMUG':
          targetSmile = 0.6;
          targetRot = -0.07;
          targetLeftEye = 0.56;
          targetRightEye = 0.56;
          targetBrowTilt = 0.35;
          targetGlassesDip = 0.6;
          targetMustacheLift = 0.35;
          break;
        case 'READ_COMMENTS':
          targetSmile = 0.45;
          targetRot = -0.06;
          targetGazeX = Math.sin(t * 3.8) * 0.85;
          targetGazeY = 0.45;
          targetGlassesDip = 0.7;
          break;
        case 'NOD_AGREE':
          targetSmile = 0.72;
          targetHeadY += Math.abs(Math.sin(t * 7.2)) * 11 * s;
          targetBrowLift = 0.35;
          targetMustacheLift = 0.45;
          break;
        case 'WAVE_HI':
          targetSmile = 0.95;
          targetRot = Math.sin(t * 5.2) * 0.11;
          targetHeadY -= Math.abs(Math.sin(t * 5.2)) * 6 * s;
          targetBrowLift = 0.5;
          targetBlush = 0.5;
          targetMustacheLift = 0.65;
          break;
        default:
          break;
      }

      // Natural auto-blink
      const blinkCycle = t % 3.9;
      const blinking = blinkCycle > 3.72 && blinkCycle < 3.87;
      if (blinking) {
        targetLeftEye = Math.min(targetLeftEye, 0.06);
        targetRightEye = Math.min(targetRightEye, 0.06);
      }

      // Lip sync targets
      let targetMouthOpen = 0.05;
      let targetMouthWidth = 1.0;
      if (expr === 'YAWN') {
        targetMouthOpen = 0.92;
        targetMouthWidth = 0.66;
      } else if (expr === 'SHOCKED_WOW') {
        targetMouthOpen = 0.82;
        targetMouthWidth = 0.62;
      } else if (expr === 'LAUGH_LOL') {
        targetMouthOpen = 0.72 + Math.abs(Math.sin(t * 14)) * 0.22;
        targetMouthWidth = 1.24;
      } else if (speaking) {
        const v = charToViseme(pulse.activeChar || 'a');
        const rhythm = 0.58 + Math.abs(Math.sin(t * 19)) * 0.32 + level * 0.55;
        targetMouthOpen = Math.min(1, v.open * rhythm);
        targetMouthWidth = v.width;
      } else if (synth) {
        targetMouthOpen = 0.16 + Math.sin(t * 7) * 0.05;
      }

      // Damp all state smoothly
      anim.headX = damp(anim.headX, targetHeadX, 10, dt);
      anim.headY = damp(anim.headY, targetHeadY, 12, dt);
      anim.headRot = damp(anim.headRot, targetRot, 11, dt);
      anim.squashX = damp(anim.squashX, targetSquashX, 12, dt);
      anim.squashY = damp(anim.squashY, targetSquashY, 12, dt);
      anim.gazeX = damp(anim.gazeX, targetGazeX, 14, dt);
      anim.gazeY = damp(anim.gazeY, targetGazeY, 14, dt);
      anim.mouthOpen = damp(anim.mouthOpen, targetMouthOpen, 22, dt);
      anim.mouthWidth = damp(anim.mouthWidth, targetMouthWidth, 18, dt);
      anim.smileCurve = damp(anim.smileCurve, targetSmile, 10, dt);
      anim.browLift = damp(anim.browLift, targetBrowLift, 11, dt);
      anim.browTilt = damp(anim.browTilt, targetBrowTilt, 11, dt);
      anim.leftEyeOpen = damp(anim.leftEyeOpen, targetLeftEye, 22, dt);
      anim.rightEyeOpen = damp(anim.rightEyeOpen, targetRightEye, 22, dt);
      anim.eyeHappySquint = damp(anim.eyeHappySquint, targetHappySquint, 10, dt);
      anim.blushAlpha = damp(anim.blushAlpha, targetBlush, 9, dt);
      anim.glassesDip = damp(anim.glassesDip, targetGlassesDip, 10, dt);
      anim.mustacheLift = damp(anim.mustacheLift, targetMustacheLift, 12, dt);
      anim.mustacheFlare = damp(anim.mustacheFlare, targetMustacheFlare, 14, dt);

      anim.fxLove = damp(anim.fxLove, expr === 'LOVE_HEART' ? 1 : 0, 8, dt);
      anim.fxStar = damp(anim.fxStar, expr === 'GIFT_EXCITED' || expr === 'WAVE_HI' ? 1 : 0, 8, dt);
      anim.fxLaugh = damp(anim.fxLaugh, expr === 'LAUGH_LOL' ? 1 : 0, 10, dt);
      anim.fxShock = damp(anim.fxShock, expr === 'SHOCKED_WOW' ? 1 : 0, 12, dt);
      anim.fxThink = damp(anim.fxThink, expr === 'THINKING' ? 1 : 0, 9, dt);
      anim.fxQuestion = damp(anim.fxQuestion, expr === 'CONFUSED_TILT' ? 1 : 0, 9, dt);
      anim.fxAngry = damp(anim.fxAngry, expr === 'ANGRY_GRR' ? 1 : 0, 11, dt);
      anim.fxSleep = damp(anim.fxSleep, expr === 'SLEEPY_BLINK' || expr === 'YAWN' ? 1 : 0, 8, dt);
      anim.fxSweat = damp(anim.fxSweat, expr === 'SAD_POUT' ? 1 : 0, 8, dt);

      const isPakdhe = av.trait === 'HUMAN_PAKDHE_JAWA';

      // Studio Ambient Head Halo
      if (bgMode === 'STUDIO') {
        ctx.save();
        ctx.beginPath();
        ctx.arc(
          cx + anim.headX * 0.4,
          cy + anim.headY * 0.4,
          (118 + (speaking ? level * 14 + Math.sin(t * 14) * 3 : Math.sin(t * 2) * 2)) * s,
          0,
          Math.PI * 2
        );
        ctx.strokeStyle = speaking ? `${av.accentColor}99` : `${av.accentColor}38`;
        ctx.lineWidth = (speaking ? 3 : 1.6) * s;
        ctx.stroke();
        ctx.restore();
      }

      // === HEAD TRANSFORM (100% HEAD-ONLY, NO BODY) ===
      ctx.save();
      ctx.translate(cx + anim.headX, cy + anim.headY);
      ctx.rotate(anim.headRot);
      ctx.scale(anim.squashX, anim.squashY);

      const lineInk = '#2B1B14';

      // Behind-head trait accessories (mondolan, pony, afro, hijab drape, bunny/cat/horns)
      if (isPakdhe) {
        // Blangkon rear mondolan bun peeking subtly on head rotation
        const mondolanX = -Math.sin(anim.headRot) * 24 * s + 52 * s;
        ctx.fillStyle = '#4A2813';
        ctx.strokeStyle = lineInk;
        ctx.lineWidth = 2.6 * s;
        ctx.beginPath();
        ctx.ellipse(mondolanX, -48 * s, 19 * s, 21 * s, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (av.trait === 'HUMAN_HIJAB') {
        ctx.fillStyle = av.hairColor;
        ctx.strokeStyle = lineInk;
        ctx.lineWidth = 2.6 * s;
        ctx.beginPath();
        ctx.ellipse(0, 2 * s, 88 * s, 90 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (av.trait === 'HUMAN_CURLY_AFRO') {
        ctx.fillStyle = av.hairColor;
        ctx.strokeStyle = lineInk;
        ctx.lineWidth = 2.4 * s;
        for (const [ax, ay, r] of [
          [-56, -44, 34],
          [56, -44, 34],
          [0, -68, 42],
          [-66, -4, 28],
          [66, -4, 28],
        ]) {
          ctx.beginPath();
          ctx.arc(ax * s, ay * s, r * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (av.trait === 'BUNNY') {
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(side * 34 * s, -72 * s);
          ctx.rotate(side * (0.16 + Math.sin(t * 2.5 + side) * 0.05));
          ctx.fillStyle = av.skinBase;
          ctx.strokeStyle = lineInk;
          ctx.lineWidth = 2.5 * s;
          ctx.beginPath();
          ctx.ellipse(0, -28 * s, 16 * s, 42 * s, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = av.hairColor;
          ctx.beginPath();
          ctx.ellipse(0, -26 * s, 8 * s, 28 * s, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (av.trait === 'CAT_EARS' || av.trait === 'FOX' || av.trait === 'SHIBA_DOG') {
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(side * 46 * s, -54 * s);
          ctx.rotate(side * 0.35);
          ctx.fillStyle = av.skinBase;
          ctx.strokeStyle = lineInk;
          ctx.lineWidth = 2.5 * s;
          ctx.beginPath();
          ctx.moveTo(-20 * s, 10 * s);
          ctx.lineTo(0, -34 * s);
          ctx.lineTo(20 * s, 10 * s);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = av.hairColor;
          ctx.beginPath();
          ctx.moveTo(-10 * s, 6 * s);
          ctx.lineTo(0, -20 * s);
          ctx.lineTo(10 * s, 6 * s);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // Ears (Human & character sides)
      if (av.trait !== 'HUMAN_HIJAB' && av.trait !== 'ROBOT' && av.trait !== 'CRT_TV') {
        for (const side of [-1, 1]) {
          ctx.fillStyle = av.skinShadow;
          ctx.strokeStyle = lineInk;
          ctx.lineWidth = 2.4 * s;
          ctx.beginPath();
          ctx.ellipse(side * 74 * s, 4 * s, 14 * s, 22 * s, side * -0.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = `${lineInk}88`;
          ctx.lineWidth = 1.8 * s;
          ctx.beginPath();
          ctx.arc(side * 73 * s, 4 * s, 7 * s, side === -1 ? -1.1 : 2.0, side === -1 ? 1.1 : 4.2);
          ctx.stroke();
        }
      }

      // Main 2D Cartoon Head Contour (warm shaded face)
      const faceGrad = ctx.createRadialGradient(-18 * s, -24 * s, 12 * s, 0, 8 * s, 94 * s);
      faceGrad.addColorStop(0, av.skinBase);
      faceGrad.addColorStop(0.76, av.skinBase);
      faceGrad.addColorStop(1, av.skinShadow);
      ctx.fillStyle = faceGrad;
      ctx.strokeStyle = lineInk;
      ctx.lineWidth = 3 * s;

      ctx.beginPath();
      if (av.trait === 'ROBOT' || av.trait === 'CRT_TV') {
        ctx.roundRect(-74 * s, -72 * s, 148 * s, 142 * s, 28 * s);
      } else {
        // Rounded friendly human/cartoon jaw contour
        ctx.moveTo(-72 * s, -18 * s);
        ctx.bezierCurveTo(-74 * s, -68 * s, -44 * s, -84 * s, 0, -84 * s);
        ctx.bezierCurveTo(44 * s, -84 * s, 74 * s, -68 * s, 72 * s, -18 * s);
        ctx.bezierCurveTo(72 * s, 40 * s, 46 * s, 80 * s, 0, 82 * s);
        ctx.bezierCurveTo(-46 * s, 80 * s, -72 * s, 40 * s, -72 * s, -18 * s);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Gentle Pakdhe forehead & smile creases (warm, non-harsh lines)
      if (isPakdhe) {
        ctx.strokeStyle = `${lineInk}40`;
        ctx.lineWidth = 1.8 * s;
        ctx.lineCap = 'round';
        // Subtle smile creases beside cheeks
        const creaseLift = Math.max(0, anim.smileCurve) * 4 * s;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(side * 34 * s, 14 * s - creaseLift * 0.4);
          ctx.quadraticCurveTo(side * 46 * s, 26 * s - creaseLift, side * 39 * s, 40 * s);
          ctx.stroke();
        }
      }

      // Rosy Expressive Cheeks
      for (const side of [-1, 1]) {
        const cheekGrad = ctx.createRadialGradient(
          side * 44 * s,
          17 * s,
          2 * s,
          side * 44 * s,
          17 * s,
          20 * s
        );
        cheekGrad.addColorStop(0, `rgba(244, 63, 94, ${anim.blushAlpha})`);
        cheekGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = cheekGrad;
        ctx.beginPath();
        ctx.ellipse(side * 44 * s, 17 * s, 20 * s, 12 * s, 0, 0, Math.PI * 2);
        ctx.fill();

        if (expr === 'SHY_BLUSH') {
          ctx.strokeStyle = 'rgba(225, 29, 72, 0.72)';
          ctx.lineWidth = 2 * s;
          for (let k = -1; k <= 1; k += 1) {
            ctx.beginPath();
            ctx.moveTo((side * 44 + k * 6 - 3) * s, 21 * s);
            ctx.lineTo((side * 44 + k * 6 + 3) * s, 12 * s);
            ctx.stroke();
          }
        }
      }

      // Eyes (articulated expressive cartoon eyes!)
      const eyeY = -12 * s;
      const eyeSpacing = 29 * s;
      for (const side of [-1, 1]) {
        const ex = side * eyeSpacing;
        const openAmt = side === -1 ? anim.leftEyeOpen : anim.rightEyeOpen;

        if (expr === 'LOVE_HEART' && openAmt > 0.35) {
          ctx.save();
          const pulseScale = 1 + Math.sin(t * 9) * 0.1;
          ctx.translate(ex, eyeY);
          ctx.scale(pulseScale, pulseScale);
          ctx.fillStyle = '#E11D48';
          ctx.strokeStyle = lineInk;
          ctx.lineWidth = 2 * s;
          drawHeart(ctx, 0, 3 * s, 15 * s);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(-4 * s, -4 * s, 3 * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (anim.eyeHappySquint > 0.45 || openAmt < 0.22) {
          // Happy crescent arc (^ ^) or playful wink / blink
          ctx.strokeStyle = lineInk;
          ctx.lineWidth = 3.8 * s;
          ctx.lineCap = 'round';
          ctx.beginPath();
          if (anim.eyeHappySquint > 0.45) {
            // Upward cheerful arc
            ctx.arc(ex, eyeY + 5 * s, 13 * s, Math.PI * 1.15, Math.PI * 1.85);
          } else {
            // Downward gentle closed lid
            ctx.arc(ex, eyeY - 2 * s, 12 * s, Math.PI * 0.15, Math.PI * 0.85);
          }
          ctx.stroke();

          // Cute crow's-feet warmth for Pakdhe when laughing!
          if (isPakdhe && anim.eyeHappySquint > 0.5) {
            ctx.lineWidth = 2 * s;
            ctx.beginPath();
            ctx.moveTo(ex + side * 14 * s, eyeY + 1 * s);
            ctx.lineTo(ex + side * 20 * s, eyeY - 2 * s);
            ctx.moveTo(ex + side * 14 * s, eyeY + 5 * s);
            ctx.lineTo(ex + side * 20 * s, eyeY + 6 * s);
            ctx.stroke();
          }
        } else {
          // Open articulated cartoon eye
          const eyeW = (expr === 'SHOCKED_WOW' ? 16.5 : 14) * s;
          const eyeH = (expr === 'SHOCKED_WOW' ? 18 : 15) * Math.max(0.2, openAmt) * s;

          ctx.save();
          ctx.beginPath();
          ctx.ellipse(ex, eyeY, eyeW, eyeH, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.lineWidth = 2.4 * s;
          ctx.strokeStyle = lineInk;
          ctx.stroke();
          ctx.clip();

          // Iris + Pupil tracking gaze
          const px = ex + anim.gazeX * 5.2 * s;
          const py = eyeY + anim.gazeY * 4.2 * s;
          const irisR = (expr === 'SHOCKED_WOW' ? 6.2 : 8.5) * s;

          ctx.fillStyle = '#291711';
          ctx.beginPath();
          ctx.arc(px, py, irisR, 0, Math.PI * 2);
          ctx.fill();

          if (expr === 'GIFT_EXCITED') {
            ctx.fillStyle = '#FACC15';
            drawStar(ctx, px, py, irisR * 0.85, irisR * 0.36, 4);
            ctx.fill();
          } else {
            ctx.fillStyle = '#0F172A';
            ctx.beginPath();
            ctx.arc(px, py, irisR * 0.54, 0, Math.PI * 2);
            ctx.fill();
          }

          // Catchlights
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(px - 2.8 * s, py - 3 * s, 2.7 * s, 0, Math.PI * 2);
          ctx.arc(px + 2.5 * s, py + 2.3 * s, 1.4 * s, 0, Math.PI * 2);
          ctx.fill();

          // Cool / Sleepy upper eyelid shade
          if (openAmt < 0.85) {
            ctx.fillStyle = av.skinShadow;
            ctx.fillRect(ex - eyeW - 2, eyeY - eyeH - 2, eyeW * 2 + 4, (1 - openAmt) * eyeH * 1.45);
          }
          ctx.restore();
        }

        // Joy tears when laughing hard
        if (anim.fxLaugh > 0.2) {
          ctx.save();
          ctx.globalAlpha = anim.fxLaugh;
          ctx.fillStyle = '#38BDF8';
          ctx.strokeStyle = '#0284C7';
          ctx.lineWidth = 1.4 * s;
          ctx.beginPath();
          ctx.ellipse(ex + side * 17 * s, eyeY + 8 * s, 4.5 * s, 3 * s, side * 0.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // Expressive Eyebrows (extra thick & expressive silver-grey for Pakdhe!)
      for (const side of [-1, 1]) {
        const bx = side * eyeSpacing;
        const asym = side === -1 ? anim.browTilt * 0.24 : -anim.browTilt * 0.24;
        const by =
          eyeY -
          21 * s -
          anim.browLift * 10 * s +
          (side === 1 && anim.browTilt > 0.3 ? -5 * s : 0);

        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(side * (-anim.browTilt * 0.28 + anim.browLift * 0.08) + asym);
        ctx.strokeStyle = isPakdhe ? '#CBD5E1' : av.hairColor;
        ctx.lineWidth = (isPakdhe ? 7.2 : 5.2) * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-14 * s, 2 * s);
        ctx.quadraticCurveTo(0, -5 * s - anim.browLift * 3 * s, 14 * s, 2 * s);
        ctx.stroke();

        // Dark crisp contour on Pakdhe thick brows
        if (isPakdhe) {
          ctx.strokeStyle = lineInk;
          ctx.lineWidth = 1.6 * s;
          ctx.beginPath();
          ctx.moveTo(-15 * s, -1.5 * s);
          ctx.quadraticCurveTo(0, -8.5 * s - anim.browLift * 3 * s, 15 * s, -1.5 * s);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Sculpted Cartoon Nose
      ctx.save();
      ctx.fillStyle = av.skinShadow;
      ctx.strokeStyle = lineInk;
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.arc(0, 7 * s, isPakdhe ? 7.5 * s : 5 * s, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Reading Glasses for Pakdhe, Budi, & Milo (can dip playfully on nose!)
      if (isPakdhe || av.trait === 'HUMAN_TEACHER_GLASS' || av.trait === 'NERD_GLASSES') {
        const gY = eyeY + (isPakdhe ? 4 : 0) * s + anim.glassesDip * 6 * s;
        ctx.save();
        ctx.strokeStyle = isPakdhe ? '#B45309' : '#1E293B';
        ctx.lineWidth = 2.8 * s;

        for (const side of [-1, 1]) {
          const gx = side * eyeSpacing;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
          ctx.beginPath();
          if (isPakdhe) {
            ctx.roundRect(gx - 19 * s, gY - 11 * s, 38 * s, 24 * s, 8 * s);
          } else {
            ctx.arc(gx, gY, 17 * s, 0, Math.PI * 2);
          }
          ctx.fill();
          ctx.stroke();

          // Animated glint on COOL_SMUG
          if (expr === 'COOL_SMUG') {
            const glintX = ((t * 50) % 34) - 17;
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
            ctx.lineWidth = 2.4 * s;
            ctx.beginPath();
            ctx.moveTo(gx + glintX * s - 5 * s, gY - 8 * s);
            ctx.lineTo(gx + glintX * s + 5 * s, gY + 8 * s);
            ctx.stroke();
            ctx.strokeStyle = isPakdhe ? '#B45309' : '#1E293B';
            ctx.lineWidth = 2.8 * s;
          }
        }
        // Nose bridge
        ctx.beginPath();
        ctx.moveTo(-10 * s, gY - 2 * s);
        ctx.quadraticCurveTo(0, gY - 6 * s, 10 * s, gY - 2 * s);
        ctx.stroke();
        ctx.restore();
      }

      // Expressive Cartoon Mouth (with teeth, tongue, & lip-sync)
      const mouthY = 39 * s;
      const mW = 22 * anim.mouthWidth * s;
      const mOpen = Math.max(0.03, anim.mouthOpen) * 20 * s;

      ctx.save();
      if (anim.mouthOpen < 0.11 && Math.abs(anim.smileCurve) > 0.15) {
        // Crisp expressive closed/smiling curve
        ctx.strokeStyle = lineInk;
        ctx.lineWidth = 3.2 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const cornerDy = -anim.smileCurve * 8.5 * s;
        ctx.moveTo(-mW, mouthY + cornerDy);
        ctx.quadraticCurveTo(0, mouthY - cornerDy * 1.15, mW, mouthY + cornerDy);
        ctx.stroke();
      } else {
        // Open articulated cartoon mouth with teeth & tongue
        ctx.beginPath();
        const topDip = anim.smileCurve > 0.35 ? 2 * s : -3 * s;
        ctx.moveTo(-mW, mouthY);
        ctx.quadraticCurveTo(0, mouthY + topDip, mW, mouthY);
        ctx.bezierCurveTo(
          mW * 0.9,
          mouthY + mOpen * 1.35,
          -mW * 0.9,
          mouthY + mOpen * 1.35,
          -mW,
          mouthY
        );
        ctx.closePath();

        ctx.fillStyle = '#5C0B1E';
        ctx.fill();
        ctx.save();
        ctx.clip();

        // Upper teeth
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-mW * 0.85, mouthY - 2 * s, mW * 1.7, 6.2 * s);

        // Pink animated tongue
        ctx.fillStyle = '#FB7185';
        ctx.beginPath();
        ctx.ellipse(0, mouthY + mOpen * 0.92, mW * 0.62, mOpen * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
        ctx.strokeStyle = lineInk;
        ctx.lineWidth = 2.6 * s;
        ctx.stroke();
      }
      ctx.restore();

      // Iconic Expressive Pakdhe Mustache (Kumis Tebal yang Ikut Gerak & Senyum!)
      if (isPakdhe || av.trait === 'HUMAN_BOSS_SUIT' || av.trait === 'HUMAN_TEACHER_GLASS') {
        const mustY = 23 * s - anim.mouthOpen * 3.5 * s;
        const mustScale = isPakdhe ? 1.12 : 0.85;
        const flutter = speaking ? Math.sin(t * 24) * level * 0.14 : 0;
        const curlAngle = anim.mustacheLift * 0.32 + anim.mustacheFlare * 0.15 + flutter;

        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(side * 3 * s, mustY);
          ctx.rotate(side * -curlAngle);
          ctx.scale(side * mustScale, mustScale);

          const mGrad = ctx.createLinearGradient(0, -4 * s, 32 * s, 6 * s);
          mGrad.addColorStop(0, '#E2E8F0');
          mGrad.addColorStop(0.55, '#94A3B8');
          mGrad.addColorStop(1, '#475569');
          ctx.fillStyle = mGrad;
          ctx.strokeStyle = lineInk;
          ctx.lineWidth = 2.1 * s;

          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(10 * s, -10 * s, 26 * s, -5 * s, 33 * s, 4 * s);
          ctx.bezierCurveTo(28 * s, 12 * s, 11 * s, 10 * s, 0, 5 * s);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // Headwear / Hair (Foreground)
      if (isPakdhe) {
        // Authentic Javanese Blangkon (Batik crown + layered front wiron band + gold trim)
        ctx.save();
        ctx.translate(0, -anim.browLift * 1.8 * s);
        const blangkonGrad = ctx.createLinearGradient(-74 * s, -94 * s, 74 * s, -22 * s);
        blangkonGrad.addColorStop(0, '#783F1D');
        blangkonGrad.addColorStop(0.5, '#592D12');
        blangkonGrad.addColorStop(1, '#3D1E0B');

        // Upper blangkon dome
        ctx.fillStyle = blangkonGrad;
        ctx.strokeStyle = lineInk;
        ctx.lineWidth = 2.8 * s;
        ctx.beginPath();
        ctx.moveTo(-75 * s, -31 * s);
        ctx.bezierCurveTo(-78 * s, -84 * s, -42 * s, -102 * s, 0, -102 * s);
        ctx.bezierCurveTo(42 * s, -102 * s, 78 * s, -84 * s, 75 * s, -31 * s);
        ctx.quadraticCurveTo(0, -48 * s, -75 * s, -31 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Stylized Parang Batik diagonal pattern inside dome
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.34)';
        ctx.lineWidth = 2.4 * s;
        for (let bx = -95; bx <= 95; bx += 22) {
          ctx.beginPath();
          ctx.moveTo(bx * s, -106 * s);
          ctx.quadraticCurveTo((bx + 14) * s, -68 * s, (bx + 28) * s, -28 * s);
          ctx.stroke();
        }
        ctx.restore();

        // Front Wiron (V-folded headband)
        ctx.fillStyle = '#4A2511';
        ctx.strokeStyle = lineInk;
        ctx.lineWidth = 2.4 * s;
        ctx.beginPath();
        ctx.moveTo(-77 * s, -24 * s);
        ctx.quadraticCurveTo(0, -54 * s, 77 * s, -24 * s);
        ctx.lineTo(75 * s, -38 * s);
        ctx.quadraticCurveTo(0, -68 * s, -75 * s, -38 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Gold ornamental center pin & pleat lines
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 1.8 * s;
        ctx.beginPath();
        ctx.moveTo(-70 * s, -29 * s);
        ctx.quadraticCurveTo(0, -57 * s, 70 * s, -29 * s);
        ctx.stroke();

        ctx.fillStyle = '#FBBF24';
        ctx.strokeStyle = lineInk;
        ctx.lineWidth = 1.6 * s;
        ctx.beginPath();
        ctx.arc(0, -45 * s, 5.2 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (av.trait === 'HUMAN_HIJAB') {
        ctx.fillStyle = av.hairColor;
        ctx.strokeStyle = lineInk;
        ctx.lineWidth = 2.6 * s;
        ctx.beginPath();
        ctx.moveTo(-74 * s, -10 * s);
        ctx.bezierCurveTo(-76 * s, -74 * s, -36 * s, -90 * s, 0, -90 * s);
        ctx.bezierCurveTo(36 * s, -90 * s, 76 * s, -74 * s, 74 * s, -10 * s);
        ctx.bezierCurveTo(60 * s, -54 * s, 26 * s, -60 * s, 0, -54 * s);
        ctx.bezierCurveTo(-26 * s, -60 * s, -60 * s, -54 * s, -74 * s, -10 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (av.trait !== 'ROBOT' && av.trait !== 'CRT_TV') {
        // General Hair Cap / Bangs for other 2D avatars
        ctx.fillStyle = av.hairColor;
        ctx.strokeStyle = lineInk;
        ctx.lineWidth = 2.4 * s;
        ctx.beginPath();
        ctx.moveTo(-73 * s, -24 * s);
        ctx.bezierCurveTo(-70 * s, -78 * s, -30 * s, -92 * s, 0, -92 * s);
        ctx.bezierCurveTo(30 * s, -92 * s, 70 * s, -78 * s, 73 * s, -24 * s);
        ctx.quadraticCurveTo(36 * s, -54 * s, 0, -46 * s);
        ctx.quadraticCurveTo(-36 * s, -54 * s, -73 * s, -24 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // === 2D COMIC EXPRESSION EFFECTS AROUND HEAD ===
      if (anim.fxLove > 0.05) {
        ctx.save();
        ctx.globalAlpha = anim.fxLove;
        for (let i = 0; i < 3; i += 1) {
          const lift = ((t * 1.1 + i * 0.35) % 1) * 34 * s;
          const hx = (-76 + i * 76 + Math.sin(t * 3 + i) * 6) * s;
          const hy = (-50 - lift) * s;
          ctx.fillStyle = '#FB7185';
          ctx.strokeStyle = '#9F1239';
          ctx.lineWidth = 1.6 * s;
          drawHeart(ctx, hx, hy, 11 * s);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      if (anim.fxStar > 0.05) {
        ctx.save();
        ctx.globalAlpha = anim.fxStar;
        for (let i = 0; i < 4; i += 1) {
          const ang = (i * Math.PI) / 2 + t * 1.4;
          const sx = Math.cos(ang) * 98 * s;
          const sy = Math.sin(ang) * 74 * s - 14 * s;
          const r = (9 + Math.sin(t * 7 + i) * 2.5) * s;
          ctx.fillStyle = '#FACC15';
          ctx.strokeStyle = '#B45309';
          ctx.lineWidth = 1.6 * s;
          drawStar(ctx, sx, sy, r, r * 0.42, 4);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      if (anim.fxShock > 0.05) {
        ctx.save();
        ctx.globalAlpha = anim.fxShock;
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 3 * s;
        ctx.lineCap = 'round';
        for (const side of [-1, 1]) {
          for (let j = -1; j <= 1; j += 1) {
            const a = (side === 1 ? 0 : Math.PI) + j * 0.32 - 0.25 * side;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * 86 * s, -48 * s + Math.sin(a) * 38 * s);
            ctx.lineTo(Math.cos(a) * 108 * s, -48 * s + Math.sin(a) * 52 * s);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      if (anim.fxQuestion > 0.05) {
        ctx.save();
        ctx.globalAlpha = anim.fxQuestion;
        ctx.translate(82 * s, -68 * s + Math.sin(t * 5) * 4 * s);
        ctx.rotate(0.18);
        ctx.font = `900 ${Math.round(38 * s)}px system-ui, sans-serif`;
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = lineInk;
        ctx.lineWidth = 3 * s;
        ctx.strokeText('?', 0, 0);
        ctx.fillText('?', 0, 0);
        ctx.restore();
      }

      if (anim.fxThink > 0.05) {
        ctx.save();
        ctx.globalAlpha = anim.fxThink;
        ctx.fillStyle = '#FEF08A';
        ctx.strokeStyle = lineInk;
        ctx.lineWidth = 2 * s;
        for (let i = 0; i < 3; i += 1) {
          const r = (4 + i * 2.5) * s;
          ctx.beginPath();
          ctx.arc((64 + i * 11) * s, (-52 - i * 12 + Math.sin(t * 4 + i) * 2) * s, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      if (anim.fxAngry > 0.05) {
        ctx.save();
        ctx.globalAlpha = anim.fxAngry;
        ctx.translate(64 * s, -52 * s);
        const pulseS = 1 + Math.sin(t * 14) * 0.12;
        ctx.scale(pulseS, pulseS);
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 3.2 * s;
        ctx.lineCap = 'round';
        for (let k = 0; k < 4; k += 1) {
          ctx.save();
          ctx.rotate((k * Math.PI) / 2);
          ctx.beginPath();
          ctx.moveTo(4 * s, 4 * s);
          ctx.quadraticCurveTo(9 * s, 2 * s, 11 * s, 10 * s);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }

      if (anim.fxSleep > 0.05) {
        ctx.save();
        ctx.globalAlpha = anim.fxSleep;
        ctx.font = `800 ${Math.round(22 * s)}px system-ui, sans-serif`;
        ctx.fillStyle = '#93C5FD';
        ctx.strokeStyle = lineInk;
        ctx.lineWidth = 2 * s;
        for (let i = 0; i < 3; i += 1) {
          const phase = (t * 0.65 + i * 0.33) % 1;
          const zx = (64 + phase * 22) * s;
          const zy = (-42 - phase * 42) * s;
          ctx.globalAlpha = anim.fxSleep * (1 - phase);
          ctx.strokeText('Z', zx, zy);
          ctx.fillText('Z', zx, zy);
        }
        ctx.restore();
      }

      if (anim.fxSweat > 0.05) {
        ctx.save();
        ctx.globalAlpha = anim.fxSweat;
        const dy = ((t * 18) % 16) * s;
        ctx.fillStyle = '#38BDF8';
        ctx.strokeStyle = '#0369A1';
        ctx.lineWidth = 1.8 * s;
        ctx.beginPath();
        ctx.moveTo(-64 * s, -36 * s + dy);
        ctx.quadraticCurveTo(-56 * s, -22 * s + dy, -64 * s, -18 * s + dy);
        ctx.quadraticCurveTo(-72 * s, -22 * s + dy, -64 * s, -36 * s + dy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore(); // end head transform
      rafId = requestAnimationFrame(draw);
    };

    const handlePointerMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerRef.current.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerRef.current.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    const handlePointerLeave = () => {
      pointerRef.current.x = 0;
      pointerRef.current.y = 0;
    };

    canvas.addEventListener('mousemove', handlePointerMove);
    canvas.addEventListener('mouseleave', handlePointerLeave);
    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      canvas.removeEventListener('mousemove', handlePointerMove);
      canvas.removeEventListener('mouseleave', handlePointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={`block w-full h-full ${className}`}
      aria-label={`Animasi 2D ekspresif kepala ${avatar.displayName}`}
    />
  );
};
