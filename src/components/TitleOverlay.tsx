import React, { useState } from 'react';
import { ARTIFACT_DEFINITIONS, HERO_DEFINITIONS } from '../game/constants';
import type { ArtifactId, HeroId } from '../game/types';
import { ArtifactIcon, ForestCharmIcon, FoxBladeIcon, HotelTitleEmblem } from './HudIcons';

interface TitleOverlayProps {
  selectedHero: HeroId;
  selectedArtifact: ArtifactId;
  onSelectHero: (hero: HeroId) => void;
  onSelectArtifact: (artifact: ArtifactId) => void;
  onStart: () => void;
  onOpenGodotScript: () => void;
  bestKills: number;
  bestDragee: number;
}

const HERO_LIST: HeroId[] = ['samy', 'ren', 'lora'];
const HERO_ACCUSATIVE: Record<HeroId, string> = {
  samy: 'Сэми',
  ren: 'Рэна',
  lora: 'Лору',
};
const ARTIFACT_LIST: ArtifactId[] = ['blink', 'bkb', 'force', 'blademail'];

export function TitleOverlay({
  selectedHero,
  selectedArtifact,
  onSelectHero,
  onSelectArtifact,
  onStart,
  onOpenGodotScript,
  bestKills,
  bestDragee,
}: TitleOverlayProps) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [imgFailed, setImgFailed] = useState(false);

  const hero = HERO_DEFINITIONS[selectedHero];
  const artifact = ARTIFACT_DEFINITIONS[selectedArtifact];

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    setTilt({ x: nx * 5, y: -ny * 4 });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      className="fixed inset-0 z-20 flex flex-col justify-between px-6 py-6 md:px-14 md:py-8"
      style={{
        background:
          'linear-gradient(108deg, rgba(16, 10, 8, 0.95) 0%, rgba(22, 14, 11, 0.88) 48%, rgba(16, 18, 28, 0.62) 100%)',
      }}
    >
      {/* Top quiet metadata bar */}
      <div className="flex items-center justify-between text-xs tracking-wide text-[#D6C3A5]/85">
        <span>Разлом Эпох · Прототип арены · День / Ночь</span>
        {bestKills > 0 ? (
          <span className="font-mono-num text-[#E5B85B]">
            Рекорд: {bestKills} нокаутов · {bestDragee} драже
          </span>
        ) : (
          <span>3 героя · 4 артефакта · Таланты в бою</span>
        )}
      </div>

      {/* Main asymmetric two-region showcase */}
      <div className="mx-auto my-auto grid w-full max-w-[1240px] grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Left: Title Lockup + Hero & Artifact Selectors + Primary CTA */}
        <div className="flex flex-col items-start lg:col-span-5">
          <div className="-ml-2 w-full">
            <HotelTitleEmblem />
          </div>

          {/* Hero Picker */}
          <div className="mt-4 w-full">
            <div className="text-[11px] font-bold tracking-widest text-[#C99846] uppercase">
              Выбор героя
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {HERO_LIST.map((hid) => {
                const h = HERO_DEFINITIONS[hid];
                const active = selectedHero === hid;
                return (
                  <button
                    key={hid}
                    type="button"
                    onClick={() => onSelectHero(hid)}
                    className={`cursor-pointer rounded-md border px-3 py-2 text-left transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#FCE6A6] bg-[#361D17] text-[#FFFDF9]'
                        : 'border-[#C99846]/35 bg-[#1A120E] text-[#D6C3A5] hover:border-[#C99846]/80'
                    }`}
                  >
                    <div className="text-sm font-extrabold">{h.name}</div>
                    <div className="text-[11px] text-[#BFA88B] truncate">{h.role}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Artifact Picker (Dota 2 Gadget Slot) */}
          <div className="mt-4 w-full">
            <div className="flex items-center justify-between text-[11px] font-bold tracking-widest text-[#C99846] uppercase">
              <span>Артефакт [F]</span>
              <span className="font-normal tracking-normal text-[#D6C3A5] normal-case">
                {artifact.description}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {ARTIFACT_LIST.map((aid) => {
                const a = ARTIFACT_DEFINITIONS[aid];
                const active = selectedArtifact === aid;
                return (
                  <button
                    key={aid}
                    type="button"
                    onClick={() => onSelectArtifact(aid)}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-md border px-2 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#38BDF8] bg-[#162736] text-[#F0F9FF]'
                        : 'border-[#C99846]/30 bg-[#1A120E] text-[#D6C3A5] hover:border-[#C99846]/75'
                    }`}
                  >
                    <ArtifactIcon id={aid} className="h-4 w-4 shrink-0" />
                    <span>{a.shortName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="cursor-pointer rounded-md border-2 border-[#FCE6A6] bg-[#C81D25] px-8 py-3.5 text-base font-extrabold tracking-wide text-[#FFFDF9] shadow-[0_10px_28px_rgba(200,29,37,0.45)] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#DC2626] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FCE6A6] active:translate-y-0 whitespace-nowrap shrink-0"
            >
              В бой за {HERO_ACCUSATIVE[selectedHero]}
            </button>

            <button
              type="button"
              onClick={onOpenGodotScript}
              className="cursor-pointer rounded-md border border-[#C99846]/70 bg-[#241711] px-5 py-3.5 text-sm font-semibold text-[#F3DFB8] transition-colors duration-150 hover:border-[#FCE6A6] hover:bg-[#312018] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FCE6A6] whitespace-nowrap shrink-0"
            >
              Код Godot 4
            </button>
          </div>
        </div>

        {/* Right: Hero Showcase Frame */}
        <div className="flex items-center justify-center lg:col-span-7">
          <div
            className="relative w-full max-w-[660px] rounded-xl border-2 border-[#C99846]/80 bg-[#1B120D] p-2 shadow-[0_24px_64px_rgba(0,0,0,0.72)] transition-transform duration-150 ease-out"
            style={{
              transform: `perspective(1000px) rotateY(${tilt.x}deg) rotateX(${tilt.y}deg)`,
            }}
          >
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg bg-[#241710]">
              {selectedHero === 'samy' && !imgFailed ? (
                <img
                  src="/assets/aistudio/1796035165989_ee4dafde.jpg"
                  alt="Сэми — Дзен-Швейцар с золотым VIP-карабином, красным бархатным канатом и короной с драже"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  className="flex h-full w-full flex-col items-center justify-center px-10 pt-4 pb-12 text-center"
                  style={{
                    background:
                      selectedHero === 'ren'
                        ? 'radial-gradient(circle at 50% 40%, #4A2212 0%, #1C1214 75%)'
                        : selectedHero === 'lora'
                          ? 'radial-gradient(circle at 50% 40%, #0E3F33 0%, #13161E 75%)'
                          : 'radial-gradient(circle at 50% 40%, #4A191A 0%, #1B120E 75%)',
                  }}
                >
                  <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#FCE6A6]/75 bg-[#140D0A]/80">
                    {selectedHero === 'ren' ? (
                      <FoxBladeIcon className="h-9 w-9" />
                    ) : (
                      <ForestCharmIcon className="h-9 w-9" />
                    )}
                  </div>
                  <div className="font-display text-3xl font-black tracking-wide text-[#FBF5EA]">
                    {hero.name} · {hero.title}
                  </div>
                  <p className="mt-2 max-w-md text-sm leading-snug text-[#E7D8C3]">
                    {hero.summary}
                  </p>
                  <div className="mt-4 grid w-full max-w-lg grid-cols-3 gap-2.5 text-left">
                    <div className="rounded-md border border-[#C99846]/35 bg-[#120D0B]/80 p-2.5">
                      <div className="text-[10px] font-bold text-[#FCE6A6] uppercase">ЛКМ</div>
                      <div className="mt-0.5 text-xs font-bold text-[#FBF5EA]">{hero.primaryName}</div>
                      <div className="text-[11px] text-[#BFA88B]">{hero.primaryHint}</div>
                    </div>
                    <div className="rounded-md border border-[#C99846]/35 bg-[#120D0B]/80 p-2.5">
                      <div className="text-[10px] font-bold text-[#FCE6A6] uppercase">Пробел</div>
                      <div className="mt-0.5 text-xs font-bold text-[#FBF5EA]">{hero.skillName}</div>
                      <div className="text-[11px] text-[#BFA88B]">{hero.skillHint}</div>
                    </div>
                    <div className="rounded-md border border-[#F9A8D4]/55 bg-[#120D0B]/80 p-2.5">
                      <div className="text-[10px] font-bold text-[#F9A8D4] uppercase">ПКМ / E</div>
                      <div className="mt-0.5 text-xs font-bold text-[#FBF5EA]">{hero.ultName}</div>
                      <div className="text-[11px] text-[#BFA88B]">{hero.ultHint}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Bottom caption scrim */}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between px-4 pb-3 pt-10"
                style={{
                  background:
                    'linear-gradient(to top, rgba(12, 7, 5, 0.94) 0%, rgba(16, 10, 7, 0.62) 55%, transparent 100%)',
                }}
              >
                <span className="text-xs font-bold tracking-wider text-[#FCE6A6] drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                  {hero.faction.toUpperCase()} · {hero.name.toUpperCase()}
                </span>
                <span className="text-xs font-medium text-[#F5E9D6] drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                  {hero.primaryName} · {hero.skillName} · {hero.ultName}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom single flat borderless control hint */}
      <div className="text-center text-xs font-medium tracking-wide text-[#D6C3A5]/90">
        WASD — Бег · ЛКМ — Атака / Хук · Пробел — Умение · ПКМ / E — Ульта · F / Shift — Артефакт · Esc — Пауза
      </div>
    </div>
  );
}
