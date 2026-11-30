import {
  ARENA_BUSHES,
  ARENA_WALLS,
  ARTIFACT_DEFINITIONS,
  DAY_NIGHT_HALF_CYCLE,
  DRAGEE_COLORS,
  FLOATING_POOL_SIZE,
  HERO_DEFINITIONS,
  HERO_TALENTS,
  HOOK_DAMAGE,
  HOOK_HIT_COOLDOWN,
  HOOK_HIT_RADIUS,
  HOOK_MAX_DIST,
  HOOK_MISS_COOLDOWN,
  HOOK_PULL_MULT,
  HOOK_RETURN_MULT,
  HOOK_RICOCHET_BONUS_DAMAGE,
  HOOK_SPEED,
  LORA_FLASH_DELAY,
  LORA_FLASH_STUN,
  LORA_PULL_BASE_SPEED,
  LORA_SIREN_DURATION,
  LORA_SIREN_RADIUS,
  MAX_ATTACK_TOKENS,
  PARTICLE_POOL_SIZE,
  REN_DASH_DIST,
  REN_RETURN_DELAY,
  REN_ULT_RADIUS,
  RIFT_RUNE_RESPAWN,
  SAMI_BASE_RADIUS,
  SAMI_DRAGEE_HEAL,
  SAMI_DRAGEE_HP_BONUS,
  SAMI_MAX_RADIUS,
  SMOKE_ENEMY_DPS,
  SMOKE_RADIUS,
  SMOKE_SELF_DPS,
  SMOKE_SLOW_FACTOR,
  ULT_DPS,
  ULT_DURATION,
  ULT_EXTRA_RANGE,
  ULT_VAMP_RATIO,
  WAVE_DEFINITIONS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './constants';
import { clamp, dist, hasLineOfSight, normalize, raycastWalls, resolveCircleWalls } from './physics';
import type {
  AllyEntity,
  AllyKind,
  ArtifactId,
  CreepEntity,
  EnemyEntity,
  EnemyKind,
  FloatingNumber,
  GamePhase,
  HeroId,
  HudSnapshot,
  InputSnapshot,
  Particle,
  RuneBuffKind,
  WorldState,
} from './types';

function createParticlePool(): Particle[] {
  const pool: Particle[] = new Array(PARTICLE_POOL_SIZE);
  for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
    pool[i] = {
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      life: 0,
      maxLife: 0.4,
      color: '#FACC15',
      shape: 'circle',
    };
  }
  return pool;
}

function createFloatingPool(): FloatingNumber[] {
  const pool: FloatingNumber[] = new Array(FLOATING_POOL_SIZE);
  for (let i = 0; i < FLOATING_POOL_SIZE; i++) {
    pool[i] = {
      active: false,
      x: 0,
      y: 0,
      vy: -42,
      text: '',
      color: '#FFF',
      life: 0,
      maxLife: 0.75,
      scale: 1,
    };
  }
  return pool;
}

export function spawnParticle(
  world: WorldState,
  x: number,
  y: number,
  vx: number,
  vy: number,
  size: number,
  maxLife: number,
  color: string,
  shape: Particle['shape'] = 'circle',
): void {
  const p = world.particles[world.particleCursor];
  world.particleCursor = (world.particleCursor + 1) % PARTICLE_POOL_SIZE;
  p.active = true;
  p.x = x;
  p.y = y;
  p.vx = vx;
  p.vy = vy;
  p.size = size;
  p.life = maxLife;
  p.maxLife = maxLife;
  p.color = color;
  p.shape = shape;
}

export function spawnBurst(
  world: WorldState,
  x: number,
  y: number,
  count: number,
  speedMin: number,
  speedMax: number,
  colors: readonly string[],
  shape: Particle['shape'] = 'circle',
  sizeBase = 4.5,
): void {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const speed = speedMin + Math.random() * (speedMax - speedMin);
    const col = colors[i % colors.length];
    spawnParticle(
      world,
      x,
      y,
      Math.cos(angle) * speed,
      Math.sin(angle) * speed,
      sizeBase * (0.75 + Math.random() * 0.55),
      0.26 + Math.random() * 0.28,
      col,
      shape,
    );
  }
}

export function spawnFloatingText(
  world: WorldState,
  x: number,
  y: number,
  text: string,
  color: string,
  scale = 1,
): void {
  const f = world.floatingNumbers[world.floatingCursor];
  world.floatingCursor = (world.floatingCursor + 1) % FLOATING_POOL_SIZE;
  f.active = true;
  f.x = x + (Math.random() - 0.5) * 14;
  f.y = y;
  f.vy = -52;
  f.text = text;
  f.color = color;
  f.life = 0.78;
  f.maxLife = 0.78;
  f.scale = scale;
}

export function createEnemy(
  id: number,
  kind: EnemyKind,
  x: number,
  y: number,
  waveScale: number,
): EnemyEntity {
  const hpMult = 1 + (waveScale - 1) * 0.1;
  if (kind === 'bruiser') {
    const maxHp = Math.round(980 * hpMult);
    return {
      id,
      kind,
      name: 'Вышибала Брут',
      x,
      y,
      vx: 0,
      vy: 0,
      facingAngle: Math.PI,
      radius: 26,
      hp: maxHp,
      ghostHp: maxHp,
      maxHp,
      alive: true,
      dying: false,
      deathTimer: 0,
      deathDirX: 1,
      deathDirY: 0,
      hitFlash: 0,
      slowed: false,
      walkPhase: 0,
      aiStrafeDir: 1,
      aiOrbitDir: 1,
      attackPhase: 'idle',
      attackTimer: 0,
      attackCooldown: 1.5,
      aimDirX: -1,
      aimDirY: 0,
      hasAttackToken: false,
    };
  }
  if (kind === 'phantom') {
    const maxHp = Math.round(720 * hpMult);
    return {
      id,
      kind,
      name: 'Фантом Векс',
      x,
      y,
      vx: 0,
      vy: 0,
      facingAngle: Math.PI,
      radius: 20,
      hp: maxHp,
      ghostHp: maxHp,
      maxHp,
      alive: true,
      dying: false,
      deathTimer: 0,
      deathDirX: 1,
      deathDirY: 0,
      hitFlash: 0,
      slowed: false,
      walkPhase: 0,
      aiStrafeDir: 1,
      aiOrbitDir: id % 2 === 0 ? 1 : -1,
      attackPhase: 'idle',
      attackTimer: 0,
      attackCooldown: 1.6,
      aimDirX: -1,
      aimDirY: 0,
      hasAttackToken: false,
    };
  }
  const maxHp = Math.round(760 * hpMult);
  return {
    id,
    kind: 'sniper',
    name: 'Снайпер Грэй',
    x,
    y,
    vx: 0,
    vy: 0,
    facingAngle: Math.PI,
    radius: 22,
    hp: maxHp,
    ghostHp: maxHp,
    maxHp,
    alive: true,
    dying: false,
    deathTimer: 0,
    deathDirX: 1,
    deathDirY: 0,
    hitFlash: 0,
    slowed: false,
    walkPhase: 0,
    aiStrafeDir: id % 2 === 0 ? 1 : -1,
    aiOrbitDir: 1,
    attackPhase: 'idle',
    attackTimer: 0,
    attackCooldown: 1.8,
    aimDirX: -1,
    aimDirY: 0,
    hasAttackToken: false,
  };
}

function createAlly(id: number, kind: AllyKind, x: number, y: number): AllyEntity {
  if (kind === 'knight') {
    return {
      id,
      kind,
      name: 'Рыцарь Валор',
      x,
      y,
      vx: 0,
      vy: 0,
      facingAngle: 0,
      radius: 26,
      hp: 1350,
      ghostHp: 1350,
      maxHp: 1350,
      level: 1,
      alive: true,
      respawnTimer: 0,
      hitFlash: 0,
      walkPhase: 0,
      attackCooldown: 1.45,
      swingTimer: 0,
    };
  }
  return {
    id,
    kind: 'alchemist',
    name: 'Алхимик Мира',
    x,
    y,
    vx: 0,
    vy: 0,
    facingAngle: 0,
    radius: 23,
    hp: 920,
    ghostHp: 920,
    maxHp: 920,
    level: 1,
    alive: true,
    respawnTimer: 0,
    hitFlash: 0,
    walkPhase: 0,
    attackCooldown: 1.55,
    swingTimer: 0,
  };
}

function createCreep(id: number, team: 'blue' | 'red', x: number, y: number): CreepEntity {
  return {
    id,
    team,
    x,
    y,
    vx: 0,
    vy: 0,
    facingAngle: team === 'blue' ? 0 : Math.PI,
    radius: 13,
    hp: 210,
    maxHp: 210,
    alive: true,
    walkPhase: Math.random() * 6,
    attackCooldown: 0.9 + Math.random() * 0.4,
    hitFlash: 0,
  };
}

function spawnInitialCreeps(world: WorldState): void {
  world.creeps = [
    createCreep(world.nextEntityId++, 'blue', 415, 355),
    createCreep(world.nextEntityId++, 'blue', 475, 335),
    createCreep(world.nextEntityId++, 'red', 675, 335),
    createCreep(world.nextEntityId++, 'red', 635, 385),
  ];
}

export function createInitialWorld(
  phase: GamePhase = 'title',
  heroId: HeroId = 'samy',
  artifactId: ArtifactId = 'blink',
): WorldState {
  const heroDef = HERO_DEFINITIONS[heroId];
  const artDef = ARTIFACT_DEFINITIONS[artifactId];

  const world: WorldState = {
    phase,
    time: 0,
    elapsedPlayTime: 0,
    dayCycleTimer: 0,
    isNight: false,
    nightFactor: 0,
    hitstopTimer: 0,
    shakeTrauma: 0,
    wave: 1,
    totalWaves: WAVE_DEFINITIONS.length,
    waveDelayTimer: 0,
    waveBanner: null,
    waveBannerTimer: 0,
    kills: 0,
    blueTeamKills: 0,
    redTeamKills: 0,
    ricochetKills: 0,
    damageTaken: 0,
    nextEntityId: 1,
    hookBufferTimer: 0,
    ultBufferTimer: 0,
    lastMoveX: 0,
    lastMoveY: 0,
    creepSpawnTimer: 10,
    sami: {
      heroId,
      x: 340,
      y: 460,
      vx: 0,
      vy: 0,
      facingAngle: -0.22,
      radius: heroDef.baseRadius,
      speed: heroDef.baseSpeed,
      hp: heroDef.baseHp,
      ghostHp: heroDef.baseHp,
      maxHp: heroDef.baseHp,
      level: 1,
      xp: 0,
      xpToNext: 2,
      drageeStacks: 0,
      walkPhase: 0,
      scaleX: 1,
      scaleY: 1,
      hitFlash: 0,
      inBush: false,
      primaryCooldown: 0,
      primarySwingTimer: 0,
      skillCooldown: 0,
      smokeActive: false,
      smokeAngle: 0,
      ultActive: false,
      ultTargetId: null,
      ultTimer: 0,
      ultCooldown: 0,
      ultMaxCooldown: heroDef.ultCooldown,
      ultChompPhase: 0,
      loraStacks: 0,
      loraStackTimer: 0,
      sirenActive: false,
      sirenTimer: 0,
      renRemnant: {
        active: false,
        x: 260,
        y: 350,
        timer: 0,
        maxTimer: REN_RETURN_DELAY,
      },
      renUlt: {
        active: false,
        originX: 260,
        originY: 350,
        targetIds: [],
        stepTimer: 0,
      },
      artifactId,
      artifactCooldown: 0,
      artifactMaxCooldown: artDef.cooldown,
      bkbTimer: 0,
      blademailTimer: 0,
      runeBuff: null,
      runeBuffTimer: 0,
      talents: {
        hookRangeMult: 1,
        smokeRadiusMult: 1,
        ultHealMult: 1,
        renCritMult: 1,
        renUltRadiusMult: 1,
        loraStunBonus: 0,
        loraPullSpeed: LORA_PULL_BASE_SPEED,
        moveSpeedBonus: 0,
        pickedIds: [],
      },
    },
    hook: {
      state: 'READY',
      x: 340,
      y: 460,
      dirX: 1,
      dirY: 0,
      bounceX: 340,
      bounceY: 460,
      hasBounced: false,
      traveled: 0,
      cooldown: 0,
      caughtEnemyId: null,
      bounceFlash: 0,
    },
    allies: [],
    creeps: [],
    allyProjectiles: [],
    playerProjectiles: [],
    delayedZones: [],
    riftRune: {
      active: true,
      x: WORLD_WIDTH * 0.5,
      y: WORLD_HEIGHT * 0.5,
      kind: 'double_damage',
      respawnTimer: 0,
      pulsePhase: 0,
    },
    talentChoices: [],
    enemies: [],
    projectiles: [],
    mines: [],
    particles: createParticlePool(),
    particleCursor: 0,
    floatingNumbers: createFloatingPool(),
    floatingCursor: 0,
    pendingEvents: [],
    endDelayTimer: 0,
    pendingOutcome: null,
    lastSummary: null,
  };

  world.allies.push(
    createAlly(world.nextEntityId++, 'knight', 515, 225),
    createAlly(world.nextEntityId++, 'alchemist', 235, 315),
  );
  spawnInitialCreeps(world);
  spawnWave(world, 1);
  return world;
}

export function spawnWave(world: WorldState, waveNumber: number): void {
  const idx = clamp(waveNumber - 1, 0, WAVE_DEFINITIONS.length - 1);
  const def = WAVE_DEFINITIONS[idx];
  world.wave = waveNumber;
  world.waveBanner = def.title;
  world.waveBannerTimer = 2.6;
  world.enemies = [];
  world.projectiles = [];
  world.mines = [];

  for (let i = 0; i < def.spawns.length; i++) {
    const s = def.spawns[i];
    const resolved = resolveCircleWalls(s.x, s.y, 26, ARENA_WALLS);
    const enemy = createEnemy(world.nextEntityId++, s.kind, resolved.x, resolved.y, waveNumber);
    enemy.attackCooldown = 1.6 + i * 0.55;
    world.enemies.push(enemy);
  }
}

export function isPointInBush(x: number, y: number): boolean {
  for (let i = 0; i < ARENA_BUSHES.length; i++) {
    const b = ARENA_BUSHES[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      return true;
    }
  }
  return false;
}

export function applyTalentChoice(world: WorldState, talentId: string): boolean {
  const { sami } = world;
  const pool = HERO_TALENTS[sami.heroId];
  const chosen = pool.find((t) => t.id === talentId);
  if (!chosen) return false;

  if (!sami.talents.pickedIds.includes(talentId)) {
    sami.talents.pickedIds.push(talentId);
  }

  switch (talentId) {
    case 'samy_hook_reach':
      sami.talents.hookRangeMult *= 1.25;
      break;
    case 'samy_smoke_wide':
      sami.talents.smokeRadiusMult *= 1.3;
      break;
    case 'samy_ult_vamp':
      sami.talents.ultHealMult *= 1.4;
      break;
    case 'samy_swift_step':
      sami.talents.moveSpeedBonus += 35;
      break;
    case 'ren_shadow_crit':
      sami.talents.renCritMult *= 1.45;
      break;
    case 'ren_dance_wide':
      sami.talents.renUltRadiusMult *= 1.35;
      break;
    case 'ren_swift_fox':
      sami.talents.moveSpeedBonus += 40;
      break;
    case 'lora_deep_charm':
      sami.talents.loraStunBonus += 0.5;
      break;
    case 'lora_strong_siren':
      sami.talents.loraPullSpeed = 195;
      break;
    case 'lora_moth_wings':
      sami.talents.moveSpeedBonus += 35;
      break;
  }

  world.talentChoices = [];
  if (world.phase === 'talent_pick') {
    world.phase = 'playing';
  }
  spawnFloatingText(world, sami.x, sami.y - sami.radius - 26, chosen.statTag, '#FCE6A6', 1.15);
  spawnBurst(world, sami.x, sami.y, 16, 70, 210, ['#FCE6A6', '#F472B6', '#38BDF8'], 'pixel', 4.5);
  return true;
}

export function findUltTarget(world: WorldState): EnemyEntity | null {
  const { sami } = world;
  if (sami.heroId === 'lora') {
    return world.enemies.find((e) => e.alive && !e.dying) ?? null;
  }
  if (sami.heroId === 'ren') {
    const r = REN_ULT_RADIUS * sami.talents.renUltRadiusMult;
    return (
      world.enemies.find((e) => e.alive && !e.dying && dist(sami.x, sami.y, e.x, e.y) <= r) ?? null
    );
  }

  let best: EnemyEntity | null = null;
  let bestD = Infinity;
  for (let i = 0; i < world.enemies.length; i++) {
    const e = world.enemies[i];
    if (!e.alive || e.dying) continue;
    const maxRange = sami.radius + e.radius + ULT_EXTRA_RANGE;
    const d = dist(sami.x, sami.y, e.x, e.y);
    if (d <= maxRange && d < bestD) {
      bestD = d;
      best = e;
    }
  }
  return best;
}

function getDamageMultiplier(world: WorldState): number {
  return world.sami.runeBuff === 'double_damage' ? 1.65 : 1;
}

export function tryCastHook(world: WorldState, aimX: number, aimY: number): boolean {
  const { sami } = world;
  if (sami.heroId === 'ren') {
    return tryCastRenPrimary(world, aimX, aimY);
  }
  if (sami.heroId === 'lora') {
    return tryCastLoraPrimary(world, aimX, aimY);
  }

  const { hook } = world;
  if (hook.state !== 'READY' || hook.cooldown > 0 || sami.ultActive) {
    return false;
  }
  const dir = normalize(aimX - sami.x, aimY - sami.y);
  hook.state = 'FLYING';
  hook.x = sami.x + dir.x * (sami.radius + 6);
  hook.y = sami.y + dir.y * (sami.radius + 6);
  hook.dirX = dir.x;
  hook.dirY = dir.y;
  hook.bounceX = hook.x;
  hook.bounceY = hook.y;
  hook.hasBounced = false;
  hook.traveled = 0;
  hook.caughtEnemyId = null;
  hook.bounceFlash = 0;

  sami.facingAngle = Math.atan2(dir.y, dir.x);
  sami.scaleX = 1.18;
  sami.scaleY = 0.85;
  world.pendingEvents.push({ type: 'hook_cast', x: sami.x, y: sami.y });
  spawnBurst(world, hook.x, hook.y, 5, 60, 140, ['#E5B85B', '#C81D25'], 'spark', 3.5);
  return true;
}

function tryCastRenPrimary(world: WorldState, aimX: number, aimY: number): boolean {
  const { sami } = world;
  if (sami.primaryCooldown > 0 || sami.renUlt.active) return false;
  const dir = normalize(aimX - sami.x, aimY - sami.y);
  sami.facingAngle = Math.atan2(dir.y, dir.x);
  sami.primaryCooldown = 0.36;
  sami.primarySwingTimer = 0.16;
  sami.scaleX = 1.2;
  sami.scaleY = 0.84;

  // Snappy melee lunge forward
  const lunge = resolveCircleWalls(
    sami.x + dir.x * 38,
    sami.y + dir.y * 38,
    sami.radius,
    ARENA_WALLS,
  );
  sami.x = lunge.x;
  sami.y = lunge.y;

  const cleaveRange = 98;
  const dmg = 165 * getDamageMultiplier(world);
  let hitAny = false;
  for (let i = 0; i < world.enemies.length; i++) {
    const e = world.enemies[i];
    if (!e.alive || e.dying) continue;
    const d = dist(sami.x, sami.y, e.x, e.y);
    if (d <= cleaveRange + e.radius) {
      const toE = normalize(e.x - sami.x, e.y - sami.y);
      if (toE.x * dir.x + toE.y * dir.y > -0.15) {
        hitAny = true;
        damageEnemy(world, e, dmg, dir.x, dir.y, { heavy: true, showFloat: true });
      }
    }
  }
  spawnBurst(
    world,
    sami.x + dir.x * 34,
    sami.y + dir.y * 34,
    hitAny ? 12 : 6,
    80,
    210,
    ['#FB923C', '#FCE6A6', '#FFF'],
    'spark',
    4,
  );
  world.pendingEvents.push({ type: 'ren_dash', x: sami.x, y: sami.y });
  return true;
}

function tryCastLoraPrimary(world: WorldState, aimX: number, aimY: number): boolean {
  const { sami } = world;
  if (sami.primaryCooldown > 0) return false;
  const dir = normalize(aimX - sami.x, aimY - sami.y);
  sami.facingAngle = Math.atan2(dir.y, dir.x);
  const stackSpeedBonus = 1 + sami.loraStacks * 0.14;
  sami.primaryCooldown = 0.34 / stackSpeedBonus;
  sami.scaleX = 1.12;
  sami.scaleY = 0.9;

  world.playerProjectiles.push({
    id: world.nextEntityId++,
    x: sami.x + dir.x * (sami.radius + 10),
    y: sami.y + dir.y * (sami.radius + 10),
    vx: dir.x * 680,
    vy: dir.y * 680,
    radius: 7.5,
    damage: 135 * getDamageMultiplier(world),
    life: 1.4,
    color: '#6EE7B7',
  });
  world.pendingEvents.push({ type: 'lora_cast', x: sami.x, y: sami.y });
  return true;
}

export function toggleSmoke(world: WorldState, aimX?: number, aimY?: number): boolean {
  const { sami } = world;
  if (sami.heroId === 'ren') {
    return tryCastRenShadowDash(world, aimX ?? sami.x + Math.cos(sami.facingAngle) * 200, aimY ?? sami.y + Math.sin(sami.facingAngle) * 200);
  }
  if (sami.heroId === 'lora') {
    return tryCastLoraFlash(world, aimX ?? sami.x + Math.cos(sami.facingAngle) * 220, aimY ?? sami.y + Math.sin(sami.facingAngle) * 220);
  }

  sami.smokeActive = !sami.smokeActive;
  sami.scaleX = 1.12;
  sami.scaleY = 0.9;
  world.pendingEvents.push({
    type: 'smoke_toggle',
    x: sami.x,
    y: sami.y,
    active: sami.smokeActive,
  });
  if (sami.smokeActive) {
    spawnBurst(world, sami.x, sami.y, 10, 70, 180, DRAGEE_COLORS, 'dragee', 4.5);
  }
  return sami.smokeActive;
}

export function tryCastRenShadowDash(world: WorldState, aimX: number, aimY: number): boolean {
  const { sami } = world;
  if (sami.skillCooldown > 0 || sami.renUlt.active) return false;

  // Leave glowing spirit remnant silhouette at origin (GDD §5.12)
  const originX = sami.x;
  const originY = sami.y;
  const dir = normalize(aimX - originX, aimY - originY);
  sami.facingAngle = Math.atan2(dir.y, dir.x);

  const wallHit = raycastWalls(originX, originY, dir.x, dir.y, REN_DASH_DIST, ARENA_WALLS, sami.radius);
  const travel = wallHit ? Math.max(24, wallHit.t - 6) : REN_DASH_DIST;
  const dest = resolveCircleWalls(originX + dir.x * travel, originY + dir.y * travel, sami.radius, ARENA_WALLS);

  sami.renRemnant = {
    active: true,
    x: originX,
    y: originY,
    timer: REN_RETURN_DELAY,
    maxTimer: REN_RETURN_DELAY,
  };
  sami.x = dest.x;
  sami.y = dest.y;
  sami.skillCooldown = 3.2;
  sami.scaleX = 1.3;
  sami.scaleY = 0.78;

  // Crit strike every enemy along the dash path
  const critDmg = 245 * sami.talents.renCritMult * getDamageMultiplier(world);
  for (let i = 0; i < world.enemies.length; i++) {
    const e = world.enemies[i];
    if (!e.alive || e.dying) continue;
    const ex = e.x - originX;
    const ey = e.y - originY;
    const proj = clamp(ex * dir.x + ey * dir.y, 0, travel);
    const cx = originX + dir.x * proj;
    const cy = originY + dir.y * proj;
    if (dist(cx, cy, e.x, e.y) <= e.radius + sami.radius + 14) {
      damageEnemy(world, e, critDmg, dir.x, dir.y, { heavy: true, showFloat: true });
      spawnFloatingText(world, e.x, e.y - e.radius - 26, 'КРИТ!', '#FB923C', 1.12);
    }
  }

  world.hitstopTimer = Math.max(world.hitstopTimer, 0.035);
  world.shakeTrauma = clamp(world.shakeTrauma + 0.25, 0, 1);
  spawnBurst(world, dest.x, dest.y, 14, 90, 240, ['#FB923C', '#F472B6', '#FCE6A6'], 'spark', 4.5);
  world.pendingEvents.push({ type: 'ren_dash', x: dest.x, y: dest.y });
  return true;
}

export function tryCastLoraFlash(world: WorldState, aimX: number, aimY: number): boolean {
  const { sami } = world;
  if (sami.skillCooldown > 0) return false;
  const clampedTarget = resolveCircleWalls(
    clamp(aimX, 90, WORLD_WIDTH - 90),
    clamp(aimY, 80, WORLD_HEIGHT - 80),
    12,
    ARENA_WALLS,
  );
  sami.skillCooldown = 3.6;
  sami.scaleX = 1.15;
  sami.scaleY = 0.88;

  world.delayedZones.push({
    id: world.nextEntityId++,
    x: clampedTarget.x,
    y: clampedTarget.y,
    radius: 108,
    delay: LORA_FLASH_DELAY,
    maxDelay: LORA_FLASH_DELAY,
    stunDuration: LORA_FLASH_STUN + sami.talents.loraStunBonus,
    damage: 185 * getDamageMultiplier(world),
  });
  world.pendingEvents.push({ type: 'lora_cast', x: clampedTarget.x, y: clampedTarget.y });
  return true;
}

export function tryCastUltimate(world: WorldState): boolean {
  const { sami } = world;
  if (sami.ultCooldown > 0) return false;

  // LORA ULT: "Зов Сирены" — 140 px/s Vector Pull Aura while moving & shooting freely!
  if (sami.heroId === 'lora') {
    if (sami.sirenActive) return false;
    sami.sirenActive = true;
    sami.sirenTimer = LORA_SIREN_DURATION;
    sami.ultActive = true;
    sami.ultCooldown = sami.ultMaxCooldown;
    sami.loraStacks = Math.min(4, sami.loraStacks + 1);
    sami.loraStackTimer = 5.0;
    world.shakeTrauma = clamp(world.shakeTrauma + 0.28, 0, 1);
    spawnBurst(world, sami.x, sami.y, 18, 90, 260, ['#34D399', '#F472B6', '#FCE6A6'], 'circle', 5);
    world.pendingEvents.push({ type: 'ult_start', x: sami.x, y: sami.y });
    return true;
  }

  // REN ULT: "Танец Клинков" (Sleight of Fist) — slash every enemy in radius and return!
  if (sami.heroId === 'ren') {
    if (sami.renUlt.active) return false;
    const radius = REN_ULT_RADIUS * sami.talents.renUltRadiusMult;
    const targets = world.enemies
      .filter((e) => e.alive && !e.dying && dist(sami.x, sami.y, e.x, e.y) <= radius)
      .map((e) => e.id);
    if (targets.length === 0) return false;

    sami.renUlt = {
      active: true,
      originX: sami.x,
      originY: sami.y,
      targetIds: targets,
      stepTimer: 0.02,
    };
    sami.ultActive = true;
    sami.ultCooldown = sami.ultMaxCooldown;
    world.pendingEvents.push({ type: 'ult_start', x: sami.x, y: sami.y });
    return true;
  }

  // SAMY ULT: "Обслуживание Люкс"
  if (sami.ultActive) return false;
  const target = findUltTarget(world);
  if (!target) return false;

  if (world.hook.state === 'PULLING_ENEMY') {
    world.hook.state = 'READY';
    world.hook.caughtEnemyId = null;
    world.hook.cooldown = Math.max(world.hook.cooldown, 0.8);
  }

  sami.ultActive = true;
  sami.ultTargetId = target.id;
  sami.ultTimer = ULT_DURATION;
  sami.ultCooldown = sami.ultMaxCooldown;
  sami.ultChompPhase = 0;
  sami.scaleX = 1.24;
  sami.scaleY = 0.82;
  target.attackPhase = 'stunned';
  target.attackTimer = 0.25;
  target.hasAttackToken = false;

  world.hitstopTimer = Math.max(world.hitstopTimer, 0.045);
  world.shakeTrauma = clamp(world.shakeTrauma + 0.35, 0, 1);
  world.pendingEvents.push({ type: 'ult_start', x: target.x, y: target.y });
  spawnBurst(world, target.x, target.y, 14, 80, 220, ['#E5B85B', '#C81D25', '#FCE6A6'], 'spark', 4.8);
  return true;
}

export function tryCastArtifact(world: WorldState, aimX: number, aimY: number): boolean {
  const { sami } = world;
  if (sami.artifactCooldown > 0 || sami.renUlt.active) return false;

  const def = ARTIFACT_DEFINITIONS[sami.artifactId];
  sami.artifactCooldown = def.cooldown;
  sami.artifactMaxCooldown = def.cooldown;

  if (sami.artifactId === 'blink') {
    // Blink Dagger: instant teleport toward cursor (up to 210px)
    const dir = normalize(aimX - sami.x, aimY - sami.y);
    const jumpDist = Math.min(210, dist(sami.x, sami.y, aimX, aimY));
    const dest = resolveCircleWalls(
      sami.x + dir.x * Math.max(95, jumpDist),
      sami.y + dir.y * Math.max(95, jumpDist),
      sami.radius,
      ARENA_WALLS,
    );
    spawnBurst(world, sami.x, sami.y, 12, 60, 180, ['#38BDF8', '#FCE6A6'], 'pixel', 4.5);
    sami.x = dest.x;
    sami.y = dest.y;
    spawnBurst(world, sami.x, sami.y, 14, 70, 220, ['#38BDF8', '#F472B6'], 'pixel', 4.5);
    spawnFloatingText(world, sami.x, sami.y - sami.radius - 16, 'БЛИНК!', '#38BDF8', 1.08);
  } else if (sami.artifactId === 'bkb') {
    // BKB: 1.5s golden immunity
    sami.bkbTimer = 1.5;
    spawnBurst(world, sami.x, sami.y, 14, 65, 190, ['#FACC15', '#FCE6A6'], 'spark', 4.5);
    spawnFloatingText(world, sami.x, sami.y - sami.radius - 16, 'ЭГИДА 1.5с', '#FACC15', 1.1);
  } else if (sami.artifactId === 'force') {
    // Force Staff: sharp surge forward
    const dir = normalize(aimX - sami.x, aimY - sami.y);
    const hit = raycastWalls(sami.x, sami.y, dir.x, dir.y, 185, ARENA_WALLS, sami.radius);
    const step = hit ? Math.max(20, hit.t - 4) : 185;
    const dest = resolveCircleWalls(sami.x + dir.x * step, sami.y + dir.y * step, sami.radius, ARENA_WALLS);
    sami.x = dest.x;
    sami.y = dest.y;
    sami.scaleX = 1.25;
    sami.scaleY = 0.8;
    spawnBurst(world, sami.x, sami.y, 12, 80, 220, ['#6EE7B7', '#38BDF8'], 'spark', 4.2);
    spawnFloatingText(world, sami.x, sami.y - sami.radius - 16, 'ИМПУЛЬС!', '#6EE7B7', 1.08);
  } else if (sami.artifactId === 'blademail') {
    // Blade Mail: reflect 70% incoming damage for 2.0s
    sami.blademailTimer = 2.0;
    spawnBurst(world, sami.x, sami.y, 14, 70, 200, ['#EF4444', '#FCE6A6'], 'spark', 4.5);
    spawnFloatingText(world, sami.x, sami.y - sami.radius - 16, 'ШИПЫ 70%', '#FCA5A5', 1.1);
  }

  world.pendingEvents.push({ type: 'artifact_use', x: sami.x, y: sami.y });
  return true;
}

function damageSami(
  world: WorldState,
  amount: number,
  knockX: number,
  knockY: number,
  attackerId?: number,
): void {
  if (world.pendingOutcome !== null) return;
  const sami = world.sami;

  // Ren is invulnerable during Sleight of Fist; BKB grants full immunity
  if (sami.renUlt.active || sami.bkbTimer > 0) {
    spawnFloatingText(world, sami.x, sami.y - sami.radius - 12, 'ИММУНИТЕТ', '#FACC15', 0.95);
    return;
  }

  const actual = Math.max(1, amount);
  sami.hp = Math.max(0, sami.hp - actual);
  world.damageTaken += actual;
  sami.hitFlash = 0.12;
  world.shakeTrauma = clamp(world.shakeTrauma + 0.32, 0, 1);
  world.hitstopTimer = Math.max(world.hitstopTimer, 0.035);

  // Blade Mail reflection (70% returned to attacker!)
  if (sami.blademailTimer > 0 && attackerId !== undefined) {
    const attacker = world.enemies.find((e) => e.id === attackerId && e.alive && !e.dying);
    if (attacker) {
      const reflected = actual * 0.7;
      const toA = normalize(attacker.x - sami.x, attacker.y - sami.y);
      damageEnemy(world, attacker, reflected, toA.x, toA.y, { heavy: false, showFloat: true });
      spawnFloatingText(world, attacker.x, attacker.y - attacker.radius - 26, 'ОТРАЖЕНО!', '#F87171', 0.95);
    }
  }

  if (Math.hypot(knockX, knockY) > 0.01) {
    const pushed = resolveCircleWalls(sami.x + knockX, sami.y + knockY, sami.radius, ARENA_WALLS);
    sami.x = pushed.x;
    sami.y = pushed.y;
  }

  spawnFloatingText(world, sami.x, sami.y - sami.radius - 10, `-${Math.round(actual)}`, '#FCA5A5', 1.05);
  spawnBurst(world, sami.x, sami.y, 9, 75, 190, ['#EF4444', '#FCE6A6'], 'spark', 4);
  world.pendingEvents.push({ type: 'sami_hurt', x: sami.x, y: sami.y });

  if (sami.hp <= 0) {
    sami.smokeActive = false;
    sami.ultActive = false;
    sami.sirenActive = false;
    sami.ultTargetId = null;
    world.pendingOutcome = 'defeat';
    world.endDelayTimer = 0.55;
    world.shakeTrauma = 0.8;
    spawnBurst(world, sami.x, sami.y, 24, 90, 280, DRAGEE_COLORS, 'dragee', 5.5);
    world.pendingEvents.push({ type: 'defeat', x: sami.x, y: sami.y });
  }
}

function maybeTriggerTalentPick(world: WorldState): void {
  const { sami } = world;
  if (sami.xp < sami.xpToNext) return;
  sami.xp -= sami.xpToNext;
  sami.level += 1;
  sami.xpToNext = 3;

  const available = HERO_TALENTS[sami.heroId].filter(
    (t) => !sami.talents.pickedIds.includes(t.id),
  );
  if (available.length > 0 && world.pendingOutcome === null) {
    world.talentChoices = available.slice(0, 3);
    world.phase = 'talent_pick';
    world.pendingEvents.push({ type: 'talent_ready', x: sami.x, y: sami.y });
  }
}

function damageEnemy(
  world: WorldState,
  enemy: EnemyEntity,
  amount: number,
  hitDirX: number,
  hitDirY: number,
  options?: { fromRicochet?: boolean; heavy?: boolean; showFloat?: boolean },
): void {
  if (!enemy.alive || enemy.dying) return;
  enemy.hp -= amount;
  enemy.hitFlash = Math.max(enemy.hitFlash, options?.heavy ? 0.14 : 0.06);

  if (options?.showFloat) {
    const label = options?.fromRicochet ? `РИКОШЕТ -${Math.round(amount)}` : `-${Math.round(amount)}`;
    spawnFloatingText(
      world,
      enemy.x,
      enemy.y - enemy.radius - 10,
      label,
      options?.fromRicochet ? '#FACC15' : '#FFF7ED',
      options?.fromRicochet ? 1.18 : 1,
    );
  }

  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.dying = true;
    enemy.deathTimer = 0.38;
    enemy.deathDirX = hitDirX;
    enemy.deathDirY = hitDirY;
    enemy.hasAttackToken = false;

    if (world.sami.ultTargetId === enemy.id) {
      world.sami.ultActive = false;
      world.sami.ultTargetId = null;
    }
    if (world.hook.caughtEnemyId === enemy.id) {
      world.hook.caughtEnemyId = null;
      world.hook.state = 'RETURNING';
    }

    world.kills += 1;
    world.blueTeamKills += 1;
    world.sami.xp += 1;
    if (options?.fromRicochet) {
      world.ricochetKills += 1;
    }

    // Samy's signature passive: +1 Dragee stack into transparent crown
    if (world.sami.heroId === 'samy') {
      world.sami.drageeStacks += 1;
      world.sami.maxHp += SAMI_DRAGEE_HP_BONUS;
      world.sami.hp = Math.min(world.sami.maxHp, world.sami.hp + SAMI_DRAGEE_HEAL);
      world.sami.radius = Math.min(
        SAMI_MAX_RADIUS,
        SAMI_BASE_RADIUS + world.sami.drageeStacks * 1.4,
      );
      spawnFloatingText(
        world,
        world.sami.x,
        world.sami.y - world.sami.radius - 28,
        `+1 ДРАЖЕ · +${SAMI_DRAGEE_HP_BONUS} HP`,
        '#F472B6',
        1.12,
      );
    } else {
      world.sami.hp = Math.min(world.sami.maxHp, world.sami.hp + 140);
    }

    world.sami.scaleX = 1.2;
    world.sami.scaleY = 0.85;
    world.hitstopTimer = Math.max(world.hitstopTimer, 0.055);
    world.shakeTrauma = clamp(world.shakeTrauma + 0.42, 0, 1);
    spawnBurst(world, enemy.x, enemy.y, 20, 95, 290, DRAGEE_COLORS, 'dragee', 5.2);
    world.pendingEvents.push({ type: 'enemy_kill', x: enemy.x, y: enemy.y });

    maybeTriggerTalentPick(world);
  }
}

function countAttackTokens(world: WorldState): number {
  let c = 0;
  for (let i = 0; i < world.enemies.length; i++) {
    if (world.enemies[i].alive && !world.enemies[i].dying && world.enemies[i].hasAttackToken) {
      c++;
    }
  }
  return c;
}

function updateDayNightAndRune(world: WorldState, simDt: number): void {
  // Day/Night cycle shifts every 40 seconds (GDD §4.1)
  world.dayCycleTimer += simDt;
  if (world.dayCycleTimer >= DAY_NIGHT_HALF_CYCLE) {
    world.dayCycleTimer -= DAY_NIGHT_HALF_CYCLE;
    world.isNight = !world.isNight;
    world.waveBanner = world.isNight
      ? 'Ночь в Разломе · +15% скорости'
      : 'Рассвет над Разломом';
    world.waveBannerTimer = 2.2;
  }

  const targetNight = world.isNight ? 1 : 0;
  world.nightFactor += (targetNight - world.nightFactor) * (1 - Math.exp(-2.2 * simDt));

  // Center Sunset Battery Rune ("Закатная Батарейка")
  const rune = world.riftRune;
  rune.pulsePhase += simDt * 3.5;

  if (!rune.active) {
    rune.respawnTimer -= simDt;
    if (rune.respawnTimer <= 0) {
      rune.active = true;
      const kinds: RuneBuffKind[] = ['double_damage', 'haste', 'ult_surge'];
      rune.kind = kinds[Math.floor(world.time * 7) % kinds.length];
      spawnBurst(world, rune.x, rune.y, 16, 60, 180, ['#F9A8D4', '#FB923C', '#FFF', '#18181B'], 'pixel', 4);
    }
  } else if (dist(world.sami.x, world.sami.y, rune.x, rune.y) <= world.sami.radius + 22) {
    rune.active = false;
    rune.respawnTimer = RIFT_RUNE_RESPAWN;
    world.sami.runeBuff = rune.kind;
    world.sami.runeBuffTimer = 9.0;
    if (rune.kind === 'ult_surge') {
      world.sami.ultCooldown = 0;
      world.sami.hp = Math.min(world.sami.maxHp, world.sami.hp + 220);
    }
    const label =
      rune.kind === 'double_damage'
        ? 'БАТАРЕЙКА · ДВОЙНОЙ УРОН!'
        : rune.kind === 'haste'
          ? 'БАТАРЕЙКА · УСКОРЕНИЕ!'
          : 'БАТАРЕЙКА · УЛЬТА ГОТОВА!';
    spawnFloatingText(world, rune.x, rune.y - 24, label, '#F9A8D4', 1.18);
    spawnBurst(world, rune.x, rune.y, 20, 90, 240, ['#F9A8D4', '#FB923C', '#FFF', '#111'], 'pixel', 4.6);
    world.pendingEvents.push({ type: 'rune_pickup', x: rune.x, y: rune.y });
  }
}

function updateSami(world: WorldState, simDt: number, input: InputSnapshot): void {
  const { sami } = world;
  sami.smokeAngle += simDt * 3.1;

  const damp = 1 - Math.exp(-14 * simDt);
  sami.scaleX += (1 - sami.scaleX) * damp;
  sami.scaleY += (1 - sami.scaleY) * damp;
  sami.ghostHp += (sami.hp - sami.ghostHp) * (1 - Math.exp(-5 * simDt));

  if (sami.primaryCooldown > 0) sami.primaryCooldown = Math.max(0, sami.primaryCooldown - simDt);
  if (sami.primarySwingTimer > 0) sami.primarySwingTimer = Math.max(0, sami.primarySwingTimer - simDt);
  if (sami.skillCooldown > 0) sami.skillCooldown = Math.max(0, sami.skillCooldown - simDt);
  if (sami.ultCooldown > 0) sami.ultCooldown = Math.max(0, sami.ultCooldown - simDt);
  if (sami.artifactCooldown > 0) sami.artifactCooldown = Math.max(0, sami.artifactCooldown - simDt);
  if (sami.bkbTimer > 0) sami.bkbTimer = Math.max(0, sami.bkbTimer - simDt);
  if (sami.blademailTimer > 0) sami.blademailTimer = Math.max(0, sami.blademailTimer - simDt);
  if (sami.runeBuffTimer > 0) {
    sami.runeBuffTimer = Math.max(0, sami.runeBuffTimer - simDt);
    if (sami.runeBuffTimer === 0) sami.runeBuff = null;
  }
  if (sami.loraStackTimer > 0) {
    sami.loraStackTimer = Math.max(0, sami.loraStackTimer - simDt);
    if (sami.loraStackTimer === 0) sami.loraStacks = 0;
  }

  // Ren's Shadow Remnant automatic snap-back after 0.55s!
  if (sami.renRemnant.active) {
    sami.renRemnant.timer -= simDt;
    if (sami.renRemnant.timer <= 0) {
      sami.renRemnant.active = false;
      spawnBurst(world, sami.x, sami.y, 10, 60, 170, ['#FB923C', '#FCE6A6'], 'spark', 3.5);
      sami.x = sami.renRemnant.x;
      sami.y = sami.renRemnant.y;
      spawnBurst(world, sami.x, sami.y, 12, 70, 190, ['#FB923C', '#FFF'], 'spark', 4);
      spawnFloatingText(world, sami.x, sami.y - sami.radius - 16, 'ВОЗВРАТ ТЕНИ', '#FB923C', 0.95);
    }
  }

  // Ren's Sleight of Fist Ult sequence
  if (sami.renUlt.active) {
    sami.renUlt.stepTimer -= simDt;
    if (sami.renUlt.stepTimer <= 0) {
      const nextId = sami.renUlt.targetIds.shift();
      if (nextId !== undefined) {
        const target = world.enemies.find((e) => e.id === nextId && e.alive && !e.dying);
        if (target) {
          sami.x = target.x - 16;
          sami.y = target.y;
          const dmg = 260 * getDamageMultiplier(world);
          damageEnemy(world, target, dmg, 1, 0, { heavy: true, showFloat: true });
          spawnBurst(world, target.x, target.y, 12, 90, 250, ['#FB923C', '#FCE6A6', '#FFF'], 'spark', 4.6);
          world.pendingEvents.push({ type: 'ren_dash', x: target.x, y: target.y });
        }
        sami.renUlt.stepTimer = 0.14;
      } else {
        sami.x = sami.renUlt.originX;
        sami.y = sami.renUlt.originY;
        sami.renUlt.active = false;
        sami.ultActive = false;
        spawnBurst(world, sami.x, sami.y, 14, 70, 190, ['#FB923C', '#FCE6A6'], 'spark', 4);
      }
    }
    return;
  }

  // Samy Ultimate channel: lock target in melee range, chomp & vampirize HP
  if (sami.heroId === 'samy' && sami.ultActive) {
    sami.ultTimer -= simDt;
    const prevPhase = Math.floor(sami.ultChompPhase);
    sami.ultChompPhase += simDt * 5.2;
    const target = world.enemies.find((e) => e.id === sami.ultTargetId);

    if (!target || !target.alive || target.dying || sami.ultTimer <= 0) {
      sami.ultActive = false;
      sami.ultTargetId = null;
    } else {
      const toEnemy = normalize(target.x - sami.x, target.y - sami.y);
      sami.facingAngle = Math.atan2(toEnemy.y, toEnemy.x);
      const lockDist = sami.radius + target.radius - 3;
      const lockedPos = resolveCircleWalls(
        sami.x + toEnemy.x * lockDist,
        sami.y + toEnemy.y * lockDist,
        target.radius,
        ARENA_WALLS,
      );
      target.x = lockedPos.x;
      target.y = lockedPos.y;
      target.attackPhase = 'stunned';
      target.hasAttackToken = false;

      const dmg = ULT_DPS * getDamageMultiplier(world) * simDt;
      damageEnemy(world, target, dmg, toEnemy.x, toEnemy.y);
      const healAmount = dmg * ULT_VAMP_RATIO * sami.talents.ultHealMult;
      sami.hp = Math.min(sami.maxHp, sami.hp + healAmount);

      if (Math.floor(sami.ultChompPhase) > prevPhase) {
        sami.scaleX = 1.16;
        sami.scaleY = 0.86;
        world.shakeTrauma = clamp(world.shakeTrauma + 0.14, 0, 1);
        spawnBurst(world, target.x, target.y, 7, 50, 160, ['#E5B85B', '#EF4444', '#FCE6A6'], 'spark', 4);
        spawnFloatingText(
          world,
          sami.x,
          sami.y - sami.radius - 14,
          `+${Math.round(ULT_DPS * 0.2 * ULT_VAMP_RATIO * sami.talents.ultHealMult)}`,
          '#86EFAC',
          0.95,
        );
        world.pendingEvents.push({ type: 'ult_bite', x: target.x, y: target.y });
      }
    }
    return;
  }

  // Lora's Siren Pull Ult: ticks while she moves and shoots freely!
  if (sami.heroId === 'lora' && sami.sirenActive) {
    sami.sirenTimer -= simDt;
    if (sami.sirenTimer <= 0) {
      sami.sirenActive = false;
      sami.ultActive = false;
    } else {
      const pullSpeed = sami.talents.loraPullSpeed;
      for (let i = 0; i < world.enemies.length; i++) {
        const e = world.enemies[i];
        if (!e.alive || e.dying) continue;
        const d = dist(sami.x, sami.y, e.x, e.y);
        if (d <= LORA_SIREN_RADIUS && d > sami.radius + e.radius + 4) {
          const towardLora = normalize(sami.x - e.x, sami.y - e.y);
          const pulled = resolveCircleWalls(
            e.x + towardLora.x * pullSpeed * simDt,
            e.y + towardLora.y * pullSpeed * simDt,
            e.radius,
            ARENA_WALLS,
          );
          e.x = pulled.x;
          e.y = pulled.y;
          damageEnemy(world, e, 48 * getDamageMultiplier(world) * simDt, towardLora.x, towardLora.y);
        }
      }
    }
  }

  // Standard WASD / Virtual Joystick movement
  let mx = input.moveX;
  let my = input.moveY;
  const len = Math.hypot(mx, my);
  if (len > 1e-4) {
    mx /= len;
    my /= len;
    world.lastMoveX = mx;
    world.lastMoveY = my;
    const nightBoost = world.isNight ? 1.15 : 1;
    const hasteBoost = sami.runeBuff === 'haste' ? 1.32 : 1;
    const loraSpeedBoost = 1 + sami.loraStacks * 0.08;
    const moveSpeed = (sami.speed + sami.talents.moveSpeedBonus) * nightBoost * hasteBoost * loraSpeedBoost;
    const stepDist = moveSpeed * simDt;
    const next = resolveCircleWalls(sami.x + mx * stepDist, sami.y + my * stepDist, sami.radius, ARENA_WALLS);
    const actualMoved = dist(sami.x, sami.y, next.x, next.y);
    sami.vx = (next.x - sami.x) / Math.max(simDt, 1e-4);
    sami.vy = (next.y - sami.y) / Math.max(simDt, 1e-4);
    sami.x = next.x;
    sami.y = next.y;
    sami.walkPhase += actualMoved * 0.085;
  } else {
    world.lastMoveX = 0;
    world.lastMoveY = 0;
    sami.vx = 0;
    sami.vy = 0;
  }

  sami.inBush = isPointInBush(sami.x, sami.y);

  const aimDx = input.aimX - sami.x;
  const aimDy = input.aimY - sami.y;
  if (Math.hypot(aimDx, aimDy) > 4) {
    sami.facingAngle = Math.atan2(aimDy, aimDx);
  }

  // Samy's "Сладкий Угар" smoke aura
  if (sami.heroId === 'samy' && sami.smokeActive) {
    const activeSmokeRadius = SMOKE_RADIUS * sami.talents.smokeRadiusMult;
    sami.hp = Math.max(1, sami.hp - SMOKE_SELF_DPS * simDt);

    if (Math.random() < simDt * 18) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * activeSmokeRadius * 0.85;
      spawnParticle(
        world,
        sami.x + Math.cos(a) * r,
        sami.y + Math.sin(a) * r,
        Math.cos(a + 1.2) * 28,
        Math.sin(a + 1.2) * 28 - 10,
        3.5 + Math.random() * 2.5,
        0.38,
        DRAGEE_COLORS[Math.floor(Math.random() * DRAGEE_COLORS.length)],
        'dragee',
      );
    }

    for (let i = 0; i < world.enemies.length; i++) {
      const e = world.enemies[i];
      if (!e.alive || e.dying) continue;
      if (dist(sami.x, sami.y, e.x, e.y) <= activeSmokeRadius + e.radius) {
        const pushDir = normalize(e.x - sami.x, e.y - sami.y);
        damageEnemy(world, e, SMOKE_ENEMY_DPS * getDamageMultiplier(world) * simDt, pushDir.x, pushDir.y);
      }
    }
  }
}

function updatePlayerProjectilesAndZones(world: WorldState, simDt: number): void {
  // Lora pollen bolts
  for (let i = world.playerProjectiles.length - 1; i >= 0; i--) {
    const p = world.playerProjectiles[i];
    p.life -= simDt;
    const stepLen = Math.hypot(p.vx, p.vy) * simDt;
    const dir = normalize(p.vx, p.vy);
    const wallHit = raycastWalls(p.x, p.y, dir.x, dir.y, stepLen, ARENA_WALLS, p.radius * 0.5);
    if (wallHit || p.life <= 0) {
      if (wallHit) {
        spawnBurst(world, wallHit.x, wallHit.y, 5, 45, 130, ['#6EE7B7', '#FCE6A6'], 'circle', 3);
      }
      world.playerProjectiles.splice(i, 1);
      continue;
    }

    p.x += p.vx * simDt;
    p.y += p.vy * simDt;

    let hit = false;
    for (let j = 0; j < world.enemies.length; j++) {
      const e = world.enemies[j];
      if (!e.alive || e.dying) continue;
      if (dist(p.x, p.y, e.x, e.y) <= p.radius + e.radius) {
        damageEnemy(world, e, p.damage, dir.x, dir.y, { showFloat: true });
        spawnBurst(world, p.x, p.y, 7, 50, 150, ['#6EE7B7', '#F472B6'], 'circle', 3.5);
        hit = true;
        break;
      }
    }
    if (hit) world.playerProjectiles.splice(i, 1);
  }

  // Lora's Delayed Hypnotic Flash zones ("Вспышка Чар" — 0.4s delay -> 1.2s stun!)
  for (let i = world.delayedZones.length - 1; i >= 0; i--) {
    const z = world.delayedZones[i];
    z.delay -= simDt;
    if (z.delay <= 0) {
      let hitAny = false;
      for (let j = 0; j < world.enemies.length; j++) {
        const e = world.enemies[j];
        if (!e.alive || e.dying) continue;
        if (dist(z.x, z.y, e.x, e.y) <= z.radius + e.radius * 0.6) {
          hitAny = true;
          e.attackPhase = 'stunned';
          e.attackTimer = Math.max(e.attackTimer, z.stunDuration);
          e.hasAttackToken = false;
          const push = normalize(e.x - z.x, e.y - z.y);
          damageEnemy(world, e, z.damage, push.x, push.y, { heavy: true, showFloat: true });
          spawnFloatingText(world, e.x, e.y - e.radius - 26, `ЧАРЫ ${z.stunDuration.toFixed(1)}с`, '#6EE7B7', 1.05);
        }
      }
      if (hitAny && world.sami.heroId === 'lora') {
        world.sami.loraStacks = Math.min(4, world.sami.loraStacks + 1);
        world.sami.loraStackTimer = 5.5;
      }
      world.shakeTrauma = clamp(world.shakeTrauma + 0.25, 0, 1);
      spawnBurst(world, z.x, z.y, 20, 80, 240, ['#34D399', '#F472B6', '#FCE6A6'], 'circle', 5);
      world.delayedZones.splice(i, 1);
    }
  }
}

function updateHook(world: WorldState, simDt: number): void {
  const { hook, sami } = world;
  if (sami.heroId !== 'samy') return;

  if (hook.cooldown > 0) hook.cooldown = Math.max(0, hook.cooldown - simDt);
  if (hook.bounceFlash > 0) hook.bounceFlash = Math.max(0, hook.bounceFlash - simDt);

  const maxHookDist = HOOK_MAX_DIST * sami.talents.hookRangeMult;

  if (hook.state === 'FLYING') {
    const step = HOOK_SPEED * simDt;
    const prevX = hook.x;
    const prevY = hook.y;

    const wallHit = raycastWalls(prevX, prevY, hook.dirX, hook.dirY, step, ARENA_WALLS, 4);
    const maxEnemyCheck = wallHit ? wallHit.t : step;
    let hitEnemy: EnemyEntity | null = null;
    let bestEnemyT = maxEnemyCheck + 1;

    for (let i = 0; i < world.enemies.length; i++) {
      const e = world.enemies[i];
      if (!e.alive || e.dying) continue;
      const hitRad = e.radius + HOOK_HIT_RADIUS;
      const ex = e.x - prevX;
      const ey = e.y - prevY;
      const proj = clamp(ex * hook.dirX + ey * hook.dirY, 0, maxEnemyCheck);
      const cx = prevX + hook.dirX * proj;
      const cy = prevY + hook.dirY * proj;
      if (dist(cx, cy, e.x, e.y) <= hitRad && proj < bestEnemyT) {
        bestEnemyT = proj;
        hitEnemy = e;
      }
    }

    if (hitEnemy) {
      hook.x = hitEnemy.x;
      hook.y = hitEnemy.y;
      hook.caughtEnemyId = hitEnemy.id;
      hook.state = 'PULLING_ENEMY';
      hitEnemy.attackPhase = 'stunned';
      hitEnemy.attackTimer = 0.4;
      hitEnemy.hasAttackToken = false;

      const totalDamage =
        (hook.hasBounced ? HOOK_DAMAGE + HOOK_RICOCHET_BONUS_DAMAGE : HOOK_DAMAGE) *
        getDamageMultiplier(world);

      world.hitstopTimer = Math.max(world.hitstopTimer, 0.05);
      world.shakeTrauma = clamp(world.shakeTrauma + (hook.hasBounced ? 0.45 : 0.3), 0, 1);
      spawnBurst(
        world,
        hitEnemy.x,
        hitEnemy.y,
        hook.hasBounced ? 18 : 12,
        85,
        250,
        hook.hasBounced ? ['#FACC15', '#F472B6', '#FCE6A6'] : ['#E5B85B', '#C81D25'],
        'spark',
        4.6,
      );
      world.pendingEvents.push({ type: 'hook_hit', x: hitEnemy.x, y: hitEnemy.y });

      damageEnemy(world, hitEnemy, totalDamage, hook.dirX, hook.dirY, {
        fromRicochet: hook.hasBounced,
        heavy: true,
        showFloat: true,
      });
      return;
    }

    if (wallHit) {
      if (!hook.hasBounced) {
        hook.hasBounced = true;
        hook.bounceX = wallHit.x;
        hook.bounceY = wallHit.y;
        hook.bounceFlash = 0.28;

        const dot = hook.dirX * wallHit.normalX + hook.dirY * wallHit.normalY;
        hook.dirX = hook.dirX - 2 * dot * wallHit.normalX;
        hook.dirY = hook.dirY - 2 * dot * wallHit.normalY;

        const rem = Math.max(0, step - wallHit.t);
        hook.x = wallHit.x + wallHit.normalX * 3 + hook.dirX * rem;
        hook.y = wallHit.y + wallHit.normalY * 3 + hook.dirY * rem;
        hook.traveled += step;

        world.shakeTrauma = clamp(world.shakeTrauma + 0.16, 0, 1);
        spawnBurst(world, wallHit.x, wallHit.y, 12, 80, 230, ['#FCE6A6', '#E5B85B', '#FFF'], 'spark', 4);
        world.pendingEvents.push({ type: 'hook_ricochet', x: wallHit.x, y: wallHit.y });
      } else {
        hook.x = wallHit.x;
        hook.y = wallHit.y;
        hook.state = 'RETURNING';
        spawnBurst(world, wallHit.x, wallHit.y, 6, 45, 130, ['#E5B85B'], 'spark', 3);
      }
    } else {
      hook.x += hook.dirX * step;
      hook.y += hook.dirY * step;
      hook.traveled += step;
    }

    if (hook.traveled >= maxHookDist && hook.state === 'FLYING') {
      hook.state = 'RETURNING';
    }
  } else if (hook.state === 'RETURNING') {
    const toSami = normalize(sami.x - hook.x, sami.y - hook.y);
    const step = HOOK_SPEED * HOOK_RETURN_MULT * simDt;
    const d = dist(hook.x, hook.y, sami.x, sami.y);
    if (d <= step + 22) {
      hook.x = sami.x;
      hook.y = sami.y;
      hook.state = 'READY';
      hook.cooldown = HOOK_MISS_COOLDOWN;
    } else {
      hook.x += toSami.x * step;
      hook.y += toSami.y * step;
    }
  } else if (hook.state === 'PULLING_ENEMY') {
    const toSami = normalize(sami.x - hook.x, sami.y - hook.y);
    const step = HOOK_SPEED * HOOK_PULL_MULT * simDt;
    const target = world.enemies.find((e) => e.id === hook.caughtEnemyId);
    const stopDist = sami.radius + (target ? target.radius : 22) + 8;
    const d = dist(hook.x, hook.y, sami.x, sami.y);

    if (d <= stopDist + step) {
      if (target && target.alive && !target.dying) {
        const finalPos = resolveCircleWalls(
          sami.x - toSami.x * stopDist,
          sami.y - toSami.y * stopDist,
          target.radius,
          ARENA_WALLS,
        );
        target.x = finalPos.x;
        target.y = finalPos.y;
        target.attackPhase = 'recover';
        target.attackTimer = 0.25;
      }
      hook.state = 'READY';
      hook.caughtEnemyId = null;
      hook.cooldown = HOOK_HIT_COOLDOWN;
    } else {
      hook.x += toSami.x * step;
      hook.y += toSami.y * step;
      if (target && target.alive && !target.dying) {
        target.x = hook.x;
        target.y = hook.y;
      }
    }
  }
}

function updateEnemies(world: WorldState, simDt: number): void {
  const { sami, hook } = world;
  const activeSmokeRadius = SMOKE_RADIUS * sami.talents.smokeRadiusMult;

  for (let i = 0; i < world.enemies.length; i++) {
    const e = world.enemies[i];
    if (!e.alive) continue;

    e.ghostHp += (e.hp - e.ghostHp) * (1 - Math.exp(-6 * simDt));
    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - simDt);

    if (e.dying) {
      e.deathTimer -= simDt;
      const knockSpeed = 160 * (e.deathTimer / 0.38);
      const next = resolveCircleWalls(
        e.x + e.deathDirX * knockSpeed * simDt,
        e.y + e.deathDirY * knockSpeed * simDt,
        e.radius * 0.8,
        ARENA_WALLS,
      );
      e.x = next.x;
      e.y = next.y;
      if (e.deathTimer <= 0) {
        e.alive = false;
      }
      continue;
    }

    if (
      (hook.state === 'PULLING_ENEMY' && hook.caughtEnemyId === e.id) ||
      (sami.heroId === 'samy' && sami.ultActive && sami.ultTargetId === e.id)
    ) {
      e.slowed = false;
      continue;
    }

    const dToSami = dist(e.x, e.y, sami.x, sami.y);
    e.slowed =
      (sami.heroId === 'samy' && sami.smokeActive && dToSami <= activeSmokeRadius + e.radius) ||
      (sami.heroId === 'lora' && sami.sirenActive && dToSami <= LORA_SIREN_RADIUS);
    const slowMult = e.slowed ? SMOKE_SLOW_FACTOR : 1;

    if (e.attackCooldown > 0) e.attackCooldown = Math.max(0, e.attackCooldown - simDt);

    const toSami = normalize(sami.x - e.x, sami.y - e.y);
    // Bush stealth: enemies cannot lock telegraphed ranged attacks from far away while player hides in bushes!
    const playerHiddenInBush = sami.inBush && dToSami > 165;

    if (e.attackPhase === 'stunned' || e.attackPhase === 'recover') {
      e.attackTimer -= simDt;
      if (e.attackTimer <= 0) {
        e.attackPhase = 'idle';
        e.hasAttackToken = false;
      }
      continue;
    }

    // ARCHETYPE 1: СНАЙПЕР ГРЭЙ
    if (e.kind === 'sniper') {
      if (e.attackPhase === 'windup') {
        e.aimDirX = toSami.x;
        e.aimDirY = toSami.y;
        e.facingAngle = Math.atan2(toSami.y, toSami.x);
        e.attackTimer -= simDt;
        if (e.attackTimer <= 0) {
          world.projectiles.push({
            id: world.nextEntityId++,
            x: e.x + e.aimDirX * (e.radius + 8),
            y: e.y + e.aimDirY * (e.radius + 8),
            vx: e.aimDirX * 530,
            vy: e.aimDirY * 530,
            radius: 6.5,
            damage: 115,
            life: 2.2,
            color: '#F43F5E',
            ownerId: e.id,
          });
          e.attackPhase = 'recover';
          e.attackTimer = 0.35;
          e.attackCooldown = 2.4;
          e.hasAttackToken = false;
          spawnBurst(world, e.x + e.aimDirX * e.radius, e.y + e.aimDirY * e.radius, 6, 60, 150, ['#F43F5E', '#FCE6A6'], 'spark', 3.5);
          world.pendingEvents.push({ type: 'sniper_fire', x: e.x, y: e.y });
        }
        continue;
      }

      const awayX = -toSami.x;
      const awayY = -toSami.y;
      const radialWeight = dToSami < 320 ? 0.72 : dToSami > 480 ? -0.45 : 0.08;
      const moveX = awayX * radialWeight;
      const moveY = awayY * radialWeight + e.aiStrafeDir * 0.85;
      const moveDir = normalize(moveX, moveY);
      const speed = 175 * slowMult;
      const next = resolveCircleWalls(e.x + moveDir.x * speed * simDt, e.y + moveDir.y * speed * simDt, e.radius, ARENA_WALLS);
      if (next.y < 115 || next.y > 585 || next.collided) {
        e.aiStrafeDir *= -1;
      }
      e.walkPhase += dist(e.x, e.y, next.x, next.y) * 0.09;
      e.x = next.x;
      e.y = next.y;
      e.facingAngle = Math.atan2(toSami.y, toSami.x);

      if (
        !playerHiddenInBush &&
        e.attackCooldown <= 0 &&
        dToSami < 640 &&
        hasLineOfSight(e.x, e.y, sami.x, sami.y, ARENA_WALLS) &&
        countAttackTokens(world) < MAX_ATTACK_TOKENS
      ) {
        e.attackPhase = 'windup';
        e.attackTimer = 0.65;
        e.aimDirX = toSami.x;
        e.aimDirY = toSami.y;
        e.hasAttackToken = true;
        world.pendingEvents.push({ type: 'sniper_windup', x: e.x, y: e.y });
      }
      continue;
    }

    // ARCHETYPE 2: ВЫШИБАЛА БРУТ
    if (e.kind === 'bruiser') {
      if (e.attackPhase === 'windup') {
        e.attackTimer -= simDt;
        if (e.attackTimer <= 0) {
          e.attackPhase = 'active';
          e.attackTimer = 0.52;
          world.pendingEvents.push({ type: 'bruiser_charge', x: e.x, y: e.y });
        }
        continue;
      }

      if (e.attackPhase === 'active') {
        e.attackTimer -= simDt;
        const chargeSpeed = 520 * (e.slowed ? 0.68 : 1);
        const next = resolveCircleWalls(
          e.x + e.aimDirX * chargeSpeed * simDt,
          e.y + e.aimDirY * chargeSpeed * simDt,
          e.radius,
          ARENA_WALLS,
        );
        e.x = next.x;
        e.y = next.y;

        if (dist(e.x, e.y, sami.x, sami.y) <= e.radius + sami.radius) {
          damageSami(world, 155, e.aimDirX * 26, e.aimDirY * 26, e.id);
          e.attackPhase = 'recover';
          e.attackTimer = 0.65;
          e.attackCooldown = 2.6;
          e.hasAttackToken = false;
          world.pendingEvents.push({ type: 'bruiser_slam', x: e.x, y: e.y });
          continue;
        }

        if (next.collided) {
          e.attackPhase = 'stunned';
          e.attackTimer = 0.75;
          e.attackCooldown = 2.3;
          e.hasAttackToken = false;
          world.shakeTrauma = clamp(world.shakeTrauma + 0.25, 0, 1);
          spawnBurst(world, e.x, e.y, 12, 70, 200, ['#E5B85B', '#D6C7B2'], 'spark', 4.2);
          world.pendingEvents.push({ type: 'bruiser_slam', x: e.x, y: e.y });
          continue;
        }

        if (e.attackTimer <= 0) {
          e.attackPhase = 'recover';
          e.attackTimer = 0.45;
          e.attackCooldown = 2.4;
          e.hasAttackToken = false;
        }
        continue;
      }

      const speed = 138 * slowMult;
      const next = resolveCircleWalls(
        e.x + toSami.x * speed * simDt,
        e.y + toSami.y * speed * simDt,
        e.radius,
        ARENA_WALLS,
      );
      e.walkPhase += dist(e.x, e.y, next.x, next.y) * 0.08;
      e.x = next.x;
      e.y = next.y;
      e.facingAngle = Math.atan2(toSami.y, toSami.x);

      if (
        !playerHiddenInBush &&
        e.attackCooldown <= 0 &&
        dToSami < 380 &&
        hasLineOfSight(e.x, e.y, sami.x, sami.y, ARENA_WALLS) &&
        countAttackTokens(world) < MAX_ATTACK_TOKENS
      ) {
        e.attackPhase = 'windup';
        e.attackTimer = 0.6;
        e.aimDirX = toSami.x;
        e.aimDirY = toSami.y;
        e.facingAngle = Math.atan2(toSami.y, toSami.x);
        e.hasAttackToken = true;
      }
      continue;
    }

    // ARCHETYPE 3: ФАНТОМ ВЕКС
    if (e.kind === 'phantom') {
      if (e.attackPhase === 'windup') {
        e.attackTimer -= simDt;
        if (e.attackTimer <= 0) {
          const dropPos = resolveCircleWalls(
            e.x + toSami.x * 55,
            e.y + toSami.y * 55,
            18,
            ARENA_WALLS,
          );
          world.mines.push({
            id: world.nextEntityId++,
            x: dropPos.x,
            y: dropPos.y,
            radius: 76,
            fuse: 0.9,
            maxFuse: 0.9,
            damage: 135,
            exploded: false,
            ownerId: e.id,
          });
          e.attackPhase = 'recover';
          e.attackTimer = 0.3;
          e.attackCooldown = 2.8;
          e.hasAttackToken = false;
          world.pendingEvents.push({ type: 'mine_place', x: dropPos.x, y: dropPos.y });
        }
        continue;
      }

      const tangentX = -toSami.y * e.aiOrbitDir;
      const tangentY = toSami.x * e.aiOrbitDir;
      const radialPull = dToSami > 270 ? 0.55 : dToSami < 185 ? -0.6 : 0;
      const moveDir = normalize(tangentX + toSami.x * radialPull, tangentY + toSami.y * radialPull);
      const speed = 205 * slowMult;
      const next = resolveCircleWalls(
        e.x + moveDir.x * speed * simDt,
        e.y + moveDir.y * speed * simDt,
        e.radius,
        ARENA_WALLS,
      );
      if (next.collided) {
        e.aiOrbitDir *= -1;
      }
      e.walkPhase += dist(e.x, e.y, next.x, next.y) * 0.1;
      e.x = next.x;
      e.y = next.y;
      e.facingAngle = Math.atan2(toSami.y, toSami.x);

      if (!playerHiddenInBush && e.attackCooldown <= 0 && dToSami < 300 && countAttackTokens(world) < MAX_ATTACK_TOKENS) {
        e.attackPhase = 'windup';
        e.attackTimer = 0.38;
        e.hasAttackToken = true;
      }
    }
  }
}

function updateProjectilesAndMines(world: WorldState, simDt: number): void {
  const { sami } = world;

  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const p = world.projectiles[i];
    p.life -= simDt;
    const stepLen = Math.hypot(p.vx, p.vy) * simDt;
    const dir = normalize(p.vx, p.vy);
    const wallHit = raycastWalls(p.x, p.y, dir.x, dir.y, stepLen, ARENA_WALLS, p.radius * 0.6);

    if (wallHit || p.life <= 0) {
      if (wallHit) {
        spawnBurst(world, wallHit.x, wallHit.y, 5, 45, 130, ['#F43F5E', '#FCE6A6'], 'spark', 3);
      }
      world.projectiles.splice(i, 1);
      continue;
    }

    p.x += p.vx * simDt;
    p.y += p.vy * simDt;

    if (dist(p.x, p.y, sami.x, sami.y) <= p.radius + sami.radius) {
      damageSami(world, p.damage, dir.x * 16, dir.y * 16, p.ownerId);
      world.projectiles.splice(i, 1);
      continue;
    }

    // Enemy projectiles can also hit Blue allies
    let hitAlly = false;
    for (let a = 0; a < world.allies.length; a++) {
      const ally = world.allies[a];
      if (!ally.alive) continue;
      if (dist(p.x, p.y, ally.x, ally.y) <= p.radius + ally.radius) {
        damageAlly(world, ally, p.damage * 0.65);
        spawnBurst(world, p.x, p.y, 5, 45, 130, ['#F43F5E', '#FCE6A6'], 'spark', 3);
        hitAlly = true;
        break;
      }
    }
    if (hitAlly) {
      world.projectiles.splice(i, 1);
    }
  }

  for (let i = world.mines.length - 1; i >= 0; i--) {
    const m = world.mines[i];
    m.fuse -= simDt;
    if (m.fuse <= 0) {
      world.shakeTrauma = clamp(world.shakeTrauma + 0.34, 0, 1);
      spawnBurst(world, m.x, m.y, 18, 85, 270, ['#F97316', '#EF4444', '#FACC15'], 'spark', 5);
      world.pendingEvents.push({ type: 'mine_explode', x: m.x, y: m.y });

      if (dist(m.x, m.y, sami.x, sami.y) <= m.radius + sami.radius * 0.7) {
        const push = normalize(sami.x - m.x, sami.y - m.y);
        damageSami(world, m.damage, push.x * 24, push.y * 24, m.ownerId);
      }
      for (let a = 0; a < world.allies.length; a++) {
        const ally = world.allies[a];
        if (!ally.alive) continue;
        if (dist(m.x, m.y, ally.x, ally.y) <= m.radius + ally.radius * 0.7) {
          damageAlly(world, ally, m.damage * 0.65);
        }
      }
      world.mines.splice(i, 1);
    }
  }
}

function damageAlly(world: WorldState, ally: AllyEntity, amount: number): void {
  if (!ally.alive) return;
  ally.hp = Math.max(0, ally.hp - amount);
  ally.hitFlash = 0.1;
  if (ally.hp <= 0) {
    ally.alive = false;
    ally.respawnTimer = 9.0;
    world.redTeamKills += 1;
    spawnBurst(world, ally.x, ally.y, 14, 70, 200, ['#38BDF8', '#FCE6A6'], 'spark', 4);
    spawnFloatingText(world, ally.x, ally.y - 24, 'СОЮЗНИК ПАЛ', '#93C5FD', 0.95);
  }
}

function updateAlliesAndCreeps(world: WorldState, simDt: number): void {
  // Periodic creep wave reinforcements (keep skirmish lively, capped at 3 per team)
  world.creepSpawnTimer -= simDt;
  if (world.creepSpawnTimer <= 0) {
    world.creepSpawnTimer = 11.5;
    const blueCount = world.creeps.filter((c) => c.alive && c.team === 'blue').length;
    const redCount = world.creeps.filter((c) => c.alive && c.team === 'red').length;
    if (blueCount < 3) {
      world.creeps.push(createCreep(world.nextEntityId++, 'blue', 140, 325 + (blueCount % 2) * 55));
    }
    if (redCount < 3) {
      world.creeps.push(createCreep(world.nextEntityId++, 'red', 1055, 325 + (redCount % 2) * 55));
    }
  }

  // Update 2 AI Ally Heroes (Knight & Alchemist)
  for (let i = 0; i < world.allies.length; i++) {
    const ally = world.allies[i];
    ally.level = Math.max(1, world.sami.level);
    ally.ghostHp += (ally.hp - ally.ghostHp) * (1 - Math.exp(-6 * simDt));
    if (ally.hitFlash > 0) ally.hitFlash = Math.max(0, ally.hitFlash - simDt);
    if (ally.swingTimer > 0) ally.swingTimer = Math.max(0, ally.swingTimer - simDt);
    if (ally.attackCooldown > 0) ally.attackCooldown = Math.max(0, ally.attackCooldown - simDt);

    if (!ally.alive) {
      ally.respawnTimer -= simDt;
      if (ally.respawnTimer <= 0) {
        ally.alive = true;
        ally.hp = ally.maxHp;
        ally.ghostHp = ally.maxHp;
        ally.x = ally.kind === 'knight' ? 230 : 190;
        ally.y = ally.kind === 'knight' ? 240 : 380;
        spawnBurst(world, ally.x, ally.y, 12, 50, 160, ['#38BDF8', '#FCE6A6'], 'spark', 4);
      }
      continue;
    }

    // Slow passive regen when not taking hits
    ally.hp = Math.min(ally.maxHp, ally.hp + 12 * simDt);

    // Find nearest enemy hero or red creep
    let targetX = 600;
    let targetY = ally.kind === 'knight' ? 250 : 360;
    let targetEnemy: EnemyEntity | null = null;
    let targetCreep: CreepEntity | null = null;
    let bestD = Infinity;

    for (let j = 0; j < world.enemies.length; j++) {
      const e = world.enemies[j];
      if (!e.alive || e.dying) continue;
      const d = dist(ally.x, ally.y, e.x, e.y);
      if (d < bestD) {
        bestD = d;
        targetEnemy = e;
        targetCreep = null;
        targetX = e.x;
        targetY = e.y;
      }
    }
    for (let j = 0; j < world.creeps.length; j++) {
      const c = world.creeps[j];
      if (!c.alive || c.team !== 'red') continue;
      const d = dist(ally.x, ally.y, c.x, c.y);
      if (d < bestD * 0.88) {
        bestD = d;
        targetCreep = c;
        targetEnemy = null;
        targetX = c.x;
        targetY = c.y;
      }
    }

    const toT = normalize(targetX - ally.x, targetY - ally.y);
    ally.facingAngle = Math.atan2(toT.y, toT.x);

    if (ally.kind === 'knight') {
      const desiredRange = 64;
      if (bestD > desiredRange) {
        const speed = 152;
        const next = resolveCircleWalls(
          ally.x + toT.x * speed * simDt,
          ally.y + toT.y * speed * simDt,
          ally.radius,
          ARENA_WALLS,
        );
        ally.walkPhase += dist(ally.x, ally.y, next.x, next.y) * 0.085;
        ally.x = next.x;
        ally.y = next.y;
      }
      if (ally.attackCooldown <= 0 && bestD <= 92) {
        ally.attackCooldown = 1.3;
        ally.swingTimer = 0.22;
        if (targetEnemy) {
          // Knight softens enemies heroically while letting Samy/player shine
          damageEnemy(world, targetEnemy, 44, toT.x, toT.y, { showFloat: false });
        } else if (targetCreep) {
          targetCreep.hp -= 68;
          targetCreep.hitFlash = 0.1;
          if (targetCreep.hp <= 0) {
            targetCreep.alive = false;
            spawnBurst(world, targetCreep.x, targetCreep.y, 8, 50, 150, ['#EF4444', '#FCE6A6'], 'spark', 3);
          }
        }
        spawnBurst(
          world,
          ally.x + toT.x * 36,
          ally.y + toT.y * 36,
          7,
          65,
          180,
          ['#FACC15', '#FB923C', '#FFF7ED'],
          'spark',
          3.8,
        );
      }
    } else {
      // Alchemist Gunner: keeps mid-range distance & fires glowing golden steam blasts!
      const moveWeight = bestD > 315 ? 0.9 : bestD < 185 ? -0.75 : 0;
      if (Math.abs(moveWeight) > 0.05) {
        const speed = 158;
        const next = resolveCircleWalls(
          ally.x + toT.x * moveWeight * speed * simDt,
          ally.y + toT.y * moveWeight * speed * simDt,
          ally.radius,
          ARENA_WALLS,
        );
        ally.walkPhase += dist(ally.x, ally.y, next.x, next.y) * 0.09;
        ally.x = next.x;
        ally.y = next.y;
      }
      if (ally.attackCooldown <= 0 && bestD < 470 && (targetEnemy || targetCreep)) {
        ally.attackCooldown = 1.45;
        ally.swingTimer = 0.16;
        world.allyProjectiles.push({
          id: world.nextEntityId++,
          x: ally.x + toT.x * (ally.radius + 14),
          y: ally.y + toT.y * (ally.radius + 14),
          vx: toT.x * 520,
          vy: toT.y * 520,
          radius: 7,
          damage: 34,
          life: 1.4,
          color: '#FBBF24',
          team: 'blue',
        });
        spawnBurst(
          world,
          ally.x + toT.x * (ally.radius + 12),
          ally.y + toT.y * (ally.radius + 12),
          5,
          55,
          150,
          ['#FDE047', '#F97316'],
          'spark',
          3.2,
        );
      }
    }
  }

  // Update Alchemist / Ally projectiles
  for (let i = world.allyProjectiles.length - 1; i >= 0; i--) {
    const p = world.allyProjectiles[i];
    p.life -= simDt;
    const stepLen = Math.hypot(p.vx, p.vy) * simDt;
    const dir = normalize(p.vx, p.vy);
    const wallHit = raycastWalls(p.x, p.y, dir.x, dir.y, stepLen, ARENA_WALLS, p.radius * 0.5);
    if (wallHit || p.life <= 0) {
      world.allyProjectiles.splice(i, 1);
      continue;
    }
    p.x += p.vx * simDt;
    p.y += p.vy * simDt;

    let hit = false;
    for (let j = 0; j < world.enemies.length; j++) {
      const e = world.enemies[j];
      if (!e.alive || e.dying) continue;
      if (dist(p.x, p.y, e.x, e.y) <= p.radius + e.radius) {
        damageEnemy(world, e, p.damage, dir.x, dir.y, { showFloat: false });
        spawnBurst(world, p.x, p.y, 7, 50, 150, ['#FDE047', '#F97316'], 'spark', 3.4);
        hit = true;
        break;
      }
    }
    if (!hit) {
      for (let j = 0; j < world.creeps.length; j++) {
        const c = world.creeps[j];
        if (!c.alive || c.team !== 'red') continue;
        if (dist(p.x, p.y, c.x, c.y) <= p.radius + c.radius) {
          c.hp -= p.damage * 1.4;
          c.hitFlash = 0.1;
          if (c.hp <= 0) {
            c.alive = false;
            spawnBurst(world, c.x, c.y, 8, 50, 150, ['#EF4444', '#FDE047'], 'spark', 3);
          }
          hit = true;
          break;
        }
      }
    }
    if (hit) world.allyProjectiles.splice(i, 1);
  }

  // Update Blue & Red Lane Creeps
  for (let i = world.creeps.length - 1; i >= 0; i--) {
    const c = world.creeps[i];
    if (!c.alive) {
      world.creeps.splice(i, 1);
      continue;
    }
    if (c.hitFlash > 0) c.hitFlash = Math.max(0, c.hitFlash - simDt);
    if (c.attackCooldown > 0) c.attackCooldown = Math.max(0, c.attackCooldown - simDt);

    // Find closest opposing creep or hero
    let tx = c.team === 'blue' ? 760 : 440;
    let ty = 350;
    let bestD = Infinity;
    let enemyCreep: CreepEntity | null = null;
    let enemyHero: EnemyEntity | null = null;
    let allyHero: AllyEntity | null = null;

    for (let j = 0; j < world.creeps.length; j++) {
      const other = world.creeps[j];
      if (!other.alive || other.team === c.team) continue;
      const d = dist(c.x, c.y, other.x, other.y);
      if (d < bestD) {
        bestD = d;
        enemyCreep = other;
        tx = other.x;
        ty = other.y;
      }
    }

    if (c.team === 'blue') {
      for (let j = 0; j < world.enemies.length; j++) {
        const e = world.enemies[j];
        if (!e.alive || e.dying) continue;
        const d = dist(c.x, c.y, e.x, e.y);
        if (d < bestD) {
          bestD = d;
          enemyCreep = null;
          enemyHero = e;
          tx = e.x;
          ty = e.y;
        }
      }
    } else {
      for (let j = 0; j < world.allies.length; j++) {
        const a = world.allies[j];
        if (!a.alive) continue;
        const d = dist(c.x, c.y, a.x, a.y);
        if (d < bestD) {
          bestD = d;
          enemyCreep = null;
          allyHero = a;
          tx = a.x;
          ty = a.y;
        }
      }
    }

    const dir = normalize(tx - c.x, ty - c.y);
    c.facingAngle = Math.atan2(dir.y, dir.x);
    if (bestD > 36) {
      const speed = 96;
      const next = resolveCircleWalls(
        c.x + dir.x * speed * simDt,
        c.y + dir.y * speed * simDt,
        c.radius,
        ARENA_WALLS,
      );
      c.walkPhase += dist(c.x, c.y, next.x, next.y) * 0.14;
      c.x = next.x;
      c.y = next.y;
    } else if (c.attackCooldown <= 0) {
      c.attackCooldown = 1.15;
      if (enemyCreep) {
        enemyCreep.hp -= 28;
        enemyCreep.hitFlash = 0.08;
        spawnBurst(world, enemyCreep.x, enemyCreep.y, 4, 40, 110, ['#FCE6A6', '#F87171'], 'spark', 2.4);
        if (enemyCreep.hp <= 0) enemyCreep.alive = false;
      } else if (enemyHero) {
        damageEnemy(world, enemyHero, 14, dir.x, dir.y, { showFloat: false });
      } else if (allyHero) {
        damageAlly(world, allyHero, 18);
      }
    }
  }
}

function updateVisualEffects(world: WorldState, realDt: number): void {
  if (world.sami.hitFlash > 0) {
    world.sami.hitFlash = Math.max(0, world.sami.hitFlash - realDt);
  }
  if (world.shakeTrauma > 0) {
    world.shakeTrauma = Math.max(0, world.shakeTrauma - realDt * 2.1);
  }
  if (world.waveBannerTimer > 0) {
    world.waveBannerTimer = Math.max(0, world.waveBannerTimer - realDt);
    if (world.waveBannerTimer === 0) {
      world.waveBanner = null;
    }
  }

  for (let i = 0; i < world.particles.length; i++) {
    const p = world.particles[i];
    if (!p.active) continue;
    p.life -= realDt;
    if (p.life <= 0) {
      p.active = false;
      continue;
    }
    p.x += p.vx * realDt;
    p.y += p.vy * realDt;
    p.vx *= Math.exp(-4.5 * realDt);
    p.vy *= Math.exp(-4.5 * realDt);
  }

  for (let i = 0; i < world.floatingNumbers.length; i++) {
    const f = world.floatingNumbers[i];
    if (!f.active) continue;
    f.life -= realDt;
    if (f.life <= 0) {
      f.active = false;
      continue;
    }
    f.y += f.vy * realDt;
    f.vy *= Math.exp(-2.8 * realDt);
  }
}

export function stepWorld(world: WorldState, rawDt: number, input: InputSnapshot): void {
  const realDt = clamp(rawDt, 0, 0.05);
  world.time += realDt;

  if (world.phase === 'title') {
    world.sami.smokeAngle += realDt * 1.4;
    world.riftRune.pulsePhase += realDt * 2.4;
    updateVisualEffects(world, realDt);
    return;
  }

  if (world.phase !== 'playing') {
    return;
  }

  updateVisualEffects(world, realDt);

  if (world.pendingOutcome !== null) {
    world.endDelayTimer -= realDt;
    if (world.endDelayTimer <= 0) {
      world.phase = world.pendingOutcome;
      world.lastSummary = {
        outcome: world.pendingOutcome,
        heroId: world.sami.heroId,
        kills: world.kills,
        ricochetKills: world.ricochetKills,
        drageeStacks: world.sami.drageeStacks,
        waveReached: world.wave,
        totalWaves: world.totalWaves,
        elapsedSeconds: world.elapsedPlayTime,
        damageTaken: Math.round(world.damageTaken),
      };
      world.pendingOutcome = null;
    }
    return;
  }

  if (input.hookQueued) world.hookBufferTimer = 0.12;
  if (input.ultQueued) world.ultBufferTimer = 0.12;
  if (input.smokeToggleQueued) {
    toggleSmoke(world, input.aimX, input.aimY);
  }
  if (input.artifactQueued) {
    tryCastArtifact(world, input.aimX, input.aimY);
  }

  if (world.hookBufferTimer > 0) {
    if (tryCastHook(world, input.aimX, input.aimY)) {
      world.hookBufferTimer = 0;
    } else {
      world.hookBufferTimer = Math.max(0, world.hookBufferTimer - realDt);
    }
  }

  if (world.ultBufferTimer > 0) {
    if (tryCastUltimate(world)) {
      world.ultBufferTimer = 0;
    } else {
      world.ultBufferTimer = Math.max(0, world.ultBufferTimer - realDt);
    }
  }

  if (world.hitstopTimer > 0) {
    world.hitstopTimer = Math.max(0, world.hitstopTimer - realDt);
    return;
  }

  const simDt = realDt;
  world.elapsedPlayTime += simDt;

  updateDayNightAndRune(world, simDt);
  updateSami(world, simDt, input);
  updateHook(world, simDt);
  updatePlayerProjectilesAndZones(world, simDt);
  updateAlliesAndCreeps(world, simDt);
  updateEnemies(world, simDt);
  updateProjectilesAndMines(world, simDt);

  const aliveCount = world.enemies.filter((e) => e.alive).length;
  if (aliveCount === 0 && world.pendingOutcome === null) {
    if (world.wave < world.totalWaves) {
      if (world.waveDelayTimer <= 0) {
        world.waveDelayTimer = 1.45;
        world.waveBanner = `Волна ${world.wave} зачищена!`;
        world.waveBannerTimer = 1.4;
        world.pendingEvents.push({ type: 'wave_clear', x: world.sami.x, y: world.sami.y });
      } else {
        world.waveDelayTimer -= simDt;
        if (world.waveDelayTimer <= 0) {
          spawnWave(world, world.wave + 1);
        }
      }
    } else {
      world.pendingOutcome = 'victory';
      world.endDelayTimer = 0.55;
      world.waveBanner = 'Разлом удержан!';
      world.waveBannerTimer = 2.0;
      spawnBurst(world, world.sami.x, world.sami.y, 26, 95, 290, DRAGEE_COLORS, 'dragee', 5.5);
      world.pendingEvents.push({ type: 'victory', x: world.sami.x, y: world.sami.y });
    }
  }
}

export function extractHudSnapshot(
  world: WorldState,
  bestKills: number,
  bestDragee: number,
): HudSnapshot {
  const enemiesRemaining = world.enemies.filter((e) => e.alive && !e.dying).length;
  const { sami } = world;
  const ultChargeRatio =
    sami.ultMaxCooldown > 0
      ? clamp(1 - sami.ultCooldown / sami.ultMaxCooldown, 0, 1)
      : 1;

  return {
    phase: world.phase,
    heroId: sami.heroId,
    artifactId: sami.artifactId,
    hp: Math.round(sami.hp),
    ghostHp: Math.round(sami.ghostHp),
    maxHp: Math.round(sami.maxHp),
    level: sami.level,
    drageeStacks: sami.drageeStacks,
    loraStacks: sami.loraStacks,
    inBush: sami.inBush,
    kills: world.kills,
    blueTeamKills: world.blueTeamKills,
    redTeamKills: world.redTeamKills,
    ricochetKills: world.ricochetKills,
    wave: world.wave,
    totalWaves: world.totalWaves,
    enemiesRemaining,
    elapsedSeconds: Math.floor(world.elapsedPlayTime),
    isNight: world.isNight,
    dayCycleProgress: clamp(world.dayCycleTimer / DAY_NIGHT_HALF_CYCLE, 0, 1),
    dayCycleSecondsLeft: Math.ceil(Math.max(0, DAY_NIGHT_HALF_CYCLE - world.dayCycleTimer)),
    hookCooldown: Number(
      (sami.heroId === 'samy' ? world.hook.cooldown : sami.primaryCooldown).toFixed(1),
    ),
    hookMaxCooldown: HOOK_HIT_COOLDOWN,
    hookState: world.hook.state,
    skillCooldown: Number(sami.skillCooldown.toFixed(1)),
    smokeActive: sami.smokeActive,
    renRemnantActive: sami.renRemnant.active,
    ultCooldown: Number(sami.ultCooldown.toFixed(1)),
    ultMaxCooldown: sami.ultMaxCooldown,
    ultChargeRatio,
    ultActive: sami.ultActive || sami.sirenActive || sami.renUlt.active,
    ultInRange: findUltTarget(world) !== null,
    artifactCooldown: Number(sami.artifactCooldown.toFixed(1)),
    artifactMaxCooldown: sami.artifactMaxCooldown,
    bkbActive: sami.bkbTimer > 0,
    blademailActive: sami.blademailTimer > 0,
    runeBuff: sami.runeBuff,
    runeBuffTimer: Number(sami.runeBuffTimer.toFixed(1)),
    talentChoices: world.talentChoices,
    pickedTalentCount: sami.talents.pickedIds.length,
    waveBanner: world.waveBanner,
    bestKills: Math.max(bestKills, world.kills),
    bestDragee: Math.max(bestDragee, sami.drageeStacks),
    playerPos: { x: sami.x, y: sami.y },
    moveVec: { x: world.lastMoveX, y: world.lastMoveY },
    runePos: {
      x: world.riftRune.x,
      y: world.riftRune.y,
      active: world.riftRune.active,
    },
    alliesMini: world.allies.map((a) => ({
      id: a.id,
      kind: a.kind,
      name: a.name,
      hp: Math.round(a.hp),
      maxHp: Math.round(a.maxHp),
      alive: a.alive,
      x: a.x,
      y: a.y,
    })),
    enemiesMini: world.enemies.map((e) => ({
      id: e.id,
      kind: e.kind,
      alive: e.alive && !e.dying,
      x: e.x,
      y: e.y,
    })),
    creepsMini: world.creeps
      .filter((c) => c.alive)
      .map((c) => ({ team: c.team, x: c.x, y: c.y })),
  };
}
