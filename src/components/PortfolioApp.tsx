import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Map, X } from 'lucide-react';
import { WORLD_DESTINATIONS, type DestinationId, type WorldDestination } from '../data/portfolioData';
import SnowWorld, { type HudTelemetry, type SnowWorldMode, type WorldController } from './SnowWorld';
import IntroScene from './IntroScene';
import PortfolioHUD from './PortfolioHUD';
import MiniMap from './MiniMap';
import SettingsPanel from './panels/SettingsPanel';
import ConventionalPortfolio from './ConventionalPortfolio';
import CaseStudyViewer from './CaseStudyViewer';
import GarageView from './GarageView';
import HowToPlayModal from './HowToPlayModal';
import PauseModal from './PauseModal';
import InteriorMode from './InteriorMode';
import { AudioManager } from '../audio/AudioManager';
import type { GraphicsQuality } from '../world/SnowParticles';
import type { AtmospherePreset } from '../world/Environment';
import type { CameraDistancePreset } from '../world/FollowCamera';
import type { VehicleInputState } from '../world/VehiclePhysics';
import type { VehicleFinishId } from '../world/CyberPickupModel';
import type { WalkableInteriorId } from '../world/InteriorScene';
import {
  clearSavedExpedition,
  loadSavedExpedition,
  saveExpeditionProgress,
  type SavedExpeditionState,
} from '../utils/saveProgress';

const AboutPanel = lazy(() => import('./panels/AboutPanel'));
const SkillsPanel = lazy(() => import('./panels/SkillsPanel'));
const ExperiencePanel = lazy(() => import('./panels/ExperiencePanel'));
const ProjectsPanel = lazy(() => import('./panels/ProjectsPanel'));
const CredentialsPanel = lazy(() => import('./panels/CredentialsPanel'));
const ContactPanel = lazy(() => import('./panels/ContactPanel'));
const HobbiesLodgePanel = lazy(() => import('./panels/HobbiesLodgePanel'));
const CaseStudyPavilionPanel = lazy(() => import('./panels/CaseStudyPavilionPanel'));

type AppMode = SnowWorldMode | 'panel';

function parseCaseStudyRoute(pathname: string): { isCaseStudyRoute: boolean; slug: string | null } {
  const clean = pathname.replace(/\/+$/, '');
  if (clean === '/case-studies') {
    return { isCaseStudyRoute: true, slug: null };
  }
  if (clean.startsWith('/case-studies/')) {
    const slug = decodeURIComponent(clean.slice('/case-studies/'.length));
    return { isCaseStudyRoute: true, slug: slug || null };
  }
  return { isCaseStudyRoute: false, slug: null };
}

export default function PortfolioApp() {
  const initialAutostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const prefersReduced = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const [savedProgress, setSavedProgress] = useState<SavedExpeditionState | null>(() =>
    loadSavedExpedition()
  );
  const [routePath, setRoutePath] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [mode, setMode] = useState<AppMode>(initialAutostart ? 'playing' : 'intro');
  const [garageReturnMode, setGarageReturnMode] = useState<'intro' | 'playing' | 'paused'>('intro');
  const [webglAvailable, setWebglAvailable] = useState(true);
  const [activeDestId, setActiveDestId] = useState<DestinationId | null>(null);
  const [activeInteriorId, setActiveInteriorId] = useState<WalkableInteriorId | null>(null);
  const [visitedIds, setVisitedIds] = useState<Set<DestinationId>>(() => new Set());
  const [discoveryToast, setDiscoveryToast] = useState<WorldDestination | null>(null);

  const [mapOpen, setMapOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [quality, setQuality] = useState<GraphicsQuality>('medium');
  const [atmosphere, setAtmosphere] = useState<AtmospherePreset>(
    () => savedProgress?.atmosphere ?? 'moonlit'
  );
  const [vehicleFinish, setVehicleFinish] = useState<VehicleFinishId>(
    () => savedProgress?.vehicleFinish ?? 'stainless'
  );
  const [cameraDistance, setCameraDistance] = useState<CameraDistancePreset>('standard');
  const [headlightsOn, setHeadlightsOn] = useState(true);
  const [snowEnabled, setSnowEnabled] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(prefersReduced);

  const [telemetry, setTelemetry] = useState<HudTelemetry>({
    x: 0,
    z: 42,
    heading: 0,
    speedKmh: 0,
    boostEnergy: 1,
    gear: 'P',
    surface: 'snow',
    isBoosting: false,
    isBraking: false,
    nearest: WORLD_DESTINATIONS[0],
    distance: 35,
    activeTrigger: null,
    canEnterInterior: false,
  });

  const controllerRef = useRef<WorldController | null>(null);
  const audioManager = useMemo(() => new AudioManager(), []);
  const hasStartedExpeditionRef = useRef(initialAutostart);

  useEffect(() => {
    return () => {
      audioManager.dispose();
    };
  }, [audioManager]);

  // Auto-clear discovery toast after 4 seconds
  useEffect(() => {
    if (!discoveryToast) return;
    const timer = window.setTimeout(() => setDiscoveryToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [discoveryToast]);

  // Listen to browser navigation for standalone /case-studies routes
  useEffect(() => {
    const onPopState = () => {
      setRoutePath(window.location.pathname);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateToPath = useCallback((nextPath: string) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoutePath(nextPath);
  }, []);

  const caseStudyRoute = parseCaseStudyRoute(routePath);

  const persistSnapshot = useCallback(
    (overrideVisited?: ReadonlySet<DestinationId>) => {
      if (!hasStartedExpeditionRef.current) return;
      const pose = controllerRef.current?.getPose() ?? {
        x: telemetry.x,
        z: telemetry.z,
        heading: telemetry.heading,
      };
      const visitedList = Array.from(overrideVisited ?? visitedIds);
      saveExpeditionProgress({
        x: pose.x,
        z: pose.z,
        heading: pose.heading,
        visitedIds: visitedList,
        atmosphere,
        vehicleFinish,
      });
      setSavedProgress(loadSavedExpedition());
    },
    [atmosphere, telemetry.heading, telemetry.x, telemetry.z, vehicleFinish, visitedIds]
  );

  // Periodic background progress save while playing
  useEffect(() => {
    if (mode !== 'playing') return;
    const id = window.setInterval(() => {
      persistSnapshot();
    }, 2500);
    return () => window.clearInterval(id);
  }, [mode, persistSnapshot]);

  // Save immediately when customizing vehicle or atmosphere after starting
  useEffect(() => {
    if (hasStartedExpeditionRef.current) {
      persistSnapshot();
    }
  }, [atmosphere, vehicleFinish, persistSnapshot]);

  // Sync document.body.dataset.state & body scroll lock
  useEffect(() => {
    if (caseStudyRoute.isCaseStudyRoute) {
      document.body.dataset.state = 'case-study';
      document.body.classList.remove('world-locked');
      return;
    }

    const stateLabel =
      mode === 'intro'
        ? 'title'
        : mode === 'paused'
          ? 'paused'
          : mode === 'garage'
            ? 'garage'
            : mode === 'interior'
              ? 'interior'
              : mode === 'portfolio'
                ? 'portfolio'
                : 'playing';
    document.body.dataset.state = stateLabel;
    if (mode === 'portfolio') {
      document.body.classList.remove('world-locked');
    } else {
      document.body.classList.add('world-locked');
    }
  }, [caseStudyRoute.isCaseStudyRoute, mode]);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      audioManager.setEnabled(next);
      return next;
    });
  }, [audioManager]);

  const markVisited = useCallback(
    (id: DestinationId) => {
      setVisitedIds((prev) => {
        if (prev.has(id)) return prev;
        const next = new Set(prev);
        next.add(id);
        const dest = WORLD_DESTINATIONS.find((d) => d.id === id) || null;
        if (dest) setDiscoveryToast(dest);
        persistSnapshot(next);
        return next;
      });
    },
    [persistSnapshot]
  );

  const handleNewExpedition = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    hasStartedExpeditionRef.current = true;
    clearSavedExpedition();
    setSavedProgress(null);
    setVisitedIds(new Set());
    setDiscoveryToast(null);
    controllerRef.current?.resetVehicle();
    setMode(webglAvailable ? 'playing' : 'portfolio');
  }, [webglAvailable]);

  const handleContinueExpedition = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    hasStartedExpeditionRef.current = true;
    const saved = loadSavedExpedition();
    if (saved) {
      setVisitedIds(new Set(saved.visitedIds));
      setAtmosphere(saved.atmosphere);
      setVehicleFinish(saved.vehicleFinish);
      controllerRef.current?.setPose(saved.x, saved.z, saved.heading);
    }
    setMode(webglAvailable ? 'playing' : 'portfolio');
  }, [webglAvailable]);

  const handleOpenGarage = useCallback(
    (returnTo: 'intro' | 'playing' | 'paused') => {
      setMapOpen(false);
      setSettingsOpen(false);
      setHowToPlayOpen(false);
      setGarageReturnMode(returnTo);
      setMode('garage');
    },
    []
  );

  const handleViewPortfolio = useCallback(() => {
    setMapOpen(false);
    setSettingsOpen(false);
    setHowToPlayOpen(false);
    setActiveDestId(null);
    setActiveInteriorId(null);
    setMode('portfolio');
  }, []);

  const openDestinationPanel = useCallback(
    (id: DestinationId) => {
      hasStartedExpeditionRef.current = true;
      setMapOpen(false);
      setSettingsOpen(false);
      setHowToPlayOpen(false);
      setActiveDestId(id);
      markVisited(id);
      setMode('panel');
      audioManager.playArriveChime();
    },
    [audioManager, markVisited]
  );

  const handleInteract = useCallback(
    (dest: WorldDestination) => {
      openDestinationPanel(dest.id);
    },
    [openDestinationPanel]
  );

  const handleEnterInterior = useCallback(
    (dest: WorldDestination) => {
      if (dest.id !== 'hobbies' && dest.id !== 'case-studies') return;
      hasStartedExpeditionRef.current = true;
      setMapOpen(false);
      setSettingsOpen(false);
      setHowToPlayOpen(false);
      setActiveDestId(null);
      markVisited(dest.id);
      setActiveInteriorId(dest.id);
      setMode('interior');
      audioManager.playArriveChime();
    },
    [audioManager, markVisited]
  );

  const handleClosePanel = useCallback(() => {
    setActiveDestId(null);
    setMode('playing');
  }, []);

  const handleTogglePause = useCallback(() => {
    if (howToPlayOpen) {
      setHowToPlayOpen(false);
      return;
    }
    if (mapOpen) {
      setMapOpen(false);
      return;
    }
    if (settingsOpen) {
      setSettingsOpen(false);
      return;
    }
    setMode((prev) => {
      if (prev === 'playing') {
        persistSnapshot();
        return 'paused';
      }
      if (prev === 'paused') return 'playing';
      return prev;
    });
  }, [howToPlayOpen, mapOpen, persistSnapshot, settingsOpen]);

  // Global shortcuts for Map [M], Settings/Panel/Modals [Esc]
  useEffect(() => {
    if (caseStudyRoute.isCaseStudyRoute || mode === 'interior') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.code === 'Escape') {
        if (howToPlayOpen) {
          e.preventDefault();
          setHowToPlayOpen(false);
        } else if (mapOpen) {
          e.preventDefault();
          setMapOpen(false);
        } else if (settingsOpen) {
          e.preventDefault();
          setSettingsOpen(false);
        } else if (mode === 'panel') {
          e.preventDefault();
          handleClosePanel();
        } else if (mode === 'garage') {
          e.preventDefault();
          setMode(garageReturnMode);
        }
      } else if (e.code === 'KeyM' && !e.repeat && mode === 'playing' && !settingsOpen && !howToPlayOpen) {
        e.preventDefault();
        setMapOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    caseStudyRoute.isCaseStudyRoute,
    garageReturnMode,
    handleClosePanel,
    howToPlayOpen,
    mapOpen,
    mode,
    settingsOpen,
  ]);

  const handleDriveTo = useCallback((id: DestinationId) => {
    hasStartedExpeditionRef.current = true;
    setMapOpen(false);
    setSettingsOpen(false);
    setHowToPlayOpen(false);
    setActiveDestId(null);
    setMode('playing');
    controllerRef.current?.focusDestination(id);
  }, []);

  const handleOpenFromMap = useCallback(
    (id: DestinationId) => {
      controllerRef.current?.focusDestination(id);
      openDestinationPanel(id);
    },
    [openDestinationPanel]
  );

  const handleTouchInput = useCallback((key: keyof VehicleInputState, pressed: boolean) => {
    controllerRef.current?.setTouchInput(key, pressed);
  }, []);

  const handleWebGLUnavailable = useCallback(() => {
    setWebglAvailable(false);
    setMode('portfolio');
  }, []);

  // Standalone Case Study Index / HTML Viewer Route
  if (caseStudyRoute.isCaseStudyRoute) {
    return (
      <CaseStudyViewer
        slug={caseStudyRoute.slug}
        onBackToWorld={() => {
          navigateToPath('/');
          setMode(webglAvailable ? 'playing' : 'portfolio');
        }}
        onNavigateIndex={() => navigateToPath('/case-studies')}
        onSelectStudy={(slug) => navigateToPath(`/case-studies/${slug}`)}
      />
    );
  }

  const activeDestination = activeDestId
    ? WORLD_DESTINATIONS.find((d) => d.id === activeDestId) || null
    : null;

  const activeIndex = activeDestination
    ? WORLD_DESTINATIONS.findIndex((d) => d.id === activeDestination.id)
    : -1;
  const prevDest =
    activeIndex >= 0
      ? WORLD_DESTINATIONS[(activeIndex - 1 + WORLD_DESTINATIONS.length) % WORLD_DESTINATIONS.length]
      : null;
  const nextDest =
    activeIndex >= 0 ? WORLD_DESTINATIONS[(activeIndex + 1) % WORLD_DESTINATIONS.length] : null;

  const renderPanelContent = (id: DestinationId) => {
    switch (id) {
      case 'identity':
        return <AboutPanel />;
      case 'skills':
        return <SkillsPanel />;
      case 'experience':
        return <ExperiencePanel />;
      case 'projects':
        return <ProjectsPanel onVisitHobbies={() => handleOpenFromMap('hobbies')} />;
      case 'credentials':
        return <CredentialsPanel />;
      case 'contact':
        return <ContactPanel />;
      case 'hobbies': {
        const dest = WORLD_DESTINATIONS.find((d) => d.id === 'hobbies');
        return (
          <HobbiesLodgePanel
            onWalkInside={dest ? () => handleEnterInterior(dest) : undefined}
          />
        );
      }
      case 'case-studies': {
        const dest = WORLD_DESTINATIONS.find((d) => d.id === 'case-studies');
        return (
          <CaseStudyPavilionPanel
            onOpenCaseStudy={(slug) => navigateToPath(`/case-studies/${slug}`)}
            onOpenCaseStudyIndex={() => navigateToPath('/case-studies')}
            onWalkInside={dest ? () => handleEnterInterior(dest) : undefined}
          />
        );
      }
    }
  };

  if (mode === 'portfolio') {
    return (
      <ConventionalPortfolio
        webglAvailable={webglAvailable}
        onEnterWorld={() => {
          hasStartedExpeditionRef.current = true;
          setMode('playing');
        }}
        onOpenCaseStudy={(slug) => navigateToPath(`/case-studies/${slug}`)}
        onOpenCaseStudyIndex={() => navigateToPath('/case-studies')}
      />
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#08090A]">
      {/* Isolated 3D Snow World Viewport (paused automatically during Garage / Interior / Portfolio) */}
      {webglAvailable && (
        <SnowWorld
          mode={mode === 'panel' ? 'paused' : mode}
          activeDestinationId={activeDestId}
          visitedIds={visitedIds}
          quality={quality}
          atmosphere={atmosphere}
          cameraDistance={cameraDistance}
          vehicleFinish={vehicleFinish}
          headlightsOn={headlightsOn}
          snowEnabled={snowEnabled}
          reducedMotion={reducedMotion}
          audioManager={audioManager}
          controllerRef={controllerRef}
          onTelemetry={setTelemetry}
          onInteract={handleInteract}
          onEnterInterior={handleEnterInterior}
          onTogglePause={handleTogglePause}
          onWebGLUnavailable={handleWebGLUnavailable}
        />
      )}

      {/* Title / Intro Overlay */}
      {mode === 'intro' && (
        <IntroScene
          savedProgress={savedProgress}
          modalOpen={settingsOpen || howToPlayOpen}
          onNewExpedition={handleNewExpedition}
          onContinue={handleContinueExpedition}
          onOpenGarage={() => handleOpenGarage('intro')}
          onViewPortfolio={handleViewPortfolio}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenHowToPlay={() => setHowToPlayOpen(true)}
        />
      )}

      {/* Minimal Driving HUD */}
      {mode === 'playing' && !mapOpen && !settingsOpen && !howToPlayOpen && (
        <PortfolioHUD
          telemetry={telemetry}
          visitedIds={visitedIds}
          soundEnabled={soundEnabled}
          discoveryToast={discoveryToast}
          onToggleSound={handleToggleSound}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenMap={() => setMapOpen(true)}
          onPause={() => {
            persistSnapshot();
            setMode('paused');
          }}
          onInteract={handleInteract}
          onEnterInterior={handleEnterInterior}
          onTouchInput={handleTouchInput}
        />
      )}

      {/* Vehicle Inspection Garage */}
      {mode === 'garage' && (
        <GarageView
          finish={vehicleFinish}
          onFinishChange={setVehicleFinish}
          headlightsOn={headlightsOn}
          onToggleHeadlights={() => setHeadlightsOn((v) => !v)}
          onBack={() => setMode(garageReturnMode)}
          onDriveNow={() => {
            hasStartedExpeditionRef.current = true;
            setMode(webglAvailable ? 'playing' : 'portfolio');
          }}
        />
      )}

      {/* Walkable 3D Interior Mode */}
      {mode === 'interior' && activeInteriorId && (
        <InteriorMode
          interiorId={activeInteriorId}
          audioManager={audioManager}
          onExitToWorld={() => {
            setActiveInteriorId(null);
            setMode('playing');
          }}
          onOpenCaseStudy={(slug) => navigateToPath(`/case-studies/${slug}`)}
          onOpenCaseStudyIndex={() => navigateToPath('/case-studies')}
        />
      )}

      {/* Destination Glassmorphism Panel */}
      {mode === 'panel' && activeDestination && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-black/68"
          role="dialog"
          aria-modal="true"
          aria-labelledby="destination-panel-title"
        >
          <div className="surface-glass w-full max-w-5xl max-h-[90vh] rounded-2xl flex flex-col overflow-hidden">
            {/* Panel Header */}
            <div className="px-6 sm:px-8 py-5 border-b border-[#F4F1EA]/10 flex items-center justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-[0.16em] text-[#2F5BEA] font-semibold">
                  {activeDestination.sectionLabel} · {activeDestination.subtitle}
                </p>
                <h2
                  id="destination-panel-title"
                  className="font-display text-2xl sm:text-3xl text-[#F4F1EA] truncate mt-0.5"
                >
                  {activeDestination.name}
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setMapOpen(true)}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#141821] hover:bg-[#1E2431] border border-[#F4F1EA]/15 text-xs font-medium text-[#F4F1EA] transition-colors"
                >
                  <Map className="w-3.5 h-3.5 text-[#2F5BEA]" />
                  <span>All Destinations</span>
                </button>
                <button
                  type="button"
                  onClick={handleClosePanel}
                  aria-label="Return to Driving"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2F5BEA] hover:bg-[#3A68F7] text-xs font-medium text-[#F4F1EA] transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Drive</span>
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="px-6 sm:px-8 py-6 overflow-y-auto flex-1">
              <Suspense
                fallback={
                  <div className="py-12 text-center text-sm text-[#8B8F96]">
                    Loading destination exhibition...
                  </div>
                }
              >
                {renderPanelContent(activeDestination.id)}
              </Suspense>
            </div>

            {/* Panel Footer Navigation */}
            <div className="px-6 sm:px-8 py-4 border-t border-[#F4F1EA]/10 flex items-center justify-between gap-4 bg-[#08090A]/80 shrink-0">
              {prevDest && (
                <button
                  type="button"
                  onClick={() => handleOpenFromMap(prevDest.id)}
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#8B8F96] hover:text-[#F4F1EA] transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>
                    {prevDest.order} {prevDest.name}
                  </span>
                </button>
              )}

              {nextDest && (
                <button
                  type="button"
                  onClick={() => handleOpenFromMap(nextDest.id)}
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#F4F1EA] hover:text-[#2F5BEA] transition-colors ml-auto"
                >
                  <span>
                    {nextDest.order} {nextDest.name}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Expanded World Map & Exploration Logbook */}
      <MiniMap
        vehicleX={telemetry.x}
        vehicleZ={telemetry.z}
        heading={telemetry.heading}
        visitedIds={visitedIds}
        nearestId={telemetry.nearest.id}
        expanded={mapOpen}
        onToggleExpand={() => setMapOpen(false)}
        onDriveTo={handleDriveTo}
        onOpenSection={handleOpenFromMap}
      />

      {/* Settings Dialog */}
      {settingsOpen && (
        <SettingsPanel
          quality={quality}
          onQualityChange={setQuality}
          atmosphere={atmosphere}
          onAtmosphereChange={setAtmosphere}
          cameraDistance={cameraDistance}
          onCameraDistanceChange={setCameraDistance}
          vehicleFinish={vehicleFinish}
          onVehicleFinishChange={setVehicleFinish}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          headlightsOn={headlightsOn}
          onToggleHeadlights={() => setHeadlightsOn((v) => !v)}
          snowEnabled={snowEnabled}
          onToggleSnow={() => setSnowEnabled((v) => !v)}
          reducedMotion={reducedMotion}
          onToggleReducedMotion={() => setReducedMotion((v) => !v)}
          onOpenGarage={() => handleOpenGarage(mode === 'paused' ? 'paused' : mode === 'intro' ? 'intro' : 'playing')}
          onResetVehicle={() => controllerRef.current?.resetVehicle()}
          onSwitchToPortfolio={handleViewPortfolio}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* How To Play / Controls Modal */}
      {howToPlayOpen && <HowToPlayModal onClose={() => setHowToPlayOpen(false)} />}

      {/* Pause Menu Modal */}
      {mode === 'paused' && !settingsOpen && !howToPlayOpen && !mapOpen && (
        <PauseModal
          visitedCount={visitedIds.size}
          onResume={() => setMode('playing')}
          onRestart={() => {
            clearSavedExpedition();
            setSavedProgress(null);
            setVisitedIds(new Set());
            controllerRef.current?.resetVehicle();
            setMode('playing');
          }}
          onOpenGarage={() => handleOpenGarage('paused')}
          onOpenMap={() => {
            setMode('playing');
            setMapOpen(true);
          }}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenHowToPlay={() => setHowToPlayOpen(true)}
          onViewPortfolio={handleViewPortfolio}
          onReturnToTitle={() => {
            persistSnapshot();
            setMode('intro');
          }}
        />
      )}
    </div>
  );
}
