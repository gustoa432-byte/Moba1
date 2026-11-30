import React, { useState } from 'react';
import { GODOT_PROTOTYPE_SCRIPT, HERO_DEFINITIONS } from '../game/constants';
import type { HudSnapshot, RunSummary, TalentOption } from '../game/types';

interface TalentPickModalProps {
  level: number;
  choices: TalentOption[];
  onPick: (talentId: string) => void;
}

export function TalentPickModal({ level, choices, onPick }: TalentPickModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center px-4"
      style={{ backgroundColor: 'rgba(10, 7, 9, 0.8)' }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="talent-modal-title"
        className="w-full max-w-2xl rounded-xl border-2 border-[#E5B85B] bg-[#1C120E] p-7 shadow-[0_24px_64px_rgba(0,0,0,0.85)]"
      >
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <span className="text-xs font-bold tracking-widest text-[#F9A8D4] uppercase">
              Уровень {level} · Аугмент Разлома
            </span>
            <h2
              id="talent-modal-title"
              className="font-display mt-1 text-3xl font-extrabold text-[#FCE6A6]"
            >
              Выбери талант на матч
            </h2>
          </div>
          <span className="font-mono-num text-xs text-[#D6C3A5]">Клавиши 1 / 2 / 3</span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {choices.map((talent, idx) => (
            <button
              key={talent.id}
              type="button"
              onClick={() => onPick(talent.id)}
              className="flex cursor-pointer flex-col justify-between rounded-lg border border-[#C99846]/70 bg-[#271913] p-4 text-left transition-transform duration-150 hover:-translate-y-1 hover:border-[#FCE6A6] hover:bg-[#332119] focus-visible:outline-2 focus-visible:outline-[#FCE6A6]"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="font-mono-num text-[#F9A8D4]">{talent.statTag}</span>
                  <span className="font-mono-num text-[#BFA88B]">[{idx + 1}]</span>
                </div>
                <div className="font-display mt-2 text-lg font-bold text-[#FBF5EA]">
                  {talent.title}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#D6C3A5]">
                  {talent.description}
                </p>
              </div>
              <div className="mt-4 text-xs font-extrabold tracking-wide text-[#FCE6A6]">
                Выбрать
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

interface PauseModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({ hud, onResume, onRestart, onReturnTitle }: PauseModalProps) {
  const hero = HERO_DEFINITIONS[hud.heroId];
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center px-4"
      style={{ backgroundColor: 'rgba(12, 7, 5, 0.78)' }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-title"
        className="w-full max-w-md rounded-xl border-2 border-[#C99846] bg-[#1E130E] p-7 shadow-[0_24px_64px_rgba(0,0,0,0.8)]"
      >
        <h2 id="pause-title" className="font-display text-3xl font-extrabold text-[#FCE6A6]">
          Пауза
        </h2>
        <p className="mt-1.5 text-sm text-[#D6C3A5]">
          {hero.name} ({hero.title}) · {hud.isNight ? 'Ночь' : 'День'} в Разломе.
        </p>

        <div className="mt-6 grid grid-cols-3 gap-3 border-y border-[#C99846]/25 py-4">
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-[#BFA88B] uppercase">Волна</span>
            <span className="font-mono-num mt-0.5 text-xl font-bold text-[#FBF5EA]">
              {hud.wave}/{hud.totalWaves}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-[#BFA88B] uppercase">Нокауты</span>
            <span className="font-mono-num mt-0.5 text-xl font-bold text-[#FBF5EA]">
              {hud.kills}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-[#BFA88B] uppercase">Уровень</span>
            <span className="font-mono-num mt-0.5 text-xl font-bold text-[#F472B6]">
              {hud.level}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={onResume}
            className="w-full cursor-pointer rounded-md border border-[#FCE6A6] bg-[#C81D25] px-5 py-3 text-sm font-extrabold text-[#FFFDF9] transition-colors hover:bg-[#DC2626]"
          >
            Продолжить
          </button>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onRestart}
              className="cursor-pointer rounded-md border border-[#C99846]/65 bg-[#2B1B14] px-4 py-2.5 text-sm font-semibold text-[#F3DFB8] transition-colors hover:bg-[#3A251B]"
            >
              Начать заново
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="cursor-pointer rounded-md border border-[#C99846]/45 bg-[#19100C] px-4 py-2.5 text-sm font-semibold text-[#D6C3A5] transition-colors hover:bg-[#2B1B14] hover:text-[#FBF5EA]"
            >
              В меню
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface OutcomeModalProps {
  summary: RunSummary;
  bestKills: number;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export function OutcomeModal({
  summary,
  bestKills,
  onRestart,
  onReturnTitle,
}: OutcomeModalProps) {
  const isVictory = summary.outcome === 'victory';
  const hero = HERO_DEFINITIONS[summary.heroId];
  const mins = Math.floor(summary.elapsedSeconds / 60);
  const secs = Math.floor(summary.elapsedSeconds % 60);
  const timeFormatted = `${mins}:${secs.toString().padStart(2, '0')}`;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center px-4"
      style={{ backgroundColor: 'rgba(12, 7, 5, 0.82)' }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="outcome-title"
        className="w-full max-w-md rounded-xl border-2 border-[#E5B85B] bg-[#1E130E] p-7 shadow-[0_24px_64px_rgba(0,0,0,0.85)]"
      >
        <span className="text-xs font-bold tracking-widest text-[#E5B85B] uppercase">
          {isVictory ? 'Победа в Разломе' : 'Поражение'}
        </span>
        <h2 id="outcome-title" className="font-display mt-1 text-3xl font-extrabold text-[#FBF5EA]">
          {isVictory ? `${hero.name} удержал Разлом!` : `${hero.name} выбыл из боя`}
        </h2>
        <p className="mt-2 text-sm text-[#D6C3A5]">
          {isVictory
            ? 'Все волны Кибер-Синдиката отражены, Закатная Батарейка под твоим контролем.'
            : `Волна ${summary.waveReached} из ${summary.totalWaves}. Используй кусты, артефакт [F] и Закатную Батарейку в центре!`}
        </p>

        <div className="mt-6 grid grid-cols-3 gap-3 border-y border-[#C99846]/30 py-4">
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-[#BFA88B] uppercase">
              {isVictory ? 'Время' : 'Волна'}
            </span>
            <span className="font-mono-num mt-0.5 text-xl font-bold text-[#FCE6A6]">
              {isVictory ? timeFormatted : `${summary.waveReached}/${summary.totalWaves}`}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-[#BFA88B] uppercase">Нокауты</span>
            <span className="font-mono-num mt-0.5 text-xl font-bold text-[#FBF5EA]">
              {summary.kills}
              <span className="ml-1 text-xs font-medium text-[#BFA88B]">/ {bestKills}</span>
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-[#BFA88B] uppercase">Драже</span>
            <span className="font-mono-num mt-0.5 text-xl font-bold text-[#F472B6]">
              {summary.drageeStacks}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onRestart}
            className="w-full cursor-pointer rounded-md border border-[#FCE6A6] bg-[#C81D25] px-5 py-3 text-sm font-extrabold text-[#FFFDF9] transition-colors hover:bg-[#DC2626]"
          >
            {isVictory ? 'Сыграть ещё раз' : 'Попробовать снова'}
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full cursor-pointer rounded-md border border-[#C99846]/55 bg-[#241711] px-4 py-2.5 text-sm font-semibold text-[#E7D8C3] transition-colors hover:bg-[#312018]"
          >
            Выбрать другого героя
          </button>
        </div>
      </div>
    </div>
  );
}

interface GodotScriptModalProps {
  onClose: () => void;
}

export function GodotScriptModal({ onClose }: GodotScriptModalProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(GODOT_PROTOTYPE_SCRIPT);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center px-4 py-6"
      style={{ backgroundColor: 'rgba(10, 6, 4, 0.84)' }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="godot-modal-title"
        className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-xl border-2 border-[#C99846] bg-[#1A110C] p-6 shadow-[0_24px_64px_rgba(0,0,0,0.85)]"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="godot-modal-title"
              className="font-display text-2xl font-bold text-[#FCE6A6]"
            >
              Автономный скрипт для Godot 4 (Compatibility / OpenGL 3.3)
            </h2>
            <p className="mt-1 text-xs text-[#D6C3A5]">
              Запуск на HP 4545s (Linux Mint): Godot 4 с флагом --rendering-driver opengl3, прикрепи к Node2D и нажми F5.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md border border-[#C99846]/55 bg-[#2A1B14] px-3 py-1.5 text-xs font-semibold text-[#F3DFB8] hover:bg-[#3A251B]"
          >
            Закрыть
          </button>
        </div>

        <pre className="mt-4 flex-1 overflow-auto rounded-lg border border-[#C99846]/30 bg-[#100A07] p-4 font-mono-num text-xs leading-relaxed text-[#E7D8C3] select-text">
          <code>{GODOT_PROTOTYPE_SCRIPT}</code>
        </pre>

        <div className="mt-4 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="cursor-pointer rounded-md border border-[#FCE6A6] bg-[#C81D25] px-5 py-2.5 text-sm font-bold text-[#FFFDF9] transition-colors hover:bg-[#DC2626]"
          >
            {copied ? 'Скопировано!' : 'Скопировать код'}
          </button>
        </div>
      </div>
    </div>
  );
}
