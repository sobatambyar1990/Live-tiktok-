import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildProcedural3DHead, type HeadRig } from '../three/threeHeadBuilder';
import {
  createInitialExpressionState,
  updateHeadRigExpression,
} from '../three/threeHeadExpressions';
import type {
  AvatarBehaviorId,
  AvatarGesturePulse,
  SpokenWordPulse,
  StageBackdropMode,
  VirtualAvatarConfig,
} from '../types/bridge';

interface ThreeVirtualHeadCanvasProps {
  avatar: VirtualAvatarConfig;
  isSpeaking: boolean;
  isSynthesizing: boolean;
  wordPulse: SpokenWordPulse;
  behavior: AvatarBehaviorId;
  gesturePulse: AvatarGesturePulse;
  audioLevel?: number;
  backdropMode?: StageBackdropMode;
  onWebglFallback?: () => void;
  className?: string;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const ThreeVirtualHeadCanvas: React.FC<ThreeVirtualHeadCanvasProps> = ({
  avatar,
  isSpeaking,
  isSynthesizing,
  wordPulse,
  behavior,
  gesturePulse,
  audioLevel = 0,
  backdropMode = 'STUDIO',
  onWebglFallback,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rigRef = useRef<HeadRig | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
  const haloRingRef = useRef<THREE.Mesh | null>(null);
  const haloMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const livePropsRef = useRef({
    avatar,
    isSpeaking,
    isSynthesizing,
    wordPulse,
    behavior,
    gesturePulse,
    audioLevel,
    backdropMode,
  });

  livePropsRef.current = {
    avatar,
    isSpeaking,
    isSynthesizing,
    wordPulse,
    behavior,
    gesturePulse,
    audioLevel,
    backdropMode,
  };

  // Initialize Three.js WebGLRenderer, Scene, RoomEnvironment, Lighting, Controls once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      onWebglFallback?.();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    const rect = container.getBoundingClientRect();
    const initW = Math.max(1, Math.round(rect.width || 480));
    const initH = Math.max(1, Math.round(rect.height || 300));
    renderer.setSize(initW, initH);

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Mandatory RoomEnvironment PBR reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.1, 40);
    camera.position.set(0, 0.08, 3.45);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.minDistance = 2.35;
    controls.maxDistance = 4.9;
    controls.minPolarAngle = Math.PI * 0.3;
    controls.maxPolarAngle = Math.PI * 0.7;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0.04, 0);

    const handleDblClick = () => {
      camera.position.set(0, 0.08, 3.45);
      controls.target.set(0, 0.04, 0);
      controls.update();
    };
    renderer.domElement.addEventListener('dblclick', handleDblClick);

    const handlePointerMove = (e: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const ny = -(((e.clientY - r.top) / r.height) * 2 - 1);
      pointerRef.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerRef.current.y = THREE.MathUtils.clamp(ny, -1, 1);
    };
    const handlePointerLeave = () => {
      pointerRef.current.x = 0;
      pointerRef.current.y = 0;
    };
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);

    // 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5eb, 1.85);
    keyLight.position.set(2.8, 3.4, 3.8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 14;
      keyLight.shadow.camera.left = -2;
      keyLight.shadow.camera.right = 2;
      keyLight.shadow.camera.top = 2;
      keyLight.shadow.camera.bottom = -2;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xbae6fd, 0.72);
    fillLight.position.set(-3.2, 1.2, 2.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(livePropsRef.current.avatar.accentColor, 1.25);
    rimLight.position.set(-1.5, 2.2, -3.2);
    scene.add(rimLight);
    rimLightRef.current = rimLight;

    // Subtle Architectural Studio Halo Ring behind the head (hidden in Chroma Key modes)
    const haloGeo = new THREE.TorusGeometry(1.38, 0.016, 10, 64);
    const haloMat = new THREE.MeshBasicMaterial({
      color: livePropsRef.current.avatar.accentColor,
      transparent: true,
      opacity: 0.28,
    });
    const haloRing = new THREE.Mesh(haloGeo, haloMat);
    haloRing.position.set(0, 0.05, -0.75);
    scene.add(haloRing);
    haloRingRef.current = haloRing;
    haloMatRef.current = haloMat;

    // Build initial 3D head
    const initialRig = buildProcedural3DHead(livePropsRef.current.avatar);
    scene.add(initialRig.root);
    rigRef.current = initialRig;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const resizeObserver = new ResizeObserver(() => {
      const r = container.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        camera.aspect = r.width / r.height;
        camera.updateProjectionMatrix();
        renderer.setSize(r.width, r.height);
      }
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    const exprState = createInitialExpressionState();
    let frameId = 0;
    let disposed = false;
    let lastGestureSeq = livePropsRef.current.gesturePulse.sequence;
    let gestureTriggeredAt = -10000;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext | null;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;

      const dt = clock.getDelta();
      const elapsed = clock.elapsedTime;
      const nowMs = performance.now();

      const {
        avatar: av,
        isSpeaking: speaking,
        isSynthesizing: synth,
        wordPulse: pulse,
        behavior: beh,
        gesturePulse: gp,
        audioLevel: level,
        backdropMode: bgMode,
      } = livePropsRef.current;

      if (gp.sequence !== lastGestureSeq) {
        lastGestureSeq = gp.sequence;
        gestureTriggeredAt = nowMs;
      }

      const gestureAgeSec = (nowMs - gestureTriggeredAt) / 1000;
      const activeBehavior: AvatarBehaviorId =
        gestureAgeSec >= 0 && gestureAgeSec < 3.6 ? gp.behavior : beh;

      if (haloRingRef.current && haloMatRef.current) {
        haloRingRef.current.visible = bgMode === 'STUDIO';
        if (bgMode === 'STUDIO') {
          const haloPulse =
            1 + (speaking ? Math.sin(elapsed * 14) * 0.03 + level * 0.08 : Math.sin(elapsed * 2) * 0.012);
          haloRingRef.current.scale.setScalar(haloPulse);
          haloMatRef.current.opacity = speaking ? 0.55 : 0.24;
        }
      }

      if (rigRef.current) {
        updateHeadRigExpression(
          rigRef.current,
          exprState,
          av.trait,
          activeBehavior,
          elapsed,
          dt,
          speaking,
          synth,
          pulse,
          level,
          pointerRef.current.x,
          pointerRef.current.y
        );
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('dblclick', handleDblClick);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      controls.dispose();
      if (rigRef.current) {
        scene.remove(rigRef.current.root);
        rigRef.current.dispose();
        rigRef.current = null;
      }
      haloGeo.dispose();
      haloMat.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
    };
  }, [onWebglFallback]);

  // Swap 3D Head model dynamically when selected avatar changes without recreating WebGL context
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (rigRef.current) {
      scene.remove(rigRef.current.root);
      rigRef.current.dispose();
    }

    const nextRig = buildProcedural3DHead(avatar);
    scene.add(nextRig.root);
    rigRef.current = nextRig;

    if (rimLightRef.current) {
      rimLightRef.current.color.set(avatar.accentColor);
    }
    if (haloMatRef.current) {
      haloMatRef.current.color.set(avatar.accentColor);
    }
  }, [avatar]);

  const bgClass =
    backdropMode === 'GREEN_SCREEN'
      ? 'bg-[#00FF00]'
      : backdropMode === 'BLUE_SCREEN'
      ? 'bg-[#0000FF]'
      : 'bg-[radial-gradient(circle_at_50%_42%,#16243f_0%,#0b1222_58%,#050811_100%)]';

  return (
    <div
      ref={mountRef}
      className={`relative w-full h-full select-none cursor-grab active:cursor-grabbing ${bgClass} ${className}`}
      aria-label={`Model kepala 3D ${avatar.displayName}`}
      title="Seret untuk memutar sudut kepala 3D · Klik dua kali untuk reset sudut"
    />
  );
};
