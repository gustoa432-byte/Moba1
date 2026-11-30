import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import {
  GodotScriptModal,
  OutcomeModal,
  PauseModal,
  TalentPickModal,
} from './components/StatusModals';
import { TitleOverlay } from './components/TitleOverlay';
import { gameAudio } from './game/audio';
import { WORLD_HEIGHT, WORLD_WIDTH } from './game/constants';
import { computeViewportTransform, renderWorld } from './game/renderer';
import {
  applyTalentChoice,
  createInitialWorld,
  extractHudSnapshot,
  stepWorld,
} from './game/simulation';
import { initGameSprites, subscribeSprites } from './game/sprites';
import type {
  ArtifactId,
  HeroId,
  HudSnapshot,
  InputSnapshot,
  RunSummary,
  WorldState,
} from './game/types';

const STORAGE_BEST_KILLS = 'samy_arena_best_kills_v1';
const STORAGE_BEST_DRAGEE = 'samy_arena_best_dragee_v1';

function readStoredInt(key: string): number {
  try {
    const raw = window.localStorage.getItem(key);
    const n = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

function saveStoredInt(key: string, val: number): void {
  try {
    window.localStorage.setItem(key, String(val));
  } catch {
    // Ignore storage errors
  }
}

export default function App() {
  const params =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const autostart = params?.get('autostart') === '1';
  const queryHero = params?.get('hero');
  const initialHero: HeroId =
    queryHero === 'ren' || queryHero === 'lora' ? queryHero : 'samy';

  const [selectedHero, setSelectedHero] = useState<HeroId>(initialHero);
  const [selectedArtifact, setSelectedArtifact] = useState<ArtifactId>('blink');

  const heroRef = useRef<HeroId>(initialHero);
  const artifactRef = useRef<ArtifactId>('blink');
  heroRef.current = selectedHero;
  artifactRef.current = selectedArtifact;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<WorldState>(
    createInitialWorld(autostart ? 'playing' : 'title', initialHero, 'blink'),
  );
  const keysRef = useRef<Set<string>>(new Set());
  const joystickRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const aimWorldRef = useRef<{ x: number; y: number }>({ x: 760, y: 350 });
  const queuedRef = useRef<{
    hook: boolean;
    ult: boolean;
    smoke: boolean;
    artifact: boolean;
  }>({
    hook: false,
    ult: false,
    smoke: false,
    artifact: false,
  });
  const bestRef = useRef<{ kills: number; dragee: number }>({
    kills: typeof window !== 'undefined' ? readStoredInt(STORAGE_BEST_KILLS) : 0,
    dragee: typeof window !== 'undefined' ? readStoredInt(STORAGE_BEST_DRAGEE) : 0,
  });

  const [hud, setHud] = useState<HudSnapshot>(() =>
    extractHudSnapshot(worldRef.current, bestRef.current.kills, bestRef.current.dragee),
  );
  const [summary, setSummary] = useState<RunSummary | null>(null);
  const [muted, setMuted] = useState(false);
  const [showGodotModal, setShowGodotModal] = useState(false);
  const [spriteVersion, setSpriteVersion] = useState(0);

  const syncBodyState = useCallback((phase: WorldState['phase']) => {
    const mapped =
      phase === 'victory' || phase === 'defeat'
        ? 'gameover'
        : phase === 'talent_pick'
          ? 'paused'
          : phase;
    document.body.dataset.state = mapped;
  }, []);

  const syncHudNow = useCallback(() => {
    const w = worldRef.current;
    if (w.kills > bestRef.current.kills) {
      bestRef.current.kills = w.kills;
      saveStoredInt(STORAGE_BEST_KILLS, w.kills);
    }
    if (w.sami.drageeStacks > bestRef.current.dragee) {
      bestRef.current.dragee = w.sami.drageeStacks;
      saveStoredInt(STORAGE_BEST_DRAGEE, w.sami.drageeStacks);
    }
    setHud(extractHudSnapshot(w, bestRef.current.kills, bestRef.current.dragee));
    setSummary(w.lastSummary);
    syncBodyState(w.phase);
  }, [syncBodyState]);

  const handleSelectHero = useCallback(
    (hero: HeroId) => {
      setSelectedHero(hero);
      heroRef.current = hero;
      if (worldRef.current.phase === 'title') {
        worldRef.current = createInitialWorld('title', hero, artifactRef.current);
        syncHudNow();
      }
    },
    [syncHudNow],
  );

  const handleSelectArtifact = useCallback((artifact: ArtifactId) => {
    setSelectedArtifact(artifact);
    artifactRef.current = artifact;
  }, []);

  const startNewRun = useCallback(() => {
    gameAudio.unlock();
    keysRef.current.clear();
    queuedRef.current = { hook: false, ult: false, smoke: false, artifact: false };
    const fresh = createInitialWorld('playing', heroRef.current, artifactRef.current);
    worldRef.current = fresh;
    setShowGodotModal(false);
    setSummary(null);
    syncBodyState('playing');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    canvasRef.current?.focus();
    setHud(extractHudSnapshot(fresh, bestRef.current.kills, bestRef.current.dragee));
  }, [syncBodyState]);

  const pauseGame = useCallback(() => {
    const w = worldRef.current;
    if (w.phase !== 'playing') return;
    w.phase = 'paused';
    keysRef.current.clear();
    queuedRef.current = { hook: false, ult: false, smoke: false, artifact: false };
    syncHudNow();
  }, [syncHudNow]);

  const resumeGame = useCallback(() => {
    const w = worldRef.current;
    if (w.phase !== 'paused') return;
    gameAudio.unlock();
    w.phase = 'playing';
    keysRef.current.clear();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    canvasRef.current?.focus();
    syncHudNow();
  }, [syncHudNow]);

  const handlePickTalent = useCallback(
    (talentId: string) => {
      gameAudio.unlock();
      applyTalentChoice(worldRef.current, talentId);
      keysRef.current.clear();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      canvasRef.current?.focus();
      syncHudNow();
    },
    [syncHudNow],
  );

  const returnToTitle = useCallback(() => {
    keysRef.current.clear();
    queuedRef.current = { hook: false, ult: false, smoke: false, artifact: false };
    worldRef.current = createInitialWorld('title', heroRef.current, artifactRef.current);
    setSummary(null);
    syncHudNow();
  }, [syncHudNow]);

  const toggleMute = useCallback(() => {
    const next = gameAudio.toggleMute();
    setMuted(next);
  }, []);

  const triggerPrimary = useCallback(() => {
    if (worldRef.current.phase !== 'playing') return;
    gameAudio.unlock();
    // Auto-aim toward nearest alive enemy when firing via mobile medallion click
    const w = worldRef.current;
    let nearest = null;
    let bestD = Infinity;
    for (let i = 0; i < w.enemies.length; i++) {
      const e = w.enemies[i];
      if (!e.alive || e.dying) continue;
      const d = Math.hypot(e.x - w.sami.x, e.y - w.sami.y);
      if (d < bestD) {
        bestD = d;
        nearest = e;
      }
    }
    if (nearest) {
      aimWorldRef.current = { x: nearest.x, y: nearest.y };
    }
    queuedRef.current.hook = true;
  }, []);

  const triggerSmoke = useCallback(() => {
    if (worldRef.current.phase !== 'playing') return;
    gameAudio.unlock();
    queuedRef.current.smoke = true;
  }, []);

  const triggerUlt = useCallback(() => {
    if (worldRef.current.phase !== 'playing') return;
    gameAudio.unlock();
    queuedRef.current.ult = true;
  }, []);

  const triggerArtifact = useCallback(() => {
    if (worldRef.current.phase !== 'playing') return;
    gameAudio.unlock();
    queuedRef.current.artifact = true;
  }, []);

  const handleJoystickMove = useCallback((x: number, y: number) => {
    joystickRef.current.x = x;
    joystickRef.current.y = y;
  }, []);

  const callbacksRef = useRef({
    startNewRun,
    pauseGame,
    resumeGame,
    toggleMute,
    syncHudNow,
    handlePickTalent,
    showGodotModal,
  });
  callbacksRef.current = {
    startNewRun,
    pauseGame,
    resumeGame,
    toggleMute,
    syncHudNow,
    handlePickTalent,
    showGodotModal,
  };

  useEffect(() => {
    syncBodyState(worldRef.current.phase);

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cssW = container.clientWidth || window.innerWidth;
    let cssH = container.clientHeight || window.innerHeight;
    let needsStaticRedraw = true;

    const resizeCanvas = () => {
      const rect = container.getBoundingClientRect();
      cssW = Math.max(320, Math.floor(rect.width));
      cssH = Math.max(240, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      needsStaticRedraw = true;
    };

    initGameSprites();
    const unsubSprites = subscribeSprites(() => {
      needsStaticRedraw = true;
      setSpriteVersion((v) => v + 1);
    });

    resizeCanvas();
    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(container);

    const screenToWorld = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const vp = computeViewportTransform(rect.width, rect.height);
      const wx = (clientX - rect.left - vp.offsetX) / vp.scale;
      const wy = (clientY - rect.top - vp.offsetY) / vp.scale;
      return {
        x: Math.max(0, Math.min(WORLD_WIDTH, wx)),
        y: Math.max(0, Math.min(WORLD_HEIGHT, wy)),
      };
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const w = worldRef.current;

      if (callbacksRef.current.showGodotModal) {
        if (code === 'Escape') setShowGodotModal(false);
        return;
      }

      if (w.phase === 'title') {
        if (code === 'Enter' || code === 'Space') {
          e.preventDefault();
          callbacksRef.current.startNewRun();
        }
        return;
      }

      if (w.phase === 'talent_pick') {
        if (code === 'Digit1' && w.talentChoices[0]) {
          callbacksRef.current.handlePickTalent(w.talentChoices[0].id);
        } else if (code === 'Digit2' && w.talentChoices[1]) {
          callbacksRef.current.handlePickTalent(w.talentChoices[1].id);
        } else if (code === 'Digit3' && w.talentChoices[2]) {
          callbacksRef.current.handlePickTalent(w.talentChoices[2].id);
        }
        return;
      }

      if (code === 'Escape' || code === 'KeyP') {
        e.preventDefault();
        if (w.phase === 'playing') callbacksRef.current.pauseGame();
        else if (w.phase === 'paused') callbacksRef.current.resumeGame();
        return;
      }

      if (code === 'KeyM') {
        callbacksRef.current.toggleMute();
        return;
      }

      if (code === 'KeyR' && (w.phase === 'playing' || w.phase === 'paused')) {
        e.preventDefault();
        callbacksRef.current.startNewRun();
        return;
      }

      if (w.phase !== 'playing') return;

      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }

      if (!e.repeat) {
        if (code === 'Space') {
          gameAudio.unlock();
          queuedRef.current.smoke = true;
        } else if (code === 'KeyE' || code === 'KeyQ') {
          gameAudio.unlock();
          queuedRef.current.ult = true;
        } else if (code === 'KeyF' || code === 'ShiftLeft' || code === 'ShiftRight') {
          gameAudio.unlock();
          queuedRef.current.artifact = true;
        }
      }

      keysRef.current.add(code);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const handleBlur = () => {
      keysRef.current.clear();
    };

    const handleVisibility = () => {
      if (document.hidden) keysRef.current.clear();
    };

    const handleMouseMove = (e: MouseEvent) => {
      aimWorldRef.current = screenToWorld(e.clientX, e.clientY);
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (worldRef.current.phase !== 'playing') return;
      if ((e.target as HTMLElement)?.closest('button')) return;
      gameAudio.unlock();
      aimWorldRef.current = screenToWorld(e.clientX, e.clientY);
      if (e.button === 0) {
        queuedRef.current.hook = true;
      } else if (e.button === 2) {
        queuedRef.current.ult = true;
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (worldRef.current.phase === 'playing') {
        e.preventDefault();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibility);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mousedown', handleMouseDown);
    canvas.addEventListener('contextmenu', handleContextMenu);

    let rafId = 0;
    let yieldTimeoutId = 0;
    let disposed = false;
    let lastTs = performance.now();
    let hudTimer = 0;
    let idleRenderTimer = 1;
    let prevPhase = worldRef.current.phase;

    const scheduleNext = (paintMs: number) => {
      if (disposed) return;
      if (paintMs >= 10) {
        const yieldMs = Math.min(55, Math.max(16, Math.round(paintMs * 1.15)));
        yieldTimeoutId = window.setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(frame);
        }, yieldMs);
      } else {
        rafId = requestAnimationFrame(frame);
      }
    };

    const frame = (ts: number) => {
      const frameStart = performance.now();
      const rawDt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;

      const keys = keysRef.current;
      let moveX = joystickRef.current.x;
      let moveY = joystickRef.current.y;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) moveX -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) moveX += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) moveY -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) moveY += 1;

      const input: InputSnapshot = {
        moveX,
        moveY,
        aimX: aimWorldRef.current.x,
        aimY: aimWorldRef.current.y,
        hookQueued: queuedRef.current.hook,
        ultQueued: queuedRef.current.ult,
        smokeToggleQueued: queuedRef.current.smoke,
        artifactQueued: queuedRef.current.artifact,
      };
      queuedRef.current.hook = false;
      queuedRef.current.ult = false;
      queuedRef.current.smoke = false;
      queuedRef.current.artifact = false;

      const world = worldRef.current;
      const phaseChanged = world.phase !== prevPhase;

      if (world.phase === 'playing') {
        stepWorld(world, rawDt, input);
        if (world.pendingEvents.length > 0) {
          gameAudio.playEvents(world.pendingEvents);
          world.pendingEvents.length = 0;
        }
        renderWorld(ctx, cssW, cssH, world, input);
        needsStaticRedraw = false;
      } else if (world.phase === 'title') {
        idleRenderTimer += rawDt;
        if (needsStaticRedraw || phaseChanged || idleRenderTimer >= 0.4) {
          idleRenderTimer = 0;
          needsStaticRedraw = false;
          stepWorld(world, rawDt, input);
          renderWorld(ctx, cssW, cssH, world, input);
        }
      } else if (needsStaticRedraw || phaseChanged) {
        needsStaticRedraw = false;
        renderWorld(ctx, cssW, cssH, world, input);
      }

      hudTimer += rawDt;
      if (phaseChanged || (world.phase === 'playing' && hudTimer >= 0.085)) {
        prevPhase = world.phase;
        hudTimer = 0;
        callbacksRef.current.syncHudNow();
      }

      scheduleNext(performance.now() - frameStart);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(yieldTimeoutId);
      unsubSprites();
      ro.disconnect();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibility);
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('mousedown', handleMouseDown);
      canvas.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [syncBodyState]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#120D0B]">
      <div ref={containerRef} className="fixed inset-0 z-0">
        <canvas
          ref={canvasRef}
          tabIndex={0}
          data-testid="arena-canvas"
          aria-label="Игровая арена Разлом Эпох"
          className="block h-full w-full cursor-crosshair outline-none"
        />
      </div>

      {hud.phase === 'title' && (
        <TitleOverlay
          selectedHero={selectedHero}
          selectedArtifact={selectedArtifact}
          onSelectHero={handleSelectHero}
          onSelectArtifact={handleSelectArtifact}
          onStart={startNewRun}
          onOpenGodotScript={() => setShowGodotModal(true)}
          bestKills={hud.bestKills}
          bestDragee={hud.bestDragee}
        />
      )}

      {hud.phase === 'playing' && (
        <GameHud
          hud={hud}
          spriteVersion={spriteVersion}
          muted={muted}
          onToggleMute={toggleMute}
          onPause={pauseGame}
          onRestart={startNewRun}
          onTriggerPrimary={triggerPrimary}
          onTriggerSmoke={triggerSmoke}
          onTriggerUlt={triggerUlt}
          onTriggerArtifact={triggerArtifact}
          onJoystickMove={handleJoystickMove}
        />
      )}

      {hud.phase === 'talent_pick' && hud.talentChoices.length > 0 && (
        <TalentPickModal
          level={hud.level}
          choices={hud.talentChoices}
          onPick={handlePickTalent}
        />
      )}

      {hud.phase === 'paused' && (
        <PauseModal
          hud={hud}
          onResume={resumeGame}
          onRestart={startNewRun}
          onReturnTitle={returnToTitle}
        />
      )}

      {(hud.phase === 'victory' || hud.phase === 'defeat') && summary && (
        <OutcomeModal
          summary={summary}
          bestKills={hud.bestKills}
          onRestart={startNewRun}
          onReturnTitle={returnToTitle}
        />
      )}

      {showGodotModal && (
        <GodotScriptModal onClose={() => setShowGodotModal(false)} />
      )}
    </main>
  );
}
