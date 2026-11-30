import React, { useRef, useState } from 'react';
import { ARTIFACT_DEFINITIONS, HERO_DEFINITIONS, WORLD_HEIGHT, WORLD_WIDTH } from '../game/constants';
import { getGameSprites } from '../game/sprites';
import type { HeroId, HudSnapshot } from '../game/types';
import {
  ArtifactIcon,
  CrystalCrownMedallionSvg,
  DayNightDialIcon,
  ForestCharmIcon,
  FoxBladeIcon,
  GearIcon,
  GoldBellMedallionSvg,
  GoldCarabinerMedallionSvg,
  GoldVipMedallionSvg,
  LoraAvatarSvg,
  RestartIcon,
  SniperAvatarSvg,
  SoundIcon,
} from './HudIcons';

interface GameHudProps {
  hud: HudSnapshot;
  spriteVersion: number;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onTriggerPrimary: () => void;
  onTriggerSmoke: () => void;
  onTriggerUlt: () => void;
  onTriggerArtifact: () => void;
  onJoystickMove: (x: number, y: number) => void;
}

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function HeroPortrait({
  heroId,
  alt,
  className = 'h-full w-full object-cover',
}: {
  heroId: HeroId | 'knight' | 'alchemist' | 'boar' | 'fox' | 'sniper';
  alt: string;
  className?: string;
}) {
  const portraits = getGameSprites().portraits;

  if (heroId === 'sniper') {
    return <SniperAvatarSvg className={className} />;
  }
  if (heroId === 'lora') {
    return <LoraAvatarSvg className={className} />;
  }
  const key = heroId === 'ren' ? 'fox' : heroId;
  const url = portraits[key];
  if (url) {
    return <img src={url} alt={alt} className={className} draggable={false} />;
  }
  // Immediate fallback while sprites decode
  if (key === 'samy') {
    return (
      <img
        src="/assets/aistudio/1796035165989_ee4dafde.jpg"
        alt={alt}
        referrerPolicy="no-referrer"
        className={className}
        draggable={false}
      />
    );
  }
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#231B2E] text-xs font-extrabold text-[#FCE6A6]">
      {alt.slice(0, 2).toUpperCase()}
    </div>
  );
}

export function GameHud({
  hud,
  spriteVersion: _spriteVersion,
  muted,
  onToggleMute,
  onPause,
  onRestart,
  onTriggerPrimary,
  onTriggerSmoke,
  onTriggerUlt,
  onTriggerArtifact,
  onJoystickMove,
}: GameHudProps) {
  const hero = HERO_DEFINITIONS[hud.heroId];
  const artifact = ARTIFACT_DEFINITIONS[hud.artifactId];

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const ghostPct = Math.max(hpPct, Math.min(100, (hud.ghostHp / Math.max(1, hud.maxHp)) * 100));
  const lowHp = hpPct <= 30;

  const primaryReady =
    hud.heroId === 'samy'
      ? hud.hookState === 'READY' && hud.hookCooldown <= 0
      : hud.hookCooldown <= 0;
  const ultReady = !hud.ultActive && hud.ultCooldown <= 0;
  const artReady = hud.artifactCooldown <= 0;

  // Interactive Virtual Joystick (mouse drag + touch + live WASD reflection)
  const joyRef = useRef<HTMLDivElement | null>(null);
  const [joyActive, setJoyActive] = useState(false);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });

  const updateJoystickFromPointer = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const d = Math.hypot(dx, dy);
    const clamped = Math.min(d, maxR);
    const nx = d > 2 ? (dx / d) * (clamped / maxR) : 0;
    const ny = d > 2 ? (dy / d) * (clamped / maxR) : 0;
    setJoyKnob({ x: nx * maxR, y: ny * maxR });
    onJoystickMove(nx, ny);
  };

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setJoyActive(true);
    updateJoystickFromPointer(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyActive) return;
    e.stopPropagation();
    updateJoystickFromPointer(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyActive) return;
    e.stopPropagation();
    setJoyActive(false);
    setJoyKnob({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  // Display joystick knob deflection either from touch/mouse drag or live WASD movement
  const knobX = joyActive ? joyKnob.x : hud.moveVec.x * 34;
  const knobY = joyActive ? joyKnob.y : hud.moveVec.y * 34;

  const knightAlive = hud.alliesMini.find((a) => a.kind === 'knight')?.alive ?? true;
  const alchemistAlive = hud.alliesMini.find((a) => a.kind === 'alchemist')?.alive ?? true;
  const sniperAlive = hud.enemiesMini.some((e) => e.kind === 'sniper' && e.alive);
  const boarAlive = hud.enemiesMini.some((e) => e.kind === 'bruiser' && e.alive);
  const foxAlive = hud.enemiesMini.some((e) => e.kind === 'phantom' && e.alive);

  const runeLabel =
    hud.runeBuff === 'double_damage'
      ? `Двойной урон ${hud.runeBuffTimer.toFixed(0)}с`
      : hud.runeBuff === 'haste'
        ? `Ускорение ${hud.runeBuffTimer.toFixed(0)}с`
        : hud.runeBuff === 'ult_surge'
          ? `Заряд Разлома ${hud.runeBuffTimer.toFixed(0)}с`
          : null;

  // Ult charge circle ring math
  const ultRingR = 39;
  const ultRingCirc = 2 * Math.PI * ultRingR;
  const ultRingOffset = ultRingCirc * (1 - hud.ultChargeRatio);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 select-none">
      {lowHp && (
        <div
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            boxShadow: 'inset 0 0 110px 24px rgba(220, 38, 38, 0.45)',
          }}
        />
      )}

      {/* TOP-LEFT: Hero Portrait Card + Segmented HP Bar (matches screenshot top-left!) */}
      <div className="absolute top-3 left-3 z-10 flex items-start md:top-4 md:left-4">
        <div className="flex flex-col items-center">
          <div className="relative h-[72px] w-[72px] overflow-hidden rounded-lg border-2 border-[#64748B] bg-[#161925] shadow-[0_6px_18px_rgba(0,0,0,0.8)] md:h-[82px] md:w-[82px]">
            <HeroPortrait heroId={hud.heroId} alt={hero.name} />
            <div className="absolute right-0.5 bottom-0.5 rounded bg-[#0F121D]/90 px-1 py-0.5 font-mono-num text-[9px] font-extrabold text-[#FEF08A]">
              {hud.level}
            </div>
          </div>
          {/* Bright Segmented Green Vitality Bar docked right beneath portrait */}
          <div className="mt-1 w-[72px] overflow-hidden rounded-sm border border-[#0B0D14] bg-[#0B0D14] p-[1px] shadow-md md:w-[82px]">
            <div className="relative h-2.5 w-full overflow-hidden bg-[#1E2230]">
              <div
                className="absolute inset-y-0 left-0 bg-[#FFF3DF]/70 transition-[width] duration-200"
                style={{ width: `${ghostPct}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 transition-[width] duration-75"
                style={{
                  width: `${hpPct}%`,
                  backgroundColor: lowHp ? '#EF4444' : '#22C55E',
                }}
              />
            </div>
          </div>
          <div className="mt-0.5 flex items-center gap-1 rounded bg-[#0B0E18]/80 px-1.5 py-0.5 text-[9px] font-bold text-[#F8FAFC]">
            <span data-testid="hud-hp" className="font-mono-num">
              {hud.hp}/{hud.maxHp}
            </span>
            {hud.heroId === 'samy' && (
              <span data-testid="hud-dragee" className="font-mono-num text-[#F9A8D4]">
                ·{hud.drageeStacks}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* TOP-CENTER: 3v3 MOBA Scoreboard Bar with Team Portraits, Score & Match Timer (matches screenshot!) */}
      <div className="absolute top-2.5 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1.5 md:top-3">
        <div className="flex items-center gap-1.5 rounded-xl border border-[#3B425E]/90 bg-[#121624]/92 px-2 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.72)]">
          {/* Blue Team 3 Portraits */}
          <div className="hidden items-center gap-1 sm:flex">
            <div className="h-9 w-9 overflow-hidden rounded border-2 border-[#38BDF8] bg-[#161B2E]">
              <HeroPortrait heroId={hud.heroId} alt={hero.name} />
            </div>
            <div
              className={`h-9 w-9 overflow-hidden rounded border-2 border-[#38BDF8] bg-[#161B2E] transition-opacity ${
                knightAlive ? 'opacity-100' : 'opacity-35 grayscale'
              }`}
              title="Рыцарь Валор"
            >
              <HeroPortrait heroId="knight" alt="Рыцарь" />
            </div>
            <div
              className={`h-9 w-9 overflow-hidden rounded border-2 border-[#38BDF8] bg-[#161B2E] transition-opacity ${
                alchemistAlive ? 'opacity-100' : 'opacity-35 grayscale'
              }`}
              title="Алхимик Мира"
            >
              <HeroPortrait heroId="alchemist" alt="Алхимик" />
            </div>
          </div>

          {/* Center Score & Match Clock */}
          <div className="flex items-center overflow-hidden rounded-lg border border-[#334155] bg-[#0B0E18]">
            <div
              data-testid="hud-blue-score"
              className="flex h-9 min-w-[42px] items-center justify-center bg-[#1D4ED8]/85 px-2.5 font-mono-num text-xl font-black text-white"
            >
              {hud.blueTeamKills}
            </div>
            <div className="flex h-9 items-center gap-1.5 px-2.5">
              <DayNightDialIcon isNight={hud.isNight} progress={hud.dayCycleProgress} />
              <div className="flex flex-col leading-none">
                <span className="font-mono-num text-sm font-extrabold text-[#F8FAFC]">
                  {formatClock(hud.elapsedSeconds)}
                </span>
                <span data-testid="hud-wave" className="font-mono-num text-[9px] font-bold text-[#94A3B8]">
                  РАУНД {hud.wave}/{hud.totalWaves}
                </span>
              </div>
            </div>
            <div
              data-testid="hud-red-score"
              className="flex h-9 min-w-[42px] items-center justify-center bg-[#DC2626]/85 px-2.5 font-mono-num text-xl font-black text-white"
            >
              {hud.redTeamKills}
            </div>
          </div>

          {/* Red Team 3 Portraits */}
          <div className="hidden items-center gap-1 sm:flex">
            <div
              className={`h-9 w-9 overflow-hidden rounded border-2 border-[#EF4444] bg-[#28141A] transition-opacity ${
                sniperAlive ? 'opacity-100' : 'opacity-35 grayscale'
              }`}
              title="Снайпер Грэй"
            >
              <HeroPortrait heroId="sniper" alt="Снайпер" />
            </div>
            <div
              className={`h-9 w-9 overflow-hidden rounded border-2 border-[#EF4444] bg-[#28141A] transition-opacity ${
                boarAlive ? 'opacity-100' : 'opacity-35 grayscale'
              }`}
              title="Инженер Брут"
            >
              <HeroPortrait heroId="boar" alt="Брут" />
            </div>
            <div
              className={`h-9 w-9 overflow-hidden rounded border-2 border-[#EF4444] bg-[#28141A] transition-opacity ${
                foxAlive ? 'opacity-100' : 'opacity-35 grayscale'
              }`}
              title="Лис Рэн"
            >
              <HeroPortrait heroId="fox" alt="Лис" />
            </div>
          </div>
        </div>

        {(hud.waveBanner || runeLabel) && (
          <div className="flex items-center gap-2 rounded-md border border-[#FACC15]/70 bg-[#14111D]/92 px-3.5 py-1 shadow-lg">
            {hud.waveBanner && (
              <span className="font-display text-xs font-bold tracking-wide text-[#FEF08A]">
                {hud.waveBanner}
              </span>
            )}
            {runeLabel && (
              <span className="text-xs font-extrabold text-[#F9A8D4]">· {runeLabel}</span>
            )}
          </div>
        )}
      </div>

      {/* TOP-RIGHT: Utility Buttons + Live Tactical MOBA Minimap (matches screenshot top-right!) */}
      <div className="absolute top-3 right-3 z-10 flex items-start gap-2 md:top-4 md:right-4">
        {/* Compact circular utility buttons beside minimap */}
        <div className="pointer-events-auto flex flex-col gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Пауза (Esc / P)"
            title="Пауза [Esc / P]"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#475569] bg-[#141826]/90 shadow-md transition-colors hover:border-[#FEF08A] hover:bg-[#1E2438]"
          >
            <GearIcon className="h-5 w-5" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Включить звук (M)' : 'Выключить звук (M)'}
            title={muted ? 'Включить звук [M]' : 'Выключить звук [M]'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#475569] bg-[#141826]/90 shadow-md transition-colors hover:border-[#FEF08A] hover:bg-[#1E2438]"
          >
            <SoundIcon muted={muted} className="h-4 w-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Перезапустить матч (R)"
            title="Перезапустить [R]"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#475569] bg-[#141826]/90 shadow-md transition-colors hover:border-[#FEF08A] hover:bg-[#1E2438]"
          >
            <RestartIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Live Tactical Minimap */}
        <div
          aria-label="Тактическая мини-карта арены"
          className="relative hidden h-[132px] w-[156px] overflow-hidden rounded-xl border-2 border-[#3B425E] bg-[#0D1323]/92 shadow-[0_8px_24px_rgba(0,0,0,0.75)] sm:block"
        >
          <svg viewBox={`0 0 ${WORLD_WIDTH} ${WORLD_HEIGHT}`} className="h-full w-full">
            {/* Stylized MOBA river & lanes */}
            <rect x="0" y="0" width={WORLD_WIDTH} height={WORLD_HEIGHT} fill="#0F172A" />
            <path
              d="M 90 590 Q 320 140 600 110 T 1110 110"
              fill="none"
              stroke="rgba(56, 189, 248, 0.25)"
              strokeWidth="44"
              strokeLinecap="round"
            />
            <path
              d="M 90 590 L 1110 110"
              fill="none"
              stroke="rgba(148, 163, 184, 0.22)"
              strokeWidth="54"
              strokeLinecap="round"
            />
            <path
              d="M 90 590 Q 860 580 1110 110"
              fill="none"
              stroke="rgba(239, 68, 68, 0.24)"
              strokeWidth="44"
              strokeLinecap="round"
            />

            {/* Central pillars */}
            <rect x="560" y="174" width="52" height="124" rx="10" fill="#334155" />
            <rect x="560" y="402" width="52" height="124" rx="10" fill="#334155" />

            {/* Sunset Battery center rune indicator */}
            {hud.runePos.active && (
              <circle
                cx={hud.runePos.x}
                cy={hud.runePos.y}
                r="26"
                fill="#F472B6"
                stroke="#FEF08A"
                strokeWidth="10"
              />
            )}

            {/* Lane Creeps */}
            {hud.creepsMini.map((c, idx) => (
              <circle
                key={`c-${idx}`}
                cx={c.x}
                cy={c.y}
                r="14"
                fill={c.team === 'blue' ? '#60A5FA' : '#F87171'}
              />
            ))}

            {/* Ally Heroes */}
            {hud.alliesMini.map(
              (a) =>
                a.alive && (
                  <circle
                    key={`a-${a.id}`}
                    cx={a.x}
                    cy={a.y}
                    r="28"
                    fill="#38BDF8"
                    stroke="#FFFFFF"
                    strokeWidth="10"
                  />
                ),
            )}

            {/* Enemy Heroes */}
            {hud.enemiesMini.map(
              (e) =>
                e.alive && (
                  <circle
                    key={`e-${e.id}`}
                    cx={e.x}
                    cy={e.y}
                    r="28"
                    fill="#EF4444"
                    stroke="#FEF2F2"
                    strokeWidth="10"
                  />
                ),
            )}

            {/* Player Hero Marker (bright cyan beacon) */}
            <circle
              cx={hud.playerPos.x}
              cy={hud.playerPos.y}
              r="36"
              fill="#22D3EE"
              stroke="#FEF08A"
              strokeWidth="14"
            />
          </svg>
        </div>
      </div>

      {/* BOTTOM-LEFT: Translucent Interactive Virtual Movement Joystick (matches screenshot!) */}
      <div className="pointer-events-auto absolute bottom-5 left-5 z-10 md:bottom-7 md:left-7">
        <div
          ref={joyRef}
          role="application"
          aria-label="Виртуальный джойстик движения (или WASD)"
          onPointerDown={handleJoyDown}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyUp}
          onPointerCancel={handleJoyUp}
          className="relative flex h-28 w-28 touch-none items-center justify-center rounded-full border-2 border-white/35 bg-[#121624]/35 shadow-[0_0_24px_rgba(0,0,0,0.45)] md:h-32 md:w-32"
        >
          {/* Subtle directional arrows */}
          <span className="pointer-events-none absolute top-2 text-[10px] text-white/45">▲</span>
          <span className="pointer-events-none absolute bottom-2 text-[10px] text-white/45">▼</span>
          <span className="pointer-events-none absolute left-2.5 text-[10px] text-white/45">◄</span>
          <span className="pointer-events-none absolute right-2.5 text-[10px] text-white/45">►</span>

          {/* Inner glossy draggable thumbstick */}
          <div
            className="pointer-events-none h-11 w-11 rounded-full border-2 border-white/60 bg-white/30 shadow-[inset_0_2px_6px_rgba(255,255,255,0.45),0_4px_12px_rgba(0,0,0,0.45)] transition-transform duration-75"
            style={{
              transform: `translate(${knobX}px, ${knobY}px)`,
            }}
          />
        </div>
      </div>

      {/* BOTTOM-RIGHT: Curved Mobile MOBA Arc of 4 Glowing Circular Ability Medallions (matches screenshot!) */}
      <div className="pointer-events-auto absolute right-4 bottom-4 z-10 h-[218px] w-[246px] md:right-6 md:bottom-6 md:h-[234px] md:w-[264px]">
        {/* 1. UPPER-RIGHT: Primary Attack / Golden VIP Carabiner Hook [ЛКМ] */}
        <button
          type="button"
          tabIndex={-1}
          aria-label={`${hero.primaryName} [ЛКМ]`}
          title={`${hero.primaryName} [ЛКМ] — ${hero.primaryHint}`}
          onClick={(e) => {
            e.currentTarget.blur();
            onTriggerPrimary();
          }}
          className={`absolute top-0 right-1 flex h-[76px] w-[76px] cursor-pointer items-center justify-center rounded-full border-[3px] ring-1 ring-inset ring-white/25 transition-transform active:scale-95 ${
            primaryReady
              ? 'border-[#FEF08A] bg-radial from-[#572B12] via-[#2A151B] to-[#130D17] shadow-[0_0_24px_rgba(250,204,21,0.7)] hover:scale-105'
              : 'border-[#64748B] bg-[#16141F]/90 opacity-75'
          }`}
        >
          {hud.heroId === 'ren' ? (
            <FoxBladeIcon className="h-9 w-9" />
          ) : hud.heroId === 'lora' ? (
            <ForestCharmIcon className="h-9 w-9" />
          ) : (
            <GoldCarabinerMedallionSvg className="h-12 w-12" />
          )}
          {hud.hookCooldown > 0 && (
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/65 font-mono-num text-base font-black text-[#FEF08A]">
              {hud.hookCooldown.toFixed(1)}
            </span>
          )}
          <span className="absolute -bottom-1.5 rounded bg-[#0F121D] px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold text-[#FEF08A] border border-[#FACC15]/55">
            ЛКМ
          </span>
        </button>

        {/* 2. MID-ARC: Skill / Golden VIP Medallion [Пробел] */}
        <button
          type="button"
          tabIndex={-1}
          aria-label={`${hero.skillName} [Пробел]`}
          title={`${hero.skillName} [Пробел] — ${hero.skillHint}`}
          onClick={(e) => {
            e.currentTarget.blur();
            onTriggerSmoke();
          }}
          className={`absolute top-[52px] left-[76px] flex h-[72px] w-[72px] cursor-pointer items-center justify-center rounded-full border-[3px] ring-1 ring-inset ring-white/25 transition-transform active:scale-95 ${
            hud.smokeActive || hud.renRemnantActive
              ? 'border-[#F472B6] bg-radial from-[#6B1D4A] via-[#2D142C] to-[#140D1B] shadow-[0_0_24px_rgba(244,114,182,0.85)]'
              : hud.skillCooldown > 0
                ? 'border-[#64748B] bg-[#16141F]/90 opacity-75'
                : 'border-[#FACC15] bg-radial from-[#572B12] via-[#2A151B] to-[#130D17] shadow-[0_0_22px_rgba(250,204,21,0.6)] hover:scale-105'
          }`}
        >
          <GoldVipMedallionSvg className="h-11 w-11" />
          {hud.skillCooldown > 0 && (
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/65 font-mono-num text-base font-black text-[#FEF08A]">
              {hud.skillCooldown.toFixed(1)}
            </span>
          )}
          <span className="absolute -bottom-1.5 rounded bg-[#0F121D] px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold text-[#FEF08A] border border-[#FACC15]/55">
            ПРОБЕЛ
          </span>
        </button>

        {/* 3. LOWER-LEFT OF ARC: Golden Bell / Active Dota Artifact [F] */}
        <button
          type="button"
          tabIndex={-1}
          aria-label={`${artifact.name} [F]`}
          title={`${artifact.name} [F] — ${artifact.description}`}
          onClick={(e) => {
            e.currentTarget.blur();
            onTriggerArtifact();
          }}
          className={`absolute bottom-1 left-2 flex h-[72px] w-[72px] cursor-pointer items-center justify-center rounded-full border-[3px] ring-1 ring-inset ring-white/25 transition-transform active:scale-95 ${
            hud.bkbActive || hud.blademailActive
              ? 'border-[#38BDF8] bg-radial from-[#153E5C] to-[#101828] shadow-[0_0_22px_rgba(56,189,248,0.8)]'
              : artReady
                ? 'border-[#FACC15] bg-radial from-[#572E10] via-[#281517] to-[#130D17] shadow-[0_0_22px_rgba(250,204,21,0.6)] hover:scale-105'
                : 'border-[#64748B] bg-[#16141F]/90 opacity-75'
          }`}
        >
          {hud.artifactId === 'blink' ? (
            <GoldBellMedallionSvg className="h-11 w-11" />
          ) : (
            <ArtifactIcon id={hud.artifactId} className="h-8 w-8" />
          )}
          {hud.artifactCooldown > 0 && (
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/65 font-mono-num text-base font-black text-[#7DD3FC]">
              {hud.artifactCooldown.toFixed(0)}
            </span>
          )}
          <span className="absolute -bottom-1.5 rounded bg-[#0F121D] px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold text-[#7DD3FC] border border-[#38BDF8]/55">
            {artifact.shortName} [F]
          </span>
        </button>

        {/* 4. BOTTOM-RIGHT BIG ULTIMATE MEDALLION: Radiant Crystal Sprinkle Crown [ПКМ / E] */}
        <button
          type="button"
          tabIndex={-1}
          aria-label={`${hero.ultName} [ПКМ / E]`}
          title={`${hero.ultName} [ПКМ / E] — ${hero.ultHint}`}
          onClick={(e) => {
            e.currentTarget.blur();
            onTriggerUlt();
          }}
          className={`absolute right-0 bottom-0 flex h-[94px] w-[94px] cursor-pointer items-center justify-center rounded-full border-[3px] ring-1 ring-inset ring-white/30 transition-transform active:scale-95 ${
            hud.ultActive
              ? 'border-[#F9A8D4] bg-radial from-[#7E225B] via-[#3A1744] to-[#161026] shadow-[0_0_32px_rgba(249,168,212,0.95)]'
              : ultReady && hud.ultInRange
                ? 'border-[#FFFFFF] bg-radial from-[#6D448F] via-[#31224B] to-[#141125] shadow-[0_0_30px_rgba(244,114,182,0.88)] hover:scale-105'
                : ultReady
                  ? 'border-[#E2E8F0] bg-radial from-[#533D75] via-[#2A2042] to-[#131020] shadow-[0_0_24px_rgba(226,232,240,0.5)] hover:scale-105'
                  : 'border-[#64748B] bg-[#16141F]/90 opacity-80'
          }`}
        >
          {/* Sunset Battery circular charge progress ring */}
          <svg viewBox="0 0 88 88" className="pointer-events-none absolute inset-0 h-full w-full">
            <circle
              cx="44"
              cy="44"
              r={ultRingR}
              fill="none"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="4"
            />
            <circle
              cx="44"
              cy="44"
              r={ultRingR}
              fill="none"
              stroke={ultReady ? '#F9A8D4' : '#FDBA74'}
              strokeWidth="4"
              strokeDasharray={ultRingCirc}
              strokeDashoffset={ultRingOffset}
              transform="rotate(-90 44 44)"
            />
          </svg>
          <CrystalCrownMedallionSvg className="h-[60px] w-[60px]" />
          {hud.ultCooldown > 0 && (
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/65 font-mono-num text-lg font-black text-[#F9A8D4]">
              {hud.ultCooldown.toFixed(1)}
            </span>
          )}
          <span className="absolute -bottom-1.5 rounded bg-[#0F121D] px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold text-[#F9A8D4] border border-[#F9A8D4]/60">
            УЛЬТА [ПКМ]
          </span>
        </button>
      </div>
    </div>
  );
}
