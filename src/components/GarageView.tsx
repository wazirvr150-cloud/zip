import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ArrowLeft, Compass, Lightbulb, RotateCcw } from 'lucide-react';
import {
  applyCyberFinish,
  bindCyberGLBHandles,
  buildCyberPickupAssembly,
  createCyberPBRTextures,
  loadPreferredVehicleGLB,
  VEHICLE_FINISHES,
  type CyberPickupHandles,
  type VehicleFinishId,
} from '../world/CyberPickupModel';

type GaragePresetId = 'threeQuarter' | 'front' | 'side' | 'rear' | 'cabin';

const CAMERA_PRESETS: Record<
  GaragePresetId,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  threeQuarter: { label: 'Reset 3/4', pos: [4.6, 2.25, -4.75], target: [0, 0.95, 0] },
  front: { label: 'Front', pos: [0, 1.45, -5.6], target: [0, 0.95, -0.4] },
  side: { label: 'Side', pos: [-5.8, 1.55, 0.1], target: [0, 0.95, 0] },
  rear: { label: 'Rear', pos: [0.4, 1.75, 5.5], target: [0, 1.0, 0.3] },
  cabin: { label: 'Cabin', pos: [-2.15, 1.78, -1.65], target: [-0.2, 1.18, -0.35] },
};

interface GarageViewProps {
  finish: VehicleFinishId;
  onFinishChange: (finish: VehicleFinishId) => void;
  headlightsOn: boolean;
  onToggleHeadlights: () => void;
  onBack: () => void;
  onDriveNow: () => void;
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

export default function GarageView({
  finish,
  onFinishChange,
  headlightsOn,
  onToggleHeadlights,
  onBack,
  onDriveNow,
}: GarageViewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activePreset, setActivePreset] = useState<GaragePresetId>('threeQuarter');
  const finishRef = useRef(finish);
  const headlightsRef = useRef(headlightsOn);
  finishRef.current = finish;
  headlightsRef.current = headlightsOn;

  const presetGoalRef = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    active: boolean;
  }>({
    pos: new THREE.Vector3(...CAMERA_PRESETS.threeQuarter.pos),
    target: new THREE.Vector3(...CAMERA_PRESETS.threeQuarter.target),
    active: false,
  });

  const handlesRef = useRef<CyberPickupHandles | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (handlesRef.current) {
      applyCyberFinish(handlesRef.current.bodyMaterial, finish);
      requestRenderRef.current?.();
    }
  }, [finish]);

  useEffect(() => {
    requestRenderRef.current?.();
  }, [headlightsOn]);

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

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0e14);
    scene.fog = new THREE.FogExp2(0x0b0e14, 0.032);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const studioEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = studioEnv;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      44,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      120
    );
    camera.position.set(...CAMERA_PRESETS.threeQuarter.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.threeQuarter.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.6;
    controls.maxDistance = 11.5;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minPolarAngle = 0.14;
    controls.update();

    const onControlsStart = () => {
      presetGoalRef.current.active = false;
    };
    controls.addEventListener('start', onControlsStart);

    // Architectural Dark Showroom Floor + Subtle Cobalt Turntable Ring
    const floorGeom = new THREE.CircleGeometry(28, 64);
    floorGeom.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x10141c,
      roughness: 0.46,
      metalness: 0.25,
    });
    const floor = new THREE.Mesh(floorGeom, floorMat);
    floor.receiveShadow = true;
    scene.add(floor);

    const plinthGeom = new THREE.CylinderGeometry(3.45, 3.6, 0.08, 64);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x171c26,
      roughness: 0.34,
      metalness: 0.65,
    });
    const plinth = new THREE.Mesh(plinthGeom, plinthMat);
    plinth.position.y = 0.04;
    plinth.receiveShadow = true;
    scene.add(plinth);

    const ringGeom = new THREE.RingGeometry(3.42, 3.47, 72);
    ringGeom.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x2f5bea,
      transparent: true,
      opacity: 0.72,
    });
    const ring = new THREE.Mesh(ringGeom, ringMat);
    ring.position.y = 0.084;
    scene.add(ring);

    // Overhead Studio Softbox & Accent Lighting
    const hemi = new THREE.HemisphereLight(0xd7e4f8, 0x141820, 0.65);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff6ea, 2.2);
    keyLight.position.set(5, 8, 4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0004;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x4b77ff, 1.15);
    rimLight.position.set(-6, 4.5, -5);
    scene.add(rimLight);

    const overheadStrip = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.06, 5.4),
      new THREE.MeshBasicMaterial({ color: 0xf4f1ea })
    );
    overheadStrip.position.set(0, 4.6, 0);
    scene.add(overheadStrip);

    // Ground Contact Shadow & Headlight Projection inside Garage
    const vehicleStage = new THREE.Group();
    vehicleStage.position.y = 0.08;
    scene.add(vehicleStage);

    const pbrMaps = createCyberPBRTextures(renderer.capabilities.getMaxAnisotropy());
    let handles = buildCyberPickupAssembly({
      isSoftwareGl,
      finish: finishRef.current,
      pbrMaps,
    });
    handlesRef.current = handles;
    vehicleStage.add(handles.root);

    const beamSpot = new THREE.SpotLight(0xf6f2e8, 28, 22, Math.PI / 4.2, 0.55, 1.4);
    beamSpot.position.set(0, 0.98, -2.22);
    beamSpot.target.position.set(0, 0.1, -11);
    vehicleStage.add(beamSpot, beamSpot.target);

    let disposed = false;
    const abortController = new AbortController();
    void loadPreferredVehicleGLB(abortController.signal).then((result) => {
      if (disposed || !result) return;
      const glbHandles = bindCyberGLBHandles(result.scene, {
        isSoftwareGl,
        finish: finishRef.current,
        pbrMaps,
        sourceLabel: result.sourceLabel,
        targetLengthMeters: result.targetLengthMeters,
      });
      vehicleStage.remove(handles.root);
      handles.dispose();
      handles = glbHandles;
      handlesRef.current = glbHandles;
      vehicleStage.add(handles.root);
      requestRender();
    });

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let lastTime = performance.now();
    let needsRender = true;

    const requestRender = () => {
      needsRender = true;
    };
    requestRenderRef.current = requestRender;

    const onControlsChange = () => {
      needsRender = true;
    };
    controls.addEventListener('change', onControlsChange);

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 70);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const curOffset = new THREE.Vector3();
    const goalOffset = new THREE.Vector3();
    const curSph = new THREE.Spherical();
    const goalSph = new THREE.Spherical();

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.05);
      lastTime = now;

      if (presetGoalRef.current.active) {
        const k = isSoftwareGl ? 0.55 : 1 - Math.exp(-9.5 * dt);
        controls.target.lerp(presetGoalRef.current.target, k);

        curOffset.copy(camera.position).sub(controls.target);
        goalOffset.copy(presetGoalRef.current.pos).sub(presetGoalRef.current.target);
        curSph.setFromVector3(curOffset);
        goalSph.setFromVector3(goalOffset);

        let dTheta = goalSph.theta - curSph.theta;
        while (dTheta > Math.PI) dTheta -= Math.PI * 2;
        while (dTheta < -Math.PI) dTheta += Math.PI * 2;

        curSph.radius += (goalSph.radius - curSph.radius) * k;
        curSph.phi += (goalSph.phi - curSph.phi) * k;
        curSph.theta += dTheta * k;

        curOffset.setFromSpherical(curSph);
        camera.position.copy(controls.target).add(curOffset);

        if (
          camera.position.distanceTo(presetGoalRef.current.pos) < 0.04 &&
          controls.target.distanceTo(presetGoalRef.current.target) < 0.02
        ) {
          camera.position.copy(presetGoalRef.current.pos);
          controls.target.copy(presetGoalRef.current.target);
          presetGoalRef.current.active = false;
        }
        needsRender = true;
      }

      controls.update();

      const hlOn = headlightsRef.current;
      beamSpot.visible = hlOn;
      handles.headlightMat.emissiveIntensity = hlOn ? 2.8 : 0.35;
      handles.tailMat.emissiveIntensity = hlOn ? 1.55 : 0.55;

      if (!isSoftwareGl || needsRender) {
        renderer.render(scene, camera);
        needsRender = false;
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) {
      frameId = window.setTimeout(tick, 16);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      abortController.abort();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('change', onControlsChange);
      controls.dispose();
      handles.dispose();
      pbrMaps.dispose();
      floorGeom.dispose();
      floorMat.dispose();
      plinthGeom.dispose();
      plinthMat.dispose();
      ringGeom.dispose();
      ringMat.dispose();
      studioEnv.dispose();
      overheadStrip.geometry.dispose();
      (overheadStrip.material as THREE.Material).dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      handlesRef.current = null;
      requestRenderRef.current = null;
    };
  }, []);

  const handleSelectPreset = (id: GaragePresetId) => {
    setActivePreset(id);
    const p = CAMERA_PRESETS[id];
    presetGoalRef.current.pos.set(...p.pos);
    presetGoalRef.current.target.set(...p.target);
    presetGoalRef.current.active = true;
    requestRenderRef.current?.();
  };

  const currentFinish = VEHICLE_FINISHES[finish];

  return (
    <div className="fixed inset-0 z-30 bg-[#0B0E14] overflow-hidden" data-testid="garage-view">
      <div ref={mountRef} className="w-full h-full" />

      {/* Top Showroom Header */}
      <div className="pointer-events-none fixed inset-x-0 top-0 p-4 sm:p-6 flex items-start justify-between gap-4">
        <div className="pointer-events-auto flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#0D1016]/90 hover:bg-[#171C26] border border-[#F4F1EA]/16 text-xs sm:text-sm font-medium text-[#F4F1EA] transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-[#2F5BEA]" />
            <span>Back</span>
          </button>

          <div className="hidden sm:block rounded-xl bg-[#0D1016]/86 border border-[#F4F1EA]/12 px-4 py-2">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#2F5BEA] font-semibold">
              Vehicle Garage
            </p>
            <h1 className="font-display text-lg text-[#F4F1EA] leading-tight">
              Cyber Pickup — {currentFinish.label}
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={onDriveNow}
          className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2F5BEA] hover:bg-[#3A68F7] text-xs sm:text-sm font-semibold text-[#F4F1EA] shadow-lg transition-colors"
        >
          <Compass className="w-4 h-4" />
          <span>Drive Vehicle</span>
        </button>
      </div>

      {/* Bottom Showroom Controls: Camera Presets + Exterior Finish + Headlights */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 p-4 sm:p-6 flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        {/* Camera Presets */}
        <div className="pointer-events-auto rounded-2xl bg-[#0D1016]/90 border border-[#F4F1EA]/14 p-3 flex flex-wrap items-center gap-1.5">
          {(Object.keys(CAMERA_PRESETS) as GaragePresetId[]).map((id) => {
            const p = CAMERA_PRESETS[id];
            const active = activePreset === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectPreset(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#2F5BEA] text-[#F4F1EA]'
                    : 'bg-[#141821] hover:bg-[#1E2431] text-[#8B8F96] hover:text-[#F4F1EA]'
                }`}
              >
                {id === 'threeQuarter' && <RotateCcw className="w-3.5 h-3.5" />}
                <span>{p.label}</span>
              </button>
            );
          })}

          <div className="h-5 w-px bg-[#F4F1EA]/12 mx-1 hidden sm:block" />

          <button
            type="button"
            onClick={onToggleHeadlights}
            aria-pressed={headlightsOn}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
              headlightsOn
                ? 'bg-[#F4F1EA]/12 border-[#F4F1EA]/30 text-[#F4F1EA]'
                : 'bg-[#141821] border-[#F4F1EA]/10 text-[#8B8F96]'
            }`}
          >
            <Lightbulb className={`w-3.5 h-3.5 ${headlightsOn ? 'text-[#F4E4C1]' : ''}`} />
            <span>Lights {headlightsOn ? 'On' : 'Off'}</span>
          </button>
        </div>

        {/* Exterior Exoskeleton Finish Selector */}
        <div className="pointer-events-auto rounded-2xl bg-[#0D1016]/90 border border-[#F4F1EA]/14 p-3 flex flex-wrap items-center gap-2">
          <span className="text-[11px] uppercase tracking-wider text-[#8B8F96] px-1">
            Finish
          </span>
          {(Object.keys(VEHICLE_FINISHES) as VehicleFinishId[]).map((fid) => {
            const preset = VEHICLE_FINISHES[fid];
            const selected = finish === fid;
            return (
              <button
                key={fid}
                type="button"
                onClick={() => onFinishChange(fid)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  selected
                    ? 'bg-[#1A2130] border-[#2F5BEA] text-[#F4F1EA]'
                    : 'bg-[#12161F] border-[#F4F1EA]/10 text-[#8B8F96] hover:text-[#F4F1EA]'
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full border border-white/30 shrink-0"
                  style={{ backgroundColor: preset.swatchCss }}
                />
                <span>{preset.label}</span>
              </button>
            );
          })}
          <span className="hidden xl:inline text-[11px] text-[#8B8F96] pl-2">
            Drag to orbit · Scroll to zoom
          </span>
        </div>
      </div>
    </div>
  );
}
