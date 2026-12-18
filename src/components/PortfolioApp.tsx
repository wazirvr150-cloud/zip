import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Compass, LayoutGrid, Map, Play, RotateCcw, X } from 'lucide-react';
import { WORLD_DESTINATIONS, type DestinationId, type WorldDestination } from '../data/portfolioData';
import SnowWorld, { type HudTelemetry, type WorldController } from './SnowWorld';
import IntroScene from './IntroScene';
import PortfolioHUD from './PortfolioHUD';
import MiniMap from './MiniMap';
import SettingsPanel from './panels/SettingsPanel';
import ConventionalPortfolio from './ConventionalPortfolio';
import CaseStudyViewer from './CaseStudyViewer';
import { AudioManager } from '../audio/AudioManager';
import type { GraphicsQuality } from '../world/SnowParticles';
import type { AtmospherePreset } from '../world/Environment';
import type { CameraDistancePreset } from '../world/FollowCamera';
import type { VehicleInputState } from '../world/VehiclePhysics';

const AboutPanel = lazy(() => import('./panels/AboutPanel'));
const SkillsPanel = lazy(() => import('./panels/SkillsPanel'));
const ExperiencePanel = lazy(() => import('./panels/ExperiencePanel'));
const ProjectsPanel = lazy(() => import('./panels/ProjectsPanel'));
const CredentialsPanel = lazy(() => import('./panels/CredentialsPanel'));
const ContactPanel = lazy(() => import('./panels/ContactPanel'));
const HobbiesLodgePanel = lazy(() => import('./panels/HobbiesLodgePanel'));
const CaseStudyPavilionPanel = lazy(() => import('./panels/CaseStudyPavilionPanel'));

type AppMode = 'intro' | 'playing' | 'paused' | 'panel' | 'portfolio';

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

  const [routePath, setRoutePath] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [mode, setMode] = useState<AppMode>(initialAutostart ? 'playing' : 'intro');
  const [webglAvailable, setWebglAvailable] = useState(true);
  const [activeDestId, setActiveDestId] = useState<DestinationId | null>(null);
  const [visitedIds, setVisitedIds] = useState<Set<DestinationId>>(() => new Set());

  const [mapOpen, setMapOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [quality, setQuality] = useState<GraphicsQuality>('medium');
  const [atmosphere, setAtmosphere] = useState<AtmospherePreset>('moonlit');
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
    nearest: WORLD_DESTINATIONS[0],
    distance: 35,
    activeTrigger: null,
  });

  const controllerRef = useRef<WorldController | null>(null);
  const audioManager = useMemo(() => new AudioManager(), []);

  useEffect(() => {
    return () => {
      audioManager.dispose();
    };
  }, [audioManager]);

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

  const handleEnterWorld = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setMode(webglAvailable ? 'playing' : 'portfolio');
  }, [webglAvailable]);

  const handleViewPortfolio = useCallback(() => {
    setMapOpen(false);
    setSettingsOpen(false);
    setActiveDestId(null);
    setMode('portfolio');
  }, []);

  const openDestinationPanel = useCallback(
    (id: DestinationId) => {
      setMapOpen(false);
      setSettingsOpen(false);
      setActiveDestId(id);
      setVisitedIds((prev) => {
        if (prev.has(id)) return prev;
        const next = new Set(prev);
        next.add(id);
        return next;
      });
      setMode('panel');
      audioManager.playArriveChime();
    },
    [audioManager]
  );

  const handleInteract = useCallback(
    (dest: WorldDestination) => {
      openDestinationPanel(dest.id);
    },
    [openDestinationPanel]
  );

  const handleClosePanel = useCallback(() => {
    setActiveDestId(null);
    setMode('playing');
  }, []);

  const handleTogglePause = useCallback(() => {
    if (mapOpen) {
      setMapOpen(false);
      return;
    }
    if (settingsOpen) {
      setSettingsOpen(false);
      return;
    }
    setMode((prev) => (prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : prev));
  }, [mapOpen, settingsOpen]);

  // Global shortcuts for Map [M], Settings/Panel [Esc]
  useEffect(() => {
    if (caseStudyRoute.isCaseStudyRoute) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.code === 'Escape') {
        if (mapOpen) {
          e.preventDefault();
          setMapOpen(false);
        } else if (settingsOpen) {
          e.preventDefault();
          setSettingsOpen(false);
        } else if (mode === 'panel') {
          e.preventDefault();
          handleClosePanel();
        }
      } else if (e.code === 'KeyM' && !e.repeat && mode === 'playing') {
        e.preventDefault();
        setMapOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [caseStudyRoute.isCaseStudyRoute, handleClosePanel, mapOpen, mode, settingsOpen]);

  const handleDriveTo = useCallback((id: DestinationId) => {
    setMapOpen(false);
    setSettingsOpen(false);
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
      case 'hobbies':
        return <HobbiesLodgePanel />;
      case 'case-studies':
        return (
          <CaseStudyPavilionPanel
            onOpenCaseStudy={(slug) => navigateToPath(`/case-studies/${slug}`)}
            onOpenCaseStudyIndex={() => navigateToPath('/case-studies')}
          />
        );
    }
  };

  if (mode === 'portfolio') {
    return (
      <ConventionalPortfolio
        webglAvailable={webglAvailable}
        onEnterWorld={() => setMode('playing')}
        onOpenCaseStudy={(slug) => navigateToPath(`/case-studies/${slug}`)}
        onOpenCaseStudyIndex={() => navigateToPath('/case-studies')}
      />
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#08090A]">
      {/* Isolated 3D Snow World Viewport */}
      {webglAvailable && (
        <SnowWorld
          mode={mode}
          activeDestinationId={activeDestId}
          visitedIds={visitedIds}
          quality={quality}
          atmosphere={atmosphere}
          cameraDistance={cameraDistance}
          headlightsOn={headlightsOn}
          snowEnabled={snowEnabled}
          reducedMotion={reducedMotion}
          audioManager={audioManager}
          controllerRef={controllerRef}
          onTelemetry={setTelemetry}
          onInteract={handleInteract}
          onTogglePause={handleTogglePause}
          onWebGLUnavailable={handleWebGLUnavailable}
        />
      )}

      {/* Title / Intro Overlay */}
      {mode === 'intro' && (
        <IntroScene
          onEnterWorld={handleEnterWorld}
          onViewPortfolio={handleViewPortfolio}
        />
      )}

      {/* Minimal Driving HUD */}
      {mode === 'playing' && !mapOpen && !settingsOpen && (
        <PortfolioHUD
          telemetry={telemetry}
          visitedIds={visitedIds}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenMap={() => setMapOpen(true)}
          onPause={() => setMode('paused')}
          onInteract={handleInteract}
          onTouchInput={handleTouchInput}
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

      {/* Expanded World Map & Quick Travel */}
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
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          headlightsOn={headlightsOn}
          onToggleHeadlights={() => setHeadlightsOn((v) => !v)}
          snowEnabled={snowEnabled}
          onToggleSnow={() => setSnowEnabled((v) => !v)}
          reducedMotion={reducedMotion}
          onToggleReducedMotion={() => setReducedMotion((v) => !v)}
          onResetVehicle={() => controllerRef.current?.resetVehicle()}
          onSwitchToPortfolio={handleViewPortfolio}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* Pause Modal */}
      {mode === 'paused' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/72"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
        >
          <div className="surface-glass w-full max-w-md rounded-2xl p-6 sm:p-7 space-y-6">
            <div className="space-y-1 border-b border-[#F4F1EA]/10 pb-4">
              <p className="text-xs uppercase tracking-[0.16em] text-[#2F5BEA] font-semibold">
                Expedition Paused
              </p>
              <h2 id="pause-title" className="font-display text-3xl text-[#F4F1EA]">
                Navigation Menu
              </h2>
              <p className="text-xs text-[#8B8F96] pt-1">
                Explored {visitedIds.size} of {WORLD_DESTINATIONS.length} destinations
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setMode('playing')}
                className="w-full py-3 px-4 rounded-xl bg-[#2F5BEA] hover:bg-[#3A68F7] text-[#F4F1EA] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Play className="w-4 h-4" />
                <span>Resume Driving</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('playing');
                  setMapOpen(true);
                }}
                className="w-full py-3 px-4 rounded-xl bg-[#11151E] hover:bg-[#191F2C] border border-[#F4F1EA]/12 text-[#F4F1EA] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Map className="w-4 h-4 text-[#2F5BEA]" />
                <span>World Map & Quick Travel</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  controllerRef.current?.resetVehicle();
                  setMode('playing');
                }}
                className="w-full py-3 px-4 rounded-xl bg-[#11151E] hover:bg-[#191F2C] border border-[#F4F1EA]/12 text-[#F4F1EA] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
              >
                <RotateCcw className="w-4 h-4 text-[#8B8F96]" />
                <span>Reset Vehicle</span>
              </button>

              <button
                type="button"
                onClick={handleViewPortfolio}
                className="w-full py-3 px-4 rounded-xl bg-[#11151E] hover:bg-[#191F2C] border border-[#F4F1EA]/12 text-[#F4F1EA] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
              >
                <LayoutGrid className="w-4 h-4 text-[#8B8F96]" />
                <span>View Conventional Portfolio</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  controllerRef.current?.resetVehicle();
                  setMode('intro');
                }}
                className="w-full py-2.5 px-4 rounded-xl text-xs text-[#8B8F96] hover:text-[#F4F1EA] inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Return to Intro Scene</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
