export type GamePhase =
  | 'title'
  | 'playing'
  | 'talent_pick'
  | 'paused'
  | 'victory'
  | 'defeat';

export type HeroId = 'samy' | 'ren' | 'lora';

export type ArtifactId = 'blink' | 'bkb' | 'force' | 'blademail';

export type HookState = 'READY' | 'FLYING' | 'RETURNING' | 'PULLING_ENEMY';

export type EnemyKind = 'sniper' | 'bruiser' | 'phantom';

export type RuneBuffKind = 'double_damage' | 'haste' | 'ult_surge';

export interface Vec2 {
  x: number;
  y: number;
}

export interface WallRect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'border' | 'pillar';
  era?: 'past' | 'future';
}

export interface BushZone {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  era: 'past' | 'future';
}

export interface TalentOption {
  id: string;
  hero: HeroId;
  title: string;
  description: string;
  statTag: string;
}

export interface PlayerTalents {
  hookRangeMult: number;
  smokeRadiusMult: number;
  ultHealMult: number;
  renCritMult: number;
  renUltRadiusMult: number;
  loraStunBonus: number;
  loraPullSpeed: number;
  moveSpeedBonus: number;
  pickedIds: string[];
}

export interface RenRemnant {
  active: boolean;
  x: number;
  y: number;
  timer: number;
  maxTimer: number;
}

export interface RenUltState {
  active: boolean;
  originX: number;
  originY: number;
  targetIds: number[];
  stepTimer: number;
}

export interface DelayedFlashZone {
  id: number;
  x: number;
  y: number;
  radius: number;
  delay: number;
  maxDelay: number;
  stunDuration: number;
  damage: number;
}

export interface PlayerProjectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  color: string;
}

export interface RiftRune {
  active: boolean;
  x: number;
  y: number;
  kind: RuneBuffKind;
  respawnTimer: number;
  pulsePhase: number;
}

export interface SamyState {
  heroId: HeroId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingAngle: number;
  radius: number;
  speed: number;
  hp: number;
  ghostHp: number;
  maxHp: number;
  level: number;
  xp: number;
  xpToNext: number;
  drageeStacks: number;
  walkPhase: number;
  scaleX: number;
  scaleY: number;
  hitFlash: number;
  inBush: boolean;
  // Shared primary / skill / ult timers across all 3 heroes
  primaryCooldown: number;
  primarySwingTimer: number;
  skillCooldown: number;
  // Samy specific
  smokeActive: boolean;
  smokeAngle: number;
  ultActive: boolean;
  ultTargetId: number | null;
  ultTimer: number;
  ultCooldown: number;
  ultMaxCooldown: number;
  ultChompPhase: number;
  // Lora specific (Fiery Soul stacks & Siren Pull)
  loraStacks: number;
  loraStackTimer: number;
  sirenActive: boolean;
  sirenTimer: number;
  // Ren specific (Shadow Dash remnant & Sleight of Fist)
  renRemnant: RenRemnant;
  renUlt: RenUltState;
  // Active Artifact (Dota 2 Gadget)
  artifactId: ArtifactId;
  artifactCooldown: number;
  artifactMaxCooldown: number;
  bkbTimer: number;
  blademailTimer: number;
  // Active Sunset Battery buff
  runeBuff: RuneBuffKind | null;
  runeBuffTimer: number;
  // In-match Talents
  talents: PlayerTalents;
}

export interface HookEntity {
  state: HookState;
  x: number;
  y: number;
  dirX: number;
  dirY: number;
  bounceX: number;
  bounceY: number;
  hasBounced: boolean;
  traveled: number;
  cooldown: number;
  caughtEnemyId: number | null;
  bounceFlash: number;
}

export interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingAngle: number;
  radius: number;
  hp: number;
  ghostHp: number;
  maxHp: number;
  alive: boolean;
  dying: boolean;
  deathTimer: number;
  deathDirX: number;
  deathDirY: number;
  hitFlash: number;
  slowed: boolean;
  walkPhase: number;
  aiStrafeDir: number;
  aiOrbitDir: number;
  attackPhase: 'idle' | 'windup' | 'active' | 'recover' | 'stunned';
  attackTimer: number;
  attackCooldown: number;
  aimDirX: number;
  aimDirY: number;
  hasAttackToken: boolean;
}

export interface EnemyProjectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  color: string;
  ownerId: number;
}

export interface LuggageMine {
  id: number;
  x: number;
  y: number;
  radius: number;
  fuse: number;
  maxFuse: number;
  damage: number;
  exploded: boolean;
  ownerId: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'circle' | 'spark' | 'ring' | 'dragee' | 'pixel';
}

export interface FloatingNumber {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface SimEvent {
  type:
    | 'hook_cast'
    | 'hook_ricochet'
    | 'hook_hit'
    | 'smoke_toggle'
    | 'ult_start'
    | 'ult_bite'
    | 'enemy_kill'
    | 'sami_hurt'
    | 'sniper_windup'
    | 'sniper_fire'
    | 'bruiser_charge'
    | 'bruiser_slam'
    | 'mine_place'
    | 'mine_explode'
    | 'wave_clear'
    | 'victory'
    | 'defeat'
    | 'artifact_use'
    | 'rune_pickup'
    | 'talent_ready'
    | 'ren_dash'
    | 'lora_cast';
  x?: number;
  y?: number;
  active?: boolean;
}

export interface InputSnapshot {
  moveX: number;
  moveY: number;
  aimX: number;
  aimY: number;
  hookQueued: boolean;
  ultQueued: boolean;
  smokeToggleQueued: boolean;
  artifactQueued: boolean;
}

export type AllyKind = 'knight' | 'alchemist';

export interface AllyEntity {
  id: number;
  kind: AllyKind;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingAngle: number;
  radius: number;
  hp: number;
  ghostHp: number;
  maxHp: number;
  level: number;
  alive: boolean;
  respawnTimer: number;
  hitFlash: number;
  walkPhase: number;
  attackCooldown: number;
  swingTimer: number;
}

export interface CreepEntity {
  id: number;
  team: 'blue' | 'red';
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingAngle: number;
  radius: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  walkPhase: number;
  attackCooldown: number;
  hitFlash: number;
}

export interface AllyProjectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  color: string;
  team: 'blue' | 'red';
}

export interface HudSnapshot {
  phase: GamePhase;
  heroId: HeroId;
  artifactId: ArtifactId;
  hp: number;
  ghostHp: number;
  maxHp: number;
  level: number;
  drageeStacks: number;
  loraStacks: number;
  inBush: boolean;
  kills: number;
  blueTeamKills: number;
  redTeamKills: number;
  ricochetKills: number;
  wave: number;
  totalWaves: number;
  enemiesRemaining: number;
  elapsedSeconds: number;
  isNight: boolean;
  dayCycleProgress: number; // 0..1 within current 40s half-cycle
  dayCycleSecondsLeft: number;
  hookCooldown: number;
  hookMaxCooldown: number;
  hookState: HookState;
  skillCooldown: number;
  smokeActive: boolean;
  renRemnantActive: boolean;
  ultCooldown: number;
  ultMaxCooldown: number;
  ultChargeRatio: number; // 0..1 for Sunset Battery gauge
  ultActive: boolean;
  ultInRange: boolean;
  artifactCooldown: number;
  artifactMaxCooldown: number;
  bkbActive: boolean;
  blademailActive: boolean;
  runeBuff: RuneBuffKind | null;
  runeBuffTimer: number;
  talentChoices: TalentOption[];
  pickedTalentCount: number;
  waveBanner: string | null;
  bestKills: number;
  bestDragee: number;
  // Live 3v3 & Minimap telemetry
  playerPos: Vec2;
  moveVec: Vec2;
  runePos: { x: number; y: number; active: boolean };
  alliesMini: Array<{
    id: number;
    kind: AllyKind;
    name: string;
    hp: number;
    maxHp: number;
    alive: boolean;
    x: number;
    y: number;
  }>;
  enemiesMini: Array<{
    id: number;
    kind: EnemyKind;
    alive: boolean;
    x: number;
    y: number;
  }>;
  creepsMini: Array<{
    team: 'blue' | 'red';
    x: number;
    y: number;
  }>;
}

export interface RunSummary {
  outcome: 'victory' | 'defeat';
  heroId: HeroId;
  kills: number;
  ricochetKills: number;
  drageeStacks: number;
  waveReached: number;
  totalWaves: number;
  elapsedSeconds: number;
  damageTaken: number;
}

export interface WorldState {
  phase: GamePhase;
  time: number;
  elapsedPlayTime: number;
  dayCycleTimer: number;
  isNight: boolean;
  nightFactor: number; // smoothly interpolated 0 (day) -> 1 (night)
  hitstopTimer: number;
  shakeTrauma: number;
  wave: number;
  totalWaves: number;
  waveDelayTimer: number;
  waveBanner: string | null;
  waveBannerTimer: number;
  kills: number;
  blueTeamKills: number;
  redTeamKills: number;
  ricochetKills: number;
  damageTaken: number;
  nextEntityId: number;
  hookBufferTimer: number;
  ultBufferTimer: number;
  lastMoveX: number;
  lastMoveY: number;
  creepSpawnTimer: number;
  sami: SamyState;
  hook: HookEntity;
  allies: AllyEntity[];
  creeps: CreepEntity[];
  allyProjectiles: AllyProjectile[];
  playerProjectiles: PlayerProjectile[];
  delayedZones: DelayedFlashZone[];
  riftRune: RiftRune;
  talentChoices: TalentOption[];
  enemies: EnemyEntity[];
  projectiles: EnemyProjectile[];
  mines: LuggageMine[];
  particles: Particle[];
  particleCursor: number;
  floatingNumbers: FloatingNumber[];
  floatingCursor: number;
  pendingEvents: SimEvent[];
  endDelayTimer: number;
  pendingOutcome: 'victory' | 'defeat' | null;
  lastSummary: RunSummary | null;
}
