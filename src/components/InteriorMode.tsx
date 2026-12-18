import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Compass,
  DoorOpen,
  Hand,
  X,
} from 'lucide-react';
import {
  applyInteriorLook,
  createInitialInteriorState,
  findNearestInteractable,
  stepInteriorWalk,
  type InteriorInputState,
  type InteriorInteractable,
  type InteriorStationKind,
} from '../world/InteriorController';
import { buildInteriorScene, type WalkableInteriorId } from '../world/InteriorScene';
import type { AudioManager } from '../audio/AudioManager';

const HobbiesLodgePanel = lazy(() => import('./panels/HobbiesLodgePanel'));
const CaseStudyPavilionPanel = lazy(() => import('./panels/CaseStudyPavilionPanel'));
const ProjectsPanel = lazy(() => import('./panels/ProjectsPanel'));

interface InteriorModeProps {
  interiorId: WalkableInteriorId;
  audioManager: AudioManager;
  onExitToWorld: () => void;
  onOpenCaseStudy: (slug: string) => void;
  onOpenCaseStudyIndex: () => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export default function InteriorMode({
  interiorId,
  audioManager,
  onExitToWorld,
  onOpenCaseStudy,
  onOpenCaseStudyIndex,
}: InteriorModeProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<InteriorInputState>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
  });
  const lookArrowsRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const activeStationRef = useRef<InteriorInteractable | null>(null);
  const openModalRef = useRef<InteriorStationKind | null>(null);

  const [nearestStation, setNearestStation] = useState<InteriorInteractable | null>(null);
  const [activeModal, setActiveModal] = useState<InteriorStationKind | null>(null);
  const [pointerLocked, setPointerLocked] = useState(false);

  openModalRef.current = activeModal;

  useEffect(() => {
    audioManager.setAmbienceMode(interiorId === 'hobbies' ? 'cabin' : 'studio');
    return () => {
      audioManager.setAmbienceMode('outdoor');
    };
  }, [audioManager, interiorId]);

  const triggerStationAction = useCallback(
    (station: InteriorInteractable | null) => {
      if (!station) return;
      audioManager.playUiTone();
      if (station.kind === 'exit') {
        if (document.pointerLockElement) {
          document.exitPointerLock?.();
        }
        onExitToWorld();
        return;
      }
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
      setActiveModal(station.kind);
    },
    [audioManager, onExitToWorld]
  );

  // Main Interior Three.js Engine
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(interiorId === 'hobbies' ? 0x101826 : 0x0b111c);

    const camera = new THREE.PerspectiveCamera(68, width / height, 0.1, 60);
    camera.rotation.order = 'YXZ';

    const built = buildInteriorScene(interiorId);
    scene.add(built.roomGroup);

    let walkState = createInitialInteriorState(built.spawn.x, built.spawn.z, built.spawn.yaw);

    // Drag-to-look & optional pointer lock
    let dragging = false;
    let lastPointerX = 0;
    let lastPointerY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (openModalRef.current) return;
      dragging = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (openModalRef.current) return;
      if (document.pointerLockElement === renderer.domElement) {
        walkState = applyInteriorLook(
          walkState,
          -e.movementX * 0.0024,
          -e.movementY * 0.0022
        );
      } else if (dragging) {
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        walkState = applyInteriorLook(walkState, -dx * 0.0036, -dy * 0.003);
      }
    };

    const onPointerUp = () => {
      dragging = false;
    };

    const onPointerLockChange = () => {
      setPointerLocked(document.pointerLockElement === renderer.domElement);
    };

    const canvas = renderer.domElement;
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    document.addEventListener('pointerlockchange', onPointerLockChange);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let lastHudSync = 0;
    let prevNearestId: string | null = null;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      elapsed += dt;

      if (!openModalRef.current) {
        const turnRate = (lookArrowsRef.current.left ? 1 : 0) - (lookArrowsRef.current.right ? 1 : 0);
        if (turnRate !== 0) {
          walkState = applyInteriorLook(walkState, turnRate * 1.9 * dt, 0);
        }
        walkState = stepInteriorWalk(
          walkState,
          inputRef.current,
          dt,
          built.bounds,
          built.obstacles
        );
        if (walkState.movedStep) {
          audioManager.playFootstep();
        }
      }

      camera.position.set(walkState.x, walkState.y, walkState.z);
      camera.rotation.set(walkState.pitch, walkState.yaw, 0, 'YXZ');

      const found = findNearestInteractable(walkState, built.interactables);
      activeStationRef.current = found;
      built.update(elapsed, found?.id ?? null);

      if (now - lastHudSync > 80 || (found?.id ?? null) !== prevNearestId) {
        lastHudSync = now;
        prevNearestId = found?.id ?? null;
        setNearestStation(found);
      }

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      if (document.pointerLockElement === canvas) {
        document.exitPointerLock?.();
      }
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('resize', onResize);
      built.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [audioManager, interiorId]);

  // Keyboard controls for walking, [E] interact, and [Esc] exit
  useEffect(() => {
    const setKey = (code: string, pressed: boolean) => {
      switch (code) {
        case 'KeyW':
        case 'ArrowUp':
          inputRef.current.forward = pressed;
          break;
        case 'KeyS':
        case 'ArrowDown':
          inputRef.current.backward = pressed;
          break;
        case 'KeyA':
          inputRef.current.left = pressed;
          break;
        case 'KeyD':
          inputRef.current.right = pressed;
          break;
        case 'ArrowLeft':
          lookArrowsRef.current.left = pressed;
          break;
        case 'ArrowRight':
          lookArrowsRef.current.right = pressed;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          inputRef.current.sprint = pressed;
          break;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        if (openModalRef.current) {
          setActiveModal(null);
        } else {
          onExitToWorld();
        }
        return;
      }

      if (openModalRef.current) return;

      if (e.code === 'KeyE' && !e.repeat) {
        e.preventDefault();
        triggerStationAction(activeStationRef.current);
        return;
      }

      setKey(e.code, true);
    };

    const onKeyUp = (e: KeyboardEvent) => setKey(e.code, false);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [onExitToWorld, triggerStationAction]);

  const setTouchMove = (key: keyof InteriorInputState, pressed: boolean) => {
    inputRef.current[key] = pressed;
  };

  const title =
    interiorId === 'hobbies'
      ? '07 Hobbies & Creative Lodge · Interior'
      : '08 Case Study Pavilion · Interior';

  return (
    <div className="fixed inset-0 z-40 bg-[#08090A] select-none overflow-hidden">
      {/* 3D Walkable Room Canvas */}
      <div
        ref={mountRef}
        className="absolute inset-0 cursor-grab active:cursor-grabbing"
        onDoubleClick={() => {
          const canvas = mountRef.current?.querySelector('canvas');
          canvas?.requestPointerLock?.();
        }}
      />

      {/* Top Interior HUD Bar (zero backdrop-blur) */}
      <div className="relative z-10 pointer-events-none px-4 sm:px-6 pt-4 flex items-start justify-between gap-3">
        <div className="pointer-events-auto rounded-xl bg-[#08090A]/88 border border-[#F4F1EA]/15 px-4 py-2.5 max-w-md">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#2F5BEA] font-semibold inline-flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" />
            <span>Walkable Interior Mode</span>
          </p>
          <h2 className="font-display text-lg sm:text-xl text-[#F4F1EA] leading-tight mt-0.5">
            {title}
          </h2>
          <p className="hidden sm:block text-[11px] text-[#8B8F96] mt-0.5">
            WASD Move · Drag or ←/→ Look · Shift Sprint · {pointerLocked ? 'Esc Release Look' : 'Double-click Mouse Look'}
          </p>
        </div>

        <button
          type="button"
          onClick={onExitToWorld}
          className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2F5BEA] hover:bg-[#3A68F7] text-[#F4F1EA] text-xs sm:text-sm font-semibold shadow-lg transition-colors shrink-0"
        >
          <DoorOpen className="w-4 h-4" />
          <span>Return to Cyber Pickup</span>
        </button>
      </div>

      {/* Center Reticle */}
      {!activeModal && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center"
        >
          <span
            className={`w-2.5 h-2.5 rounded-full border transition-transform ${
              nearestStation
                ? 'scale-125 bg-[#2F5BEA]/85 border-[#F4F1EA]'
                : 'bg-[#F4F1EA]/40 border-[#08090A]/60'
            }`}
          />
        </div>
      )}

      {/* Bottom Interactive Prompt + Mobile Movement Controls */}
      {!activeModal && (
        <div className="fixed inset-x-0 bottom-0 z-10 pointer-events-none px-4 sm:px-6 pb-5 flex items-end justify-between gap-4">
          {/* Mobile Walk Controls (<md) */}
          <div className="pointer-events-auto md:hidden grid grid-cols-3 gap-1.5 w-32">
            <div />
            <button
              type="button"
              aria-label="Walk Forward"
              onPointerDown={() => setTouchMove('forward', true)}
              onPointerUp={() => setTouchMove('forward', false)}
              onPointerLeave={() => setTouchMove('forward', false)}
              className="h-10 rounded-lg bg-[#08090A]/88 border border-[#F4F1EA]/18 flex items-center justify-center text-[#F4F1EA]"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <div />
            <button
              type="button"
              aria-label="Strafe Left"
              onPointerDown={() => setTouchMove('left', true)}
              onPointerUp={() => setTouchMove('left', false)}
              onPointerLeave={() => setTouchMove('left', false)}
              className="h-10 rounded-lg bg-[#08090A]/88 border border-[#F4F1EA]/18 flex items-center justify-center text-[#F4F1EA]"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Walk Backward"
              onPointerDown={() => setTouchMove('backward', true)}
              onPointerUp={() => setTouchMove('backward', false)}
              onPointerLeave={() => setTouchMove('backward', false)}
              className="h-10 rounded-lg bg-[#08090A]/88 border border-[#F4F1EA]/18 flex items-center justify-center text-[#F4F1EA]"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Strafe Right"
              onPointerDown={() => setTouchMove('right', true)}
              onPointerUp={() => setTouchMove('right', false)}
              onPointerLeave={() => setTouchMove('right', false)}
              className="h-10 rounded-lg bg-[#08090A]/88 border border-[#F4F1EA]/18 flex items-center justify-center text-[#F4F1EA]"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="mx-auto pointer-events-auto">
            {nearestStation ? (
              <button
                type="button"
                onClick={() => triggerStationAction(nearestStation)}
                className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#08090A]/92 hover:bg-[#141821] border border-[#2F5BEA]/80 text-[#F4F1EA] shadow-xl transition-colors"
              >
                <span className="px-2 py-0.5 rounded bg-[#2F5BEA] font-mono-num text-xs font-bold">
                  E
                </span>
                <div className="text-left">
                  <span className="block text-[11px] text-[#8B8F96] leading-none">
                    {nearestStation.label}
                  </span>
                  <span className="block text-sm font-medium mt-0.5">
                    {nearestStation.actionText}
                  </span>
                </div>
                <Hand className="w-4 h-4 text-[#2F5BEA]" />
              </button>
            ) : (
              <div className="rounded-xl bg-[#08090A]/85 border border-[#F4F1EA]/12 px-4 py-2 text-xs text-[#8B8F96]">
                Walk up to an illuminated station or the exit doorway to interact [E]
              </div>
            )}
          </div>

          <div className="hidden md:block w-32" />
        </div>
      )}

      {/* Station Overlay Modal when inspecting inside */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75"
          role="dialog"
          aria-modal="true"
        >
          <div className="surface-glass w-full max-w-5xl max-h-[88vh] rounded-2xl flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-[#F4F1EA]/10 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#2F5BEA] font-semibold">
                  Interior Station Exhibit
                </p>
                <h3 className="font-display text-2xl text-[#F4F1EA]">
                  {activeModal === 'music'
                    ? 'EchoCrafted Music Studio'
                    : activeModal === 'writings'
                      ? 'Writings of WazirV Library'
                      : activeModal === 'story'
                        ? 'Story Writing Corner'
                        : activeModal === 'projects'
                          ? 'Featured Systems & Projects'
                          : 'Case Study Exhibition Archive'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2F5BEA] hover:bg-[#3A68F7] text-xs font-medium text-[#F4F1EA] transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                <span>Back Inside</span>
              </button>
            </div>

            <div className="px-6 py-6 overflow-y-auto flex-1">
              <Suspense
                fallback={
                  <div className="py-12 text-center text-sm text-[#8B8F96]">
                    Loading station exhibit...
                  </div>
                }
              >
                {(activeModal === 'writings' ||
                  activeModal === 'music' ||
                  activeModal === 'story') && (
                  <HobbiesLodgePanel
                    initialCorner={
                      activeModal === 'music'
                        ? 'music'
                        : activeModal === 'story'
                          ? 'story-writing'
                          : 'writings'
                    }
                  />
                )}
                {activeModal === 'case-studies' && (
                  <CaseStudyPavilionPanel
                    onOpenCaseStudy={onOpenCaseStudy}
                    onOpenCaseStudyIndex={onOpenCaseStudyIndex}
                  />
                )}
                {activeModal === 'projects' && <ProjectsPanel />}
              </Suspense>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
