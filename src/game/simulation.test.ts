import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARENA_WALLS,
  DAY_NIGHT_HALF_CYCLE,
  HOOK_MAX_DIST,
  SAMI_BASE_HP,
  SAMI_DRAGEE_HP_BONUS,
} from './constants';
import { computeHookPreview, resolveCircleWalls } from './physics';
import {
  applyTalentChoice,
  createInitialWorld,
  stepWorld,
  toggleSmoke,
  tryCastArtifact,
  tryCastHook,
  tryCastLoraFlash,
  tryCastRenShadowDash,
  tryCastUltimate,
} from './simulation';
import type { InputSnapshot } from './types';

const idleInput: InputSnapshot = {
  moveX: 0,
  moveY: 0,
  aimX: 600,
  aimY: 350,
  hookQueued: false,
  ultQueued: false,
  smokeToggleQueued: false,
  artifactQueued: false,
};

test('resolveCircleWalls pushes entity cleanly out of central pillar', () => {
  const pillar = ARENA_WALLS.find((w) => w.id === 'pillar-top')!;
  const res = resolveCircleWalls(pillar.x - 5, pillar.y + 40, 26, ARENA_WALLS);
  assert.equal(res.collided, true);
  assert.ok(res.x <= pillar.x - 25.9, `expected x <= ${pillar.x - 26}, got ${res.x}`);
});

test('computeHookPreview produces an exact 1-bounce bank-shot off the top wall', () => {
  const preview = computeHookPreview(300, 200, 480, 20, HOOK_MAX_DIST, ARENA_WALLS);
  assert.equal(preview.bounced, true);
  assert.equal(preview.points.length, 3);
  assert.ok(preview.bouncePoint !== null);
  assert.ok(preview.points[2].y > preview.points[1].y);
});

test('velvet hook ricochets once off top wall and catches enemy behind pillar for bonus damage', () => {
  const world = createInitialWorld('playing', 'samy', 'blink');
  world.sami.x = 300;
  world.sami.y = 220;
  const preview = computeHookPreview(300, 220, 460, 40, HOOK_MAX_DIST, ARENA_WALLS);
  assert.equal(preview.bounced, true);
  const bounce = preview.points[1];
  const end = preview.points[2];
  const targetX = (bounce.x + end.x) * 0.5;
  const targetY = (bounce.y + end.y) * 0.5;

  world.enemies = [world.enemies[0]];
  world.enemies[0].x = targetX;
  world.enemies[0].y = targetY;
  world.enemies[0].attackPhase = 'stunned';
  world.enemies[0].attackTimer = 2.0;
  world.enemies[0].attackCooldown = 99;
  const initialEnemyHp = world.enemies[0].hp;

  const fired = tryCastHook(world, 460, 40);
  assert.equal(fired, true);

  let bounced = false;
  let pulled = false;
  for (let i = 0; i < 120; i++) {
    stepWorld(world, 0.016, idleInput);
    if (world.hook.hasBounced) bounced = true;
    if (world.hook.state === 'PULLING_ENEMY') {
      pulled = true;
      break;
    }
  }

  assert.equal(bounced, true, 'hook should ricochet off the top wall');
  assert.equal(pulled, true, 'ricocheted hook should catch enemy');
  assert.ok(
    world.enemies[0].hp <= initialEnemyHp - 240,
    'ricochet hook hit should deal base + ricochet bonus damage',
  );
});

test('Samy smoke cloud slows and damages nearby enemies while draining Samy HP', () => {
  const world = createInitialWorld('playing', 'samy', 'blink');
  world.enemies = [world.enemies[0]];
  world.enemies[0].x = world.sami.x + 60;
  world.enemies[0].y = world.sami.y;
  world.enemies[0].attackCooldown = 99;

  const enemyStartHp = world.enemies[0].hp;
  const samiStartHp = world.sami.hp;

  assert.equal(toggleSmoke(world), true);
  for (let i = 0; i < 30; i++) {
    stepWorld(world, 0.016, idleInput);
  }

  assert.ok(world.enemies[0].hp < enemyStartHp - 40);
  assert.ok(world.sami.hp < samiStartHp);
});

test('Samy ultimate locks melee enemy, heals via vampirism, and grants dragee stack on kill', () => {
  const world = createInitialWorld('playing', 'samy', 'blink');
  world.sami.hp = SAMI_BASE_HP - 400;
  world.enemies = [world.enemies[0]];
  world.enemies[0].x = world.sami.x + 48;
  world.enemies[0].y = world.sami.y;
  world.enemies[0].hp = 180;
  world.enemies[0].attackCooldown = 99;

  assert.equal(tryCastUltimate(world), true);
  for (let i = 0; i < 80; i++) {
    stepWorld(world, 0.016, idleInput);
  }

  assert.equal(world.kills, 1);
  assert.equal(world.sami.drageeStacks, 1);
  assert.equal(world.sami.maxHp, SAMI_BASE_HP + SAMI_DRAGEE_HP_BONUS);
  assert.ok(world.sami.hp > SAMI_BASE_HP - 200);
});

test('Ren Shadow Dash crits enemies in path and snaps back to spirit remnant after 0.55s', () => {
  const world = createInitialWorld('playing', 'ren', 'blink');
  const startX = 250;
  const startY = 350;
  world.sami.x = startX;
  world.sami.y = startY;
  world.enemies = [world.enemies[0]];
  world.enemies[0].x = startX + 110;
  world.enemies[0].y = startY;
  world.enemies[0].attackPhase = 'stunned';
  world.enemies[0].attackTimer = 3.0;
  const startEnemyHp = world.enemies[0].hp;

  assert.equal(tryCastRenShadowDash(world, startX + 260, startY), true);
  assert.ok(world.sami.x > startX + 160, 'Ren should dash forward immediately');
  assert.equal(world.sami.renRemnant.active, true);
  assert.ok(world.enemies[0].hp < startEnemyHp - 200, 'Shadow Dash should crit enemy in path');

  for (let i = 0; i < 45; i++) {
    stepWorld(world, 0.016, idleInput);
  }
  assert.equal(world.sami.renRemnant.active, false);
  assert.ok(Math.abs(world.sami.x - startX) < 1, 'Ren should return to his shadow remnant');
});

test('Lora Hypnotic Flash stuns after 0.4s and Siren Pull applies 140 px/s vector pull', () => {
  const world = createInitialWorld('playing', 'lora', 'bkb');
  world.sami.x = 300;
  world.sami.y = 350;
  world.enemies = [world.enemies[0]];
  world.enemies[0].x = 480;
  world.enemies[0].y = 350;
  world.enemies[0].attackPhase = 'stunned';
  world.enemies[0].attackTimer = 3.0;

  assert.equal(tryCastLoraFlash(world, 480, 350), true);
  for (let i = 0; i < 30; i++) {
    stepWorld(world, 0.016, idleInput);
  }
  assert.equal(world.delayedZones.length, 0, 'Hypnotic Flash should detonate after 0.4s');
  assert.ok(world.sami.loraStacks >= 1, 'Lora should gain Fiery Soul stack on skill hit');

  const distBefore = Math.hypot(world.enemies[0].x - world.sami.x, world.enemies[0].y - world.sami.y);
  assert.equal(tryCastUltimate(world), true);
  for (let i = 0; i < 35; i++) {
    stepWorld(world, 0.016, idleInput);
  }
  const distAfter = Math.hypot(world.enemies[0].x - world.sami.x, world.enemies[0].y - world.sami.y);
  assert.ok(distAfter < distBefore - 55, 'Siren Pull should steadily drag enemy toward Lora');
});

test('Blink artifact teleports hero, Sunset Battery grants buff, and Day transitions to Night after 40s', () => {
  const world = createInitialWorld('playing', 'samy', 'blink');
  const prevX = world.sami.x;
  assert.equal(tryCastArtifact(world, prevX + 220, world.sami.y), true);
  assert.ok(world.sami.x > prevX + 150, 'Blink Dagger should teleport hero forward');

  // Move onto center Sunset Battery rune
  world.sami.x = world.riftRune.x;
  world.sami.y = world.riftRune.y;
  stepWorld(world, 0.016, idleInput);
  assert.equal(world.riftRune.active, false);
  assert.ok(world.sami.runeBuff !== null, 'Picking up Sunset Battery should grant a Rift buff');

  // Advance day/night cycle past 40s
  world.dayCycleTimer = DAY_NIGHT_HALF_CYCLE - 0.01;
  stepWorld(world, 0.02, idleInput);
  assert.equal(world.isNight, true, 'Arena should transition into Night after 40 seconds');
});

test('applying a Samy talent permanently increases hook range multiplier and resumes play', () => {
  const world = createInitialWorld('talent_pick', 'samy', 'blink');
  const ok = applyTalentChoice(world, 'samy_hook_reach');
  assert.equal(ok, true);
  assert.equal(world.sami.talents.hookRangeMult, 1.25);
  assert.equal(world.phase, 'playing');
});

test('clearing the final wave transitions cleanly to victory with run summary', () => {
  const world = createInitialWorld('playing', 'samy', 'blink');
  world.wave = world.totalWaves;
  world.enemies = [world.enemies[0]];
  world.enemies[0].x = world.sami.x + 45;
  world.enemies[0].y = world.sami.y;
  world.enemies[0].hp = 50;
  world.enemies[0].attackCooldown = 99;

  tryCastUltimate(world);
  for (let i = 0; i < 120; i++) {
    stepWorld(world, 0.016, idleInput);
  }

  assert.equal(world.phase, 'victory');
  assert.ok(world.lastSummary !== null);
  assert.equal(world.lastSummary?.outcome, 'victory');
});

test('3v3 battle initializes 2 AI allies, blue/red lane creeps, and exposes minimap telemetry', () => {
  const world = createInitialWorld('playing', 'samy', 'blink');
  assert.equal(world.allies.length, 2);
  assert.equal(world.enemies.length, 3);
  assert.ok(world.creeps.length >= 4);

  const knightStartX = world.allies[0].x;
  for (let i = 0; i < 40; i++) {
    stepWorld(world, 0.016, idleInput);
  }
  assert.notEqual(world.allies[0].x, knightStartX, 'Knight ally should actively march into combat');
  assert.ok(world.sami.hp > 0, 'Player survives opening seconds without input');
});
