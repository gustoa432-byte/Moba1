import React from 'react';
import type { ArtifactId } from '../game/types';

export function CarabinerHookIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M8.5 5.5C8.5 3.57 10.07 2 12 2C13.93 2 15.5 3.57 15.5 5.5V14.5C15.5 16.43 13.93 18 12 18C10.07 18 8.5 16.43 8.5 14.5V11.2"
        stroke="#1B100B"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M8.5 5.5C8.5 3.57 10.07 2 12 2C13.93 2 15.5 3.57 15.5 5.5V14.5C15.5 16.43 13.93 18 12 18C10.07 18 8.5 16.43 8.5 14.5V11.2"
        stroke="#E5B85B"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path d="M8.5 6.8L10.4 10.2" stroke="#FCE6A6" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M12 18V22" stroke="#C81D25" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="12" cy="18" r="2.1" fill="#FCE6A6" stroke="#1B100B" strokeWidth="1" />
    </svg>
  );
}

export function DrageeCrownIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3.5 17.5L2.5 8L7.5 11.5L12 5.5L16.5 11.5L21.5 8L20.5 17.5H3.5Z"
        fill="rgba(186, 230, 253, 0.35)"
        stroke="#1B100B"
        strokeWidth="3.4"
        strokeLinejoin="round"
      />
      <path
        d="M3.5 17.5L2.5 8L7.5 11.5L12 5.5L16.5 11.5L21.5 8L20.5 17.5H3.5Z"
        fill="rgba(192, 132, 252, 0.32)"
        stroke="#E9D5FF"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="14.8" r="1.4" fill="#F472B6" />
      <circle cx="12" cy="13.8" r="1.5" fill="#FACC15" />
      <circle cx="16" cy="14.8" r="1.4" fill="#38BDF8" />
      <rect x="4" y="17.5" width="16" height="2.4" rx="1.2" fill="#E5B85B" stroke="#1B100B" strokeWidth="1" />
    </svg>
  );
}

export function SunsetBatteryIcon({
  charge = 1,
  className = 'w-6 h-6',
}: {
  charge?: number;
  className?: string;
}) {
  const fillH = Math.max(0, Math.min(13, charge * 13));
  const fillY = 19 - fillH;
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="9" y="2.5" width="6" height="2.5" rx="1" fill="#FCE6A6" stroke="#1B100B" strokeWidth="1.2" />
      <rect
        x="6.5"
        y="5"
        width="11"
        height="16"
        rx="3"
        fill="rgba(249, 168, 212, 0.2)"
        stroke="#1B100B"
        strokeWidth="3"
      />
      <rect
        x="8"
        y={fillY}
        width="8"
        height={fillH}
        rx="1.5"
        fill={charge >= 1 ? '#FB7185' : '#FDBA74'}
      />
      <rect
        x="6.5"
        y="5"
        width="11"
        height="16"
        rx="3"
        stroke="#F9A8D4"
        strokeWidth="1.6"
      />
      {/* Signature black & white digital pixels */}
      <rect x="3.5" y="7" width="2" height="2" fill="#FFFFFF" />
      <rect x="19" y="14" width="2" height="2" fill="#0F0F12" stroke="#FFF" strokeWidth="0.4" />
    </svg>
  );
}

export function FoxBladeIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M4 20L18 4L20 6L8 20H4Z" fill="#FB923C" stroke="#1B100B" strokeWidth="2" strokeLinejoin="round" />
      <path d="M20 20L6 4L4 6L16 20H20Z" fill="#FCE6A6" stroke="#1B100B" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export function ForestCharmIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="7.5" fill="rgba(52, 211, 153, 0.25)" stroke="#1B100B" strokeWidth="3" />
      <circle cx="12" cy="12" r="7.5" stroke="#6EE7B7" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="2.8" fill="#F472B6" />
      <circle cx="7" cy="8" r="1.4" fill="#FCE6A6" />
      <circle cx="17" cy="16" r="1.4" fill="#6EE7B7" />
    </svg>
  );
}

export function ArtifactIcon({ id, className = 'w-6 h-6' }: { id: ArtifactId; className?: string }) {
  if (id === 'blink') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M13 3L5 13H11.5L10.5 21L19 10.5H12.5L13 3Z" fill="#38BDF8" stroke="#1B100B" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }
  if (id === 'bkb') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M12 3L19 6.5V12.5C19 16.5 16 19.5 12 21C8 19.5 5 16.5 5 12.5V6.5L12 3Z" fill="#FACC15" stroke="#1B100B" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M12 6.5V17.5" stroke="#FFFDF9" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'force') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M4 12H18M13 6L19 12L13 18" stroke="#6EE7B7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 3L15 8L21 9L16.5 13.5L18 20L12 16.8L6 20L7.5 13.5L3 9L9 8L12 3Z" fill="#EF4444" stroke="#1B100B" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export function DayNightDialIcon({ isNight, progress }: { isNight: boolean; progress: number }) {
  const r = 13;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - progress);
  return (
    <svg viewBox="0 0 34 34" className="h-8 w-8 shrink-0" aria-hidden="true">
      <circle cx="17" cy="17" r={r} fill="#140E0C" stroke="rgba(229,184,91,0.28)" strokeWidth="3" />
      <circle
        cx="17"
        cy="17"
        r={r}
        fill="none"
        stroke={isNight ? '#38BDF8' : '#FACC15'}
        strokeWidth="3"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        transform="rotate(-90 17 17)"
      />
      {isNight ? (
        <path
          d="M19.5 11.5A5.8 5.8 0 1 0 22.5 19.5A4.6 4.6 0 1 1 19.5 11.5Z"
          fill="#7DD3FC"
        />
      ) : (
        <circle cx="17" cy="17" r="4.8" fill="#FACC15" />
      )}
    </svg>
  );
}

export function SoundIcon({ muted, className = 'w-5 h-5' }: { muted: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 9.5H8L13 5V19L8 14.5H4V9.5Z"
        fill="#E5B85B"
        stroke="#1B100B"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {muted ? (
        <path d="M16.5 9.5L21 14M21 9.5L16.5 14" stroke="#F87171" strokeWidth="2.2" strokeLinecap="round" />
      ) : (
        <>
          <path d="M16.2 8.8C17.4 10 17.4 14 16.2 15.2" stroke="#FCE6A6" strokeWidth="2" strokeLinecap="round" />
          <path d="M19 6.5C21.2 9 21.2 15 19 17.5" stroke="#E5B85B" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export function PauseIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="5" width="4.5" height="14" rx="1.5" fill="#E5B85B" stroke="#1B100B" strokeWidth="1.5" />
      <rect x="13.5" y="5" width="4.5" height="14" rx="1.5" fill="#E5B85B" stroke="#1B100B" strokeWidth="1.5" />
    </svg>
  );
}

export function RestartIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M19 12A7 7 0 1 1 16.9 7" stroke="#E5B85B" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M17.5 3.8V7.8H13.5" stroke="#FCE6A6" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function HotelTitleEmblem() {
  return (
    <svg
      viewBox="0 0 460 156"
      className="w-full max-w-[440px] h-auto overflow-visible"
      role="img"
      aria-label="Разлом Эпох — Rift Clash"
    >
      <g>
        <line x1="16" y1="24" x2="182" y2="24" stroke="#C99846" strokeWidth="1.5" strokeOpacity="0.7" />
        <line x1="278" y1="24" x2="444" y2="24" stroke="#38BDF8" strokeWidth="1.5" strokeOpacity="0.7" />
        {/* Signature Sunset Battery emblem at apex */}
        <rect x="220" y="9" width="20" height="28" rx="5" fill="rgba(249, 168, 212, 0.25)" stroke="#F9A8D4" strokeWidth="1.8" />
        <rect x="224" y="16" width="12" height="17" rx="3" fill="#FB923C" />
        <rect x="212" y="13" width="3" height="3" fill="#FFF" />
        <rect x="245" y="24" width="3" height="3" fill="#38BDF8" />
      </g>

      <text
        x="230"
        y="94"
        textAnchor="middle"
        fill="#FBF5EA"
        stroke="#1C100B"
        strokeWidth="7"
        paintOrder="stroke fill"
        style={{
          fontFamily: "'Playfair Display', Georgia, serif",
          fontWeight: 900,
          fontSize: '56px',
          letterSpacing: '0.06em',
        }}
      >
        РАЗЛОМ ЭПОХ
      </text>

      <g>
        <path
          d="M68 112H392L380 140H80L68 112Z"
          fill="#8E151D"
          stroke="#E5B85B"
          strokeWidth="2"
        />
        <text
          x="230"
          y="131"
          textAnchor="middle"
          fill="#FCE6A6"
          style={{
            fontFamily: "'Manrope', sans-serif",
            fontWeight: 800,
            fontSize: '13.5px',
            letterSpacing: '0.24em',
          }}
        >
          RIFT CLASH · ПРОШЛОЕ VS БУДУЩЕЕ
        </text>
      </g>
    </svg>
  );
}

export function GearIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 8.2A3.8 3.8 0 1 0 12 15.8A3.8 3.8 0 1 0 12 8.2ZM19.4 13.5L21 12L19.4 10.5L19.8 8.3L17.6 7.5L16.7 5.4L14.5 5.8L13 4H11L9.5 5.8L7.3 5.4L6.4 7.5L4.2 8.3L4.6 10.5L3 12L4.6 13.5L4.2 15.7L6.4 16.5L7.3 18.6L9.5 18.2L11 20H13L14.5 18.2L16.7 18.6L17.6 16.5L19.8 15.7L19.4 13.5Z"
        fill="#CBD5E1"
        stroke="#0F172A"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SniperAvatarSvg({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect width="64" height="64" fill="#2C171E" />
      <path d="M12 64C14 48 22 44 32 44C42 44 50 48 52 64H12Z" fill="#181A24" stroke="#0B0B10" strokeWidth="2.5" />
      <path d="M27 44L32 56L37 44H27Z" fill="#F8FAFC" />
      <path d="M31 45H33V55H31Z" fill="#E11D48" />
      <circle cx="32" cy="27" r="13" fill="#F1C3A1" stroke="#0B0B10" strokeWidth="2.5" />
      <path d="M19 25C19 14 26 11 33 11C41 11 45 16 45 25C41 20 25 20 19 25Z" fill="#14151D" />
      <rect x="21" y="23" width="22" height="7" rx="2" fill="#09090B" />
      <rect x="23" y="25" width="7" height="2.5" fill="#F43F5E" />
      <rect x="34" y="25" width="7" height="2.5" fill="#F43F5E" />
    </svg>
  );
}

export function LoraAvatarSvg({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect width="64" height="64" fill="#132B29" />
      <ellipse cx="14" cy="34" rx="10" ry="15" transform="rotate(-20 14 34)" fill="rgba(110,231,183,0.45)" stroke="#6EE7B7" strokeWidth="1.5" />
      <ellipse cx="50" cy="34" rx="10" ry="15" transform="rotate(20 50 34)" fill="rgba(110,231,183,0.45)" stroke="#6EE7B7" strokeWidth="1.5" />
      <path d="M16 64C18 46 24 42 32 42C40 42 46 46 48 64H16Z" fill="#065F46" stroke="#0D1514" strokeWidth="2.5" />
      <circle cx="32" cy="28" r="13" fill="#FDE68A" stroke="#0D1514" strokeWidth="2.5" />
      <circle cx="27" cy="27" r="2.6" fill="#10B981" />
      <circle cx="37" cy="27" r="2.6" fill="#10B981" />
      <circle cx="32" cy="14" r="3" fill="#F472B6" />
    </svg>
  );
}

export function GoldCarabinerMedallionSvg({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="goldCarabiner" x1="12" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="45%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <path
        d="M42 12C48 12 52 17 50 23L34 48C30 53 23 55 18 51C13 47 13 40 17 34L27 20"
        stroke="#1C1008"
        strokeWidth="12"
        strokeLinecap="round"
      />
      <path
        d="M42 12C48 12 52 17 50 23L34 48C30 53 23 55 18 51C13 47 13 40 17 34L27 20"
        stroke="url(#goldCarabiner)"
        strokeWidth="7.5"
        strokeLinecap="round"
      />
      <path d="M31 16L43 13" stroke="#FEF9C3" strokeWidth="4" strokeLinecap="round" />
      <rect x="13" y="34" width="12" height="10" rx="2" transform="rotate(-32 13 34)" fill="#D97706" stroke="#1C1008" strokeWidth="2.5" />
    </svg>
  );
}

export function GoldVipMedallionSvg({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="vipGold" x1="16" y1="10" x2="48" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <path d="M32 10C37 10 41 14 41 19V27H23V19C23 14 27 10 32 10Z" stroke="#1C1008" strokeWidth="7" />
      <path d="M32 10C37 10 41 14 41 19V27H23V19C23 14 27 10 32 10Z" stroke="url(#vipGold)" strokeWidth="4" />
      <text
        x="32"
        y="48"
        textAnchor="middle"
        fill="url(#vipGold)"
        stroke="#1C1008"
        strokeWidth="5"
        paintOrder="stroke fill"
        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", fontWeight: 900, fontSize: '24px' }}
      >
        VIP
      </text>
    </svg>
  );
}

export function GoldBellMedallionSvg({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="bellGold" x1="16" y1="10" x2="50" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="48%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="14" r="4.5" fill="#FACC15" stroke="#1C1008" strokeWidth="2.5" />
      <path
        d="M16 44C16 27 22 18 32 18C42 18 48 27 48 44L53 48H11L16 44Z"
        fill="url(#bellGold)"
        stroke="#1C1008"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <rect x="12" y="47" width="40" height="5" rx="2.5" fill="#D97706" stroke="#1C1008" strokeWidth="2.5" />
      <path d="M23 26C21 31 20 36 20 40" stroke="#FEF9C3" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

export function CrystalCrownMedallionSvg({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="crystalFill" x1="10" y1="14" x2="54" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="rgba(244, 114, 182, 0.72)" />
          <stop offset="50%" stopColor="rgba(186, 230, 253, 0.82)" />
          <stop offset="100%" stopColor="rgba(192, 132, 252, 0.76)" />
        </linearGradient>
      </defs>
      <path
        d="M12 45L8 20L21 30L32 13L43 30L56 20L52 45H12Z"
        fill="url(#crystalFill)"
        stroke="#FFFFFF"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="19" r="3" fill="#FFF" />
      <circle cx="32" cy="12" r="3.5" fill="#FFF" />
      <circle cx="56" cy="19" r="3" fill="#FFF" />
      {/* Colorful sprinkles inside transparent crown */}
      <rect x="20" y="34" width="6" height="2.6" rx="1.3" transform="rotate(-25 20 34)" fill="#F472B6" />
      <rect x="30" y="29" width="6" height="2.6" rx="1.3" transform="rotate(20 30 29)" fill="#FACC15" />
      <rect x="39" y="36" width="6" height="2.6" rx="1.3" transform="rotate(-15 39 36)" fill="#38BDF8" />
      <rect x="26" y="39" width="6" height="2.6" rx="1.3" transform="rotate(12 26 39)" fill="#A3E635" />
      <ellipse cx="32" cy="46" rx="20" ry="5" fill="rgba(255,255,255,0.45)" stroke="#FFFFFF" strokeWidth="2.4" />
    </svg>
  );
}
